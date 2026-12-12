import { describe, expect, it } from "vitest"
import { buildRegistry, kindOfNpm, parseModelsDev, parseOpencodeAuth } from "./registry"
import { VENDORS } from "./vendors"

const mdJson = JSON.stringify({
  meta: { id: "meta" },
  anthropic: {
    id: "anthropic",
    name: "Anthropic",
    npm: "@ai-sdk/anthropic",
    api: "https://api.anthropic.com/v1",
    env: ["ANTHROPIC_API_KEY"],
    models: {
      "claude-sonnet-4-5": { id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5", limit: { context: 200000 }, reasoning: true, tool_call: true, attachment: true },
      "claude-haiku-4-5": { id: "claude-haiku-4-5", name: "Claude Haiku 4.5", limit: { context: 200000 } },
    },
  },
  myproxy: {
    id: "myproxy",
    name: "My Proxy",
    npm: "@ai-sdk/openai-compatible",
    api: "https://proxy.local/v1",
    models: { "qwen3-32b": { id: "qwen3-32b", name: "Qwen3 32B" } },
  },
})

describe("parseModelsDev", () => {
  it("跳过 meta，读出 provider 与模型清单", () => {
    const list = parseModelsDev(mdJson)
    expect(list.map((p) => p.id)).toEqual(["anthropic", "myproxy"])
    expect(list[0].models.map((m) => m.id)).toEqual(["claude-haiku-4-5", "claude-sonnet-4-5"])
    expect(list[0].models.find((m) => m.id === "claude-sonnet-4-5")).toMatchObject({
      context: 200000,
      reasoning: true,
      tool: true,
      vision: true,
    })
  })

  it("坏 JSON / 非对象 → 空数组，不抛", () => {
    expect(parseModelsDev("{oops")).toEqual([])
    expect(parseModelsDev("[]")).toEqual([])
  })

  it("没有 models 的 provider 不占位", () => {
    expect(parseModelsDev(JSON.stringify({ x: { id: "x", name: "X", models: {} } }))).toEqual([])
  })
})

describe("kindOfNpm", () => {
  it("认得出 anthropic / google，其余按 openai 兼容", () => {
    expect(kindOfNpm("@ai-sdk/anthropic")).toBe("anthropic")
    expect(kindOfNpm("@ai-sdk/google")).toBe("gemini")
    expect(kindOfNpm("@ai-sdk/openai-compatible")).toBe("openai")
    expect(kindOfNpm("")).toBe("openai")
  })
})

describe("parseOpencodeAuth", () => {
  it("读 key 与 oauth 两种凭据", () => {
    const a = parseOpencodeAuth(JSON.stringify({ anthropic: { type: "api", key: "sk-1" }, github: { type: "oauth" } }))
    expect(a.kind).toEqual({ anthropic: "key", github: "oauth" })
    expect(a.key).toEqual({ anthropic: "sk-1" })
  })

  it("坏 JSON → 空", () => {
    expect(parseOpencodeAuth("{")).toEqual({ kind: {}, key: {} })
  })
})

describe("buildRegistry · 三层合并", () => {
  const md = parseModelsDev(mdJson)

  it("★ 有凭据的 provider 排在最前（用户先选自己有的）", () => {
    const reg = buildRegistry({
      vendors: VENDORS,
      modelsDev: md,
      config: [],
      auth: { kind: { anthropic: "key" }, key: { anthropic: "sk-1" } },
    })
    expect(reg[0].id).toBe("anthropic")
    expect(reg[0].auth).toBe("key")
    // 没凭据的内置厂商仍然在列表里（只是排在后面）
    expect(reg.some((p) => p.id === "openai" && p.auth === "none")).toBe(true)
  })

  it("★ 模型清单以 models.dev 为准（这就是「读不全」的修复）", () => {
    const reg = buildRegistry({ vendors: VENDORS, modelsDev: md, config: [], auth: { kind: {}, key: {} } })
    const a = reg.find((p) => p.id === "anthropic")!
    // 内置表里只有 5 个，models.dev 给的这两个必须都在
    expect(a.models.map((m) => m.id)).toContain("claude-sonnet-4-5")
    expect(a.models.map((m) => m.id)).toContain("claude-haiku-4-5")
    // 内置表里 models.dev 没有的也不能丢
    expect(a.models.length).toBeGreaterThan(md[0].models.length)
  })

  it("opencode config 的 baseURL / apiKey 覆盖默认值，额外模型追加", () => {
    const reg = buildRegistry({
      vendors: VENDORS,
      modelsDev: md,
      config: [{ id: "anthropic", name: "Anthropic", baseUrl: "https://relay.local", apiKey: "sk-2", models: ["claude-3-opus"] }],
      auth: { kind: {}, key: {} },
    })
    const a = reg.find((p) => p.id === "anthropic")!
    expect(a.base).toBe("https://relay.local")
    expect(a.auth).toBe("key")
    expect(a.source).toBe("opencode")
    expect(a.models.map((m) => m.id)).toContain("claude-3-opus")
  })

  it("自定义 provider（不在内置表里）也能进来", () => {
    const reg = buildRegistry({ vendors: VENDORS, modelsDev: md, config: [], auth: { kind: {}, key: {} } })
    const p = reg.find((x) => x.id === "myproxy")!
    expect(p.kind).toBe("openai")
    expect(p.models.map((m) => m.id)).toEqual(["qwen3-32b"])
  })
})
