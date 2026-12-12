/**
 * 把 CSS 缓动曲线求值成 JS 函数。
 *
 * 为什么要它：ETD 的缓动**唯一真相**在 `styles.css` 的 `:root`（R5.1）。
 * React Bits 的 canvas 组件在上游是用 `t*(2-t)` 这种手写多项式算缓动的 ——
 * 照抄进来等于**偷偷引入了第四、第五条曲线**，而 R5.1 明令三个令牌不可互换。
 * 所以这里把 `cubic-bezier(.32,.72,0,1)` 真解出来，让 JS 画的每一帧
 * 与 CSS `transition` 用的是同一条曲线。
 *
 * 算法是标准的 Newton + 二分兜底（easings.net 那套）：先试 Newton 一步，
 * 导数太小就退回二分。端点 `x1===y1 && x2===y2`（linear）直接短路。
 *
 * 纯 TS，不 import React —— 可直接单测（`ease.test.ts`）。
 */

/** 归一化进度 → 归一化进度。输入输出都在 [0,1]。 */
export type Ease = (t: number) => number

/** 三次贝塞尔的一次项系数：A = 1 - 3a2 + 3a1 */
const coefA = (a1: number, a2: number): number => 1 - 3 * a2 + 3 * a1
/** B = 3a2 - 6a1 */
const coefB = (a1: number, a2: number): number => 3 * a2 - 6 * a1
/** C = 3a1 */
const coefC = (a1: number): number => 3 * a1

/** 三次贝塞尔在参数 t 处的值。a1/a2 是两个控制点的横（或纵）坐标。 */
const bezierAt = (t: number, a1: number, a2: number): number =>
  ((coefA(a1, a2) * t + coefB(a1, a2)) * t + coefC(a1)) * t

/** 导数，用来给 Newton 定步长。 */
const slopeAt = (t: number, a1: number, a2: number): number =>
  3 * coefA(a1, a2) * t * t + 2 * coefB(a1, a2) * t + coefC(a1)

/**
 * 求值一条 `cubic-bezier(x1,y1,x2,y2)`。
 *
 *  **x1/x2 必须落在 [0,1]** —— CSS 规范如此，y1/y2 可以出界（回弹曲线就是
 *   `y1=1.56`，会真的过冲）。传入越界的 x 会让单调假设失效，二分收敛不到 1。
 *   ETD 的三条曲线 x 都在界内，所以不需要在这里夹取；夹了反而会把写错的调用
 *   悄悄改成另一条曲线，那种 bug 更难查。
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): Ease {
  // linear：没有控制点偏移，恒等映射。
  if (x1 === y1 && x2 === y2) return (t) => t
  return (t: number): number => {
    if (!(t > 0)) return 0 // 同时吃掉 0 与 NaN
    if (t >= 1) return 1
    // 1) Newton：正常情况下 2–3 步就够。
    let u = t
    for (let i = 0; i < 8; i++) {
      const err = bezierAt(u, x1, x2) - t
      if (Math.abs(err) < 1e-7) return bezierAt(u, y1, y2)
      const d = slopeAt(u, x1, x2)
      // 导数为 0（端点附近）→ Newton 会除零，直接退出去走二分。
      if (Math.abs(d) < 1e-7) break
      u -= err / d
    }
    // 2) 二分兜底：x1/x2 在 [0,1] 时 bezierAt(u,x1,x2) 单调，必收敛。
    let lo = 0
    let hi = 1
    u = t
    for (let i = 0; i < 24; i++) {
      const x = bezierAt(u, x1, x2)
      if (Math.abs(x - t) < 1e-7) break
      if (x > t) hi = u
      else lo = u
      u = (lo + hi) / 2
    }
    return bezierAt(u, y1, y2)
  }
}

/**
 * `--ease-out`：`cubic-bezier(.32,.72,0,1)`。
 *
 * 用途分工见 R5.1：关键帧动画用它。click spark 就是一段关键帧式的爆发动画
 * （位移 + 缩放，无颜色插值），所以取这条 —— 而不是上游默认的 `t*(2-t)`。
 * 也**不是** `--ease-spring`：那条 y1=1.3 会过冲 30%，火花会先飞出画布再倒回来，
 * 读起来像「弹了一下」而不是「炸开了」。
 */
export const EASE_OUT = cubicBezier(0.32, 0.72, 0, 1)
