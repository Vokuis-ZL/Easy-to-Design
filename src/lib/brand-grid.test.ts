import { describe, expect, it, beforeEach } from "vitest"
import { BRANDS, BRAND_CATEGORIES } from "../brands"
import { BRAND_TPLS } from "../brand-templates"
import { brandGridRows, brandCatCounts, BRAND_GRID, resetBrandGrid, setBrandGridCat, setBrandGridQuery } from "./brand-grid"

const tplsOf = (b: { id: string }) => BRAND_TPLS.filter((t) => t.brandId === b.id)

beforeEach(() => resetBrandGrid())

describe("品牌网格 · 浏览状态放模块级（切 tab 不丢）", () => {
  it("复位后搜索词与分类回到默认", () => {
    setBrandGridQuery("dji")
    setBrandGridCat("devtool")
    resetBrandGrid()
    expect(BRAND_GRID.q).toBe("")
    expect(BRAND_GRID.cat).toBe("__all")
  })

  it("写入器只改自己那个字段", () => {
    setBrandGridQuery("vercel")
    setBrandGridCat("media")
    setBrandGridQuery("dji")
    expect(BRAND_GRID.q).toBe("dji")
    expect(BRAND_GRID.cat).toBe("media")
  })
})

describe("品牌网格 · 筛选", () => {
  it("默认（无搜索 + 全部分类）放出全部品牌", () => {
    const rows = brandGridRows(BRANDS, "", "__all", tplsOf)
    expect(rows).toHaveLength(BRANDS.length)
    expect(rows).toBe(BRANDS)
  })

  it("搜 dji 只命中 DJI 一张卡", () => {
    expect(brandGridRows(BRANDS, "dji", "__all", tplsOf).map((b) => b.id)).toEqual(["dji"])
  })

  it("大小写不敏感，搜品牌名也行", () => {
    expect(brandGridRows(BRANDS, "DJI", "__all", tplsOf).map((b) => b.id)).toEqual(["dji"])
    expect(brandGridRows(BRANDS, "Vercel", "__all", tplsOf).map((b) => b.id)).toEqual(["vercel"])
  })

  it("搜版式名也能落到那个品牌（版式跟着品牌走）", () => {
    const dji = BRAND_TPLS.find((t) => t.brandId === "dji")
    expect(dji).toBeTruthy()
    expect(brandGridRows(BRANDS, dji!.name, "__all", tplsOf).map((b) => b.id)).toEqual(["dji"])
  })

  it("搜不到就是空数组（面板据此显示「没有匹配」）", () => {
    expect(brandGridRows(BRANDS, "zzz-not-a-brand", "__all", tplsOf)).toEqual([])
  })

  it("分类筛选：结果全在该分类内，且是全集中的子集", () => {
    for (const c of BRAND_CATEGORIES) {
      const rows = brandGridRows(BRANDS, "", c.id, tplsOf)
      expect(rows.length, c.id).toBeGreaterThan(0)
      expect(rows.every((b) => b.category === c.id), c.id).toBe(true)
      expect(rows.length).toBeLessThanOrEqual(BRANDS.length)
    }
  })

  it("分类 + 搜索词叠加：先筛分类再搜词，两者都要满足", () => {
    const cat = BRAND_CATEGORIES[0].id
    const inCat = BRANDS.filter((b) => b.category === cat)
    const target = inCat[0]
    const rows = brandGridRows(BRANDS, target.name, cat, tplsOf)
    expect(rows.map((b) => b.id)).toContain(target.id)
    expect(rows.every((b) => b.category === cat)).toBe(true)
  })

  it("空搜索词引用相等，不做无谓拷贝", () => {
    expect(brandGridRows(BRANDS, "  ", "__all", tplsOf)).toBe(BRANDS)
  })
})

describe("品牌网格 · 分类计数", () => {
  it("__all 是总数，各分类之和等于总数（没有品牌漏归类）", () => {
    const counts = brandCatCounts(BRANDS, BRAND_CATEGORIES)
    expect(counts.__all).toBe(BRANDS.length)
    const sum = BRAND_CATEGORIES.reduce((n, c) => n + counts[c.id], 0)
    expect(sum).toBe(BRANDS.length)
  })

  it("每个品牌都落在 BRAND_CATEGORIES 声明过的分类里", () => {
    const ids = new Set(BRAND_CATEGORIES.map((c) => c.id))
    const orphan = BRANDS.filter((b) => !ids.has(b.category)).map((b) => b.id)
    expect(orphan).toEqual([])
  })
})