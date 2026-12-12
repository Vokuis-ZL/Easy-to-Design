import { type Palette, type SchemeOptions, schemeFromSeed } from "./color"
import { paletteFor } from "./palette"
import { specOf } from "./spec"

export type TokenLayer = "primitive" | "semantic" | "component"

export type TokenType =
  | "color"
  | "dimension"
  | "fontFamily"
  | "fontWeight"
  | "number"
  | "duration"
  | "cubicBezier"
  | "shadow"

export interface Token {
  path: string
  type: TokenType
  layer: TokenLayer
  value: string
  ref?: string
  description?: string
}

export interface TokenBundle {
  tokens: Token[]
  scheme: Palette
  dark: boolean
  shape: "square" | "rounded" | "full"
}

export interface BuildTokenOptions extends SchemeOptions {
  seed: string
  shape?: "square" | "rounded" | "full"
  fontFamily?: string
  monoFamily?: string
  palette?: Palette
  /** 品牌：交给 paletteFor() 推导语义色，本文件不自己重算 */
  brand?: BrandLike | null
  /** preset 键：仅在有 brand/preset 时才走 paletteFor()，保证无品牌时行为与改动前逐字节一致 */
  preset?: string
}

/** 品牌最小契约：只依赖这三个色值 + 字体，ir.ts / palette.ts 都满足 */
export interface BrandLike {
  primary?: string
  bg?: string
  ink?: string
  font?: string
  radius?: number
}

const DEFAULT_SANS = "Roboto, system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif"

const SPACE = [4, 8, 12, 16, 24, 32, 48, 64]

const RADIUS_BY_SHAPE = {
  square: { none: 0, xs: 4, sm: 6, md: 8, lg: 10, xl: 14, full: 999 },
  rounded: { none: 0, xs: 4, sm: 8, md: 12, lg: 16, xl: 28, full: 999 },
  full: { none: 0, xs: 8, sm: 14, md: 20, lg: 24, xl: 40, full: 999 },
} as const

const TYPE_SCALE = [
  { key: "display", size: 45, line: 52, weight: 700, tracking: -0.5 },
  { key: "headline", size: 32, line: 40, weight: 700, tracking: -0.25 },
  { key: "title", size: 22, line: 28, weight: 600, tracking: 0 },
  { key: "body", size: 16, line: 24, weight: 400, tracking: 0.15 },
  { key: "label", size: 13, line: 18, weight: 500, tracking: 0.3 },
]

export type TextRole = (typeof TYPE_SCALE)[number]["key"]

export const TEXT_ROLES: TextRole[] = TYPE_SCALE.map((t) => t.key)

export function textScaleOf(role: TextRole) {
  return TYPE_SCALE.find((t) => t.key === role) || TYPE_SCALE[3]
}

export const colorRoleName = (path: string) =>
  path
    .replace(/^color\./, "")
    .split(/[.-]/)
    .map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)))
    .join("")

export function colorPathOf(hex: string, bundle?: TokenBundle): string | null {
  if (!bundle) return null
  const target = String(hex).toUpperCase()
  const hit = bundle.tokens.find(
    (t) => t.type === "color" && t.layer === "primitive" && t.value.toUpperCase() === target,
  )
  return hit ? hit.path : null
}

const ELEVATION = [
  "none",
  "0 1px 2px rgba(0,0,0,.18)",
  "0 2px 6px rgba(0,0,0,.20)",
  "0 6px 16px rgba(0,0,0,.24)",
  "0 12px 32px rgba(0,0,0,.28)",
]

const MOTION_DURATION = { short: 100, medium: 220, long: 420, extra: 640 }
const MOTION_EASING = {
  standard: "cubic-bezier(0.2, 0, 0, 1)",
  emphasized: "cubic-bezier(0.05, 0.7, 0.1, 1)",
  spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
}

const COLOR_ROLES: { path: string; key: keyof Palette; semantic: string; desc: string }[] = [
  { path: "color.primary", key: "primary", semantic: "action.bg", desc: "主操作背景" },
  { path: "color.on-primary", key: "onPrimary", semantic: "action.fg", desc: "主操作前景" },
  { path: "color.primary-container", key: "primaryContainer", semantic: "action.subtle-bg", desc: "主操作浅底" },
  { path: "color.on-primary-container", key: "onPrimaryContainer", semantic: "action.subtle-fg", desc: "主操作浅底前景" },
  { path: "color.secondary-container", key: "secondaryContainer", semantic: "neutral.subtle-bg", desc: "次级容器" },
  { path: "color.on-secondary-container", key: "onSecondaryContainer", semantic: "neutral.subtle-fg", desc: "次级容器前景" },
  { path: "color.tertiary-container", key: "tertiaryContainer", semantic: "accent.subtle-bg", desc: "强调容器" },
  { path: "color.on-tertiary-container", key: "onTertiaryContainer", semantic: "accent.subtle-fg", desc: "强调容器前景" },
  { path: "color.surface", key: "surface", semantic: "bg.canvas", desc: "画布底色" },
  { path: "color.surface-container-low", key: "surfaceContainerLow", semantic: "bg.raised.1", desc: "抬升面 1" },
  { path: "color.surface-container", key: "surfaceContainer", semantic: "bg.raised.2", desc: "抬升面 2" },
  { path: "color.surface-container-high", key: "surfaceContainerHigh", semantic: "bg.raised.3", desc: "抬升面 3" },
  { path: "color.surface-container-highest", key: "surfaceContainerHighest", semantic: "bg.raised.4", desc: "抬升面 4" },
  { path: "color.on-surface", key: "onSurface", semantic: "fg.default", desc: "正文前景" },
  { path: "color.on-surface-variant", key: "onSurfaceVariant", semantic: "fg.muted", desc: "次要前景" },
  { path: "color.outline", key: "outline", semantic: "border.strong", desc: "强描边" },
  { path: "color.outline-variant", key: "outlineVariant", semantic: "border.default", desc: "默认描边" },
  { path: "color.inverse-surface", key: "inverseSurface", semantic: "bg.inverse", desc: "反色面" },
  { path: "color.inverse-on-surface", key: "inverseOnSurface", semantic: "fg.inverse", desc: "反色前景" },
  { path: "color.error", key: "error", semantic: "danger.bg", desc: "危险色" },
  { path: "color.on-error", key: "onError", semantic: "danger.fg", desc: "危险色前景" },
]

export function buildTokens(opts: BuildTokenOptions): TokenBundle {
  const shape = opts.shape || "rounded"
  const dark = !!opts.dark
  // 无 palette 且无 brand/preset 时走原来的 schemeFromSeed，保证历史输出逐字节不变
  const scheme = opts.palette
    ? opts.palette
    : opts.brand || opts.preset
      ? paletteFor({
          preset: opts.preset || "",
          dark,
          contrast: opts.contrast,
          brand: opts.brand
            ? { primary: opts.brand.primary || "", bg: opts.brand.bg || "", ink: opts.brand.ink || "", radius: opts.brand.radius || 0, font: opts.brand.font || "" }
            : undefined,
        })
      : schemeFromSeed(opts.seed, opts)
  const tokens: Token[] = []

  // 品牌语义色：color.primary / color.surface / color.on-surface 反映品牌而非文档 preset
  const brand = opts.brand || null

  const push = (t: Token) => tokens.push(t)

  for (const role of COLOR_ROLES) {
    push({ path: role.path, type: "color", layer: "primitive", value: scheme[role.key], description: role.desc })
  }

  SPACE.forEach((v, i) => {
    push({ path: "space." + (i + 1), type: "dimension", layer: "primitive", value: v + "px", description: `间距 ${v}dp` })
  })

  const BUTTON_H = specOf("button").h
  push({
    path: "size.button",
    type: "dimension",
    layer: "primitive",
    value: BUTTON_H + "px",
    description: `按钮高度 ${BUTTON_H}dp（与 spec.ts button 默认高度同源）`,
  })

  // 品牌圆角：按 brand.radius 相对 12dp 基准缩放整条圆角阶梯（无品牌时逐字节不变）
  const base = RADIUS_BY_SHAPE[shape]
  const k = brand && typeof brand.radius === "number" && brand.radius > 0 ? brand.radius / 12 : 1
  for (const [key, v] of Object.entries(base)) {
    const val = key === "full" || key === "none" ? v : Math.round(v * k)
    push({
      path: "radius." + key,
      type: "dimension",
      layer: "primitive",
      value: val + "px",
      description: `圆角 ${val}dp`,
    })
  }

  push({
    path: "font.family.sans",
    type: "fontFamily",
    layer: "primitive",
    value: opts.fontFamily || (brand && brand.font ? brand.font + ",system-ui,sans-serif" : DEFAULT_SANS),
  })
  push({
    path: "font.family.mono",
    type: "fontFamily",
    layer: "primitive",
    value: opts.monoFamily || "ui-monospace, Consolas, 'SFMono-Regular', monospace",
  })

  for (const t of TYPE_SCALE) {
    push({ path: `text.${t.key}.size`, type: "dimension", layer: "primitive", value: t.size + "px" })
    push({ path: `text.${t.key}.line`, type: "dimension", layer: "primitive", value: t.line + "px" })
    push({ path: `text.${t.key}.weight`, type: "fontWeight", layer: "primitive", value: String(t.weight) })
    push({ path: `text.${t.key}.tracking`, type: "number", layer: "primitive", value: String(t.tracking) })
  }

  ELEVATION.forEach((v, i) => {
    push({ path: "elevation." + i, type: "shadow", layer: "primitive", value: v })
  })

  for (const [k, v] of Object.entries(MOTION_DURATION)) {
    push({ path: "motion.duration." + k, type: "duration", layer: "primitive", value: v + "ms" })
  }
  for (const [k, v] of Object.entries(MOTION_EASING)) {
    push({ path: "motion.easing." + k, type: "cubicBezier", layer: "primitive", value: v })
  }

  for (const role of COLOR_ROLES) {
    push({
      path: "semantic.color." + role.semantic,
      type: "color",
      layer: "semantic",
      value: "{" + role.path + "}",
      ref: role.path,
      description: role.desc,
    })
  }

  const SEMANTIC_SPACE: [string, number][] = [
    ["gutter", 4],
    ["page", 4],
    ["inline", 3],
    ["stack", 3],
    ["section", 5],
  ]
  for (const [k, level] of SEMANTIC_SPACE) {
    push({
      path: "semantic.space." + k,
      type: "dimension",
      layer: "semantic",
      value: "{space." + level + "}",
      ref: "space." + level,
    })
  }

  push({ path: "semantic.radius.control", type: "dimension", layer: "semantic", value: "{radius.lg}", ref: "radius.lg" })
  push({ path: "semantic.radius.container", type: "dimension", layer: "semantic", value: "{radius.xl}", ref: "radius.xl" })

  const COMPONENT_TOKENS: [string, string, TokenType][] = [
    ["button.bg", "semantic.color.action.bg", "color"],
    ["button.fg", "semantic.color.action.fg", "color"],
    ["button.height", "size.button", "dimension"],
    ["button.padding", "semantic.space.inline", "dimension"],
    ["button.radius", "semantic.radius.control", "dimension"],
    ["card.bg", "semantic.color.bg.raised.4", "color"],
    ["card.fg", "semantic.color.fg.default", "color"],
    ["card.padding", "semantic.space.inline", "dimension"],
    ["card.radius", "semantic.radius.container", "dimension"],
    ["card.elevation", "elevation.2", "shadow"],
    ["field.bg", "semantic.color.bg.raised.4", "color"],
    ["field.fg", "semantic.color.fg.muted", "color"],
    ["field.radius", "semantic.radius.control", "dimension"],
    ["bar.bg", "semantic.color.bg.raised.2", "color"],
    ["bar.fg", "semantic.color.fg.default", "color"],
    ["bar.elevation", "elevation.1", "shadow"],
    ["nav.indicator.bg", "semantic.color.neutral.subtle-bg", "color"],
    ["nav.indicator.fg", "semantic.color.neutral.subtle-fg", "color"],
    ["dialog.bg", "semantic.color.bg.raised.3", "color"],
    ["snack.bg", "semantic.color.bg.inverse", "color"],
    ["snack.fg", "semantic.color.fg.inverse", "color"],
  ]
  for (const [path, ref, type] of COMPONENT_TOKENS) {
    push({ path: "component." + path, type, layer: "component", value: "{" + ref + "}", ref })
  }

  return { tokens, scheme, dark, shape }
}

export function tokenMap(bundle: TokenBundle): Record<string, Token> {
  const m: Record<string, Token> = {}
  for (const t of bundle.tokens) m[t.path] = t
  return m
}

export function tokenPathConflicts(bundle: TokenBundle): string[] {
  const paths = bundle.tokens.map((t) => t.path)
  const set = new Set(paths)
  const conflicts: string[] = []
  for (const p of paths) {
    const parts = p.split(".")
    for (let i = 1; i < parts.length; i++) {
      const prefix = parts.slice(0, i).join(".")
      if (set.has(prefix)) conflicts.push(p + " 与 " + prefix + " 同在树上冲突")
    }
  }
  return conflicts
}

export function resolveToken(bundle: TokenBundle, path: string, depth = 0): string {
  if (depth > 12) return ""
  const t = tokenMap(bundle)[path]
  if (!t) return ""
  const m = /^\{(.+)\}$/.exec(t.value)
  if (!m) return t.value
  return resolveToken(bundle, m[1], depth + 1)
}

function nest(tokens: Token[]): Record<string, unknown> {
  const root: Record<string, unknown> = {}
  for (const t of tokens) {
    const parts = t.path.split(".")
    let cur: Record<string, unknown> = root
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i]
      if (typeof cur[k] !== "object" || cur[k] === null) cur[k] = {}
      cur = cur[k] as Record<string, unknown>
    }
    const leaf: Record<string, unknown> = { $type: t.type, $value: t.value }
    if (t.description) leaf.$description = t.description
    cur[parts[parts.length - 1]] = leaf
  }
  return root
}

export function toDtcg(bundle: TokenBundle): string {
  const conflicts = tokenPathConflicts(bundle)
  if (conflicts.length) throw new Error("令牌路径存在父子冲突，无法导出为嵌套结构：" + conflicts.join("；"))
  const payload = nest(bundle.tokens)
  return JSON.stringify(payload, null, 2)
}

const cssName = (path: string) => "--" + path.replace(/\./g, "-")

export const cssVarRef = (path: string) => "var(" + cssName(path) + ")"

export function cssValueOf(token: Token): string {
  const m = /^\{(.+)\}$/.exec(token.value)
  return m ? cssVarRef(m[1]) : token.value
}

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()

const TW_NAMESPACES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^color\.(.+)$/, (m) => "color-" + m[1].replace(/\./g, "-")],
  [/^space\.(.+)$/, (m) => "spacing-" + m[1]],
  [/^radius\.(.+)$/, (m) => "radius-" + m[1]],
  [/^font\.family\.(.+)$/, (m) => "font-" + m[1]],
  [/^font\.weight\.(.+)$/, (m) => "font-weight-" + m[1]],
  [/^text\.(.+)\.size$/, (m) => "text-" + m[1]],
  [/^text\.(.+)\.line$/, (m) => "text-" + m[1] + "--line-height"],
  [/^text\.(.+)\.weight$/, (m) => "font-weight-" + m[1]],
  [/^text\.(.+)\.tracking$/, (m) => "tracking-" + m[1]],
  [/^elevation\.(.+)$/, (m) => "shadow-" + m[1]],
  [/^motion\.duration\.(.+)$/, (m) => "duration-" + m[1]],
  [/^motion\.easing\.(.+)$/, (m) => "ease-" + m[1]],
  [/^semantic\.(.+)$/, (m) => m[1].replace(/\./g, "-")],
  [/^component\.(.+)$/, (m) => m[1].replace(/\./g, "-")],
]

export function tailwindName(path: string): string | null {
  for (const [re, fn] of TW_NAMESPACES) {
    const m = re.exec(path)
    if (m) return kebab(fn(m))
  }
  return null
}

export function toCssVars(bundle: TokenBundle, selector = ":root"): string {
  const lines = bundle.tokens.map((t) => `  ${cssName(t.path)}: ${cssValueOf(t)};`)
  return `${selector} {\n${lines.join("\n")}\n}`
}

export function toTailwindTheme(bundle: TokenBundle): string {
  const lines: string[] = []
  for (const t of bundle.tokens) {
    const name = tailwindName(t.path)
    if (!name) continue
    lines.push(`  --${name}: ${cssValueOf(t)};`)
  }
  return `@theme {\n${lines.join("\n")}\n}`
}

export function toKotlinColorScheme(bundle: TokenBundle): string {
  const hex = (h: string) => "0xFF" + h.replace("#", "").toUpperCase()
  const roles = COLOR_ROLES.map((r) => `    ${colorRoleName(r.path)} = Color(${hex(bundle.scheme[r.key])}),`)
  return [
    `val ${bundle.dark ? "Dark" : "Light"}ColorScheme = ${bundle.dark ? "darkColorScheme" : "lightColorScheme"}(`,
    ...roles,
    ")",
  ].join("\n")
}

export function toSwiftColorScheme(bundle: TokenBundle): string {
  const rgb = (h: string) => {
    const v = h.replace("#", "")
    return [0, 2, 4].map((i) => (parseInt(v.slice(i, i + 2), 16) / 255).toFixed(4))
  }
  const lines = COLOR_ROLES.map((r) => {
    const [red, green, blue] = rgb(bundle.scheme[r.key])
    return `    static let ${colorRoleName(r.path)} = Color(red: ${red}, green: ${green}, blue: ${blue})`
  })
  return ["extension Color {", ...lines, "}"].join("\n")
}

export function toMiniProgramVars(bundle: TokenBundle): string {
  const lines = bundle.tokens
    .filter((t) => t.type === "color" || t.type === "dimension")
    .map((t) => `  ${cssName(t.path)}: ${cssValueOf(t)};`)
  return `page {\n${lines.join("\n")}\n}`
}
