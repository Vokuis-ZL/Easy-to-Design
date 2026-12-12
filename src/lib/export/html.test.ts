import { describe, expect, it } from "vitest"
import { docToIr, type Ir, type IrBrand } from "../ir"
import { exportHtml, htmlFileNames } from "./html"
import { comp, doc, page } from "../../test/factory"

const ir = docToIr(
  doc({
    pages: [
      page({
        id: "page1",
        name: "首页",
        bg: "#FFFFFF",
        comps: [
          comp("appbar", { id: "a", text: "发现", x: 0, y: 0, w: 412, h: 88 }),
          comp("primary", { id: "b", text: "进入", x: 16, y: 200, w: 380, h: 56, link: "page2" }),
          comp("navbar", { id: "d", text: "首页 发现 我的", x: 0, y: 788, w: 412, h: 104 }),
          comp("html", { id: "h", text: "片段", x: 16, y: 300, w: 200, h: 100 }),
          comp("switch", { id: "s", x: 300, y: 420 }),
          comp("badge", { id: "g", text: "NEW", x: 16, y: 440 }),
        ],
      }),
      page({ id: "page2", name: "详情页", x: 600, comps: [comp("title", { id: "c", text: "内容" }), comp("slider", { id: "l", x: 16, y: 100 })] }),
    ],
    activePage: "page1",
  }),
  { title: "零框架导出", platform: "web" },
)

const byPath = (files: { path: string; content: string }[]) => Object.fromEntries(files.map((f) => [f.path, f.content]))

describe("export · 零框架 HTML", () => {
  const files = byPath(exportHtml(ir).files)

  it("产出 index / tokens / styles 与每屏页面", () => {
    expect(files["index.html"]).toBeTruthy()
    expect(files["tokens.css"]).toContain("--color-primary:")
    expect(files["styles.css"]).toContain(".n {")
    const names = htmlFileNames(ir)
    expect(names.size).toBe(2)
    for (const n of names.values()) expect(files[n]).toBeTruthy()
  })

  it("页面使用绝对定位 CSS 变量，样式表引用设计令牌且无 DTCG 花括号引用", () => {
    const home = files[htmlFileNames(ir).get("page1")!]
    expect(home).toContain("--x:")
    expect(home).toContain("n-primary")
    expect(home).not.toMatch(/\{(semantic|component)\./)
    expect(files["styles.css"]).toContain("var(--color-primary)")
    expect(files["tokens.css"]).toContain("--color-primary:")
  })

  it("跳转映射写入脚本", () => {
    const home = files[htmlFileNames(ir).get("page1")!]
    expect(home).toContain("data-link=\"page2\"")
    expect(home).toContain("location.href")
  })

  it("结果确定（同输入同输出）", () => {
    expect(JSON.stringify(exportHtml(ir))).toBe(JSON.stringify(exportHtml(ir)))
  })

  it("导航页列出全部屏幕", () => {
    expect(files["index.html"]).toContain("首页")
    expect(files["index.html"]).toContain("详情页")
  })
})

describe("export · 零框架 HTML 的品牌溯源", () => {
  const DJI: IrBrand = {
    id: "dji",
    name: "DJI",
    primary: "#0070D5",
    bg: "#EDEDED",
    ink: "#111111",
    radius: 4,
    font: "Open Sans",
    dark: false,
    category: "consumer",
  }
  const brandedIr: Ir = { ...ir, brand: DJI }
  const bfiles = byPath(exportHtml(brandedIr).files)
  const homeName = htmlFileNames(brandedIr).get("page1")!

  it("fixture 的 IR 确实没有 brand", () => {
    expect(ir.brand).toBeUndefined()
  })

  it("有品牌：<title> 追加品牌名，且 head 里有 generator meta", () => {
    const home = bfiles[homeName]
    expect(home).toContain("<title>首页 · 零框架导出 · DJI</title>")
    expect(home).toContain('<meta name="generator" content="easy to design · DJI"/>')
    expect(bfiles["index.html"]).toContain('<meta name="generator" content="easy to design · DJI"/>')
    expect(bfiles["index.html"]).toContain("<title>零框架导出 · DJI</title>")
  })

  it("有品牌：README 有品牌行，主色在产物中可搜到（大小写不敏感）", () => {
    expect(bfiles["README.md"]).toContain("品牌：DJI（consumer · light 底）")
    expect(bfiles["README.md"]).toContain("#0070D5")
    const body = Object.values(bfiles).join("\n").toLowerCase()
    expect(body).toContain("dji")
    expect(body).toContain("#0070d5")
  })

  it("品牌名按 XML 规则转义，不会破坏 head", () => {
    const risky = byPath(exportHtml({ ...ir, brand: { ...DJI, name: 'A&B<C"D' } }).files)
    expect(risky[homeName]).toContain('content="easy to design · A&amp;B&lt;C&quot;D"')
    expect(risky[homeName]).toContain("A&amp;B&lt;C&quot;D</title>")
  })

  it("无品牌：无 generator meta，title 不带品牌，逐字节等于「抹掉 brand」的输出", () => {
    const stripped: Ir = { ...ir }
    delete stripped.brand
    const a = exportHtml(stripped)
    const b = exportHtml(ir)
    expect(JSON.stringify(b)).toBe(JSON.stringify(a))
    for (const f of a.files) expect(f.content).not.toContain('name="generator"')
    expect(a.files.find((f) => f.path === "README.md")!.content).toContain("# 零框架导出\n\n目标平台：web\n屏幕数量：2\n\n## 文件清单")
  })

  it("有品牌时同样确定（同输入同输出）", () => {
    expect(JSON.stringify(exportHtml(brandedIr))).toBe(JSON.stringify(exportHtml(brandedIr)))
  })
})
