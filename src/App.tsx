import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import Palette from "./components/Palette"
import Canvas from "./components/Canvas"
import Inspector from "./components/Inspector"
import CodePanel from "./components/CodePanel"
import PromptPanel from "./components/PromptPanel"
import Library from "./components/Library"
import ExportPanel from "./components/ExportPanel"
import VersionsPanel from "./components/VersionsPanel"
import CommandPalette, { type Command } from "./components/CommandPalette"
import Splitter from "./components/Splitter"
import StatusBar from "./components/StatusBar"
import FloatFx from "./components/FloatFx"
import AgentImportPanel from "./components/AgentImportPanel"
import { LUCIDE } from "./lucide/icons"
import type { CanvasComp, LibDrag, PartKind } from "./types"
import { useStore } from "./store/context"
import {PANEL_LIMITS, 
  availableForLeft,
  availableForRight,
  clampPanel,
  loadLayout,
  resetPanel,
  resizePanel,
  saveLayout,
  type LayoutState,
} from "./lib/layout"
import { AI_DOCK, fitAiWidth, useAiActive } from "./lib/aipanel"
import { installBrowserKeyBlock } from "./lib/browser-keys"
import { onShell } from "./lib/shellbus"
import { Node } from "./node"
import { runRadii } from "./material"
import { deviceFrame } from "./lib/device-frame"
import { applyShareHash } from "./share"
import { useG11n } from "./components/g11n-context"
import { useToast } from "./components/toast-context"
import { usePrefsRuntime } from "./components/use-prefs-runtime"
import { usePrefs } from "./components/use-prefs"
import { actionFor, comboFromEvent } from "./lib/shortcuts"
import { SAMPLE_MARKER, sampleDoc } from "./lib/sample"
import { RECENT_MAX } from "./lib/settings"
import { PALETTE_GROUPS, specOf } from "./lib/spec"
import { THEMES } from "./data"

const SPRING = { type: "spring", stiffness: 360, damping: 26, mass: 1 } as const
const EASE = [0.2, 0, 0, 1] as const
/** 断点：视口窄于此值走 Mobile 布局（窗口缩放需实时切换） */
const MOBILE_VW = 760
/** 模块级：StrictMode 双跑锁回调时抑制「另一标签页」重复/误报（同一会话最多提示一次） */
let tabLockRequested = false
let tabLockWarned = false
function variants(t: string, back: boolean, spring: boolean) {
  const tr = spring ? SPRING : ({ duration: 0.42, ease: EASE } as const)
  const dir = t === "slideLeft" ? -1 : t === "slide" ? 1 : 0
  const ver = t === "slideUp" ? 1 : t === "slideDown" ? -1 : 0
  if (t === "fade") return { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.3 } }, exit: { opacity: 0, transition: { duration: 0.3 } } }
  if (t === "expand") return { initial: { opacity: 0, scale: back ? 1.06 : 0.92 }, animate: { opacity: 1, scale: 1, transition: tr }, exit: { opacity: 0, scale: back ? 0.92 : 1.06, transition: tr } }
  if (t === "none") return { initial: {}, animate: {}, exit: {} }
  return {
    initial: { opacity: 0, x: dir * 320 * (back ? -1 : 1), y: ver * 420 * (back ? -1 : 1) },
    animate: { opacity: 1, x: 0, y: 0, transition: tr },
    exit: { opacity: 0.6, x: dir * -96 * (back ? -1 : 1), y: ver * -96 * (back ? -1 : 1), transition: tr },
  }
}

function Preview({ close }: { close: () => void }) {
  const { doc } = useStore()
  const { t } = useG11n()
  const [pid, setPid] = useState(doc.activePage)
  const [hist, setHist] = useState<{ id: string; t: string }[]>([])
  const [anim, setAnim] = useState({ t: "fade", back: false })
  const [off, setOff] = useState({ x: 0, y: 0, op: 1 })
  /** 预览态的临时交互状态：打字 / 拨开关只改这里，绝不写进文档 */
  const [draft, setDraft] = useState<Record<string, { text?: string; on?: boolean }>>({})
  const patchText = (id: string, v: string) => setDraft((d) => ({ ...d, [id]: { ...d[id], text: v } }))
  const patchOn = (id: string, v: boolean) => setDraft((d) => ({ ...d, [id]: { ...d[id], on: v } }))
  const live = (c: CanvasComp) => ({ ...c, text: draft[c.id]?.text ?? c.text, on: draft[c.id]?.on ?? c.on })
  const page = doc.pages.find((p) => p.id === pid) || doc.pages[0]
  const spring = doc.m3.motion === "expressive"
  const touch = useRef<{ x: number; y: number; dir: string; peek: string; canScrollY: boolean } | null>(null)
  const go = (id: string, tr: string) => {
    if (!id || id === pid) return
    setHist((h) => [...h, { id: pid, t: tr }])
    setAnim({ t: tr, back: false })
    setPid(id)
    setOff({ x: 0, y: 0, op: 1 })
  }
  const back = () => {
    setHist((h) => {
      if (!h.length) return h
      const prev = h[h.length - 1]
      setAnim({ t: prev.t, back: true })
      setPid(prev.id)
      setOff({ x: 0, y: 0, op: 1 })
      return h.slice(0, -1)
    })
  }
  const v = variants(anim.t, anim.back, spring)
  const lr = runRadii(page.comps.filter((c) => !c.hidden).map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, w: c.w, h: c.h })), doc.m3.shape, doc.m3.brand ? doc.m3.brand.radius : undefined)
  const W = page.w
  const H = page.h
  /**
   * 设备外框：几何在 `lib/device-frame.ts`（纯函数，有测试），这里只负责上色。
   *
   * 机身色写死深色而不是走 `--surf`：手机/平板的边框是**硬件**，不跟着应用主题变
   * —— 浅色主题下给手机套一圈白色边框，看起来像页面被裁掉了。
   * 描边模式用 1px 半透明白而不是 `--line`：预览浮层永远是深色遮罩，
   * `--line` 是给浅色面板用的，落在遮罩上等于没有。
   */
  const df = deviceFrame(doc.device)
  /**
   * 预览是**屏幕框**，不是一张会随窗口滚动的长图。
   *
   * 两条硬约束（需求 2026-11）：
   *  1. 设备整机必须**始终完整可见** —— 以前外层 `.etd-preview` 自己 overflow:auto，
   *     又用 flex 居中，机身比视口高时顶部会被裁掉、且滚不回去。
   *     现在外层永不滚动，改为按视口把整机等比缩到放得下（最大 1:1，不放大）。
   *  2. 滚动只发生在**屏幕内**（见 `.etd-preview-screen` 的 overflow + overscroll-behavior），
   *     外层连一像素都不滚，所以「看长页面」不会把整个预览顶走。
   */
  const wrap = useRef<HTMLDivElement | null>(null)
  const fw = W + df.bezel * 2
  const fh = H + df.bezel * 2
  const [fit, setFit] = useState(1)
  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      // 24px 是外层 padding（见 styles.css 的 .etd-preview），两边各留一份。
      const s = Math.min(1, (r.width - 48) / fw, (r.height - 48) / fh)
      // 0.2 是下限：再小就没有可读性了，宁可让它占到边（此时屏幕内仍可滚）。
      setFit(Math.max(0.2, Math.floor(s * 1000) / 1000))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [fw, fh])
  return (
    <>
      <div className="etd-preview" ref={wrap} onClick={close}>
        <div
          className="etd-preview-device"
          style={{
            width: fw,
            height: fh,
            // 全局 `*{box-sizing:border-box}`，所以 padding 吃在宽高里 ——
            // 外框必须写成「屏幕 + 2×机身」，否则屏幕会溢出右边／下边各一个机身宽。
            padding: df.bezel,
            borderRadius: df.outer,
            background: df.solid ? "#0B0B0E" : "transparent",
            boxShadow: df.solid
              ? "0 24px 60px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.07)"
              : "0 0 0 1px rgba(255,255,255,.16), 0 24px 60px rgba(0,0,0,.45)",
            transform: `scale(${fit})`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <AnimatePresence mode="popLayout">
            <motion.div key={pid} className={"etd-preview-screen" + (page.bgCls ? " " + page.bgCls : "")} style={{ width: W, height: H, borderRadius: df.screen, boxShadow: "none", background: page.bg, backgroundSize: page.bgSize || undefined, x: off.x, y: off.y, opacity: off.op }} initial={v.initial} animate={v.animate} exit={v.exit}
              /* 屏幕是可滚动区域 → 必须能被键盘聚焦，否则用键盘的人滚不动它
                 （内容超出屏幕框时，这是唯一的滚动入口）。 */
              tabIndex={0}
              role="region"
              aria-label={page.name}
              /*  手势从**机身**挪到**屏幕**（需求 2026-11）：翻页是"在屏幕上划"，
                  不是"在手机边框上划"。顺带解决一个冲突 —— 屏幕内可以竖向滚动了，
                  纵向拖动要先让给滚动，只有内容装得下时才当翻页手势。 */
              onPointerDown={(e) => {
                const el = e.currentTarget as HTMLElement
                touch.current = {
                  x: e.clientX,
                  y: e.clientY,
                  dir: "",
                  peek: "",
                  canScrollY: el.scrollHeight > el.clientHeight + 1,
                }
              }}
              onPointerMove={(e) => {
                const g = touch.current
                if (!g) return
                const dx = e.clientX - g.x
                const dy = e.clientY - g.y
                if (!g.dir && Math.hypot(dx, dy) > 8) {
                  if (Math.abs(dx) > Math.abs(dy)) { g.dir = dx < 0 ? "left" : "right"; g.peek = dx < 0 ? page.swipeLeft : page.swipeRight }
                  // 屏内可滚时纵向手势属于滚动，不抢
                  else if (!g.canScrollY) { g.dir = dy < 0 ? "up" : "down"; g.peek = dy < 0 ? page.swipeUp : page.swipeDown }
                }
                if (g.dir && g.peek) {
                  const along = g.dir === "left" || g.dir === "right" ? dx : dy
                  setOff({ x: g.dir === "left" || g.dir === "right" ? along : 0, y: g.dir === "up" || g.dir === "down" ? along : 0, op: 1 - Math.min(0.4, Math.abs(along) / 800) })
                }
              }}
              onPointerUp={(e) => {
                const g = touch.current
                touch.current = null
                if (!g || !g.peek) { setOff({ x: 0, y: 0, op: 1 }); return }
                const dx = e.clientX - g.x
                const dy = e.clientY - g.y
                const along = g.dir === "left" || g.dir === "right" ? dx : dy
                const prog = Math.abs(along) / (g.dir === "left" || g.dir === "right" ? W : H)
                if (prog > 0.25) {
                  const tr = g.dir === "left" ? "slide" : g.dir === "right" ? "slideLeft" : g.dir === "up" ? "slideUp" : "slideDown"
                  go(g.peek, tr)
                } else setOff({ x: 0, y: 0, op: 1 })
              }}
              onPointerCancel={() => { touch.current = null; setOff({ x: 0, y: 0, op: 1 }) }}
            >
              {page.comps.filter((c) => !c.hidden).map((c) => (
                <div key={c.id} style={{ position: "absolute", left: c.x, top: c.y, width: c.w, height: c.h, borderRadius: c.radius, cursor: c.link ? "pointer" : "default" }} onClick={() => { if (c.link) go(c.link, "slide") }}>
                  <motion.div style={{ width: "100%", height: "100%" }} whileTap={c.link ? { scale: 0.96 } : undefined}>
                    <Node
                      c={live(c)}
                      skin={doc.theme}
                      m3={doc.m3}
                      radii={lr.get(c.id)}
                      live={{ live: true, onText: patchText, onToggle: patchOn }}
                    />
                  </motion.div>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      {/* 悬浮操作条：固定在视口右上角，不随预览内容移动。
          以前是两个裸 `<button>` —— 用的是浏览器默认样式，在深色遮罩上是一对
          浅灰系统按钮。现在走应用的胶囊语言（同 `.etd-btn` 的尺寸与圆角）。 */}
      <div className="etd-preview-bar">
        {hist.length > 0 && (
          <button type="button" className="etd-preview-act" onClick={back} aria-label={t("action.back")} title={t("action.back")}>
            ←
          </button>
        )}
        <button type="button" className="etd-preview-act" onClick={close}>
          {t("app.close")}
        </button>
      </div>
    </>
  )
}

function HelpPanel({ close }: { close: () => void }) {
  const { t } = useG11n()
  const rows: [string, string][] = [
    ["P", "shortcut.preview"],
    ["0", "shortcut.fit"],
    ["Ctrl/⌘ + Z", "shortcut.undo"],
    ["Ctrl/⌘ + Shift + Z", "shortcut.redo"],
    ["Ctrl/⌘ + C", "shortcut.copy"],
    ["Ctrl/⌘ + V", "shortcut.paste"],
    ["Ctrl/⌘ + X", "shortcut.cut"],
    ["Ctrl/⌘ + D", "shortcut.duplicate"],
    ["Ctrl/⌘ + A", "shortcut.selectAll"],
    ["Ctrl/⌘ + G", "shortcut.group"],
    ["Ctrl/⌘ + Shift + G", "shortcut.ungroup"],
    ["Ctrl/⌘ + S", "shortcut.save"],
    ["Ctrl/⌘ + E", "shortcut.export"],
    ["Ctrl/⌘ + K", "shortcut.command"],
    ["Delete", "shortcut.delete"],
    ["Space + 拖拽", "shortcut.pan"],
    ["↑ ↓ ← →", "shortcut.nudge"],
    ["Ctrl/⌘ + 滚轮", "shortcut.zoom"],
  ]
  return (
    <div className="etd-modal" onClick={close}>
      <div className="etd-modal-card" style={{ width: "min(520px,92vw)" }} onClick={(e) => e.stopPropagation()}>
        <div className="etd-modal-head">
          <h3>{t("shortcut.title")}</h3>
          <button className="etd-close" onClick={close}>{t("app.close")}</button>
        </div>
        <div className="etd-modal-body">
          {rows.map(([k, key]) => (
            <div key={k} style={{ display: "flex", gap: 10, padding: "6px 2px", fontSize: 12, borderBottom: "1px solid rgba(0,0,0,.06)" }}>
              <code style={{ minWidth: 150, fontFamily: "ui-monospace,Consolas,monospace" }}>{k}</code>
              <span style={{ opacity: 0.8 }}>{t(key)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Mobile() {
  const { doc, active, addComp, select, updateComp, removeComp } = useStore()
  const { t } = useG11n()
  const [sheet, setSheet] = useState(false)
  const c = active.comps.find((x) => x.id === doc.selected)
  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "var(--ui-bg)", padding: 12, gap: 10 }}>
      <div style={{ fontWeight: 800, letterSpacing: "-.01em" }}>{t("app.title")} · {active.name}</div>
      <div style={{ flex: 1, overflow: "auto", display: "flex", justifyContent: "center", alignItems: "flex-start" }}>
        <div style={{ position: "relative", width: active.w, height: active.h, background: active.bg, backgroundSize: active.bgSize || undefined, borderRadius: 20, overflow: "hidden", border: "1px solid rgba(0,0,0,.12)", boxShadow: "var(--sh-3)", flexShrink: 0 }}>
          {active.comps.filter((q) => !q.hidden).map((q) => (
            <div key={q.id} style={{ position: "absolute", left: q.x, top: q.y, width: q.w, height: q.h, outline: doc.selected === q.id ? "2px solid #111" : "none" }} onClick={() => { select(q.id); setSheet(true) }}>
              <Node c={q} skin={doc.theme} m3={doc.m3} />
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => addComp("button", active.w / 2 - 80, active.h / 2)} className="etd-fab">+</button>
      {sheet && (
        <div style={{ background: "var(--surf)", borderRadius: 16, padding: 12, display: "flex", flexDirection: "column", gap: 8, border: "1px solid var(--line)", boxShadow: "var(--sh-3)" }}>
          {c ? (
            <>
              <label style={{ fontSize: 12 }}>{t("inspector.text")}<input value={c.text} onChange={(e) => updateComp(c.id, { text: e.target.value }, "text")} style={{ width: "100%" }} /></label>
              <label style={{ fontSize: 12 }}>{t("inspector.variant")}<select value={c.variant} onChange={(e) => updateComp(c.id, { variant: e.target.value })}><option value="filled">{t("variant.filled")}</option><option value="tonal">{t("variant.tonal")}</option><option value="outlined">{t("variant.outlined")}</option></select></label>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => removeComp(c.id)}>{t("app.delete")}</button>
                <button onClick={() => setSheet(false)}>{t("app.close")}</button>
              </div>
            </>
          ) : <button onClick={() => setSheet(false)}>{t("app.close")}</button>}
        </div>
      )}
    </div>
  )
}

function LibGhost({ lib }: { lib: LibDrag }) {
  const Icon = lib.kind === "licon" ? LUCIDE[lib.htmlId] : null
  return (
    <div className="etd-ghost-lib" style={{ borderRadius: 12, overflow: "hidden" }}>
      {lib.kind === "html" && lib.code ? (
        <iframe title={lib.name} srcDoc={lib.code} sandbox="" />
      ) : Icon ? (
        <div className="etd-ghost-lib-icon">
          <Icon size={30} />
        </div>
      ) : (
        <div className="etd-ghost-lib-icon" />
      )}
      <span>{lib.name}</span>
    </div>
  )
}

function DragGhost() {
  const { drag, dragPos, doc } = useStore()
  const { t } = useG11n()
  if (!drag) return null
  if (drag.type === "anim") {
    return <div style={{ position: "fixed", left: dragPos.x + 14, top: dragPos.y + 14, zIndex: 999, pointerEvents: "none", background: "#111", color: "#fff", borderRadius: 10, padding: "8px 14px", fontSize: 12, fontWeight: 700 }}>✦ {t("palette.anims")}</div>
  }
  if (drag.lib) {
    const lib = drag.lib
    return (
      <div className="etd-ghost" style={{ left: dragPos.x - lib.w / 2, top: dragPos.y - lib.h / 2, width: lib.w, height: lib.h }}>
        <LibGhost lib={lib} />
      </div>
    )
  }
  const preset = drag.kind ? specOf(drag.kind) : null
  const w = preset ? preset.w : 160
  const h = preset ? preset.h : 52
  const sampleKey = drag.kind ? "sample." + drag.kind : ""
  const sample = sampleKey ? t(sampleKey) : ""
  const ghost = { id: "ghost", kind: (drag.kind || "button") as PartKind, x: 0, y: 0, w, h, text: sample && sample !== sampleKey ? sample : preset ? preset.text : "", icon: "", src: drag.img || "", variant: "filled", anim: "none", duration: 600, delay: 0, loop: false, radius: 16, link: "", back: false, gid: "", locked: false, note: "", on: true, htmlId: "", htmlCode: "" }
  return (
    <div className="etd-ghost" style={{ left: dragPos.x - w / 2, top: dragPos.y - h / 2, width: w, height: h }}>
      <Node c={ghost} skin={doc.theme} m3={doc.m3} />
    </div>
  )
}

export default function App() {
  const [preview, setPreview] = useState(false)
  /** 右栏三个 tab：属性 / 代码 / AI 提示词。三者各占满整列，互不挤占对方的垂直预算。 */
  const [rtab, setRtab] = useState<"edit" | "code" | "prompt">("edit")
  const [exportOpen, setExportOpen] = useState(false)
  const [versionsOpen, setVersionsOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [agentOpen, setAgentOpen] = useState(false)
  const [mobile, setMobile] = useState(() => typeof window !== "undefined" && window.innerWidth < MOBILE_VW)
  /**
   * 视口宽度。只为了 `dockWidth` 能在 resize 时重新算一次 ——
   * `window.innerWidth` 是渲染期读的普通值，没有 state 就不会触发重渲染，
   * 于是窄窗下 AI 面板会停在 450 把画布挤没。
   */
  const [vw, setVw] = useState(() => (typeof window === "undefined" ? 1440 : window.innerWidth))
  const [layout, setLayoutState] = useState<LayoutState>(() =>
    loadLayout(typeof localStorage === "undefined" ? null : localStorage, typeof window === "undefined" ? undefined : window.innerWidth),
  )
  const { doc, commit, begin, snapshot, drag, setDragPos, setDrag, dropComp, dropLib, updateComp, lib, setLib, addComp, undo, redo, duplicate, copySel, cutSel, pasteClip, selectAll, groupSel, ungroupSel, tidy, fixLayout, setM3, setTheme, view, setView, canUndo, canRedo, active } = useStore()
  const { t } = useG11n()
  const toast = useToast()
  // 全局快捷键的键位来自设置（`Settings.keys`），改绑后这里立刻换键
  const { settings } = usePrefsRuntime()
  /**
   * 左 dock 收起态要从**只读**订阅拿。
   *
   * 刻意不直接复用上面那个 `settings`：`usePrefsRuntime` 带着「把外壳深浅 / 动效 /
   * 语言落成 DOM 与 Provider 状态」的副作用，全仓库只在 Palette 上跑一次（见
   * `use-prefs-runtime.ts` 顶部的说明）。让 App 也调一遍，等于同一份副作用有两个执行者，
   * 改偏好时谁先跑完说了算。这正是「第二个人替第一个人做决定」的坑。
   */
  /**
   * AI 分区在左 dock 里，且比别的分区宽一半（`AI_DOCK`）。
   *
   * 为什么宽度在这里施加而不是 Palette 自己写 inline width：dock 的宽度只有一个来源
   * （`layout.left` + 本文件的 Splitter），Palette 再写一份就是第二个真相 ——
   * 切页签时两边谁先渲染谁说了算。
   *
   * `dockWidth` 只是**下限兜底**：拖窄到 372 以下时视觉上仍按 372 渲染，
   * 但 `layout.left` 本身也由下面的 Splitter 逻辑夹住，不会出现「拖了没反应」。
   */
  const aiActive = useAiActive()

  /**
   * task 7：**每次**切到 AI 页签都把左栏拉到最宽（用户确认的规则）。
   *
   * 为什么不复用 `dockWidth` 那个下限兜底：那只保证「不小于 450」，
   * 而用户要的是「打开即最宽」。所以这里在 `aiActive` 由 false → true 时
   * 直接把 `layout.left` 设成上限（受视口与右栏夹取），用户拖窄之后
   * **只要切走再切回就还是最宽** —— 这是用户明确选的「每次打开都最宽」。
   */
  /**
   * AI 页签下的 dock 宽度 = `max(当前宽度, 450)`，但**不超过物理可用的那一份**。
   *
   * 不设上限的后果很具体：800px 窗口里 450 + 右栏 360 只剩 0 给画布，
   * 用户看到的是「AI 面板正常、画布没了」。所以窄窗下宁可退回 450 以下，
   * 也不吃掉画布的 280 底线。
   */
  const aiMaxWidth = Math.max(320, vw - layout.right - 280)


  /**
   * task 7：AI 页签下**永远是**最宽（用户确认「每次打开都最宽」）。
   *
   * 实现成**派生值**而不是在 effect 里 setState：后者会被 set-state-in-effect 拦，
   * 而且「用 state 缓存一个能算出来的值」本来就会多一次渲染。
   * 派生写法下 `layout.left` 保持用户拖的值（切走别的页签时还是他的宽度），
   * 只有 AI 这一页视觉上拉满 —— 正是「每次打开都最宽，且不推翻其他面板」。
   */
  const dockWidth = aiActive
    ? Math.min(PANEL_LIMITS.left.max, Math.max(AI_DOCK.min, aiMaxWidth))
    : layout.left
  const prefs = usePrefs()

  /**
   * 浏览器按键拦截（task 5）：F12 / Ctrl+U / Ctrl+Shift+I / Ctrl+P … 全部禁用，
   * **保留 Ctrl+R**。桌面壳里弹出「查看网页源码」会直接毁掉用户对这是什么玩意的信任。
   *
   * 用户改键表从 prefs 读：用户把某个动作绑到了黑名单组合上时，以用户为准。
   */
  useEffect(() => installBrowserKeyBlock(() => prefs.settings.keys), [prefs.settings.keys])

  /**
   * 顶栏那四个按钮走事件总线（见 `lib/shellbus.ts`）：标题栏归 `Boot` 渲染，
   * 而这四个浮层的 state 在这里。让 Boot 持有它们就是每个浮层两份开关。
   */
  useEffect(() => {
    return onShell((e) => {
      if (e === "preview") setPreview(true)
      else if (e === "export") setExportOpen(true)
      else if (e === "command") setCmdOpen((v) => !v)
      else if (e === "versions") setVersionsOpen(true)
    })
  }, [])

  /**
   * `?panel=library` opens the inspiration library straight away.
   *
   * Two reasons this exists rather than being a test hook. A desktop app should be
   * deep-linkable, and the library is the one surface worth linking to — it is where all
   * the reusable material lives. And a panel that can only be reached by clicking a 24px
   * rail icon is a panel that cannot be linked to at all.
   *
   * Read once on mount. Deliberately not synced afterwards: the panel's own close button
   * must win, otherwise closing it would immediately re-open.
   */
  useEffect(() => {
    if (typeof window === "undefined") return
    const panel = new URLSearchParams(window.location.search).get("panel")
    if (panel === "library") setLib(true)
  }, [setLib])

  useEffect(() => {
    applyShareHash(doc).then((d) => {
      if (d) {
        // 整文档覆盖必须先进撤销栈，否则载入后 Ctrl+Z 无反应
        begin()
        snapshot("载入分享前", true)
        commit(d)
        return
      }
      try {
        if (typeof localStorage !== "undefined" && !localStorage.getItem(SAMPLE_MARKER)) {
          localStorage.setItem(SAMPLE_MARKER, "1")
          begin()
          snapshot("示例工程", true)
          commit(sampleDoc())
          toast.show(t("app.sampleLoaded"), "info", 4500)
        }
      } catch {
        void 0
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const move = (e: PointerEvent) => { if (drag) setDragPos(e.clientX, e.clientY) }
    const cancel = () => { if (drag) setDrag(null) }
    const up = (e: PointerEvent) => {
      if (!drag) return
      const el = document.elementFromPoint(e.clientX, e.clientY)
      const scr = el?.closest("[data-screen]") as HTMLElement | null
      const onTrash = !!el?.closest("[data-trash]")
      // 灵感库实体：落到屏幕内才落组件；落到画布外或回收站 → 取消并让灵感库回到原浏览位置
      if (drag.lib) {
        if (!onTrash && scr) {
          const pid = scr.dataset.screen || ""
          const pg = doc.pages.find((p) => p.id === pid)
          if (pg) {
            const r = scr.getBoundingClientRect()
            const lx = (e.clientX - r.left) / (r.width / pg.w)
            const ly = (e.clientY - r.top) / (r.height / pg.h)
            dropLib(drag.lib, lx - drag.lib.w / 2, ly - drag.lib.h / 2, pid)
          }
          setLib(false)
        } else setLib(true)
        setDrag(null)
        return
      }
      if (drag.type === "part" && scr) {
        const pid = scr.dataset.screen || ""
        const pg = doc.pages.find((p) => p.id === pid)
        if (pg) {
          const r = scr.getBoundingClientRect()
          const lx = (e.clientX - r.left) / (r.width / pg.w)
          const ly = (e.clientY - r.top) / (r.height / pg.h)
          const preset = drag.kind ? specOf(drag.kind) : null
          const w = preset ? preset.w : 160
          const h = preset ? preset.h : 52
          dropComp((drag.kind || "button") as PartKind, lx - w / 2, ly - h / 2, drag.img, pid)
        }
      } else if (drag.type === "anim") {
        const comp = el?.closest("[data-comp-id]") as HTMLElement | null
        const id = comp?.dataset.compId || doc.selected
        if (id) updateComp(id, { anim: drag.anim || "none", duration: 700, delay: 0, loop: drag.anim === "float" || drag.anim === "floatY" || drag.anim === "pulse" || drag.anim === "spinSlow" || drag.anim === "breathe" }, "anim")
      }
      setDrag(null)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", cancel)
    return () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", cancel)
    }
  }, [drag, doc, setDrag, setDragPos, dropComp, updateComp, dropLib, setLib])

  // 全局快捷键（预览关闭 / 命令面板 / 保存 / 导出）
  useEffect(() => {
    // 预览（最上层模态）的 Esc 走捕获阶段并截断后续监听，
    // 保证优先于运行态退出（Canvas）与命令面板关闭，避免同一次 Esc 触发多个动作
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !preview) return
      e.preventDefault()
      e.stopImmediatePropagation()
      setPreview(false)
    }
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toLowerCase()
      if (tag === "input" || tag === "select" || tag === "textarea") return
      const combo = comboFromEvent(e)
      // Cmd ≡ Ctrl：注册表统一登记 `Ctrl+`，macOS 上要额外按 Ctrl 查一次。
      //  逐字段重建而非 `{...e}` —— 修饰键是原型 getter，展开会丢字段。
      const action =
        actionFor(combo, settings.keys) ??
        (e.metaKey && !e.ctrlKey
          ? actionFor(comboFromEvent({ key: e.key, ctrlKey: true, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: false } as KeyboardEvent), settings.keys)
          : undefined)
      if (action === "cmd-palette") { e.preventDefault(); setCmdOpen((v) => !v) }
      // Ctrl/Cmd+S 归 Toolbar 管（它用 stopImmediatePropagation 抢先，并复用顶栏保存按钮）。
      // 这里不重复实现 —— 两个处理器各写一份必然迟早分叉成两个不同的产物格式。
      else if (action === "export") { e.preventDefault(); setExportOpen(true) }
      else if (action === "help") { setHelpOpen(true) }
    }
    window.addEventListener("keydown", onEsc, true)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onEsc, true)
      window.removeEventListener("keydown", onKey)
    }
  }, [doc, active, t, toast, preview, settings.keys])

  // 侧栏宽度：持久化 + 窄屏下重新夹取
  useEffect(() => {
    saveLayout(typeof localStorage === "undefined" ? null : localStorage, layout)
  }, [layout])

  useEffect(() => {
    const onResize = () => {
      const vw = window.innerWidth
      setVw(vw)
      setMobile(vw < MOBILE_VW)
      setLayoutState((s) => {
        const next = {
          left: clampPanel("left", s.left, availableForLeft(vw, s.right), vw),
          right: clampPanel("right", s.right, availableForRight(vw, s.left), vw),
          lib: s.lib,
        }
        return next.left === s.left && next.right === s.right ? s : next
      })
      fitAiWidth(vw, layout.left)
    }
    window.addEventListener("resize", onResize)
    onResize()
    return () => window.removeEventListener("resize", onResize)
    // `layout.left` 只在拖动左栏时变；带进依赖会让 resize 监听每次拖动都重挂一遍。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 多标签安全：仅一个标签页持有编辑锁
  useEffect(() => {
    const locks = (navigator as Navigator & { locks?: LockManager }).locks
    if (!locks?.request) return
    // StrictMode 会双跑本 effect：第二次请求必然拿到 null（锁在自己上一次请求手里）。
    // tabLockRequested 标记「本会话已请求过」，rerun 即可判定为自身重入而非另一标签页。
    const rerun = tabLockRequested
    tabLockRequested = true
    let held = false
    locks
      .request("easy-to-design-editor", { ifAvailable: true }, async (lock) => {
        if (!lock) {
          if (!rerun && !tabLockWarned) {
            tabLockWarned = true
            toast.show(t("app.tabWarning"), "warn", 6000)
          }
          return
        }
        held = true
        await new Promise<void>((resolve) => window.addEventListener("beforeunload", () => resolve(), { once: true }))
      })
      .catch(() => void 0)
    return () => { void held }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const commands = useMemo<Command[]>(() => {
    const cmds: Command[] = []
    const push = (id: string, label: string, cat: string, run: () => void, hint?: string) => cmds.push({ id, label, cat, run, hint })
    push("save", t("toolbar.saveHtml"), t("command.catFile"), () => { document.querySelector<HTMLButtonElement>("[data-etd-save]")?.click() }, "Ctrl+S")
    push("open", t("toolbar.openProject"), t("command.catFile"), () => window.dispatchEvent(new Event("etd:open-file")))
    push("export", t("toolbar.export"), t("command.catExport"), () => setExportOpen(true), "Ctrl+E")
    push("versions", t("project.title"), t("command.catFile"), () => setVersionsOpen(true))
    push("import-agent", t("project.agentImport"), t("command.catFile"), () => setAgentOpen(true))
    push("undo", t("toolbar.undo"), t("command.catEdit"), undo, "Ctrl+Z")
    push("redo", t("toolbar.redo"), t("command.catEdit"), redo, "Ctrl+Shift+Z")
    push("copy", t("app.copy"), t("command.catEdit"), () => copySel(), "Ctrl+C")
    push("cut", t("shortcut.cut"), t("command.catEdit"), () => cutSel(), "Ctrl+X")
    push("paste", t("shortcut.paste"), t("command.catEdit"), () => pasteClip(), "Ctrl+V")
    push("dup", t("shortcut.duplicate"), t("command.catEdit"), () => doc.selected && duplicate(doc.selected), "Ctrl+D")
    push("all", t("shortcut.selectAll"), t("command.catEdit"), () => selectAll(), "Ctrl+A")
    push("group", t("inspector.group"), t("command.catEdit"), groupSel, "Ctrl+G")
    push("ungroup", t("inspector.ungroup"), t("command.catEdit"), ungroupSel, "Ctrl+Shift+G")
    push("tidy", t("toolbar.tidy"), t("command.catEdit"), () => { tidy(); toast.show(t("toolbar.tidy"), "info") })
    push("fix", t("toolbar.diagnose"), t("command.catEdit"), () => { const n = fixLayout(); toast.show(t("toolbar.diagnose") + " · " + n, "info") })
    push("zoomin", "Zoom +", t("command.catView"), () => setView({ z: Math.min(3, view.z * 1.2) }), "Ctrl+滚轮")
    push("zoomout", "Zoom −", t("command.catView"), () => setView({ z: Math.max(0.25, view.z / 1.2) }))
    push("preview", t("toolbar.preview"), t("command.catView"), () => setPreview(true), "P")
    push("help", t("toolbar.help"), t("command.catHelp"), () => setHelpOpen(true), "?")
    for (const th of THEMES) push("skin-" + th.key, t("skin." + th.key), t("command.catTheme"), () => setTheme(th.key))
    push("dark", t("theme.dark"), t("command.catTheme"), () => setM3({ dark: true }))
    push("light", t("theme.light"), t("command.catTheme"), () => setM3({ dark: false }))
    for (const g of PALETTE_GROUPS) {
      for (const k of g.kinds) {
        const s = specOf(k)
        push("add-" + k, t("command.catInsert") + " " + t(s.labelKey), t("command.catInsert"), () => addComp(k, Math.round((active.w - s.w) / 2), Math.round((active.h - s.h) / 2)), k)
      }
    }
    return cmds
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, active, view, canUndo, canRedo, t])

  if (mobile) return <Mobile />

  return (
    <div className="etd-app">
      <div className="etd-main">
        <div
          className={"etd-pane" + (prefs.settings.dockCollapsed ? " is-collapsed" : "")}
          // 收起时**不写 inline width**：宽度交给 shell.css 的 `.is-collapsed`
          // （那里用 `--rail-w` + `--sp-3` 算，与 rail 的定位同源）。
          // 若在这里复写一份数值，两处迟早漂移 —— 这正是本项目反复踩的「第二份真相」。
          style={prefs.settings.dockCollapsed ? undefined : { width: dockWidth }}
        >
          <Palette />
        </div>
        <Splitter
          label={t("layout.resize")}
          onDelta={(dx) =>
            setLayoutState((s) => {
              const next = resizePanel(s, "left", dx, availableForLeft(window.innerWidth, s.right), window.innerWidth)
              // AI 页签有更高的下限：否则拖到 248 时面板内容按 372 渲染，看起来像拖不动
              return aiActive ? { ...next, left: Math.max(next.left, AI_DOCK.min) } : next
            })
          }
          onReset={() => setLayoutState((s) => resetPanel(s, "left", availableForLeft(window.innerWidth, s.right), window.innerWidth))}
        />
        <Canvas onPreview={() => setPreview(true)} />
        <Splitter
          label={t("layout.resize")}
          onDelta={(dx) => setLayoutState((s) => resizePanel(s, "right", -dx, availableForRight(window.innerWidth, s.left), window.innerWidth))}
          onReset={() => setLayoutState((s) => resetPanel(s, "right", availableForRight(window.innerWidth, s.left), window.innerWidth))}
        />
        {/* 右栏**恒定**是属性检查器。聊天（AI）在左侧栏、灵感库是浮层、协作也在左侧栏 ——
            右栏只负责「改我刚选中的那个组件」这一件事。它原本会在 AI 打开时被整个顶掉，
            于是「看 AI 说了什么」和「照着改」变成了一个二选一。 */}
        <div className="etd-right" style={{ width: layout.right, flex: "0 0 auto" }}>
          <div className="pill etd-rtabs">
            <button className={rtab === "edit" ? " on" : ""} onClick={() => setRtab("edit")}>{t("inspector.title")}</button>
            {/* 代码视图从「永远叠在检查器下面」改成同级 tab：
                它是偶尔才看的一屏，却一直占着检查器的垂直预算，
                逼得属性面板每次都要滚动才够用。三个 tab 各占满整列。 */}
            <button className={rtab === "code" ? " on" : ""} onClick={() => setRtab("code")}>{t("export.code")}</button>
            <button className={rtab === "prompt" ? " on" : ""} onClick={() => setRtab("prompt")}>{t("export.prompt")}</button>
          </div>
          {rtab === "edit" ? (
            <Inspector />
          ) : rtab === "code" ? (
            <CodePanel />
          ) : (
            <PromptPanel />
          )}
        </div>
      </div>
      {/* 状态栏挂在 `.etd-main` 之外、`.etd-app` 的最后：
          画布区之外原本只剩一条死的 --ui-bg，视线落下去无处安放；
          而这一行常驻的等宽数字正是当初接入 Inter tabular-nums 的兑现处。 */}
      <StatusBar />
      {preview && <Preview close={() => setPreview(false)} />}
      {/*  浮层统一走 `FloatFx`（M14）：它多留 180ms 让关闭动画播完，再把浮层摘掉。
          宿主只需要把 `close` 换成回调参数那个 —— 浮层组件本身一行都不用改
          （动画由 `.etd-fx-closing>*` 挂在子元素上，见 floats.css 的理由）。 */}
      <FloatFx open={lib} onClose={() => setLib(false)}>
        {(close) => <Library close={close} />}
      </FloatFx>
      <FloatFx open={exportOpen} onClose={() => setExportOpen(false)}>
        {(close) => <ExportPanel close={close} />}
      </FloatFx>
      <FloatFx open={versionsOpen} onClose={() => setVersionsOpen(false)}>
        {(close) => <VersionsPanel close={close} />}
      </FloatFx>
      <FloatFx open={cmdOpen} onClose={() => setCmdOpen(false)}>
        {(close) => (
          <CommandPalette
            commands={commands}
            recent={prefs.settings.recent}
            /* 记「最近使用」：放最前、去重、截到 RECENT_MAX。
               它写进 `Settings`（用法状态），但 `settingsEqual` 把它排除在"改动"之外 ——
               跑一次命令不会让设置面板凭空显示"1 个改动"。 */
            onRun={(id) =>
              prefs.update({
                recent: [id, ...prefs.settings.recent.filter((x) => x !== id)].slice(0, RECENT_MAX),
              })
            }
            onClose={close}
          />
        )}
      </FloatFx>
      <FloatFx open={helpOpen} onClose={() => setHelpOpen(false)}>
        {(close) => <HelpPanel close={close} />}
      </FloatFx>
      {agentOpen && <AgentImportPanel close={() => setAgentOpen(false)} />}
      <DragGhost />
    </div>
  )
}
