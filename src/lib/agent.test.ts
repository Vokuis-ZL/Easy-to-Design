import { describe, expect, it } from "vitest"
import { AGENT_DESIGN_VERSION, agentSpecMarkdown, designSchemaJson, parseAgentDesign } from "./agent"
import { doc, page } from "../test/factory"

const base = () => doc({ pages: [page({ id: "p1", name: "旧", comps: [] })], activePage: "p1" })

const payload = JSON.stringify({
  title: "登录",
  screens: [
    { name: "登录页", nodes: [{ kind: "title", x: 32, y: 120, w: 280, h: 56, text: "欢迎回来" }, { kind: "primary", x: 16, y: 240, w: 380, h: 56, text: "登录" }] },
  ],
})

describe("agent · 协议", () => {
  it("JSON schema 可解析且枚举来自白名单", () => {
    const schema = JSON.parse(designSchemaJson())
    expect(schema.properties.screens.type).toBe("array")
    const kindEnum = schema.properties.screens.items.properties.nodes.items.properties.kind.enum
    expect(kindEnum).toContain("button")
    expect(kindEnum).not.toContain("html")
  })

  it("schema 与校验器同源：节点只强制 kind，缺省字段由校验器补齐", () => {
    const schema = JSON.parse(designSchemaJson())
    const screen = schema.properties.screens.items
    const node = screen.properties.nodes.items
    expect(node.required).toEqual(["kind"])
    expect(screen.required).toBeUndefined()
    expect(node.properties.toggle.description).toContain("switch/check/radio/chip")
    expect(node.properties.kind.description).toContain("未知 kind")
    const r = parseAgentDesign(JSON.stringify({ screens: [{ nodes: [{ kind: "button" }] }] }), base())
    expect(r.ok).toBe(true)
    expect(r.nodes).toBe(1)
    expect(r.doc.pages[1].comps[0]).toMatchObject({ kind: "button", x: 0, y: 0, w: 160, h: 52, on: true })
  })

  it("agent.md 含版本、白名单与示例", () => {
    const md = agentSpecMarkdown()
    expect(md).toContain(String(AGENT_DESIGN_VERSION))
    expect(md).toContain("- button")
    expect(md).toContain("```json")
    expect(md).toContain("appbar")
    expect(md).toContain("## 字段与默认值")
    expect(md).toContain("仅 `kind` 必填")
    expect(md).toContain("`switch` / `check` / `radio` / `chip`")
  })

  it("parseAgentDesign 追加页面成功", () => {
    const r = parseAgentDesign(payload, base())
    expect(r.ok).toBe(true)
    expect(r.screens).toBe(1)
    expect(r.nodes).toBe(2)
    expect(r.doc.pages.length).toBe(2)
  })

  it("parseAgentDesign 拒绝非法输入并保留原文档", () => {
    const b = base()
    const r = parseAgentDesign("not json", b)
    expect(r.ok).toBe(false)
    expect(r.doc).toBe(b)
    expect(r.issues.length).toBeGreaterThan(0)
  })
})
