import { buildThemeTokens, tokensToCssVariables } from './tokens'
import { THEME_PRESETS } from './presets'
import type { Mode, ThemePreset, ThemeSpec } from './types'

const STORAGE_KEY = 'easy-to-find:preferences'
// The product was renamed, and this key carries the product name. Read the old key
// as a fallback so a returning visitor keeps their theme, density and locale instead
// of silently getting defaults back.
const LEGACY_STORAGE_KEY = 'motion-atlas:preferences'

export interface Preferences {
  locale: 'zh' | 'en'
  mode: Mode
  themeId: string
  customSpec: ThemeSpec | null
  density: 'comfortable' | 'compact'
  motionPaused: boolean
  reduceMotion: boolean
}

export const DEFAULT_PREFERENCES: Preferences = {
  locale: 'zh',
  mode: 'dark',
  themeId: 'obsidian',
  customSpec: null,
  density: 'comfortable',
  motionPaused: false,
  reduceMotion: false,
}

const SPEC_KEYS: (keyof ThemeSpec)[] = [
  'hue',
  'chroma',
  'accentHue',
  'accentChroma',
  'radius',
  'grain',
  'radiusScale',
  'fontDisplay',
]

function isSpec(value: unknown): value is ThemeSpec {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return SPEC_KEYS.every((key) => {
    const item = record[key]
    if (key === 'fontDisplay') {
      return item === 'grotesk' || item === 'serif' || item === 'mono' || item === 'rounded'
    }
    return typeof item === 'number' && Number.isFinite(item)
  })
}

function systemPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function basePreferences(): Preferences {
  return { ...DEFAULT_PREFERENCES, reduceMotion: systemPrefersReducedMotion() }
}

export function loadPreferences(): Preferences {
  if (typeof localStorage === 'undefined') return basePreferences()
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return basePreferences()
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return basePreferences()
    const record = parsed as Record<string, unknown>
    const next: Preferences = basePreferences()
    if (record.locale === 'zh' || record.locale === 'en') next.locale = record.locale
    if (record.mode === 'dark' || record.mode === 'light') next.mode = record.mode
    if (typeof record.themeId === 'string') next.themeId = record.themeId
    if (record.density === 'compact' || record.density === 'comfortable') {
      next.density = record.density
    }
    if (typeof record.motionPaused === 'boolean') next.motionPaused = record.motionPaused
    if (typeof record.reduceMotion === 'boolean') next.reduceMotion = record.reduceMotion
    if (isSpec(record.customSpec)) next.customSpec = record.customSpec
    return next
  } catch {
    return basePreferences()
  }
}

export function savePreferences(preferences: Preferences): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
  } catch {
    return
  }
}

export function resolveTheme(
  preferences: Preferences,
): { preset: ThemePreset; spec: ThemeSpec; id: string } {
  if (preferences.customSpec) {
    return {
      preset: CUSTOM_PRESET,
      spec: preferences.customSpec,
      id: preferences.themeId || 'custom',
    }
  }
  const preset =
    THEME_PRESETS.find((item) => item.id === preferences.themeId) ?? THEME_PRESETS[0]
  return { preset, spec: preset.spec, id: preset.id }
}

export const CUSTOM_PRESET: ThemePreset = {
  id: 'custom',
  name: { zh: '自定义', en: 'Custom' },
  blurb: { zh: '由生成器实时生成的主题', en: 'Live theme produced by the generator' },
  spec: { ...THEME_PRESETS[0].spec },
}

export function applyTheme(preferences: Preferences): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const { spec, id } = resolveTheme(preferences)
  const tokens = buildThemeTokens(spec, preferences.mode)
  const vars = tokensToCssVariables(tokens, spec)
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value)
  root.dataset.mode = preferences.mode
  root.dataset.theme = id
  root.dataset.density = preferences.density
  root.lang = preferences.locale === 'en' ? 'en' : 'zh-CN'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', tokens.bg)
}