import { describe, expect, it } from "vitest"
import { RUN_MIN_SC, runScale, swipeAllowed } from "./run-scale"

/**
 * 这组用例守的是一个**取舍**，不是一条公式。
 *
 * 两种直觉都站得住，各写一遍必然漂移：
 * - 「整页塞进一屏」→ 长页缩到 0.3，看不清，而用户的意图正是要滚
 * - 「1:1 + 一律滚动」→ 普通手机页也冒出滚动条，一屏放得下却给一根永远在的条
 *
 * 所以守的是**两者之间那条线**：短页不许滚，长页不许缩到看不清。
 */
const SLOT = { w: 508, h: 512 } // 常见视口下的 slot（含呼吸）

describe("运行态缩放：短页不许滚，长页不许缩到看不清", () => {
  it("短页（手机 412×892）整体适配，不滚动 —— 行为与改动前一致", () => {
    const r = runScale(412, 892, SLOT)
    // fit = min(1, (508-24)/412, (512-24)/892) = min(1, 1.17, 0.547) = 0.547
    expect(r.sc).toBeCloseTo(0.547, 2)
    expect(r.sc).toBeGreaterThan(RUN_MIN_SC) // 在可读地板之上 → 照旧整体缩小
    expect(r.scrolls, "短页出现了滚动条 = 观感退步").toBe(false)
  })

  it("★ 长页不再被硬缩：缩到可读地板并滚动，而不是缩成看不清", () => {
    const r = runScale(412, 1530, SLOT)
    expect(r.sc, "长页被缩到看不清").toBe(RUN_MIN_SC)
    expect(r.scrolls, "长页竟然没进入滚动").toBe(true)
    // 缩放后的内容仍然高过一屏 → 这才叫「可滚动」
    expect(1530 * r.sc).toBeGreaterThan(r.slotH)
  })

  it("极长页（4096）也是同一个地板，不出现更小的缩放", () => {
    const a = runScale(412, 1530, SLOT)
    const b = runScale(412, 4096, SLOT)
    expect(b.sc).toBe(a.sc)
    expect(b.scrolls).toBe(true)
  })

  it("缩放恒在 [地板, 1]，永不放大到超过 1:1", () => {
    for (const [pw, ph] of [
      [412, 892],
      [412, 1530],
      [412, 4096],
      [1280, 800],
      [320, 480],
    ] as const) {
      for (const slot of [
        { w: 508, h: 512 },
        { w: 1920, h: 1080 },
        { w: 360, h: 640 },
      ]) {
        const { sc } = runScale(pw, ph, slot)
        expect(sc, `${pw}x${ph} @ ${slot.w}x${slot.h}`).toBeGreaterThanOrEqual(RUN_MIN_SC)
        expect(sc, `${pw}x${ph} @ ${slot.w}x${slot.h} 被放大了`).toBeLessThanOrEqual(1)
      }
    }
  })

  it("桌面页（1280×800）在宽 slot 上 1:1 且不滚", () => {
    const r = runScale(1280, 800, { w: 1920, h: 1080 })
    expect(r.sc).toBe(1)
    expect(r.scrolls).toBe(false)
  })

  it("量不到尺寸时退回 1:1，绝不缩成 0（否则整页消失）", () => {
    for (const bad of [
      { w: 0, h: 0 },
      { w: 24, h: 24 }, // 恰好被 padding 吃光
      { w: NaN, h: 512 },
    ]) {
      const r = runScale(412, 892, bad)
      expect(r.sc, `slot=${JSON.stringify(bad)}`).toBe(1)
      expect(r.scrolls).toBe(false)
    }
    // 页尺寸非法同理
    expect(runScale(0, 892, SLOT).sc).toBe(1)
    expect(runScale(412, 0, SLOT).sc).toBe(1)
  })

  it("slotH 如实报出扣掉 padding 的可用高（maxHeight 要用它）", () => {
    expect(runScale(412, 892, SLOT).slotH).toBe(SLOT.h - 24)
    expect(runScale(412, 892, { w: 400, h: 900 }).slotH).toBe(876)
  })
})

describe("纵向手势与滚动：边界决胜", () => {
  const box = (scrollTop: number, clientHeight = 100, scrollHeight = 400) => ({
    scrollTop,
    clientHeight,
    scrollHeight,
  })

  it("不可滚时纵向手势永远算翻页（短页行为不变）", () => {
    for (const st of [0, 50, 100]) {
      expect(swipeAllowed("up", false, box(st))).toBe(true)
      expect(swipeAllowed("down", false, box(st))).toBe(true)
    }
  })

  it("没有滚动容器时也算翻页（防御：ref 可能还没挂上）", () => {
    expect(swipeAllowed("up", true, null)).toBe(true)
    expect(swipeAllowed("down", true, null)).toBe(true)
  })

  it("长页里内容还能滚 → 归滚动，不切屏", () => {
    // 中间位置：上下都还有空间
    expect(swipeAllowed("up", true, box(150))).toBe(false)
    expect(swipeAllowed("down", true, box(150))).toBe(false)
  })

  it("滚到顶 → 上滑才切屏；滚到底 → 下滑才切屏", () => {
    expect(swipeAllowed("up", true, box(0)), "到顶后上滑仍被判成滚动 → 永远切不回上一屏").toBe(true)
    expect(swipeAllowed("down", true, box(0)), "在顶部下滑应能切下一屏").toBe(false)
    expect(swipeAllowed("down", true, box(300)), "到底后下滑仍被判成滚动").toBe(true)
    expect(swipeAllowed("up", true, box(300)), "到底时上滑应能回上一屏").toBe(false)
  })

  it("★ 子像素容差：差 0.5px 也算到边界（否则滑到顶会卡住）", () => {
    expect(swipeAllowed("up", true, box(0.5))).toBe(true)
    expect(swipeAllowed("down", true, box(299.5))).toBe(true)
    // 真的还差一截时不给容差
    expect(swipeAllowed("up", true, box(2))).toBe(false)
  })
})