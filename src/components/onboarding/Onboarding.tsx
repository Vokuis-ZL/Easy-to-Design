/**
 * 首次进入的引导 —— 形态参考 **ClassIsland 的欢迎向导**。
 *
 * ## 从 ClassIsland 借了什么
 *
 * ClassIsland（`Views/WelcomeWindow.axaml` + `Views/WelcomePages/*`）的做法是：
 * 一个**居中的固定尺寸向导窗**，一页只问一件事，底部一排**圆形图标按钮**
 * （上一步 / 下一步 / 完成），页与页之间是**横向滑动 + 淡入**（`PageSlide 300ms`
 * + `CrossFade`，缓动 `0.76,0,0.24,1`），最后一页是「完成」页。
 *
 * 这里照这个骨架做，但**多一段聚光巡游** —— 因为 ClassIsland 的向导配完就能用，
 * 而这个工具的「能用」是「知道东西在哪」。所以：
 *
 * 1. `welcome` 欢迎 + 语言（一页只问一件事）
 * 2. `ai` 接入模型（可跳过，直接复用设置里那张 `ConfigCard`）
 * 3. `handoff` 已配完、等编辑器挂载（不渲染任何东西）
 * 4. `tour` 七步聚光巡游，说明卡**跟着目标移动**
 * 5. `finish` 完成页
 *
 * ## 为什么要在「进入软件时」就出现
 *
 * 启动流程是 splash → **启动页（选工程）** → 编辑器。引导原来挂在 `App` 里，
 * 也就是「先选一个工程、进编辑器」之后才出现 —— 用户第一步看到的是启动页，
 * 而那一步他没有任何指引。所以挂载点上移到 `Boot`：欢迎与 AI 配置压在启动页上，
 * 巡游要等编辑器挂载（它要指向真实元素），于是用 `handoff` 这一站过渡。
 *
 * ## 说明卡为什么会「走」
 *
 * 位置用 `transform: translate3d()` 表达（`geometry.ts` 的 `placeTip` 算坐标），
 * 切换步骤时只改 transform，浏览器做一次合成层过渡 —— 于是卡片是**滑**过去的，
 * 不是跳过去的。只动 transform 也是 DESIGN_RULES R5.2 的硬要求。
 * 聚光同理，但走 FLIP：位置直接落到新目标（只算一次布局），再用
 * `translate + scale` 从旧位置补偿着演完（见 `Spot`）。
 *
 * 目标元素缺失（窄屏折叠、还没渲染）时：洞收成全屏遮罩，说明卡落在屏幕中央。
 * 教程永远不该因为布局差异而卡住或崩掉。
 */
import { useEffect, useRef, useState } from "react"
import { useG11n } from "../g11n-context"
import ConfigCard, { type Translator } from "../ai/ConfigCard"
import { loadAiSettings, saveAiSettings } from "../../lib/ai/orchestrator"
import { LOCALES, LOCALE_META, type Locale } from "../../lib/g11n"
import { LUCIDE } from "../../lucide/icons"
import appIcon from "../../../src-tauri/icons/icon.png"
import { isOnboarded, markOnboarded } from "../../lib/onboarding"
import { usePrefs } from "../use-prefs"
import { flipOf, placeTip, TIP_W, type Box } from "./geometry"
import { useTargetBox } from "./useTargetBox"

interface TourStep {
  id: string
  sel: string
}

/** 巡游路线：从「东西在哪」到「怎么交付」。顺序就是一次真实的工作流。 */
const TOUR: TourStep[] = [
  { id: "parts", sel: '[data-rail="parts"]' },
  { id: "canvas", sel: ".etd-stage" },
  { id: "inspector", sel: ".etd-right" },
  { id: "ai", sel: '[data-rail="ai"]' },
  { id: "lib", sel: '[data-rail="lib"]' },
  { id: "export", sel: '[data-tour="export"]' },
  { id: "settings", sel: '[data-rail="settings"]' },
]

const TOUR_LEN = TOUR.length

type Stage =
  | { kind: "welcome" }
  | { kind: "ai" }
  /**
   * 引导创建项目（2026-10 需求）。
   *
   * 这一步**故意不挡点击**：用户要真的去点启动页的「新建」。
   * 所以它没有 `.etd-onb-block`，靠「项目建好 → editorReady」自动往下走 ——
   * 让用户「点一下就走」，比让他点两次「下一步」顺得多。
   */
  | { kind: "create" }
  /** 配完 AI、等编辑器挂载。这一站**不画任何东西**（启动页要能被操作）。 */
  | { kind: "handoff" }
  | { kind: "tour"; i: number }
  | { kind: "finish" }

/** 总页数：欢迎 + AI + 巡游七步 + 完成。进度条按它算。 */
const TOTAL = TOUR_LEN + 3

const progressOf = (s: Stage): number => {
  if (s.kind === "welcome") return 0
  if (s.kind === "ai" || s.kind === "handoff") return 1
  if (s.kind === "create") return 2
  if (s.kind === "tour") return 3 + s.i
  return TOTAL - 1
}

export default function Onboarding({ editorReady = false }: { editorReady?: boolean }) {
  const { t, locale, setLocale } = useG11n()
  /**
   * 只在**首次进入**显示。
   *
   * 两个来源都要看：localStorage 的 `etd.onboarded.v1`（引导自己写的）与
   * `Settings.onboarded`（偏好存储里的旧字段）。任一为「看过」就不再弹 ——
   * 之前只认前者，一旦偏好那边被重置/迁移过，用户就会每次启动都被挡一次。
   */
  const prefs = usePrefs()
  /**
   * 只在**首次进入**显示。
   *
   * 判据是 `etd.onboarded.v1`（`finish()` 里与 `Settings.onboarded` 一起写）。
   *  不要在初值里再读 `prefs.settings.onboarded` —— 没有 PrefsProvider 的环境
   * （测试、以及任何直接挂载本组件的场景）会读到不同的值，导致「明明没看过却不显示」。
   * 两个存储的同步放在 `finish()` 里做，那里一定有两个 provider。
   */
  const [done, setDone] = useState(() => isOnboarded())
  const [raw, setRaw] = useState<Stage>({ kind: "welcome" })
  /** 前进 / 后退方向。说明卡的内容按它从左或从右滑入（ClassIsland 的 PageSlide）。 */
  const [dir, setDir] = useState<1 | -1>(1)
  const [settings, setSettings] = useState(() => loadAiSettings(safeStorage()))

  /**
   * `handoff → tour` 是**派生**的，不是 effect。
   *
   * 用 effect 把 `editorReady` 同步进 state 会在同一帧多渲染一次，而且触发
   * `react-hooks/set-state-in-effect`（这条规则不是洁癖：它拦的正是「用 state 缓存
   * 外部输入」这类会让数据流分叉的写法）。派生表达式没有这个问题。
   */
  const stage: Stage = raw.kind === "handoff" && editorReady ? { kind: "tour", i: 0 } : raw
  const tour = stage.kind === "tour" ? stage : null
  const { box: measured, vw, vh } = useTargetBox(tour ? TOUR[tour.i].sel : null)
  /**
   * 只有巡游页才有聚光。
   *
   *  必须显式清掉：`useTargetBox(null)` 会**保留上一次的量测**（它没有理由在
   * selector 变 null 时把状态清空，那会在切页时多一次渲染）。不清的后果是
   * 完成页上还留着一个上一步的洞 —— 实测就是这样，最后一步的「设置」图标一直亮着。
   */
  const box = tour ? measured : null

  const finish = () => {
    markOnboarded()
    // `Settings.onboarded` 是旧入口留下的「用法状态」字段。现在没人读它，
    // 但两份真相同时存在时**两边都要写** —— 否则将来谁去读那边都会读到 false。
    prefs.update({ onboarded: true })
    setDone(true)
  }

  const go = (next: Stage, d: 1 | -1 = 1) => {
    setDir(d)
    setRaw(next)
  }

  const advance = () => {
    if (stage.kind === "welcome") return go({ kind: "ai" })
    if (stage.kind === "ai") return go({ kind: "create" })
    if (stage.kind === "create") return go(editorReady ? { kind: "tour", i: 0 } : { kind: "handoff" })
    if (stage.kind === "tour") {
      if (stage.i >= TOUR_LEN - 1) return go({ kind: "finish" })
      return go({ kind: "tour", i: stage.i + 1 })
    }
    if (stage.kind === "finish") return finish()
  }

  const back = () => {
    if (stage.kind === "tour" && stage.i > 0) return go({ kind: "tour", i: stage.i - 1 }, -1)
    if (stage.kind === "tour") return go({ kind: "create" }, -1)
    if (stage.kind === "create") return go({ kind: "ai" }, -1)
    if (stage.kind === "finish") return go({ kind: "tour", i: TOUR_LEN - 1 }, -1)
    if (stage.kind === "ai") return go({ kind: "welcome" }, -1)
  }

  /**
   * 键盘：Enter 下一步、Esc 全部跳过、← 上一步。
   *
   *  焦点在输入框里时**只认 Esc** —— AI 配置那一步全是输入框，
   * Enter 必须留给「这个输入框自己」（选厂商、确认 Key），否则用户敲回车
   * 会被向导抢走、跳到下一页。
   *
   * 不写依赖数组：`advance` 每个 stage 都是新的闭包，而重挂一个 window 监听
   * 的代价远小于「闭包里读到上一页的 stage」这种最难受的 bug。
   */
  useEffect(() => {
    if (done || stage.kind === "handoff") return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const typing = !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)
      if (e.key === "Escape") {
        e.preventDefault()
        finish()
        return
      }
      if (typing) return
      if (e.key === "Enter") {
        e.preventDefault()
        advance()
      } else if (e.key === "ArrowLeft" && stage.kind !== "welcome") {
        e.preventDefault()
        back()
      } else if (e.key === "ArrowRight") {
        e.preventDefault()
        advance()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  // `handoff` 是「等编辑器」的一站，屏幕上什么都不该有 —— 遮罩也不该压住启动页。
  if (done || stage.kind === "handoff") return null

  const prog = progressOf(stage) / (TOTAL - 1)

  return (
    <div className="etd-onb" role="dialog" aria-modal="true" aria-label={t("onb.title")} data-testid="onboarding">
      {/* 拦点击：引导期间是模态的（否则用户会在教程进行中改坏画布）。
          它没有背景 —— 压暗由下面那层负责。
           `create` 这一步**不拦**：用户必须真的去点启动页的「新建」，
          拦住了这一步就成了「让你建项目但不让你点按钮」。 */}
      {stage.kind === "create" ? null : <div className="etd-onb-block" aria-hidden="true" />}
      {/* 有目标：用一块「外阴影」挖洞（阴影 = 压暗，盒子本身是透明的洞）。
          没有目标（窄屏折叠 / 还没渲染）：整屏压暗。 */}
      {box ? <Spot box={box} /> : <div className="etd-onb-scrim" aria-hidden="true" />}

      {stage.kind === "tour" ? (
        <Tip
          box={box}
          vw={vw}
          vh={vh}
          t={t}
          i={stage.i}
          dir={dir}
          onNext={advance}
          onBack={back}
          onSkip={finish}
        />
      ) : (
        <div className="etd-onb-card" data-testid="onb-card">
          {/* 进度条：ClassIsland 用 Frame 的导航历史表示「走到哪了」，这里用一条 2px。 */}
          <div className="etd-onb-prog" role="progressbar" aria-label={t("onb.progress", { pct: Math.round(prog * 100) })}>
            <i style={{ transform: "scaleX(" + prog.toFixed(3) + ")" }} />
          </div>

          <div className="etd-onb-head">
            <span className="etd-onb-badge">{t("onb.badge")}</span>
            <button type="button" className="etd-onb-skip" onClick={finish} data-testid="onb-skip">
              {t("onb.skipAll")}
            </button>
          </div>

          <div className="etd-onb-body">
            <div key={stage.kind} className={"etd-onb-slide " + (dir === 1 ? "is-next" : "is-back")}>
              {stage.kind === "welcome" && (
                <>
                  <div className="etd-onb-hero">
                    <Mark />
                    <span className="etd-onb-word">Easy to Design</span>
                  </div>
                  <h2>{t("onb.welcome.t")}</h2>
                  <p>{t("onb.welcome.d")}</p>
                  <div className="etd-onb-langs" role="radiogroup" aria-label={t("set.lang")}>
                    {LOCALES.map((l) => (
                      <button
                        key={l}
                        type="button"
                        role="radio"
                        aria-checked={locale === l}
                        className={"etd-onb-lang" + (locale === l ? " on" : "")}
                        onClick={() => setLocale(l as Locale)}
                      >
                        {LOCALE_META[l].label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {stage.kind === "ai" && (
                <>
                  <h2>{t("onb.ai.t")}</h2>
                  <p>{t("onb.ai.d")}</p>
                  <div className="etd-onb-config">
                    <ConfigCard
                      settings={settings}
                      onChange={(next) => {
                        setSettings(next)
                        saveAiSettings(safeStorage(), next)
                      }}
                      onDone={advance}
                      t={t}
                    />
                  </div>
                </>
              )}

              {stage.kind === "create" && (
                <>
                  <div className="etd-onb-hero">
                    <Mark />
                    <span className="etd-onb-word">Easy to Design</span>
                  </div>
                  <h2>{t("onb.create.t")}</h2>
                  <p>{t("onb.create.d")}</p>
                  <ol className="etd-onb-recap">
                    <li>{t("onb.create.s1")}</li>
                    <li>{t("onb.create.s2")}</li>
                  </ol>
                </>
              )}
              {stage.kind === "finish" && (
                <>
                  <div className="etd-onb-hero">
                    <Mark />
                  </div>
                  <h2>{t("onb.finish.t")}</h2>
                  <p>{t("onb.finish.d")}</p>
                  <ol className="etd-onb-recap">
                    <li>{t("onb.finish.tip1")}</li>
                    <li>{t("onb.finish.tip2")}</li>
                    <li>{t("onb.finish.tip3")}</li>
                  </ol>
                </>
              )}
            </div>
          </div>

          <div className="etd-onb-foot">
            {stage.kind !== "welcome" && (
              <button type="button" className="etd-onb-ghost" onClick={back} data-testid="onb-back">
                {t("onb.prev")}
              </button>
            )}
            <span className="etd-onb-grow" />
            <button
              type="button"
              className="etd-onb-primary"
              onClick={advance}
              data-testid={
                stage.kind === "welcome" ? "onb-start" : stage.kind === "ai" ? "onb-ai-next" : stage.kind === "create" ? "onb-create" : "onb-finish"
              }
            >
              {stage.kind === "welcome"
                ? t("onb.start")
                : stage.kind === "ai"
                  ? t("onb.aiSkip")
                  : stage.kind === "create"
                    ? t("onb.create.cta")
                    : t("onb.finish.cta")}
              <ChevronRight />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** 聚光四周留的呼吸。洞比目标大一圈，目标的边缘才不会被描边压住。 */
const SPOT_PAD = 6

/**
 * 聚光：一个贴着目标、**没有背景**的盒子，靠 `box-shadow: 0 0 0 9999px` 把四周压暗。
 *
 * 换目标时不改 CSS 过渡（那要动 left/top/width/height，逐帧 layout），而是：
 * 布局一次落到新矩形，然后 `flipOf()` 算出「从旧矩形到新矩形」的反向补偿，
 * 用 Web Animations 把它从补偿值演回 0 —— 全程只动 transform。
 *
 * 只在 `box` 变化时播；静止时几何是精确的（不是停在动画的中间帧）。
 */
function Spot({ box }: { box: Box }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const prev = useRef<Box | null>(null)

  useEffect(() => {
    const el = ref.current
    const from = prev.current
    prev.current = box
    // `Element.animate` 是 Web Animations API：WebView2 / Safari 都有，
    // 但 jsdom 没有 —— 缺了就当「不播动画」，绝不让教程因为动效而崩掉。
    if (!el || !from || reducedMotion() || typeof el.animate !== "function") return
    const f = flipOf(from, box, SPOT_PAD)
    // 目标没动就别播：某些步骤的目标 rect 完全一样（例如两次都量到同一块）
    if (Math.abs(f.dx) < 1 && Math.abs(f.dy) < 1 && Math.abs(f.sx - 1) < 0.01 && Math.abs(f.sy - 1) < 0.01) return
    el.animate(
      [
        { transform: `translate(${f.dx}px, ${f.dy}px) scale(${f.sx}, ${f.sy})` },
        { transform: "none" },
      ],
      { duration: 260, easing: "cubic-bezier(.32,.72,0,1)" },
    )
  }, [box])

  return (
    <div
      ref={ref}
      className="etd-onb-hole"
      aria-hidden="true"
      style={{
        left: box.left - SPOT_PAD,
        top: box.top - SPOT_PAD,
        width: box.width + SPOT_PAD * 2,
        height: box.height + SPOT_PAD * 2,
      }}
    />
  )
}

/** 动效降级：系统级 prefers-reduced-motion 与应用内的「减弱」都算。 */
function reducedMotion(): boolean {
  if (typeof window === "undefined") return false
  if (document.documentElement.dataset.motion === "reduced") return true
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
}

/**
 * 说明卡。
 *
 * 它自己**不做动画**：位置由父层的 transform 过渡负责（滑过去），
 * 内容由 keyed 的 `.etd-onb-slide` 负责（淡入 + 横向 14px）。
 * 两件事分开，是因为「卡片移动」和「卡片换内容」不是同一个节拍 ——
 * 合在一起会让移动中的卡片同时闪内容，看起来像卡了。
 */
function Tip({
  box,
  vw,
  vh,
  t,
  i,
  dir,
  onNext,
  onBack,
  onSkip,
}: {
  box: Box | null
  vw: number
  vh: number
  t: Translator
  i: number
  dir: 1 | -1
  onNext: () => void
  onBack: () => void
  onSkip: () => void
}) {
  const place = placeTip(box, vw, vh)
  const step = TOUR[i]
  const last = i === TOUR_LEN - 1
  const vertical = place.side === "left" || place.side === "right"

  return (
    <div
      className="etd-onb-tip"
      data-side={place.side}
      style={{ width: TIP_W, transform: "translate3d(" + place.x + "px," + place.y + "px,0)" }}
      role="dialog"
      aria-label={t("onb.tour." + step.id + ".t")}
      data-testid="onb-tip"
    >
      <span
        className="etd-onb-caret"
        style={vertical ? { top: place.caret } : { left: place.caret }}
        aria-hidden="true"
      />

      <div className="etd-onb-tip-head">
        <span className="etd-onb-count">{t("onb.stepOf", { n: i + 1, total: TOUR_LEN })}</span>
        <div className="etd-onb-dots" aria-hidden="true">
          {TOUR.map((s, k) => (
            <span key={s.id} className={"etd-onb-dot" + (k === i ? " on" : "") + (k < i ? " done" : "")} />
          ))}
        </div>
        <button type="button" className="etd-onb-skip" onClick={onSkip} data-testid="onb-skip">
          {t("onb.skipAll")}
        </button>
      </div>

      <div key={step.id} className={"etd-onb-slide " + (dir === 1 ? "is-next" : "is-back")}>
        <b>{t("onb.tour." + step.id + ".t")}</b>
        <p>{t("onb.tour." + step.id + ".d")}</p>
      </div>

      <div className="etd-onb-nav">
        <button
          type="button"
          className="etd-onb-round"
          onClick={onBack}
          title={t("onb.prev")}
          aria-label={t("onb.prev")}
          data-testid="onb-prev"
        >
          <ChevronLeft />
        </button>
        <span className="etd-onb-grow" />
        <button
          type="button"
          className="etd-onb-round is-accent"
          onClick={onNext}
          title={last ? t("onb.done") : t("onb.next")}
          aria-label={last ? t("onb.done") : t("onb.next")}
          data-testid="onb-next"
        >
          {last ? <Check /> : <ChevronRight />}
        </button>
      </div>
    </div>
  )
}

/**
 * 应用标记 —— **用真实的应用图标**（`src-tauri/icons/icon.png`）。
 *
 * 改前这里是一枚手画的「画布 + 一个点」几何标，注释写着「没有现成的 logo 资源」——
 * 但图标一直都在（关于页与启动页都在用），于是教学页显示的是**第三个** logo。
 * 一个应用同时存在三个 logo，是最容易被用户当成「这不是同一个软件」的地方。
 */
function Mark() {
  return (
    <span className="etd-onb-mark" aria-hidden="true">
      <img className="etd-onb-mark-img" src={appIcon} alt="" width={30} height={30} />
    </span>
  )
}

const ChevronRight = () => {
  const I = LUCIDE["chevron-right"]
  return I ? <I size={14} /> : null
}
const ChevronLeft = () => {
  const I = LUCIDE["chevron-left"]
  return I ? <I size={14} /> : null
}
const Check = () => {
  const I = LUCIDE["check"]
  return I ? <I size={14} /> : null
}

/** localStorage 在 webview 里可能抛（隐私模式）；引导不该因此打不开。 */
function safeStorage() {
  try {
    return typeof localStorage === "undefined" ? null : localStorage
  } catch {
    return null
  }
}
