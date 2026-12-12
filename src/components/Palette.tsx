import AboutPanel from "./AboutPanel";
import SettingsPanel from "./SettingsPanel";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ANIMS, AVATAR_PH, BG_PH, COVER_PH, THEMES } from "../data"
import { RAIL_TABS, railTabOf } from "../lib/rail-tabs"
import { docToLint } from "../lib/lint-doc"
import { lintDoc } from "../lib/lint"
import { isDefaultSettings } from "../lib/settings"
import { LOCALE_META, type Locale } from "../lib/g11n"
import { loadAiSettings } from "../lib/ai/orchestrator"
import { useStore } from "../store/context"
import { usePrefsRuntime } from "./use-prefs-runtime"
import Layers from "./Layers"
import ThemePanel from "./ThemePanel"
import LintPanel from "./LintPanel"
import CollabPanel from "./collab/CollabPanel"
import AiStudio2 from "./ai/AiStudio2"
import { setAiActive } from "../lib/aipanel"
import { onBuildApplied } from "../lib/ai/focus-canvas"
import { setAiOpen, useAiOpen } from "../lib/aipanel"
import { useCollabSync } from "../lib/collab-sync"
import { useG11n } from "./g11n-context"
import { useToast } from "./toast-context"
import { Node } from "../node"
import { matchesKind, PALETTE_GROUPS, specOf } from "../lib/spec"
import { kindIcon } from "../lib/kindicon"
import { LUCIDE } from "../lucide/icons"
import { ANIM_GROUPS, isLoopAnim } from "../lib/anim"
import type { CanvasComp, PartKind } from "../types"

const IMG: Record<string, string> = { avatar: AVATAR_PH, cover: COVER_PH, bg: BG_PH }
const FAVK = "easy-to-design-fav-v1"
function loadFav(): string[] {
  try {
    return JSON.parse(localStorage.getItem(FAVK) || "[]")
  } catch {
    return []
  }
}

const PREVIEW_MS = 900

/** 只为 rail 蓝点读一次 AI 设置；读不到就当没填 Key（复用 orchestrator 的键名，不另写一份） */
function loadAiSettingsProbe(): { apiKey?: string } | null {
  try {
    return loadAiSettings(typeof localStorage === "undefined" ? null : localStorage)
  } catch {
    return null;
  }
}

/**
 * 偏好不是「设置面板的事」，是**整个编辑器**的事：外壳深浅 / 动效强度必须在
 * 应用一启动就生效，而不是等用户想起来去打开设置。
 *
 * 左侧 dock 是唯一常驻挂载点，所以启动时由这里调一次 `usePrefsRuntime()`。
 * 同一份偏好还顺带供 rail 的蓝点与 tooltip 摘要读 —— **一份 state**，
 * 不会出现「rail 说浅色、面板说深色」。
 */
export default function Palette() {
  const { doc, setTheme, setDrag, setLib, updateComp, lib } = useStore()
  const libOpen = !!lib
  const { t } = useG11n()
  const toast = useToast()
  const { settings: prefs, update: patch } = usePrefsRuntime()
  const [tab, setTab] = useState("parts")
  /**
   * AI 分区比别的分区宽（见 `lib/aipanel.ts` 的 `AI_DOCK`）。宽度由 App 施加，
   * 而 tab 的持有者在这里 —— 所以只在切页签时把状态推过去，不把宽度搬进本组件。
   */
  useEffect(() => { setAiActive(tab === "ai") }, [tab])

  /**
   * AI 把设计建进画布后，把用户从 AI 面板带回左侧栏（task 6）。
   * 否则「AI 说建好了」而屏幕上还是聊天界面 —— 结果等于没显示。
   */
  useEffect(
    () =>
      onBuildApplied(() => {
        setTab((cur) => (cur === "ai" ? "parts" : cur))
      }),
    [],
  )
  useEffect(() => () => setAiActive(false), [])
  /**
   * 设置面板是**模态**，状态放这里而不是 `tab`。
   *
   * 它不是 dock 的一个 tab：dock 卡片实际只有 188px 宽，七个分区塞不下
   * （实测「界面语言」一条有 5 个选项，在 188px 里折成三四行）。
   * 做成模态后用 `.etd-modal-card` 的 1080px 双列排布。
   * 状态放组件里是对的：模态关掉就该卸载，偏好本身在 localStorage，不依赖这个 state。
   */
  const [setOpen, setSetOpen] = useState(false)
  const [collabOpen, setCollabOpen] = useState(false)
  const [q, setQ] = useState("")
  const [animQ, setAnimQ] = useState("")
  const [previewAnim, setPreviewAnim] = useState("fadeIn")
  const [replay, setReplay] = useState(0)
  const [fav, setFav] = useState<string[]>(loadFav)
  /** 移动高亮块：量出当前 tab 按钮的位置，切换时平滑滑动 */
  const railRefs = useRef(new Map<string, HTMLButtonElement>())
  const [pill, setPill] = useState({ y: 0, h: 0 })
  /** rail 脱离文档流固定到视口，高度与右侧卡片内容无关；top 由 dock 量出后写回 */
  const dockRef = useRef<HTMLDivElement>(null)
  const [railTop, setRailTop] = useState<number | null>(null)

  /** 画布 ⇄ 局域网房间的双向同步。左 dock 是唯一常驻挂载点，所以挂在它这里。 */
  useCollabSync()

  const aiOpen = useAiOpen()

  /**
   * 顶栏那个 AI 按钮 → 左侧栏切到 AI 分区。
   *
   *  这是**唯一**把「顶栏按钮」和「左栏分区」连起来的地方。两边的开关都在
   * `lib/aipanel.ts` 的模块级状态里（理由见那个文件），但「切到哪个分区」是左栏
   * 自己的事 —— 在按钮那边硬塞 `setTab` 需要 prop drilling 穿过 Boot → App → Palette
   * 三层，而它们互不相识。
   *
   * 用**渲染期调整 state**（React 官方那套 derived-state 写法）而不是 setState 效果：
   * 后者在这一帧会连锁重渲染两次，而且 `react-hooks/set-state-in-effect` 正是为此存在。
   */
  const [lastAi, setLastAi] = useState(aiOpen)
  if (aiOpen !== lastAi) {
    setLastAi(aiOpen)
    if (aiOpen) {
      setTab("ai")
      setSetOpen(false)
      setCollabOpen(false)
    }
  }

  // 收起状态下打开 AI 必须把 dock 放出来，否则「点了 AI 按钮什么都没发生」。
  // 这是对**外部系统**（偏好存储）的写，所以留在效果里 —— 渲染期写存储是副作用。
  useEffect(() => {
    if (aiOpen && prefs.dockCollapsed) patch({ dockCollapsed: false })
  }, [aiOpen, prefs.dockCollapsed, patch])

  const pillY = pill.y
  const pillH = pill.h

  useLayoutEffect(() => {
    const el = railRefs.current.get(libOpen ? "lib" : collabOpen ? "collab" : tab)
    if (!el) return
    const box = el.getBoundingClientRect()
    const parent = el.parentElement
    if (!parent) return
    const base = parent.getBoundingClientRect()
    setPill({ y: el.offsetTop || box.top - base.top, h: el.offsetHeight || box.height })
  }, [tab, libOpen, collabOpen])

  useLayoutEffect(() => {
    const dock = dockRef.current
    if (!dock) return
    const sync = () => setRailTop(dock.getBoundingClientRect().top)
    sync()
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(sync) : null
    ro?.observe(dock)
    window.addEventListener("resize", sync)
    return () => {
      ro?.disconnect()
      window.removeEventListener("resize", sync)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(FAVK, JSON.stringify(fav))
    } catch {
      void 0
    }
  }, [fav])
  const toggleFav = (k: string) => setFav((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k]))

  /** [tab key, Lucide icon name, g11n label key] */
  const TABS: [string, string, string][] = RAIL_TABS.map((r) => [r.id, r.icon, r.labelKey])

  /**
   * 底部常驻组 = `RAIL_TABS` 里所有 `pinned` 项，按表里的顺序（设置 → 关于）。
   * **从表里读而不是写死两个 id**：写死过一次就分叉过一次（新增设置时它会静默地
   * 混进上面的普通组，贴在灵感库旁边而不是底部）。
   */
  const PINNED = TABS.filter((x) => railTabOf(x[0])?.pinned)

  /**
   * rail 的「有内容」提示：一个 6px 蓝点，不加数字不加角标 —— m3e 那种克制是对的。
   * 只在「用户还没去看过、且确实有事」时才亮：自检有未处理问题 / 已套了品牌皮肤 / AI 填了 Key。
   * 设置项的蓝点 = 「偏好被改过、不是出厂值」—— 这是用户唯一会想回来看的信号。
   */
  const railHint = useMemo(() => {
    const issues = lintDoc(docToLint(doc))
    return {
      checks: issues.some((x) => x.severity === "error" || x.severity === "warn"),
      theme: !!doc.m3.brand,
      ai: !!(loadAiSettingsProbe() as { apiKey?: string } | null)?.apiKey,
      settings: !isDefaultSettings(prefs),
    };
  }, [doc, prefs]);

  /**
   * rail 悬浮标签除原生 `title` 外还补一句「里面有多少东西 / 现在是什么状态」——
   * 3802 素材 / 467 图标 / 75 品牌这些数字过去完全不可见。
   * 设置项同理：光写「设置」用户不知道当前是深色还是浅色。
   */
  const railTitle = (key: string, label: string) => {
    if (key === "lib") return label + " · " + t("library.stats");
    if (key === "settings") {
      const parts: string[] = [
        prefs.shell === "system" ? t("set.shellSystem") : prefs.shell === "dark" ? t("set.shellDark") : t("set.shellLight"),
      ];
      if (prefs.motion === "reduced") parts.push(t("set.motionReduced"));
      if (prefs.lang) parts.push(LOCALE_META[prefs.lang as Locale]?.label ?? prefs.lang);
      return label + " · " + parts.join(" · ");
    }
    return label;
  };

  const railTab = (x: [string, string, string], i: number) => {
    const Icon = LUCIDE[x[1]]
    const on =
      x[0] === "lib"
        ? libOpen
        : x[0] === "settings"
          ? setOpen
          : x[0] === "collab"
            ? collabOpen
            : x[0] === "ai"
              ? tab === "ai" && !collabOpen
              : tab === x[0] && !collabOpen
    // 「灵感库」历史上没进 pinned 表但视觉上要缩略图间距，所以两个来源都认
    const pinned = !!railTabOf(x[0])?.pinned || x[0] === "lib"
    const dot = railHint[x[0] as keyof typeof railHint]
    const label = t(x[2])
    return (
      <button
        key={x[0]}
        data-rail={x[0]}
        data-dot={dot ? "1" : undefined}
        ref={(el) => {
          if (el) railRefs.current.set(x[0], el)
        }}
        title={railTitle(x[0], label)}
        className={(on ? "on " : "") + (pinned ? "pinned" : "")}
        onClick={() => {
          // 收起状态下点 rail 必须把面板**放出来**。
          //
          // 之前只切 tab，于是：dockbody 是 `display:none` → tab 切了但屏幕上
          // 一个像素都没变 → 用户看到的是「左栏消失了，点 rail 也没用」。
          // 而 rail 是**唯一常驻的主导航**，点主导航却没反应是最糟的一类交互故障。
          //
          // 顺带覆盖三个「会开出别的东西」的 tab：灵感库 / 设置 / 组件 等一律先展开，
          // 免得用户开完模态回来看还是空的白板、以为自己的面板坏了。
          if (prefs.dockCollapsed) patch({ dockCollapsed: false })
          if (x[0] === "collab") setCollabOpen(true)
          else {
            //  协作卡片**占满整个面板体**，所以选任何别的分区都必须先关掉它 ——
            // 不关就是「点了图层，屏幕上还是协作卡片」，主导航点不动是最糟的一类故障。
            if (collabOpen) setCollabOpen(false)
            if (x[0] === "lib") setLib(true)
            else if (x[0] === "settings") setSetOpen(true)
            else {
              // AI 分区与顶栏那个 AI 按钮共用一份开合状态（`lib/aipanel.ts`）：
              // 顶栏按钮高亮、rail 选中态、AI 面板挂不挂，全看它一个值。
              // 切去别的分区必须**关掉**它 —— 否则顶栏按钮一直亮着而左栏没有 AI。
              if (x[0] === "ai") setAiOpen(true)
              else if (aiOpen) setAiOpen(false)
              setTab(x[0])
            }
          }
        }}
        style={i === 0 ? { marginTop: 0 } : undefined}
      >
        <span className="etd-rail-ico">{Icon ? <Icon size={18} /> : null}</span>
        <span className="etd-rail-cap">{label}</span>
        {dot && <i className="etd-rail-dot" aria-hidden="true" />}
      </button>
    )
  }

  const searched = useMemo(() => {
    const list = PALETTE_GROUPS.flatMap((g) => g.kinds)
    if (!q.trim()) return null
    return list.filter((k) => matchesKind(k, q))
  }, [q])

  const demoComp: CanvasComp = useMemo(
    () => ({
      id: "animdemo",
      kind: "primary",
      x: 0,
      y: 0,
      w: 150,
      h: 52,
      text: t("part.primary"),
      icon: "",
      src: "",
      variant: "filled",
      anim: previewAnim,
      duration: PREVIEW_MS,
      delay: 0,
      loop: isLoopAnim(previewAnim),
      radius: 16,
      link: "",
      back: false,
      gid: "",
      locked: false,
      note: "",
      on: true,
      htmlId: "",
      htmlCode: "",
      hidden: false,
    }),
    [previewAnim, t],
  )

  const hoverAnim = (id: string) => {
    setPreviewAnim(id)
    setReplay((k) => k + 1)
  }

  const applyAnim = (id: string) => {
    if (!doc.selected) {
      toast.show(t("anims.noSelection"), "warn")
      return
    }
    updateComp(doc.selected, { anim: id, duration: 700, delay: 0, loop: isLoopAnim(id) }, "anim")
    toast.show(t("anims.applySelected") + " · " + t("anim." + id), "ok", 1400)
  }

  /** 一个部件 = 一行：图标 + 名称（+ 可选收藏）。拖拽手柄就是整行。 */
  const partRow = (k: PartKind, label: string, withFav: boolean) => {
    const Icon = LUCIDE[kindIcon(k)]
    return (
      <div
        key={k}
        className="etd-row-item"
        style={{ touchAction: "none" }}
        title={k}
        onPointerDown={(e) => setDrag({ type: "part", kind: k, img: IMG[k] }, e.clientX, e.clientY)}
      >
        <span className="etd-row-ico">{Icon ? <Icon size={13} /> : null}</span>
        <span className="etd-row-label">{label}</span>
        {withFav && (
          <button
            className={"etd-row-act etd-row-fav" + (fav.includes(k) ? " on" : "")}
            title={t("palette.favorites")}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => toggleFav(k)}
          >
            ★
          </button>
        )}
      </div>
    )
  }

  const animRow = (id: string) => {
    const on = previewAnim === id
    return (
      <div
        key={id}
        className={"etd-row-item" + (on ? " on" : "")}
        title={t("anims.applySelected")}
        onMouseEnter={() => hoverAnim(id)}
        onClick={() => applyAnim(id)}
        onPointerDown={(e) => setDrag({ type: "anim", anim: id }, e.clientX, e.clientY)}
      >
        <span className="etd-row-ico">
          <span
            key={on ? replay : 0}
            className={"mini anim-" + id}
            style={{ animationDuration: PREVIEW_MS + "ms", animationIterationCount: on && isLoopAnim(id) ? "infinite" : 1 }}
          />
        </span>
        <span className="etd-row-label">{t("anim." + id)}</span>
      </div>
    )
  }

  const animMatches = ANIMS.filter((a) => (t("anim." + a.id) + " " + a.id).toLowerCase().includes(animQ.trim().toLowerCase()))

  return (
    <div className="etd-dock" ref={dockRef}>
      <div className="etd-rail" style={railTop == null ? undefined : { top: railTop }}>
        {/* 选中指示条：与启动页左缘那条同形，**位置和高度都跟着当前按钮走**。
            过渡用 top/height（skyline-launcher 的做法）：按钮等高时高度不变，
            只有 top 在动；哪天 rail 里出现不等高的项，高度会自己跟上。 */}
        <span
          className="etd-rail-ind"
          style={{ top: pillY, height: pillH, opacity: pillH > 0 ? 1 : 0 }}
          aria-hidden="true"
        />
        {TABS.map((x, i) => (railTabOf(x[0])?.pinned ? null : railTab(x, i)))}
        <span className="etd-rail-spacer" />
        {PINNED.map((x) => railTab(x, TABS.indexOf(x)))}
      </div>
      <div className="etd-dockbody">
        {/* keyed 容器：切分区时整块内容做一次位移淡入（不 key 就只有首次挂载会动） */}
        <div className="etd-dock-swap" key={collabOpen ? "collab" : tab}>
        {/* 协作卡片**占满整个面板体**，而不是跟分区内容并排。
            它曾经被直接挂在 `.etd-dock` 上，而那是 `flex-direction:row` —— 于是它成了
            一个 flex item，与 `.etd-dockbody` **左右并排**，各拿一半宽度，
            变成一条 93px 宽的窄条。挂错父节点是这个布局问题的全部原因。 */}
        {collabOpen ? (
          <CollabPanel onClose={() => setCollabOpen(false)} />
        ) : (
          <>
        {tab === "parts" && (
          <div className="etd-sheet etd-pane-swap" key={tab}>
            <section className="etd-sec">
              <div className="etd-sec-head">{t("palette.presets")}</div>
              <div className="etd-themes">
                {THEMES.map((x) => (
                  <button
                    key={x.key}
                    className={"etd-theme theme-" + x.key + (doc.theme === x.key ? " on" : "")}
                    aria-pressed={doc.theme === x.key}
                    onClick={() => setTheme(x.key)}
                  >
                    <span className="etd-theme-swatch" aria-hidden="true" />
                    <span className="etd-theme-txt">
                      <b className="etd-theme-name">{t("skin." + x.key)}</b>
                      <i className="etd-theme-desc">{t("skin." + x.key + "Desc")}</i>
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section className="etd-sec">
              <div style={{ padding: "10px 12px" }}>
                <input value={q} placeholder={t("palette.searchParts")} onChange={(e) => setQ(e.target.value)} style={{ width: "100%" }} />
              </div>
            </section>

            {fav.length > 0 && !q && (
              <section className="etd-sec">
                <div className="etd-sec-head">{t("palette.favorites")}</div>
                <div className="etd-rows">{fav.map((k) => partRow(k as PartKind, t(specOf(k).labelKey), false))}</div>
              </section>
            )}

            {searched && (
              <section className="etd-sec">
                <div className="etd-sec-head">
                  {t("app.search")} · {searched.length}
                </div>
                <div className="etd-rows">
                  {searched.map((k) => partRow(k, t(specOf(k).labelKey), false))}
                  {!searched.length && <div className="etd-row-item">{t("palette.noMatch")}</div>}
                </div>
              </section>
            )}

            {!searched &&
              PALETTE_GROUPS.map((g) => (
                <section className="etd-sec" key={g.key}>
                  <div className="etd-sec-head">{t(g.labelKey)}</div>
                  <div className="etd-rows">{g.kinds.map((k) => partRow(k, t(specOf(k).labelKey), true))}</div>
                </section>
              ))}
          </div>
        )}
        {tab === "layers" && <Layers />}
        {tab === "anims" && (
          <div className="etd-sheet etd-pane-swap" key={tab}>
            <section className="etd-sec">
              <div className="etd-sec-head">{t("anims.hint")}</div>
              <div className="etd-anim-stage">
                <div className="etd-anim-demo" key={replay} style={{ width: 150, height: 52 }}>
                  <Node c={demoComp} skin={doc.theme} m3={doc.m3} />
                </div>
                <div className="etd-anim-meta">
                  <b>{t("anim." + previewAnim)}</b>
                  <button onClick={() => setReplay((k) => k + 1)}>{t("anims.replay")}</button>
                </div>
                <div style={{ fontSize: "var(--fs-11)", opacity: 0.62, textAlign: "center" }}>{t("anims.hint2")}</div>
              </div>
              <div style={{ padding: "0 12px 12px" }}>
                <input value={animQ} placeholder={t("anims.search")} onChange={(e) => setAnimQ(e.target.value)} style={{ width: "100%" }} />
              </div>
            </section>

            {animQ.trim() ? (
              <section className="etd-sec">
                <div className="etd-sec-head">
                  {t("app.search")} · {animMatches.length}
                </div>
                <div className="etd-rows">
                  {animMatches.map((a) => animRow(a.id))}
                  {!animMatches.length && <div className="etd-row-item">{t("ui.empty")}</div>}
                </div>
              </section>
            ) : (
              ANIM_GROUPS.map((g) => (
                <section className="etd-sec" key={g.key}>
                  <div className="etd-sec-head">{t("animGroup." + g.key)}</div>
                  <div className="etd-rows">{g.ids.filter((id) => ANIMS.some((a) => a.id === id)).map(animRow)}</div>
                </section>
              ))
            )}
          </div>
        )}
        {tab === "theme" && <ThemePanel />}
        {tab === "checks" && <LintPanel />}
        {tab === "lib" && null}
        {/* AI 对话：左侧栏的一个分区。opencode 桌面端就是这样 —— 聊天与导航同栏，
            右栏始终留给「改选中组件」这件事。 */}
        {tab === "ai" && <AiStudio2 t={t} />}
        {tab === "about" && <AboutPanel />}
          </>
        )}
        </div>
      </div>
      {setOpen && (
        <SettingsPanel
          onOpenAi={() => { setSetOpen(false); setAiOpen(true); setTab("ai") }}
          onClose={() => setSetOpen(false)}
        />
      )}
    </div>
  )
}