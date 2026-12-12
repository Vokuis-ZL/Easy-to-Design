import { describe, expect, it, vi } from "vitest"
import { diffSummary, htmlToText, parseLite, runTool, type ToolCtx } from "./tools"

const t = (k: string, vars?: Record<string, string | number>) => (vars ? k + JSON.stringify(vars) : k)

const ctx = (over: Partial<ToolCtx> = {}): ToolCtx => ({
  list: async () => [
    { path: "doc.json", size: 2048 },
    { path: "ai/abc.json", size: 512 },
  ],
  read: async (p) => (p === "doc.json" ? '{"a":1}' : null),
  write: vi.fn(async () => undefined),
  approve: async () => "once",
  ask: async (spec) => spec.options[0],
  t,
  ...over,
})

describe("diffSummary", () => {
  it("报出变化行数与体积", () => {
    const s = diffSummary("a\nb\nc", "a\nB\nc")
    expect(s).toContain("±1 行")
    expect(s).toContain("3 → 3 行")
  })

  it("从空文件开始写：每一行都算变化", () => {
    expect(diffSummary("", "a\nb")).toContain("±2 行")
  })
})

describe("runTool · list_files", () => {
  it("列出路径与体积", async () => {
    const r = await runTool({ id: "1", name: "list_files", args: {} }, ctx())
    expect(r.ok).toBe(true)
    expect(r.text).toContain("doc.json")
    expect(r.text).toContain("2.0 KB")
  })

  it("空工程给出可读的空结果（不是报错）", async () => {
    const r = await runTool({ id: "1", name: "list_files", args: {} }, ctx({ list: async () => [] }))
    expect(r.ok).toBe(true)
    expect(r.title).toBe("ai2.tool.listEmpty")
  })
})

describe("runTool · read_file", () => {
  it("读到内容", async () => {
    const r = await runTool({ id: "1", name: "read_file", args: { path: "doc.json" } }, ctx())
    expect(r.ok).toBe(true)
    expect(r.text).toBe('{"a":1}')
  })

  it("不存在 → ok:false 且说明路径", async () => {
    const r = await runTool({ id: "1", name: "read_file", args: { path: "nope.json" } }, ctx())
    expect(r.ok).toBe(false)
    expect(r.text).toContain("nope.json")
  })

  it("超长内容截断（不把上下文顶满）", async () => {
    const big = "x".repeat(100_000)
    const r = await runTool({ id: "1", name: "read_file", args: { path: "doc.json" } }, ctx({ read: async () => big }))
    expect(r.text.length).toBeLessThan(70_000)
    expect(r.text).toContain("truncated")
  })
})

describe("runTool · write_file", () => {
  it("★ 允许后才写，标题里带差异摘要", async () => {
    const write = vi.fn(async () => undefined)
    const r = await runTool({ id: "1", name: "write_file", args: { path: "doc.json", content: '{"a":2}' } }, ctx({ write }))
    expect(r.ok).toBe(true)
    expect(write).toHaveBeenCalledWith("doc.json", '{"a":2}')
    expect(r.title).toContain("doc.json")
  })

  it("★ always 与 once 都放行（Codex 三态）", async () => {
    for (const v of ["once", "always"] as const) {
      const write = vi.fn(async () => undefined)
      const r = await runTool(
        { id: "1", name: "write_file", args: { path: "doc.json", content: "{}" } },
        ctx({ write, approve: async () => v }),
      )
      expect(r.ok, v).toBe(true)
      expect(write, v).toHaveBeenCalled()
    }
  })

  it("★ 拒绝就不写（并且如实告诉模型）", async () => {
    const write = vi.fn(async () => undefined)
    const r = await runTool(
      { id: "1", name: "write_file", args: { path: "doc.json", content: "{}" } },
      ctx({ write, approve: async () => "deny" }),
    )
    expect(r.ok).toBe(false)
    expect(write).not.toHaveBeenCalled()
    expect(r.text).toContain("denied")
  })

  it("只允许 .json：别的后缀直接拒绝（模型可能在瞎编路径）", async () => {
    const write = vi.fn(async () => undefined)
    const r = await runTool({ id: "1", name: "write_file", args: { path: "src/app.ts", content: "x" } }, ctx({ write }))
    expect(r.ok).toBe(false)
    expect(write).not.toHaveBeenCalled()
  })
})

describe("runTool · 兜底", () => {
  it("未知工具不抛，返回失败说明", async () => {
    const r = await runTool({ id: "1", name: "rm_rf", args: {} }, ctx())
    expect(r.ok).toBe(false)
    expect(r.text).toContain("unknown tool")
  })

  it("工具内部抛错也被吞成失败结果（不能让整轮对话崩）", async () => {
    const r = await runTool({ id: "1", name: "list_files", args: {} }, ctx({ list: async () => { throw new Error("boom") } }))
    expect(r.ok).toBe(false)
    expect(r.text).toContain("boom")
  })
})

describe("runTool · permit（四键权限在 runTool 统一落闸）", () => {
  it("permit 拒绝 → 错误卡且工具本体一次都不跑", async () => {
    const read = vi.fn(async () => "x")
    const r = await runTool(
      { id: "1", name: "read_file", args: { path: "doc.json" } },
      ctx({ read, permit: () => false }),
    )
    expect(r.ok).toBe(false)
    expect(r.title).toContain("permitDenied")
    expect(read).not.toHaveBeenCalled()
  })

  it("permit 放行 → 照常执行", async () => {
    const r = await runTool(
      { id: "1", name: "read_file", args: { path: "doc.json" } },
      ctx({ permit: () => true }),
    )
    expect(r.ok).toBe(true)
  })
})

describe("runTool · grep_files", () => {
  it("子串与大小写默认不敏感，行号与文件计数真实", async () => {
    const r = await runTool(
      { id: "1", name: "grep_files", args: { pattern: "LOGIN" } },
      ctx({
        list: async () => [{ path: "doc.json", size: 10 }],
        read: async () => '{"spans":[{"t":"Login"}]}\n{"x":2}\nLogin again',
      }),
    )
    expect(r.ok).toBe(true)
    expect(r.title).toContain("2")
    expect(r.text).toContain("doc.json:1")
  })

  it("正则匹配 /…/ 形式", async () => {
    const r = await runTool(
      { id: "1", name: "grep_files", args: { pattern: "/page[s]?/" } },
      ctx({
        list: async () => [{ path: "d.json", size: 1 }],
        read: async () => '["page",{x:1}]\nother',
      }),
    )
    expect(r.ok).toBe(true)
    expect(r.title).toContain("1")
  })

  it("空 pattern → 失败卡；零命中 → 明确的空结果（不是错）", async () => {
    const miss = await runTool({ id: "1", name: "grep_files", args: { pattern: "" } }, ctx())
    expect(miss.ok).toBe(false)
    const none = await runTool(
      { id: "1", name: "grep_files", args: { pattern: "zzz" } },
      ctx({ read: async () => "" }),
    )
    expect(none.ok).toBe(true)
    expect(none.title).toContain("grepEmpty")
  })
})

describe("runTool · websearch / webfetch", () => {
  it("没有 http 能力 → 明确说需要桌面版", async () => {
    const r = await runTool({ id: "1", name: "websearch", args: { query: "m3 forms" } }, ctx())
    expect(r.ok).toBe(false)
    expect(r.title).toContain("webNeedsDesktop")
  })

  it("DuckDuckGo Lite 的回包能解出结果与真链接", async () => {
    const html =
      '<a rel="nofollow" class="result-link" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2Fa&amp;rut=x">Result <b>1</b></a>' +
      '<td class="result-snippet">First <b>snippet</b></td>'
    const http = vi.fn(async () => ({ status: 200, body: html }))
    const r = await runTool({ id: "1", name: "websearch", args: { query: "m3" } }, ctx({ http }))
    expect(r.ok).toBe(true)
    expect(r.title).toContain("1")
    expect(r.text).toContain("https://example.com/a")
    expect(r.text).toContain("First snippet")
  })

  it("非 200 → 失败卡带状态码，不假装成功", async () => {
    const r = await runTool(
      { id: "1", name: "websearch", args: { query: "m3" } },
      ctx({ http: async () => ({ status: 403, body: "" }) }),
    )
    expect(r.ok).toBe(false)
    expect(r.title).toContain("403")
  })

  it("webfetch：非 http(s) 直接拒；正文去标签截断", async () => {
    const bad = await runTool({ id: "1", name: "webfetch", args: { url: "file:///etc/passwd" } }, ctx({ http: async () => ({ status: 200, body: "" }) }))
    expect(bad.ok).toBe(false)
    expect(bad.title).toContain("webBadUrl")
    const r = await runTool(
      { id: "1", name: "webfetch", args: { url: "https://e.com" } },
      ctx({ http: async () => ({ status: 200, body: "<style>x</style><p>你好</p>   <b>世界</b>" }) }),
    )
    expect(r.ok).toBe(true)
    expect(r.text).toBe("你好 世界")
  })

  it("空 query / 空 url 也编号入错误卡（不是抛异常）", async () => {
    expect((await runTool({ id: "1", name: "websearch", args: { query: " " } }, ctx())).ok).toBe(false)
    expect((await runTool({ id: "1", name: "webfetch", args: { url: "" } }, ctx())).ok).toBe(false)
  })
})

describe("parseLite / htmlToText（纯函数）", () => {
  it("中转链接解回真地址，坏码原样给出；无关行不进结果", async () => {
    const html = '<a class="result-link" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fok.com&amp;x=1">标题一</a>' +
      '<td class="result-snippet">摘</td>' +
      '<a class="result-link" href="https://plain.com">裸链接</a>'
    const out = parseLite(html)
    expect(out).toHaveLength(2)
    expect(out[0]).toEqual({ title: "标题一", url: "https://ok.com", snippet: "摘" })
    expect(out[1].url).toBe("https://plain.com")
  })

  it("坏 URL / 空标题被丢弃；解析不出 → 空数组", () => {
    expect(parseLite('<a class="result-link" href="/no/bad">t</a>').find((x) => x.url.startsWith("/"))).toBeUndefined()
    expect(parseLite("<div>nothing</div>")).toEqual([])
  })

  it("htmlToText 还原常用实体并折叠空白", () => {
    expect(htmlToText("<p>a&amp;b</p>\n<i>c&lt;d</i>")).toBe("a&b c<d")
  })
})
