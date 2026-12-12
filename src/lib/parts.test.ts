import { describe, expect, it } from "vitest"
import {
  avatarStack,
  clampPercent,
  mapGridStep,
  PROGRESS_FALLBACK,
  parseProgress,
  progressText,
  ringGeometry,
  skeletonRows,
  splitWords,
} from "./parts"

describe("parseProgress", () => {
  it("带不带百分号结果一致", () => {
    expect(parseProgress("60")).toBe(60)
    expect(parseProgress("60%")).toBe(60)
    expect(parseProgress(" 60 % ")).toBe(60)
    expect(parseProgress("60% 已完成")).toBe(60)
    expect(parseProgress("12.5%")).toBe(12.5)
  })

  it("非法值回落到默认值且不抛错", () => {
    for (const v of ["", "   ", "abc", "-", "%%", "NaN", undefined, null, 42 as unknown as string]) {
      expect(parseProgress(v as string), String(v)).toBe(PROGRESS_FALLBACK)
    }
    expect(() => parseProgress(undefined)).not.toThrow()
    expect(parseProgress("nope", 25)).toBe(25)
  })

  it("夹到 0–100", () => {
    expect(parseProgress("-40")).toBe(0)
    expect(parseProgress("180%")).toBe(100)
    expect(parseProgress("60.005")).toBe(60.01)
  })

  it("同一输入永远同一输出（导出确定性）", () => {
    expect(parseProgress("37%")).toBe(parseProgress("37"))
    expect(parseProgress("37%")).toBe(parseProgress("37%"))
  })
})

describe("clampPercent", () => {
  it("非有限值回落 fallback", () => {
    expect(clampPercent(Number.NaN)).toBe(PROGRESS_FALLBACK)
    expect(clampPercent(Number.POSITIVE_INFINITY, 7)).toBe(7)
  })
  it("夹取 + 两位小数", () => {
    expect(clampPercent(50)).toBe(50)
    expect(clampPercent(50.005)).toBe(50.01)
    expect(clampPercent(1000, 12)).toBe(100)
    expect(clampPercent(-1000, 12)).toBe(0)
  })
})

describe("ringGeometry", () => {
  it("环内切于 size，周长与弧长成比例", () => {
    const g = ringGeometry(72, 6, 60)
    expect(g.size).toBe(72)
    expect(g.stroke).toBe(6)
    expect(g.cx).toBe(36)
    expect(g.cy).toBe(36)
    expect(g.r).toBe(33)
    expect(g.circumference).toBeCloseTo(2 * Math.PI * 33, 1)
    const [filled, gap] = g.dash.split(" ")
    expect(Number(filled)).toBeCloseTo(0.6 * g.circumference, 1)
    expect(Number(gap)).toBe(g.circumference)
  })

  it("0% 与 100% 是两端", () => {
    expect(ringGeometry(64, 8, 0).dash.split(" ")[0]).toBe("0")
    const full = ringGeometry(64, 8, 100)
    expect(Number(full.dash.split(" ")[0])).toBeCloseTo(full.circumference, 1)
  })

  it("非法尺寸回落默认值，绝不抛错", () => {
    const g = ringGeometry(Number.NaN, Number.NaN, Number.NaN)
    expect(g.size).toBe(72)
    expect(g.stroke).toBe(6)
    expect(g.r).toBeGreaterThan(0)
    expect(ringGeometry(4, 9, 50).r).toBe(1)
  })

  it("dash 是两位小数的确定性字符串", () => {
    expect(ringGeometry(72, 6, 33).dash).toBe(ringGeometry(72, 6, 33).dash)
    expect(ringGeometry(72, 6, 33).dash).not.toMatch(/\d\.\d{3}/)
  })
})

describe("skeletonRows", () => {
  it("2–3 行、宽度递减、行高夹在 8–20", () => {
    const rows = skeletonRows(176, 96)
    expect(rows).toHaveLength(3)
    expect(rows[0].width).toBe(176)
    expect(rows[0].width).toBeGreaterThan(rows[1].width)
    expect(rows[1].width).toBeGreaterThan(rows[2].width)
    for (const r of rows) expect(r.height).toBeGreaterThanOrEqual(8)
    expect(skeletonRows(176, 400)[0].height).toBeLessThanOrEqual(20)
  })

  it("count 夹在 1–3，非法值不抛错", () => {
    expect(skeletonRows(100, 100, 9)).toHaveLength(3)
    expect(skeletonRows(100, 100, 2)).toHaveLength(2)
    expect(skeletonRows(100, 100, 0)).toHaveLength(1)
    expect(skeletonRows(Number.NaN, Number.NaN)).toHaveLength(3)
    expect(skeletonRows(10, 10)[0].width).toBe(40)
  })
})

describe("progressText", () => {
  it("有数字显示百分比，无数字显示标签", () => {
    expect(progressText("80%", 80)).toBe("80%")
    expect(progressText("80", 80)).toBe("80%")
    expect(progressText("上传中", 64)).toBe("上传中")
    expect(progressText("", 64)).toBe("64%")
    expect(progressText(undefined, 64)).toBe("64%")
    expect(progressText(null, 12.6)).toBe("13%")
    expect(progressText(" 同步中 ", 64)).toBe("同步中")
  })
})

describe("avatarStack", () => {
  it("超过上限的折进 +N", () => {
    expect(avatarStack(6)).toEqual({ shown: 4, more: 2 })
    expect(avatarStack(4)).toEqual({ shown: 4, more: 0 })
    expect(avatarStack(2)).toEqual({ shown: 2, more: 0 })
    expect(avatarStack(999)).toEqual({ shown: 4, more: 20 })
    expect(avatarStack(0)).toEqual({ shown: 1, more: 0 })
    expect(avatarStack(Number.NaN)).toEqual({ shown: 4, more: 2 })
    expect(avatarStack(6, 3)).toEqual({ shown: 3, more: 3 })
    expect(avatarStack(6, 0)).toEqual({ shown: 1, more: 5 })
  })
})

describe("splitWords", () => {
  it("空格分隔 + 截断 + 永不为空", () => {
    expect(splitWords("全部 未读 重要", "首页 发现 我的", 4)).toEqual(["全部", "未读", "重要"])
    expect(splitWords("a b c d e f", "x", 3)).toEqual(["a", "b", "c"])
    expect(splitWords("", "首页 发现", 3)).toEqual(["首页", "发现"])
    expect(splitWords("   ", "首页", 3)).toEqual(["首页"])
    expect(splitWords(undefined, "", 3)).toEqual([""])
    expect(splitWords(null, "首页", 0)).toEqual(["首页"])
  })
})

describe("mapGridStep", () => {
  it("夹在 12–32 且对齐 4px", () => {
    expect(mapGridStep(160) % 4).toBe(0)
    expect(mapGridStep(160)).toBeGreaterThanOrEqual(12)
    expect(mapGridStep(160)).toBeLessThanOrEqual(32)
    expect(mapGridStep(40)).toBe(12)
    expect(mapGridStep(4000)).toBe(32)
    expect(mapGridStep(Number.NaN)).toBe(mapGridStep(160))
  })
})
