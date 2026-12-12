import { describe, expect, it } from "vitest"
import { DICTS, LOCALES, translate, type Locale } from "./g11n"
import { DEVICES, ICON_CATS, ANIMS } from "../data"
import { TPLS } from "../templates"
import { TAG_RULES } from "./galaxy-index"
import { TPL_CAT_ORDER, tplCatKey } from "./tpl-group"
import { ANIM_GROUPS } from "./anim"
import { PALETTE_SPECS, iconCatKey } from "./spec"
import { compCode, exportIndex, kindLabel, pageCode } from "../codegen"
import { comp, doc, page } from "../test/factory"

const CJK = /[\u3000-\u9fff\uf900-\ufaff]/

const keysFor = (locale: Locale, keys: string[]) => {
  const missing = keys.filter((k) => !DICTS[locale][k] || DICTS[locale][k] === k)
  return missing
}

describe("l10n · 词典覆盖所有数据驱动标签", () => {
  it("设备名（DEVICES.labelKey）四语齐全", () => {
    for (const l of LOCALES) expect(keysFor(l, DEVICES.map((d) => d.labelKey)), l).toEqual([])
  })

  it("模板名 / 描述（tpl.<id>.name|desc）四语齐全", () => {
    const keys = TPLS.flatMap((tp) => {
      const short = tp.id.replace(/^t-/, "")
      return ["tpl." + short + ".name", "tpl." + short + ".desc"]
    })
    expect(keys.length).toBe(TPLS.length * 2)
    for (const l of LOCALES) expect(keysFor(l, keys), l).toEqual([])
  })

  it("模板用途分组键（library.tplcat.*）四语齐全", () => {
    const keys = TPL_CAT_ORDER.map(tplCatKey)
    expect(keys).toHaveLength(5)
    for (const l of LOCALES) expect(keysFor(l, keys), l).toEqual([])
  })

  it("素材标签键（tag.*）四语齐全", () => {
    const keys = [...TAG_RULES.map((r) => r.key), "tag.network"]
    for (const l of LOCALES) expect(keysFor(l, keys), l).toEqual([])
  })

  it("图标分类、动效分组、动效名四语齐全", () => {
    const keys = [
      ...ICON_CATS.map(iconCatKey),
      ...ANIM_GROUPS.map((g) => "animGroup." + g.key),
      ...ANIMS.map((a) => "anim." + a.id),
    ]
    for (const l of LOCALES) expect(keysFor(l, keys), l).toEqual([])
  })
})

describe("l10n · 导出代码注释随语言切换", () => {
  it("英文翻译器下，组件代码注释不含中文", () => {
    const en = (k: string, vars?: Record<string, string | number>) => translate("en", k, vars)
    for (const s of PALETTE_SPECS) {
      const code = compCode(comp(s.kind, { text: "Label", link: "p2", note: "go", htmlId: "asset" }), "glass", en)
      expect(code, s.kind).not.toMatch(CJK)
      expect(code).toContain("// Component:")
    }
  })

  it("英文翻译器下，页面代码与导航页不含中文", () => {
    const en = (k: string, vars?: Record<string, string | number>) => translate("en", k, vars)
    const p = page({ id: "page1", name: "Home", comps: [comp("button", { text: "Save" }), comp("card", { text: "Card" })] })
    const pageOut = pageCode(p, "glass", en)
    const comments = pageOut.split("\n").filter((l) => l.trim().startsWith("//"))
    expect(comments.length).toBeGreaterThan(2)
    expect(comments.join("\n")).not.toMatch(CJK)
    expect(exportIndex(doc({ pages: [p] }), en)).not.toMatch(CJK)
  })

  it("默认（不传翻译器）保持中文，向后兼容", () => {
    const code = compCode(comp("button", { text: "保存" }), "glass")
    expect(code).toContain("// 组件类型：button")
    expect(code).toContain("保存")
  })

  it("kindLabel 走词典，未知 kind 回退标识符", () => {
    const en = (k: string, vars?: Record<string, string | number>) => translate("en", k, vars)
    expect(kindLabel("appbar", en)).toBe("App bar")
    expect(kindLabel("appbar")).toBe("顶栏")
    expect(kindLabel("weird")).toBe("weird")
  })
})
