export type Locale = 'zh' | 'en'

export interface Bilingual {
  zh: string
  en: string
}

export type Mode = 'dark' | 'light'

export interface ThemeSpec {
  hue: number
  chroma: number
  accentHue: number
  accentChroma: number
  radius: number
  grain: number
  radiusScale: number
  fontDisplay: FontChoice
}

export type FontChoice = 'grotesk' | 'serif' | 'mono' | 'rounded'

export interface ThemePreset {
  id: string
  name: Bilingual
  blurb: Bilingual
  spec: ThemeSpec
}

export interface ThemeTokens {
  bg: string
  bgAlt: string
  surface: string
  surface2: string
  elevated: string
  border: string
  borderStrong: string
  fg: string
  muted: string
  subtle: string
  primary: string
  primaryFg: string
  primarySoft: string
  accent: string
  accentFg: string
  accentSoft: string
  ring: string
  success: string
  successFg: string
  warning: string
  warningFg: string
  danger: string
  dangerFg: string
  info: string
  infoFg: string
  overlay: string
  shadow: string
  grid: string
}

export const FONT_STACKS: Record<FontChoice, string> = {
  grotesk:
    "'Space Grotesk Variable', 'Inter Variable', ui-sans-serif, system-ui, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif",
  serif:
    "'Space Grotesk Variable', 'Songti SC', 'Noto Serif SC', 'Source Han Serif SC', Georgia, 'Times New Roman', serif",
  mono: "'JetBrains Mono Variable', ui-monospace, SFMono-Regular, Menlo, 'Cascadia Code', 'PingFang SC', 'Microsoft YaHei', monospace",
  rounded:
    "'Inter Variable', ui-rounded, 'SF Pro Rounded', 'Segoe UI Variable', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif",
}

export const SANS_STACK =
  "'Inter Variable', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif"