import { describe, expect, it, vi } from "vitest"
import {
  AI_LEGACY_KEY,
  AI_PRESETS,
  AI_SETTINGS_KEY,
  DEFAULT_AI_SETTINGS,
  applyDesign,
  chatOnce,
  designFromImage,
  generateDesign,
  loadAiSettings,
  saveAiSettings,
  settingsToConfig,
  usageView,
  writeNote,
  writePageDesc,
  type AiSettings,
} from "./orchestrator"
import { doc, page } from "../../test/factory"

const jsonFetch = (payload: unknown, status = 200) =>
  (async () => ({ ok: status < 400, status, json: async () => payload, text: async () => JSON.stringify(payload) })) as unknown as typeof fetch

const DESIGN = {
  screens: [
    {
      name: "首页",
      w: 412,
      h: 892,
      nodes: [
        { kind: "appbar", x: 0, y: 0, w: 412, h: 88, text: "发现" },
        { kind: "primary", x: 16, y: 200, w: 380, h: 56, text: "进入" },
      ],
    },
  ],
}

const reply = (content: string) => jsonFetch({ choices: [{ message: { content } }], usage: { prompt_tokens: 12, completion_tokens: 34 } })

const settings = (p: Partial<AiSettings> = {}): AiSettings => ({ ...DEFAULT_AI_SETTINGS, apiKey: "k", stream: false, model: "gpt-4o-mini", ...p })

const baseDoc = () => doc({ pages: [page({ id: "p1", name: "旧页", comps: [] })], activePage: "p1" })

describe("ai/orchestrator · 设置持久化", () => {
  it("空存储返回默认值", () => {
    expect(loadAiSettings(null)).toEqual(DEFAULT_AI_SETTINGS)
  })

  it("保存后可读回", () => {
    const store: Record<string, string> = {}
    const storage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v } }
    const s = settings({ apiKey: "abc", model: "m" })
    expect(saveAiSettings(storage, s)).toBe(true)
    expect(store[AI_SETTINGS_KEY]).toBeTruthy()
    expect(loadAiSettings(storage)).toEqual(s)
  })

  it("迁移旧版 AiPanel 配置字段", () => {
    const store: Record<string, string> = { [AI_LEGACY_KEY]: JSON.stringify({ provider: "deepseek", base: "http://x", model: "m", key: "kk" }) }
    const storage = { getItem: (k: string) => store[k] ?? null, setItem: () => void 0 }
    const s = loadAiSettings(storage)
    expect(s.provider).toBe("openai")
    expect(s.baseUrl).toBe("http://x")
    expect(s.apiKey).toBe("kk")
  })

  it("损坏 JSON 回退默认", () => {
    const storage = { getItem: () => "{", setItem: () => void 0 }
    expect(loadAiSettings(storage)).toEqual(DEFAULT_AI_SETTINGS)
  })

  it("saveAiSettings 配额异常时返回 false", () => {
    expect(saveAiSettings({ getItem: () => null, setItem: () => { throw new Error("q") } }, settings())).toBe(false)
  })

  it("settingsToConfig 映射空串为 undefined", () => {
    const c = settingsToConfig(settings({ baseUrl: "", model: "" }))
    expect(c.baseUrl).toBeUndefined()
    expect(c.model).toBeUndefined()
    expect(c.kind).toBe("openai")
  })

  it("AI_PRESETS 含主流服务商", () => {
    expect(AI_PRESETS.map((p) => p.label)).toEqual(expect.arrayContaining(["OpenAI", "Anthropic Claude", "Google Gemini"]))
  })
})

describe("ai/orchestrator · 成本估算", () => {
  it("usageView 使用返回用量并计算成本", () => {
    const v = usageView({ text: "hi", model: "gpt-4o-mini", usage: { input: 1000, output: 2000 }, ms: 5, attempts: 1 }, "", "")
    expect(v.input).toBe(1000)
    expect(v.output).toBe(2000)
    expect(v.cost).toBeGreaterThan(0)
    expect(v.model).toBe("gpt-4o-mini")
  })

  it("未知模型无价格时 cost 为 null 并回退估算 token", () => {
    const v = usageView({ text: "x".repeat(40), model: "unknown-model-xyz", usage: { input: 0, output: 0 }, ms: 1, attempts: 1 }, "abc", "abcd")
    expect(v.cost).toBeNull()
    expect(v.input).toBeGreaterThan(0)
  })
})

describe("ai/orchestrator · 生成流程", () => {
  it("缺少 Key 抛 ConfigError", async () => {
    await expect(generateDesign("x", { settings: settings({ apiKey: "" }), doc: baseDoc(), fetchImpl: jsonFetch({}) })).rejects.toMatchObject({ name: "ConfigError" })
  })

  it("一句话生成：解析 JSON 并返回设计", async () => {
    const r = await generateDesign("登录页", {
      settings: settings(),
      doc: baseDoc(),
      fetchImpl: reply("```json\n" + JSON.stringify(DESIGN) + "\n```"),
    })
    expect(r.ok).toBe(true)
    expect(r.design.screens.length).toBe(1)
    expect(r.usage.output).toBe(34)
  })

  it("模型返回非 JSON 时给出结构化失败", async () => {
    const r = await generateDesign("x", { settings: settings(), doc: baseDoc(), fetchImpl: reply("抱歉我不能") })
    expect(r.ok).toBe(false)
    expect(r.error).toContain("JSON")
  })

  it("流式回调累积全文", async () => {
    const enc = new TextEncoder()
    const sse = [
      'data: {"choices":[{"delta":{"content":"{\\"screens\\":"}}]}\n',
      'data: {"choices":[{"delta":{"content":"[]}"}}]}\n',
      "data: [DONE]\n",
    ]
    const fetchImpl = (async () => {
      const body = new ReadableStream({
        start(c) {
          for (const s of sse) c.enqueue(enc.encode(s))
          c.close()
        },
      })
      return { ok: true, status: 200, body }
    }) as unknown as typeof fetch
    let seen = ""
    const r = await generateDesign("x", { settings: settings({ stream: true }), doc: baseDoc(), fetchImpl, onDelta: (_d, full) => { seen = full } })
    expect(seen).toContain("screens")
    expect(r.ok).toBe(false)
  })

  it("图生稿走多模态消息", async () => {
    let body = ""
    const fetchImpl = (async (_u: string, init: { body: string }) => {
      body = init.body
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(DESIGN) } }] }) }
    }) as unknown as typeof fetch
    const r = await designFromImage("data:image/png;base64,AAAA", "image/png", { settings: settings({ provider: "openai" }), doc: baseDoc(), fetchImpl })
    expect(r.ok).toBe(true)
    expect(body).toContain("image_url")
  })

  it("对话式迭代：文本回复 + 检测到设计", async () => {
    const r = await chatOnce([], "改成深色", { settings: settings(), doc: baseDoc(), fetchImpl: reply("好的\n" + JSON.stringify(DESIGN)) })
    expect(r.text).toContain("好的")
    expect(r.design?.ok).toBe(true)
  })

  it("对话无设计时 design 为 null", async () => {
    const r = await chatOnce([], "你好", { settings: settings(), doc: baseDoc(), fetchImpl: reply("你好，有什么可以帮你") })
    expect(r.design).toBeNull()
  })

  it("写备注与页面描述会清洗引号", async () => {
    const note = await writeNote({ kind: "button", label: "登录" }, { settings: settings(), doc: baseDoc(), fetchImpl: reply("“点击进入首页”") })
    expect(note).toBe("点击进入首页")
    const desc = await writePageDesc({ name: "首页", w: 412, h: 892, comps: 3 }, { settings: settings(), doc: baseDoc(), fetchImpl: reply("登录页面") })
    expect(desc).toBe("登录页面")
  })

  it("applyDesign 追加页面", () => {
    const r = applyDesign(DESIGN as never, baseDoc(), "append")
    expect(r.addedPages).toBe(1)
  })

  it("HTTP 错误抛出带提示的 ProviderError", async () => {
    await expect(
      generateDesign("x", { settings: settings(), doc: baseDoc(), fetchImpl: jsonFetch({ error: { message: "bad key" } }, 401) }),
    ).rejects.toMatchObject({ name: "ProviderError" })
  })

  it("网络异常抛出 ProviderError", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("Failed to fetch")
    }) as unknown as typeof fetch
    await expect(generateDesign("x", { settings: settings(), doc: baseDoc(), fetchImpl })).rejects.toMatchObject({ name: "ProviderError" })
  })

  it("取消信号触发 AbortError", async () => {
    const ac = new AbortController()
    const fetchImpl = (async () => {
      ac.abort()
      throw Object.assign(new Error("Aborted"), { name: "AbortError" })
    }) as unknown as typeof fetch
    await expect(generateDesign("x", { settings: settings(), doc: baseDoc(), signal: ac.signal, fetchImpl })).rejects.toMatchObject({ name: "AbortError" })
  })
})
