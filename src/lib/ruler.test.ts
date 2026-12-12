import { describe, expect, it } from "vitest"
import { rulerMarker, rulerStep, rulerTicks, rulerWorldOf } from "./ruler"

/** 与 `ruler.ts` 的默认区间同源（那里解释了 140 = 2.5 × 56 的来历） */
const MIN_PX = 56
const MAX_PX = 140
/** MIN_Z = 0.25 / MAX_Z = 3（src/material.ts） */
const ZOOMS = [0.25, 0.3, 0.5, 0.8, 1, 1.2, 1.5, 2, 2.4, 3]

describe("ruler · rulerStep", () => {
  it("全域返回 4 的正倍数（画布是 4dp 网格，标尺与网格不一致比没有标尺更糟）", () => {
    for (let z = 0.25; z <= 3.0001; z += 0.01) {
      const s = rulerStep(z)
      expect(Number.isFinite(s)).toBe(true)
      expect(s).toBeGreaterThan(0)
      expect(s % 4).toBe(0)
    }
  })

  it("屏幕间距恒落在 [minPx, maxPx] 内", () => {
    for (const z of ZOOMS) {
      const s = rulerStep(z)
      expect(s * z).toBeGreaterThanOrEqual(MIN_PX)
      expect(s * z).toBeLessThanOrEqual(MAX_PX)
    }
  })

  it("间距落在自定义区间内（显式传参时同样守上限）", () => {
    for (const z of ZOOMS) {
      const s = rulerStep(z, 90, 200)
      expect(s * z).toBeGreaterThanOrEqual(90)
      expect(s * z).toBeLessThanOrEqual(200)
      expect(s % 4).toBe(0)
    }
  })

  it("越界输入不返回 0 / NaN / 负数", () => {
    for (const bad of [0, -1, NaN, Infinity, -Infinity]) {
      const s = rulerStep(bad)
      expect(Number.isFinite(s)).toBe(true)
      expect(s).toBeGreaterThan(0)
      expect(s % 4).toBe(0)
    }
  })

  it("缩放越大步长越小（单）", () => {
    expect(rulerStep(0.25)).toBeGreaterThan(rulerStep(1))
    expect(rulerStep(1)).toBeGreaterThan(rulerStep(3))
  })
})

describe("ruler · rulerTicks", () => {
  it("对齐到步长的整数倍，而不是从起点每 step 一个", () => {
    const step = 80
    const ticks = rulerTicks(-137, 260, 1, step)
    const majors = ticks.filter((t) => t.major)
    expect(majors.length).toBeGreaterThan(3)
    for (const t of majors) {
      //  负数的整除余数是 **-0**（JS 取被除数的符号），`-0 === 0` 才是真判据
      expect(t.world % step === 0).toBe(true)
      // 起点 -137 不是 80 的倍数，所以第一根必须**越过**它
      expect(t.world).toBeGreaterThanOrEqual(-137)
    }
    expect(majors[0].world).toBe(-80)
    expect(majors[majors.length - 1].world).toBe(240)
  })

  it("负坐标同样对齐到整数倍（Math.ceil 对负数也对）", () => {
    const step = 20
    for (const t of rulerTicks(-503, -97, 1, step).filter((x) => x.major)) {
      expect(t.world % step === 0).toBe(true)
      expect(t.world).toBeLessThanOrEqual(-97)
      expect(t.world).toBeGreaterThanOrEqual(-503)
    }
  })

  it("空区间 / 反向区间返回空数组", () => {
    expect(rulerTicks(100, 100, 1, 80)).toEqual([])
    expect(rulerTicks(200, 100, 1, 80)).toEqual([])
    expect(rulerTicks(NaN, 100, 1, 80)).toEqual([])
    expect(rulerTicks(0, Infinity, 1, 80)).toEqual([])
  })

  it("次刻度只在 step/4 拉开 ≥6px 时出现，且不与主刻度重叠", () => {
    // zoom 1：step 80 → 次刻度 20px > 6 → 有次刻度
    const fine = rulerTicks(0, 320, 1, 80)
    expect(fine.some((t) => !t.major)).toBe(true)
    for (const t of fine) expect(t.world % 20).toBe(0)
    // zoom 0.25：step 80 → 次刻度 5px < 6 → 只剩主刻度
    const coarse = rulerTicks(0, 320, 0.25, 80)
    expect(coarse.every((t) => t.major)).toBe(true)
    // 主刻度不重复出现两次
    expect(new Set(fine.map((t) => t.world)).size).toBe(fine.length)
  })

  it("刻度数量有上限（参数离谱时宁可少画也不能卡一帧）", () => {
    const many = rulerTicks(-1e7, 1e7, 0.25, rulerStep(0.25, 1, 2))
    expect(many.length).toBeLessThanOrEqual(600)
  })
})

describe("ruler · rulerMarker 与刻度偏移互为逆运算", () => {
  it("rulerMarker(tick.world, viewX, zoom) === tick.at + viewX", () => {
    for (const z of ZOOMS) {
      const viewX = -137.5
      const step = rulerStep(z)
      const ticks = rulerTicks(rulerWorldOf(0, viewX, z), rulerWorldOf(900, viewX, z), z, step)
      expect(ticks.length).toBeGreaterThan(0)
      for (const t of ticks) {
        expect(rulerMarker(t.world, viewX, z)).toBeCloseTo(t.at + viewX, 6)
      }
    }
  })

  it("rulerWorldOf 是 rulerMarker 的逆（指针标记与画布命中判定同一条代数）", () => {
    for (const z of ZOOMS) {
      for (const px of [0, 37, 512, 1600]) {
        expect(rulerMarker(rulerWorldOf(px, 60, z), 60, z)).toBeCloseTo(px, 6)
      }
    }
  })

  it("screen = world × z + view.x（.etd-world 那条变换的正向式）", () => {
    expect(rulerMarker(0, 60, 1)).toBe(60)
    expect(rulerMarker(100, 60, 2)).toBe(260)
    expect(rulerMarker(-50, 0, 0.5)).toBe(-25)
  })
})
