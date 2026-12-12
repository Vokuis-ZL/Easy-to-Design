import { describe, expect, it } from "vitest"
import {
  buildTokens,
  resolveToken,
  toCssVars,
  toDtcg,
  toKotlinColorScheme,
  toMiniProgramVars,
  toSwiftColorScheme,
  toTailwindTheme,
  tokenMap,
  tokenPathConflicts,
  tailwindName,
  type Token,
  type TokenBundle,
} from "./tokens"
import { hexToLch, schemeFromSeed } from "./color"
import { specOf } from "./spec"

const bundle = buildTokens({ seed: "#6750A4" })

const collectLeaves = (node: unknown, out: Record<string, unknown>[] = []) => {
  if (!node || typeof node !== "object") return out
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    if (k.startsWith("$")) continue
    if (v && typeof v === "object") {
      if ("$value" in (v as object)) out.push(v as Record<string, unknown>)
      else collectLeaves(v, out)
    }
  }
  return out
}

describe("tokens · 三层结构", () => {
  it("路径唯一", () => {
    const set = new Set(bundle.tokens.map((t) => t.path))
    expect(set.size).toBe(bundle.tokens.length)
  })

  it("没有父子路径冲突（一个路径不能既是叶子又是分支）", () => {
    expect(tokenPathConflicts(bundle)).toEqual([])
    for (const shape of ["square", "rounded", "full"] as const) {
      expect(tokenPathConflicts(buildTokens({ seed: "#0F9D58", shape, dark: true }))).toEqual([])
    }
  })

  it("嵌套导出时遇到路径冲突必须抛错而不是静默丢条目", () => {
    const broken: TokenBundle = {
      tokens: [
        { path: "a.b", type: "color", layer: "primitive", value: "#000000" },
        { path: "a.b.c", type: "color", layer: "primitive", value: "#FFFFFF" },
      ],
      scheme: bundle.scheme,
      dark: false,
      shape: "rounded",
    }
    expect(() => toDtcg(broken)).toThrow(/父子冲突/)
  })

  it("三层都有令牌", () => {
    const layers: Record<string, number> = {}
    for (const t of bundle.tokens) layers[t.layer] = (layers[t.layer] || 0) + 1
    expect(layers.primitive).toBeGreaterThan(50)
    expect(layers.semantic).toBeGreaterThan(20)
    expect(layers.component).toBeGreaterThan(15)
  })

  it("原始层必须是字面量（不含引用）", () => {
    for (const t of bundle.tokens.filter((x) => x.layer === "primitive")) {
      expect(t.value, t.path).not.toContain("{")
      expect(t.value, t.path).not.toBe("")
    }
  })

  it("语义层与组件层必须是引用", () => {
    for (const t of bundle.tokens.filter((x) => x.layer !== "primitive")) {
      expect(t.ref, t.path).toBeTruthy()
      expect(t.value, t.path).toMatch(/^\{.+\}$/)
    }
  })

  it("没有悬空引用", () => {
    const m = tokenMap(bundle)
    for (const t of bundle.tokens) {
      if (t.ref) expect(m[t.ref], t.path + " -> " + t.ref).toBeTruthy()
    }
  })

  it("组件层引用保持在语义/原始层，不跨层乱指", () => {
    const m = tokenMap(bundle)
    for (const t of bundle.tokens.filter((x) => x.layer === "component")) {
      const target = m[t.ref!]
      expect(["primitive", "semantic"], t.path).toContain(target.layer)
    }
  })

  it("所有颜色角色都来自调色方案", () => {
    for (const t of bundle.tokens.filter((x) => x.path.startsWith("color."))) {
      expect(t.type).toBe("color")
      expect(t.value).toMatch(/^#[0-9A-F]{6}$/)
    }
  })
})

describe("tokens · 引用解析", () => {
  it("组件令牌能解析到最终字面量", () => {
    expect(resolveToken(bundle, "component.button.bg")).toBe(bundle.scheme.primary)
    expect(resolveToken(bundle, "component.button.fg")).toBe(bundle.scheme.onPrimary)
    expect(resolveToken(bundle, "component.snack.bg")).toBe(bundle.scheme.inverseSurface)
    expect(resolveToken(bundle, "component.nav.indicator.bg")).toBe(bundle.scheme.secondaryContainer)
  })

  it("尺寸类令牌解析出 px", () => {
    expect(resolveToken(bundle, "component.card.radius")).toMatch(/px$/)
    expect(resolveToken(bundle, "component.button.height")).toMatch(/px$/)
  })

  it("button.height 与 spec.ts 的 button 默认高度同源（回归：曾误取 space.8=64px）", () => {
    expect(resolveToken(bundle, "component.button.height")).toBe(specOf("button").h + "px")
    expect(resolveToken(bundle, "component.button.height")).not.toBe("64px")
    expect(tokenMap(bundle)["size.button"].value).toBe(specOf("button").h + "px")
    expect(tokenMap(bundle)["component.button.height"].ref).toBe("size.button")
  })

  it("未知路径返回空串", () => {
    expect(resolveToken(bundle, "no.such.token")).toBe("")
  })

  it("自引用不会死循环", () => {
    const cyclic = {
      tokens: [
        { path: "a", type: "color" as const, layer: "primitive" as const, value: "{b}" },
        { path: "b", type: "color" as const, layer: "primitive" as const, value: "{a}" },
      ],
      scheme: bundle.scheme,
      dark: false,
      shape: "rounded" as const,
    }
    expect(resolveToken(cyclic, "a")).toBe("")
  })
})

describe("tokens · 形状与明暗", () => {
  it("形状改变圆角令牌", () => {
    const sq = buildTokens({ seed: "#6750A4", shape: "square" })
    const ro = buildTokens({ seed: "#6750A4", shape: "rounded" })
    const fu = buildTokens({ seed: "#6750A4", shape: "full" })
    expect(resolveToken(sq, "radius.lg")).toBe("10px")
    expect(resolveToken(ro, "radius.lg")).toBe("16px")
    expect(resolveToken(fu, "radius.lg")).toBe("24px")
  })

  it("明暗模式生成不同配色", () => {
    const dark = buildTokens({ seed: "#6750A4", dark: true })
    expect(dark.scheme.primary).not.toBe(bundle.scheme.primary)
    expect(dark.dark).toBe(true)
  })

  it("自定义字体族被写入令牌", () => {
    const custom = buildTokens({ seed: "#6750A4", fontFamily: "Inter, sans-serif" })
    expect(custom.tokens.find((t) => t.path === "font.family.sans")!.value).toBe("Inter, sans-serif")
  })
})

describe("tokens · DTCG 导出", () => {
  const dtcg = toDtcg(bundle)

  it("是合法 JSON 且可还原", () => {
    const parsed = JSON.parse(dtcg)
    expect(parsed.color.primary.$type).toBe("color")
    expect(parsed.color.primary.$value).toBe(bundle.scheme.primary)
    expect(parsed.color.primary.$description).toBeTruthy()
  })

  it("叶子节点都带 $type 与 $value", () => {
    const leaves = collectLeaves(JSON.parse(dtcg))
    expect(leaves.length).toBe(bundle.tokens.length)
    for (const leaf of leaves) {
      expect(leaf.$type).toBeTruthy()
      expect(leaf.$value).toBeTruthy()
    }
  })

  it("保留引用语法（语义层不解析为字面量）", () => {
    const parsed = JSON.parse(dtcg)
    expect(parsed.semantic.color.action.bg.$value).toBe("{color.primary}")
    expect(parsed.component.button.bg.$value).toBe("{semantic.color.action.bg}")
  })

  it("维度令牌带单位", () => {
    const parsed = JSON.parse(dtcg)
    expect(parsed.space["1"].$value).toBe("4px")
    expect(parsed.text.body.size.$value).toBe("16px")
    expect(parsed.motion.duration.medium.$value).toBe("220ms")
  })

  it("导出结果确定", () => {
    expect(toDtcg(buildTokens({ seed: "#6750A4" }))).toBe(dtcg)
    expect(toDtcg(buildTokens({ seed: "#6750A4" }))).not.toBe(toDtcg(buildTokens({ seed: "#6750A4", dark: true })))
  })
})

describe("tokens · 平台导出", () => {
  it("CSS 变量：保留下划线命名与引用链（引用转成 var()）", () => {
    const css = toCssVars(bundle)
    expect(css.startsWith(":root {")).toBe(true)
    expect(css).toContain("--color-primary: " + bundle.scheme.primary + ";")
    expect(css).toContain("--semantic-color-action-bg: var(--color-primary);")
    expect(css).toContain("--component-button-bg: var(--semantic-color-action-bg);")
    expect(css).toContain("--space-1: 4px;")
  })

  it("CSS 输出必须是合法 CSS：不残留 DTCG 花括号引用", () => {
    for (const out of [toCssVars(bundle), toTailwindTheme(bundle), toMiniProgramVars(bundle)]) {
      expect(out).not.toMatch(/:\s*\{[^}]+\};/)
    }
  })

  it("引用链的每一环都在同一份 CSS 中定义，可直接被浏览器解析", () => {
    const css = toCssVars(bundle)
    const defined = new Set([...css.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]))
    const used = [...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1])
    expect(used.length).toBeGreaterThan(0)
    for (const u of used) expect(defined.has(u), "未定义但被引用：" + u).toBe(true)
  })

  it("语义层引用原始层而不是把值拍平", () => {
    const css = toCssVars(bundle)
    const semantic = /--semantic-color-action-fg:\s*([^;]+);/.exec(css)!
    expect(semantic[1]).toBe("var(--color-on-primary)")
  })

  it("支持自定义选择器（深色模式覆盖）", () => {
    const css = toCssVars(buildTokens({ seed: "#6750A4", dark: true }), '[data-theme="dark"]')
    expect(css.startsWith('[data-theme="dark"] {')).toBe(true)
  })

  it("Tailwind v4 @theme 块使用正确的命名空间", () => {
    const tw = toTailwindTheme(bundle)
    expect(tw.trim().startsWith("@theme {")).toBe(true)
    expect(tw).toContain("--color-primary:")
    expect(tw).toContain("--spacing-1: 4px;")
    expect(tw).toContain("--radius-lg:")
    expect(tw).toContain("--text-body: ")
    expect(tw).toContain("--text-body--line-height:")
    expect(tw).toContain("--shadow-2:")
    expect(tw).toContain("--duration-medium: 220ms;")
    expect(tw).toContain("--ease-standard:")
    expect(tw).toContain("--font-sans:")
  })

  it("Tailwind 命名映射覆盖主要命名空间且不产生非法名", () => {
    expect(tailwindName("color.primary")).toBe("color-primary")
    expect(tailwindName("space.4")).toBe("spacing-4")
    expect(tailwindName("radius.xl")).toBe("radius-xl")
    expect(tailwindName("text.title.size")).toBe("text-title")
    expect(tailwindName("text.title.line")).toBe("text-title--line-height")
    expect(tailwindName("font.family.mono")).toBe("font-mono")
    expect(tailwindName("elevation.3")).toBe("shadow-3")
    expect(tailwindName("motion.duration.long")).toBe("duration-long")
    expect(tailwindName("semantic.color.action.bg")).toBe("color-action-bg")
    expect(tailwindName("semantic.color.action.subtle-bg")).toBe("color-action-subtle-bg")
    expect(tailwindName("component.button.bg")).toBe("button-bg")
    expect(tailwindName("no.such.token")).toBeNull()
    const tw = toTailwindTheme(bundle)
    for (const m of tw.matchAll(/--([\w-]+):/g)) expect(m[1]).toMatch(/^[a-z0-9-]+$/)
  })

  it("Kotlin ColorScheme 可按明暗切换构造器", () => {
    const light = toKotlinColorScheme(bundle)
    expect(light).toContain("val LightColorScheme = lightColorScheme(")
    expect(light).toContain("Color(0xFF")
    expect(light).toContain("onPrimaryContainer =")
    const dark = toKotlinColorScheme(buildTokens({ seed: "#6750A4", dark: true }))
    expect(dark).toContain("val DarkColorScheme = darkColorScheme(")
  })

  it("Swift 输出 Color 扩展", () => {
    const swift = toSwiftColorScheme(bundle)
    expect(swift.startsWith("extension Color {")).toBe(true)
    expect(swift).toContain("static let primary = Color(red:")
    expect(swift.trimEnd().endsWith("}")).toBe(true)
  })

  it("小程序 WXSS 只输出颜色与尺寸变量", () => {
    const wxss = toMiniProgramVars(bundle)
    expect(wxss.startsWith("page {")).toBe(true)
    expect(wxss).toContain("--color-primary:")
    expect(wxss).toContain("--space-1: 4px;")
    expect(wxss).not.toContain("--motion")
  })
})

describe("tokens · 调色方案一致性", () => {
  it("品牌种子决定主色相", () => {
    for (const seed of ["#FF385C", "#0066CC", "#0F9D58"]) {
      const b = buildTokens({ seed })
      const seedHue = hexToLch(seed)!.h
      const primaryHue = hexToLch(b.scheme.primary)!.h
      const diff = Math.min(Math.abs(seedHue - primaryHue), 360 - Math.abs(seedHue - primaryHue))
      expect(diff, seed).toBeLessThan(6)
    }
  })

  it("令牌数量与形状/明暗无关，保持稳定", () => {
    const variants = [
      buildTokens({ seed: "#6750A4" }),
      buildTokens({ seed: "#FF385C", dark: true }),
      buildTokens({ seed: "#0F9D58", shape: "square" }),
      buildTokens({ seed: "#000000", contrast: "high" }),
    ]
    for (const v of variants) expect(v.tokens.length).toBe(bundle.tokens.length)
  })
})

describe("tokens · 类型完整性", () => {
  it("每种令牌类型都有出现", () => {
    const types = new Set(bundle.tokens.map((t) => t.type))
    for (const t of ["color", "dimension", "fontFamily", "fontWeight", "number", "duration", "cubicBezier", "shadow"]) {
      expect(types.has(t as Token["type"]), t).toBe(true)
    }
  })
})

describe("tokens · 品牌语义色", () => {
  const BRAND = { primary: "#E4572E", bg: "#FFF8F2", ink: "#1B1B1B", radius: 20, font: "Poppins" }
  const seed = "#6750A4"

  it("无品牌时走原有推导结果（回归保护）", () => {
    const b = buildTokens({ seed })
    const primary = tokenMap(b)["color.primary"]!.value.toUpperCase()
    expect(primary).toBe(schemeFromSeed(seed, {}).primary.toUpperCase())
    expect(tokenMap(b)["font.family.sans"]!.value.startsWith("Roboto")).toBe(true)
  })

  it("带品牌时 color.primary 反映品牌主色", () => {
    const b = buildTokens({ seed, brand: BRAND })
    expect(tokenMap(b)["color.primary"]!.value.toLowerCase()).toBe("#e4572e")
  })

  it("带品牌时 surface / on-surface 反映品牌底色与墨色", () => {
    const b = buildTokens({ seed, brand: BRAND })
    expect(tokenMap(b)["color.surface"]!.value.toLowerCase()).toBe("#fff8f2")
    expect(tokenMap(b)["color.on-surface"]!.value.toLowerCase()).toBe("#1b1b1b")
  })

  it("品牌字体与圆角进入令牌", () => {
    const b = buildTokens({ seed, brand: BRAND })
    expect(tokenMap(b)["font.family.sans"]!.value).toContain("Poppins")
    expect(tokenMap(b)["radius.lg"]!.value).toBe("27px")
  })

  it("DTCG 导出里能读到品牌主色（大小写不敏感）", () => {
    const dtcg = toDtcg(buildTokens({ seed, brand: BRAND }))
    expect(dtcg.toLowerCase()).toContain("#e4572e")
    expect(dtcg.toLowerCase()).toContain("#fff8f2")
  })

  it("CSS 变量导出里能读到品牌主色", () => {
    const css = toCssVars(buildTokens({ seed, brand: BRAND }))
    expect(css.toLowerCase()).toContain("#e4572e")
    expect(css).toContain("--color-primary")
  })

  it("同一份 Doc 连续两次导出逐字节相同（确定性）", () => {
    const a = toDtcg(buildTokens({ seed, brand: BRAND }))
    const b = toDtcg(buildTokens({ seed, brand: BRAND }))
    expect(a).toBe(b)
    expect(toCssVars(buildTokens({ seed, brand: BRAND }))).toBe(
      toCssVars(buildTokens({ seed, brand: BRAND })),
    )
  })

  it("无品牌时 DTCG / CSS 输出与带品牌不同（品牌确实生效）", () => {
    expect(toDtcg(buildTokens({ seed }))).not.toBe(toDtcg(buildTokens({ seed, brand: BRAND })))
  })
})
