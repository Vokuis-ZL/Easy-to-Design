/**
 * 运行态的缩放与「要不要滚动」—— **纯计算**。
 *
 * 为什么要独立成文件：这段规则踩过一次很典型的坑，两种直觉都站得住，
 * 各写一遍必然漂移。抽出来单独测，比埋在 `Canvas.tsx` 的 effect 里靠
 * 「开界面肉眼看」可靠得多。
 *
 * ## 规则
 *
 * 缩放 `sc = clamp(min(1, fitW, fitH), MIN, +∞)`。
 *
 * 光看公式会以为它就是「整页塞进一屏」，但真正的取舍是：
 *
 * - **`fitH` 会随页高线性变小。** 页高拉到 1530（编辑器里现在能拉了）时
 *   `fitH` 掉到 0.3 上下，整页缩到**看不清**。而用户拉高页的意图
 *   恰恰是「运行时有内容要向下滚」—— 缩到看不见等于没做这件事。
 * - **但也不能改成「只按宽度 fit、其余一律滚动」。** 那会让**普通手机页**
 *   （892）也冒出滚动条：一屏明明放得下，却给用户一根永远在的条，观感是退步。
 *
 * 所以取中间：**照旧整体适配，但不许缩到看不清**（`RUN_MIN_SC`），
 * **缩到下限仍放不下就滚动**。短页行为与改动前完全一致，只有真长页才开始滚。
 *
 * 纯逻辑（无 React、无 DOM），所以能在 jsdom 里直接覆盖。
 */

/**
 * 可读性缩放下限。0.5 = 半尺寸，正文（14px 字）仍有 7px。
 * 低于它就允许出现滚动条 —— 宁可滚，不要看不清。
 */
export const RUN_MIN_SC = 0.5

/** 缩放夹取的上限：运行态从不放大到超过 1:1（放大只会糊）。 */
const RUN_MAX_SC = 1

export interface RunSlot {
  /** slot 的可视宽（px） */
  w: number
  /** slot 的可视高（px） */
  h: number
}

export interface RunScale {
  /** 缩放系数，恒在 [RUN_MIN_SC, RUN_MAX_SC] */
  sc: number
  /** slot 的实际可用高（已扣掉 padding），运行时用来算 maxHeight */
  slotH: number
  /** 内容是否高过一屏 —— true 就该加 overflow-y:auto */
  scrolls: boolean
}

/** slot 四周的呼吸，与 `Canvas.tsx` 里原来硬写的 24 保持同一个值 */
const SLOT_PAD = 24

/**
 * 算出运行态的缩放与是否需要滚动。
 *
 * 尺寸非法（jsdom 量不到、slot 折叠）时返回 `sc: 1, scrolls: false`：
 * 宁可临时按 1:1 渲染，也不要缩成 0（那会整页消失）。
 */
export function runScale(pageW: number, pageH: number, slot: RunSlot): RunScale {
  const w = slot.w - SLOT_PAD
  const h = slot.h - SLOT_PAD
  if (!(w > 0) || !(h > 0) || !(pageW > 0) || !(pageH > 0)) {
    return { sc: 1, slotH: 0, scrolls: false }
  }
  const fit = Math.min(RUN_MAX_SC, w / pageW, h / pageH)
  const sc = Math.max(RUN_MIN_SC, fit)
  return { sc, slotH: h, scrolls: pageH * sc > h + 1 }
}

/**
 * 纵向手势此刻该不该算成「翻页」。
 *
 * 长页可滚动之后，上下拖有了两个竞争含义：滚内容 / 切屏。
 * 真机上的标准解法是**边界决胜**：内容还能往那个方向滚就先滚内容，
 * 滚到头了才把这次拖判成翻页手势。
 *
 * 不做的话，长页里往回上滑永远切不了屏 —— 内容吃掉了手势，
 * 用户以为「滑动切屏坏了」。
 *
 * `scrollTop` / `clientHeight` / `scrollHeight` 都是**内容盒**上的值；
 * 一像素容差是因为子像素布局下「滚到底」常差 0.5px，
 * 不给容差会让到边界时的手势被吞掉（表现为「滑到顶就卡住，切不了屏」）。
 */
export function swipeAllowed(
  dir: "up" | "down",
  scrolls: boolean,
  box: { scrollTop: number; clientHeight: number; scrollHeight: number } | null,
): boolean {
  if (!scrolls || !box) return true
  if (dir === "up") return box.scrollTop <= 1
  return box.scrollTop + box.clientHeight >= box.scrollHeight - 1
}