import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type KeyboardEvent as ReactKeyboardEvent } from "react"
import { DEVICES } from "../data"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { useToast } from "./toast-context"
import { makeShareLink } from "../share"
import { downloadHtmlProject, classifyOpenFile, fileExt, htmlFileToSnippet, inspectSourceFile, readFileAsText, parseProject, OPEN_ACCEPT } from "../lib/project"
import { usePrefs } from "./use-prefs"
import { LUCIDE } from "../lucide/icons"
// 应用图标就是窗口用的那张：tauri.conf.json 的 icon 指的同一个文件。
// 直接 import 而不是复制到 public/：复制会留下两份可以独立漂移的图，而两份图不可能长得一样。
import appIcon from "../../src-tauri/icons/icon.png"
import { usePrefsRuntime } from "./use-prefs-runtime"
import { actionFor, comboFromEvent } from "../lib/shortcuts"
import { WindowControls } from "./WindowControls"
import { ProjectTabs } from "./ProjectTabs"
import { updateProjectMeta } from "../lib/workspace"
import { useActiveTab, useTabs, refreshTab, moveTab } from "../lib/tabs"
import { PresenceAvatars } from "./Presence"
import { emitShell } from "../lib/shellbus"
import { FxSpark } from "./FxBits"

const SNIPPET_W = 320
const SNIPPET_H = 220

/* 图标名全部对着 `LUCIDE_NAMES` 核过（该子集只有 467 个且被裁剪过：
   `save` / `share-2` / `undo-2` 都不存在，写错只会静默渲染成空白）。
   `LUCIDE` 组件的签名只有 `size` / `className`，**没有 `strokeWidth`**。
    必须先 `const X = LUCIDE["x"]` 再 `<X />`：
   JSX 的元素名只接受标识符 / `A.B`，不接受计算成员访问 `<LUCIDE["x"] />`，
   tsc 会报 TS1003 + TS1382（实测踩过）。 */
const IcoUndo = LUCIDE["undo"]
const IcoRedo = LUCIDE["redo"]
const IcoOpen = LUCIDE["folder-open"]
const IcoSave = LUCIDE["download"]
const IcoHistory = LUCIDE["history"]
const IcoSearch = LUCIDE["search"]
const IcoShare = LUCIDE["link"]
const IcoPlay = LUCIDE["play"]
const IcoExpand = LUCIDE["panel-left-open"]
const IcoCollapse = LUCIDE["panel-left-close"]
const IcoPlus = LUCIDE["plus"]
const IcoX = LUCIDE["x"]

/* 溢出菜单里那个 `⋯` 是**字符**不是图标 —— 已核过 `LUCIDE_NAMES`（467 个，被裁剪过）：
   `ellipsis` / `ellipsis-vertical` / `more-horizontal` / `more-vertical` **全都不存在**，
   写上去只会静默渲染成空白（AGENTS.md 反复强调的那种静默失败）。
   相邻可用的 `menu`（三横线）语义是"抽屉/主导航"、`grip-horizontal` 是 3×3 点阵，
   都不是「更多」—— 所以这里用排版字符 U+22EF，它在系统字体里一定有，且比任何
   近似图标都更像 Figma / Linear 那一套。代价是它是个**文本节点**，
   而 `.etd-iconbtn` 有 `font-size:0`（那是给「漏进来的文本节点把 28px 方格撑开」兜底的），
   所以 `.etd-overflow-btn` 单独把字号恢复了回来（见 shell.css 里的注释）。 */

/* ── 溢出菜单的条目表 ──────────────────────────────────────────────
    加一项 = 这个数组加一行 + 下面 OVERFLOW_ACT 加一行，JSX 一处都不用改。

    2026-10 收纳两项低频动作进来（「版本历史」「复制分享链接」）：
     它们原来在宽屏上各占一个常驻位。判据是**「是不是工作流里的常驻动作」**——
     版本历史是事后回溯、分享链接是一次性外发，两者都不属于「一边画一边要按」的动作，
     所以退到二级。而 `⋯` 触发器本身始终可见，所以**没有删控件，只是重新分组**。

    下面四个**永远不许**进这个数组，各有理由（AGENTS.md「顶栏」+「左 dock 可收起」）：
     1. 收起/展开左面板（`data-dock-toggle`）—— 收起之后它是**唯一**的唤回入口，
        藏进 `⋯` 等于告诉用户"这个功能消失了"（用户实测报过「左侧列表直接消失了」）。
     2. 导出（`.etd-btn-primary`）—— 全窗口唯一的实心 --accent，藏起来主动作就没了。
     3. 保存 / 打开 —— 文件级核心动作，且 `data-etd-save` 被 Ctrl+S 处理器
        和命令面板按属性查询，绝不能只在浮层里存在（浮层关闭时那个元素必须还在）。
     4. ⌘K 命令面板 —— 新手的**可发现性入口**。这次改造的纪律是
        「不删控件，用分组引导」，把它藏起来正好违反自己写下的原则。 */
const OVERFLOW_ITEMS: { key: string; labelKey: string; Ico: ComponentType<{ size?: number; className?: string }> }[] = [
  { key: "versions", labelKey: "project.title", Ico: IcoHistory },
  { key: "share", labelKey: "toolbar.share", Ico: IcoShare },
]

export default function Toolbar({
  onPreview,
  onExport,
  onCommand,
  onVersions,
}: {
  onPreview: () => void
  onExport: () => void
  onCommand: () => void
  onVersions: () => void
}) {
  const { doc, setDevice, addPage, switchPage, removePage, undo, redo, canUndo, canRedo, begin, commit, snapshot, addHtml, active, saveErr } = useStore()
  const { t, locale } = useG11n()
  const toast = useToast()
  /** 左 dock 收起态（偏好，走 usePrefs 的只读订阅，避免重复落运行时副作用） */
  const { settings: prefs, update } = usePrefs()
  const dockCollapsed = prefs.dockCollapsed
  const { settings } = usePrefsRuntime()
  const fileRef = useRef<HTMLInputElement>(null)

  /* ── 窄屏溢出菜单（`⋯`）───────────────────────────────────────────
      断点只有一个数字，住在 `shell.css` 的**同一个 `@media (max-width:1180px)` 块**里
       （`.etd-btntext` 的收字与 `.etd-overflow*` 的显隐写在同一块，所以那个 1180px
       是全仓唯一的字面量）。这里**刻意不写第二个数字**：
       「次要动作收成图标」与「低频动作收进 `⋯`」是同一件事的两半，断点不同步就会出现
       「文字没了、但 `⋯` 里也没有」这种两边都亏的中间态。

      为什么是 CSS 优先而不是 JS（`matchMedia` / resize 重渲染）：
       1. jsdom 读不到外部样式表也**不评估媒体查询**，`matchMedia` 在测试里还常常
          undefined —— 用 JS 判宽度等于把"窄屏长什么样"交给测试环境，测试就恒绿。
       2. resize 监听触发整条顶栏重渲染，正是 AGENTS.md「动效/布局」里反复警告的抖动来源。
       3. CSS 方案下**两套控件始终在 DOM 里**，窄屏那份是 `display:none` ——
          屏幕阅读器与 `getByTitle` 看到的都是同一份语义，不存在"两处重复的可访问名"。
       代价是宽屏下 `⋯` 的子树（`display:none`）也留在 DOM 里，这正是我们要的。 */
  const [ofOpen, setOfOpen] = useState(false)
  const ofTriggerRef = useRef<HTMLButtonElement>(null)
  const ofMenuRef = useRef<HTMLDivElement>(null)

  /**
   * 关闭菜单。`restore` 决定要不要把焦点还给触发器。
   *  外面点一下时**不还焦点** —— 用户的指针/焦点已经去了他点的地方，
   * 抢回来是纯粹的对抗。Esc 与「点了菜单项」才还（那时焦点无处可去）。
   */
  const closeOverflow = useCallback((restore: boolean) => {
    setOfOpen(false)
    if (restore) ofTriggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!ofOpen) return
    // 打开时把焦点落在第一项上：菜单一开就该能用键盘走，而不是停在触发器上
    // （停在触发器上时 ↓ 只会重新开一次菜单，键盘用户会觉得"卡住"）。
    ofMenuRef.current?.querySelector<HTMLElement>('[role="menuitem"],[role="menuitemradio"]')?.focus()
    // Esc 挂在 window 上而不是菜单容器上：焦点可能在触发器上（那也是 Esc 该关的场合）。
    // 监听在 effect 里且以 ofOpen 为条件，卸载时必被摘掉 —— 没有残留订阅。
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      e.stopPropagation()
      closeOverflow(true)
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [ofOpen, closeOverflow])

  /** 菜单内 ↑↓/Home/End 在条目间走位。Tab 直接关掉（把焦点交还给浏览器该去的地方）。 */
  const onOverflowKey = (e: ReactKeyboardEvent) => {
    const items = Array.from(ofMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"],[role="menuitemradio"]') ?? [])
    if (!items.length) return
    if (e.key === "Tab") { closeOverflow(false); return }
    const at = items.indexOf(document.activeElement as HTMLElement)
    let next = -1
    if (e.key === "ArrowDown") next = (at + 1) % items.length
    else if (e.key === "ArrowUp") next = (at - 1 + items.length) % items.length
    else if (e.key === "Home") next = 0
    else if (e.key === "End") next = items.length - 1
    if (next < 0) return
    e.preventDefault()
    items[next].focus()
  }

  /* 窄屏时收进 `⋯` 的低频动作 → 各自的处理器。
     界面语言那一组不是「一条动作」而是四个立即生效的按钮，所以在 JSX 里单写，
     但它同样只在这个浮层里出现（宽屏那份 `<select>` 带 `.etd-overflow-wide`）。 */
  /** 复制分享链接：从常驻按钮降级成 `⋯` 里的菜单项，处理器整段搬过来（逻辑一字未改） */
  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(await makeShareLink(doc))
      toast.show(t("app.copied"), "ok")
    } catch {
      toast.show(t("app.failed"), "error")
    }
  }
  const OVERFLOW_ACT: Record<string, () => void> = { versions: onVersions, share: () => void copyShare() }

  /* ── 工程名（顶栏的"文档身份"锚点）─────────────────────────────
     为什么要有它：改造前顶栏 start 区只有「logo + 产品名」，而**产品名是常量** ——
     它不告诉用户"我在编辑哪一份工程"，顶栏因此缺了一个坐标系原点。
     Framer / Figma / Linear 的顶栏中央或左上恒定有一个文档名 + 保存态，
     用户切走再切回来一眼就知道自己在哪。

     撤销：打字期间**只 begin 一次**（`touched` ref 管住），
     否则每敲一个字都进一次撤销栈，Ctrl+Z 要按十几次才能退掉一次改名。
     ——这是 AGENTS.md「就地编辑文字必须合并撤销 key」那条纪律的同一类问题。 */
  /** M12：保存成功时自增一次，用来重放脉冲动画（见渲染处 `key={savedTick}`） */
  const [savedTick, setSavedTick] = useState(0)

  /* ── M5 屏幕页签的共享下划线（2026-10）─────────────────────────────
     一条墨条 + translateX 滑动，替代原来"每个选中页签各画一条"的做法。
     测量放在 useLayoutEffect 里：要在浏览器绘制前量到位置，否则会先画在旧位置再跳。
     依赖里有 pages.length（新增/删除屏会让后面所有页签位移）与 activePage。 */
  const pagesRef = useRef<HTMLDivElement>(null)
  const [ink, setInk] = useState<{ x: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const box = pagesRef.current
    if (!box) return
    const el = box.querySelector<HTMLElement>(".etd-page-tab.on")
    if (!el) {
      setInk(null)
      return
    }
    const b = el.getBoundingClientRect()
    const r = box.getBoundingClientRect()
    // 加上 scrollLeft：屏幕条可以横向滚动，墨条在滚动内容坐标系里
    setInk({ x: b.left - r.left + box.scrollLeft, w: b.width })
  }, [doc.activePage, doc.pages.length, locale])
  //  显示的是**项目名**（`project.json` 里那个），不是 doc 的 name。
  // 两者原本可以不同：新建时 doc.name 是空的，而项目名已经落在盘上了。
  // 只读 doc.name 的结果就是打开一个有名的工程、顶栏却显示「未命名工程」——
  // 标题条上写着【我的第一个项目】，名字行却说未命名。
  const activeProject = useActiveTab()
  const projectName = activeProject?.name ?? ""
  /** 输入框自己持一份草稿：项目元数据是走 IPC 的，每打一个字都 invoke 一次无意义。 */
  const [draft, setDraft] = useState(projectName)
  /** 只有聚焦期间才用草稿：外部（启动器 / 标签条）改了名，这一栏要立刻跟上 */
  const [editing, setEditing] = useState(false)
  const nameOf = editing ? draft : projectName || (doc as { name?: string }).name || ""
  /**
   * 改名在**失焦 / 回车**时落盘，不是每打一个字。
   *
   * 有项目绑定时写 `project.json`（`updateProjectMeta` + `refreshTab`），
   * 没有时才回退到旧路径——改 doc.name。
   * 两条路径不能混：项目名在标签条上、在启动器卡片上、在盘上，
   * 只改 doc 会让那三处同时不同步。
   */
  const flushRename = async () => {
    setEditing(false)
    const v = draft.trim()
    if (!activeProject) {
      if (v && v !== (doc as { name?: string }).name) commit({ ...doc, name: v })
      return
    }
    if (!v || v === activeProject.name) return
    try {
      refreshTab(await updateProjectMeta(activeProject.id, { name: v }))
    } catch {
      setDraft(activeProject.name)
      toast.show(t("app.failed"), "error", 1600)
    }
  }

  // 命令面板「打开工程」派发的跨文件事件（App.tsx 只负责派发，打开逻辑在这里）
  useEffect(() => {
    const onOpen = () => fileRef.current?.click()
    window.addEventListener("etd:open-file", onOpen)
    return () => window.removeEventListener("etd:open-file", onOpen)
  }, [])

  // Ctrl/Cmd+S 与顶栏「保存」同义（HTML 工程）。App 的全局快捷键在父组件、注册更晚，
  // 这里用 stopImmediatePropagation 截断它，避免同一按键触发两次下载。
  //  键位走注册表（默认 `Ctrl+S`，可改绑），但 **stopImmediatePropagation 的兜底结构不许拆** ——
  //   它才是「一次按键只下载一次」的唯一保证。
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const combo = comboFromEvent(e)
      // Cmd ≡ Ctrl：注册表统一登记 `Ctrl+`，macOS 上要额外按 Ctrl 查一次。
      //  逐字段重建而非 `{...e}` —— 修饰键是原型 getter，展开会丢字段。
      const action =
        actionFor(combo, settings.keys) ??
        (e.metaKey && !e.ctrlKey
          ? actionFor(comboFromEvent({ key: e.key, ctrlKey: true, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: false } as KeyboardEvent), settings.keys)
          : undefined)
      if (action !== "save") return
      const tag = (document.activeElement?.tagName || "").toLowerCase()
      if (tag === "input" || tag === "select" || tag === "textarea") return
      e.preventDefault()
      e.stopImmediatePropagation()
      const el = document.querySelector<HTMLButtonElement>('[data-etd-save]')
      el?.click()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [settings.keys])

  const openProject = async (f: File) => {
    try {
      const text = await readFileAsText(f)
      const r = parseProject(text)
      if (!r.ok) {
        toast.show(t("project.invalid") + " · " + r.error, "error")
        return
      }
      begin()
      snapshot("打开工程前", true)
      commit(r.doc)
      toast.show(t("project.opened") + (r.warnings.length ? " · " + r.warnings[0] : ""), "ok")
    } catch {
      toast.show(t("app.failed"), "error")
    }
  }

  const openFile = async (f: File) => {
    const kind = classifyOpenFile(f.name)
    if (kind === "html") {
      try {
        const r = htmlFileToSnippet(f.name, await readFileAsText(f))
        if (!r.ok) {
          toast.show(t("project.invalid") + " · " + r.error, "error")
          return
        }
        addHtml("html", "import", r.name, 16, 16, SNIPPET_W, SNIPPET_H, r.code)
        toast.show(t("library.addComp") + " · " + r.name, "ok")
      } catch {
        toast.show(t("app.failed"), "error")
      }
      return
    }
    if (kind === "source") {
      try {
        const r = inspectSourceFile(f.name, await readFileAsText(f))
        toast.show(t("project.invalid") + " · " + (r.ok ? fileExt(f.name) : r.error), "error")
      } catch {
        toast.show(t("app.failed"), "error")
      }
      return
    }
    await openProject(f)
  }

  const saveHtml = () => {
    const name = downloadHtmlProject(doc, { name: active.name })
    toast.show(t("project.saved") + " · " + name, "ok")
    // M12：保存成功 → 顶栏保存点脉冲一次。"下载完成了"这件事在浏览器里几乎没有反馈
    // （只闪一下下载栏），给一个就地确认。
    setSavedTick((n) => n + 1)
  }

  return (
    /* 三段式布局（原来是一条 9 簇平铺、还会换行的 flex）：
       start = 身份 + 文件级动作；mid = 「我在编辑什么」（设备 + 屏幕）；
       end = 全局动作，导出是**全窗口唯一的实心 --accent**。
       换行是「网页」最强的破绽，所以 nowrap 的约束落在 `.etd-top`（shell.css），
       宽度不够时由 mid 收缩 + 屏幕条横向滚动来吸收，而不是把顶栏撑成两行。 */
    <div className="etd-top" data-tauri-drag-region="deep">
      <div className="etd-topzone etd-topzone-start">
        {/* 产品身份从「常驻文字」降级成 logo 的 title / aria-label ——
            顶栏 40px 高，常驻一行产品名是**常量信息**，占着最贵的位置却不提供方位感。
            现在这个位置让给工程名（见下），产品名悬停即可得。 */}
        <div className="etd-logo" title={t("app.title") + " · " + t("app.subtitle")} aria-label={t("app.title")} role="img">
          <img className="etd-logo-img" src={appIcon} alt="" />
        </div>
        <div className="etd-docname">
          <input
            className="etd-docname-inp"
            data-docname
            value={nameOf}
            placeholder={t("project.untitled")}
            onFocus={() => {
              setDraft(nameOf)
              setEditing(true)
            }}
            title={t("project.name")}
            aria-label={t("project.name")}
            spellCheck={false}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => void flushRename()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === "Escape") (e.target as HTMLInputElement).blur()
              e.stopPropagation()
            }}
          />
          {/* 保存态只在**出错**时出声。正常保存不在这里报（底部状态栏已经有「已保存」），
              两处都常驻同一个事实就是重复 —— 与状态栏去掉重复尺寸是同一条纪律。 */}
          {saveErr && <span className="etd-docname-err" title={t("app.saveFailed")} aria-label={t("app.saveFailed")} />}
          {/* M12 保存成功：保存点脉冲一次（260ms）。
              `key={savedTick}` 每次保存都换 key → 浏览器把动画当"新元素"重放；
              不换 key 的话第二次保存动画不会触发（同一个动画名只播一次）。
              正常态**不常驻**：常态归底部状态栏，这里只在"刚发生"时出声。 */}
          {!saveErr && savedTick > 0 && (
            <span key={savedTick} className="etd-docname-ok etd-anim-pulse" title={t("status.saved")} aria-label={t("status.saved")} />
          )}
        </div>
        <div className="pill">
          <button data-etd-save onClick={saveHtml} title={t("toolbar.saveHtml")}>
            <IcoSave size={14} />
            <span className="etd-btntext">{t("app.save")}</span>
          </button>
          <button onClick={() => fileRef.current?.click()} title={t("toolbar.openProject")}>
            <IcoOpen size={14} />
            <span className="etd-btntext">{t("app.open")}</span>
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept={OPEN_ACCEPT}
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) openFile(f)
            e.target.value = ""
          }}
        />
      </div>

      <div className="etd-topzone etd-topzone-mid">
        <select value={doc.device} onChange={(e) => setDevice(e.target.value)} className="etd-select-pill" title={t("status.device")}>
          {DEVICES.map((d) => <option key={d.id} value={d.id}>{t(d.labelKey)}</option>)}
        </select>
        {/* 屏幕条横向滚动而不是换行：屏幕数量无界，一换行顶栏就跳高。 */}
        <div className="etd-pageset" ref={pagesRef}>
          {/* M5：共享墨条。没有选中页签时（理论上不会）就不渲染。 */}
          {ink && <span className="etd-pageset-ink" style={{ transform: `translateX(${ink.x}px)`, width: ink.w }} aria-hidden="true" />}
          {doc.pages.map((p) => (
            <button key={p.id} className={"etd-page-tab" + (p.id === doc.activePage ? " on" : "")} onClick={() => switchPage(p.id)}>
              {p.name}
            </button>
          ))}
          <button className="etd-iconbtn" onClick={addPage} title={t("project.newPage")} aria-label={t("project.newPage")}>
            <IcoPlus size={14} />
          </button>
          {doc.pages.length > 1 && (
            <button className="etd-iconbtn" onClick={() => removePage(doc.activePage)} title={t("app.delete")} aria-label={t("app.delete")}>
              <IcoX size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="etd-topzone etd-topzone-end">
        {/* 协作头像：只在与别人同房时出现（`PresenceAvatars` 自己判空）。
            放在撤销/重做**之前**：它是「房间里还有谁」这种**状态**，
            而那两个是动作按钮 —— 状态在左、动作在右，与顶栏其余部分一致。 */}
        <PresenceAvatars />
        <button className="etd-iconbtn" onClick={undo} disabled={!canUndo} title={t("toolbar.undo") + " Ctrl+Z"} aria-label={t("toolbar.undo")}>
          <IcoUndo size={15} />
        </button>
        <button className="etd-iconbtn" onClick={redo} disabled={!canRedo} title={t("toolbar.redo") + " Ctrl+Y"} aria-label={t("toolbar.redo")}>
          <IcoRedo size={15} />
        </button>
        {/* 版本历史只进 `⋯`：事后回溯动作，不是画布旁随手按的。
            `.etd-overflow-wide` 这个钩子因此只剩语言下拉在用（见 shell.css 的断点块）。 */}
        {/* 左 dock 收起 / 展开。
            放这里而不是 rail 里，有两个原因：
            1) 收起后 rail 只剩 48px，再塞一个非导航按钮会让「rail = 主导航」这件事变浑；
               而 `Sidebar.test.tsx` 有一条「rail 按钮恰好覆盖 RAIL_TABS，没有多也没有少」的守卫，
               加按钮就得削弱它。
            2) 收起后这个按钮是**唯一**的唤回入口，必须始终可见 —— 顶栏最稳。
            图标随状态翻转：箭头指向面板将去的方向。字符 `«`/`»` 读不出展开还是收起，所以用图标。 */}
        <button
          className="etd-iconbtn"
          data-dock-toggle
          onClick={() => update({ dockCollapsed: !dockCollapsed })}
          title={t(dockCollapsed ? "dock.expand" : "dock.collapse")}
          aria-pressed={dockCollapsed}
        >
          {dockCollapsed ? <IcoExpand size={15} /> : <IcoCollapse size={15} />}
        </button>

        {saveErr && <span title={t("app.saveFailed")} className="etd-warnpill">{t("app.saveFailed")}</span>}

        {/* 语言切换已从顶栏移除（需求 2026-10）：它属于「第一次进来的偏好」，
            现在只出现在设置面板与首次引导里。顶栏是**干活**的地方，
            一个一年改一次的下拉不该占一个常驻位置。 */}

        {/* `⋯` 溢出菜单：zone-2 浮层。**不删控件，只重新分组** ——
            这是这次顶栏改造的纪律，所以低频动作可以退到二级，
            但上面那四个（收起面板 / 导出 / 保存打开 / ⌘K）必须留在原地。 */}
        <div className="etd-overflow">
          <button
            ref={ofTriggerRef}
            className="etd-iconbtn etd-overflow-btn"
            aria-haspopup="menu"
            aria-expanded={ofOpen}
            aria-controls="etd-overflow-menu"
            title={t("app.more")}
            aria-label={t("app.more")}
            onClick={() => (ofOpen ? closeOverflow(true) : setOfOpen(true))}
          >
            {/* U+22EF 多点省略号。见文件头：LUCIDE 子集里没有 ellipsis。 */}
            <span aria-hidden="true">⋯</span>
          </button>
          {ofOpen && (
            <>
              {/* 遮罩只负责吃掉"点到别处"这件事，它本身**不可见也不模糊**。
                  AGENTS.md 的景深纪律是「模糊只加在遮罩上、不加在卡片上」，
                  前提是遮罩**看得见**（模态那种）。一个两三条的下拉若给整屏加
                  backdrop-filter，等于为一次语言切换把整个工作区糊掉 ——
                  代价（一次全屏合成）远大于收益。所以这里：卡片不糊，遮罩也不糊。 */}
              <div className="etd-overflow-scrim" onPointerDown={() => closeOverflow(false)} />
              <div
                id="etd-overflow-menu"
                ref={ofMenuRef}
                role="menu"
                aria-label={t("app.more")}
                className="etd-overflow-menu"
                onKeyDown={onOverflowKey}
              >
                {OVERFLOW_ITEMS.map((it) => {
                  const Ico = it.Ico
                  return (
                    <button
                      key={it.key}
                      role="menuitem"
                      className="etd-overflow-item"
                      tabIndex={-1}
                      onClick={() => { OVERFLOW_ACT[it.key]?.(); closeOverflow(true) }}
                    >
                      <Ico size={15} />
                      <span>{t(it.labelKey)}</span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>

        <button onClick={onCommand} className="etd-iconbtn" title={t("shortcut.command") + " Ctrl+K"} aria-label={t("shortcut.command")}>
          <IcoSearch size={15} />
        </button>
        {/*  这里必须有图标：窄屏（≤1180px）下 `.etd-btntext` 会隐藏文字，
            没有图标的话这个按钮会退化成一个 25px 的**空心圆** ——
            用户既认不出也点不准。保存/打开/分享同理，都已配了图标。 */}
        <button onClick={onPreview} className="etd-btn" title={t("toolbar.preview")} aria-label={t("toolbar.preview")}>
          <IcoPlay size={14} />
          <span className="etd-btntext">{t("toolbar.preview")}</span>
        </button>
        {/* 复制分享链接进 `⋯`（见 OVERFLOW_ITEMS）：分享是一次性外发动作，不常驻占位。 */}
        {/* 全窗口唯一的主动作。火花（`FxSpark`）只挂这一处：
            强调名额本来就稀缺（见上方 `.etd-btn-primary` 注释），
            按下时给一次爆发反馈正好落在「我刚触发了一件大事」这个语义上。 */}

        <button onClick={onExport} className="etd-btn etd-btn-primary" data-tour="export">
          <FxSpark />
          {t("toolbar.export")}
        </button>
      </div>
    </div>
  )
}

/**
 * 标题栏外壳：**两行 + 一列**。
 *
 * ```
 * ┌──────────────────────────────────────────┬─────────────┐
 * │ ① Toolbar（保存 / 设备 / 屏幕 / 导出）      │             │
 * ├──────────────────────────────────────────┤ 最小化      │
 * │ ② ProjectTabs（每个打开的项目一个标签）      │ 最大化      │  ← 跨越两行
 * ├──────────────────────────────────────────┤ 关闭        │
 * │ ③ 主区（画布 / AI 面板）                    │             │
 * └──────────────────────────────────────────┴─────────────┘
 * ```
 *
 * ## 为什么窗口控件要独立成「一列」而不是躺在顶栏末尾
 *
 * 需求原话是「改在整个软件窗口的右上角，**不要受标签页栏的影响**」。
 * 原来它挂在 Toolbar 的 end 区末尾，于是标签条一变宽、或者标签数量一变，
 * 三个系统按钮就跟着左右漂 —— 用户的肌肉记忆（右上角）被破坏。
 * 让它独立、绝对定位在标题栏右上角，位置就与标签数量彻底无关。
 *
 *  高度只取工具栏那一行（`--top-h`）：窗口按钮属于**窗口的那一条**，
 * 不属于标签条所在的行。标签条因此铺到窗口右缘（不再为按钮留白），
 * 右上角不会出现「方框下方还有一条空条」。
 *
 * ## 为什么标签条单独一行而不是塞进 Toolbar
 *
 * 一个项目标签是 224px 宽（opencode 的 `w-56`）。窗口 1600px 时 6 个标签就占满一行，
 * 而 Toolbar 自己的 start/mid/end 三区加起来已经 700px+。塞进同一行等于标签条
 * 永远在「被挤扁」的状态，而用户明确要的就是「标签改长、像 opencode 一样」。
 * 第二行给了它整行宽度，标签才能保持 224px 并在溢出时横向滚动。
 */
export function Titlebar(props: {
  onOpenLauncher: () => void
  onSwitchProject: (id: string) => void
  onCloseProject: (id: string) => void
}) {
  const tabs = useTabs()
  const active = useActiveTab()
  return (
    /*  `data-tauri-drag-region="deep"` 挂在**整条标题栏**而不是只挂工具栏：
        macOS 的窗口可以抓住标题栏任意空白处拖动，项目标签条那一行也是标题栏。
        Tauri 注入的脚本会自动排除 button / input / select / a，所以标签本身仍可点击，
        只有空白与行内留白变成拖动区（双击同样触发最大化）。 */
    <div className="etd-titlebar" data-tauri-drag-region="deep">
      <div className="etd-titlebar-main">
        {/* 四个浮层的开关住在主区里（`App`），所以顶栏按钮走 `lib/shellbus`
            的一跳事件，而不是把四个回调从 Boot 穿到这里再穿回去。 */}
        <Toolbar
          onPreview={() => emitShell("preview")}
          onExport={() => emitShell("export")}
          onCommand={() => emitShell("command")}
          onVersions={() => emitShell("versions")}
        />
        <ProjectTabs
          tabs={tabs}
          activeId={active?.id ?? null}
          onSelect={props.onSwitchProject}
          onClose={props.onCloseProject}
          onReorder={moveTab}
          onNew={props.onOpenLauncher}
        />
      </div>
      {/* 窗口控件只在 Tauri 下渲染（见 WindowControls），浏览器里返回 null。
          所以浏览器里这一列整个不存在，也不为它留白。 */}
      <WindowControls />
    </div>
  )
}