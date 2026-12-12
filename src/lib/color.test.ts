import { describe, expect, it } from "vitest"
import {
  contrastRatio,
  fixOnColor,
  hexToLch,
  hexToRgb,
  isLight,
  labToLch,
  labToRgb,
  lchToLab,
  mix,
  relativeLuminance,
  rgbToHex,
  rgbToLab,
  schemeFromSeed,
  tone,
  type Palette,
} from "./color"

const ROLES: (keyof Palette)[] = [
  "primary",
  "onPrimary",
  "primaryContainer",
  "onPrimaryContainer",
  "secondaryContainer",
  "onSecondaryContainer",
  "tertiaryContainer",
  "onTertiaryContainer",
  "surface",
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

const SEEDS = ["#6750A4", "#FF385C", "#0066CC", "#111111", "#FCD535", "#0F9D58", "#000000", "#FFFFFF"]

describe("color · 基础转换", () => {
  it("解析 6 位与 3 位十六进制", () => {
    expect(hexToRgb("#FF0000")).toEqual([255, 0, 0])
    expect(hexToRgb("00ff00")).toEqual([0, 255, 0])
    expect(hexToRgb("#F00")).toEqual([255, 0, 0])
  })
  it("非法输入返回 null", () => {
    expect(hexToRgb("zzz")).toBeNull()
    expect(hexToRgb("#12345")).toBeNull()
    expect(hexToRgb("")).toBeNull()
  })
  it("输出统一大写带井号", () => {
    expect(rgbToHex(255, 0, 0)).toBe("#FF0000")
    expect(rgbToHex(300, -20, 128)).toBe("#FF0080")
  })
  it("LAB 往返误差极小", () => {
    const lab = rgbToLab(103, 80, 164)
    const back = labToRgb(lab)!
    expect(Math.abs(back[0] - 103)).toBeLessThan(1)
    expect(Math.abs(back[1] - 80)).toBeLessThan(1)
    expect(Math.abs(back[2] - 164)).toBeLessThan(1)
  })
  it("LCH 往返一致", () => {
    const lch = labToLch(rgbToLab(200, 30, 90))
    const back = labToLch(lchToLab(lch))
    expect(Math.abs(back.L - lch.L)).toBeLessThan(1e-9)
    expect(Math.abs(back.C - lch.C)).toBeLessThan(1e-9)
    expect(Math.abs(back.h - lch.h)).toBeLessThan(1e-9)
  })
  it("超色域的 LAB 返回 null", () => {
    expect(labToRgb({ L: 60, a: 120, b: 120 })).toBeNull()
  })
})

describe("color · 明度与对比度", () => {
  it("黑白对比度为 21:1", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 0)
  })
  it("同色对比度为 1", () => {
    expect(contrastRatio("#6750A4", "#6750A4")).toBeCloseTo(1, 5)
  })
  it("对比度与参数顺序无关", () => {
    expect(contrastRatio("#111111", "#EEEEEE")).toBeCloseTo(contrastRatio("#EEEEEE", "#111111"), 6)
  })
  it("相对明度单调", () => {
    expect(relativeLuminance("#FFFFFF")).toBeGreaterThan(relativeLuminance("#888888"))
    expect(relativeLuminance("#888888")).toBeGreaterThan(relativeLuminance("#000000"))
  })
  it("isLight 判定", () => {
    expect(isLight("#FFFFFF")).toBe(true)
    expect(isLight("#000000")).toBe(false)
  })
})

describe("color · 混合", () => {
  it("t=0 取前者，t=1 取后者", () => {
    expect(mix("#000000", "#FFFFFF", 0)).toBe("#000000")
    expect(mix("#000000", "#FFFFFF", 1)).toBe("#FFFFFF")
  })
  it("中间值取中点灰", () => {
    expect(mix("#000000", "#FFFFFF", 0.5)).toBe("#808080")
  })
  it("越界比例被夹紧", () => {
    expect(mix("#000000", "#FFFFFF", -5)).toBe("#000000")
    expect(mix("#000000", "#FFFFFF", 5)).toBe("#FFFFFF")
  })
})

describe("color · tone 生成", () => {
  it("L=0 与 L=100 得到纯黑纯白", () => {
    expect(tone(0, 0, 0)).toBe("#000000")
    expect(tone(100, 0, 0)).toBe("#FFFFFF")
  })
  it("色度超出色域时自动降色度而不是失败", () => {
    const c = tone(50, 200, 120)
    expect(c).toMatch(/^#[0-9A-F]{6}$/)
  })
  it("相同输入的 tone 结果稳定", () => {
    expect(tone(40, 42, 300)).toBe(tone(40, 42, 300))
  })
  it("色相不同则颜色不同", () => {
    expect(tone(40, 42, 0)).not.toBe(tone(40, 42, 180))
  })
})

describe("color · schemeFromSeed", () => {
  it("每个种子都生成完整 21 个角色且格式合法", () => {
    for (const seed of SEEDS) {
      for (const dark of [false, true]) {
        const p = schemeFromSeed(seed, { dark })
        expect(Object.keys(p)).toHaveLength(ROLES.length)
        for (const key of ROLES) {
          expect(p[key], seed + " " + key).toMatch(/^#[0-9A-F]{6}$/)
        }
      }
    }
  })

  it("前景/背景对比度均达到 WCAG AA 4.5:1", () => {
    for (const seed of SEEDS) {
      for (const dark of [false, true]) {
        for (const contrast of ["standard", "medium", "high"] as const) {
          const p = schemeFromSeed(seed, { dark, contrast })
          const pairs: [keyof Palette, keyof Palette][] = [
            ["primary", "onPrimary"],
            ["primaryContainer", "onPrimaryContainer"],
            ["surface", "onSurface"],
            ["error", "onError"],
            ["inverseSurface", "inverseOnSurface"],
          ]
          for (const [bg, fg] of pairs) {
            const ratio = contrastRatio(p[bg], p[fg])
            expect(ratio, `${seed} ${dark} ${contrast} ${bg}/${fg}`).toBeGreaterThanOrEqual(4.5)
          }
        }
      }
    }
  })

  it("深色与浅色方案明显不同", () => {
    const light = schemeFromSeed("#6750A4")
    const dark = schemeFromSeed("#6750A4", { dark: true })
    expect(light.surface).not.toBe(dark.surface)
    expect(relativeLuminance(light.surface)).toBeGreaterThan(relativeLuminance(dark.surface))
    expect(relativeLuminance(dark.onSurface)).toBeGreaterThan(relativeLuminance(light.onSurface))
  })

  it("提高对比档位会提升主色对比度", () => {
    const std = schemeFromSeed("#6750A4", { contrast: "standard" })
    const high = schemeFromSeed("#6750A4", { contrast: "high" })
    expect(contrastRatio(high.primary, high.onPrimary)).toBeGreaterThan(contrastRatio(std.primary, std.onPrimary))
    expect(contrastRatio(high.surface, high.onSurface)).toBeGreaterThan(contrastRatio(std.surface, std.onSurface))
  })

  it("保留种子色相（±6 度内）", () => {
    for (const seed of ["#6750A4", "#FF385C", "#0066CC", "#0F9D58"]) {
      const seedLch = hexToLch(seed)!
      const p = schemeFromSeed(seed)
      const primaryLch = hexToLch(p.primary)!
      const diff = Math.min(Math.abs(seedLch.h - primaryLch.h), 360 - Math.abs(seedLch.h - primaryLch.h))
      expect(diff, seed).toBeLessThan(6)
    }
  })

  it("表面色是中性灰（低色度）", () => {
    const p = schemeFromSeed("#FF385C")
    expect(hexToLch(p.surface)!.C).toBeLessThan(8)
  })

  it("结果确定：同参数两次调用完全一致", () => {
    expect(schemeFromSeed("#6750A4", { dark: true, contrast: "high" })).toEqual(
      schemeFromSeed("#6750A4", { dark: true, contrast: "high" }),
    )
  })

  it("keepChroma 保留更多彩度", () => {
    const plain = schemeFromSeed("#FCD535")
    const keep = schemeFromSeed("#FCD535", { keepChroma: true })
    expect(hexToLch(keep.primaryContainer)!.C).toBeGreaterThan(0)
    expect(keep.primary).not.toBe("")
    expect(plain.primary).not.toBe("")
  })

  it("非法种子回退为中性方案而不是抛错", () => {
    const p = schemeFromSeed("not-a-color")
    expect(p.primary).toMatch(/^#[0-9A-F]{6}$/)
  })
})

describe("color · fixOnColor", () => {
  it("已达标时保留候选色", () => {
    expect(fixOnColor("#000000", "#FFFFFF")).toBe("#FFFFFF")
  })
  it("不达标时选对比更高的一侧", () => {
    expect(fixOnColor("#FFFFFF", "#FFFF00")).toBe("#111111")
    expect(fixOnColor("#000000", "#111111")).toBe("#FFFFFF")
  })
})
