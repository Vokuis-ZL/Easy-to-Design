import { describe, expect, it } from "vitest"
import { BRANDS } from "../brands"
import { BRAND_TPLS } from "../brand-templates"
import { brandMatchesQuery, filterBrands, KEEP, resetLibView, sortBrands } from "./libview"

/** 品牌 tab 的行：品牌 + 它自己的版式 */
const rows = BRANDS.map((b) => ({ b, tpls: BRAND_TPLS.filter((t) => t.brandId === b.id) }))

describe("灵感库 · 浏览状态复位", () => {
  it("resetLibView 复位后 tab / 分类 / 搜索 / 滚动 / 模板分组全部回到初始值", () => {
    KEEP.tab = "brand"
    KEEP.cat = "cards"
    KEEP.onlyFav = true
    KEEP.q = "dji"
    KEEP.activeTags = ["@a"]
    KEEP.scroll = { fx: 640, brand: 1280 }
    KEEP.tplCat = "shop"

    resetLibView()

    expect(KEEP.tab).toBe("fx")
    expect(KEEP.cat).toBe("__all")
    expect(KEEP.onlyFav).toBe(false)
    expect(KEEP.q).toBe("")
    expect(KEEP.activeTags).toEqual([])
    expect(KEEP.scroll).toEqual({})
    expect(KEEP.tplCat).toBe("all")
  })

  it("初始状态默认落在动效 tab、全部素材、无搜索词", () => {
    resetLibView()
    expect(KEEP.tab).toBe("fx")
    expect(KEEP.cat).toBe("__all")
    expect(KEEP.q).toBe("")
    expect(KEEP.scroll).toEqual({})
  })

  it("scroll 是按 tab 分别记的，复位会整块丢掉而不是留脏值", () => {
    KEEP.scroll = { fx: 1, tpl: 2, brand: 3 }
    resetLibView()
    expect(Object.keys(KEEP.scroll)).toHaveLength(0)
  })
})

describe("灵感库 · 品牌 tab 搜索", () => {
  it("搜品牌 id / 名字，大小写不敏感", () => {
    expect(brandMatchesQuery({ id: "dji", name: "dji" }, [], "DJI")).toBe(true)
    expect(brandMatchesQuery({ id: "dji", name: "dji" }, [], "dji")).toBe(true)
    expect(brandMatchesQuery({ id: "apple", name: "apple" }, [], "dji")).toBe(false)
  })

  it("搜版式名：版式已经搬进品牌 tab，输入版式名要能落到对应品牌上", () => {
    const dji = BRANDS.find((b) => b.id === "dji")!
    const tpls = BRAND_TPLS.filter((t) => t.brandId === "dji")
    expect(tpls.length).toBeGreaterThan(0)
    // 版式名 "DJI Storefront" / 版式 id "dji-storefront"
    expect(brandMatchesQuery(dji, tpls, "Storefront")).toBe(true)
    expect(brandMatchesQuery(dji, tpls, "storefront")).toBe(true)
    expect(brandMatchesQuery(dji, tpls, "dji-storefront")).toBe(true)
  })

  it("空搜索词 / 纯空白 = 全放行", () => {
    expect(brandMatchesQuery({ id: "dji", name: "dji" }, [], "")).toBe(true)
    expect(brandMatchesQuery({ id: "dji", name: "dji" }, [], "   ")).toBe(true)
  })

  it("sortBrands：有版式的在前、无版式的在后，组内按名称字母序", () => {
    const bs = [
      { id: "zebra", name: "zebra" },
      { id: "apple", name: "apple" },
      { id: "mid", name: "mid" },
    ]
    const tplsOf = (b: { id: string }) => (b.id === "zebra" || b.id === "apple" ? [{ id: "x", name: "x" }] : [])
    expect(sortBrands(bs, tplsOf).map((b) => b.id)).toEqual(["apple", "zebra", "mid"])
    // 不改输入数组（返回新数组）
    expect(bs.map((b) => b.id)).toEqual(["zebra", "apple", "mid"])
  })

  it("filterBrands：搜 dji 只留下 DJI 一张品牌卡", () => {
    const hit = filterBrands(BRANDS, (b) => BRAND_TPLS.filter((t) => t.brandId === b.id), "dji")
    expect(hit.map((b) => b.id)).toEqual(["dji"])
  })

  it("filterBrands：搜版式名（DJI Storefront）也能落到那个品牌", () => {
    const hit = filterBrands(BRANDS, (b) => BRAND_TPLS.filter((t) => t.brandId === b.id), "DJI Storefront")
    expect(hit.map((b) => b.id)).toEqual(["dji"])
  })

  it("filterBrands：空搜索词原样返回（引用相等，不做无谓拷贝）", () => {
    expect(filterBrands(BRANDS, () => [], "")).toBe(BRANDS)
    expect(filterBrands(BRANDS, () => [], "  ")).toBe(BRANDS)
  })

  it("每个品牌版式的 brandId 都能在品牌卡里找到（版式不能是孤儿）", () => {
    const ids = new Set(BRANDS.map((b) => b.id))
    const orphan = BRAND_TPLS.filter((t) => !ids.has(t.brandId)).map((t) => t.id)
    expect(orphan).toEqual([])
  })

  it("品牌版式总数与拥有版式的品牌数一致（一个品牌可挂多套版式）", () => {
    const owners = new Set(BRAND_TPLS.map((t) => t.brandId))
    expect(BRAND_TPLS).toHaveLength(44)
    // 一卡多版式存在：拥有版式的品牌数少于版式总数，且 emerald-dev 恰好挂 3 套
    expect(owners.size).toBeLessThan(BRAND_TPLS.length)
    expect(BRAND_TPLS.filter((t) => t.brandId === "emerald-dev")).toHaveLength(3)
    // 版式总数 = 各品牌行版式数之和（emerald-dev 一卡挂三套，不再是一卡一版式）
    expect(rows.reduce((n, r) => n + r.tpls.length, 0)).toBe(BRAND_TPLS.length)
  })
})
