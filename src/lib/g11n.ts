import zh from "../locales/zh"
import en from "../locales/en"
import ja from "../locales/ja"
import ko from "../locales/ko"

export type Dict = Record<string, string>
export type Locale = "zh" | "en" | "ja" | "ko"

export const LOCALES: Locale[] = ["zh", "en", "ja", "ko"]

export const DEFAULT_LOCALE: Locale = "zh"

export const LOCALE_META: Record<Locale, { label: string; htmlLang: string; bcp47: string }> = {
  zh: { label: "中文", htmlLang: "zh-CN", bcp47: "zh-CN" },
  en: { label: "English", htmlLang: "en", bcp47: "en-US" },
  ja: { label: "日本語", htmlLang: "ja", bcp47: "ja-JP" },
  ko: { label: "한국어", htmlLang: "ko", bcp47: "ko-KR" },
}

export const DICTS: Record<Locale, Dict> = { zh, en, ja, ko }

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as string[]).includes(v)

export function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m))
}

/**
 * 翻译：目标语言缺失时回退到中文，再回退到 key 本身。
 * 空字符串视为「有意的空文案」，不参与回退。
 */
export function translate(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  const dict = DICTS[locale] || DICTS[DEFAULT_LOCALE]
  const hit = dict[key]
  if (hit !== undefined) return interpolate(hit, vars)
  const fallback = DICTS[DEFAULT_LOCALE][key]
  if (fallback !== undefined) return interpolate(fallback, vars)
  return key
}

export const REFERENCE_LOCALE: Locale = "zh"

export function dictKeys(locale: Locale): string[] {
  return Object.keys(DICTS[locale]).sort()
}

/** 相对参考语言（中文）缺失的键 */
export function missingKeys(locale: Locale): string[] {
  return dictKeys(REFERENCE_LOCALE).filter((k) => !(k in DICTS[locale]))
}

/** 相对参考语言多出的键 */
export function extraKeys(locale: Locale): string[] {
  return dictKeys(locale).filter((k) => !(k in DICTS[REFERENCE_LOCALE]))
}

export function localeParity(): { locale: Locale; missing: string[]; extra: string[]; ok: boolean }[] {
  return LOCALES.map((l) => {
    const missing = missingKeys(l)
    const extra = extraKeys(l)
    return { locale: l, missing, extra, ok: missing.length === 0 && extra.length === 0 }
  })
}

export const LOCALE_KEY = "easy-to-design-locale-v1"

export interface LocaleStorage {
  getItem: (k: string) => string | null
  setItem: (k: string, v: string) => void
}

export function detectLocale(nav?: { language?: string; languages?: readonly string[] }): Locale {
  const candidates = [nav?.language, ...(nav?.languages || [])].filter(Boolean) as string[]
  for (const c of candidates) {
    if (isLocale(c)) return c
    const pre = String(c).toLowerCase().slice(0, 2)
    if (isLocale(pre)) return pre
  }
  return DEFAULT_LOCALE
}

export function loadLocale(storage?: LocaleStorage | null, nav?: { language?: string }): Locale {
  try {
    const raw = storage?.getItem(LOCALE_KEY)
    if (isLocale(raw)) return raw
  } catch {
    void 0
  }
  return detectLocale(nav)
}

export function saveLocale(storage: LocaleStorage | null | undefined, locale: Locale): boolean {
  try {
    storage?.setItem(LOCALE_KEY, locale)
    return true
  } catch {
    return false
  }
}
