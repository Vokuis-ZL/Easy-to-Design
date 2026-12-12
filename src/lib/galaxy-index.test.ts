import { describe, expect, it } from "vitest"
import { buildGalaxyIndex, galaxyIndex, tagsFor, TAG_RULES } from "./galaxy-index"
import { GALAXY, type GItem } from "../galaxy"
import { DICTS, LOCALES } from "./g11n"

const item = (id: string, name: string, patch: Partial<GItem> = {}): GItem => ({
  id,
  cat: "buttons",
  name,
  author: "",
  tags: "",
  tw: 0,
  ...patch,
})

describe("galaxy-index · 标签派生", () => {
  it("关键词规则命中", () => {
    expect(tagsFor(item("a", "Glassmorphism Button"))).toContain("tag.glass")
    expect(tagsFor(item("b", "3D Flip Card"))).toContain("tag.card")
    expect(tagsFor(item("c", "Skeleton Loader"))).toEqual(expect.arrayContaining(["tag.loading", "tag.skeleton"]))
    expect(tagsFor(item("d", "Dark Neon Toggle"))).toEqual(expect.arrayContaining(["tag.dark", "tag.toggle"]))
  })

  it("网络依赖与作者标签", () => {
    const t = tagsFor(item("e", "Fancy", { tw: 1, author: "alice" }))
    expect(t).toContain("tag.network")
    expect(t).toContain("@alice")
  })

  it("规则表无重复键", () => {
    const keys = TAG_RULES.map((r) => r.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe("galaxy-index · 索引与筛选", () => {
  const items = [
    item("a", "Glass Button", { cat: "buttons" }),
    item("b", "Glass Card", { cat: "cards" }),
    item("c", "Neon Toggle", { cat: "toggles", author: "bob" }),
    item("d", "Skeleton Loader", { cat: "loaders", tw: 1 }),
  ]
  const idx = buildGalaxyIndex(items)

  it("统计命中数并按数量排序", () => {
    expect(idx.tagCounts["tag.glass"]).toBe(2)
    expect(idx.tags[0]).toBe("tag.glass")
    expect(idx.tagCounts["tag.network"]).toBe(1)
  })

  it("作者标签不进标签云", () => {
    expect(idx.tags.some((t) => t.startsWith("@"))).toBe(false)
    expect(idx.tagsOf("c")).toContain("@bob")
  })

  it("按分类筛选", () => {
    expect(idx.filter({ cat: "cards" }).map((x) => x.id)).toEqual(["b"])
    expect(idx.filter({ cat: "__all" }).length).toBe(4)
  })

  it("按多标签求交集（AND）", () => {
    expect(idx.filter({ tags: ["tag.glass"] }).map((x) => x.id).sort()).toEqual(["a", "b"])
    expect(idx.filter({ tags: ["tag.glass", "tag.card"] }).map((x) => x.id)).toEqual(["b"])
    expect(idx.filter({ tags: ["tag.card", "tag.network"] })).toEqual([])
  })

  it("标签与分类可叠加，查询分词求与", () => {
    expect(idx.filter({ tags: ["tag.glass"], cat: "buttons" }).map((x) => x.id)).toEqual(["a"])
    expect(idx.filter({ query: "glass card" }).map((x) => x.id)).toEqual(["b"])
    expect(idx.filter({ query: "glass", tags: ["tag.card"] }).map((x) => x.id)).toEqual(["b"])
  })

  it("空查询返回全部", () => {
    expect(idx.filter({ query: "   " }).length).toBe(4)
  })
})

describe("galaxy-index · 与真实素材集成", () => {
  it("3820 条素材可建索引，标签云收敛且四语齐全", () => {
    const t0 = Date.now()
    const idx = galaxyIndex(GALAXY)
    expect(Date.now() - t0).toBeLessThan(800)
    expect(GALAXY.length).toBeGreaterThan(3000)
    expect(idx.tags.length).toBeGreaterThan(8)
    // 规则标签 + 独立的「网络依赖」标签
    expect(idx.tags.length).toBeLessThanOrEqual(TAG_RULES.length + 1)
    for (const key of idx.tags) {
      for (const l of LOCALES) {
        const v = DICTS[l][key]
        expect(v, l + " " + key).toBeTruthy()
        expect(v).not.toBe(key)
      }
    }
  })

  it("缓存命中同一索引，筛选有结果", () => {
    const a = galaxyIndex(GALAXY)
    const b = galaxyIndex(GALAXY)
    expect(a).toBe(b)
    const hits = a.filter({ tags: ["tag.loading"] })
    expect(hits.length).toBeGreaterThan(10)
    expect(hits.every((x) => a.tagsOf(x.id).includes("tag.loading"))).toBe(true)
  })
})
