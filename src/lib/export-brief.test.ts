import { describe, expect, it } from "vitest"
import { PLATFORMS } from "./export"
import { docToIr } from "./ir"
import {
  GROUPED_PLATFORMS,
  PLATFORM_GROUPS,
  PREFLIGHT_RULES,
  briefOf,
  countLines,
  groupOfPlatform,
  platformBriefs,
  preflightOf,
  ungroupedPlatforms,
} from "./export-brief"
import { comp, doc, page } from "../test/factory"

const one = doc({
  pages: [page({ id: "p1", name: "Home", w: 412, h: 892, comps: [comp("button", { id: "a", x: 16, y: 20, w: 200, h: 52 })] })],
  activePage: "p1",
})

describe("导出面板 · 平台分组", () => {
  it("6 个平台都在，且分组不重不漏", () => {
    expect(GROUPED_PLATFORMS.slice().sort()).toEqual(PLATFORMS.slice().sort())
    expect(ungroupedPlatforms()).toEqual([])
    expect(new Set(GROUPED_PLATFORMS).size).toBe(PLATFORMS.length)
  })

  it("三个分组各带一句「适合什么」的 g11n 键", () => {
    expect(PLATFORM_GROUPS.map((g) => g.id)).toEqual(["mobile", "desktop", "cn"])
    for (const g of PLATFORM_GROUPS) {
      expect(g.labelKey.startsWith("export.group.")).toBe(true)
      expect(g.descKey.startsWith("export.group.")).toBe(true)
      expect(g.labelKey).not.toBe(g.descKey)
      expect(g.platforms.length).toBeGreaterThan(0)
    }
  })

  it("groupOfPlatform 能反查，未知平台返回 null", () => {
    expect(groupOfPlatform("android")?.id).toBe("mobile")
    expect(groupOfPlatform("miniprogram")?.id).toBe("cn")
    expect(groupOfPlatform("nope" as never)).toBe(null)
  })
})

describe("导出面板 · 产物概览", () => {
  it("每个平台都给出文件数 / 行数 / 令牌数，且令牌数一致", () => {
    const briefs = platformBriefs(docToIr(one))
    for (const p of PLATFORMS) {
      const b = briefs[p]
      expect(b.files, p).toBeGreaterThan(0)
      expect(b.lines, p).toBeGreaterThan(0)
      expect(b.tokens, p).toBe(briefs[PLATFORMS[0]].tokens)
    }
  })

  it("概览与真实导出同源：6 个平台规模同量级，不会出现 0 或天文数字", () => {
    const briefs = platformBriefs(docToIr(one))
    const lines = PLATFORMS.map((p) => briefs[p].lines)
    expect(Math.max(...lines)).toBeLessThan(Math.min(...lines) * 12 + 1000)
  })

  it("countLines / briefOf 是纯计数，空输入不炸", () => {
    expect(countLines([])).toBe(0)
    expect(countLines([{ content: "a\nb" }, { content: "" }])).toBe(3)
    expect(briefOf([], 0)).toEqual({ files: 0, lines: 0, tokens: 0 })
  })

  it("屏数变多 → 产物行数变多（概览真的跟着文档走）", () => {
    const a = platformBriefs(docToIr(one)).web.lines
    const two = doc({
      ...one,
      pages: [...one.pages, page({ id: "p2", name: "Detail", comps: [comp("card", { id: "b" })] })],
    })
    expect(platformBriefs(docToIr(two)).web.lines).toBeGreaterThan(a)
  })
})

describe("导出面板 · 导出前体检（只读、不阻断）", () => {
  const broken = doc({
    pages: [
      page({
        id: "p1",
        name: "Home",
        w: 412,
        h: 892,
        comps: [comp("button", { id: "a", x: 400, y: 20, w: 160, h: 40 }), comp("card", { id: "b", x: 16, y: 200, w: 33, h: 33 })],
      }),
    ],
    activePage: "p1",
  })

  it("体检只看 bounds / contrast / touch 三条", () => {
    expect(PREFLIGHT_RULES).toEqual(["bounds", "contrast", "touch"])
  })

  it("干净文档 → total 0（面板据此显示「体检通过」而不是空白）", () => {
    const pf = preflightOf(one)
    expect(pf.total).toBe(0)
    expect(pf.rows).toEqual([])
  })

  it("越界 + 触控过小都被数到，且只报这三条规则", () => {
    const pf = preflightOf(broken)
    expect(pf.total).toBeGreaterThan(0)
    const rules = pf.rows.map((r) => r.rule)
    expect(rules).toContain("bounds")
    expect(rules).toContain("touch")
    for (const r of rules) expect(PREFLIGHT_RULES).toContain(r)
    expect(pf.rows.reduce((n, r) => n + r.n, 0)).toBe(pf.total)
  })

  it("体检是只读的：不改文档（阻断与一键修复统一由自检面板负责）", () => {
    const before = JSON.stringify(broken)
    preflightOf(broken)
    expect(JSON.stringify(broken)).toBe(before)
  })
})