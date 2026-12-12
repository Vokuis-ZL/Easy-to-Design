import { describe, expect, it } from "vitest"
import { AI_KINDS, designStats, designToDoc, designToPages, validateDesign } from "./schema"
import { doc, page } from "../../test/factory"

const good = () => ({
  title: "登录",
  brief: "b",
  screens: [
    {
      name: "登录页",
      w: 412,
      h: 892,
      bg: "#FFFFFF",
      nodes: [
        { kind: "appbar", x: 0, y: 0, w: 412, h: 88, text: "登录" },
        { kind: "input", x: 16, y: 120, w: 380, h: 56, text: "手机号" },
        { kind: "primary", x: 16, y: 200, w: 380, h: 56, text: "进入", link: 1 },
      ],
    },
    { name: "首页", w: 412, h: 892, bg: "#FFFFFF", nodes: [{ kind: "title", x: 16, y: 40, w: 280, h: 56, text: "首页" }] },
  ],
})

describe("ai/schema · 校验与归一化", () => {
  it("AI_KINDS 来自调色板白名单", () => {
    expect(AI_KINDS).toContain("button")
    expect(AI_KINDS).not.toContain("html")
  })

  it("合法设计通过，坐标吸附网格并夹取到画布内", () => {
    const r = validateDesign({
      screens: [{ name: "s", w: 412, h: 892, nodes: [{ kind: "button", x: 413, y: -5, w: 1000, h: 40, text: "x" }] }],
    })
    expect(r.ok).toBe(true)
    const n = r.design.screens[0].nodes[0]
    expect(n.x).toBe(0)
    expect(n.y).toBe(0)
    expect(n.w).toBeLessThanOrEqual(412)
    expect(n.x % 4).toBe(0)
    expect(n.y % 4).toBe(0)
  })

  it("未知组件被丢弃并告警", () => {
    const r = validateDesign({ screens: [{ name: "s", nodes: [{ kind: "hologram", x: 0, y: 0, w: 10, h: 10 }] }] })
    expect(r.ok).toBe(false)
    expect(r.dropped).toBe(1)
    expect(r.issues.some((x) => x.message.includes("hologram"))).toBe(true)
  })

  it("缺失 screens / 非法 JSON / 空节点报错", () => {
    expect(validateDesign({}).ok).toBe(false)
    expect(validateDesign("nope").ok).toBe(false)
    expect(validateDesign({ screens: [{ name: "s", nodes: [] }] }).ok).toBe(false)
  })

  it("接受字符串 JSON 与 design 包裹", () => {
    expect(validateDesign(JSON.stringify(good())).ok).toBe(true)
    expect(validateDesign({ design: good() }).ok).toBe(true)
  })

  it("屏幕数与节点数超限被截断", () => {
    const many = { screens: Array.from({ length: 20 }, (_, i) => ({ name: "s" + i, nodes: [{ kind: "text", x: 0, y: 0, w: 100, h: 20 }] })) }
    const r = validateDesign(many, { maxScreens: 3 })
    expect(r.design.screens.length).toBe(3)
    expect(r.issues.some((x) => x.message.includes("上限"))).toBe(true)
  })

  it("strict 模式对任何告警都判失败", () => {
    expect(validateDesign(good(), { strict: true }).ok).toBe(true)
    expect(validateDesign({ screens: [{ name: "s", nodes: [{ kind: "button", x: "x", y: 0, w: 10, h: 10 }] }] }, { strict: true }).ok).toBe(true)
  })

  it("designStats 汇总", () => {
    const r = validateDesign(good())
    expect(designStats(r.design)).toEqual({ screens: 2, nodes: 4, links: 1 })
  })
})

describe("ai/schema · 落到文档", () => {
  it("designToPages 生成页面并回填索引跳转", () => {
    const r = validateDesign(good())
    const pages = designToPages(r.design, { startX: 0 })
    expect(pages.length).toBe(2)
    expect(pages[0].comps[2].link).toBe(pages[1].id)
    expect(pages[0].comps[2].h).toBe(56)
  })

  it("designToDoc append 追加页面并切换 activePage", () => {
    const base = doc({ pages: [page({ id: "p1", name: "旧" })], activePage: "p1" })
    const r = validateDesign(good())
    const out = designToDoc(r.design, base, "append")
    expect(out.addedPages).toBe(2)
    expect(out.doc.pages.length).toBe(3)
    expect(out.doc.activePage).toBe(out.doc.pages[1].id)
  })

  it("designToDoc replace-active 覆盖当前页并按名重连跳转", () => {
    const base = doc({
      pages: [page({ id: "p1", name: "登录页", comps: [] }), page({ id: "p2", name: "首页", x: 600, comps: [] })],
      activePage: "p1",
    })
    const r = validateDesign(good())
    const out = designToDoc(r.design, base, "replace-active")
    expect(out.addedPages).toBe(0)
    const login = out.doc.pages.find((p) => p.id === "p1")!
    expect(login.comps.length).toBe(3)
    expect(login.comps[2].link).toBe("p2")
  })

  it("replace-active 对无法解析的跳转置空", () => {
    const base = doc({ pages: [page({ id: "p1", name: "登录页" })], activePage: "p1" })
    const design = validateDesign({
      screens: [
        { name: "x", nodes: [{ kind: "primary", x: 0, y: 0, w: 100, h: 48, link: 1 }] },
        { name: "y", nodes: [{ kind: "text", x: 0, y: 0, w: 100, h: 20 }] },
      ],
    })
    const out = designToDoc(design.design, base, "replace-active")
    expect(out.doc.pages[0].comps[0].link).toBe("")
  })
})
