import { describe, expect, it, vi } from "vitest"
import {
  VENDORS,
  VENDOR_GROUPS,
  fetchVendorModels,
  isVisionModel,
  modelsEndpoint,
  parseModels,
  searchVendors,
  vendorOf,
  vendorsOfGroup,
} from "./vendors"
import { VENDOR_MARKS, vendorMark } from "./vendorLogos"
import { loadMyModels, loadVendorSlots, myModelList, withMyModel, withoutMyModel, AI_VENDOR_KEY, AI_MY_MODELS_KEY, type VendorSlots } from "./orchestrator"

const KINDS = new Set(["openai", "anthropic", "gemini"])

describe("vendors · 目录", () => {
  it("每条记录字段齐全、协议合法、id 唯一", () => {
    const seen = new Set<string>()
    for (const v of VENDORS) {
      expect(v.id).toMatch(/^[a-z0-9-]+$/)
      expect(seen.has(v.id)).toBe(false)
      seen.add(v.id)
      expect(KINDS.has(v.kind)).toBe(true)
      expect(VENDOR_GROUPS).toContain(v.group)
      expect(v.label.length).toBeGreaterThan(1)
    }
  })

  it("除自定义端点外都有 base 与推荐模型", () => {
    for (const v of VENDORS) {
      if (v.id === "custom") {
        expect(v.base).toBe("")
        continue
      }
      expect(v.base).toMatch(/^https?:\/\//)
      expect(v.def.length).toBeGreaterThan(0)
    }
  })

  it("内置清单非空且与推荐模型自洽", () => {
    for (const v of VENDORS) {
      if (v.id === "custom") continue
      expect(v.models.length).toBeGreaterThan(0)
      expect(v.models).toContain(v.def)
    }
  })

  it("三家分组都有厂商，且能按组取出", () => {
    for (const g of VENDOR_GROUPS) expect(vendorsOfGroup(g).length).toBeGreaterThan(0)
    expect(vendorsOfGroup("cn").some((v) => v.id === "deepseek-cn")).toBe(true)
    expect(vendorsOfGroup("intl").some((v) => v.id === "openai")).toBe(true)
    expect(vendorsOfGroup("local").some((v) => v.id === "ollama")).toBe(true)
  })

  it("国内主流厂商齐备（深度求索 / 智谱 / Kimi / 百炼 / 豆包 / 混元 / 千帆）", () => {
    for (const id of ["deepseek-cn", "zhipu", "moonshot", "bailian", "doubao", "hunyuan", "qianfan"]) {
      expect(vendorOf(id)).toBeTruthy()
    }
  })

  it("vendorOf / searchVendors 容错", () => {
    expect(vendorOf("不存在")).toBeNull()
    expect(vendorOf("")).toBeNull()
    expect(searchVendors("").length).toBe(VENDORS.length)
    expect(searchVendors("deepseek").map((v) => v.id)).toContain("deepseek-cn")
    expect(searchVendors("ollama").map((v) => v.id)).toContain("ollama")
  })
})

describe("vendors · 模型列表端点", () => {
  it("按协议推导端点，base 已带 /v1 时不重复拼", () => {
    const oa = vendorOf("openai")!
    expect(modelsEndpoint(oa)).toBe("https://api.openai.com/v1/models")
    const openrouter = vendorOf("openrouter")!
    expect(modelsEndpoint(openrouter)).toBe("https://openrouter.ai/api/v1/models")
    const gem = vendorOf("gemini")!
    expect(modelsEndpoint(gem)).toBe("https://generativelanguage.googleapis.com/v1beta/models")
    const ollama = vendorOf("ollama")!
    expect(modelsEndpoint(ollama)).toBe("http://localhost:11434/v1/models")
  })

  it("listPath 显式声明时优先", () => {
    const v = { ...vendorOf("openai")!, listPath: "/v2/models" }
    expect(modelsEndpoint(v)).toBe("https://api.openai.com/v2/models")
  })

  it("所有厂商的端点都不出现重复版本段", () => {
    for (const v of VENDORS) {
      if (!v.listable || !v.base) continue
      const u = modelsEndpoint(v)
      expect(u.includes("/v1/v1")).toBe(false)
      expect(u.includes("/v1beta/v1")).toBe(false)
      expect(u.endsWith("/models")).toBe(true)
    }
  })
})

describe("vendors · 响应解析", () => {
  it("OpenAI 形状：data[].id", () => {
    expect(parseModels("openai", { data: [{ id: "b" }, { id: "a" }] })).toEqual(["a", "b"])
  })

  it("Anthropic 形状：data[].id", () => {
    expect(parseModels("anthropic", { data: [{ id: "claude-x" }] })).toEqual(["claude-x"])
  })

  it("Gemini 形状：models[].name 并剥掉 models/ 前缀", () => {
    expect(parseModels("gemini", { models: [{ name: "models/gemini-2.0-flash" }] })).toEqual(["gemini-2.0-flash"])
  })

  it("裸数组与字符串项也能吃", () => {
    expect(parseModels("openai", ["z", "a"])).toEqual(["a", "z"])
    expect(parseModels("openai", [{ id: "x" }, "y"])).toEqual(["x", "y"])
  })

  it("去重 + 排序 + 垃圾输入不炸", () => {
    expect(parseModels("openai", { data: [{ id: "a" }, { id: "a" }, { id: "b" }] })).toEqual(["a", "b"])
    expect(parseModels("openai", null)).toEqual([])
    expect(parseModels("openai", { data: "nope" })).toEqual([])
    expect(parseModels("openai", { data: [{ nope: 1 }] })).toEqual([])
  })
})

describe("vendors · 视觉模型识别", () => {
  it("按名称特征识别视觉模型", () => {
    for (const id of ["qwen-vl-max", "ernie-2.5-vl-32k-preview", "pixtral-large-latest", "gpt-4o", "gemini-2.5-flash", "claude-sonnet-4-5"]) {
      expect(isVisionModel(id)).toBe(true)
    }
  })

  it("纯文本模型不误判", () => {
    for (const id of ["deepseek-chat", "gpt-3.5-turbo", "llama3.1", "yi-large", "step-2-16k"]) {
      expect(isVisionModel(id)).toBe(false)
    }
  })
})

describe("vendors · 拉取与回退", () => {
  const v = vendorOf("deepseek-cn")!

  it("成功时返回接口结果并标记 live", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ data: [{ id: "deepseek-chat" }] }), { status: 200 }))
    const res = await fetchVendorModels(v, "k", { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(res.live).toBe(true)
    expect(res.models).toEqual(["deepseek-chat"])
    expect(res.error).toBe("")
  })

  it("HTTP 失败回退到内置清单", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 401 }))
    const res = await fetchVendorModels(v, "k", { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(res.live).toBe(false)
    expect(res.error).toBe("http-401")
    expect(res.models).toContain("deepseek-chat")
  })

  it("网络异常 / CORS 拦截回退到内置清单", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("Failed to fetch")
    })
    const res = await fetchVendorModels(v, "k", { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(res.live).toBe(false)
    expect(res.error).toBe("network-or-cors")
    expect(res.models.length).toBeGreaterThan(0)
  })

  it("空列表回退", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200 }))
    const res = await fetchVendorModels(v, "k", { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(res.live).toBe(false)
    expect(res.error).toBe("empty-list")
  })

  it("无 Key / 无端点 / 自定义端点缺 base 时都不发请求", async () => {
    const fetchImpl = vi.fn()
    const noKey = await fetchVendorModels(v, "", { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(noKey.error).toBe("no-api-key")
    const noList = await fetchVendorModels(vendorOf("perplexity")!, "k", { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(noList.error).toBe("no-list-endpoint")
    const noBase = await fetchVendorModels(vendorOf("custom")!, "k", { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(noBase.error).toBe("no-base-url")
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it("本地厂商无 Key 仍可拉取", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ data: [{ id: "qwen3" }] }), { status: 200 }))
    const res = await fetchVendorModels(vendorOf("ollama")!, "", { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(res.live).toBe(true)
  })

  it("Gemini 把 Key 放查询串，Anthropic 走 x-api-key 头", async () => {
    const seen: { url: string; headers: Record<string, string> }[] = []
    const mk = () => async (url: string, init: RequestInit) => {
      seen.push({ url: String(url), headers: (init.headers || {}) as Record<string, string> })
      return new Response(JSON.stringify({ data: [{ id: "m" }] }), { status: 200 })
    }
    await fetchVendorModels(vendorOf("gemini")!, "GK", { fetchImpl: mk() as unknown as typeof fetch })
    expect(seen[0].url).toContain("key=GK")
    await fetchVendorModels(vendorOf("anthropic")!, "AK", { fetchImpl: mk() as unknown as typeof fetch })
    expect(seen[1].headers["x-api-key"]).toBe("AK")
    expect(seen[1].headers["anthropic-version"]).toBeTruthy()
  })
})

describe("vendorLogos · 标识", () => {
  it("每条记录都带可渲染内容", () => {
    for (const [id, m] of Object.entries(VENDOR_MARKS)) {
      expect(["img", "path", "mono"]).toContain(m.kind)
      if (m.kind === "img") expect(m.src?.startsWith("data:image/")).toBe(true)
      if (m.kind === "path") expect(m.d && m.d.length > 8).toBe(true)
      expect(id.length).toBeGreaterThan(0)
    }
  })

  it("主要厂商有官方标识", () => {
    for (const id of ["openai", "anthropic", "gemini", "deepseek-cn", "zhipu", "moonshot", "doubao", "qwen"]) {
      const m = vendorMark(id === "qwen" ? "bailian" : id)
      expect(m).toBeTruthy()
    }
    expect(vendorMark("不存在的厂商")).toBeNull()
  })

  it("DeepSeek 国内 / 国际共用同一枚标识", () => {
    expect(VENDOR_MARKS["deepseek-cn"].src).toBe(VENDOR_MARKS["deepseek-global"].src)
  })
})

describe("orchestrator · 每厂商配置与我的模型", () => {
  const mem = (init: Record<string, string> = {}) => {
    const store: Record<string, string> = { ...init }
    return { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v }, store }
  }

  it("空存储返回空表", () => {
    expect(loadVendorSlots(mem())).toEqual({})
    expect(loadMyModels(mem())).toEqual({})
  })

  it("往返读写每厂商的 key / base / 模型", () => {
    const s = mem()
    const slots: VendorSlots = { "deepseek-cn": { apiKey: "dk", baseUrl: "https://api.deepseek.com", model: "deepseek-reasoner" } }
    expect(loadVendorSlots(s) && true).toBe(true)
    s.setItem(AI_VENDOR_KEY, JSON.stringify(slots))
    expect(loadVendorSlots(s)).toEqual(slots)
  })

  it("损坏数据当空，不抛", () => {
    expect(loadVendorSlots(mem({ [AI_VENDOR_KEY]: "{oops" }))).toEqual({})
    expect(loadVendorSlots(mem({ [AI_VENDOR_KEY]: '"str"' }))).toEqual({})
    expect(loadVendorSlots(mem({ [AI_VENDOR_KEY]: '{"a":1}' }))).toEqual({})
    expect(loadMyModels(mem({ [AI_MY_MODELS_KEY]: "[]" }))).toEqual({})
  })

  it("我的模型：加入 / 去重 / 删除 / 上限", () => {
    let slots: VendorSlots = {}
    slots = withMyModel(slots, "zhipu", "glm-4-plus")
    expect(myModelList(slots, "zhipu")).toEqual(["glm-4-plus"])
    slots = withMyModel(slots, "zhipu", "glm-4-plus")
    expect(myModelList(slots, "zhipu")).toEqual(["glm-4-plus"])
    slots = withMyModel(slots, "zhipu", "glm-4-air")
    expect(myModelList(slots, "zhipu")).toEqual(["glm-4-plus", "glm-4-air"])
    slots = withoutMyModel(slots, "zhipu", "glm-4-plus")
    expect(myModelList(slots, "zhipu")).toEqual(["glm-4-air"])
    slots = withoutMyModel(slots, "zhipu", "glm-4-air")
    expect(slots.zhipu).toBeUndefined()
    let many: VendorSlots = {}
    for (let i = 0; i < 40; i++) many = withMyModel(many, "x", "m" + i)
    expect(myModelList(many, "x").length).toBe(30)
  })

  it("空厂商 id 或空模型名不写入", () => {
    expect(withMyModel({}, "", "m")).toEqual({})
    expect(withMyModel({}, "v", "   ")).toEqual({})
  })
})