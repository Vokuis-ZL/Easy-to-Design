import type { CSSProperties } from "react"
import type * as React from "react"
import { scaleR, variantStyle } from "./material"
import type { M3Theme } from "./types"
import type { CanvasComp } from "./types"
import { AVATAR_PH, BG_PH, COVER_PH } from "./data"
import { useEffect, useState } from "react"
import { LUCIDE } from "./lucide/icons"
import { ensureGalaxy, galaxyCode, galaxyReady } from "./inspire"
import { ovColorOf } from "./lib/spec"
import { compFontStack, paletteFor } from "./lib/palette"
import { skinBorder, skinRadius, skinSurface, skinSurfaceEffect, skinTokens, skinWeight } from "./lib/skins"
import { avatarStack, mapGridStep, parseProgress, progressText, ringGeometry, skeletonRows, splitWords } from "./lib/parts"
import { useG11n } from "./components/g11n-context"
import { isTsxCode } from "./lib/tsx-marker"
import { ReactPreviewFrame } from "./components/ReactPreviewFrame"

export interface Radii { tl: number; tr: number; bl: number; br: number }
/** `c.style` 的唯一取值口：kind 不在 STYLE_KINDS 或值非法都返回 ""，由调用方回落调色板 */
const ovColor = (c: CanvasComp): string => ovColorOf(c.kind, c.style);
const GLYPH: Record<string, string> = { menu: "☰", more_vert: "⋮", more: "⋮", search: "⌕", edit: "✎", add: "+", star: "★", check: "✓", home: "⌂", person: "●", chevron_right: "›", info: "ⓘ", close: "✕", lock: "🔒", signal_wifi_4_bar: "≋", battery_full: "▰", arrow_drop_down: "▾", keyboard_arrow_down: "▾", delete: "⌫", favorite: "♥", settings: "⚙", play_arrow: "▶", layers: "▤", palette: "◐", back: "‹", next: "›", up: "∧", down: "∨", tabs: "▤", grid: "◫", apps: "⋮⋮", compass: "◈", flag: "⚑", pin: "◉", route: "☍", done: "☑", undo: "⟲", redo: "⟳", refresh: "↻", save: "⛁", share: "⤴", send: "➤", copy: "⧉", cut: "✂", paste: "⎙", filter: "⧩", sort: "⇅", more_h: "⋯", expand: "⤢", play: "▶", pause: "⏸", stop: "■", prev: "⏮", skip: "⏭", music: "♪", video: "🎬", camera: "📷", image: "🖼", mic: "🎙", vol: "🔊", mute: "🔇", cast: "📺", film: "🎞", call: "☎", mail: "✉", chat: "💬", send2: "📨", inbox: "📥", contacts: "👥", group: "👪", video_call: "📹", rss: "📡", bell: "🔔", bell_off: "🔕", warn: "⚠", error: "ⓧ", help: "?", unlock: "🔓", eye: "👁", eye_off: "🚫", star_o: "☆", heart: "♥", heart_o: "♡", bolt: "⚡", gift: "🎁", award: "🏆", fire: "🔥", doc: "📄", folder: "📁", box: "📦", cart: "🛒", card: "💳", cash: "💵", tag: "🏷", gift2: "🎀", book: "📖", pen: "🖊", key: "🔑", tool: "🔧", gear: "⚙", clock: "🕐", cal: "📅", map: "🗺", car: "🚗", home2: "🏠", shop: "🏪", coffee: "☕", sun: "☀", moon: "☾", cloud: "☁", rain: "☂", snow: "❄", leaf: "🍃", flower: "✿", tree: "🌲", wave: "🌊", mount: "⛰", pets: "🐾", sport: "⚽" }
function Ic({ n, s, c }: { n: string; s: number; c?: string }) {
return <span style={{ fontSize: s, color: c, lineHeight: 1 }}>{GLYPH[n] || n.slice(0, 1).toUpperCase()}</span>
}
export interface NodeLive {
  live: boolean
  onText?: (id: string, text: string) => void
  onToggle?: (id: string, next: boolean) => void
}

export interface NodeProps {
  c: CanvasComp
  skin: string
  m3: M3Theme
  radii?: Radii
  live?: NodeLive
}

/**
 * 把 `skinSurfaceEffect` / 等价合成里的 **border 层剥离出来**。
 *
 * 为什么要剥：`skins.ts` 为了「描边 + 阴影一次给全」把 `1px solid <色>` 拼进了
 * `box-shadow`。但 `box-shadow` 的语法是 `<color>? && [<length>{2,4} && inset?]>` ——
 * **没有 `solid` 这个关键字**（那是 `border` 才有的）。于是这条声明整体非法：
 * 浏览器与 jsdom 都会把**整条 box-shadow 丢掉**，玻璃/新拟态的阴影一起消失。
 *
 * 渲染层本来就单独给了 `skinBorder()`，所以这里只需要把非法层摘掉，
 * 不新增皮肤数据、不改 `skins.ts`（它是只读令牌层）。
 */
function dropBorderLayer(shadow: string): string {
  if (!shadow) return shadow
  return shadow
    .split(/,(?![^()]*\))/)
    .map((x) => (/\bsolid\b/.test(x) ? "" : x.trim()))
    .filter(Boolean)
    .join(",")
}

/**
 * 小控件（图标按钮 / 输入框 / 开关轨道 / FAB）专用的表面效果。
 * `skins.ts` 只导出了大表面版的 `skinSurfaceEffect`（用 `shadow`），
 * 这里用同一份令牌换成 `shadowSm`，逻辑与它逐行一致 —— 不新增第二份皮肤数据。
 * 注意：**绝不产出 transform**（画布是 4dp 网格，倾斜会让 snapBox 落点与预览对不上）。
 */
function smallEffect(key: string): { backdropFilter?: string; boxShadow: string } {
  const tk = skinTokens(key)
  const shadows = [tk.shadowSm, tk.gloss !== "none" ? tk.gloss : ""].filter(Boolean).join(",")
  return { backdropFilter: tk.blur || undefined, boxShadow: dropBorderLayer(shadows) }
}

/**
 * 狂野皮肤的强调蓝 —— 与 `skins.ts` 里 `6px 6px 0 #0B57D0` 的硬阴影**同一个蓝**。
 * 单独提成常量而不是散落字面量：改一处即可保证「阴影撞色」与「描边撞色」不脱节。
 */
const WILD_BLUE = "#0B57D0"

/**
 * 取 `html` kind 的素材代码，并在缺失时按分类异步补拉。
 *
 * 素材库已从首屏剥离（见 `inspire.ts`），所以首次渲染可能拿不到代码。
 * 这里**不 await**：未就绪时返回 `""`，Node 走既有的「虚线占位」分支；
 * chunk 到位后 `setTick` 触发一次重渲染，iframe 出现。
 * 占位与「id 不存在」是同一个视觉，所以加载中不会闪出一个错误状态。
 */
function useGalaxyCode(htmlId: string): string {
  const [, setTick] = useState(0)
  const ready = galaxyReady(htmlId)
  useEffect(() => {
    if (ready || !htmlId) return
    let alive = true
    ensureGalaxy([htmlId]).then(() => {
      if (alive) setTick((n) => n + 1)
    })
    return () => {
      alive = false
    }
  }, [htmlId, ready])
  return galaxyCode(htmlId)
}

export function Node({ c, skin, m3, radii, live }: NodeProps) {
const { t } = useG11n()
/** 只对 html kind 有意义；其余 kind 传空串，hook 内部直接短路（不查索引、不加载）。 */
const gcode = useGalaxyCode(c.kind === "html" ? c.htmlId || "" : "")
const p = paletteFor(m3)
const sh = m3.shape
const em = m3.emphasized
const fam = compFontStack(c.font, m3)
const r = radii || { tl: c.radius, tr: c.radius, bl: c.radius, br: c.radius }
const corner = m3.brand ? m3.brand.radius : 0
/** 圆角统一入口：先按 M3 形状缩放，再按皮肤倍率缩放（999 胶囊原样保留） */
const R = (px: number) => skinRadius(skin, scaleR(px, sh)) + "px"
const rad = (px: number) => skinRadius(skin, px)
const br = c.radius === 999 ? "999px" : m3.brand ? corner + "px" : radii ? rad(r.tl) + "px " + rad(r.tr) + "px " + rad(r.br) + "px " + rad(r.bl) + "px" : R(c.radius)
/** 外部内容（html/licon/bg）连圆角都不吃皮肤 —— 四个 kind 在四套皮肤下必须逐字节一致 */
const brRaw = c.radius === 999 ? "999px" : m3.brand ? corner + "px" : radii ? rad(r.tl) + "px " + rad(r.tr) + "px " + rad(r.br) + "px " + rad(r.bl) + "px" : scaleR(c.radius, sh) + "px"
const tk = skinTokens(skin)
const isWild = tk.key === "wild"
/** 药丸 ↔ 方角：狂野走硬朗直角，新拟态更圆滑，其余按 M3 原值 */
const pill = isWild ? 0 : tk.key === "clay" ? 999 : null
const vs = variantStyle(c.variant === "filled" ? "filled" : c.variant, p)
/**
 * 表面填充：强调色（主色实心 / 反色）不铺材质，只有「表面层」才叠 skinSurface。
 * 深色模式下玻璃的高光层要改成低透明白 —— 否则深色表面上会糊出一块亮白，
 * 亮白底配 `onSurface` 亮字直接读不出来（AGENTS.md：对比度是硬要求）。
 */
const fill = (bg: string) => {
  if (bg === p.primary || bg === p.error || bg === p.inverseSurface) return bg
  if (tk.key === "glass" && m3.dark) return "rgba(255,255,255,.10)," + bg
  return skinSurface(skin, bg)
}
const big = { ...skinSurfaceEffect(skin, p), boxShadow: dropBorderLayer(skinSurfaceEffect(skin, p).boxShadow) }
const small = smallEffect(skin)
/**
 * 描边：皮肤自带就用它；clay / wild 的令牌是 `borderRole: "none"`（新拟态要无描边、狂野靠硬边），
 * 补一条 —— 狂野补 2px 品牌蓝（与它的硬阴影同色），其余补调色板描边。
 * 皮肤令牌没提供描边时**必须**走这里，否则切到 wild 这两类皮肤会整个「没有轮廓」。
 */
const bd = (fallback?: string) => {
  const b = skinBorder(skin, p)
  if (b !== "none") return b
  return isWild ? "2px solid " + WILD_BLUE : "1px solid " + (fallback ?? p.outlineVariant)
}
const bw = (n: number, s: number) => skinWeight(skin, em ? n + s : n)
const base: CSSProperties = { width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", fontFamily: fam, borderRadius: br, background: fill(vs.background), color: vs.color, border: vs.border, boxShadow: big.boxShadow, backdropFilter: big.backdropFilter, animationDuration: c.duration + "ms", animationDelay: c.delay + "ms", animationIterationCount: c.loop ? "infinite" : 1 }
/** 放宽成 string：新 kind 由 `spec.ts` 的单一真相表声明，未声明的旧存档 / 野值一律走末尾兜底分支 */
const k: string = c.kind
/* ------------------------------------------------------------------ *
 * 三个「贴入的外部内容」kind：html / licon / bg
 * 绝不加皮肤材质层（AGENTS.md 铁律：落到画布上的组件必须原样渲染自己的代码）。
 * backdropFilter 显式置 undefined —— React 不渲染 undefined 的样式键，
 * 所以序列化后的 style 里连 `backdrop-filter` 这个词都不会出现。
 * ------------------------------------------------------------------ */
const RAW = { background: "transparent", border: "none", boxShadow: "none", backdropFilter: undefined } as CSSProperties
/** 外部内容专用的 base：圆角也回退到不吃皮肤的版本 */
const rawBase = (): CSSProperties => ({ ...base, ...RAW, borderRadius: brRaw })
if (k === "html") {
const code = c.htmlCode || gcode;
const on = !!live?.live;
if (!code) return <div className={"etd-node anim-" + c.anim} style={{ ...rawBase(), border: "1px dashed rgba(0,0,0,.24)", padding: 0 }} />;
/**
 * 判别式：`htmlCode` 带 TSX_MARKER 头 = TSX 源码，走第二个入口的预览 iframe
 * （sucrase 在 iframe 里转译，炸了炸不到画布）；否则维持原来那条 srcDoc 路径。
 * 复用现成的 html kind 与 htmlCode 字段，**不新增 kind**（不变量 1）。
 */
if (isTsxCode(code)) return <div className={"etd-node anim-" + c.anim} style={{ ...rawBase(), padding: 0 }}><ReactPreviewFrame code={code} title={c.htmlId} live={on} borderRadius={brRaw} /></div>;
return <div className={"etd-node anim-" + c.anim} style={{ ...rawBase(), padding: 0 }}><iframe title={c.htmlId} srcDoc={code} sandbox="" style={{ width: "100%", height: "100%", border: "none", pointerEvents: on ? "auto" : "none", borderRadius: brRaw }} /></div>
}
if (k === "licon") {
const Icon = LUCIDE[c.htmlId || ""] as React.ComponentType<{ size?: number }> | undefined;
const s = Math.max(16, Math.min(c.w, c.h) - 8);
return <div className={"etd-node anim-" + c.anim} style={{ ...rawBase(), color: p.onSurface }}>{Icon ? <Icon size={s} /> : <span style={{ fontSize: s }}>{(c.text || "?").slice(0, 1)}</span>}</div>
}
if (k === "button" || k === "primary" || k === "ghost") {
const st: CSSProperties = { ...base, fontSize: 15, fontWeight: bw(500, 200), letterSpacing: 0.3, gap: 8, padding: "0 22px", boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }
if (k === "ghost") { st.background = "transparent"; st.color = p.primary; st.border = skinBorder(skin, p) === "none" ? "1px solid " + p.outline : skinBorder(skin, p) }
if (k === "primary") { st.background = p.primary; st.color = p.onPrimary; st.border = vs.border }
/**
 * 狂野：方角 + 蓝硬边。**999 胶囊必须原样保留** —— 作者显式设的胶囊是语义，
 * 不能被皮肤的方角化吃掉（那会变成"卡片角"，破坏 pill 的表达）。
 */
if (isWild) { if (c.radius !== 999) st.borderRadius = rad(12) + "px"; st.boxShadow = tk.shadowSm }
return <div className={"etd-node anim-" + c.anim} style={st}>{c.icon ? <Ic n={c.icon} s={20} /> : null}<span>{c.text}</span></div>
}
if (k === "iconbtn") {
const s = Math.min(c.w, c.h)
return <div className={"etd-node anim-" + c.anim} style={{ ...base, borderRadius: R(Math.round(s / 2)), boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}><Ic n={c.icon || "star"} s={Math.round(s / 2)} /></div>
}
if (k === "fab") {
const s = Math.min(c.w, c.h)
return <div className={"etd-node anim-" + c.anim} style={{ ...base, borderRadius: pill !== null ? pill + "px" : R(16), background: p.secondaryContainer, color: p.onSecondaryContainer, boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}><Ic n={c.icon || "add"} s={Math.round(s * 0.42)} /></div>
}
if (k === "extfab") {
return <div className={"etd-node anim-" + c.anim} style={{ ...base, borderRadius: pill !== null ? pill + "px" : R(16), background: p.primaryContainer, color: p.onPrimaryContainer, gap: 12, padding: "0 22px", fontSize: 14, fontWeight: bw(500, 200), boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}><Ic n={c.icon || "add"} s={22} /><span>{c.text}</span></div>
}
if (k === "splitbtn") {
const partBorder = vs.border !== "none" ? vs.border : skinBorder(skin, p)
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...RAW, gap: 2 }}>
<div style={{ flex: 1, height: "100%", borderRadius: (pill !== null ? pill : rad(28)) + "px 0 0 " + (pill !== null ? pill : rad(28)) + "px", background: fill(vs.background), color: vs.color, border: partBorder, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 14, fontWeight: bw(500, 200), boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}><Ic n={c.icon || "send"} s={18} /><span>{c.text}</span></div>
<div style={{ width: 52, height: "100%", borderRadius: "0 " + (pill !== null ? pill : rad(28)) + "px " + (pill !== null ? pill : rad(28)) + "px 0", background: fill(vs.background), color: vs.color, border: partBorder, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}><Ic n="arrow_drop_down" s={22} /></div>
</div>
}
if (k === "fabmenu") {
const rows = (c.text || t("demo.fabMenu")).split(" ")
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...RAW, flexDirection: "column", justifyContent: "flex-end", alignItems: "flex-end", gap: 10, padding: 8 }}>
{rows.slice(0, 4).map((x, i) => (
<div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
<span style={{ fontSize: 13, background: fill(p.surfaceContainerHigh), color: p.onSurface, borderRadius: (pill !== null ? pill : rad(8)) + "px", padding: "6px 12px", border: skinBorder(skin, p), boxShadow: small.boxShadow }}>{x}</span>
<div style={{ width: 44, height: 44, borderRadius: pill !== null ? pill + "px" : R(14), background: i === 0 ? p.primaryContainer : p.secondaryContainer, color: i === 0 ? p.onPrimaryContainer : p.onSecondaryContainer, display: "flex", alignItems: "center", justifyContent: "center", border: skinBorder(skin, p), boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}><Ic n={c.icon || "add"} s={20} /></div>
</div>
))}
<div style={{ width: 56, height: 56, borderRadius: pill !== null ? pill + "px" : R(16), background: p.primary, color: p.onPrimary, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: small.boxShadow }}><Ic n="close" s={24} /></div>
</div>
}
if (k === "chip") {
const on = c.on !== false
const chipR = pill !== null ? pill + "px" : R(8)
return <div className={"etd-node anim-" + c.anim} style={{ ...base, borderRadius: chipR, fontSize: 13, fontWeight: bw(500, 0), gap: 6, padding: "0 14px", background: on ? fill(p.secondaryContainer) : "transparent", color: on ? p.onSecondaryContainer : p.onSurfaceVariant, border: on ? skinBorder(skin, p) : "1px solid " + p.outlineVariant, boxShadow: on ? small.boxShadow : "none", backdropFilter: on ? small.backdropFilter : undefined }}><Ic n={c.icon || "check"} s={17} /><span>{c.text}</span></div>
}
/** 顶部/侧边条类：铺表面材质 + 玻璃模糊，但保持零圆角零阴影（条本身就是边界） */
const bar = (bg: string): CSSProperties => ({ background: fill(bg), borderRadius: 0, boxShadow: "none", border: "none", backdropFilter: big.backdropFilter })
if (k === "appbar") {
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...bar(p.surfaceContainer), flexDirection: "column", justifyContent: "flex-start", color: p.onSurface, borderBottom: skinBorder(skin, p) === "none" ? "1px solid " + p.outlineVariant : skinBorder(skin, p) }}>
<div style={{ height: 24, width: "100%", display: "flex", alignItems: "center", justifyContent: "flex-end", padding: "0 16px", fontSize: 11, gap: 4 }}><span>{t("demo.statusTime")}</span><Ic n="signal_wifi_4_bar" s={14} /><Ic n="battery_full" s={14} /></div>
<div style={{ height: 48, width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "0 6px 0 8px" }}><Ic n="menu" s={24} /><span style={{ flex: 1, fontSize: 19, fontWeight: bw(400, 200) }}>{c.text}</span><Ic n={c.icon || "more_vert"} s={22} /></div>
</div>
}
if (k === "navbar") {
const tabs = (c.text || t("demo.navItems")).split(" ")
const navBtn = (x: string, i: number) => (
<div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
<div style={{ width: 52, height: 30, borderRadius: pill !== null ? pill + "px" : R(16), background: i === 0 ? fill(p.secondaryContainer) : "transparent", border: i === 0 ? skinBorder(skin, p) : "none", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic n={c.icon || "home"} s={21} c={i === 0 ? p.onSecondaryContainer : p.onSurfaceVariant} /></div>
<span style={{ fontSize: 10, color: i === 0 ? p.onSurface : p.onSurfaceVariant, fontWeight: i === 0 ? bw(700, 0) : bw(400, 0) }}>{x}</span>
</div>
)
if (c.w <= 120 && c.h > 200) {
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...bar(p.surfaceContainer), flexDirection: "column", justifyContent: "flex-start", color: p.onSurfaceVariant, paddingTop: 40, gap: 14 }}>
{tabs.slice(0, 5).map(navBtn)}
</div>
}
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...bar(p.surfaceContainer), flexDirection: "column", justifyContent: "flex-start", color: p.onSurfaceVariant }}>
<div style={{ flex: 1, width: "100%", display: "flex", alignItems: "center", justifyContent: "space-around" }}>
{tabs.slice(0, 5).map(navBtn)}
</div>
<div style={{ height: 24, width: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 110, height: 4, borderRadius: rad(2), background: p.onSurfaceVariant, opacity: 0.6 }} /></div>
</div>
}
if (k === "navrail") {
const tabs = (c.text || t("demo.navItems")).split(" ")
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...bar(p.surfaceContainer), flexDirection: "column", justifyContent: "flex-start", color: p.onSurfaceVariant, borderRight: skinBorder(skin, p) === "none" ? "1px solid " + p.outlineVariant : skinBorder(skin, p), paddingTop: 16, gap: 6 }}>
<div style={{ width: 48, height: 48, borderRadius: (pill !== null ? pill : rad(24)) + "px", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic n="menu" s={24} /></div>
{tabs.slice(0, 6).map((x, i) => (
<div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
<div style={{ width: 56, height: 32, borderRadius: pill !== null ? pill + "px" : R(16), background: i === 0 ? fill(p.secondaryContainer) : "transparent", border: i === 0 ? skinBorder(skin, p) : "none", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic n={c.icon || "home"} s={21} c={i === 0 ? p.onSecondaryContainer : p.onSurfaceVariant} /></div>
<span style={{ fontSize: 10, color: i === 0 ? p.onSurface : p.onSurfaceVariant, fontWeight: i === 0 ? bw(700, 0) : bw(400, 0) }}>{x}</span>
</div>
))}
</div>
}
if (k === "tabs") {
const tabs = (c.text || t("demo.navItems")).split(" ")
/* 选中指示物按皮肤换形态：狂野粗蓝撞色、新拟态药丸底、玻璃/M3 下划线 */
const tabUnder = isWild ? "5px solid #0B57D0" : "3px solid " + p.primary
const tabPill = tk.key === "clay"
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...bar(p.surface), gap: 18, borderBottom: skinBorder(skin, p) === "none" ? "1px solid " + p.outlineVariant : skinBorder(skin, p) }}>
{tabs.slice(0, 6).map((x, i) => (
<span key={i} style={{ fontSize: 13, fontWeight: i === 0 ? bw(700, 0) : bw(400, 0), color: i === 0 ? p.primary : p.onSurfaceVariant, ...(tabPill ? { background: i === 0 ? fill(p.secondaryContainer) : "transparent", border: skinBorder(skin, p), borderRadius: "999px", padding: "5px 14px" } : { borderBottom: i === 0 ? tabUnder : "3px solid transparent", paddingBottom: 6 }) }}>{x}</span>
))}
</div>
}
if (k === "ftoolbar") {
const icons = ["undo", "redo", "share", "delete"]
return <div className={"etd-node anim-" + c.anim} style={{ ...base, borderRadius: pill !== null ? pill + "px" : R(32), background: fill(p.primaryContainer), color: p.onPrimaryContainer, gap: 4, padding: "0 10px", boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}>
{icons.map((n, i) => (
<div key={i} style={{ width: 46, height: 46, borderRadius: pill !== null ? pill + "px" : R(24), display: "flex", alignItems: "center", justifyContent: "center" }}><Ic n={n} s={22} /></div>
))}
</div>
}
if (k === "search" || k === "input") {
const on = !!live?.live
const fieldR = pill !== null ? pill + "px" : R(28)
return <div className={"etd-node anim-" + c.anim} style={{ ...base, borderRadius: fieldR, background: fill(k === "search" ? p.surfaceContainerHigh : p.surfaceContainerHighest), color: p.onSurfaceVariant, justifyContent: "flex-start", padding: "0 16px", gap: 10, fontSize: 14, boxShadow: small.boxShadow, backdropFilter: small.backdropFilter, border: skinBorder(skin, p) }}>
<Ic n={k === "search" ? "search" : "edit"} s={20} />
{on ? (
<input
className="etd-node-input"
value={c.text}
aria-label={c.text}
onPointerDown={(e) => e.stopPropagation()}
onDoubleClick={(e) => e.stopPropagation()}
onChange={(e) => live?.onText?.(c.id, e.target.value)}
/>
) : (
<span>{c.text}</span>
)}
</div>
}
if (k === "switch") {
const on = c.on !== false
const clickable = !!live?.live && !!live?.onToggle
/* 轨道与滑块形状按皮肤变：狂野方角、新拟态更圆、其余按 M3 胶囊 */
const trackR = isWild ? rad(6) : tk.key === "clay" ? rad(26) : rad(16)
const thumbR = isWild ? rad(4) : rad(12)
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...RAW, gap: 12 }}>
<button
type="button"
role="switch"
aria-checked={on}
aria-label={c.text || "switch"}
disabled={!clickable}
onPointerDown={(e) => { if (clickable) e.stopPropagation() }}
onClick={() => live?.onToggle?.(c.id, !on)}
style={{ width: 52, height: 32, borderRadius: trackR, background: on ? p.primary : fill(p.surfaceContainerHighest), border: on ? skinBorder(skin, p) : "2px solid " + p.outline, position: "relative", cursor: clickable ? "pointer" : "default", padding: 0, boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}
><span style={{ position: "absolute", right: on ? 4 : undefined, left: on ? undefined : 4, top: on ? 4 : 2, width: on ? 24 : 16, height: on ? 24 : 16, borderRadius: isWild ? rad(4) : thumbR, background: on ? p.onPrimary : p.outline, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: on ? small.boxShadow : "none" }}>{on ? <Ic n="check" s={15} c={p.onPrimaryContainer} /> : null}</span></button>
</div>
}
if (k === "check" || k === "radio") {
const round = k === "radio"
const on = c.on !== false
const clickable = !!live?.live && !!live?.onToggle
/* 狂野一律变方（勾选框与单选框都方），新拟态保留圆并加双向阴影 */
const boxR = isWild ? rad(3) : round ? 999 : tk.key === "clay" ? rad(6) : rad(3)
const dotR = isWild ? rad(2) : 999
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...RAW, justifyContent: "flex-start", gap: 8, padding: "0 8px", fontSize: 14, color: p.onSurface }}>
<button
type="button"
role={round ? "radio" : "checkbox"}
aria-checked={on}
aria-label={c.text || k}
disabled={!clickable}
onPointerDown={(e) => { if (clickable) e.stopPropagation() }}
onClick={() => live?.onToggle?.(c.id, !on)}
style={{ width: round ? 20 : 18, height: round ? 20 : 18, borderRadius: boxR, border: "2px solid " + (on ? p.primary : p.onSurfaceVariant), background: on ? p.primary : "transparent", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, cursor: clickable ? "pointer" : "default", boxShadow: on ? small.boxShadow : "none" }}
>{round ? (on ? <div style={{ width: 9, height: 9, borderRadius: dotR, background: p.onPrimary }} /> : null) : (on ? <Ic n="check" s={14} c={p.onPrimary} /> : null)}</button>
<span style={{ fontWeight: bw(400, 0) }}>{c.text}</span>
</div>
}
if (k === "slider") {
/* 手柄形状按皮肤变：狂野方杆硬边、玻璃/新拟态圆头 */
const handleW = isWild ? 8 : 4
const handleR = isWild ? rad(2) : rad(12)
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...RAW }}>
<div style={{ width: "78%", height: 16, borderRadius: isWild ? rad(2) : R(8), background: fill(p.secondaryContainer), position: "relative", border: skinBorder(skin, p) }}>
<div style={{ position: "absolute", left: 0, top: 0, width: "40%", height: 16, borderRadius: isWild ? rad(2) : R(8), background: p.primary }} />
<div style={{ position: "absolute", left: "40%", top: -14, width: handleW, height: 44, borderRadius: handleR, background: p.primary, boxShadow: small.boxShadow }} />
</div>
</div>
}
if (k === "card") {
const ov = ovColor(c)
return <div className={"etd-node anim-" + c.anim} style={{ ...base, flexDirection: "column", alignItems: "flex-start", justifyContent: "flex-start", background: ov || fill(p.surfaceContainerHighest), color: p.onSurface, borderRadius: pill !== null ? pill + "px" : R(20), border: skinBorder(skin, p), boxShadow: big.boxShadow, backdropFilter: big.backdropFilter, padding: 16, gap: 6 }}>
<div style={{ width: "100%", height: "46%", borderRadius: pill !== null ? pill + "px" : R(14), background: fill(p.primaryContainer), overflow: "hidden" }}>{c.src ? <img src={c.src} alt="card" /> : null}</div>
<div style={{ fontSize: 16, fontWeight: bw(600, 100) }}>{c.text}</div>
<div style={{ fontSize: 12, color: p.onSurfaceVariant }}>{t("demo.cardDesc")}</div>
</div>
}
if (k === "list") {
return <div className={"etd-node anim-" + c.anim} style={{ ...base, background: fill(p.surfaceContainerLow), color: p.onSurface, justifyContent: "flex-start", padding: "0 16px", gap: 14, border: skinBorder(skin, p), boxShadow: big.boxShadow, backdropFilter: big.backdropFilter }}>
<div style={{ width: 40, height: 40, borderRadius: pill !== null ? pill + "px" : 999, background: fill(p.primaryContainer), display: "flex", alignItems: "center", justifyContent: "center", border: skinBorder(skin, p) }}><Ic n={c.icon || "person"} s={22} c={p.onPrimaryContainer} /></div>
<div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: bw(500, 0) }}>{c.text}</div><div style={{ fontSize: 12, color: p.onSurfaceVariant }}>{t("demo.listSub")}</div></div>
<Ic n="chevron_right" s={20} c={p.onSurfaceVariant} />
</div>
}
if (k === "dialog") {
return <div className={"etd-node anim-" + c.anim} style={{ ...base, flexDirection: "column", background: fill(p.surfaceContainerHigh), color: p.onSurface, borderRadius: pill !== null ? pill + "px" : R(28), border: skinBorder(skin, p), boxShadow: big.boxShadow, backdropFilter: big.backdropFilter, padding: 22, gap: 10 }}>
<Ic n={c.icon || "info"} s={26} c={p.primary} />
<div style={{ fontSize: 20, fontWeight: bw(500, 0) }}>{c.text}</div>
<div style={{ fontSize: 13, color: p.onSurfaceVariant }}>{t("demo.dialogDesc")}</div>
<div style={{ display: "flex", gap: 16, alignSelf: "flex-end" }}><span style={{ color: p.primary, fontSize: 14, fontWeight: bw(700, 0) }}>{t("demo.cancel")}</span><span style={{ color: p.primary, fontSize: 14, fontWeight: bw(700, 0) }}>{t("demo.confirm")}</span></div>
</div>
}
if (k === "snack") {
return <div className={"etd-node anim-" + c.anim} style={{ ...base, background: p.inverseSurface, color: p.inverseOnSurface, borderRadius: pill !== null ? pill + "px" : R(8), border: skinBorder(skin, p), boxShadow: big.boxShadow, justifyContent: "flex-start", padding: "0 8px 0 16px", gap: 8, fontSize: 13 }}>
<span style={{ flex: 1 }}>{c.text}</span><span style={{ color: p.inverseOnSurface, fontWeight: bw(700, 0) }}>{t("demo.action")}</span>
</div>
}
if (k === "badge") {
return <div className={"etd-node anim-" + c.anim} style={{ ...base, background: p.error, color: p.onError, borderRadius: pill !== null ? pill + "px" : rad(8), border: skinBorder(skin, p), boxShadow: small.boxShadow, fontSize: 11, fontWeight: bw(700, 0), minWidth: 20 }}><span>{c.text}</span></div>
}
if (k === "divider") {
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...RAW }}><div style={{ width: "100%", height: isWild ? 3 : 1, background: p.outlineVariant }} /></div>
}
if (k === "box") {
const ov = ovColor(c)
return <div className={"etd-node anim-" + c.anim} style={{ ...base, background: ov || fill(p.surfaceContainerHigh), border: vs.border === "none" ? skinBorder(skin, p) : vs.border, boxShadow: big.boxShadow, backdropFilter: big.backdropFilter }}>{c.text ? <span style={{ fontSize: 13, color: p.onSurfaceVariant, fontWeight: bw(400, 0) }}>{c.text}</span> : null}</div>
}
if (k === "text") {
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...RAW, color: p.onSurface, fontSize: 14, justifyContent: "flex-start" }}><span style={{ fontWeight: bw(400, 0) }}>{c.text}</span></div>
}
if (k === "title") {
return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...RAW, color: p.onSurface, fontSize: 25, fontWeight: bw(700, 100), justifyContent: "flex-start", letterSpacing: -0.25 }}><span>{c.text}</span></div>
}
if (k === "avatar") return <div className={"etd-node anim-" + c.anim} style={{ ...base, ...RAW }}><img src={c.src || AVATAR_PH} alt="avatar" style={{ borderRadius: 999 }} /></div>
if (k === "cover") return <div className={"etd-node anim-" + c.anim} style={{ ...base, background: fill(p.primaryContainer), border: "none", boxShadow: "none", borderRadius: pill !== null ? pill + "px" : R(20) }}><img src={c.src || COVER_PH} alt="cover" style={{ borderRadius: "inherit" }} /></div>
if (k === "bg") {
const ov = ovColor(c)
// 有 style 时这是一块**纯色**：不铺占位图，否则 img 会把底色整块盖住，
// 模板作者要的「纯黑 hero」就白写了。用户自己传了 src 才仍然渲染图片。
// 外部贴入内容：底色取调色板表面色，不叠任何皮肤材质。
return <div className={"etd-node anim-" + c.anim} style={{ ...rawBase(), background: ov || p.surface }}>{ov && !c.src ? null : <img src={c.src || BG_PH} alt="bg" style={{ borderRadius: "inherit" }} />}</div>
}
/* ------------------------------------------------------------------ *
 * 新增 12 个 kind 的画布渲染。
 *
 * 三条共同铁律（每一条都对应一个真实回归）：
 *  1. **绝不产出 transform / rotate / skew**。头像叠压用负 `marginLeft`、
 *     地图定位针用负 margin 偏移、loader 的旋转交给 `anim-*` 关键帧、
 *     skeleton 的微光交给 `.fxshift` 关键帧（动 background-position），
 *     circularbar 用 SVG `stroke-dasharray`。**没有一条走 transform**：
 *     画布坐标是 4dp 网格，组件自带倾斜会让 `snapBox()` 的落点与预览对不上。
 *  2. 圆角一律 `R()` / `rad()`（**999 胶囊原样保留**），字重一律 `bw()`，
 *     材质一律 `fill()` / `small` / `big` / `bd()` —— 渲染层只读 `skins.ts` 这一份令牌。
 *  3. 数值（进度、圆环几何、骨架行、叠压量）一律走 `lib/parts.ts` 的纯函数：
 *     同一输入永远同一输出，导出器才能与画布逐字节对齐。
 * ------------------------------------------------------------------ */
/** 下拉菜单：收起态是带箭头的输入框；**运行态（live.live）展开真实浮层**，收起态不可交互 */
if (k === "dropdown") {
/* 选项来自 `c.text` 空格分隔；只给了一个词（spec 默认 "请选择"）时回落 demo 词表，
   否则运行态会展开一个只有一项的空菜单 */
const words = splitWords(c.text, "", 6).filter(Boolean)
const demo = splitWords("", t("demo.navItems"), 6)
const opts = words.length > 1 ? words : demo
const label = words[0] || demo[0]
const open = !!live?.live
const fieldR = pill !== null ? pill + "px" : R(24)
const menuR = pill !== null ? pill + "px" : R(16)
const optR = pill !== null ? pill + "px" : rad(10)
return <div className={"etd-node etd-dropdown anim-" + c.anim} style={{ ...base, ...RAW, position: "relative", overflow: open ? "visible" : "hidden", borderRadius: fieldR, background: fill(p.surfaceContainerHigh), color: p.onSurface, justifyContent: "flex-start", gap: 10, padding: "0 14px", fontSize: 14, boxShadow: small.boxShadow, backdropFilter: small.backdropFilter, border: bd() }}>
{c.icon ? <Ic n={c.icon} s={18} c={p.onSurfaceVariant} /> : null}
<span style={{ flex: 1, overflow: "hidden", whiteSpace: "nowrap" }}>{label}</span>
<Ic n="arrow_drop_down" s={20} c={p.onSurfaceVariant} />
{open ? <div className="etd-dropdown-menu" role="listbox" aria-label={label} style={{ position: "absolute", top: "100%", left: 0, width: "100%", marginTop: 6, zIndex: 4, display: "flex", flexDirection: "column", gap: 2, padding: 6, borderRadius: menuR, background: fill(p.surfaceContainerHigh), border: bd(), boxShadow: big.boxShadow, backdropFilter: big.backdropFilter }}>
{opts.map((x, i) => <div key={i} role="option" aria-selected={i === 0} className={"etd-dropdown-opt" + (i === 0 ? " is-active" : "")} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", borderRadius: optR, fontSize: 13, fontWeight: bw(i === 0 ? 700 : 400, 0), color: i === 0 ? p.primary : p.onSurfaceVariant, background: i === 0 ? fill(p.secondaryContainer) : "transparent" }}>{i === 0 ? <Ic n="check" s={14} c={p.primary} /> : <span style={{ width: 14 }} />}<span>{x}</span></div>)}
</div> : null}
</div>
}
/** 图片：缩略图容器（c.src 或占位图）+ 皮肤表面材质 */
if (k === "image") {
const r = pill !== null ? pill + "px" : R(16)
return <div className={"etd-node etd-image anim-" + c.anim} style={{ ...base, ...RAW, position: "relative", padding: 0, borderRadius: r, background: fill(p.surfaceContainerHigh), border: bd(), boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}><img src={c.src || COVER_PH} alt={c.text || "image"} style={{ borderRadius: "inherit" }} /></div>
}
/** 相机：与 image 同底图，但叠**取景框语义** —— 四角括号 + 九宫格线 + 相机角标 */
if (k === "camera") {
const r = pill !== null ? pill + "px" : R(16)
const armR = pill !== null ? pill + "px" : rad(6)
const arm = (isWild ? 3 : 2) + "px"
const ink = p.onSurface
const bracket = (pos: CSSProperties, edges: CSSProperties, cls: string) => <div key={cls} className={cls} style={{ position: "absolute", width: 18, height: 18, color: ink, ...pos, ...edges }} />
return <div className={"etd-node etd-camera anim-" + c.anim} style={{ ...base, ...RAW, position: "relative", padding: 0, borderRadius: r, background: fill(p.surfaceContainerHigh), border: bd(), boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}>
<img src={c.src || COVER_PH} alt={c.text || "camera"} style={{ borderRadius: "inherit" }} />
<div className="etd-camera-grid" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, color: ink, opacity: 0.3, backgroundImage: "linear-gradient(90deg,transparent 0 33.2%,currentColor 33.2% 33.6%,transparent 33.6% 66.4%,currentColor 66.4% 66.8%,transparent 66.8%),linear-gradient(0deg,transparent 0 33.2%,currentColor 33.2% 33.6%,transparent 33.6% 66.4%,currentColor 66.4% 66.8%,transparent 66.8%)" }} />
{bracket({ left: 8, top: 8 }, { borderTop: arm + " solid currentColor", borderLeft: arm + " solid currentColor", borderTopLeftRadius: armR }, "etd-camera-corner tl")}
{bracket({ right: 8, top: 8 }, { borderTop: arm + " solid currentColor", borderRight: arm + " solid currentColor", borderTopRightRadius: armR }, "etd-camera-corner tr")}
{bracket({ left: 8, bottom: 8 }, { borderBottom: arm + " solid currentColor", borderLeft: arm + " solid currentColor", borderBottomLeftRadius: armR }, "etd-camera-corner bl")}
{bracket({ right: 8, bottom: 8 }, { borderBottom: arm + " solid currentColor", borderRight: arm + " solid currentColor", borderBottomRightRadius: armR }, "etd-camera-corner br")}
<div className="etd-camera-badge" style={{ position: "absolute", left: 10, bottom: 10, width: 28, height: 28, borderRadius: pill !== null ? pill + "px" : rad(14), display: "flex", alignItems: "center", justifyContent: "center", background: fill(p.inverseSurface), color: p.inverseOnSurface, border: bd(p.surface), boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}><Ic n={c.icon || "camera"} s={17} /></div>
</div>
}
/** 地图：**只用 CSS**（网格 + 路带 + 定位针），不引任何地图库 */
if (k === "map") {
const r = pill !== null ? pill + "px" : R(16)
const step = mapGridStep(c.h)
const pin = 18
const zoomR = pill !== null ? pill + "px" : rad(8)
const zoomBtn = (label: string, bottom: number) => <div key={label} className="etd-map-zoom" style={{ position: "absolute", right: 8, bottom, width: 24, height: 24, borderRadius: zoomR, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, lineHeight: 1, fontWeight: bw(700, 0), background: fill(p.surfaceContainerHigh), color: p.onSurfaceVariant, border: bd(), boxShadow: small.boxShadow }}>{label}</div>
return <div className={"etd-node etd-map anim-" + c.anim} style={{ ...base, ...RAW, position: "relative", padding: 0, borderRadius: r, background: fill(p.surfaceContainerLow), border: bd(), boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}>
<div className="etd-map-grid" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, opacity: 0.55, backgroundImage: "repeating-linear-gradient(0deg," + p.outlineVariant + " 0 1px,transparent 1px " + step + "px),repeating-linear-gradient(90deg," + p.outlineVariant + " 0 1px,transparent 1px " + step + "px)" }} />
<div className="etd-map-road" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, opacity: 0.7, backgroundImage: "linear-gradient(115deg,transparent 45%," + p.surface + " 45% 55%,transparent 55%),linear-gradient(18deg,transparent 63%," + p.surface + " 63% 67%,transparent 67%)" }} />
<div className="etd-map-pin" style={{ position: "absolute", left: "50%", top: "44%", marginLeft: -pin / 2, marginTop: -pin / 2, width: pin, height: pin, borderRadius: rad(999), display: "flex", alignItems: "center", justifyContent: "center", background: p.primary, border: bd(p.surface), boxShadow: small.boxShadow }}><span style={{ width: 6, height: 6, borderRadius: rad(999), background: p.onPrimary }} /></div>
{zoomBtn("+", 36)}{zoomBtn("-", 8)}
</div>
}
/** 线性进度条：底槽 + 已完成填充；比例由 `parseProgress` 从 c.text 解析（带不带 % 同解） */
if (k === "linearbar") {
const pct = parseProgress(c.text)
const trackR = pill !== null ? pill + "px" : R(8)
const trackH = isWild ? 14 : 10
return <div className={"etd-node etd-linearbar anim-" + c.anim} style={{ ...base, ...RAW, justifyContent: "flex-start", gap: 12, padding: "0 4px" }}>
<div className="etd-linearbar-track" style={{ flex: 1, height: trackH, display: "flex", overflow: "hidden", borderRadius: trackR, background: fill(p.surfaceContainerHighest), border: bd() }}>
<div className="etd-linearbar-fill" style={{ width: pct + "%", height: "100%", borderRadius: trackR, background: p.primary, boxShadow: tk.key === "glass" ? "inset 0 1px 0 rgba(255,255,255,.5)" : undefined }} />
</div>
<span className="etd-linearbar-label" style={{ minWidth: 34, textAlign: "right", fontSize: 12, fontWeight: bw(700, 0), color: p.primary, whiteSpace: "nowrap" }}>{progressText(c.text, pct)}</span>
</div>
}
/** 圆形进度条：SVG 圆环 + `stroke-dasharray`。**禁止用 transform 旋转做进度** */
if (k === "circularbar") {
const pct = parseProgress(c.text)
const stroke = isWild ? 9 : 6
const g = ringGeometry(Math.max(32, Math.min(c.w, c.h) - (isWild ? 10 : 4)), stroke, pct)
return <div className={"etd-node etd-circularbar anim-" + c.anim} style={{ ...base, ...RAW, position: "relative" }}>
<svg className="etd-circularbar-svg" width={g.size} height={g.size} viewBox={"0 0 " + g.size + " " + g.size} role="progressbar" aria-valuenow={Math.round(pct)} style={{ display: "block" }}>
<circle className="etd-circularbar-track" cx={g.cx} cy={g.cy} r={g.r} fill="none" strokeWidth={g.stroke} stroke={fill(p.surfaceContainerHighest)} />
<circle className="etd-circularbar-arc" cx={g.cx} cy={g.cy} r={g.r} fill="none" strokeWidth={g.stroke} stroke={p.primary} strokeLinecap={isWild ? "butt" : "round"} strokeDasharray={g.dash} strokeDashoffset="0" />
</svg>
<span className="etd-circularbar-label" style={{ position: "absolute", fontSize: 13, fontWeight: bw(700, 0), color: p.onSurface }}>{progressText(c.text, pct)}</span>
</div>
}
/** 加载指示器：旋转交给 `anim-*` 关键帧（**不写内联 transform**），c.anim/duration/loop/delay 真生效 */
if (k === "loader") {
const s = Math.max(24, Math.min(c.w, c.h))
const th = isWild ? 7 : 5
/* 作者选了动画就用作者的，没选（none）才用默认 spin —— className 决定 animation-name，
   时长 / 延迟 / 次数由 base 里的 inline animation* 提供，所以四项设置全部生效 */
const spin = c.anim && c.anim !== "none" ? c.anim : "spin"
const ringR = isWild ? rad(4) : pill !== null ? pill : rad(Math.round((s - th) / 2))
return <div className={"etd-node etd-loader anim-" + spin} style={{ ...base, ...RAW, position: "relative" }}>
<div className="etd-loader-ring" style={{ width: s, height: s, borderRadius: ringR + "px", border: th + "px solid " + p.outlineVariant, borderTopColor: p.primary, borderRightColor: isWild ? WILD_BLUE : p.primary, background: "transparent", boxShadow: tk.key === "clay" ? small.boxShadow : "none" }} />
</div>
}
/** 标签栏：3–4 个 tab（图标 + 文字），激活态有底色 + 加粗 + 指示物 */
if (k === "tabbar") {
const tabs = splitWords(c.text, t("demo.navItems"), 4)
const icons = ["home", "search", "person", "star"]
const barR = pill !== null ? pill + "px" : R(20)
const itemR = pill !== null ? pill + "px" : rad(12)
return <div className={"etd-node etd-tabbar anim-" + c.anim} style={{ ...base, ...RAW, gap: 6, padding: "0 8px", borderRadius: barR, background: fill(p.surfaceContainer), color: p.onSurfaceVariant, border: bd(), boxShadow: "none" }}>
{tabs.map((x, i) => <div key={i} className={"etd-tabbar-item" + (i === 0 ? " is-active" : "")} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, padding: "5px 0", borderRadius: itemR, background: i === 0 ? fill(p.secondaryContainer) : "transparent", border: i === 0 ? bd() : "none", boxShadow: i === 0 ? small.boxShadow : "none" }}>
<Ic n={icons[i % icons.length]} s={18} c={i === 0 ? p.onSecondaryContainer : p.onSurfaceVariant} />
<span style={{ fontSize: 10, fontWeight: bw(i === 0 ? 700 : 400, 0), color: i === 0 ? p.onSurface : p.onSurfaceVariant }}>{x}</span>
{i === 0 ? <span className="etd-tabbar-ind" style={{ width: isWild ? 18 : 14, height: isWild ? 4 : 3, borderRadius: rad(2), background: isWild ? WILD_BLUE : p.primary }} /> : null}
</div>)}
</div>
}
/** 头像组：3–4 个圆形头像**负 margin 叠压**（不是 transform），末位折进 +N */
if (k === "avatargroup") {
const stack = avatarStack(parseProgress(c.text, 6))
const s = Math.max(24, Math.min(c.h - 6, 44))
const over = -Math.round(s * 0.3)
const ring = bd(p.surface)
const face = (i: number) => <div key={i} className="etd-avatargroup-item" style={{ width: s, height: s, marginLeft: i === 0 ? 0 : over, borderRadius: rad(999), display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", background: fill(i % 2 ? p.secondaryContainer : p.primaryContainer), border: ring, boxShadow: i === 0 ? small.boxShadow : "none" }}>{c.src ? <img src={c.src} alt="avatar" /> : <Ic n={i % 2 ? "person" : "star"} s={Math.round(s * 0.5)} c={p.onPrimaryContainer} />}</div>
return <div className={"etd-node etd-avatargroup anim-" + c.anim} style={{ ...base, ...RAW, justifyContent: "flex-start", gap: 0 }}>
{Array.from({ length: stack.shown }, (_, i) => face(i))}
{stack.more > 0 ? <div className="etd-avatargroup-more" style={{ width: s, height: s, marginLeft: over, borderRadius: rad(999), display: "flex", alignItems: "center", justifyContent: "center", fontSize: Math.round(s * 0.36), fontWeight: bw(700, 0), background: fill(p.surfaceContainerHighest), color: p.onSurfaceVariant, border: ring }}>{"+" + stack.more}</div> : null}
</div>
}
/** 文字分隔：居中文字 + 左右横线（狂野的线加粗撞蓝） */
if (k === "dividertext") {
const line: CSSProperties = { flex: 1, height: isWild ? 3 : 1, background: isWild ? WILD_BLUE : p.outlineVariant }
return <div className={"etd-node etd-dividertext anim-" + c.anim} style={{ ...base, ...RAW, gap: 12, padding: "0 6px", color: p.onSurfaceVariant }}>
<span className="etd-dividertext-line" style={line} />
<span className="etd-dividertext-label" style={{ fontSize: 13, fontWeight: bw(500, 0), whiteSpace: "nowrap" }}>{c.text || t("demo.listSub")}</span>
<span className="etd-dividertext-line" style={line} />
</div>
}
/** 骨架屏：2–3 行不同宽度的灰占位块 + **CSS 关键帧**微光扫过（`.fxshift` 动 background-position） */
if (k === "skeleton") {
const r = pill !== null ? pill + "px" : R(16)
const rows = skeletonRows(c.w - 24, c.h - 24, 3)
const barR = pill !== null ? pill + "px" : rad(6)
return <div className={"etd-node etd-skeleton anim-" + c.anim} style={{ ...base, ...RAW, position: "relative", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: 12, padding: 12, borderRadius: r, background: fill(p.surfaceContainerLow), border: bd(), boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}>
{rows.map((row, i) => <div key={i} className="etd-skeleton-bar" style={{ width: row.width + "px", height: row.height + "px", borderRadius: barR, background: fill(p.surfaceContainerHighest), border: bd(p.outline), opacity: 1 - i * 0.12 }} />)}
<div className="etd-skeleton-sheen fxshift" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: "inherit", pointerEvents: "none", backgroundImage: "linear-gradient(100deg,rgba(255,255,255,0) 38%,rgba(255,255,255,.55) 50%,rgba(255,255,255,0) 62%)", backgroundSize: "220% 100%", backgroundRepeat: "no-repeat", animationDuration: c.duration + "ms", animationDelay: c.delay + "ms", animationIterationCount: "infinite" }} />
</div>
}
/** 标签组：2–4 个可筛选小标签，**首个为激活态**（贴合 M3 filter chip） */
if (k === "chipgroup") {
const chips = splitWords(c.text, t("demo.navItems"), 4)
const barR = pill !== null ? pill + "px" : R(24)
const chipR = pill !== null ? pill + "px" : R(14)
return <div className={"etd-node etd-chipgroup anim-" + c.anim} style={{ ...base, ...RAW, justifyContent: "flex-start", gap: 8, padding: "0 10px", borderRadius: barR, background: fill(p.surfaceContainerLow), border: bd(), boxShadow: small.boxShadow, backdropFilter: small.backdropFilter }}>
{chips.map((x, i) => {
const on = i === 0
return <span key={i} className={"etd-chipgroup-item" + (on ? " is-active" : "")} style={{ padding: "4px 12px", borderRadius: chipR, fontSize: 12, fontWeight: bw(on ? 700 : 500, 0), color: on ? (isWild ? p.onPrimary : p.onSecondaryContainer) : p.onSurfaceVariant, background: on ? (isWild ? WILD_BLUE : fill(p.secondaryContainer)) : "transparent", border: bd(on ? undefined : p.outline), boxShadow: on ? small.boxShadow : "none" }}>{x}</span>
})}
</div>
}
return <div className={"etd-node anim-" + c.anim} style={{ ...base, fontWeight: bw(400, 0) }}><span>{c.text || k}</span></div>
}