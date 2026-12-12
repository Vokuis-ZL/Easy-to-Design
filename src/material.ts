export const H = 56
export const GAP = 3
export const R_FULL = 28
export const R_INNER = 8
export const SNAP_MAIN = 44
export const SNAP_CROSS = 24
export const PULL_EXP = 2.2
export const SETTLE_MS = 340
export const GRID = 4
export const GUIDE_PX = 7
export const PHONE_W = 412
export const PHONE_H = 892
export const PHONE_R = 40
export const DESKTOP_W = 1280
export const DESKTOP_H = 800
export const DESKTOP_R = 28
export const EXPANDED_W = 840
export const BEZEL = 10
export const FRAME_LABEL_H = 44
export const FRAME_GAP = 120
export const PHONE_MARGIN = 16
export const CONTENT_W = 380
export const STATUS_BAR_H = 24
export const NAV_BAR_H = 24
export const JOIN_GAP_X = 24
export const JOIN_GAP_Y = 48
export const ROW_GAP = 16
export const TIGHT_GAP = 8
export const HISTORY_MAX = 100
export const MIN_Z = 0.25
export const MAX_Z = 3
export interface Palette { primary: string; onPrimary: string; primaryContainer: string; onPrimaryContainer: string; secondaryContainer: string; onSecondaryContainer: string; tertiaryContainer: string; onTertiaryContainer: string; surface: string; surfaceContainerLow: string; surfaceContainer: string; surfaceContainerHigh: string; surfaceContainerHighest: string; onSurface: string; onSurfaceVariant: string; outline: string; outlineVariant: string; inverseSurface: string; inverseOnSurface: string; error: string; onError: string }
/**
 * UI 预设色板。**每个预设的所有字段都必须填满** —— 下游 `paletteFor()` /
 * 导出器 / DTCG 令牌导出都是按 `Palette` 的完整字段集读的，缺一个就会出 undefined。
 *
 * 历史教训（这 6 个值里 ink / graphite 是黑白派用户唯一的入口，删不得）：
 * 旧版本 4 个预设的 `primary` 全是灰阶（#1A1A1A / #3A3A3A / #5F5F5F / #000000），
 * 点哪个看起来都差不多，于是「切换预设不管用」。`m3.test.ts` 有一条守卫测试
 * 断言「不能全都退回灰阶」，就是防这个。
 */
export const PRESETS: { key: string; label: string; p: Palette }[] = [
{ key: "signal", label: "信号蓝", p: { primary: "#0B57D0", onPrimary: "#FFFFFF", primaryContainer: "#D2E3FC", onPrimaryContainer: "#041E49", secondaryContainer: "#E8F0FE", onSecondaryContainer: "#0A1F44", tertiaryContainer: "#C7DDFB", onTertiaryContainer: "#041E49", surface: "#FFFFFF", surfaceContainerLow: "#F7F9FC", surfaceContainer: "#F1F4F9", surfaceContainerHigh: "#E9EEF6", surfaceContainerHighest: "#E2E8F2", onSurface: "#101828", onSurfaceVariant: "#475467", outline: "#667085", outlineVariant: "#D0D5DD", inverseSurface: "#101828", inverseOnSurface: "#F7F9FC", error: "#B42318", onError: "#FFFFFF" } },
{ key: "ink", label: "墨黑", p: { primary: "#1A1A1A", onPrimary: "#FFFFFF", primaryContainer: "#E4E4E4", onPrimaryContainer: "#111111", secondaryContainer: "#EDEDED", onSecondaryContainer: "#1A1A1A", tertiaryContainer: "#D9D9D9", onTertiaryContainer: "#111111", surface: "#FFFFFF", surfaceContainerLow: "#F5F5F5", surfaceContainer: "#EFEFEF", surfaceContainerHigh: "#E7E7E7", surfaceContainerHighest: "#DFDFDF", onSurface: "#111111", onSurfaceVariant: "#565656", outline: "#737373", outlineVariant: "#CFCFCF", inverseSurface: "#1A1A1A", inverseOnSurface: "#F5F5F5", error: "#111111", onError: "#FFFFFF" } },
{ key: "graphite", label: "石墨", p: { primary: "#3A3A3A", onPrimary: "#FFFFFF", primaryContainer: "#D5D5D5", onPrimaryContainer: "#111111", secondaryContainer: "#E4E4E4", onSecondaryContainer: "#222222", tertiaryContainer: "#C9C9C9", onTertiaryContainer: "#1A1A1A", surface: "#FAFAFA", surfaceContainerLow: "#F0F0F0", surfaceContainer: "#E9E9E9", surfaceContainerHigh: "#E1E1E1", surfaceContainerHighest: "#D8D8D8", onSurface: "#161616", onSurfaceVariant: "#5A5A5A", outline: "#767676", outlineVariant: "#C8C8C8", inverseSurface: "#222222", inverseOnSurface: "#F0F0F0", error: "#1A1A1A", onError: "#FFFFFF" } },
{ key: "forest", label: "森林绿", p: { primary: "#1F6B3B", onPrimary: "#FFFFFF", primaryContainer: "#C7E9D3", onPrimaryContainer: "#052E16", secondaryContainer: "#DCF0E3", onSecondaryContainer: "#06281A", tertiaryContainer: "#BFE3CD", onTertiaryContainer: "#06281A", surface: "#FFFFFF", surfaceContainerLow: "#F6FAF7", surfaceContainer: "#EFF6F1", surfaceContainerHigh: "#E7F0EA", surfaceContainerHighest: "#DFEBE3", onSurface: "#0F1B14", onSurfaceVariant: "#3F5748", outline: "#4B7A5E", outlineVariant: "#C2D9CB", inverseSurface: "#0F1B14", inverseOnSurface: "#F6FAF7", error: "#B42318", onError: "#FFFFFF" } },
{ key: "brick", label: "砖红", p: { primary: "#B3261E", onPrimary: "#FFFFFF", primaryContainer: "#F9DEDC", onPrimaryContainer: "#410E0B", secondaryContainer: "#FCE8E6", onSecondaryContainer: "#410E0B", tertiaryContainer: "#F5C6C2", onTertiaryContainer: "#410E0B", surface: "#FFFFFF", surfaceContainerLow: "#FDF7F6", surfaceContainer: "#FBEFED", surfaceContainerHigh: "#F9E7E4", surfaceContainerHighest: "#F6DFDB", onSurface: "#1C1110", onSurfaceVariant: "#6B4340", outline: "#8C4A44", outlineVariant: "#EBC4C0", inverseSurface: "#1C1110", inverseOnSurface: "#FDF7F6", error: "#B3261E", onError: "#FFFFFF" } },
{ key: "violet", label: "紫", p: { primary: "#6750A4", onPrimary: "#FFFFFF", primaryContainer: "#E8DEF8", onPrimaryContainer: "#21005D", secondaryContainer: "#E8DEF8", onSecondaryContainer: "#1D192B", tertiaryContainer: "#EADDFF", onTertiaryContainer: "#21005D", surface: "#FFFBFE", surfaceContainerLow: "#F7F2FA", surfaceContainer: "#F3EDF7", surfaceContainerHigh: "#ECE6F0", surfaceContainerHighest: "#E6E0E9", onSurface: "#1D192B", onSurfaceVariant: "#49454F", outline: "#79747E", outlineVariant: "#CAC4D0", inverseSurface: "#313033", inverseOnSurface: "#F4EFF4", error: "#B3261E", onError: "#FFFFFF" } }
]

/** 新文档的默认预设（必须是 PRESETS 的第一项，未知 key 也回落到它） */
export const DEFAULT_PRESET = "signal"

/**
 * 6 个预设的**深色版**，由 `lib/scheme.ts` 按 Material Design 3 的 dark tone 表
 * 逐角色推导而来（不是亮度反转 —— 见 scheme.ts 顶部的理由）。
 *
 * **刻意不进 `PRESETS`**：`PRESETS` 是预设选择器的数据源，深色不是「第七种风格」，
 * 而是同一风格的另一种模式（`M3Theme.dark`）。混进去会让选择器多出 6 个假选项。
 * key 用 `<浅色key>Dark` 以便日志 / 调试时一眼看出对应关系。
 */
export const DARK_PRESETS: { key: string; label: string; p: Palette }[] = PRESETS.map((pre) => ({
  key: pre.key + "Dark",
  label: pre.label + "·深",
  p: darkSchemeOf(pre.p, pre.key),
}))

/** 深色版 key → 浅色版 key（`signalDark` → `signal`；非法输入原样返回） */
export function lightKeyOfDark(key: string): string {
  return String(key ?? "").replace(/Dark$/, "")
}

/** 按浅色版 key 取深色调色板；未知 key 回落到默认预设（与 `presetOf` 同一套回落逻辑） */
export function darkPresetOf(key: string): Palette {
  const k = lightKeyOfDark(key)
  const base = PRESETS.find((x) => x.key === k) || PRESETS.find((x) => x.key === DEFAULT_PRESET) || PRESETS[0]
  return darkSchemeOf(base.p, base.key)
}
/**
 * 圆角按形状档位缩放 —— 导出名与签名**不可改**：`m3node.tsx` / `Canvas.tsx` / `App.tsx` 都在调。
 * 真正的语义在 `lib/shape.ts`（三档的单一真相 + g11n 键声明），这里只做转发。
 *
 * 与旧实现的行为差异（仅一处）：`full` 档由 `×1.6` 近似改为**直接给胶囊 999**。
 * 胶囊是唯一可预期的"全圆"——短边一半由浏览器自己夹取，多大都不溢出。
 * `square → ×0.35` 与 `rounded` 原样保持不变；0 与 999 是哨兵值，任何档位都不改写。
 */
export function scaleR(r: number, shape: string): number {
return shapeRadius(shape, r)
}
export function variantStyle(variant: string, p: Palette): { background: string; color: string; border: string } {
if (variant === "tonal") return { background: p.secondaryContainer, color: p.onSecondaryContainer, border: "none" }
if (variant === "elevated") return { background: p.surfaceContainerLow, color: p.primary, border: "none" }
if (variant === "outlined") return { background: "transparent", color: p.primary, border: "1px solid " + p.outline }
if (variant === "text") return { background: "transparent", color: p.primary, border: "none" }
return { background: p.primary, color: p.onPrimary, border: "none" }
}
import { shapeRadius } from "./lib/shape"
import { darkSchemeOf } from "./lib/scheme"
import { axisOfKind, famOfKind, type ConnectFam } from "./lib/spec"
export type { ConnectFam }
export function famOf(kind: string): { fam: ConnectFam; axis: string } {
return { fam: famOfKind(kind), axis: axisOfKind(kind) }
}
export function outerOf(kind: string, shape: string): number {
if (kind === "chip") return scaleR(16, shape)
return scaleR(R_FULL, shape)
}
export function innerOf(kind: string, shape: string): number {
if (kind === "chip") return scaleR(4, shape)
return scaleR(R_INNER, shape)
}
export interface Box { id: string; kind: string; x: number; y: number; w: number; h: number }
export function runRadii(comps: Box[], shape: string, corner?: number): Map<string, { tl: number; tr: number; bl: number; br: number }> {
const out = new Map<string, { tl: number; tr: number; bl: number; br: number }>()
const used = new Set<string>()
const order = [...comps].sort((a, b) => a.y - b.y || a.x - b.x)
for (const s of order) {
if (used.has(s.id)) continue
const f = famOf(s.kind)
if (!f.fam) continue
const run = [s]
used.add(s.id)
let grew = true
while (grew) {
grew = false
for (const q of order) {
if (used.has(q.id)) continue
const qf = famOf(q.kind)
if (qf.fam !== f.fam) continue
const last = run[run.length - 1]
if (f.axis === "x") {
const gap = q.x - (last.x + last.w)
const lined = Math.min(last.y + last.h, q.y + q.h) - Math.max(last.y, q.y)
const share = lined / Math.min(last.h, q.h)
if (gap >= -2 && gap <= JOIN_GAP_X + 4 && share >= 0.5) { run.push(q); used.add(q.id); grew = true }
} else {
const gap = q.y - (last.y + last.h)
const lined = Math.min(last.x + last.w, q.x + q.w) - Math.max(last.x, q.x)
const share = lined / Math.min(last.w, q.w)
if (gap >= -2 && gap <= JOIN_GAP_Y + 4 && share >= 0.5) { run.push(q); used.add(q.id); grew = true }
}
}
}
if (run.length < 2) continue
const o = corner !== undefined ? corner : outerOf(run[0].kind, shape)
const n = corner !== undefined ? Math.max(4, Math.round(corner * 0.3)) : innerOf(run[0].kind, shape)
run.forEach((m, i) => {
const first = i === 0
const last = i === run.length - 1
if (f.axis === "x") out.set(m.id, { tl: first ? o : n, bl: first ? o : n, tr: last ? o : n, br: last ? o : n })
else out.set(m.id, { tl: first ? o : n, tr: first ? o : n, bl: last ? o : n, br: last ? o : n })
})
}
return out
}
export function onGrid(v: number, origin: number): number {
return origin + Math.round((v - origin) / GRID) * GRID
}
/**
 * 把一个 w×h 的盒子放进 pgW×pgH 的屏幕内：4dp 吸附 → 四边磁吸 → 夹取。
 * 灵感库拖拽的幽灵预览与最终提交共用这一份数学，
 * 否则会出现「预览在这里、落下却偏了几像素」。
 */
export function snapBox(w: number, h: number, x: number, y: number, pgW: number, pgH: number): { x: number; y: number } {
let nx = onGrid(Math.max(0, x), 0)
let ny = onGrid(Math.max(0, y), 0)
for (const ex of [0, 16, pgW - w - 16, pgW - w]) {
if (ex >= -1 && Math.abs(nx - ex) <= 16) { nx = Math.max(0, ex); break }
}
for (const ey of [0, 16, pgH - h - 16, pgH - h]) {
if (ey >= -1 && Math.abs(ny - ey) <= 16) { ny = Math.max(0, ey); break }
}
return {
x: Math.max(0, Math.min(nx, Math.max(0, pgW - w))),
y: Math.max(0, Math.min(ny, Math.max(0, pgH - h))),
}
}
export function magneticPull(c: { x: number; y: number; w: number; h: number }, others: { x: number; y: number; w: number; h: number }[], fam: ConnectFam, axis: string): { x: number; y: number; pull: number } {
let best = 0
let bx = c.x
let by = c.y
if (!fam) return { x: c.x, y: c.y, pull: 0 }
for (const o of others) {
let restX = c.x
let restY = c.y
let dMain = 1e9
let dCross = 1e9
if (axis === "x") {
const right = o.x + o.w + GAP
const left = o.x - c.w - GAP
const dr = Math.abs(c.x - right)
const dl = Math.abs(c.x - left)
if (dr < dl) { restX = right; dMain = c.x - right } else { restX = left; dMain = c.x - left }
dCross = (c.y + c.h / 2) - (o.y + o.h / 2)
restY = o.y + o.h / 2 - c.h / 2
} else {
const bot = o.y + o.h + GAP
const top = o.y - c.h - GAP
const db = Math.abs(c.y - bot)
const dt = Math.abs(c.y - top)
if (db < dt) { restY = bot; dMain = c.y - bot } else { restY = top; dMain = c.y - top }
dCross = (c.x + c.w / 2) - (o.x + o.w / 2)
restX = o.x + o.w / 2 - c.w / 2
}
const nMain = dMain / SNAP_MAIN
const nCross = dCross / SNAP_CROSS
if (Math.abs(nMain) >= 1 || Math.abs(nCross) >= 1) continue
const d = Math.hypot(nMain, nCross)
if (d >= 1) continue
const pull = Math.pow(1 - d, PULL_EXP)
if (pull > best) {
best = pull
bx = c.x + (restX - c.x) * pull
by = c.y + (restY - c.y) * pull
if (pull > 0.75) { bx = restX; by = restY }
}
}
return { x: bx, y: by, pull: best }
}