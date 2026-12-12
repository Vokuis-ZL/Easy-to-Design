import { useCallback, useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { PARTS } from "../data"
import { canEditText } from "../lib/spec"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { useToast } from "./toast-context"
import { usePrefsRuntime } from "./use-prefs-runtime"
import { LUCIDE } from "../lucide/icons"
import { actionFor, comboFromEvent, normalizeCombo } from "../lib/shortcuts"
import { BEZEL, FRAME_LABEL_H, GUIDE_PX, MAX_Z, MIN_Z, famOf, magneticPull, onGrid, runRadii, snapBox } from "../material"
import { beyondSlop, frameRadii, insideScreen } from "../lib/canvas-geom"
import { resizePageH, pageShrinkFloor, PAGE_H_MAX } from "../store/persist"
import { runScale, swipeAllowed } from "../lib/run-scale"
import { onMotionFx, type Ghost } from "../lib/motion-fx"
import { actionOf } from "../lib/actions"
import { Node } from "../node"
import Rulers from "./Rulers"
import { labelUnderRuler } from "../lib/ruler"
import TrashBin from "./TrashBin"
import NewProjectCard from "./NewProjectCard"
import { PresenceFollow, PresenceLayer } from "./Presence"
import { publishPresence, setFollowing } from "../lib/presence"
import type { CanvasComp, Page, PartKind } from "../types"
const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"]
function handlePos(h: string, w: number, hh: number) {
if (h === "nw") return { left: -7, top: -7 }
if (h === "n") return { left: w / 2 - 6, top: -7 }
if (h === "ne") return { left: w - 5, top: -7 }
if (h === "e") return { left: w - 5, top: hh / 2 - 6 }
if (h === "se") return { left: w - 5, top: hh - 5 }
if (h === "s") return { left: w / 2 - 6, top: hh - 5 }
if (h === "sw") return { left: -7, top: hh - 5 }
return { left: -7, top: hh / 2 - 6 }
}
function handleCur(h: string) {
if (h === "nw" || h === "se") return "nwse-resize"
if (h === "ne" || h === "sw") return "nesw-resize"
if (h === "n" || h === "s") return "ns-resize"
return "ew-resize"
}
const RSPRING = { type: "spring", stiffness: 360, damping: 26, mass: 1 } as const

/** 图标组件签名只有 `size` / `className`（没有 `strokeWidth`，传了 tsc 会报）。 */
const IcoTidy = LUCIDE["sparkles"]
const IcoCheck = LUCIDE["stethoscope"]
const IcoSafe = LUCIDE["frame"]
const IcoOpen = LUCIDE["maximize"]

/**
 * 一次 `keydown` 命中的 actionId（查 `Settings.keys` 覆盖表 + 历史别名）。
 *
 * 两个兼容层，缺一个就会丢既有行为：
 * 1. **Cmd ≡ Ctrl**：注册表统一登记 `Ctrl+`（跨平台规范写法），而 `comboFromEvent`
 *    把 `metaKey` 归一成 `Meta+`。不补这一层，macOS 的 Cmd+Z / Cmd+C 全部失效。
 * 2. **Shift 变体回落**：原来的裸键比较（`k === "ArrowLeft"`）不看 Shift，
 *    所以 `Shift+方向键` 是同一个 nudge 的 8px 大步长。归一化串里 Shift 只对
 *    可打印字符才会被砍掉，具名键会保留成 `Shift+ArrowLeft` 查不到 —— 这里补回来。
 *
 * 两者都只在**主查表落空**时才生效，所以用户显式绑到 `Meta+X` / `Shift+ArrowLeft`
 * 的键仍然按用户绑的走。
 */
function actionOfEvent(e: KeyboardEvent, keys: Record<string, string>): string | undefined {
  // 合成事件（部分 IME / 自动化测试）可能没有 `key`，用 `code` 兜底 ——
  // Space 的 code 就是 "Space"，归一化后与真键盘一致
  const key = e.key || e.code
  //  必须**逐字段重建**而不是展开事件对象：`key` / `ctrlKey` 这些是原型上的
  //   getter，`{...e}` 展开出来是空对象，改绑 Cmd 兼容就会静默失效。
  const hit = actionFor(comboFromEvent({ key, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey } as KeyboardEvent), keys)
  if (hit) return hit
  if (e.metaKey && !e.ctrlKey) {
    const asCtrl = comboFromEvent({ key, ctrlKey: true, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: false } as KeyboardEvent)
    const viaCmd = actionFor(asCtrl, keys)
    if (viaCmd) return viaCmd
  }
  if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
    return actionFor(normalizeCombo(key === " " ? "Space" : key), keys)
  }
  return undefined
}

/** 文字就地编辑态：contentEditable 或带 data-editing 标记的容器内 */
function textEditing(): boolean {
const el = document.activeElement as HTMLElement | null
if (!el) return false
if (el.isContentEditable) return true
const ce = el.getAttribute("contenteditable")
if (ce !== null && ce !== "false") return true
if (el.dataset && "editing" in el.dataset) return true
return !!el.closest("[data-editing]")
}
/** 拖拽落点预览：坐标没变就复用旧对象，避免每次 pointermove 都白渲染一帧 */
type PvState = { p: Page; x: number; y: number; w: number; h: number } | null
const samePv = (a: PvState, b: PvState): boolean =>
a === b || (!!a && !!b && a.p.id === b.p.id && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h)

const REASE = [0.2, 0, 0, 1] as const
function rvar(t: string, back: boolean, spring: boolean) {
const tr = spring ? RSPRING : { duration: 0.42, ease: REASE } as const
const dir = t === "slideLeft" ? -1 : t === "slide" ? 1 : 0
const ver = t === "slideUp" ? 1 : t === "slideDown" ? -1 : 0
if (t === "fade") return { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.3 } }, exit: { opacity: 0, transition: { duration: 0.3 } } }
if (t === "expand") return { initial: { opacity: 0, scale: back ? 1.06 : 0.92 }, animate: { opacity: 1, scale: 1, transition: tr }, exit: { opacity: 0, scale: back ? 0.92 : 1.06, transition: tr } }
if (t === "none") return { initial: {}, animate: {}, exit: {} }
return {
initial: { opacity: 0, x: dir * 320 * (back ? -1 : 1), y: ver * 420 * (back ? -1 : 1) },
animate: { opacity: 1, x: 0, y: 0, transition: tr },
exit: { opacity: 0.6, x: dir * -96 * (back ? -1 : 1), y: ver * -96 * (back ? -1 : 1), transition: tr }
}
}
/**
 * 运行态的可读性缩放下限**不在本文件**：它是 `lib/run-scale.ts` 导出的 `RUN_MIN_SC`
 * （`runScale()` 内部按它夹取，并由 `run-scale.test.ts` 守着）——这里只消费，不重定义。
 */
/** 空的 id 集合常量（模块级）：放进组件里会被 hooks 依赖检查要求写进依赖数组，
 *  而它每渲染都会新建一个引用 —— 于是 effect 每帧重订阅一次。这里必须是模块级单例。 */
const EMPTY_IDS: ReadonlySet<string> = new Set()

function RunView({ close }: { close: () => void }) {
const { doc, switchPage, throwPage } = useStore()
const { t } = useG11n()
const toast = useToast()
const [pid, setPid] = useState(doc.activePage)
const [hist, setHist] = useState<{ id: string; t: string }[]>([])
const [anim, setAnim] = useState({ t: "fade", back: false })
const [off, setOff] = useState({ x: 0, y: 0, op: 1 })
const [sc, setSc] = useState(1)
// 运行态可视高度（一屏能放下多少内容）—— 量自 slot，由下面的 measure 写入
const [slotH, setSlotH] = useState(0)
const scrollRef = useRef<HTMLDivElement>(null)
const slot = useRef<HTMLDivElement>(null)
const page = doc.pages.find((p) => p.id === pid) || doc.pages[0]
/** 内容比一屏高 → 交给滚动，而不是硬缩（纯派生，不进 state） */
const scrolls = page.h * sc > slotH + 1
const spring = doc.m3.motion === "expressive"
const touch = useRef<{ x: number; y: number; dir: string; peek: string } | null>(null)
/**
 * 纵向手势该不该被当成「翻页」。规则与理由见 `lib/run-scale.ts` 的 `swipeAllowed`。
 */
const swipeOK = (dir: string) => {
if (dir !== "up" && dir !== "down") return true
return swipeAllowed(dir, scrolls, scrollRef.current)
}
useEffect(() => {
const measure = () => {
const el = slot.current
if (!el) return
const r = el.getBoundingClientRect()
// 拿不到尺寸（jsdom / 折叠态）就保留上一次的缩放，绝不缩成 0
if (r.width < 1 || r.height < 1) return
// 缩放与「要不要滚动」是**纯计算**（含取舍理由），放在 lib/run-scale.ts 便于直接测
const rs = runScale(page.w, page.h, { w: r.width, h: r.height })
setSlotH(rs.slotH)
setSc(rs.sc)
}
measure()
const el = slot.current
const ro = typeof ResizeObserver !== "undefined" && el ? new ResizeObserver(measure) : null
if (el && ro) ro.observe(el)
window.addEventListener("resize", measure)
return () => { ro?.disconnect(); window.removeEventListener("resize", measure) }
}, [page.w, page.h])
const go = (id: string, t: string) => {
if (!id || id === pid) return
setHist((h) => [...h, { id: pid, t }])
setAnim({ t, back: false })
setPid(id)
setOff({ x: 0, y: 0, op: 1 })
// 切屏要把滚动位置归零：不归零的话第二屏会停在与第一屏相同的偏移处，
// 表现为「切过去之后莫名其妙在中间」。
// 放在 `setPid` 之后用 rAF —— 此刻 DOM 还是旧屏，新屏的 scrollHeight 尚未存在。
requestAnimationFrame(() => {
if (scrollRef.current) scrollRef.current.scrollTop = 0
})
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
/**
 * 运行态本地交互态：开关 / 文字只活在预览里，**绝不写回 Doc**。
 * 写了会在下次 setDoc 时被覆盖，用户看到的是「拨了又弹回去」
 * （编辑态改值走 `updateComp`，与运行态是两条独立的路）。
 */
const [local, setLocal] = useState<Record<string, { on?: boolean; text?: string }>>({})
/** sheet 动作的弹层标题（null = 关着），同样是纯预览态 */
const [sheet, setSheet] = useState<string | null>(null)
const flip = (id: string, next?: boolean) => setLocal((m) => {
const base = page.comps.find((c) => c.id === id)
const cur = m[id]?.on ?? base?.on ?? true
const on = next !== undefined ? next : !cur
return { ...m, [id]: { ...m[id], on } }
})
const setText = (id: string, text: string) => setLocal((m) => ({ ...m, [id]: { ...m[id], text } }))
/** 运行态执行全部 8 种动作 */
const fire = (c: CanvasComp) => {
const a = actionOf(c)
switch (a.kind) {
case "none": break
case "goto": if (a.target) go(a.target, "slide"); break
case "back": back(); break
case "url": if (a.url) window.open(a.url, "_blank", "noopener,noreferrer"); break
case "toast": toast.show(a.value || c.text || "ok", "ok", 1600); break
case "sheet": setSheet(a.value || c.text || ""); break
case "scroll": {
const y = parseInt(a.value || "", 10)
if (scrollRef.current && Number.isFinite(y)) scrollRef.current.scrollTo({ top: y })
break
}
case "toggle": if (a.value) flip(a.value); break
}
}
/** 组件落到 Node 前先叠本地态（开关 / 输入文字），Node 本来就读 `c.on` / `c.text` */
const rcOf = (c: CanvasComp): CanvasComp => {
const o = local[c.id]
return o ? { ...c, on: o.on ?? c.on, text: o.text ?? c.text } : c
}
/** 原生控件（开关 / 勾选 / 输入框 / 下拉选项）自己处理点击，外层不许再 fire 一次 */
const isNativeEvent = (e: { target: unknown }) => {
const el = e.target as { closest?: (sel: string) => unknown } | null
return !!el?.closest?.('[role="switch"],[role="checkbox"],[role="radio"],input,.etd-dropdown-menu')
}
const v = rvar(anim.t, anim.back, spring)
const lr = runRadii(page.comps.map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, w: c.w, h: c.h })), doc.m3.shape, doc.m3.brand ? doc.m3.brand.radius : undefined)
return (
<div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, background: "var(--surf-3)", backgroundImage: "radial-gradient(var(--line-2) 1px,transparent 1px)", backgroundSize: "22px 22px" }}>
<div style={{ flex: "0 0 auto", display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
{doc.pages.map((p) => (
/* 悬停页面名时右侧出现「×」删除此页。
   删除走 store 的 `throwPage`（进回收站、可恢复、最后一屏不让删）——
   所以这里只是一个入口，不自己拼 doc。 */
<span key={p.id} className="etd-pagechip">
<button onClick={() => { setHist([]); setAnim({ t: "fade", back: false }); setPid(p.id); switchPage(p.id); requestAnimationFrame(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0 }) }} style={{ background: p.id === pid ? "var(--accent)" : "var(--surf)", color: p.id === pid ? "var(--accent-ink)" : "var(--ink-3)", borderColor: p.id === pid ? "var(--accent)" : "var(--line-2)" }}>{p.name}</button>
<button
type="button"
className="etd-pagedel"
aria-label={t("app.deletePage")}
title={t("app.deletePage")}
data-testid={"ai2-page-del-" + p.id}
onClick={(e) => {
e.stopPropagation()
if (!throwPage(p.id)) toast.show(t("canvas.keepOnePage"), "info", 1600)
}}
>
×
</button>
</span>
))}
</div>
{/* flex-basis 0 + min-height 0：这一块的高度完全由 stage 分配，屏幕缩放只跟它走，
底部按钮条再高也不会把屏幕顶出 stage 被 overflow:hidden 切掉 */}
<div ref={slot} data-run-slot="1" style={{ flex: "1 1 0%", minHeight: 0, width: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
{/* 长页的滚动容器。
     只有「内容高过一屏」时才加 `overflow-y:auto`：短页加了会多出
    一条永不用的滚动槽（Windows 上还可能是 17px 宽的实体条），观感变脏。
    横向永远不滚 —— 屏幕宽度是 `fit` 出来的，本来就放得下。

    这个 div 与下面那个「圆角 + 投影」的盒子**不是同一个**：滚动条必须待在
    圆角外面，否则它会被 `overflow:hidden` 的圆角切掉一半。 */}
<div
ref={scrollRef}
data-run-scroll="1"
style={{
flex: "0 1 auto",
maxHeight: slotH > 0 ? slotH : undefined,
maxWidth: "100%",
overflowY: scrolls ? "auto" : "hidden",
overflowX: "hidden",
overscrollBehavior: "contain",
WebkitOverflowScrolling: "touch",
}}
>
<div style={{ flex: "0 0 auto", width: page.w * sc, height: page.h * sc, borderRadius: 28 * sc, overflow: "hidden", boxShadow: "0 24px 70px rgba(17,17,20,.4)" }}>
<div style={{ width: page.w, height: page.h, transform: "scale(" + sc + ")", transformOrigin: "top left" }}>
<AnimatePresence mode="popLayout">
<motion.div key={pid} className={page.bgCls || undefined} style={{ width: page.w, height: page.h, borderRadius: 28, background: page.bg, backgroundSize: page.bgSize || undefined, position: "relative", overflow: "hidden", x: off.x, y: off.y, opacity: off.op }} initial={v.initial} animate={v.animate} exit={v.exit}
onPointerDown={(e) => { touch.current = { x: e.clientX, y: e.clientY, dir: "", peek: "" } }}
onPointerMove={(e) => {
const g = touch.current
if (!g) return
const dx = (e.clientX - g.x) / sc
const dy = (e.clientY - g.y) / sc
if (!g.dir && Math.hypot(dx, dy) > 8) {
if (Math.abs(dx) > Math.abs(dy)) { g.dir = dx < 0 ? "left" : "right"; g.peek = dx < 0 ? page.swipeLeft : page.swipeRight }
else { g.dir = dy < 0 ? "up" : "down"; g.peek = dy < 0 ? page.swipeUp : page.swipeDown }
// 纵向：内容还没滚到边界时，本次拖归滚动，不做翻页预览
if (!swipeOK(g.dir)) { g.dir = ""; g.peek = "" }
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
const dx = (e.clientX - g.x) / sc
const dy = (e.clientY - g.y) / sc
const along = g.dir === "left" || g.dir === "right" ? dx : dy
const prog = Math.abs(along) / (g.dir === "left" || g.dir === "right" ? page.w : page.h)
if (prog > 0.25) {
const t = g.dir === "left" ? "slide" : g.dir === "right" ? "slideLeft" : g.dir === "up" ? "slideUp" : "slideDown"
go(g.peek, t)
} else setOff({ x: 0, y: 0, op: 1 })
}}>
{page.comps.filter((c) => !c.hidden).map((c) => {
const rc = rcOf(c)
const act = actionOf(rc)
const interactive = act.kind !== "none" || rc.kind === "switch" || rc.kind === "check" || rc.kind === "radio" || rc.kind === "input" || rc.kind === "search" || rc.kind === "chip" || rc.kind === "dropdown"
const onTap = (e: { target: unknown }) => {
if (isNativeEvent(e)) return
if (act.kind !== "none") { fire(rc); return }
/* 无动作的标签片：本地选中态（chip 本来就读 `c.on` 渲染选中样式） */
if (rc.kind === "chip") flip(rc.id)
};
return (
<div key={c.id} style={{ position: "absolute", left: c.x, top: c.y, width: c.w, height: c.h, borderRadius: c.radius, cursor: interactive ? "pointer" : "default" }} onClick={onTap}>
<motion.div style={{ width: "100%", height: "100%" }} whileTap={interactive ? { scale: 0.96 } : undefined}>
{/*  必须传 `live`，否则运行态里素材**完全点不动**。
              素材的功能是**纯 CSS** 实现的，本来就能跑 —— 3802 条零 `<script>`，
              用 `input:checked + label`、`::-webkit-slider-thumb`、`<details>` 那套。
              原生开关 / 勾选 / 输入框走 `onToggle` / `onText`，但**只写本地态**：
              运行态是「看效果」不是「改文档」，交互状态不该写回 Doc ——
              写了会在下次 setDoc 时被覆盖，用户看到的是「拨了又弹回去」。
              编辑态改值走 `updateComp`，与运行态是两条独立的路。
              外层 onTap 与原生控件的点击用 `isNativeEvent` 分流，不会 fire 两次。 */}
              <Node c={rc} skin={doc.theme} m3={doc.m3} radii={lr.get(c.id)} live={{ live: true, onToggle: (id, v) => flip(id, v), onText: (id, v) => setText(id, v) }} />
</motion.div>
</div>
)
})}
</motion.div>
</AnimatePresence>
</div>
{/* 圆角 + 投影盒收口 */}
</div>
{/* 长页滚动容器收口 */}
</div>
{/* slot（缩放基准区）收口 */}
</div>
{/* sheet 动作的运行态弹层：纯预览态，关掉即消失，不进 Doc */}
{sheet !== null && (
<div data-run-sheet="1" style={{ position: "absolute", inset: 0, zIndex: 30, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(10,10,12,.45)" }} onClick={() => setSheet(null)}>
<div style={{ minWidth: 240, maxWidth: "80%", background: "var(--surf)", color: "var(--ink)", borderRadius: 20, padding: "20px 22px", border: "1px solid var(--line-2)", boxShadow: "0 24px 70px rgba(17,17,20,.4)" }} onClick={(e) => e.stopPropagation()}>
<div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>{sheet || t("app.apply")}</div>
<button onClick={() => setSheet(null)}>{t("app.close")}</button>
</div>
</div>
)}
<div style={{ flex: "0 0 auto", display: "flex", gap: 8, alignItems: "center" }}>
{hist.length > 0 && <button onClick={back}>←</button>}
<button onClick={close}>{t("toolbar.exitRun")}</button>
<span style={{ fontSize: 12, opacity: 0.65 }}>{page.name}</span>
</div>
</div>
)
}
interface Live { x: number; y: number; w: number; h: number }
export default function Canvas({ onPreview }: { onPreview: () => void }) {
const { doc, view, setView, active, updateComp, removeMany, select, multi, begin, commit, undo, redo, duplicate, nudge, tidy, fixLayout, switchPage, dropComp, drag, copySel, cutSel, pasteClip, selectAll, groupSel, ungroupSel, setSelection, trashHot, setTrashHot, throwComps, throwPage, setFlyTrash, setPageH } = useStore()
const { t } = useG11n()
const toast = useToast()
// 快捷键覆盖表（`Settings.keys`）。键位是**数据**：改绑后这里的查表结果立刻变，
// 运行时的硬编码 if 链已经全部换成 actionFor，改键不需要再动这个文件。
const { settings } = usePrefsRuntime()
const keys = settings.keys
const [hoverA, setHoverA] = useState("")
const stage = useRef<HTMLDivElement>(null)
const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
const mq = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
const [live, setLive] = useState<Map<string, Live>>(new Map())
const [frameLive, setFrameLive] = useState<{ id: string; x: number; y: number } | null>(null)
const [guides, setGuides] = useState<{ x?: number; y?: number }>({})
const [settle, setSettle] = useState<string>("")
const [space, setSpace] = useState(false)
const [run, setRun] = useState(false)
const [pv, setPv] = useState<PvState>(null)
// 正在就地编辑文字的组件 id（画布内双击进入；预览/运行态不进入）
const [editing, setEditing] = useState("")
/** 安全区参考线（画布外壳的观察开关，不进 Doc —— 与回收站/设置偏好同一层理由） */
const [safeArea, setSafeArea] = useState(false)

/* ── M8/M9/M10 的瞬时动效态 ───────────────────────────────────────
   三个集合各自定时自清，**绝不进 Doc**：它们是纯 UI 瞬态，
   进了文档就会被写进工程文件、分享链接与导出。
   信号来源是 `lib/motion-fx.ts` 的模块级总线 —— store 在 undo/redo/增删时喊一声，
   这里订阅后施加到具体元素上（跨若干层组件，抬 state 会把信号塞进 Doc）。 */
const [enterIds, setEnterIds] = useState<ReadonlySet<string>>(EMPTY_IDS)
const [flashIds, setFlashIds] = useState<ReadonlySet<string>>(EMPTY_IDS)
const [ghosts, setGhosts] = useState<Ghost[]>([])
useEffect(() => {
  const timers: number[] = []
  const off = onMotionFx((p) => {
    if (p.enter.length) {
      setEnterIds(new Set(p.enter))
      timers.push(window.setTimeout(() => setEnterIds(EMPTY_IDS), 300))
    }
    if (p.flash.length) {
      setFlashIds(new Set(p.flash))
      timers.push(window.setTimeout(() => setFlashIds(EMPTY_IDS), 260))
    }
    if (p.ghosts.length) {
      setGhosts(p.ghosts)
      timers.push(window.setTimeout(() => setGhosts([]), 220))
    }
  })
  return () => {
    off()
    for (const t of timers) window.clearTimeout(t)
  }
}, [])
/** 「诊断」按钮旁的 2 秒计数回显（与顶栏旧实现同义） */
const [fixMsg, setFixMsg] = useState("")
const fixTimer = useRef<number | null>(null)
/**
 * 浮动 HUD 的自动收起。
 *
 * `true` = 已收起成一枚 28×28 图标钮。指针离开画布列满 1.2s 才收，
 * 进来立刻展开 —— **计时器必须每次都先清掉再重排**：
 * 漏清的 timer 会在卸载后翻 state（本仓库踩过「关掉浮层再打开回原位」那类）。
 */
const [hudMin, setHudMin] = useState(false)
const hudTimer = useRef<number | null>(null)
const armHud = useCallback(() => {
if (hudTimer.current !== null) window.clearTimeout(hudTimer.current)
hudTimer.current = window.setTimeout(() => { hudTimer.current = null; setHudMin(true) }, 1200)
}, [])
const showHud = useCallback(() => {
if (hudTimer.current !== null) { window.clearTimeout(hudTimer.current); hudTimer.current = null }
setHudMin(false)
}, [])
useEffect(() => {
armHud()
return () => { if (hudTimer.current !== null) window.clearTimeout(hudTimer.current) }
}, [armHud])
useEffect(() => () => { if (fixTimer.current !== null) window.clearTimeout(fixTimer.current) }, [])
const pvView = drag && (drag.type === "part" || drag.lib) ? pv : null
const mvd = useRef<{ ids: string[]; pid: string; sx: number; sy: number; orig: Map<string, Live>; ctrl: boolean; pull: number } | null>(null)
const rsz = useRef<{ id: string; pid: string; h: string; sx: number; sy: number; o: Live } | null>(null)
const frm = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; comps: Map<string, Live> } | null>(null)
/**
 * 拉伸页高的把手。
 *
 * `oh` 是起手时的页高，`oy` 是起手时指针的世界 y —— 两者相减得到**世界位移**，
 * 除以 `view.z` 才是页局部位移（`view.x/y` 是屏幕空间、`view.z` 是缩放，
 * 而页高是世界空间的量，所以这里必须除）。
 */
const frs = useRef<{ id: string; sy: number; oy: number; oh: number; cur: number } | null>(null)
/** 拖动中的页高预览（null = 没在拉）。提交在 `end()` 里。 */
const [frameH, setFrameH] = useState<{ id: string; h: number } | null>(null)
const pan = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null)
// 运行原型时冻结编辑：记住进入前的视图，退出后原样恢复
const viewBeforeRun = useRef<typeof view | null>(null)
const enterRun = () => {
viewBeforeRun.current = { ...view }
mq.current = null
pan.current = null
mvd.current = null
rsz.current = null
frm.current = null
setMarquee(null)
setLive(new Map())
setGuides({})
// 运行态下 HUD 是唯一的「退出运行」入口，收起等于把出口藏了
showHud()
setRun(true)
}
const exitRun = () => {
const v = viewBeforeRun.current
viewBeforeRun.current = null
setRun(false)
if (v) setView(v)
}
const toWorld = (cx: number, cy: number) => {
const r = stage.current!.getBoundingClientRect()
return { x: (cx - r.left - view.x) / view.z, y: (cy - r.top - view.y) / view.z }
}
/**
 * 在场：把自己的屏幕 / 选中推给房间。
 *
 * 光标（高频，每次 pointermove）在下面 stage 的 `onPointerMove` 里报；
 * 这里只报**低频**的两项，它们是「别人看到的我」里最稳的那部分：
 * 同一屏、同一个选中框。
 */
useEffect(() => {
publishPresence({ page: doc.activePage, sel: doc.selected })
}, [doc.activePage, doc.selected])
/** 跟随别人时把视图居中到他的光标（实现与理由见 Presence.tsx，渲染在下面）。 */
const zoomAt = useCallback((cx: number, cy: number, f: number) => {
const r = stage.current!.getBoundingClientRect()
const px = cx - r.left
const py = cy - r.top
const z = Math.min(MAX_Z, Math.max(MIN_Z, view.z * f))
const wx = (px - view.x) / view.z
const wy = (py - view.y) / view.z
setView({ z, x: px - wx * z, y: py - wy * z })
}, [view, setView])
const fit = () => {
const el = stage.current
if (!el || !doc.pages.length) return
const r = el.getBoundingClientRect()
let l = 1e9, t = 1e9, rr = -1e9, b = -1e9
for (const p of doc.pages) {
const fx = frameLive && frameLive.id === p.id ? frameLive.x : p.x
const fy = frameLive && frameLive.id === p.id ? frameLive.y : p.y
l = Math.min(l, fx - BEZEL); t = Math.min(t, fy - FRAME_LABEL_H - BEZEL); rr = Math.max(rr, fx + p.w + BEZEL); b = Math.max(b, fy + p.h + BEZEL)
}
const z = Math.min(1.4, Math.max(MIN_Z, Math.min((r.width - 80) / (rr - l), (r.height - 80) / (b - t))))
setView({ z, x: (r.width - (rr - l) * z) / 2 - l * z, y: (r.height - (b - t) * z) / 2 - t * z })
}
useEffect(() => {
const el = stage.current
if (!el) return
const wh = (e: WheelEvent) => {
// 运行原型时把滚轮交给预览自身，绝不平移/缩放隐藏的画布世界
if (run) return
e.preventDefault()
if (e.ctrlKey || e.metaKey) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0022))
else setView({ x: view.x - e.deltaX, y: view.y - e.deltaY })
}
el.addEventListener("wheel", wh, { passive: false })
return () => el.removeEventListener("wheel", wh)
}, [run, view, zoomAt, setView])
useEffect(() => {
// 抓手是「按住」语义（keydown 进 / keyup 出），不是单次触发 —— 它是鼠标手势的一部分，
// 所以留在 dn/up 这对监听里，只把「哪个键算 pan」交给注册表（默认 Space，可改绑）。
const isPanKey = (e: KeyboardEvent) => actionOfEvent(e, keys) === "pan"
const dn = (e: KeyboardEvent) => {
const tag = (document.activeElement?.tagName || "").toLowerCase()
if (tag === "input" || tag === "select" || tag === "textarea") return
// 文字就地编辑态：空格要留给内容，不进抓手模式
if (textEditing()) return
if (run) return
// 带 Ctrl/Cmd/Alt 的组合键交给浏览器，画布只认裸键
if (e.ctrlKey || e.metaKey || e.altKey) return
if (isPanKey(e)) { setSpace(true); e.preventDefault() }
};
const up = (e: KeyboardEvent) => { if (isPanKey(e)) setSpace(false) };
const kd = (e: KeyboardEvent) => {
const tag = (document.activeElement?.tagName || "").toLowerCase()
if (tag === "input" || tag === "select" || tag === "textarea") return
// 编辑态（contentEditable / data-editing）下屏蔽画布快捷键，
// 避免 Delete 删组件、[ ] 调层级跟文本编辑抢按键
if (textEditing()) return
const action = actionOfEvent(e, keys)
// 运行原型时屏蔽全部编辑快捷键，只保留 Esc 退出
if (run) {
if (action === "exit-run") { e.preventDefault(); exitRun() }
return
}
// 注册表里没有的组合键一律放行给浏览器 / 系统 —— 含带修饰键的裸键（P / 0 / 方向键…）：
// 它们查不到动作，天然放行，不需要单独再写 ctrl/meta/alt 的守卫。
if (!action) return
// 方向键的 Shift 变体是同一个 nudge 的 8px 大步长
const st = e.shiftKey ? 8 : 1
switch (action) {
// 画布不再有「选择 / 抓手」工具：拖组件还是拖画布由指针落点决定（见 stageDown）。
// view.tool 字段保留（旧存档 / 其它面板还要读），但这里不再写它，也不再拿它做分支。
case "undo": undo(); e.preventDefault(); return
case "redo": redo(); e.preventDefault(); return
case "duplicate": if (doc.selected) duplicate(doc.selected); e.preventDefault(); return
case "copy": copySel(); e.preventDefault(); return
case "cut": cutSel(); e.preventDefault(); return
case "paste": pasteClip(); e.preventDefault(); return
case "select-all": selectAll(); e.preventDefault(); return
case "group": groupSel(); e.preventDefault(); return
case "ungroup": ungroupSel(); e.preventDefault(); return
case "delete":
if (doc.selected || multi.length) {
removeMany([...new Set([doc.selected, ...multi].filter(Boolean))])
e.preventDefault()
}
return
case "preview": onPreview(); return
case "fit": fit(); return
case "zoom-in": zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.2); return
case "zoom-out": zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1 / 1.2); return
case "nudge-left": nudge(-st, 0); e.preventDefault(); return
case "nudge-right": nudge(st, 0); e.preventDefault(); return
case "nudge-up": nudge(0, -st); e.preventDefault(); return
case "nudge-down": nudge(0, st); e.preventDefault(); return
}
};
window.addEventListener("keydown", dn)
window.addEventListener("keyup", up)
window.addEventListener("keydown", kd)
return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); window.removeEventListener("keydown", kd) }
})
const pageAt = (wx: number, wy: number): Page | null => {
for (let i = doc.pages.length - 1; i >= 0; i--) {
const p = doc.pages[i]
const fx = frameLive && frameLive.id === p.id ? frameLive.x : p.x
const fy = frameLive && frameLive.id === p.id ? frameLive.y : p.y
if (wx >= fx - BEZEL && wx <= fx + p.w + BEZEL && wy >= fy - FRAME_LABEL_H - BEZEL && wy <= fy + p.h + BEZEL) return { ...p, x: fx, y: fy }
}
return null
}
const compAt = (p: Page, lx: number, ly: number): CanvasComp | null => {
for (let i = p.comps.length - 1; i >= 0; i--) {
const c = p.comps[i]
const l = live.get(c.id)
const x = l?.x ?? c.x
const y = l?.y ?? c.y
if (lx >= x && lx <= x + c.w && ly >= y && ly <= y + c.h) return c
}
return null
}
const onDrop = (e: React.DragEvent) => {
e.preventDefault()
if (run) return
const part = e.dataTransfer.getData("part") as PartKind
const anim = e.dataTransfer.getData("anim")
const img = e.dataTransfer.getData("img")
const w = toWorld(e.clientX, e.clientY)
const pg = pageAt(w.x, w.y)
if (!pg) return
const lx = w.x - pg.x
const ly = w.y - pg.y
if (part) {
dropComp(part, lx - 80, ly - 26, img, pg.id)
return
}
if (anim) {
const hit = compAt(pg, lx, ly)
const id = hit ? hit.id : doc.selected
if (id) updateComp(id, { anim, duration: 700, delay: 0, loop: anim === "float" || anim === "floatY" || anim === "pulse" || anim === "spinSlow" || anim === "breathe" }, "anim")
}
}
const guidesFor = (nx: number, ny: number, cw: number, ch: number, self: string, p: Page): { x: number; y: number; gx?: number; gy?: number } => {
const tol = GUIDE_PX / view.z
const xs: number[] = []
const ys: number[] = []
for (const o of p.comps) {
if (o.id === self) continue
xs.push(o.x, o.x + o.w / 2, o.x + o.w)
ys.push(o.y, o.y + o.h / 2, o.y + o.h)
}
xs.push(16, p.w / 2, p.w - 16, p.w)
ys.push(16, p.h / 2, p.h - 16, p.h)
let ax = nx, ay = ny, gx: number | undefined, gy: number | undefined
const selfX = [nx, nx + cw / 2, nx + cw]
const selfY = [ny, ny + ch / 2, ny + ch]
let best = tol + 1
for (const sx of selfX) for (const cx of xs) {
const d = Math.abs(sx - (p.x + cx))
if (d < best) { best = d; ax = nx + (p.x + cx - sx); gx = p.x + cx }
}
best = tol + 1
for (const sy of selfY) for (const cy of ys) {
const d = Math.abs(sy - (p.y + cy))
if (d < best) { best = d; ay = ny + (p.y + cy - sy); gy = p.y + cy }
}
return { x: ax, y: ay, gx, gy }
}
const moveStart = (e: React.PointerEvent, p: Page, c: CanvasComp) => {
// 运行态：组件自己该有的交互交给 Node（switch/check/input/html 素材），
// 画布层一律不接管 —— 既不拖组件，也不冒泡到 stage 去平移画布
if (run) return
e.stopPropagation()
select(c.id, e.shiftKey)
if (c.locked) return
const w = toWorld(e.clientX, e.clientY)
let ids = [c.id]
if (c.gid) ids = p.comps.filter((q) => q.gid === c.gid).map((q) => q.id)
else if (multi.includes(c.id) || (doc.selected && multi.includes(doc.selected))) {
const set = new Set([doc.selected, ...multi].filter(Boolean))
if (set.has(c.id)) ids = [...set]
}
const orig = new Map<string, Live>()
for (const id of ids) {
const q = p.comps.find((x) => x.id === id)!
orig.set(id, { x: q.x, y: q.y, w: q.w, h: q.h })
}
mvd.current = { ids, pid: p.id, sx: w.x, sy: w.y, orig, ctrl: e.ctrlKey || e.metaKey, pull: 0 }
;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
}
const moving = (e: React.PointerEvent) => {
if (run) return
// 拖已有组件 / 屏幕框时，指针压到右下角垃圾桶就高亮它（回收站的命中判定归画布自己管）
if (mvd.current || frm.current) {
const hot = !!document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-trash]")
if (hot !== trashHot) setTrashHot(hot)
}
if (mq.current) {
const w = toWorld(e.clientX, e.clientY)
mq.current = { ...mq.current, x1: w.x, y1: w.y }
const m = mq.current
if (beyondSlop(m.x1 - m.x0, m.y1 - m.y0)) setMarquee(m)
return
}
if (pan.current) {
setView({ x: pan.current.ox + (e.clientX - pan.current.sx), y: pan.current.oy + (e.clientY - pan.current.sy) })
return
}
if (frs.current) {
// 拉伸页高：只动 `Page.h`，组件坐标一个字节都不改。
// 夹取（上限 + 「不得低于内容」）交给 `resizePageH` —— 预览与提交用**同一个纯函数**，
// 否则会出现「拖到这里、松手跳一下」，那正是 AGENTS.md 反复强调的单一真相问题。
const s = frs.current
const p0 = doc.pages.find((q) => q.id === s.id)
if (!p0) return
const w = toWorld(e.clientX, e.clientY)
const h = resizePageH(p0, s.oh + (w.y - s.oy)).h
s.cur = h
setFrameH({ id: s.id, h })
return
}
if (frm.current) {
const f = frm.current
const dx = (e.clientX - f.sx) / view.z
const dy = (e.clientY - f.sy) / view.z
// 低于 DRAG_SLOP 当单击（只切页，不动屏），别让手抖把整块屏挪走
if (!beyondSlop(dx, dy)) return
const nx = Math.round(f.ox + dx)
const ny = Math.round(f.oy + dy)
setFrameLive({ id: f.id, x: nx, y: ny })
return
}
if (rsz.current) {
const r0 = rsz.current
const dx = (e.clientX - r0.sx) / view.z
const dy = (e.clientY - r0.sy) / view.z
const o = r0.o
let x = o.x, y = o.y, w = o.w, h = o.h
if (r0.h.includes("e")) w = Math.max(24, o.w + dx)
if (r0.h.includes("s")) h = Math.max(16, o.h + dy)
if (r0.h.includes("w")) { w = Math.max(24, o.w - dx); x = o.x + dx }
if (r0.h.includes("n")) { h = Math.max(16, o.h - dy); y = o.y + dy }
setLive(new Map([[r0.id, { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }]]))
return
}
const d = mvd.current
if (!d) return
const w = toWorld(e.clientX, e.clientY)
const pg = doc.pages.find((p) => p.id === d.pid)!
const dx = w.x - d.sx
const dy = w.y - d.sy
const first = d.orig.get(d.ids[0])!
let nx = first.x + dx
let ny = first.y + dy
const ctrl = d.ctrl || e.ctrlKey || e.metaKey
if (!ctrl) {
nx = onGrid(nx, pg.x)
ny = onGrid(ny, pg.y)
const primary = pg.comps.find((q) => q.id === d.ids[0])!
const others = pg.comps.filter((q) => !d.ids.includes(q.id) && famOf(q.kind).fam === famOf(primary.kind).fam && !q.locked).map((q) => ({ x: pg.x + q.x, y: pg.y + q.y, w: q.w, h: q.h }))
const f = famOf(primary.kind)
if (f.fam) {
const m = magneticPull({ x: pg.x + nx, y: pg.y + ny, w: primary.w, h: primary.h }, others, f.fam, f.axis)
d.pull = m.pull
if (m.pull > 0.02) { nx = m.x - pg.x; ny = m.y - pg.y }
}
const g = guidesFor(pg.x + nx, pg.y + ny, primary.w, primary.h, primary.id, pg)
if (d.pull < 0.5) { nx = g.x - pg.x; ny = g.y - pg.y }
for (const ex of [0, 16, pg.w - primary.w - 16, pg.w - primary.w]) {
if (ex >= -1 && Math.abs(nx - ex) <= 16) { nx = Math.max(0, ex); break }
}
for (const ey of [0, 16, pg.h - primary.h - 16, pg.h - primary.h]) {
if (ey >= -1 && Math.abs(ny - ey) <= 16) { ny = Math.max(0, ey); break }
}
const pk = primary.kind
if (pk === "appbar" || pk === "tabs") {
if (ny <= 64) ny = 0
if (Math.abs(nx) <= 32) nx = 0
}
if (pk === "navbar" && !(primary.w <= 120 && primary.h > 200)) {
if (ny + primary.h >= pg.h - 64) ny = pg.h - primary.h
if (Math.abs(nx) <= 32) nx = 0
}
if (pk === "fab" || pk === "extfab") {
if (nx <= 64) nx = 16
if (nx + primary.w >= pg.w - 64) nx = pg.w - primary.w - 16
if (ny <= 64) ny = 16
if (ny + primary.h >= pg.h - 64) ny = pg.h - primary.h - 16
}
if (pk === "navrail") {
if (nx <= 64) nx = 0
}
/*  夹回页内。**必须在磁吸与 kind 特例之后**，因为那些分支会把
   nx/ny 推到页外（`pg.h - primary.h - 16` 这种）。
   之前这里缺了夹取，于是「拖出去的组件回不来」：
   `.etd-screen` 是 `overflow:hidden`，越界的组件**直接看不见**，
   而文档里它的坐标已经改了 —— 用户以为组件丢了，`Ctrl+Z` 也只能退到松手那一刻。

   夹取统一走 `snapBox`（4dp → 磁吸 → clamp 的单一真相，见 AGENTS.md）：
   它和灵感库幽灵预览（`placePreview`）、store 的落盘（`dropLib`）是同一个函数，
   所以「预览在这里、落下偏几像素」那类不一致被结构性地排除。 */
nx = Math.max(0, Math.min(nx, Math.max(0, pg.w - primary.w)))
ny = Math.max(0, Math.min(ny, Math.max(0, pg.h - primary.h)))
setGuides({ x: g.gx === undefined ? undefined : g.gx, y: g.gy === undefined ? undefined : g.gy })
} else {
nx = Math.round(nx); ny = Math.round(ny)
setGuides({})
}
const nl = new Map<string, Live>()
for (const id of d.ids) {
const o = d.orig.get(id)!
nl.set(id, { x: Math.round(nx + (o.x - first.x)), y: Math.round(ny + (o.y - first.y)), w: o.w, h: o.h })
}
setLive(nl)
}
const end = () => {
if (run) return
// 拖拽结束即清高亮：读一次快照给下面各分支用，别让桶一直亮着
const hot = trashHot
if (hot) setTrashHot(false)
if (mq.current) {
const m = mq.current
mq.current = null
setMarquee(null)
const x0 = Math.min(m.x0, m.x1)
const x1 = Math.max(m.x0, m.x1)
const y0 = Math.min(m.y0, m.y1)
const y1 = Math.max(m.y0, m.y1)
// 未越过 DRAG_SLOP 一律按单击：点空白 = 取消选择
if (!beyondSlop(x1 - x0, y1 - y0)) { select(""); return }
const hit: string[] = []
for (const p of doc.pages) {
for (const c of p.comps) {
if (c.locked || c.hidden) continue
const cx = p.x + c.x
const cy = p.y + c.y
if (cx < x1 && cx + c.w > x0 && cy < y1 && cy + c.h > y0) hit.push(c.id)
}
}
if (!hit.length) select("")
else setSelection(hit)
return
}
if (pan.current) { pan.current = null; return }
/**
 * 提交页高。
 *
 *  必须放在**顶层**，不能塞进 `if (frm.current)` 里 ——
 * 拉伸页高与拖画框是两个互斥手势，`frm.current` 期间一定是 null，
 * 放进去就永远走不到（表现为「拖动时预览正常，松手不落盘」）。
 *
 * `setPageH` 内部已 `begin`/`commit`（一次撤销回退整次拉伸），
 * 且复用同一套夹取 —— 这里不再自己算一遍，避免「预览一个高度、落下另一个」。
 *
 *  取的是 **ref 里的 `cur`**，不是 `frameH` state：
 * state 在同一个事件处理器里还是上一次渲染的旧值（React 批处理），
 * 用它会提交到松手前的那个高度 —— 表现为「拉到底松手，高度又弹回去一点」。
 */
if (frs.current) {
const s = frs.current
frs.current = null
setFrameH(null)
if (s.cur !== s.oh) setPageH(s.cur)
return
}
if (frm.current) {
const f = frm.current
frm.current = null
const st = stage.current
/** 帧在屏幕坐标系里的矩形（用于飞向回收站的动画起点） */
const flyRect = (p: Page) => {
const r = st?.getBoundingClientRect()
const fx = frameLive && frameLive.id === p.id ? frameLive.x : p.x
const fy = frameLive && frameLive.id === p.id ? frameLive.y : p.y
if (!r) return null
return {
x: r.left + view.x + (fx - BEZEL) * view.z,
y: r.top + view.y + (fy - FRAME_LABEL_H - BEZEL) * view.z,
w: (p.w + BEZEL * 2) * view.z,
h: (p.h + BEZEL * 2) * view.z,
}
}
if (hot) {
// 整块屏幕拖进回收站：先起飞，再从文档里摘掉
const p = doc.pages.find((q) => q.id === f.id)
setFrameLive(null)
if (p) {
const r = flyRect(p)
if (r) setFlyTrash({ ...r, label: p.name, type: "page" })
throwPage(f.id)
}
return
}
if (frameLive) {
begin("frame")
// 组件坐标 `c.x/c.y` 是**页局部**坐标，世界位置 = `p.x + c.x`。
// 画框整体挪了 `p.x`，组件作为 `.etd-screen` 的子节点就自然跟着走了；
// 再补一次同量的 dx/dy，组件实际移动 **2×dx**（坐标系混用，见 AGENTS.md）。
const pages = doc.pages.map((p) => (p.id === f.id ? { ...p, x: frameLive.x, y: frameLive.y } : p))
commit({ ...doc, pages })
setFrameLive(null)
}
return
}
if (rsz.current) {
const r0 = rsz.current
rsz.current = null
const l = live.get(r0.id)
setLive(new Map())
if (l) {
begin("size")
const pages = doc.pages.map((p) => p.id === r0.pid ? { ...p, comps: p.comps.map((c) => c.id === r0.id ? { ...c, ...l } : c) } : p)
commit({ ...doc, pages })
}
return
}
const d = mvd.current
mvd.current = null
if (!d) { setLive(new Map()); return }
if (hot) {
// 组件（或多选）拖进回收站：移动不落盘，先起飞再摘除
const st = stage.current
const pg = doc.pages.find((p) => p.id === d.pid)
const o = live.get(d.ids[0]) || d.orig.get(d.ids[0])
const r = st?.getBoundingClientRect()
if (r && pg && o) {
setFlyTrash({
x: r.left + view.x + (pg.x + o.x) * view.z,
y: r.top + view.y + (pg.y + o.y) * view.z,
w: o.w * view.z,
h: o.h * view.z,
label: d.ids.length > 1 ? t("trash.count", { n: d.ids.length }) : pg.comps.find((c) => c.id === d.ids[0])?.text || t("trash.comp"),
type: "comp",
})
}
setLive(new Map())
setGuides({})
throwComps(d.ids)
return
}
if (live.size) {
begin("move")
const snap = new Map(live)
setLive(new Map())
setGuides({})
const pages = doc.pages.map((p) => p.id === d.pid ? { ...p, comps: p.comps.map((c) => snap.has(c.id) ? { ...c, ...snap.get(c.id)! } : c) } : p)
commit({ ...doc, pages })
if (d.pull > 0.5 && d.ids[0]) {
setSettle(d.ids[0])
setTimeout(() => setSettle(""), 380)
} else setGuides({})
} else setGuides({})
}
/** 启动平移。命中判定归发起这次 pointerdown 的元素自己管，这里只负责记锚点。 */
const startPan = (e: React.PointerEvent) => {
pan.current = { sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y }
;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
}
/** 框选：屏幕内的空白按下走这条 */
const startMarquee = (e: React.PointerEvent) => {
const w = toWorld(e.clientX, e.clientY)
mq.current = { x0: w.x, y0: w.y, x1: w.x, y1: w.y }
;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
}
// 智能拖拽：不再有「选择 / 抓手」工具，按指针落点决定这次按下是拖组件还是拖画布。
// 中键 / 空格是通用习惯，保留。
const stageDown = (e: React.PointerEvent) => {
// 自己一动手就停止跟随（与 Figma 一致）：镜头该归自己了。
setFollowing(null)
// 运行态：stage 上不启动任何画布级拖拽（RunView 自己接管翻页手势）
if (run) return
if (e.button === 1 || space) { startPan(e); return }
if (e.button !== 0) return
// 屏幕外（stage 空白、画框留白、边框环）→ 直接平移画布；屏幕内 → 交给屏幕/组件
if (!insideScreen(document.elementFromPoint(e.clientX, e.clientY))) { startPan(e); return }
startMarquee(e)
}
const frameDown = (e: React.PointerEvent, p: Page) => {
if (run) return
e.stopPropagation()
if (pgActive(p)) {
if (e.button !== 0) return
startMarquee(e)
return
}
switchPage(p.id)
}
const pgActive = (p: Page) => p.id === doc.activePage
const placePreview = (rect: { left: number; top: number }, px: number, py: number): { p: Page; x: number; y: number; w: number; h: number } | null => {
if (!drag || (drag.type !== "part" && !drag.lib)) return null
const wx = (px - rect.left - view.x) / view.z
const wy = (py - rect.top - view.y) / view.z
for (let i = doc.pages.length - 1; i >= 0; i--) {
const pg = doc.pages[i]
if (wx >= pg.x && wx <= pg.x + pg.w && wy >= pg.y && wy <= pg.y + pg.h) {
const preset = drag.lib ? null : PARTS.find((q) => q.kind === drag.kind)
const w = drag.lib ? drag.lib.w : preset ? preset.w : 160
const h = drag.lib ? drag.lib.h : preset ? preset.h : 52
// 与 store 的 dropLib 共用 snapBox：幽灵预览落在哪，松手就落在哪
const at = snapBox(w, h, wx - pg.x - w / 2, wy - pg.y - h / 2, pg.w, pg.h)
return { p: pg, x: at.x, y: at.y, w, h }
}
}
return null
}
const beginEdit = (e: React.MouseEvent<Element>, c: CanvasComp) => {
  // 预览态不编辑；锁定组件不给就地改字（要走 Inspector）
  if (run || c.locked || !canEditText(c.kind)) return
  e.stopPropagation()
  setEditing(c.id)
}
// 编辑中的输入框样式：从组件自身高度反推字号，让输入时的观感与静态渲染接近
const editFont = (h: number) => Math.max(12, Math.min(30, Math.round(h * 0.42)))
const labelDown = (e: React.PointerEvent, p: Page) => {
// 名签是「拖整块屏」的专用手柄：运行态一律不启动
if (run) return
e.stopPropagation()
switchPage(p.id)
frm.current = { id: p.id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, comps: new Map() }
;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
}

/**
 * 画框底边的页高把手。
 *
 * 挂在**边框环**那一圈（`.etd-frame` 的下边缘），不挂在屏幕内容上 ——
 * 否则它会挡住屏幕最下面 12px 的组件，而那 12px 正是用户最想放东西的地方。
 * 边框宽度是 `BEZEL`（10px），把手高做成 `BEZEL` 的一半左右正好落在那一圈里。
 */
const sizeDown = (e: React.PointerEvent, p: Page) => {
if (run) return
e.stopPropagation()
switchPage(p.id)
const w = toWorld(e.clientX, e.clientY)
frs.current = { id: p.id, sy: e.clientY, oy: w.y, oh: p.h, cur: p.h }
setFrameH({ id: p.id, h: p.h })
;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
}

/**
 * 诊断（寄居在画布 HUD 上）。
 *
 * `fixLayout()` 是**有副作用**的（真的会挪组件），所以 `begin/commit` 由 store 自己管，
 * 这里只负责报数。计数回显 2 秒后收回，timer 挂在 ref 上并在卸载时清掉。
 */
const diagnose = () => {
const n = fixLayout()
setFixMsg(String(n))
toast.show(t("toolbar.diagnose") + " · " + n, "info")
if (fixTimer.current !== null) window.clearTimeout(fixTimer.current)
fixTimer.current = window.setTimeout(() => { fixTimer.current = null; setFixMsg("") }, 2000)
}
/**
 * 导出当前屏为 PNG（逻辑与顶栏旧实现逐行一致：懒加载 → 等字体 → 取屏 → 下载）。
 * `html-to-image` 懒加载是刻意的：它只在这一个按钮用到，不进首屏包。
 */
const savePng = async () => {
try {
const { toPng } = await import("html-to-image")
await document.fonts.ready
const el = document.querySelector('[data-screen="' + doc.activePage + '"]') as HTMLElement
if (!el) return
const url = await toPng(el, { pixelRatio: 2, cacheBust: true })
const a = document.createElement("a")
a.href = url
a.download = doc.activePage + ".png"
a.click()
} catch {
toast.show(t("app.failed"), "error")
}
}

/**
 * 选中态的尺寸读数（专业设计工具的签名件）。
 *
 *  坐标系：**放在 `.etd-world` 这棵被 `translate(view) scale(z)` 变换的子树里**，
 *   定位用**世界坐标** `page.x + comp.x`（`comp.x` 本身是页局部）。
 *   于是它和 `.etd-frame` / `.etd-comp` 共用同一个变换，缩放平移时**结构上不可能漂移** ——
 *   如果把它放到 stage 上按屏幕坐标算，就会变成第四套坐标系，pan/zoom 一次就错位。
 *
 * 显示值用**页局部** x/y（= Inspector 里那两个框里的数），不是世界坐标：
 * 用户要照着往 Inspector 里敲，世界坐标是没法用的。
 * 只在「恰好选中一个」且不在任何拖拽中时出现；拖拽中组件坐标是预览值，
 * 读数会跟着抖，而且正在被按住的手势不该多出信息噪声。
 */
let meas: { wx: number; wy: number; w: number; h: number; lx: number; ly: number } | null = null
if (!run && !live.size && !frameLive && !frameH && !marquee && !multi.length && doc.selected) {
for (const p of doc.pages) {
const c = p.comps.find((q) => q.id === doc.selected)
if (c && !c.hidden) { meas = { wx: p.x + c.x, wy: p.y + c.y, w: c.w, h: c.h, lx: c.x, ly: c.y }; break }
}
}

/**
 * `.etd-world` 的内联样式。
 *
 * `--inv-z` 是缩放的倒数，供**交互控件抵消缩放**用。
 * 交互控件（页高把手）的可抓尺寸必须**恒定屏幕像素**：本项目缩放范围 0.25×–3×，
 * 而把手原本写的是 10px **世界**单位 —— 0.25× 时它在屏幕上只剩 2.5px，等于抓不住。
 * 这与标尺「标签恒定屏幕像素」是同一条原则。
 *
 *  挂在元素上而不是 `:root`：自定义属性会继承到画布内的所有后代，
 * 且 `ui/*.css` 不许新增 `:root` 令牌（AGENTS.md 归属表纪律）。
 * CSS 侧用 `calc(12px * var(--inv-z, 1))` 消费它。
 *  `as React.CSSProperties` 不能省：`--inv-z` 不是 `CSSProperties` 的已知键。
 */
const worldStyle = {
"--inv-z": 1 / view.z,
transform: "translate(" + view.x + "px," + view.y + "px) scale(" + view.z + ")",
} as React.CSSProperties
  return (
<div className="etd-center" onPointerEnter={showHud} onPointerLeave={armHud}>
{/*
浮动 HUD：压在舞台上沿居中。
 `pointerdown` / `wheel` 在**根上**截断，而不是逐个按钮 —— 事件从子元素冒上来
   必然经过根，所以这一行天然覆盖将来新增的任何按钮（逐个挂 handler 才是那种
   「下一个人忘了加，点一下就变成画布平移」的漏法）。
   HUD 是 `.etd-stage` 的兄弟而不是子节点，但它浮在 stage 之上，
   这一行是给「万一以后被挪进 stage」以及全局 pointer 监听留的闸。
 类名保留 `.etd-canvasbar`：按钮皮肤（`.etd-canvasbar button` / `button.on`）
   在基线与本文件里都写在那条名下，而 `App.test.tsx` 直接按它取「退出运行」，
   去掉会连带改别人的测试。布局全部由 `.etd-canvas-hud` 承担（本文件里写在它之后）。 */}
<div
className={"etd-canvas-hud etd-canvasbar" + (hudMin ? " is-collapsed" : "")}
onPointerDown={(e) => e.stopPropagation()}
onWheel={(e) => e.stopPropagation()}
>
<div className="etd-canvas-hud-body">
<span className="etd-canvas-hud-name">{active.name}<b className="etd-canvas-hud-size">{active.w}x{active.h}</b></span>
<span aria-hidden="true" className="etd-canvas-hud-div" />
<button onClick={() => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1 / 1.2)}>-</button>
{/*  这里**故意不显示缩放百分比**。纪律是「HUD 管动作、状态栏管数字」：
    缩放读数在 `.etd-status` 里（那里可点一下回 100%），HUD 只留 −/+/适应三个动作。
    两处都显示数字会让 `getByText("80%")` 撞成 "Found multiple elements"，
    而更根本的问题是：同一个数字在屏幕上出现两次，就有了两处可能过期。 */}
<button onClick={() => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.2)}>+</button>
<button onClick={fit}>{t("shortcut.fit")}</button>
<button className={run ? "on" : ""} onClick={() => (run ? exitRun() : enterRun())}>{run ? t("toolbar.exitRun") : t("toolbar.run")}</button>
<span aria-hidden="true" className="etd-canvas-hud-div" />
<button onClick={tidy} title={t("toolbar.tidy")} aria-label={t("toolbar.tidy")}><IcoTidy size={13} /></button>
<button onClick={diagnose} title={t("toolbar.diagnose")} aria-label={t("toolbar.diagnose")}><IcoCheck size={13} />{fixMsg}</button>
<button onClick={savePng} title={t("toolbar.png")}>{t("toolbar.png")}</button>
<button className={safeArea && !run ? "on" : ""} disabled={run} onClick={() => setSafeArea((v) => !v)} title={t("canvas.safeArea")} aria-label={t("canvas.safeArea")} aria-pressed={safeArea && !run}><IcoSafe size={13} /></button>
</div>
<button className="etd-canvas-hud-toggle" onClick={showHud} title={t("canvas.showHud")} aria-label={t("canvas.showHud")}><IcoOpen size={14} /></button>
</div>
<PresenceFollow view={view} stage={stage} setView={setView} />
<div ref={stage} className="etd-stage" onPointerDown={stageDown} onPointerMove={(e) => { moving(e); publishPresence(toWorld(e.clientX, e.clientY)); if (drag?.type === "part") { const el = stage.current; const next = el ? placePreview(el.getBoundingClientRect(), e.clientX, e.clientY) : null; setPv((prev) => (samePv(prev, next) ? prev : next)) } else if (pv) setPv(null); if (drag && drag.type === "anim") { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-comp-id]") as HTMLElement | null; setHoverA(el?.dataset.compId || "") } else if (hoverA) setHoverA("") }} onPointerUp={end} onPointerLeave={() => { setHoverA(""); setPv(null) }} onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
{run ? <RunView close={exitRun} /> : (
        <div className="etd-world" style={worldStyle}>
{doc.pages.map((p) => {
const fx = frameLive && frameLive.id === p.id ? frameLive.x : p.x
const fy = frameLive && frameLive.id === p.id ? frameLive.y : p.y
// 拖动中的页高预览：只改这一页的 `h`，其余一切（组件坐标、页宽、页原点）不动
const ph = frameH && frameH.id === p.id ? frameH.h : p.h
// 边框环与屏幕同心同曲率：外框圆角 = R + BEZEL（不是魔法数 R + 10）
const rad = frameRadii(p.w)
const R = rad.screen
const lr = runRadii(p.comps.map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, w: c.w, h: c.h })), doc.m3.shape, doc.m3.brand ? doc.m3.brand.radius : undefined)
return (
<div key={p.id} className="etd-frame" style={{ left: fx - BEZEL, top: fy - FRAME_LABEL_H - BEZEL, width: p.w + BEZEL * 2, height: ph + BEZEL * 2 + FRAME_LABEL_H }}>
{/* 标题掉进顶部标尺的遮挡带时让位 —— 见 `.etd-frame-label.under-ruler` 的注释。
            判据是纯函数 `labelUnderRuler()`，能被 vitest 直接覆盖。 */}
        <div
          className={"etd-frame-label" + (labelUnderRuler(fy - FRAME_LABEL_H - BEZEL + 8, view.y, view.z) ? " under-ruler" : "")}
          style={{ top: 8, fontSize: 13 / Math.min(1.2, Math.max(0.8, view.z)) }}
          onPointerDown={(e) => labelDown(e, p)}
        >
<span className={pgActive(p) ? "sel" : ""} style={{ fontWeight: pgActive(p) ? 800 : 600, color: pgActive(p) ? "var(--ink)" : "var(--ink-4)" }}>{p.name} {p.w}x{ph}</span>
</div>
{/* 边框环只在下层：它比屏幕每边大 BEZEL，露出这一圈就够，不参与遮挡屏幕内容。
不挂 onPointerDown —— 让它冒泡到 stage，由 stage 按落点判定「屏幕外 → 平移」。 */}
<div className={"etd-frame-outer" + (pgActive(p) ? " sel" : "")} style={{ left: 0, top: FRAME_LABEL_H, width: p.w + BEZEL * 2, height: ph + BEZEL * 2, borderRadius: rad.outer }} />
{/* 底边的页高把手。
    放在边框环那一圈里（BEZEL=10），**不覆盖屏幕内容**——
    屏幕最下面那 10px 恰恰是用户最想放东西的地方，被把手盖住就没法放了。
    `touch-action:none` 是必须的：不加的话浏览器会把拖动手势吃掉去做页面滚动，
    表现是「拉不动」。

    `role="slider"` 而不是 `separator`：separator 是「分隔两块面板的拖拽条」，
    而这里是「调一个数值」。而且 `App.test.tsx` 有一条
    「渲染工具栏…与两条可拖动分隔条」断言 `getAllByRole("separator").length === 2` ——
    挂成 separator 会把计数变成 4 并让那条冒烟测试变红。用 slider 既语义正确又不撞。 */}
<div
className="etd-frame-size"
style={{
        left: 0,
        /* 锚在**屏幕内容下沿**（不是下沿 -5），再往下长：
           一半压进屏幕内容会挡住用户最想放东西的 bottom 边。 */
        top: FRAME_LABEL_H + ph + BEZEL,
        /* 高度乘 `--inv-z` 抵消缩放：恒定 12 **屏幕**像素的可抓高度——
           缩放范围 0.25×–3×，世界单位 10px 在 0.25× 屏幕上只剩 2.5px，抓不住。 */
        height: "calc(12px * var(--inv-z, 1))",
        width: p.w + BEZEL * 2,
      }}
onPointerDown={(e) => sizeDown(e, p)}
title={t("canvas.pageHeight")}
/* 数值范围如实报出来：下限是「内容最低边 + 16」（缩短不得让内容看不见），
   上限 4096。读屏用户能知道还能拖多少。 */
role="slider"
aria-orientation="horizontal"
aria-label={t("canvas.pageHeight")}
aria-valuemin={pageShrinkFloor(p)}
aria-valuemax={PAGE_H_MAX}
aria-valuenow={ph}
/>
<div className={"etd-screen" + (p.bgCls ? " " + p.bgCls : "")} data-screen={p.id} style={{ left: BEZEL, top: FRAME_LABEL_H + BEZEL, width: p.w, height: ph, borderRadius: R, background: p.bg, backgroundSize: p.bgSize || undefined }} onPointerDown={(e) => frameDown(e, p)}>
{/* M9 退场幽灵：被删掉的那一块按**最后的位置**淡出 180ms。
    它必须渲染在它原来所属的那一屏里（`g.pageId === p.id`），否则会跑到别的屏上。
    `pointer-events:none` 保证它抢不到任何手势；`aria-hidden` 因为它没有语义。 */}
{ghosts.filter((g) => g.pageId === p.id).map((g, gi) => (
<div key={"gh" + gi} className="etd-ghost etd-anim-leave" aria-hidden="true" style={{ left: g.x, top: g.y, width: g.w, height: g.h }} />
))}
{/* 安全区参考线。**必须是 .etd-screen 的第一个子节点**：
    同为 position:absolute 且 z-index:auto，谁在后面谁压谁 ——
    放第一个就正好在屏幕底色之上、组件之下。pointer-events:none 保证它抢不到任何手势。 */}
{safeArea && <div className="etd-safe" style={{ borderRadius: Math.max(0, R - 16) }} />}
{p.comps.map((c) => {
const l = live.get(c.id)
const px = l?.x ?? c.x
const py = l?.y ?? c.y
const pw = l?.w ?? c.w
const ph = l?.h ?? c.h
const sel = doc.selected === c.id || multi.includes(c.id)
return (
<motion.div key={c.id} data-comp-id={c.id} className={"etd-comp" + (sel ? " sel" : "") + (c.locked ? " locked" : "") + (c.hidden ? " hidden" : "") + (settle === c.id ? " settle" : "") + (flashIds.has(c.id) ? " etd-anim-flash" : "") + (enterIds.has(c.id) ? " etd-anim-enter" : "")} style={{ left: px, top: py, width: pw, height: ph, pointerEvents: c.hidden ? "none" : undefined, outline: !sel && hoverA === c.id ? "2px dashed var(--accent)" : undefined }} whileTap={c.locked ? undefined : { scale: 0.97 }} onPointerDown={(e) => moveStart(e, { ...p, x: fx, y: fy }, c)} onDoubleClick={(e) => beginEdit(e, c)}>
<Node c={{ ...c, w: pw, h: ph }} skin={doc.theme} m3={doc.m3} radii={lr.get(c.id)} live={{ live: run || sel, onText: (id: string, v: string) => updateComp(id, { text: v }, "text"), onToggle: (id: string, v: boolean) => updateComp(id, { on: v }, "on") }} />
{editing === c.id && (
<input
  className="etd-comp-edit"
  data-editing="1"
  autoFocus
  defaultValue={c.text}
  onPointerDown={(e) => e.stopPropagation()}
  onChange={(e) => updateComp(c.id, { text: e.target.value }, "text")}
  onBlur={() => setEditing("")}
  onKeyDown={(e) => {
    if (e.key === "Enter") { e.preventDefault(); setEditing("") }
    if (e.key === "Escape") { e.preventDefault(); setEditing("") }
  }}
  style={{ fontSize: editFont(ph) }}
/>
)}
{sel && !c.locked && HANDLES.map((hh) => {
const pp = handlePos(hh, pw, ph)
return <span key={hh} className="etd-handle" style={{ left: pp.left, top: pp.top, cursor: handleCur(hh) }} onPointerDown={(e) => { e.stopPropagation(); rsz.current = { id: c.id, pid: p.id, h: hh, sx: e.clientX, sy: e.clientY, o: { x: px, y: py, w: pw, h: ph } }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId) }} />
})}
</motion.div>
)
})}
</div>
</div>
)
})}
<svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
{doc.pages.flatMap((p) => p.comps.filter((c) => c.link).map((c) => {
const t = doc.pages.find((q) => q.id === c.link)
if (!t) return null
/* `stroke` 是 SVG 表现属性，与 `strokeWidth` 一样接受 `var()`（CSS 自定义属性
   在表现属性里合法 —— 现代浏览器按 CSS 声明解析）。字面量 `#111111` 在深色外壳下
   会把跳转连线画成一条隐形线。`strokeWidth` 继续按 `2 / view.z` 手动补偿缩放，不动。 */
return <line key={c.id} x1={p.x + c.x + c.w / 2} y1={p.y + c.y + c.h / 2} x2={t.x} y2={t.y + t.h / 2} stroke="var(--ink)" strokeWidth={2 / view.z} strokeDasharray={6 / view.z} />
}))}
</svg>
{marquee && (
<div className="etd-marquee" style={{ left: Math.min(marquee.x0, marquee.x1), top: Math.min(marquee.y0, marquee.y1), width: Math.abs(marquee.x1 - marquee.x0), height: Math.abs(marquee.y1 - marquee.y0) }} />
)}
{guides.x !== undefined && <div className="etd-guide" style={{ left: guides.x, top: -4000, width: Math.max(1, 1.5 / view.z), height: 9000 }} />}
{guides.y !== undefined && <div className="etd-guide" style={{ top: guides.y, left: -4000, height: Math.max(1, 1.5 / view.z), width: 9000 }} />}
{pvView && (
<div style={{ position: "absolute", left: pvView.p.x + pvView.x, top: pvView.p.y + pvView.y, width: pvView.w, height: pvView.h, opacity: 0.55, border: "2px dashed var(--accent)", borderRadius: 12, pointerEvents: "none", zIndex: 40 }} />
)}
{meas && (
/* 选中组件的 x y w h 读数。
   位置在**世界坐标**里（`meas.wx/wy` 已经是 `page.x + comp.x`），而它本身是
   `.etd-world` 的子节点 —— 与 `.etd-frame`/`.etd-comp` 走同一个
   `translate(view.x,view.y) scale(view.z)`，所以平移缩放时它必然跟着选中框走，
   不存在「自己算一套屏幕坐标」那种必然漂移的第四坐标系。
   `top` 多出的 `8 / view.z` 是把 8 屏幕 px 折回世界单位，于是缩放时读数与框的间距恒定；
   字号用与 `.etd-frame-label` 同一套 `13 / clamp(view.z)` 反向补偿（同样在被变换的
   子树里，两者观感一致）。`pointer-events:none` 在 CSS 里 —— 它绝不能吃掉一次拖拽。 */
<div
className="etd-measure"
style={{ left: meas.wx, top: meas.wy + meas.h + 8 / view.z, fontSize: 13 / Math.min(1.2, Math.max(0.8, view.z)) }}
>
<span className="etd-measure-val">x {meas.lx}</span>
<span className="etd-measure-val">y {meas.ly}</span>
<span className="etd-measure-val">w {meas.w}</span>
<span className="etd-measure-val">h {meas.h}</span>
</div>
)}
{/* 协作光标 / 选中环。放在 `.etd-world` 里 = 与世界共用同一套变换，
    位置用世界坐标，结构上不可能漂移（同上面度量片的理由）。 */}
<PresenceLayer />
</div>
)}
{/* 标尺：钉在 stage 的上/左内边，作为 `.etd-world` 的**兄弟**挂进来，
    于是它继承 stage 的裁剪与命中设置，自己再声明 `pointer-events:none`。
    运行态不挂 —— 那里显示的是作品，不是编辑器 chrome（同 `run` 判据）。
    视图与舞台元素由 props 传进去，数学全在 `lib/ruler.ts`。 */}
{!run && <Rulers view={view} stage={stage} />}
{!run && <TrashBin />}
{/* 空画布引导卡。判据在组件内部（整篇文档零组件），自己读 store，不接 props。
    指针安全是结构性的：覆盖层 `pointer-events:none`，只有卡片本身恢复，
    所以平移 / 缩放 / 框选 / 拖放都照常可用。 */}
{!run && <NewProjectCard />}
</div>
</div>
)
}