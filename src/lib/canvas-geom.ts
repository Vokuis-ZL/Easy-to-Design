import { BEZEL, EXPANDED_W } from "../material"

/** 画布拖拽的「点击 / 拖拽」分界：位移小于它一律当单击。
 *  灵感库的「单击 = 加入画布」与「拖拽 = 落到任意位置」靠这条共存。 */
export const DRAG_SLOP = 6

/** 位移是否越过拖拽阈值（纯计算，便于覆盖测试） */
export function beyondSlop(dx: number, dy: number, slop: number = DRAG_SLOP): boolean {
  return Math.hypot(dx, dy) >= slop
}

/** 屏幕内容圆角：宽屏（展开态）用小圆角，手机用大圆角 */
export function screenRadius(pageW: number): number {
  return pageW >= EXPANDED_W ? 28 : 40
}

/** 画框几何：边框环（frame-outer）与屏幕（screen）同心同曲率。
 *  边框环比屏幕每边大 BEZEL，所以外框圆角必须正好是 R + BEZEL ——
 *  两者圆心才会落在同一点，边框环每一条边的可见宽度才处处相等（不会出现四角露白或环被切角）。 */
export function frameRadii(pageW: number): { screen: number; outer: number; bezel: number } {
  const screen = screenRadius(pageW)
  return { screen, outer: screen + BEZEL, bezel: BEZEL }
}

/** 落点是否在某个屏幕内部（决定这次按下是拖组件还是拖画布）。
 *  命中判定必须由发起这次 pointerdown 的元素自己做，不要塞进全局 pointermove。 */
export function insideScreen(el: Element | null): boolean {
  return !!el?.closest(".etd-screen")
}
