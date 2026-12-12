import { mixHex, oklchToHex, withAlpha } from '../color'
import { FONT_STACKS, SANS_STACK } from './types'
import type { Mode, ThemeSpec, ThemeTokens } from './types'

interface Ramp {
  bg: number
  bgAlt: number
  surface: number
  surface2: number
  elevated: number
  border: number
  borderStrong: number
  fg: number
  muted: number
  subtle: number
  primary: number
  primaryFg: number
  primarySoft: number
  accent: number
  accentFg: number
  accentSoft: number
  overlayAlpha: number
  shadowAlpha: number
  gridAlpha: number
  neutralScale: number
}

const RAMPS: Record<Mode, Ramp> = {
  dark: {
    bg: 0,
    bgAlt: 0.055,
    surface: 0.1,
    surface2: 0.145,
    elevated: 0.19,
    border: 0.23,
    borderStrong: 0.5,
    fg: 0.975,
    muted: 0.72,
    subtle: 0.6,
    primary: 0.8,
    primaryFg: 0.14,
    primarySoft: 0.22,
    accent: 0.8,
    accentFg: 0.14,
    accentSoft: 0.22,
    overlayAlpha: 0.72,
    shadowAlpha: 0.62,
    gridAlpha: 0.055,
    neutralScale: 0.22,
  },
  light: {
    bg: 0.985,
    bgAlt: 0.955,
    surface: 1,
    surface2: 0.962,
    elevated: 1,
    border: 0.902,
    borderStrong: 0.62,
    fg: 0.205,
    muted: 0.475,
    subtle: 0.53,
    primary: 0.51,
    primaryFg: 0.99,
    primarySoft: 0.955,
    accent: 0.51,
    accentFg: 0.99,
    accentSoft: 0.955,
    overlayAlpha: 0.4,
    shadowAlpha: 0.13,
    gridAlpha: 0.045,
    neutralScale: 1,
  },
}

const STATUS_HUES = {
  success: 150,
  warning: 75,
  danger: 25,
  info: 235,
} as const

export function buildThemeTokens(spec: ThemeSpec, mode: Mode): ThemeTokens {
  const ramp = RAMPS[mode]
  const isDark = mode === 'dark'
  const neutral = (lightness: number, chromaBoost = 0): string =>
    oklchToHex({
      l: lightness,
      c: spec.chroma * chromaBoost * ramp.neutralScale,
      h: spec.hue,
    })

  const statusChroma = isDark ? 0.13 : 0.15
  const bg = neutral(ramp.bg)
  const bgAlt = neutral(ramp.bgAlt)
  const surface = neutral(ramp.surface, 0.5)
  const surface2 = neutral(ramp.surface2, 0.5)
  const elevated = neutral(ramp.elevated, 0.4)
  const border = neutral(ramp.border, 0.7)
  const borderStrong = neutral(ramp.borderStrong, 0.9)
  const fg = neutral(ramp.fg, 0.12)
  const muted = neutral(ramp.muted, 0.4)
  const subtle = neutral(ramp.subtle, 0.6)

  const primary = oklchToHex({ l: ramp.primary, c: spec.chroma * 1.85, h: spec.hue })
  const primaryFg = isDark
    ? oklchToHex({ l: ramp.primaryFg, c: spec.chroma * 0.6, h: spec.hue })
    : oklchToHex({ l: ramp.primaryFg, c: 0.02, h: spec.hue })
  const primarySoft = isDark
    ? oklchToHex({ l: ramp.primarySoft, c: spec.chroma * 1.1, h: spec.hue })
    : oklchToHex({ l: ramp.primarySoft, c: spec.chroma * 0.75, h: spec.hue })

  const accent = oklchToHex({ l: ramp.accent, c: spec.accentChroma * 1.7, h: spec.accentHue })
  const accentFg = isDark
    ? oklchToHex({ l: 0.17, c: spec.accentChroma * 0.5, h: spec.accentHue })
    : oklchToHex({ l: 0.99, c: 0.02, h: spec.accentHue })
  const accentSoft = isDark
    ? oklchToHex({ l: ramp.accentSoft, c: spec.accentChroma * 1, h: spec.accentHue })
    : oklchToHex({ l: ramp.accentSoft, c: spec.accentChroma * 0.7, h: spec.accentHue })

  const ring = oklchToHex({ l: isDark ? 0.68 : 0.58, c: spec.chroma * 1.5, h: spec.hue })

  const status = (hue: number): { base: string; fg: string } => {
    const base = oklchToHex({
      l: isDark ? ramp.primary + 0.02 : ramp.primary - 0.04,
      c: statusChroma,
      h: hue,
    })
    const fgColor = isDark
      ? oklchToHex({ l: 0.16, c: statusChroma * 0.4, h: hue })
      : oklchToHex({ l: 0.99, c: 0.02, h: hue })
    return { base, fg: fgColor }
  }

  const success = status(STATUS_HUES.success)
  const warning = status(STATUS_HUES.warning)
  const danger = status(STATUS_HUES.danger)
  const info = status(STATUS_HUES.info)

  return {
    bg,
    bgAlt,
    surface,
    surface2,
    elevated,
    border,
    borderStrong,
    fg,
    muted,
    subtle,
    primary,
    primaryFg,
    primarySoft,
    accent,
    accentFg,
    accentSoft,
    ring,
    success: success.base,
    successFg: success.fg,
    warning: warning.base,
    warningFg: warning.fg,
    danger: danger.base,
    dangerFg: danger.fg,
    info: info.base,
    infoFg: info.fg,
    overlay: withAlpha(isDark ? '#000000' : '#101010', ramp.overlayAlpha),
    shadow: withAlpha(isDark ? '#000000' : mixHex('#101010', bg, 0.2), ramp.shadowAlpha),
    grid: withAlpha(fg, ramp.gridAlpha),
  }
}

export const TOKEN_TO_CSS_VAR: Record<keyof ThemeTokens, string> = {
  bg: '--atlas-bg',
  bgAlt: '--atlas-bg-alt',
  surface: '--atlas-surface',
  surface2: '--atlas-surface-2',
  elevated: '--atlas-elevated',
  border: '--atlas-border',
  borderStrong: '--atlas-border-strong',
  fg: '--atlas-fg',
  muted: '--atlas-muted',
  subtle: '--atlas-subtle',
  primary: '--atlas-primary',
  primaryFg: '--atlas-primary-fg',
  primarySoft: '--atlas-primary-soft',
  accent: '--atlas-accent',
  accentFg: '--atlas-accent-fg',
  accentSoft: '--atlas-accent-soft',
  ring: '--atlas-ring',
  success: '--atlas-success',
  successFg: '--atlas-success-fg',
  warning: '--atlas-warning',
  warningFg: '--atlas-warning-fg',
  danger: '--atlas-danger',
  dangerFg: '--atlas-danger-fg',
  info: '--atlas-info',
  infoFg: '--atlas-info-fg',
  overlay: '--atlas-overlay',
  shadow: '--atlas-shadow',
  grid: '--atlas-grid',
}

export function tokensToCssVariables(tokens: ThemeTokens, spec: ThemeSpec): Record<string, string> {
  const entries = Object.entries(tokens) as [keyof ThemeTokens, string][]
  const vars: Record<string, string> = {}
  for (const [key, value] of entries) vars[TOKEN_TO_CSS_VAR[key]] = value
  const radius = spec.radius * spec.radiusScale
  vars['--atlas-radius'] = `${radius.toFixed(2)}px`
  vars['--atlas-radius-sm'] = `${Math.max(0, radius * 0.5).toFixed(2)}px`
  vars['--atlas-radius-lg'] = `${(radius * 1.6).toFixed(2)}px`
  vars['--atlas-radius-pill'] = `${(radius * 3).toFixed(2)}px`
  vars['--atlas-grain'] = String(spec.grain)
  vars['--atlas-font-sans'] = SANS_STACK
  vars['--atlas-font-display'] = FONT_STACKS[spec.fontDisplay]
  vars['--atlas-font-mono'] = FONT_STACKS.mono
  return vars
}

export function buildCssRule(tokens: ThemeTokens, spec: ThemeSpec, selector: string): string {
  const vars = tokensToCssVariables(tokens, spec)
  const body = Object.entries(vars)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n')
  return `${selector} {\n${body}\n}`
}