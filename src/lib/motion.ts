/**
 * 动效原语：缓动 / 时长 / 倾角映射 / stagger 封顶。纯 TS，不 import React，可直接单测。
 *
 * 基线对齐 Material Design 3 的动效曲线：cubic-bezier(0.2,0,0,1)、120–200ms、按下 scale(0.96)。
 * 只动 transform / opacity / box-shadow —— 动 width/height 就是布局抖动。
 *
 * 使用边界：
 * - 大卡片用 `TiltCard`（JS 写 --tilt-x/--tilt-y，CSS 负责 perspective/transition）。
 * - 3,802 条动效网格里的条目**只用纯 CSS hover**，不要接指针跟随。
 * - 入场 stagger 只给首屏少量卡片（staggerDelay 有 cap），不给虚拟滚动列表。
 */

/** 通用：绝大多数位移/透明度过渡 */
export const EASE_STANDARD = "cubic-bezier(0.2,0,0,1)"
/** 收尾：入场、展开这类「从外向内落定」的动效 */
export const EASE_OUT = "cubic-bezier(0.32,0.72,0,1)"
/** 回弹：按压与发光环，超调一点再回来 */
export const EASE_SPRING = "cubic-bezier(0.34,1.56,0.64,1)"

/** 时长阶梯（ms）。tilt 与 CSS 里 .etd-tilt 的 transition 时长对齐。 */
export const DURATION = { fast: 120, base: 180, slow: 260, tilt: 220 } as const

/** 指针落在中心时的倾角为 0；输入先夹到 [-1,1] 再乘 max，所以永不超 max。 */
export interface Tilt {
  /** → CSS `rotateY(var(--tilt-x))`，deg */
  x: number
  /** → CSS `rotateX(var(--tilt-y))`，deg */
  y: number
}

/** 归一化夹取：±Infinity 夹到端点，NaN 当 0 */
const clampNorm = (v: number): number => {
  if (Number.isNaN(v)) return 0
  return v > 1 ? 1 : v < -1 ? -1 : v
}

/** 抹掉 -0：`-0deg` 是脏 CSS 值 */
const nz = (v: number): number => (v === 0 ? 0 : v)

/**
 * 指针相对卡片中心的**归一化**偏移（-1 = 顶/左边缘，+1 = 底/右边缘）→ 倾角（deg）。
 *
 * 符号约定（对着 CSS 的 `rotateX(--tilt-y) rotateY(--tilt-x)` 校过）：
 * - x 取反：指针在右（dx>0）时右缘迎向观者，需要负的 rotateY。
 * - y 不取反：指针在上（dy<0）时上缘迎向观者，对应负的 rotateX。
 *
 * dx/dy 为 NaN 时按 0 处理（±Infinity 会正常夹到端点）；
 * max 非法（非有限或 ≤0）时输出恒 0。输出恒无 -0，不产生脏 CSS 值。
 */
export function tiltFromPoint(dx: number, dy: number, max = 6): Tilt {
  const m = Number.isFinite(max) && max > 0 ? max : 0
  if (m === 0) return { x: 0, y: 0 }
  return { x: nz(-clampNorm(dx) * m), y: nz(clampNorm(dy) * m) }
}

/**
 * 入场 stagger 延迟（ms）：`min(index, cap) * step`。
 * cap 是为了「首屏后第 9 个卡片和第 30 个卡片不再继续等」——不给虚拟滚动列表用。
 * 负数 / 非有限 index 视为 0。
 */
export function staggerDelay(index: number, step = 28, cap = 8): number {
  if (!Number.isFinite(index) || index <= 0) return 0
  const s = Number.isFinite(step) && step > 0 ? step : 0
  const c = Number.isFinite(cap) && cap >= 0 ? cap : 0
  return Math.min(Math.floor(index), c) * s
}

/** 按压缩放：按下返回 base，松开回到 1。base 非法时回落 0.96。 */
export function pressScale(active: boolean, base = 0.96): number {
  if (!active) return 1
  const b = Number.isFinite(base) && base > 0 ? Math.min(1, base) : 0.96
  return b
}

/**
 * 是否命中系统的「减弱动态效果」偏好。
 * 无 window / 无 matchMedia / matchMedia 抛错，一律返回 false（宁可动也不要崩）。
 */
export function prefersReducedMotion(): boolean {
  try {
    if (typeof window === "undefined") return false
    const mm = window.matchMedia
    if (typeof mm !== "function") return false
    return mm.call(window, "(prefers-reduced-motion: reduce)").matches === true
  } catch {
    return false
  }
}