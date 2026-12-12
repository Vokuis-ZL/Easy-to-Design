import { describe, expect, it, vi } from "vitest"
import {
  buildRequest,
  chat,
  describeError,
  describeThrown,
  estimateCost,
  estimateTokens,
  extractJson,
  inferModel,
  normalizeKind,
  parseResponse,
  parseSseLines,
  priceOf,
  resolveBase,
  toAnthropicMessages,
  toGeminiContents,
  toOpenAiMessages,
} from "./provider"

const img = { type: "image" as const, mime: "image/png", dataUrl: "data:image/png;base64,AAAA" }
const msgs = [
  { role: "system" as const, content: "你是设计助手" },
  { role: "user" as const, content: [{ type: "text" as const, text: "看这张图" }, img] },
  { role: "assistant" as const, content: "好的" },
]

const res = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: { "content-type": "application/json" } })

describe("provider · 归一化", () => {
  it("兼容历史服务商名称", () => {
    expect(normalizeKind("claude")).toBe("anthropic")
    expect(normalizeKind("deepseek")).toBe("openai")
    expect(normalizeKind("moonshot")).toBe("openai")
    expect(normalizeKind("ollama")).toBe("openai")
    expect(normalizeKind("GEMINI")).toBe("gemini")
    expect(normalizeKind("unknown-x")).toBe("openai")
  })
  it("模型空值回退到默认", () => {
    expect(inferModel("openai", "   ")).toBe("gpt-4o-mini")
    expect(inferModel("anthropic", "")).toBe("claude-sonnet-4-5")
    expect(inferModel("gemini", "x")).toBe("x")
  })
  it("自定义地址去掉尾部斜杠", () => {
    expect(resolveBase("openai", "https://proxy.test/")).toBe("https://proxy.test")
    expect(resolveBase("anthropic", "")).toBe("https://api.anthropic.com")
  })

  // 下面这组是修一个真 bug 留下的：所有 OpenAI 兼容中转平台的文档都让你填
  // 「带 /v1 的 base url」，而 URL 是自己拼 /v1/ 的，不去掉就变成 /v1/v1/ → 404，
  // 而且报错文案（模型不存在/无权限）完全指不到真凶。
  it("★ base 结尾的版本段会被去掉（否则拼出 /v1/v1/…）", () => {
    expect(resolveBase("openai", "https://apihub.agnes-ai.com/v1")).toBe("https://apihub.agnes-ai.com")
    expect(resolveBase("openai", "https://apihub.agnes-ai.com/v1/")).toBe("https://apihub.agnes-ai.com")
    expect(resolveBase("openai", "https://api.deepseek.com/v1")).toBe("https://api.deepseek.com")
    expect(resolveBase("anthropic", "https://proxy.test/v1")).toBe("https://proxy.test")
    expect(resolveBase("gemini", "https://generativelanguage.googleapis.com/v1beta")).toBe(
      "https://generativelanguage.googleapis.com",
    )
    expect(resolveBase("openai", "https://proxy.test/V1")).toBe("https://proxy.test")
  })

  it("★ 只去结尾那一段版本，中间路径原样保留", () => {
    expect(resolveBase("openai", "https://openrouter.ai/api/v1")).toBe("https://openrouter.ai/api")
    expect(resolveBase("openai", "https://gw.test/a/b/v2")).toBe("https://gw.test/a/b")
  })

  it("不带版本段的地址不受影响", () => {
    expect(resolveBase("openai", "https://api.openai.com")).toBe("https://api.openai.com")
    expect(resolveBase("openai", "")).toBe("https://api.openai.com")
    // 域名里的 v 不能被误伤
    expect(resolveBase("openai", "https://v1.api.example.com")).toBe("https://v1.api.example.com")
  })

  it("★ 极端输入：只填了版本段，不返回空串", () => {
    expect(resolveBase("openai", "/v1")).toBe("/v1")
    expect(resolveBase("openai", "v1")).toBe("v1")
  })

  it("★ 最终 URL 不含重复版本段（这是用户实际踩的坑）", () => {
    // 签名是 buildRequest(cfg, req)，顺序别搞反
    const url = (kind: "openai" | "anthropic", baseUrl: string) =>
      buildRequest({ kind, apiKey: "k", baseUrl, model: "m" }, { messages: [{ role: "user", content: "hi" }] }).url
    expect(url("openai", "https://apihub.agnes-ai.com/v1")).toBe("https://apihub.agnes-ai.com/v1/chat/completions")
    expect(url("openai", "https://apihub.agnes-ai.com")).toBe("https://apihub.agnes-ai.com/v1/chat/completions")
    expect(url("openai", "https://apihub.agnes-ai.com/v1/")).toBe("https://apihub.agnes-ai.com/v1/chat/completions")
    expect(url("openai", "https://openrouter.ai/api/v1")).toBe("https://openrouter.ai/api/v1/chat/completions")
    expect(url("openai", "")).toBe("https://api.openai.com/v1/chat/completions")
    // anthropic 走 /v1/messages，同样不能重复
    expect(url("anthropic", "https://proxy.test/v1")).toBe("https://proxy.test/v1/messages")
  })
})

describe("provider · 多模态消息映射", () => {
  it("OpenAI：system 保留，图片转为 image_url", () => {
    const out = toOpenAiMessages(msgs)
    expect(out[0].content).toBe("你是设计助手")
    const parts = out[1].content as { type: string; image_url?: { url: string } }[]
    expect(Array.isArray(parts)).toBe(true)
    expect(parts[1].image_url!.url.startsWith("data:image/png;base64,")).toBe(true)
  })

  it("Anthropic：system 抽离，图片排在前", () => {
    const out = toAnthropicMessages(msgs)
    expect(out.system).toBe("你是设计助手")
    expect(out.messages).toHaveLength(2)
    const parts = out.messages[0].content as { type: string; source?: { media_type: string; data: string } }[]
    expect(parts[0].type).toBe("image")
    expect(parts[0].source!.media_type).toBe("image/png")
    expect(parts[0].source!.data).toBe("AAAA")
  })

  it("Gemini：assistant 角色映射为 model，图片用 inline_data", () => {
    const out = toGeminiContents(msgs)
    expect(out.system).toBe("你是设计助手")
    const parts = out.contents[0].parts as { inline_data?: { mime_type: string } }[]
    expect(parts[0].inline_data!.mime_type).toBe("image/png")
    expect(out.contents[1].role).toBe("model")
  })

  it("纯文本消息不加多模态包装", () => {
    const out = toOpenAiMessages([{ role: "user", content: "hi" }])
    expect(out[0].content).toBe("hi")
  })
})

describe("provider · 请求构建", () => {
  const one = { messages: [{ role: "user" as const, content: "嗨" }] }

  it("OpenAI 兼容端点与鉴权", () => {
    const b = buildRequest({ kind: "openai", apiKey: "sk-1", model: "gpt-4o" }, { ...one, json: true })
    expect(b.url).toBe("https://api.openai.com/v1/chat/completions")
    expect(b.init.headers.authorization).toBe("Bearer sk-1")
    const body = JSON.parse(b.init.body)
    expect(body.model).toBe("gpt-4o")
    expect(body.response_format.type).toBe("json_object")
    expect(body.max_tokens).toBe(4096)
    expect(body.stream).toBe(false)
  })

  it("Anthropic 需要版本与浏览器直连头", () => {
    const b = buildRequest({ kind: "anthropic", apiKey: "ak" }, one)
    expect(b.url).toBe("https://api.anthropic.com/v1/messages")
    expect(b.init.headers["x-api-key"]).toBe("ak")
    expect(b.init.headers["anthropic-version"]).toBe("2023-06-01")
    expect(b.init.headers["anthropic-dangerous-direct-browser-access"]).toBe("true")
  })

  it("Gemini 流式与非流式端点不同", () => {
    const a = buildRequest({ kind: "gemini", apiKey: "gk", model: "m" }, one)
    expect(a.url).toContain("/v1beta/models/m:generateContent?key=gk")
    const b = buildRequest({ kind: "gemini", apiKey: "gk", model: "m" }, { ...one, stream: true })
    expect(b.url).toContain("streamGenerateContent?alt=sse")
  })

  it("JSON 模式在 Gemini 下使用 responseMimeType", () => {
    const b = buildRequest({ kind: "gemini", apiKey: "gk", model: "m" }, { ...one, json: true })
    expect(JSON.parse(b.init.body).generationConfig.responseMimeType).toBe("application/json")
  })

  it("请求级参数覆盖配置级参数", () => {
    const b = buildRequest({ kind: "openai", apiKey: "k", maxTokens: 100 }, { ...one, maxTokens: 999 })
    expect(JSON.parse(b.init.body).max_tokens).toBe(999)
  })
})

describe("provider · 响应解析", () => {
  it("OpenAI", () => {
    const r = parseResponse("openai", { choices: [{ message: { content: "hi" } }], usage: { prompt_tokens: 5, completion_tokens: 7 } })
    expect(r.text).toBe("hi")
    expect(r.usage).toEqual({ input: 5, output: 7 })
  })
  it("Anthropic 只取 text 块", () => {
    const r = parseResponse("anthropic", {
      content: [{ type: "text", text: "a" }, { type: "tool_use" }, { type: "text", text: "b" }],
      usage: { input_tokens: 3, output_tokens: 4 },
    })
    expect(r.text).toBe("ab")
    expect(r.usage.input).toBe(3)
  })
  it("Gemini 拼接多候选多段", () => {
    const r = parseResponse("gemini", {
      candidates: [{ content: { parts: [{ text: "x" }, { text: "y" }] } }],
      usageMetadata: { promptTokenCount: 2, candidatesTokenCount: 6 },
    })
    expect(r.text).toBe("xy")
    expect(r.usage.output).toBe(6)
  })
  it("空载荷不抛错", () => {
    expect(parseResponse("openai", {}).text).toBe("")
    expect(parseResponse("anthropic", null).text).toBe("")
    expect(parseResponse("gemini", undefined).text).toBe("")
  })
})

describe("provider · 流式解析", () => {
  it("OpenAI SSE", () => {
    const sse = 'data: {"choices":[{"delta":{"content":"你"}}]}\n\ndata: {"choices":[{"delta":{"content":"好"}}]}\n\ndata: [DONE]\n'
    expect(parseSseLines("openai", sse).join("")).toBe("你好")
  })
  it("Anthropic SSE", () => {
    const sse = 'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"text":"AB"}}\n'
    expect(parseSseLines("anthropic", sse).join("")).toBe("AB")
  })
  it("Gemini SSE", () => {
    expect(parseSseLines("gemini", 'data: {"candidates":[{"content":{"parts":[{"text":"cd"}]}}]}\n').join("")).toBe("cd")
  })
  it("坏行被忽略，不影响后续", () => {
    expect(parseSseLines("openai", 'data: {broken\n\ndata: {"choices":[{"delta":{"content":"ok"}}]}\n').join("")).toBe("ok")
  })
  it("注释行与空行被跳过", () => {
    expect(parseSseLines("openai", ": ping\n\n\n")).toEqual([])
  })
})

describe("provider · 错误提示", () => {
  it("401/403 提示密钥问题且不重试", () => {
    const h = describeError(401, { error: { message: "bad key" } })
    expect(h.title).toContain("密钥")
    expect(h.detail).toBe("bad key")
    expect(h.retriable).toBe(false)
    expect(describeError(403, {}).retriable).toBe(false)
  })
  it("404 提示模型或地址", () => {
    expect(describeError(404, {}).title).toContain("模型")
  })
  it("429 与 5xx 可重试", () => {
    expect(describeError(429, {}).retriable).toBe(true)
    expect(describeError(503, {}).retriable).toBe(true)
    expect(describeError(400, {}).retriable).toBe(false)
  })
  it("取消与网络错误给出可操作说明", () => {
    expect(describeThrown(new DOMException("x", "AbortError")).title).toBe("已取消")
    const n = describeThrown(new TypeError("Failed to fetch"))
    expect(n.detail).toContain("CORS")
    expect(n.retriable).toBe(true)
  })
  it("兼容多种错误载荷形态", () => {
    expect(describeError(400, { message: "m" }).detail).toBe("m")
    expect(describeError(400, { error: "e" }).detail).toBe("e")
  })
})

describe("provider · JSON 提取", () => {
  it("提取围栏代码块中的 JSON", () => {
    expect(JSON.stringify(extractJson('```json\n{"a":1}\n```'))).toBe('{"a":1}')
  })
  it("提取嵌套对象", () => {
    expect((extractJson('前面 {"a":{"b":2}} 后面') as { a: { b: number } }).a.b).toBe(2)
  })
  it("提取数组", () => {
    expect(Array.isArray(extractJson("text [1,2,3] tail"))).toBe(true)
  })
  it("字符串内的括号不干扰匹配", () => {
    expect((extractJson('{"s":"}"}') as { s: string }).s).toBe("}")
  })
  it("无 JSON / 括号不闭合时返回 null", () => {
    expect(extractJson("no json")).toBeNull()
    expect(extractJson('{"a":1')).toBeNull()
  })
})

describe("provider · 成本估算", () => {
  it("中英混合 token 估算", () => {
    expect(estimateTokens("hello")).toBe(2)
    expect(estimateTokens("你好")).toBe(4)
  })
  it("按每百万 token 单价线性计算", () => {
    expect(estimateCost({ input: 1000, output: 1000 }, { input: 10, output: 30 })).toBeCloseTo(0.04, 6)
    expect(estimateCost({ input: 0, output: 0 }, { input: 10, output: 30 })).toBe(0)
  })
  it("能从内置价目表按模型名找到单价", () => {
    expect(priceOf("gpt-4o-mini")!.input).toBeLessThan(priceOf("gpt-4o")!.input)
    expect(priceOf("claude-sonnet-4-5")).toBeTruthy()
    expect(priceOf("unknown-model-xyz")).toBeNull()
  })
  it("同类模型下更贵的单价算出更高成本", () => {
    const usage = { input: 1000, output: 1000 }
    expect(estimateCost(usage, priceOf("gpt-4o")!)).toBeGreaterThan(estimateCost(usage, priceOf("gpt-4o-mini")!))
  })
})

describe("provider · chat 编排", () => {
  it("429 后自动退避重试并成功", async () => {
    let calls = 0
    const f = async () => {
      calls++
      if (calls === 1) return res({ error: { message: "rate" } }, 429)
      return res({ choices: [{ message: { content: "成功了" } }], usage: { prompt_tokens: 1, completion_tokens: 2 } })
    }
    const r = await chat({ kind: "openai", apiKey: "k" }, { messages: [{ role: "user", content: "hi" }] }, f)
    expect(r.text).toBe("成功了")
    expect(r.attempts).toBe(2)
  })

  it("401 不重试并抛出带提示的 ProviderError", async () => {
    let calls = 0
    const f = async () => {
      calls++
      return res({ error: { message: "Invalid API key" } }, 401)
    }
    await expect(chat({ kind: "openai", apiKey: "k" }, { messages: [{ role: "user", content: "hi" }] }, f)).rejects.toThrow(
      /密钥/,
    )
    expect(calls).toBe(1)
  })

  it("缺少 Key 时直接拒绝，不发请求", async () => {
    const f = vi.fn()
    await expect(chat({ kind: "openai", apiKey: "" }, { messages: [{ role: "user", content: "hi" }] }, f as never)).rejects.toThrow(
      /缺少 API Key/,
    )
    expect(f).not.toHaveBeenCalled()
  })

  it("取消信号原样抛出 AbortError", async () => {
    const ac = new AbortController()
    ac.abort()
    const f = async () => {
      throw new DOMException("Aborted", "AbortError")
    }
    await expect(
      chat({ kind: "openai", apiKey: "k" }, { messages: [{ role: "user", content: "hi" }], signal: ac.signal }, f),
    ).rejects.toMatchObject({ name: "AbortError" })
  })

  it("网络错误按可重试处理，最终给出网络提示", async () => {
    const f = async () => {
      throw new TypeError("Failed to fetch")
    }
    await expect(chat({ kind: "openai", apiKey: "k" }, { messages: [{ role: "user", content: "hi" }] }, f)).rejects.toThrow(
      /无法连接服务商/,
    )
  })

  it("流式返回拼接文本并逐段回调", async () => {
    const body = 'data: {"choices":[{"delta":{"content":"流"}}]}\n\ndata: {"choices":[{"delta":{"content":"式"}}]}\n\ndata: [DONE]\n'
    const f = async () => new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } })
    const deltas: string[] = []
    const r = await chat(
      { kind: "openai", apiKey: "k" },
      { messages: [{ role: "user", content: "hi" }], stream: true, onDelta: (d) => deltas.push(d) },
      f,
    )
    expect(r.text).toBe("流式")
    expect(deltas.join("")).toBe("流式")
  })

  it("流式无内容时回退读取整体 JSON", async () => {
    const f = async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: "兜底" } }] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    const r = await chat({ kind: "openai", apiKey: "k" }, { messages: [{ role: "user", content: "hi" }], stream: true }, f)
    expect(r.text).toBe("兜底")
  })
})
