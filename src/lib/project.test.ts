import { afterEach, describe, expect, it, vi } from "vitest"
import { ADVX_FORMAT, ADVX_VERSION, PROJECT_EXT, OPEN_ACCEPT, canonicalDoc, classifyOpenFile, downloadHtmlProject, downloadProject, downloadText, fileExt, htmlFileToSnippet, htmlProjectContent, htmlProjectFileName, inspectSourceFile, parseProject, projectFileName, projectSummary, readFileAsDataUrl, readFileAsText, serializeProject } from "./project"
import { comp, doc, page } from "../test/factory"

const sample = () =>
  doc({
    pages: [
      page({ id: "p1", name: "首页", comps: [comp("button", { id: "a", text: "登录", link: "p2" })] }),
      page({ id: "p2", name: "详情", x: 600, comps: [comp("title", { id: "b", text: "标题" })] }),
    ],
    activePage: "p1",
    selected: "a",
  })

afterEach(() => {
  vi.restoreAllMocks()
})

describe("project · 工程 JSON 序列化", () => {
  it("信封含格式与版本，并剔除选中态", () => {
    const text = serializeProject(sample(), { name: "demo", author: "me", now: "2026-01-01T00:00:00.000Z" })
    const raw = JSON.parse(text)
    expect(raw.format).toBe(ADVX_FORMAT)
    expect(raw.version).toBe(ADVX_VERSION)
    expect(raw.meta.name).toBe("demo")
    expect(raw.meta.author).toBe("me")
    expect(raw.doc.selected).toBe("")
    expect(text.endsWith("\n")).toBe(true)
  })

  it("往返无损：页面与组件数一致且内容相等", () => {
    const source = sample()
    const back = parseProject(serializeProject(source, { now: "2026-01-01T00:00:00.000Z" }))
    expect(back.ok).toBe(true)
    if (!back.ok) return
    expect(back.doc.pages.length).toBe(source.pages.length)
    expect(back.doc.pages[0].comps.length).toBe(source.pages[0].comps.length)
    expect(back.doc.pages[0].comps[0].link).toBe("p2")
    expect(back.file.doc.pages[0].name).toBe("首页")
  })

  it("同文档序列化稳定（可 diff）", () => {
    const a = serializeProject(sample(), { now: "2026-01-01T00:00:00.000Z", createdAt: "2026-01-01T00:00:00.000Z" })
    const b = serializeProject(sample(), { now: "2026-01-01T00:00:00.000Z", createdAt: "2026-01-01T00:00:00.000Z" })
    expect(a).toBe(b)
  })
})

describe("project · 解析与容错", () => {
  it("接受裸文档", () => {
    const raw = JSON.stringify(canonicalDoc(sample()))
    const r = parseProject(raw)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.warnings.length).toBeGreaterThan(0)
      expect(r.doc.pages.length).toBe(2)
    }
  })

  it("接受对象输入", () => {
    expect(parseProject(canonicalDoc(sample())).ok).toBe(true)
  })

  it("拒绝空串 / 非法 JSON / 无页面", () => {
    expect(parseProject("").ok).toBe(false)
    expect(parseProject("{oops").ok).toBe(false)
    expect(parseProject(JSON.stringify({ format: "advx", doc: { pages: [] } })).ok).toBe(false)
    expect(parseProject(JSON.stringify(42)).ok).toBe(false)
  })

  it("高版本工程给出告警但仍可导入", () => {
    const payload = { format: ADVX_FORMAT, version: 99, doc: canonicalDoc(sample()) }
    const r = parseProject(JSON.stringify(payload))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.warnings.join()).toContain("99")
  })
})

describe("project · 文件名与摘要", () => {
  it("文件名安全化并带日期戳", () => {
    const n = projectFileName({ name: "我的 设计/2026" }, "2026-03-04T00:00:00.000Z")
    expect(n.endsWith(".json")).toBe(true)
    expect(n).not.toContain(".advx")
    expect(n).not.toMatch(/[\\/:*?"<>|\s]/)
    expect(n).toContain("20260304")
  })

  it("无名称时给出默认名", () => {
    expect(projectFileName(undefined, "2026-03-04T00:00:00.000Z")).toMatch(/^design-20260304\.json$/)
  })

  it("projectSummary 统计页面/组件/链接", () => {
    expect(projectSummary(sample())).toEqual({ pages: 2, comps: 2, links: 1 })
  })
})

describe("project · 文件读写辅助", () => {
  it("downloadText 创建对象 URL 并触发下载", () => {
    const created: string[] = []
    Object.defineProperty(URL, "createObjectURL", { writable: true, value: () => "blob:mock" })
    Object.defineProperty(URL, "revokeObjectURL", { writable: true, value: () => void 0 })
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => void 0)
    vi.spyOn(HTMLAnchorElement.prototype, "download", "set").mockImplementation((v: string) => {
      created.push(v)
    })
    downloadText("x.json", "{}")
    expect(created).toContain("x.json")
  })

  it("downloadProject 返回文件名", () => {
    Object.defineProperty(URL, "createObjectURL", { writable: true, value: () => "blob:mock" })
    Object.defineProperty(URL, "revokeObjectURL", { writable: true, value: () => void 0 })
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => void 0)
    const name = downloadProject(sample(), { name: "demo", now: "2026-01-02T00:00:00.000Z" })
    expect(name).toContain("demo-20260102.json")
  })

  it("readFileAsText 读取文本", async () => {
    const f = new File(["hello"], "a.txt", { type: "text/plain" })
    await expect(readFileAsText(f)).resolves.toBe("hello")
  })

  it("readFileAsDataUrl 读取为 dataURL", async () => {
    const f = new File(["hi"], "a.txt", { type: "text/plain" })
    await expect(readFileAsDataUrl(f)).resolves.toContain("data:")
  })
})

describe("project · HTML 工程导出", () => {
  it("文件名带 .html 与日期戳", () => {
    expect(htmlProjectFileName({ name: "我的 设计" }, "2026-03-04T00:00:00.000Z")).toBe("我的-设计-20260304.html")
    expect(htmlProjectFileName(undefined, "2026-03-04T00:00:00.000Z")).toBe("design-20260304.html")
  })

  it("单文件自包含：内联令牌与样式、每屏一个锚点段、无外部引用", () => {
    const html = htmlProjectContent(sample(), { name: "demo" })
    expect(html.startsWith("<!doctype html>")).toBe(true)
    expect(html).toContain("<title>demo</title>")
    expect(html).toContain("--color-primary")
    expect(html).toContain('id="s1"')
    expect(html).toContain('id="s2"')
    expect(html).toContain('href="#s2"')
    expect(html).not.toMatch(/<link\b/i)
    expect(html).not.toMatch(/src\s*=\s*"http/i)
    expect(html).not.toMatch(/@import/i)
  })

  it("确定性输出：同输入同字节", () => {
    const a = htmlProjectContent(sample(), { name: "demo" })
    const b = htmlProjectContent(sample(), { name: "demo" })
    expect(a).toBe(b)
  })

  it("downloadHtmlProject 下载 .html 并返回文件名", () => {
    Object.defineProperty(URL, "createObjectURL", { writable: true, value: () => "blob:mock" })
    Object.defineProperty(URL, "revokeObjectURL", { writable: true, value: () => void 0 })
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => void 0)
    expect(downloadHtmlProject(sample(), { name: "demo", now: "2026-01-02T00:00:00.000Z" })).toBe("demo-20260102.html")
  })

  it("工程存档入口仍在（产出 .json，不再产出 .advx）", () => {
    Object.defineProperty(URL, "createObjectURL", { writable: true, value: () => "blob:mock" })
    Object.defineProperty(URL, "revokeObjectURL", { writable: true, value: () => void 0 })
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => void 0)
    const name = downloadProject(sample(), { name: "demo", now: "2026-01-02T00:00:00.000Z" })
    expect(name).toBe("demo-20260102" + PROJECT_EXT)
    expect(name.endsWith(".advx")).toBe(false)
  })
})

describe("project · 打开文件的类型分流", () => {
  it("accept 覆盖工程与源码，且不再出现 .advx", () => {
    expect(OPEN_ACCEPT.split(",")).toContain(PROJECT_EXT)
    expect(OPEN_ACCEPT.split(",")).not.toContain(".advx")
    for (const ext of [".json", ".html", ".htm", ".css", ".js", ".jsx", ".ts", ".tsx", ".txt"]) {
      expect(OPEN_ACCEPT.split(",")).toContain(ext)
    }
  })

  it("fileExt 取小写后缀，无后缀返回空串", () => {
    expect(fileExt("a/b/Main.HTML")).toBe(".html")
    expect(fileExt("README")).toBe("")
    expect(fileExt("")).toBe("")
  })

  it(".json / 旧 .advx 存档 / 未知后缀仍按工程解析（兼容老存档）", () => {
    expect(classifyOpenFile("design.json")).toBe("project")
    expect(classifyOpenFile("design.advx")).toBe("project")
    expect(classifyOpenFile("agent")).toBe("project")
  })

  it("html 走片段导入，其余源码只读入不还原", () => {
    expect(classifyOpenFile("page.html")).toBe("html")
    expect(classifyOpenFile("page.HTM")).toBe("html")
    for (const n of ["a.css", "a.js", "a.jsx", "a.ts", "a.tsx", "a.txt"]) expect(classifyOpenFile(n)).toBe("source")
  })

  it("html 片段导入走净化：去 script、补 reduced-motion、留作者样式", () => {
    const r = htmlFileToSnippet("page.html", '<div class="a">hi</div><script>alert(1)</script><script src="x.js"></script>')
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.name).toBe("page")
    expect(r.code).toContain('class="a"')
    expect(r.code).not.toMatch(/<script/i)
    expect(r.code).toContain("prefers-reduced-motion")
  })

  it("外链被替换、空文件与超限文件被拒", () => {
    const ext = htmlFileToSnippet("p.html", '<img src="https://cdn.example.com/a.png" alt="">')
    expect(ext.ok).toBe(true)
    if (ext.ok) expect(ext.code).not.toMatch(/https:\/\/cdn\.example\.com/)
    expect(htmlFileToSnippet("p.html", "   ").ok).toBe(false)
    expect(htmlFileToSnippet("p.html", "x".repeat(600 * 1024)).ok).toBe(false)
  })

  it("源码文件只计量，不臆造还原", () => {
    const r = inspectSourceFile("app.css", "body{margin:0}")
    expect(r.ok).toBe(true)
    expect(r.bytes).toBeGreaterThan(0)
    expect(inspectSourceFile("app.css", "").ok).toBe(false)
  })

  it(".json 解析行为不变（走 parseProject，format 标记仍兼容旧存档）", () => {
    const r = parseProject(serializeProject(sample(), { name: "demo", now: "2026-01-01T00:00:00.000Z" }))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.file.format).toBe(ADVX_FORMAT)
  })
})
