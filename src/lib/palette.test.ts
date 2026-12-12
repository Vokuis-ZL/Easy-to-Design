import { describe, expect, it } from "vitest"
import { BRANDS, type Brand } from "../brands"
import { contrastRatio, relativeLuminance, type Palette } from "./color"
import { DEFAULT_PRESET, PRESETS, darkPresetOf } from "../material"
import type { M3Theme } from "../types"
import { skinTokens, SKIN_KEYS } from "./skins"
import { brandPalette, fontFor, normalizeFontStack, paletteFor, skinShadow, type BrandPalette } from "./palette"

const HEX6 = /^#[0-9a-fA-F]{6}$/

const REQUIRED_KEYS: (keyof BrandPalette)[] = [
  "primary",
  "onPrimary",
  "primaryContainer",
  "onPrimaryContainer",
  "secondary",
  "secondaryContainer",
  "onSecondaryContainer",
  "tertiary",
  "tertiaryContainer",
  "onTertiaryContainer",
  "surface",
  "background",
  "surfaceContainerLow",
  "surfaceContainer",
  "surfaceContainerHigh",
  "surfaceContainerHighest",
  "onSurface",
  "onSurfaceVariant",
  "outline",
  "outlineVariant",
  "inverseSurface",
  "inverseOnSurface",
  "error",
  "onError",
]

const darkBrand: Brand = BRANDS.find((b) => b.dark) as Brand
const lightBrand: Brand = BRANDS.find((b) => !b.dark) as Brand

function assertWellFormed(p: BrandPalette) {
  for (const k of REQUIRED_KEYS) {
    expect(p[k], `缺少语义色 ${k}`).toBeTruthy()
    expect(String(p[k]), `${k} 不是 6 位 hex: ${p[k]}`).toMatch(HEX6)
  }
}

describe("brandPalette（品牌 → 完整语义色板）", () => {
  it("同一品牌两次调用输出完全相同（确定性）", () => {
    for (const b of BRANDS.slice(0, 12)) {
      expect(brandPalette(b)).toEqual(brandPalette(b))
    }
    expect(brandPalette(darkBrand)).toEqual(brandPalette(darkBrand))
  })

  it("输出所有语义键齐全，且每个值都是 #RRGGBB", () => {
    for (const b of BRANDS) assertWellFormed(brandPalette(b))
  })

  it("primaryContainer / secondary / tertiary / error 都有值且与主色同源（非占位）", () => {
    for (const b of BRANDS.slice(0, 20)) {
      const p = brandPalette(b)
      expect(p.primaryContainer).toMatch(HEX6)
      expect(p.secondary).toMatch(HEX6)
      expect(p.tertiary).toMatch(HEX6)
      expect(p.error).toMatch(HEX6)
      // secondary / tertiary 不等于 primary，说明确实做了色相偏移而不是抄主色
      expect(p.secondary).not.toBe(p.primary)
      expect(p.tertiary).not.toBe(p.primary)
    }
  })

  it("dark 与浅色品牌的容器明度方向相反", () => {
    for (const b of BRANDS) {
      const p = brandPalette(b)
      const lSurf = relativeLuminance(p.surface)
      const lLow = relativeLuminance(p.surfaceContainerLow)
      const lC = relativeLuminance(p.surfaceContainer)
      const lHigh = relativeLuminance(p.surfaceContainerHigh)
      const lTop = relativeLuminance(p.surfaceContainerHighest)
      if (b.dark) {
        // 深色品牌：容器越"高"越亮
        expect(lLow, `${b.id} surfaceContainerLow 应亮于 surface`).toBeGreaterThan(lSurf)
        expect(lC).toBeGreaterThan(lLow)
        expect(lHigh).toBeGreaterThan(lC)
        expect(lTop).toBeGreaterThan(lHigh)
      } else {
        // 浅色品牌：容器越"高"越暗
        expect(lLow, `${b.id} surfaceContainerLow 应暗于 surface`).toBeLessThan(lSurf)
        expect(lC).toBeLessThan(lLow)
        expect(lHigh).toBeLessThan(lC)
        expect(lTop).toBeLessThan(lHigh)
      }
    }
    // 跨品牌比"相对自己 surface 的明度增量"：dark 一律为正、light 一律为负
    const delta = (b: Brand) => {
      const p = brandPalette(b)
      return relativeLuminance(p.surfaceContainerHighest) - relativeLuminance(p.surface)
    }
    const ups = BRANDS.filter((b) => b.dark).map(delta)
    const downs = BRANDS.filter((b) => !b.dark).map(delta)
    expect(Math.min(...ups)).toBeGreaterThan(0)
    expect(Math.max(...downs)).toBeLessThan(0)
  })

  it("onSurface 与 surface 的对比度 > 4.5:1", () => {
    for (const b of BRANDS) {
      const p = brandPalette(b)
      expect(contrastRatio(p.onSurface, p.surface), `${b.id} onSurface/surface 对比不足`).toBeGreaterThan(4.5)
    }
  })

  it("背景色基调用品牌 bg，主文字色基调用品牌 ink", () => {
    expect(brandPalette(darkBrand).surface).toBe(darkBrand.bg.toUpperCase())
    expect(brandPalette(lightBrand).surface).toBe(lightBrand.bg.toUpperCase())
  })
})

describe("paletteFor", () => {
  it("全部品牌跑一遍不抛异常，且输出全为合法 hex", () => {
    expect(BRANDS.length).toBeGreaterThanOrEqual(76)
    for (const b of BRANDS) {
      const p = paletteFor({ preset: "md3", dark: b.dark, brand: b })
      assertWellFormed(p as BrandPalette)
    }
  })

  it("无品牌时结果与改动前一致（回归保护）", () => {
    for (const preset of PRESETS) {
      const light = paletteFor({ preset: preset.key, dark: false })
      expect(light).toEqual(preset.p)
      // 深色走 m3 的逐角色推导版，不再是「只换 surface 家族」的半吊子
      const dark = paletteFor({ preset: preset.key, dark: true })
      expect(dark).toEqual(darkPresetOf(preset.key))
      expect(dark.surface).not.toBe(preset.p.surface)
      expect(relativeLuminance(dark.surface)).toBeLessThan(relativeLuminance(light.surface) / 4)
    }
    // 未知 preset 仍回落到第一个预设
    expect(paletteFor({ preset: "不存在", dark: false })).toEqual(PRESETS[0].p)
    expect(paletteFor({ preset: "不存在", dark: true })).toEqual(darkPresetOf(DEFAULT_PRESET))
  })

  it("浅色路径逐字节一致 —— 固定断言具体色值（52 个导出黄金指纹的回归基线）", () => {
    // 这组断言锁的是 **浅色** 路径。任何改动只要碰了浅色输出，这里必红。
    // 注意：只断言浅色，深色是本次任务要改的东西，不该被这条锁住。
    const signal = paletteFor({ preset: "signal", dark: false })
    expect(signal).toEqual({
      primary: "#0B57D0",
      onPrimary: "#FFFFFF",
      primaryContainer: "#D2E3FC",
      onPrimaryContainer: "#041E49",
      secondaryContainer: "#E8F0FE",
      onSecondaryContainer: "#0A1F44",
      tertiaryContainer: "#C7DDFB",
      onTertiaryContainer: "#041E49",
      surface: "#FFFFFF",
      surfaceContainerLow: "#F7F9FC",
      surfaceContainer: "#F1F4F9",
      surfaceContainerHigh: "#E9EEF6",
      surfaceContainerHighest: "#E2E8F2",
      onSurface: "#101828",
      onSurfaceVariant: "#475467",
      outline: "#667085",
      outlineVariant: "#D0D5DD",
      inverseSurface: "#101828",
      inverseOnSurface: "#F7F9FC",
      error: "#B42318",
      onError: "#FFFFFF",
    })

    // 其余 5 个预设也逐字段钉死。**手抄，不用 PRESETS[i].p** ——
    // 拿 PRESETS 当期望值只能证明「paletteFor 没改 PRESETS」，证明不了「PRESETS 没被改」。
    // 浅色路径是 52 个导出黄金指纹的地基，必须有一份独立于源码的字面量。
    const EXPECTED_LIGHT: Record<string, Palette> = {
      ink: {
        primary: "#1A1A1A", onPrimary: "#FFFFFF", primaryContainer: "#E4E4E4", onPrimaryContainer: "#111111",
        secondaryContainer: "#EDEDED", onSecondaryContainer: "#1A1A1A", tertiaryContainer: "#D9D9D9",
        onTertiaryContainer: "#111111", surface: "#FFFFFF", surfaceContainerLow: "#F5F5F5",
        surfaceContainer: "#EFEFEF", surfaceContainerHigh: "#E7E7E7", surfaceContainerHighest: "#DFDFDF",
        onSurface: "#111111", onSurfaceVariant: "#565656", outline: "#737373", outlineVariant: "#CFCFCF",
        inverseSurface: "#1A1A1A", inverseOnSurface: "#F5F5F5", error: "#111111", onError: "#FFFFFF",
      },
      graphite: {
        primary: "#3A3A3A", onPrimary: "#FFFFFF", primaryContainer: "#D5D5D5", onPrimaryContainer: "#111111",
        secondaryContainer: "#E4E4E4", onSecondaryContainer: "#222222", tertiaryContainer: "#C9C9C9",
        onTertiaryContainer: "#1A1A1A", surface: "#FAFAFA", surfaceContainerLow: "#F0F0F0",
        surfaceContainer: "#E9E9E9", surfaceContainerHigh: "#E1E1E1", surfaceContainerHighest: "#D8D8D8",
        onSurface: "#161616", onSurfaceVariant: "#5A5A5A", outline: "#767676", outlineVariant: "#C8C8C8",
        inverseSurface: "#222222", inverseOnSurface: "#F0F0F0", error: "#1A1A1A", onError: "#FFFFFF",
      },
      forest: {
        primary: "#1F6B3B", onPrimary: "#FFFFFF", primaryContainer: "#C7E9D3", onPrimaryContainer: "#052E16",
        secondaryContainer: "#DCF0E3", onSecondaryContainer: "#06281A", tertiaryContainer: "#BFE3CD",
        onTertiaryContainer: "#06281A", surface: "#FFFFFF", surfaceContainerLow: "#F6FAF7",
        surfaceContainer: "#EFF6F1", surfaceContainerHigh: "#E7F0EA", surfaceContainerHighest: "#DFEBE3",
        onSurface: "#0F1B14", onSurfaceVariant: "#3F5748", outline: "#4B7A5E", outlineVariant: "#C2D9CB",
        inverseSurface: "#0F1B14", inverseOnSurface: "#F6FAF7", error: "#B42318", onError: "#FFFFFF",
      },
      brick: {
        primary: "#B3261E", onPrimary: "#FFFFFF", primaryContainer: "#F9DEDC", onPrimaryContainer: "#410E0B",
        secondaryContainer: "#FCE8E6", onSecondaryContainer: "#410E0B", tertiaryContainer: "#F5C6C2",
        onTertiaryContainer: "#410E0B", surface: "#FFFFFF", surfaceContainerLow: "#FDF7F6",
        surfaceContainer: "#FBEFED", surfaceContainerHigh: "#F9E7E4", surfaceContainerHighest: "#F6DFDB",
        onSurface: "#1C1110", onSurfaceVariant: "#6B4340", outline: "#8C4A44", outlineVariant: "#EBC4C0",
        inverseSurface: "#1C1110", inverseOnSurface: "#FDF7F6", error: "#B3261E", onError: "#FFFFFF",
      },
      violet: {
        primary: "#6750A4", onPrimary: "#FFFFFF", primaryContainer: "#E8DEF8", onPrimaryContainer: "#21005D",
        secondaryContainer: "#E8DEF8", onSecondaryContainer: "#1D192B", tertiaryContainer: "#EADDFF",
        onTertiaryContainer: "#21005D", surface: "#FFFBFE", surfaceContainerLow: "#F7F2FA",
        surfaceContainer: "#F3EDF7", surfaceContainerHigh: "#ECE6F0", surfaceContainerHighest: "#E6E0E9",
        onSurface: "#1D192B", onSurfaceVariant: "#49454F", outline: "#79747E", outlineVariant: "#CAC4D0",
        inverseSurface: "#313033", inverseOnSurface: "#F4EFF4", error: "#B3261E", onError: "#FFFFFF",
      },
    }
    for (const pre of PRESETS) {
      const got = paletteFor({ preset: pre.key, dark: false })
      const exp = EXPECTED_LIGHT[pre.key]
      if (exp) expect(got, `${pre.key} 浅色板与字面基线不一致`).toEqual(exp)
      // 与 PRESETS 自身也要一致（两条独立基线互为交叉验证）
      expect(got, `${pre.key} paletteFor 与 PRESETS 不一致`).toEqual(pre.p)
    }
  })

  it("dark 消费 M3Theme.dark：只有严格布尔 true 才走深色", () => {
    const base = { preset: "signal" } as const
    const light = paletteFor({ ...base, dark: false })
    const dark = paletteFor({ ...base, dark: true })
    // 脏数据一律回落到浅色，绝不产出半深半浅的板子
    for (const bad of ["true", 1, "1", "false", {}, [], null, undefined, 0] as unknown as boolean[]) {
      expect(paletteFor({ ...base, dark: bad }), `dark=${JSON.stringify(bad)} 应回落浅色`).toEqual(light)
    }
    expect(dark).not.toEqual(light)
    expect(relativeLuminance(dark.surface)).toBeLessThan(relativeLuminance(light.surface) / 4)
  })

  it("深色路径的正文对比度达标（不是「变暗了就算深色」）", () => {
    for (const preset of PRESETS) {
      const dark = paletteFor({ preset: preset.key, dark: true })
      expect(contrastRatio(dark.onSurface, dark.surface), `${preset.key} onSurface/surface`).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(dark.onSurfaceVariant, dark.surface), `${preset.key} onSurfaceVariant/surface`).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(dark.onPrimary, dark.primary), `${preset.key} onPrimary/primary`).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(dark.outline, dark.surface), `${preset.key} outline/surface`).toBeGreaterThanOrEqual(3)
    }
  })

  it("品牌路径不受深色改动影响（brand.dark 仍是唯一真相）", () => {
    for (const b of [darkBrand, lightBrand]) {
      const p = paletteFor({ preset: "md3", dark: b.dark, brand: b })
      const derived = brandPalette(b)
      expect(p.surface).toBe(derived.surface)
      expect(p.surfaceContainer).toBe(derived.surfaceContainer)
      expect(p.primary).toBe(derived.primary)
      // 预设的深色版绝不能漏进品牌路径
      expect(p.surface).not.toBe(darkPresetOf("signal").surface)
    }
    // 品牌自带 dark 时，主题开关改不动它
    const a = paletteFor({ preset: "md3", dark: true, brand: lightBrand })
    const b = paletteFor({ preset: "md3", dark: false, brand: lightBrand })
    expect(a).toEqual(b)
  })

  it("不传 skin 时逐字节等于改动前的结果（固定输入锁色值）", () => {
    const p = paletteFor({ preset: "signal", dark: false })
    expect(p.primary).toBe("#0B57D0")
    expect(p.primaryContainer).toBe("#D2E3FC")
    expect(p.surface).toBe("#FFFFFF")
    expect(p.onPrimary).toBe("#FFFFFF")
    // 未传 skin 与传 undefined / 传非法值必须完全一致
    expect(paletteFor({ preset: "signal", dark: false }, undefined)).toEqual(p)
    expect(paletteFor({ preset: "signal", dark: false }, "不是皮肤")).toEqual(p)
    expect(paletteFor({ preset: "signal", dark: false }, "mui")).toEqual(p)
    // 深色也一样：skin 是可选第二参，不传必须等于不传第二参本身
    const dp = paletteFor({ preset: "signal", dark: true })
    expect(paletteFor({ preset: "signal", dark: true }, undefined)).toEqual(dp)
    expect(paletteFor({ preset: "signal", dark: true }, "不是皮肤")).toEqual(dp)
  })

  it("传 skin 时皮肤确实影响配色层", () => {
    const base = { preset: "signal", dark: false }
    const b = paletteFor(base)
    const wild = paletteFor(base, "wild")
    const clay = paletteFor(base, "clay")
    const glass = paletteFor(base, "glass")
    // 主色本身永远不动（皮肤不是主题）
    for (const p of [wild, clay, glass]) expect(p.primary).toBe(b.primary)
    // primaryContainer 至少有两套不同
    const pcs = new Set([b.primaryContainer, wild.primaryContainer, clay.primaryContainer, glass.primaryContainer])
    expect(pcs.size, "四套皮肤下 primaryContainer 几乎没变化").toBeGreaterThanOrEqual(2)
    // wild 更跳、clay 更软：与 base 的距离方向不同
    expect(wild.primaryContainer).not.toBe(b.primaryContainer)
    expect(clay.primaryContainer).not.toBe(b.primaryContainer)
    expect(wild.primaryContainer).not.toBe(clay.primaryContainer)
    // glass 冷调只动 surface*
    expect(glass.surfaceContainer).not.toBe(b.surfaceContainer)
    expect(glass.primaryContainer).toBe(b.primaryContainer)
    // 品牌路径同样吃 skin，且不抛
    for (const bd of BRANDS.slice(0, 5)) {
      for (const s of SKIN_KEYS) paletteFor({ preset: "md3", dark: bd.dark, brand: bd }, s)
    }
  })

  it("非法输入不抛错", () => {
    expect(() => paletteFor({ preset: "", dark: false }, "??")).not.toThrow()
    expect(paletteFor({ preset: "", dark: false })).toEqual(PRESETS[0].p)
    // wild 皮肤只推容器不推 surface，所以深色 surface 仍等于推导值
    expect(paletteFor({ preset: "", dark: true }, "wild").surface).toBe(darkPresetOf(DEFAULT_PRESET).surface)
  })

  it("有品牌时优先走 brandPalette，其余语义色不再是 primary 现算", () => {
    for (const b of BRANDS) {
      const p = paletteFor({ preset: "md3", dark: b.dark, brand: b })
      const derived = brandPalette(b)
      expect(p.surfaceContainer).toBe(derived.surfaceContainer)
      expect(p.outline).toBe(derived.outline)
      expect(p.error).toBe(derived.error)
      expect(p.primaryContainer).toBe(derived.primaryContainer)
    }
  })
})

describe("skinShadow", () => {
  it("转发到 skins.ts 的令牌表（palette 里不再另写一份）", () => {
    for (const s of SKIN_KEYS) expect(skinShadow(s)).toBe(skinTokens(s).shadow)
  })

  it("未知皮肤回落到默认皮肤，不抛错", () => {
    expect(skinShadow("不存在")).toBe(skinTokens("不存在").shadow)
    expect(skinShadow("")).toBe(skinShadow("glass"))
  })

  it("四套皮肤的阴影互不相同", () => {
    const all = SKIN_KEYS.map((s) => skinShadow(s))
    expect(new Set(all).size).toBe(SKIN_KEYS.length)
  })

  it("输出必须是合法的 box-shadow 声明", () => {
    for (const s of SKIN_KEYS) {
      expect(skinShadow(s)).toMatch(/^-?\d/)
      expect(skinShadow(s)).not.toContain("transform")
      expect(skinShadow(s)).not.toContain("rotate")
    }
  })
})

describe("fontFor", () => {
  const base: M3Theme = { preset: "md3", dark: false, contrast: "standard", shape: "m3", font: "sans", emphasized: false, motion: "standard" }

  it("有品牌时返回的栈以 sans-serif 或 serif 结尾、分段 ≥2、无空段", () => {
    for (const b of BRANDS) {
      const stack = fontFor({ ...base, brand: { primary: b.primary, bg: b.bg, ink: b.ink, radius: b.radius, font: b.font } })
      const parts = stack.split(",").map((s) => s.trim())
      expect(parts.length, `${b.id} 分段过少`).toBeGreaterThanOrEqual(2)
      expect(parts.every((p) => p.length > 0), `${b.id} 存在空段: ${stack}`).toBe(true)
      expect(["sans-serif", "serif"], `${b.id} 结尾不是通用族: ${stack}`).toContain(parts[parts.length - 1])
    }
  })

  it("品牌字体原样消费，不重复追加兜底", () => {
    const b = BRANDS[0]
    const stack = fontFor({ ...base, brand: { primary: b.primary, bg: b.bg, ink: b.ink, radius: b.radius, font: b.font } })
    expect(stack).toBe(b.font)
  })

  it("不可加载的名字仍以通用族收尾", () => {
    expect(normalizeFontStack("SomeBrand Display")).toBe("SomeBrand Display, sans-serif")
    expect(normalizeFontStack("Brand Sans,  ,system-ui")).toBe("Brand Sans, system-ui, sans-serif")
    expect(normalizeFontStack("Brand Serif, Georgia")).toBe("Brand Serif, Georgia, serif")
    expect(normalizeFontStack("   ")).toBe("sans-serif")
  })

  it("无品牌时返回非空默认栈", () => {
    for (const font of ["serif", "flex", "system", "sans", "任意"]) {
      const stack = fontFor({ ...base, font })
      expect(stack.length).toBeGreaterThan(0)
      const parts = stack.split(",").map((s) => s.trim())
      expect(parts.every((p) => p.length > 0)).toBe(true)
      expect(["sans-serif", "serif"]).toContain(parts[parts.length - 1])
    }
  })
})
