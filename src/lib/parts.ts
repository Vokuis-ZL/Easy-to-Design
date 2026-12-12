/**
 * 新增 12 个 kind 的**纯计算**：进度解析、圆环几何、骨架行尺寸、头像叠压、词表切分、地图格距。
 *
 * 为什么要独立文件（AGENTS「纯逻辑不进组件文件」）：
 * 1. 这几处全是**同一输入必须同一输出**的数值计算 —— 导出器（compose / swiftui / html / …）
 *    拿 `Doc` 重算一遍，画布与导出必须逐字节对得上，所以不能躲在 JSX 里"顺手算一下"。
 * 2. 放在 `src/lib/**` 才能被覆盖率门禁统计到；挂在组件里的算术是测不到的。
 *
 * 铁律：
 * - **零依赖**：不 import React / palette / skins（避免成环，也保证纯函数可单测）。
 * - **绝不产出 transform / rotate / skew**：这里只出数字与 CSS 片段，
 *   定位与叠压一律交给 margin（画布是 4dp 网格，倾斜会让 `snapBox()` 落点与预览对不上）。
 * - **解析一律不抛错**：老存档 / 分享链接 / LLM 生成都可能给出空串、乱码、`NaN`，
 *   全部回落到确定性默认值。
 */

/** 进度解析不到数字时的回落值（画布与导出共用同一个默认） */
export const PROGRESS_FALLBACK = 64
export const PROGRESS_MIN = 0
export const PROGRESS_MAX = 100

/** 骨架屏各行的宽度占比（递减）；最多 3 行 */
const SKELETON_SHARE = [1, 0.68, 0.42]

/** 夹到 0–100 并保留 2 位小数（非有限值回落 fallback）—— 两位小数是导出确定性的下限 */
export function clampPercent(n: number, fallback: number = PROGRESS_FALLBACK): number {
  if (!Number.isFinite(n)) return fallback
  return Math.min(PROGRESS_MAX, Math.max(PROGRESS_MIN, Math.round(n * 100) / 100))
}

/**
 * 从 `c.text` 解析百分比：
 * `"60"` / `"60%"` / `" 60 %"` / `"60% 已完成"` 全部得到 `60`（**带不带百分号结果一致**）。
 * 解析不到数字（空串、纯文字、非字符串）回落到 `fallback`，**绝不抛错**。
 */
export function parseProgress(text: string | undefined | null, fallback: number = PROGRESS_FALLBACK): number {
  const m = /-?\d+(?:\.\d+)?/.exec(typeof text === "string" ? text : "")
  if (!m) return clampPercent(fallback)
  const n = Number(m[0])
  return clampPercent(n, fallback)
}

export interface RingGeometry {
  /** 方形边长（已取整） */
  size: number
  /** 环宽 */
  stroke: number
  cx: number
  cy: number
  /** 半径：正好内切，环不越出 `size` */
  r: number
  /** 周长（2 位小数） */
  circumference: number
  /** `stroke-dasharray`：已完成弧长 + 剩余空档（2 位小数） */
  dash: string
}

/**
 * 圆环进度几何。
 *
 * **用 `stroke-dasharray` 而不是 `transform: rotate()`** —— 后者在画布上会破坏 4dp 落点
 * （AGENTS 铁律：画布坐标是网格，绝不产出 transform）。
 */
export function ringGeometry(size: number, stroke: number, percent: number): RingGeometry {
  const s = Number.isFinite(size) && size > 0 ? Math.round(size) : 72
  const w = Number.isFinite(stroke) && stroke > 0 ? Math.round(stroke) : 6
  const r = Math.max(1, Math.round(((s - w) / 2) * 100) / 100)
  const circumference = Math.round(2 * Math.PI * r * 100) / 100
  const filled = Math.round((clampPercent(percent) / 100) * circumference * 100) / 100
  const half = Math.round((s / 2) * 100) / 100
  return { size: s, stroke: w, cx: half, cy: half, r, circumference, dash: filled + " " + circumference }
}

export interface SkeletonRow {
  /** 行宽（px，容器宽度按占比递减） */
  width: number
  /** 行高（px） */
  height: number
}

/** 骨架屏 2–3 行占位条：宽度按 `SKELETON_SHARE` 递减，行高随容器高度缩放并夹在 8–20px */
export function skeletonRows(w: number, h: number, count: number = 3): SkeletonRow[] {
  const width = Number.isFinite(w) ? Math.max(40, Math.round(w)) : 160
  const height = Number.isFinite(h) ? Math.max(40, Math.round(h)) : 96
  const bar = Math.max(8, Math.min(20, Math.round(height / 7)))
  const n = Math.max(1, Math.min(Math.round(count) || 1, SKELETON_SHARE.length))
  return SKELETON_SHARE.slice(0, n).map((s) => ({ width: Math.round(width * s), height: bar }))
}

/**
 * 进度组件的读数文案。
 *
 * `c.text` 在 `spec.ts` 里声明为 `text: "label"`（默认 "上传中"），但作者也可能直接填 "80"。
 * 所以：**有数字 → 显示百分比，没有数字 → 原样显示标签**（空标签才回落到百分比）。
 */
export function progressText(text: string | undefined | null, pct: number): string {
  const src = typeof text === "string" ? text.trim() : ""
  if (/\d/.test(src)) return Math.round(clampPercent(pct)) + "%"
  return src || Math.round(clampPercent(pct)) + "%"
}

/** 头像组：最多显示 `maxShown` 个真人头像，其余折进末位 `+N` */
export function avatarStack(total: number, maxShown: number = 4): { shown: number; more: number } {
  const n = Number.isFinite(total) ? Math.max(1, Math.min(24, Math.round(total))) : 6
  const cap = Math.max(1, Math.round(maxShown) || 1)
  const shown = Math.min(cap, n)
  return { shown, more: n - shown }
}

/**
 * 词表切分（tabbar / chipgroup / dropdown 共用）：空格分隔，最多 `max` 个，**永不为空**。
 * `c.text` 为空或全是空白时用 `fallback`，fallback 自己为空时至少留一个空串占位。
 */
export function splitWords(text: string | undefined | null, fallback: string, max: number): string[] {
  const src = typeof text === "string" && text.trim() ? text : fallback
  const words = String(src).split(/\s+/).filter(Boolean)
  const list = words.length ? words : [String(src)]
  return list.slice(0, Math.max(1, Math.round(max) || 1))
}

/** 地图网格格距：随高度缩放并夹在 12–32px，且对齐 4px（网格感 + 导出确定性） */
export function mapGridStep(h: number): number {
  const height = Number.isFinite(h) ? Math.round(h) : 160
  return Math.max(12, Math.min(32, Math.round(height / 24) * 4))
}
