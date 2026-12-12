import { useCallback, useEffect, useState } from "react"
import App from "../App"
import { Titlebar } from "./Toolbar"
import { Launcher } from "./Launcher"
import Onboarding from "./onboarding/Onboarding"
import StartupAnimation from "./boot-anim/StartupAnimation"
import { boot } from "../lib/platform"
import { skipStartupAnim } from "../lib/startup-anim"
import type { Doc } from "../types"
import {
  dropShadow,
  setDocScope,
  shadowFile,
  type DocFile,
  type Snap,
  type StorageLike,
  type View,
} from "../store/persist"
import { loadTrashFrom } from "../store/trash"
import { useStore } from "../store/context"
import {
  migrateLegacyDocs,
  readProjectFile,
  writeProjectFile,
  type ProjectMeta,
} from "../lib/workspace"
import { closeTab, getTabs, oldestTab, openTab, restoreTabs, selectTab, tabsFull } from "../lib/tabs"
import { bindWorkspace } from "./ai/workspace"

/**
 * Startup orchestration: splash → native bootstrap → **launcher** → editor.
 *
 * Startup order is load-bearing, not incidental:
 *
 *   1. install the native `localStorage` shim   <- before React renders anything
 *   2. render the splash                         <- the real loading screen
 *   3. run the native bootstrap steps            <- streams real progress
 *   4. migrate any pre-multi-project document     <- one-shot, failure is survivable
 *   5. the **launcher** (create / open a project)  <- on *every* launch
 *   6. the editor, once a project is open
 *
 * Step 1 happens in `main.tsx` and must precede step 2 because `G11nProvider` reads
 * the saved locale during its first render, so the splash would otherwise paint in
 * the wrong language.
 *
 * The window is created **visible**, with `backgroundColor` set to the same value as
 * the splash background (`--ui-bg`, also pre-painted by a `<style>` in `index.html`).
 * Gating visibility on "the app is ready" was tried and is wrong: it leaves nothing on
 * screen during boot, so the splash never actually appears. Painting over a matching
 * background removes the flash that gating was meant to prevent, and keeps the
 * loading screen real.
 *
 * ## 为什么启动页每次都出现
 *
 * 因为**编辑器的数据现在是桌面上的工程文件**，而「上次在做什么」不是一个可以
 * 默默恢复的状态：恢复错了用户会在一个他没选过的项目里开始改。把选择权交回给
 * 用户，同时把启动页做成真正好用的项目浏览器（不是一张「欢迎」卡片）。
 */

/** 一个工程在 store 里需要的一切。`null` 的字段 = 用默认值，不清空。 */
interface Loaded {
  doc: Doc | null
  view?: Partial<View>
  snaps?: Snap[]
}

export function Boot() {
  // 启动页从一开始就挂载（动画层盖在它上面），不再有「boot 阶段只显示 Splash」。
  const [phase, setPhase] = useState<"launcher" | "app">("launcher")
  /** 原生 bootstrap + 标签恢复是否完成。 */
  const [bootDone, setBootDone] = useState(false)
  /** 创建项目界面首屏工程列表是否加载完成。 */
  const [launcherReady, setLauncherReady] = useState(false)
  /** 启动动画是否结束。测试环境直接为 true（跳过覆盖层）。 */
  const [animDone, setAnimDone] = useState(() => skipStartupAnim())
  /** 启动动画阶段：hold → reveal → logo。 */
  const [animPhase, setAnimPhase] = useState<"hold" | "reveal" | "logo">("hold")
  const { loadProject } = useStore()
  /** 动画结束 && 界面就绪，才允许进入界面（由 StartupAnimation 消费）。 */
  const appReady = bootDone && launcherReady

  const onLauncherReady = useCallback(() => setLauncherReady(true), [])
  const onReveal = useCallback(() => setAnimPhase("reveal"), [])
  const onLogo = useCallback(() => setAnimPhase("logo"), [])
  const onAnimDone = useCallback(() => setAnimDone(true), [])

  //  必须在这里调，不能塞进下面 `phase === "app"` 分支的 JSX 里：
  // 那样它在 boot/launcher 阶段不执行，切到 app 时 hook 数量变了，React 直接抛
  // 「Rendered more hooks than during the previous render」—— 而症状是编辑器永远不显示。

  /**
   * 原生 bootstrap + 标签恢复。
   *
   * 启动页此刻已经挂载（动画层盖在上面），所以这里不再「等 boot 完成才挂载界面」；
   * boot 只决定 `appReady` —— 动画会在图标停留阶段等它。
   */
  useEffect(() => {
    let cancelled = false
    void boot(() => {})
      .catch(() => {
        // Fail open：boot 失败时仍进启动页（可在启动页新建/打开工程）。
        // `installNativeStorage` 已经把真实错误发到 `etd:store-error`。
      })
      .finally(async () => {
        // 上次开着的标签要恢复。动画覆盖层挡住了交互，恢复必然早于用户点第一下。
        await restoreTabs().catch(() => {})
        if (!cancelled) setBootDone(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  /**
   * 旧版单文档 → 第一个工程。**一次性，失败只警告**。
   *
   *  抛错绝不能变成白屏：那一步是「给老用户一个家」，不是「进应用的前提」。
   * 它失败时用户照样能在启动页新建工程。唯一的代价是老数据留在原地没被搬走。
   */
  useEffect(() => {
    const warn = console.warn
    console.warn = (...args: unknown[]) => warn("etd: 旧文档迁移失败", ...args)
    void migrateLegacyDocs().catch(() => {
      console.warn("etd: 旧文档迁移失败，已跳过（可在启动页手动新建工程）")
    })
    return () => {
      console.warn = warn
    }
  }, [])

  /**
   * 读一个工程的文档。**先看写穿缓存再看磁盘** ——
   * 落盘是 fire-and-forget 的 IPC 往返，用户「改完立刻切走又切回来」会读到一个
   * 还没落盘的上一个版本，把最后几笔编辑弄丢。
   *
   *  `readProjectFile<T>` 返回的是**已解析**的值（它在 Rust / localStorage 两侧
   * 都做了 parse），所以这里不能再 `JSON.parse` 一次 —— 那会在对象上抛
   * 「[object Object] is not valid JSON」，而症状是一个跟原因毫无关系的报错。
   * 写穿缓存里存的是**未解析的字符串**（它就是 `setItem` 收到的那个），所以两侧
   * 的解析在这里统一做一次，分成两条路径而不是混着调。
   */
  const readDoc = useCallback(async (id: string): Promise<Loaded> => {
    const parse = <T,>(raw: string | null): T | null => {
      if (raw == null) return null
      try {
        return JSON.parse(raw) as T
      } catch {
        // 坏档不该白屏：当作「这个文件没有」，让它回落到默认值。
        return null
      }
    }
    const read = async <T,>(file: DocFile): Promise<T | null> => {
      const shadow = shadowFile(id, file)
      return shadow != null ? parse<T>(shadow) : readProjectFile<T>(id, file)
    }
    const doc = await read<Doc>("doc.json")
    if (!doc) return { doc: null }
    return {
      doc,
      view: (await read<Partial<View>>("ui.json")) ?? undefined,
      snaps: (await read<Snap[]>("snaps.json")) ?? undefined,
    }
  }, [])

  /**
   * 打开（或切到）一个工程。
   *
   *  淘汰顺序是刻意的：**先落盘再关标签**。`workspace_write` 是异步的，所以
   * 淘汰前要把 outgoing 的文档**同步写进写穿缓存**，否则「关掉它」会连同它
   * 最后几秒的编辑一起蒸发。
   */
  const openProject = useCallback(
    async (meta: ProjectMeta) => {
      const { doc } = await readDoc(meta.id)
      if (!doc) {
        // 工程目录存在但 doc.json 读不出来（写坏了 / 刚创建还没落盘）。
        // **不猜**：没有可载入的文档就停在启动页，让用户看见问题。
        console.warn("etd: 工程读不出文档", meta.id)
        return
      }

      // 淘汰最旧的：先把它的缓存快照逼出来（见上面那句注释）
      if (tabsFull()) {
        const victim = oldestTab()
        if (victim && victim.id !== meta.id) {
          await flush(victim.id)
          closeTab(victim.id)
          dropShadow(victim.id)
        }
      }

      setDocScope({
        id: meta.id,
        write: (file: DocFile, contents: string) => {
          void writeProjectFile(meta.id, file, contents)
        },
      })

      const loaded = await readDoc(meta.id)
      loadProject({
        doc: (loaded.doc ?? doc) as Doc,
        view: loaded.view,
        snaps: loaded.snaps,
        trash: loadTrashFrom(memoryStorage(meta.id, "trash.json")),
      })
      openTab(meta)
      // 需求 3.1：开发屏切项目，AI 界面跟着切。
      bindWorkspace({ id: meta.id, name: meta.name, language: meta.language })
      setPhase("app")
    },
    [loadProject, readDoc],
  )

  /** 切标签（不新建）。工程文件是共享真相，切回去重新读一遍。 */
  const switchTo = useCallback(
    async (id: string) => {
      if (!selectTab(id)) return
      const meta = currentMeta(id)
      setDocScope({
        id,
        write: (file: DocFile, contents: string) => {
          void writeProjectFile(id, file, contents)
        },
      })
      const loaded = await readDoc(id)
      if (!loaded.doc) return
      loadProject({
        doc: loaded.doc,
        view: loaded.view,
        snaps: loaded.snaps,
        trash: loadTrashFrom(memoryStorage(id, "trash.json")),
      })
      if (meta) bindWorkspace({ id, name: meta.name, language: meta.language })
    },
    [loadProject, readDoc],
  )

  const close = useCallback((id: string) => {
    closeTab(id)
    dropShadow(id)
  }, [])

  return (
    <>
      {phase === "launcher" ? (
        <>
          <Launcher
            onOpen={(m) => void openProject(m)}
            onReady={onLauncherReady}
            bootPhase={animDone ? undefined : animPhase}
          />
          {!animDone ? (
            <StartupAnimation
              appReady={appReady}
              onReveal={onReveal}
              onLogo={onLogo}
              onDone={onAnimDone}
            />
          ) : null}
        </>
      ) : (
        <div className="etd-boot">
          {/*
            标题栏在 Boot 里而不在 App 里 —— 这不是随意摆的：`Launcher.test.tsx` 把
            `App` 整个 mock 掉了（否则每次 Boot 断言都要拖进画布、3802 条素材和六个导出器），
            却要求标签条仍在 DOM 里（它断言 `getAllByRole("tab")` 与 8 个标签的淘汰）。
            换句话说**测试已经替我们决定了标题栏归 Boot**。

            代价是顶栏那四个按钮够不到主区里的浮层 state，而让 Boot 持有那四份 state 会
            变成「每个浮层两份开关」。所以走 `lib/shellbus` 的一跳事件（仓库里已有同款形状）。
          */}
          <Titlebar
            onOpenLauncher={() => setPhase("launcher")}
            onSwitchProject={(id) => void switchTo(id)}
            onCloseProject={close}
          />
          <App />
        </div>
      )}
      {/*
        首次引导挂在 **Boot**，不是 App。

        启动流程是 splash → 启动页（选工程）→ 编辑器。挂在 App 里意味着用户
        必须先选一个工程才看到引导，而「选工程」这一步本身也需要指引 ——
        所以欢迎页与 AI 配置压在启动页上。巡游要指向编辑器里的真实元素，
        于是靠 `editorReady` 这一跳过渡（见 Onboarding 的 `handoff`）。
        放在这里还有一个好处：Boot 在 launcher → app 之间**不卸载**，
        引导的进度（语言、AI 配置、走到第几步）不会因为换阶段而丢。
      */}
      {/* 等动画结束再挂载：否则引导的欢迎卡会被不透明的启动层挡在后面，
          动画一结束又「凭空出现」。 */}
      {animDone ? <Onboarding editorReady={phase === "app"} /> : null}
    </>
  )
}

/* ───────────────────────────── 小工具 ───────────────────────────── */

/** 把某个工程的某个文件读成一个只读的 `StorageLike`，喂给 `loadTrashFrom` 这类老接口。 */
function memoryStorage(id: string, file: DocFile): StorageLike {
  return {
    getItem: (k) => (k === file ? shadowFile(id, file) : null),
    setItem: () => {},
  }
}

/**
 * 淘汰一个标签前把它的缓存快照交出去。
 *
 * 现在是 no-op —— 写穿缓存在每次 `setItem` 时就已经把 `write()` 调出去了，
 * 淘汰前**没有额外要冲刷的东西**。留着它是为了标出那个不变量：
 * 「淘汰一个标签前，确保它的写入已经发出」。将来若给写入加了防抖，
 * 这里就是必须补 flush 的地方 —— 现在补是三行，将来补是三行，
 * 但**现在写清楚比将来考古便宜**。
 */
function flush(_id: string): Promise<void> {
  return Promise.resolve()
}

/** 从标签表里取元信息 —— 标签上已经带着 name/icon/language，不必再读磁盘。 */
function currentMeta(id: string): ProjectMeta | null {
  const t = getTabs().find((x) => x.id === id)
  if (!t) return null
  return { ...t, language: t.language as ProjectMeta["language"], description: "", createdAt: "", updatedAt: "" }
}
