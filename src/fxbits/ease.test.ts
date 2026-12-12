/**
 * `cubicBezier` 求值器的守卫。
 *
 * 为什么它需要测试：ClickSpark 在 canvas 里逐帧算缓动，而**曲线本身不在代码里**
 * —— 它是 `styles.css` 的 `--ease-out`。求值器写错（系数展开错一个符号、
 * 二分收敛方向搞反）的症状是「动画看起来有点怪」，肉眼几乎抓不住，
 * 而它在 jsdom 里也完全跑不到（canvas 的 `getContext` 被 setup 打桩成 null）。
 * 这是唯一能自动抓住它的位置。
 */

import { describe, expect, it } from "vitest"
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"
import { cubicBezier, EASE_OUT } from "./ease"

declare const process: { cwd: () => string }

describe("cubicBezier", () => {
  it("端点精确落在 0 与 1", () => {
    expect(EASE_OUT(0)).toBe(0)
    expect(EASE_OUT(1)).toBe(1)
  })

  it("两端之外被夹住（不做外推）", () => {
    expect(EASE_OUT(-5)).toBe(0)
    expect(EASE_OUT(9)).toBe(1)
  })

  it("NaN 归 0，不把 NaN 传播进 canvas", () => {
    expect(EASE_OUT(Number.NaN)).toBe(0)
  })

  it("单调不减：火花只会往外飞，不会先冲过头再倒回来", () => {
    let prev = -1
    for (let i = 0; i <= 100; i++) {
      const v = EASE_OUT(i / 100)
      expect(v).toBeGreaterThanOrEqual(prev)
      prev = v
    }
  })

  it("全程落在 [0,1]（R5.1：--ease-out 不过冲，所以画布上的火花不会飞出边界）", () => {
    for (let i = 0; i <= 100; i++) {
      const v = EASE_OUT(i / 100)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
    }
  })

  it("恒等映射（x1===y1 && x2===y2）就是 linear", () => {
    const lin = cubicBezier(0.5, 0.5, 0.5, 0.5)
    for (const t of [0, 0.13, 0.5, 0.77, 1]) expect(lin(t)).toBeCloseTo(t, 10)
  })

  it("重心在前半程（ease-out 的定义：起步猛、收尾缓）", () => {
    // cubic-bezier(.32,.72,0,1) 是**极陡**的 ease-out：走完 1/4 时间就已经完成
    // 约 78% 的路程。所以判据不能写成「t=0.75 时应该不到 0.75」—— 那条对这条
    // 曲线是错的（实测 0.9923），会训练人忽略这条断言。
    // 真正的分水岭是：同样的时间预算下，ease-out 必须远快于线性。
    expect(EASE_OUT(0.25)).toBeGreaterThan(0.5)
    expect(EASE_OUT(0.1)).toBeGreaterThan(0.1)
    // 收尾必须真的慢下来：最后 10% 的时间只推进约 1%。
    expect(EASE_OUT(1) - EASE_OUT(0.9)).toBeLessThan(0.02)
  })

  it("与 styles.css 的 --ease-out 是同一条曲线（防止有人改了 CSS 忘了改这里，反之亦然）", () => {
    const css = readFileSync(resolve(process.cwd(), "src", "styles.css"), "utf8")
    const m = /--ease-out\s*:\s*cubic-bezier\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/.exec(css)
    expect(m, "styles.css 里必须声明 --ease-out").not.toBeNull()
    const [, x1, y1, x2, y2] = m as unknown as string[]
    const fromCss = cubicBezier(+x1, +y1, +x2, +y2)
    for (const t of [0.05, 0.3, 0.5, 0.8, 0.97]) {
      expect(fromCss(t)).toBeCloseTo(EASE_OUT(t), 6)
    }
  })
})
