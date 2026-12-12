import { describe, expect, it } from "vitest"
import {
  DEFAULT_LOCALE,
  DICTS,
  LOCALES,
  LOCALE_KEY,
  LOCALE_META,
  detectLocale,
  extraKeys,
  interpolate,
  isLocale,
  loadLocale,
  localeParity,
  missingKeys,
  saveLocale,
  translate,
} from "./g11n"

describe("g11n · 词典完整性", () => {
  it("四语词典键集合 100% 一致", () => {
    for (const row of localeParity()) {
      expect(row.missing, row.locale + " missing").toEqual([])
      expect(row.extra, row.locale + " extra").toEqual([])
      expect(row.ok).toBe(true)
    }
  })

  it("参考语言中文键数 > 300", () => {
    expect(Object.keys(DICTS.zh).length).toBeGreaterThan(300)
  })

  it("missingKeys / extraKeys 对参考语言为空", () => {
    expect(missingKeys("zh")).toEqual([])
    expect(extraKeys("zh")).toEqual([])
    for (const l of LOCALES) {
      expect(LOCALE_META[l].label.length).toBeGreaterThan(0)
    }
  })
})

describe("g11n · 翻译与插值", () => {
  it("命中目标语言", () => {
    expect(translate("en", "app.copy")).toBe("Copy")
    expect(translate("ja", "app.copy")).toBe("コピー")
    expect(translate("ko", "app.copy")).toBe("복사")
    expect(translate("zh", "app.copy")).toBe("复制")
  })

  it("缺失键回退到中文，再回退到 key", () => {
    expect(translate("en", "__nope__")).toBe("__nope__")
  })

  it("插值替换具名占位符，缺失变量保留原样", () => {
    expect(interpolate("{n} selected", { n: 3 })).toBe("3 selected")
    expect(interpolate("{a}-{b}", { a: "x" })).toBe("x-{b}")
    expect(interpolate("plain")).toBe("plain")
  })
})

describe("g11n · 语言检测与持久化", () => {
  it("isLocale 判定", () => {
    expect(isLocale("en")).toBe(true)
    expect(isLocale("fr")).toBe(false)
    expect(isLocale(undefined)).toBe(false)
  })

  it("detectLocale 兼容带地区的语言标签", () => {
    expect(detectLocale({ language: "ja-JP" })).toBe("ja")
    expect(detectLocale({ language: "en-US", languages: ["en-US", "ko"] })).toBe("en")
    expect(detectLocale({ language: "fr-FR" })).toBe(DEFAULT_LOCALE)
    expect(detectLocale()).toBe(DEFAULT_LOCALE)
  })

  it("loadLocale / saveLocale 走存储", () => {
    const store: Record<string, string> = {}
    const storage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v } }
    expect(loadLocale(storage)).toBe(DEFAULT_LOCALE)
    expect(saveLocale(storage, "ko")).toBe(true)
    expect(store[LOCALE_KEY]).toBe("ko")
    expect(loadLocale(storage)).toBe("ko")
  })

  it("存储损坏时回退", () => {
    const storage = { getItem: () => "{", setItem: () => { throw new Error("quota") } }
    expect(loadLocale(storage as never)).toBe(DEFAULT_LOCALE)
    expect(saveLocale(storage as never, "en")).toBe(false)
  })
})
