/**
 * 巡游的几何：说明卡放哪、聚光的洞在哪。
 *
 * 抽成纯函数而不是写在组件里，是为了能**直接测**——「放不下就翻到左边」
 * 这类规则在真实窗口里几乎测不出来（要摆一个 4000px 的视口），
 * 但它恰恰是最容易写错、错了又最难发现的一段（卡片跑到屏幕外，用户只看到半张）。
 */

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

export type Side = "right" | "left" | "top" | "bottom"

export interface Placement {
  /** 说明卡左上角（用 transform 定位，动效只碰 transform） */
  x: number
  y: number
  /** 卡片在目标的哪一侧 —— 决定小尖角贴哪条边 */
  side: Side
  /** 小尖角沿贴边方向的偏移（px），始终指向目标中心 */
  caret: number
}

/** 说明卡尺寸。`TIP_H` 是**估算**：内容两行标题 + 两行正文 + 一行按钮。 */
export const TIP_W = 320
export const TIP_H = 168

/** 视口边距 */
const M = 12
/** 卡片与目标之间留的呼吸 */
const GAP = 16
const CARET = 10

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi))

/**
 * 把说明卡放到目标旁边。
 *
 * 优先级：右侧 → 左侧 → 下方 → 上方；目标本身很宽（画布）时优先上下 ——
 * 一个占掉半屏的聚光，左右两侧根本没有 320px 的空位。
 */
export function placeTip(b: Box | null, vw: number, vh: number): Placement {
  const centerX = Math.round((vw - TIP_W) / 2)
  const centerY = Math.round((vh - TIP_H) / 2)
  if (!b) return { x: Math.max(M, centerX), y: Math.max(M, centerY), side: "bottom", caret: TIP_W / 2 }

  const roomR = vw - (b.left + b.width) - GAP - M
  const roomL = b.left - GAP - M
  const roomB = vh - (b.top + b.height) - GAP - M
  const roomT = b.top - GAP - M

  let side: Side
  if (b.width > vw * 0.46) {
    // 宽目标：只能上下。两边都被它自己占满了。
    side = roomB >= TIP_H ? "bottom" : roomT >= TIP_H ? "top" : roomR >= TIP_W ? "right" : "left"
  } else if (roomR >= TIP_W) side = "right"
  else if (roomL >= TIP_W) side = "left"
  else if (roomB >= TIP_H) side = "bottom"
  else side = "top"

  const cx = b.left + b.width / 2
  const cy = b.top + b.height / 2
  const rawXFor = (s: Side) =>
    s === "right" ? b.left + b.width + GAP : s === "left" ? b.left - GAP - TIP_W : cx - TIP_W / 2
  const rawYFor = (s: Side) =>
    s === "bottom" ? b.top + b.height + GAP : s === "top" ? b.top - GAP - TIP_H : cy - TIP_H / 2

  /**
   * 竖向被挤到边上的时候改上下。
   *
   * 贴顶的目标（左侧栏最上面那个图标、顶栏的导出）居中放右侧会算出 y ≈ 16，
   * 虽然夹回视口内了，但卡片会压在标题栏和页签上 —— 那里有正在编辑的工程名，
   * 盖住它比盖住下面被压暗的列表更糟。下面有位置就放下面。
   */
  if (side === "right" || side === "left") {
    if (rawYFor(side) < M + 24 && roomB >= TIP_H) side = "bottom"
    else if (rawYFor(side) + TIP_H > vh - M - 24 && roomT >= TIP_H) side = "top"
  }

  const rawX = rawXFor(side)
  const rawY = rawYFor(side)
  const x = clamp(rawX, M, vw - TIP_W - M)
  const y = clamp(rawY, M, vh - TIP_H - M)

  // 小尖角要指向目标中心，但**不能贴到卡片的圆角上**，所以两头各留 18/22px
  const caret =
    side === "left" || side === "right"
      ? clamp(cy - y - CARET / 2, 18, TIP_H - 18)
      : clamp(cx - x - CARET / 2, 22, TIP_W - 22)

  return { x: Math.round(x), y: Math.round(y), side, caret: Math.round(caret) }
}

/**
 * 聚光的「上一帧 → 这一帧」增量，给 FLIP 动画用。
 *
 * 为什么不是「直接过渡 left/top/width/height」：那是逐帧 layout（R5.2 明令禁止）。
 * 也不是 `clip-path` 挖洞：`inset()` 是**保留**那个矩形、丢掉其余部分 ——
 * 拿它做聚光只会把遮罩裁成一个小方块（这一版真的这么错过，实测整屏没有任何压暗）。
 *
 * 正确做法是经典 FLIP：布局直接落到新位置（只算一次），然后把
 * `translate + scale` 从「旧位置」反向补偿到「新位置」，用 transform 动画演完。
 * 全程只动 transform，静止时几何是精确的。
 *
 * `transform-origin` 必须是 `0 0`，否则缩放会绕中心，位移量对不上。
 */
export function flipOf(prev: Box, next: Box, pad: number) {
  const w = next.width + pad * 2
  const h = next.height + pad * 2
  return {
    dx: prev.left - next.left,
    dy: prev.top - next.top,
    sx: (prev.width + pad * 2) / Math.max(1, w),
    sy: (prev.height + pad * 2) / Math.max(1, h),
  }
}
