import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { useG11n } from "./g11n-context"
import { WindowControls } from "./WindowControls"
import appIcon from "../../src-tauri/icons/icon.png"
import {
  DEFAULT_LANGUAGE,
  PROJECT_ICONS,
  PROJECT_LANGUAGES,
  createProject,
  listProjects,
  type ProjectLanguage,
  type ProjectMeta,
} from "../lib/workspace"

/**
 * The launcher: shown on **every** start, before any document is on screen.
 *
 * Two views behind one rail, borrowed from the skyline-launcher's `NavigationRail`
 * (icon over label, `aria-current` on the active entry, rail pinned to the left edge).
 * The project grid borrows its card shape from that launcher's `GlassCard` — but the
 * transliteration matters: ETD's glass is a `--sh-4` hairline card on an opaque
 * surface, **never** a `backdrop-filter`. Blur belongs on the scrim, not on a card
 * (DESIGN_RULES R3.1), and a launcher whose cards are translucent reads as a widget
 * rather than as a place where your projects live.
 *
 * Language labels reuse the existing `export.*` keys — a project declares the same
 * `Platform` ids the exporters consume, so a second set of names would be a second
 * truth for the same six things.
 */
export function Launcher(props: {
  /** Report a project the user picked, or one they just created. */
  onOpen: (meta: ProjectMeta) => void
  /** Non-null when a project is already open: offers "back to it". */
  activeId?: string | null
  onBack?: () => void
  /** 首屏工程列表加载完成（无论成功失败）—— 启动动画的 appReady 用它。 */
  onReady?: () => void
  /** 启动动画阶段：控制品牌区 gating 与组件缓入（见 launcher.css）。 */
  bootPhase?: "hold" | "reveal" | "logo"
}) {
  const { t } = useG11n()
  const [view, setView] = useState<"projects" | "new">("projects")
  /**
   * 左缘指示条的位置与高度。照 skyline-launcher 的 `NavigationRail`：
   * 量当前项（`aria-current="page"`）的 offsetTop / offsetHeight，
   * 过渡交给 CSS（top/height 0.28s）—— 所以切视图时它是**滑**过去的。
   */
  const railRef = useRef<HTMLElement | null>(null)
  const [ind, setInd] = useState({ top: 0, height: 0, ready: false })
  useLayoutEffect(() => {
    const nav = railRef.current
    if (!nav) return
    const el = nav.querySelector<HTMLElement>('[aria-current="page"]')
    if (!el) {
      setInd((v) => (v.ready ? { ...v, ready: false } : v))
      return
    }
    const top = el.offsetTop
    const height = el.offsetHeight
    setInd((v) => (v.ready && v.top === top && v.height === height ? v : { top, height, ready: true }))
  }, [view])
  const [projects, setProjects] = useState<ProjectMeta[]>([])
  const [root, setRoot] = useState("")
  const [name, setName] = useState("")
  const [desc, setDesc] = useState("")
  const [icon, setIcon] = useState<string>(PROJECT_ICONS[0])
  const [lang, setLang] = useState<ProjectLanguage>(DEFAULT_LANGUAGE)
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    const listing = await listProjects()
    setProjects(listing.projects)
    setRoot(listing.root)
  }, [])

  useEffect(() => {
    let dead = false
    // Fail open: a listing that cannot be read must still leave a usable launcher
    // (you can always create a project), so the error is swallowed, not thrown.
    // Chained off `listProjects()` directly instead of through `refresh()`: the state
    // writes then land in a promise callback (a real async boundary) rather than in the
    // effect body, which is what `react-hooks/set-state-in-effect` is about.
    listProjects()
      .then((listing) => {
        if (dead) return
        setProjects(listing.projects)
        setRoot(listing.root)
        props.onReady?.()
      })
      .catch(() => {
        if (!dead) setProjects([])
        // 读不出列表也算「就绪」：启动动画不能因为一次读盘失败而永远停在 logo 上
        props.onReady?.()
      })
    return () => {
      dead = true
    }
    // `onReady` 由 Boot 用 useCallback 固定，不会因为父级重渲而重复拉列表
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = useCallback(async () => {
    if (!name.trim()) {
      // Validated here rather than by disabling the button: a disabled control gives no
      // reason, and the one thing this form cannot do is guess a project name for you.
      setErr(t("lch.nameRequired"))
      return
    }
    setErr("")
    setBusy(true)
    try {
      const meta = await createProject({ name, description: desc, icon, language: lang })
      await refresh()
      setView("projects")
      props.onOpen(meta)
    } catch (e) {
      setErr(e instanceof Error ? e.message : t("app.failed"))
    } finally {
      setBusy(false)
    }
  }, [name, desc, icon, lang, props, refresh, t])

  return (
    <div className="etd-lch" data-anim={props.bootPhase}>
      {/* 启动器也是一扇 `decorations:false` 的窗 —— 没有这三个按钮，用户在启动器上
          就没法最小化/最大化/关掉程序。非 Tauri 时 WindowControls 自己返回 null。 */}
      <div className="etd-lch-wc">
        <WindowControls />
      </div>
      {/* 左列 = 品牌区 + rail。品牌区占住窗口**左上角**（rail 不再从 y=0 开始），
          rail 的高度因此从品牌区下沿算起 —— 用户要的就是「侧边栏往下调」。 */}
      <div className="etd-lch-side">
        <div className="etd-lch-brand">
          {/* `data-boot-logo` = 启动动画的 FLIP 目标；visibility:hidden 时仍有布局与 rect */}
          <img className="etd-lch-brand-ico" data-boot-logo src={appIcon} alt="" width={22} height={22} />
          <b className="etd-lch-brand-name">Easy to Design</b>
        </div>
        <nav className="etd-lch-rail" aria-label={t("lch.title")} ref={railRef}>
        {/* 左缘 3px 指示条：跟着当前视图滑（与编辑器 rail 同一套语言） */}
        <span
          className="etd-lch-rail-ind"
          aria-hidden="true"
          style={{ top: ind.top, height: ind.height, opacity: ind.ready ? 1 : 0 }}
        />
        <button
          type="button"
          className="etd-lch-rail-btn"
          aria-current={view === "projects" ? "page" : undefined}
          onClick={() => setView("projects")}
        >
          <span className="etd-lch-rail-ico" aria-hidden>
            ▦
          </span>
          <span className="etd-lch-rail-cap">{t("lch.navProjects")}</span>
        </button>
        <button
          type="button"
          className="etd-lch-rail-btn"
          aria-current={view === "new" ? "page" : undefined}
          onClick={() => setView("new")}
        >
          <span className="etd-lch-rail-ico" aria-hidden>
            ＋
          </span>
          <span className="etd-lch-rail-cap">{t("lch.navNew")}</span>
        </button>
        </nav>
      </div>

      <main className="etd-lch-main">
        {/* keyed：切视图时内容做一次横向滑动淡入（不 key 就只有首次挂载会动） */}
        <div className="etd-lch-swap" key={view}>
        <header className="etd-lch-head">
          <div className="etd-lch-head-txt">
            <h1 className="etd-lch-head-title">{view === "new" ? t("lch.newTitle") : t("lch.title")}</h1>
            {view === "projects" && root ? <p className="etd-lch-head-root">{root}</p> : null}
          </div>
          {props.activeId && props.onBack ? (
            <button type="button" className="etd-lch-btn" onClick={props.onBack}>
              {t("lch.back")}
            </button>
          ) : null}
        </header>

        {view === "new" ? (
          //  真 `<form>` 而不是 `<div onClick>`：名称框里按回车就该提交，
          // 这是用户唯一不需要鼠标就能完成的路径。`<div>` 版要额外手接 keydown，
          // 而且读屏软件不会把输入框和「创建」按钮关联成一个表单。
          <form
            className="etd-lch-form"
            onSubmit={(e) => {
              e.preventDefault()
              void submit()
            }}
          >
            <label className="etd-lch-field">
              <span className="etd-lch-field-name">{t("lch.name")}</span>
              <input
                className="etd-lch-input"
                value={name}
                placeholder={t("lch.namePlaceholder")}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="etd-lch-field">
              <span className="etd-lch-field-name">{t("lch.desc")}</span>
              <input
                className="etd-lch-input"
                value={desc}
                placeholder={t("lch.descPlaceholder")}
                onChange={(e) => setDesc(e.target.value)}
              />
            </label>

            <div className="etd-lch-field">
              <span className="etd-lch-field-name">{t("lch.icon")}</span>
              <div className="etd-lch-icons">
                {PROJECT_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    className="etd-lch-icon"
                    aria-pressed={ic === icon}
                    onClick={() => setIcon(ic)}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>

            <div className="etd-lch-field">
              <span className="etd-lch-field-name">{t("lch.language")}</span>
              <div className="etd-lch-langs">
                {PROJECT_LANGUAGES.map((l) => (
                  <button
                    key={l}
                    type="button"
                    className="etd-lch-lang"
                    aria-pressed={l === lang}
                    onClick={() => setLang(l)}
                  >
                    {t("export." + l)}
                  </button>
                ))}
              </div>
            </div>

            {err ? (
              <p className="etd-lch-err" role="alert">
                {err}
              </p>
            ) : null}

            <div className="etd-lch-actions">
              <button type="button" className="etd-lch-btn" onClick={() => setView("projects")}>
                {t("app.cancel")}
              </button>
              {/* `type="submit"`：让它走表单提交，于是回车与点击走**同一条**代码路径。
                  `onClick={submit}` + `type="button"` 会分裂成两条 —— 将来给 submit
                  加了校验，回车那条就会漏掉。 */}
              <button type="submit" className="etd-lch-btn etd-lch-btn-primary" disabled={busy}>
                {t("lch.create")}
              </button>
            </div>
          </form>
        ) : projects.length === 0 ? (
          <div className="etd-lch-empty">
            <p className="etd-lch-empty-mark" aria-hidden>
              ✦
            </p>
            <p className="etd-lch-empty-title">{t("lch.empty")}</p>
            <p className="etd-lch-empty-hint">{t("lch.emptyHint")}</p>
            <button type="button" className="etd-lch-btn etd-lch-btn-primary" onClick={() => setView("new")}>
              {t("lch.navNew")}
            </button>
          </div>
        ) : (
          <ul className="etd-lch-grid">
            {projects.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className="etd-lch-card"
                  onClick={() => props.onOpen(p)}
                  title={p.description || p.name}
                >
                  <span className="etd-lch-card-icon" aria-hidden>
                    {p.icon}
                  </span>
                  <span className="etd-lch-card-name">{p.name}</span>
                  {p.description ? <span className="etd-lch-card-desc">{p.description}</span> : null}
                  <span className="etd-lch-card-meta">
                    <span className="etd-lch-card-lang">{t("export." + p.language)}</span>
                    <time className="etd-lch-card-time" dateTime={p.updatedAt}>
                      {stamp(p.updatedAt)}
                    </time>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        </div>
      </main>
    </div>
  )
}

/** An unreadable timestamp shows as nothing rather than as "Invalid Date". */
function stamp(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString()
}