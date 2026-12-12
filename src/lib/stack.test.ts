/**
 * 排版命令的守卫。
 *
 * 这是一组**纯几何计算**，jsdom 完全能验证（不依赖 CSS），
 * 所以这里可以做真正的行为断言，而不只是结构断言。
 */
import { describe, expect, it } from "vitest"
import { stackComps, isStackable, boundsOf, evenGaps } from "./stack"
import type { CanvasComp } from "../types"

/** 造一个组件，字段按 types.ts 的 CanvasComp 补齐 */
const c = (over: Partial<CanvasComp> & { id: string }): CanvasComp =>
  ({
    kind: "card",
    x: 0,
    y: 0,
    w: 100,
    h: 50,
    text: "",
    icon: "",
    src: "",
    variant: "",
    anim: "none",
    duration: 0,
    delay: 0,
    loop: false,
    radius: 8,
    link: "",
    back: false,
    gid: "",
    locked: false,
    note: "",
    on: true,
    htmlId: "",
    htmlCode: "",
    ...over,
  }) as CanvasComp

describe("排版命令", () => {
  it("少于 2 个可排组件时返回 null（不产生空撤销记录）", () => {
    expect(stackComps([], { axis: "row", gap: "keep" })).toBeNull()
    expect(stackComps([c({ id: "a" })], { axis: "row", gap: "keep" })).toBeNull()
  })

  it("导航类与锁定组件不参与排版", () => {
    expect(isStackable(c({ id: "x", kind: "appbar" })), "appbar 应被排除").toBe(false)
    expect(isStackable(c({ id: "x", kind: "navrail" })), "navrail 应被排除").toBe(false)
    expect(isStackable(c({ id: "x", locked: true })), "锁定组件应被排除").toBe(false)
    expect(isStackable(c({ id: "x", kind: "card" }))).toBe(true)
  })

  it("竖排：y 依次递增、间距一致、x 统一", () => {
    const res = stackComps(
      [
        c({ id: "a", x: 20, y: 100, w: 200, h: 40 }),
        c({ id: "b", x: 300, y: 140, w: 200, h: 40 }),
        c({ id: "c", x: 60, y: 180, w: 200, h: 40 }),
      ],
      { axis: "col", gap: "tight", gapPx: 16 },
    )!
    // 竖排按 (x, y) 排序 —— a(x20) < c(x60) < b(x300)，顺序是 a c b。
    // 这不是 bug：作者把 b 拖到了最右边，竖排就该按视觉阅读顺序把它排最后。
    expect(res.map((r) => r.id)).toEqual(["a", "c", "b"])
    expect(new Set(res.map((r) => r.x)).size, "竖排应统一 x").toBe(1)
    // 第一项落在起点（无前置间距），此后每项 = 前项底部 + 16
    expect(res[0].y, "首项应落在组起点").toBe(100)
    expect(res[1].y - res[0].y, "相邻间距 = 组件高 + 间距").toBe(56)
    expect(res[2].y - res[1].y).toBe(56)
  })

  it("横排：x 依次递增、间距一致、y 统一", () => {
    const res = stackComps(
      [
        c({ id: "a", x: 100, y: 20, w: 80, h: 40 }),
        c({ id: "b", x: 200, y: 60, w: 80, h: 40 }),
        c({ id: "c", x: 300, y: 10, w: 80, h: 40 }),
      ],
      { axis: "row", gap: "tight", gapPx: 12 },
    )!
    // 横排按 (y, x) 排序 —— c(y10) < a(y20) < b(y60)，顺序是 c a b
    expect(res.map((r) => r.id)).toEqual(["c", "a", "b"])
    expect(new Set(res.map((r) => r.y)).size, "横排应统一 y").toBe(1)
    // 起点取**该项自身维度**的最小值：横排时 x 取 min(x)=100，纵向统��� min(y)=10。
    // 所以第一项的 x 是 100（吸附后 100），y 是 10（吸附后 12）。
    expect(res[0].x, "横排起点取 min(x)").toBe(100)
    expect(res[0].y, "横排 y 统一到 min(y)=10，吸附后 12").toBe(12)
    expect(res[1].x - res[0].x, "相邻间距 = 组件宽 + 间距 = 80 + 12").toBe(92)
    expect(res[2].x - res[1].x).toBe(92)
  })

  it("★ 全部坐标落在 4dp 网格上（画布硬性不变量）", () => {
    // 故意用奇数坐标，验证取整真的生效
    const res = stackComps(
      [
        c({ id: "a", x: 7, y: 13, w: 81, h: 41 }),
        c({ id: "b", x: 151, y: 97, w: 83, h: 43 }),
        c({ id: "c", x: 5, y: 3, w: 79, h: 37 }),
      ],
      { axis: "col", gap: "tight", gapPx: 11 },
    )!
    for (const r of res) {
      expect(r.x % 4, `x=${r.x} 不在 4dp 网格`).toBe(0)
      expect(r.y % 4, `y=${r.y} 不在 4dp 网格`).toBe(0)
    }
  })

  it("keep 模式保留原始间距", () => {
    const res = stackComps(
      [
        c({ id: "a", x: 0, y: 0, w: 100, h: 40 }),
        c({ id: "b", x: 124, y: 0, w: 100, h: 40 }), // 原始间距 24
      ],
      { axis: "row", gap: "keep", gapPx: 8 },
    )!
    expect(res[1].x - res[0].x, "keep 应保留原始间距 24（100 + 24）").toBe(124)
  })

  it("keep 模式对离谱的原始间距回落默认值", () => {
    const res = stackComps(
      [
        c({ id: "a", x: 0, y: 0, w: 100, h: 40 }),
        c({ id: "b", x: 5000, y: 0, w: 100, h: 40 }), // 间距 4900，明显是随手拖的
      ],
      { axis: "row", gap: "keep", gapPx: 8 },
    )!
    expect(res[1].x - res[0].x, "4900 的间距不合理，应回落到 gapPx").toBe(108)
  })

  it("stretchHeight 时高度统一且垂直居中", () => {
    const res = stackComps(
      [
        c({ id: "a", x: 0, y: 0, w: 100, h: 40 }),
        c({ id: "b", x: 0, y: 60, w: 100, h: 100 }),
      ],
      { axis: "row", gap: "tight", gapPx: 8, stretchHeight: true },
    )!
    expect(res[0].h, "统一高度应为最高项").toBe(100)
    expect(res[1].h).toBe(100)
    // 矮项垂直居中：(100-40)/2 = 30，g4 吸附后仍是 32（30 → 32，因为就近取偶数倍）
    expect(res[0].y, "矮项应垂直居中（吸附到 4dp 后为 32）").toBe(32)
  })

  it("排版不改动入参（纯函数）", () => {
    const input = [c({ id: "a", x: 7, y: 13 }), c({ id: "b", x: 99, y: 77 })]
    const before = JSON.stringify(input)
    stackComps(input, { axis: "col", gap: "tight", gapPx: 8 })
    expect(JSON.stringify(input), "stackComps 改了入参 —— 调用方无法正确走撤销栈").toBe(before)
  })

  it("导航类不会被排版命令移动", () => {
    const res = stackComps(
      [
        c({ id: "bar", kind: "appbar", x: 0, y: 0, w: 412, h: 56 }),
        c({ id: "a", x: 16, y: 80, w: 100, h: 40 }),
        c({ id: "b", x: 16, y: 140, w: 100, h: 40 }),
      ],
      { axis: "col", gap: "tight", gapPx: 8 },
    )!
    expect(res.map((r) => r.id), "appbar 不应出现在结果里").toEqual(["a", "b"])
  })

  it("evenGaps 均分且末项差额并入最后一格", () => {
    const g = evenGaps(0, 300, 3)
    expect(g[0], "首项前无间距").toBe(0)
    expect(g[1]).toBe(100)
    expect(g[2]).toBe(100)
    expect(g[1] + g[2], "两个间距之和应等于 跨度/项数 × 2").toBe(200)
  })

  it("boundsOf 给出整组包围盒", () => {
    const b = boundsOf([
      c({ id: "a", x: 10, y: 20, w: 100, h: 40 }),
      c({ id: "b", x: 50, y: 100, w: 200, h: 30 }),
    ])
    expect(b).toEqual({ x: 10, y: 20, w: 240, h: 110 })
  })
})