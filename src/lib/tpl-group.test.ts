import { describe, expect, it } from "vitest"
import { TPLS } from "../templates"
import { filterTpls, tplCatKey, tplCatOf, TPL_CAT_ORDER } from "./tpl-group"

describe("模板用途分组 · id 前缀派生", () => {
  it("五组前缀各有归属", () => {
    expect(tplCatOf("t-a-login")).toBe("auth")
    expect(tplCatOf("t-c-cart")).toBe("shop")
    expect(tplCatOf("t-n-article")).toBe("content")
    expect(tplCatOf("t-d-board")).toBe("tool")
    expect(tplCatOf("t-w-project")).toBe("tool")
    expect(tplCatOf("t-s-nav")).toBe("tool")
  })

  it("早期单段 id 与非法 id 回落基础组", () => {
    expect(tplCatOf("t-login")).toBe("base")
    expect(tplCatOf("t-feed")).toBe("base")
    expect(tplCatOf("")).toBe("base")
    expect(tplCatOf("whatever")).toBe("base")
    expect(tplCatOf("t-x-custom")).toBe("base")
  })

  it("全量模板每组都不空（分组不是摆设）", () => {
    for (const c of TPL_CAT_ORDER) {
      expect(TPLS.some((t) => tplCatOf(t.id) === c), c).toBe(true)
    }
  })

  it("五组之和等于总数（没有模板漏组）", () => {
    const sum = TPL_CAT_ORDER.reduce((n, c) => n + TPLS.filter((t) => tplCatOf(t.id) === c).length, 0)
    expect(sum).toBe(TPLS.length)
  })

  it("chip 键由 cat 派生", () => {
    expect(TPL_CAT_ORDER.map(tplCatKey)).toEqual([
      "library.tplcat.base",
      "library.tplcat.auth",
      "library.tplcat.shop",
      "library.tplcat.content",
      "library.tplcat.tool",
    ])
  })
})

describe("模板筛选 · 分组 × 搜索词", () => {
  it("空条件全放行（引用级行为与现有模板 Tab 一致）", () => {
    expect(filterTpls(TPLS, "", "all")).toHaveLength(TPLS.length)
  })

  it("分组过滤：结果全在该组内", () => {
    for (const c of TPL_CAT_ORDER) {
      const rows = filterTpls(TPLS, "", c)
      expect(rows.length, c).toBeGreaterThan(0)
      expect(rows.every((t) => tplCatOf(t.id) === c), c).toBe(true)
    }
  })

  it("分组 + 搜索词叠加", () => {
    const rows = filterTpls(TPLS, "登录", "auth")
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((t) => tplCatOf(t.id) === "auth")).toBe(true)
  })

  it("搜不到就是空数组", () => {
    expect(filterTpls(TPLS, "zzz-not-a-tpl", "all")).toEqual([])
  })
})
