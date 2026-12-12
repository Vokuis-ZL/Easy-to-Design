import { describe, expect, it } from "vitest"
import { DEFAULT_SKIN, SKIN_KEYS, isSkinKey, skinBorder, skinBorderColor, skinRadius, skinSurface, skinSurfaceEffect, skinTokens, skinWeight } from "./skins"

const P = { primary: "#0B57D0", outline: "#737373", outlineVariant: "#CFCFCF", surface: "#FFFFFF" }

describe("skins · 四套皮肤的视觉语言", () => {
  it("恰好四套且 key 齐全", () => {
    expect(SKIN_KEYS).toEqual(["glass", "clay", "mui", "wild"])
  })

  it("未知 key 回落到默认皮肤且不抛错（旧存档里可能有野值）", () => {
    expect(skinTokens("nope")).toBe(skinTokens(DEFAULT_SKIN))
    expect(skinTokens("")).toBe(skinTokens(DEFAULT_SKIN))
    expect(isSkinKey("clay")).toBe(true)
    expect(isSkinKey("neon")).toBe(false)
  })

  it("四套皮肤的阴影/模糊/描边/圆角/字重必须真的不同", () => {
    const shadows = SKIN_KEYS.map((k) => skinTokens(k).shadow)
    expect(new Set(shadows).size).toBe(4)
    expect(skinTokens("clay").gloss).toContain("inset 0 1px 0")
    expect(skinTokens("wild").shadow).toContain("#0B57D0")
    expect(skinTokens("glass").blur).not.toBe("")
    expect(skinTokens("clay").blur).toContain("blur(")
    expect(skinTokens("wild").border).toBe("2px solid")
    expect(skinTokens("clay").border).toBe("1px solid")
  })

  it("圆角倍率：新拟态最圆、狂野最方", () => {
    const clay = skinRadius("clay", 20)
    const wild = skinRadius("wild", 20)
    expect(clay).toBeGreaterThan(20)
    expect(wild).toBeLessThan(20)
    expect(skinRadius("mui", 20)).toBe(20)
  })

  it("胶囊圆角(999)不被倍率破坏", () => {
    expect(skinRadius("clay", 999)).toBe(999)
    expect(skinRadius("wild", 999)).toBe(999)
  })

  it("圆角对非法输入鲁棒", () => {
    expect(skinRadius("glass", -5)).toBe(0)
    expect(skinRadius("glass", Number.NaN)).toBe(0)
  })

  it("字重偏移只对狂野生效，且不越界", () => {
    expect(skinWeight("wild", 400)).toBe(600)
    expect(skinWeight("glass", 500)).toBe(500)
    expect(skinWeight("wild", 800)).toBe(900)
    expect(skinWeight("wild", 100)).toBe(300)
  })

  it("描边：新拟态与狂野不靠描边，玻璃/MUI 用灰阶", () => {
    expect(skinBorder("clay", P)).not.toBe("none")
    expect(skinBorder("wild", P)).toBe("none")
    expect(skinBorder("mui", P)).toBe("1px solid #CFCFCF")
    expect(skinBorder("glass", P)).toBe("1px solid #CFCFCF")
    expect(skinBorderColor("nope", P)).toBe(skinBorderColor("glass", P))
  })

  it("表面填充：MUI 保持调色板原色，其余皮肤叠加材质层", () => {
    expect(skinSurface("mui", "#EFEFEF")).toBe("#EFEFEF")
    expect(skinSurface("wild", "#EFEFEF")).toBe("#FFFFFF")
    expect(skinSurface("glass", "#EFEFEF")).toContain("rgba(255,255,255,.55)")
    expect(skinSurface("clay", "#EFEFEF")).toContain("rgba(255,255,255")
  })

  it("表面效果合成模糊与阴影，且阴影里带上描边", () => {
    const g = skinSurfaceEffect("glass", P)
    expect(g.backdropFilter).toContain("blur(14px)")
    expect(g.boxShadow).toContain("#CFCFCF")
    const m = skinSurfaceEffect("mui", P)
    expect(m.backdropFilter).toBeUndefined()
    expect(skinSurfaceEffect("clay", P).boxShadow).toContain("inset 0 1px 0")
  })

  it("令牌绝不含 transform —— 画布是 4dp 网格，倾斜会破坏落点", () => {
    for (const k of SKIN_KEYS) {
      const tk = skinTokens(k)
      for (const v of [tk.shadow, tk.shadowSm, tk.blur, tk.gloss, tk.border, tk.surfaceFill]) {
        expect(v).not.toMatch(/transform|rotate|skew|matrix/i)
      }
    }
  })
})