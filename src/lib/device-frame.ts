/**
 * 预览里的**设备外框** —— 纯几何，给 `App.tsx` 的 `Preview` 用。
 *
 * ## 为什么分两种形态而不是统一画黑框
 *
 * 手机和平板有**机身**：屏幕四周是塑料/玻璃，用户看预览时靠这圈黑边确认
 * 「这是 390 宽的 iPhone，不是一张被缩放的网页」。而笔记本/桌面/大屏/超宽
 * 是**显示器**：屏幕就是整块面板，没有可画的机身；给 2560 宽的预览套一圈
 * 12px 黑边，只会让人以为「页面两边有黑条」。
 *
 * 所以：手机/平板 = 实体 bezel；其余 = 1px 发丝描边 + 外阴影。
 *
 * ## 圆角
 *
 * 外沿圆角 = 屏幕圆角 + bezel，两者同心（和画布 `.etd-frame` 的边框环同一套算法，
 * 见 `Canvas.tsx` 的 `rad`）。屏幕圆角按设备给：手机 28、平板 22、
 * 显示器 10（显示器的角本来就不是圆的，10 只是不让它看起来像被裁过）。
 *
 * 纯函数：`Preview` 每帧都会重算，无状态无 IO；未知 id 一律按「只描边」处理，
 * 因为旧文档里的 `device` 可能是任意字符串，退回描边不会画出一个错的机身。
 */

export interface DeviceFrame {
  /** 机身厚度（px）。0 = 只描边。 */
  bezel: number
  /** 屏幕圆角 */
  screen: number
  /** 外沿圆角（= screen + bezel，同心） */
  outer: number
  /** 是否有实体机身（true = 深色 bezel + 机身色底，false = 发丝描边） */
  solid: boolean
}

const PHONE = { bezel: 12, screen: 28 }
const TABLET = { bezel: 16, screen: 22 }
const MONITOR = { bezel: 0, screen: 10 }

export function deviceFrame(device: string): DeviceFrame {
  const base =
    device === "p360" || device === "p390" || device === "p412"
      ? PHONE
      : device === "pad"
        ? TABLET
        : MONITOR
  return { ...base, outer: base.screen + base.bezel, solid: base.bezel > 0 }
}
