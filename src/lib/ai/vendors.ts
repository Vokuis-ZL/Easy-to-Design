import type { ProviderKind } from "./provider"

/** 厂商分组：国外 / 国内 / 本地与聚合 */
export type VendorGroup = "intl" | "cn" | "local"

export interface Vendor {
  /** 稳定 id，写进 localStorage 的键，勿改 */
  id: string
  /** 英文原名，界面不翻译（业界惯例） */
  label: string
  group: VendorGroup
  /** 线协议：复用现有三套请求构造 */
  kind: ProviderKind
  base: string
  /** 该厂商的推荐模型（拉取失败时的兜底，也是首选项） */
  def: string
  /** 是否有可用的模型列表端点；false 时只能读内置清单 */
  listable: boolean
  /** 模型列表路径，缺省按协议推导 */
  listPath?: string
  /** 内置静态清单：拉取失败 / 该厂商不提供列表端点时使用 */
  models: string[]
}

export const VENDOR_GROUPS: VendorGroup[] = ["intl", "cn", "local"]

export const VENDORS: Vendor[] = [
  {
    id: "openai",
    label: "OpenAI",
    group: "intl",
    kind: "openai",
    base: "https://api.openai.com",
    def: "gpt-4o-mini",
    listable: true,
    models: ["gpt-4o", "gpt-4o-mini", "gpt-4.1", "gpt-4.1-mini", "gpt-4.1-nano", "o3", "o4-mini", "o3-mini", "chatgpt-4o-latest"],
  },
  {
    id: "anthropic",
    label: "Anthropic Claude",
    group: "intl",
    kind: "anthropic",
    base: "https://api.anthropic.com",
    def: "claude-sonnet-4-5",
    listable: true,
    models: ["claude-opus-4-1", "claude-sonnet-4-5", "claude-haiku-4-5", "claude-3-7-sonnet-latest", "claude-3-5-haiku-latest"],
  },
  {
    id: "gemini",
    label: "Google Gemini",
    group: "intl",
    kind: "gemini",
    base: "https://generativelanguage.googleapis.com",
    def: "gemini-2.0-flash",
    listable: true,
    models: ["gemini-2.5-pro", "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash", "gemini-2.0-flash-lite"],
  },
  {
    id: "xai",
    label: "xAI Grok",
    group: "intl",
    kind: "openai",
    base: "https://api.x.ai",
    def: "grok-4",
    listable: true,
    models: ["grok-4", "grok-4-fast", "grok-3", "grok-3-mini", "grok-2-vision-1212"],
  },
  {
    id: "mistral",
    label: "Mistral",
    group: "intl",
    kind: "openai",
    base: "https://api.mistral.ai",
    def: "mistral-large-latest",
    listable: true,
    models: ["mistral-large-latest", "mistral-medium-latest", "mistral-small-latest", "pixtral-large-latest", "ministral-8b-latest"],
  },
  {
    id: "perplexity",
    label: "Perplexity",
    group: "intl",
    kind: "openai",
    base: "https://api.perplexity.ai",
    def: "sonar",
    listable: false,
    models: ["sonar", "sonar-pro", "sonar-reasoning", "sonar-reasoning-pro", "sonar-deep-research"],
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    group: "intl",
    kind: "openai",
    base: "https://openrouter.ai/api/v1",
    def: "openai/gpt-4o-mini",
    listable: true,
    models: ["openai/gpt-4o-mini", "anthropic/claude-sonnet-4.5", "google/gemini-2.5-flash", "deepseek/deepseek-chat", "qwen/qwen-2.5-72b-instruct"],
  },
  {
    id: "together",
    label: "Together AI",
    group: "intl",
    kind: "openai",
    base: "https://api.together.xyz",
    def: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    listable: true,
    models: ["meta-llama/Llama-3.3-70B-Instruct-Turbo", "meta-llama/Llama-3.1-405B-Instruct-Turbo", "Qwen/Qwen2.5-72B-Instruct-Turbo", "mistralai/Mixtral-8x22B-Instruct-v0.1"],
  },
  {
    id: "groq",
    label: "Groq",
    group: "intl",
    kind: "openai",
    base: "https://api.groq.com/openai",
    def: "llama-3.3-70b-versatile",
    listable: true,
    models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "openai/gpt-oss-120b", "qwen/qwen3-32b", "moonshotai/kimi-k2-instruct"],
  },
  {
    id: "fireworks",
    label: "Fireworks AI",
    group: "intl",
    kind: "openai",
    base: "https://api.fireworks.ai/inference/v1",
    def: "accounts/fireworks/models/kimi-k2-instruct",
    listable: true,
    models: ["accounts/fireworks/models/kimi-k2-instruct", "accounts/fireworks/models/deepseek-v3", "accounts/fireworks/models/qwen3-235b-a22b"],
  },
  {
    id: "cohere",
    label: "Cohere",
    group: "intl",
    kind: "openai",
    base: "https://api.cohere.com/compatibility/v1",
    def: "command-a-03-2025",
    listable: false,
    models: ["command-a-03-2025", "command-r7b-12-2024", "command-r-plus-04-2024", "embed-english-v3.0"],
  },
  {
    id: "deepseek-global",
    label: "DeepSeek",
    group: "intl",
    kind: "openai",
    base: "https://api.deepseek.com",
    def: "deepseek-chat",
    listable: true,
    models: ["deepseek-chat", "deepseek-reasoner"],
  },
  {
    id: "bailian",
    label: "阿里百炼 · 通义千问",
    group: "cn",
    kind: "openai",
    base: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    def: "qwen-plus",
    listable: false,
    models: ["qwen-max", "qwen-plus", "qwen-turbo", "qwen-long", "qwen-vl-max", "qwen-vl-plus", "qwen2.5-vl-72b-instruct", "qwen-omni-turbo"],
  },
  {
    id: "deepseek-cn",
    label: "DeepSeek 深度求索",
    group: "cn",
    kind: "openai",
    base: "https://api.deepseek.com",
    def: "deepseek-chat",
    listable: true,
    models: ["deepseek-chat", "deepseek-reasoner"],
  },
  {
    id: "zhipu",
    label: "智谱 GLM",
    group: "cn",
    kind: "openai",
    base: "https://open.bigmodel.cn/api/paas/v4",
    def: "glm-4-plus",
    listable: true,
    models: ["glm-4-plus", "glm-4-air", "glm-4-flash", "glm-4v-plus", "glm-4v-flash", "glm-4.5", "glm-4.5-air"],
  },
  {
    id: "moonshot",
    label: "Moonshot Kimi",
    group: "cn",
    kind: "openai",
    base: "https://api.moonshot.cn",
    def: "kimi-k2-0905-preview",
    listable: true,
    models: ["kimi-k2-0905-preview", "kimi-k2-turbo-preview", "moonshot-v1-128k", "moonshot-v1-32k", "moonshot-v1-8k", "kimi-latest"],
  },
  {
    id: "doubao",
    label: "字节豆包 · 火山方舟",
    group: "cn",
    kind: "openai",
    base: "https://ark.cn-beijing.volces.com/api/v3",
    def: "doubao-seed-1-6-250615",
    listable: false,
    models: ["doubao-seed-1-6-250615", "doubao-1-5-pro-32k-250115", "doubao-1-5-lite-32k-250115", "doubao-1-5-vision-pro-250428"],
  },
  {
    id: "minimax",
    label: "MiniMax",
    group: "cn",
    kind: "openai",
    base: "https://api.minimax.chat",
    def: "abab6.5s-chat",
    listable: false,
    models: ["abab6.5s-chat", "abab6.5g-chat", "abab5.5-chat", "MiniMax-Text-01"],
  },
  {
    id: "siliconflow",
    label: "硅基流动 SiliconFlow",
    group: "cn",
    kind: "openai",
    base: "https://api.siliconflow.cn/v1",
    def: "Qwen/Qwen2.5-7B-Instruct",
    listable: true,
    models: ["Qwen/Qwen2.5-7B-Instruct", "Qwen/Qwen2.5-72B-Instruct", "deepseek-ai/DeepSeek-V3", "deepseek-ai/DeepSeek-R1", "THUDM/glm-4-9b-chat"],
  },
  {
    id: "hunyuan",
    label: "腾讯混元",
    group: "cn",
    kind: "openai",
    base: "https://api.hunyuan.cloud.tencent.com/v1",
    def: "hunyuan-turbos-latest",
    listable: false,
    models: ["hunyuan-turbos-latest", "hunyuan-turbo-latest", "hunyuan-standard-latest", "hunyuan-vision-latest"],
  },
  {
    id: "qianfan",
    label: "百度千帆 · 文心",
    group: "cn",
    kind: "openai",
    base: "https://qianfan.baidubce.com/v2",
    def: "ernie-4.5-turbo-128k",
    listable: false,
    models: ["ernie-4.5-turbo-128k", "ernie-4.5-8k-preview", "ernie-4.0-8k-preview", "ernie-2.5-vl-32k-preview"],
  },
  {
    id: "stepfun",
    label: "阶跃星辰 Step",
    group: "cn",
    kind: "openai",
    base: "https://api.stepfun.com/v1",
    def: "step-2-16k",
    listable: true,
    models: ["step-2-16k", "step-1v-turbo", "step-1-8k", "step-1-mini"],
  },
  {
    id: "yi",
    label: "零一万物 Yi",
    group: "cn",
    kind: "openai",
    base: "https://api.lingyiwanwu.com/v1",
    def: "yi-large",
    listable: false,
    models: ["yi-large", "yi-light", "yi-vision", "yi-1.5-103k-chat"],
  },
  {
    id: "baichuan",
    label: "百川智能 Baichuan",
    group: "cn",
    kind: "openai",
    base: "https://api.baichuan-ai.com/v1",
    def: "Baichuan4",
    listable: false,
    models: ["Baichuan4", "Baichuan4-Turbo", "Baichuan3-Turbo", "Baichuan-Mini"],
  },
  {
    id: "spark",
    label: "讯飞星火",
    group: "cn",
    kind: "openai",
    base: "https://spark-api-open.xf-yun.com/v1",
    def: "4.0Ultra",
    listable: false,
    models: ["4.0Ultra", "max", "Max-32k", "lite", "x1", "x1.5"],
  },
  {
    id: "sensetime",
    label: "商汤日日新",
    group: "cn",
    kind: "openai",
    base: "https://api.sensenova.cn/v1",
    def: "SenseChat-V5",
    listable: false,
    models: ["SenseChat-V5", "SenseChat-5-Think", "SenseNova-V6-5-Pro", "SenseNova-V6-5-Lite"],
  },
  {
    id: "ollama",
    label: "Ollama 本地",
    group: "local",
    kind: "openai",
    base: "http://localhost:11434/v1",
    def: "qwen3",
    listable: true,
    models: ["qwen3", "llama3.1", "gemma3", "deepseek-r1", "qwen2.5vl"],
  },
  {
    id: "lmstudio",
    label: "LM Studio 本地",
    group: "local",
    kind: "openai",
    base: "http://localhost:1234/v1",
    def: "local-model",
    listable: true,
    models: ["local-model"],
  },
  {
    id: "custom",
    label: "自定义 OpenAI 兼容",
    group: "local",
    kind: "openai",
    base: "",
    def: "",
    listable: true,
    models: [],
  },
]

const BY_ID = new Map(VENDORS.map((v) => [v.id, v]))

export function vendorOf(id: string): Vendor | null {
  return BY_ID.get(String(id || "").trim()) || null
}

export function vendorsOfGroup(group: VendorGroup): Vendor[] {
  return VENDORS.filter((v) => v.group === group)
}

export function searchVendors(q: string): Vendor[] {
  const s = String(q || "").trim().toLowerCase()
  if (!s) return VENDORS.slice()
  return VENDORS.filter((v) => v.label.toLowerCase().includes(s) || v.id.includes(s) || v.def.toLowerCase().includes(s))
}

/** 从拉取结果里按模型名特征判断是否支持视觉输入；判不准就当不支持 */
export function isVisionModel(id: string): boolean {
  const s = String(id || "").toLowerCase()
  return /(^|[-_/])(vl|vision|omni|multimodal|mm)(-|$)/.test(s) || /gpt-4o|gpt-4\.1|gpt-5|gemini|claude|pixtral|ernie-4\.5|ernie-2\.5-vl|sonar|grok-2-vision|kimi-vl|nova-(lite|pro)-vision/.test(s)
}

const ANTHROPIC_VERSION = "2023-06-01"

function trimSlash(s: string): string {
  return s.trim().replace(/\/+$/, "")
}

/** 模型列表端点：未声明时按协议推导；base 自带 /v1 之类后缀时不重复拼 */
export function modelsEndpoint(v: Vendor): string {
  const base = trimSlash(v.base)
  if (v.listPath) return base + v.listPath
  if (v.kind === "gemini") return /\/v1beta$/.test(base) ? base + "/models" : base + "/v1beta/models"
  return /\/v\d+$/.test(base) ? base + "/models" : base + "/v1/models"
}

/** 三种协议的响应形状统一拉平成模型 id 列表 */
export function parseModels(kind: ProviderKind, payload: unknown): string[] {
  const out: string[] = []
  const push = (v: unknown) => {
    if (typeof v !== "string") return
    const id = v.trim()
    if (!id) return
    out.push(id.replace(/^models\//, ""))
  }
  if (Array.isArray(payload)) {
    for (const it of payload) {
      if (typeof it === "string") push(it)
      else if (it && typeof it === "object") push((it as { id?: unknown; name?: unknown }).id ?? (it as { name?: unknown }).name)
    }
  } else if (payload && typeof payload === "object") {
    const root = payload as { data?: unknown; models?: unknown }
    if (Array.isArray(root.data)) return parseModels(kind, root.data)
    if (Array.isArray(root.models)) return parseModels(kind, root.models)
  }
  const seen = new Set<string>()
  return out.filter((id) => (seen.has(id) ? false : (seen.add(id), true))).sort()
}

export interface FetchModelsResult {
  models: string[]
  /** true = 来自接口；false = 回退到内置清单 */
  live: boolean
  error: string
}

export interface FetchModelsDeps {
  fetchImpl?: typeof fetch
  signal?: AbortSignal
  timeoutMs?: number
}

/**
 * 拉取厂商的模型列表；任何一步失败都回退到内置清单，绝不让界面拿不到模型。
 * 浏览器直连受 CORS 限制（实测 DeepSeek / 智谱 / Kimi / OpenRouter 均带
 * Access-Control-Allow-Origin，阿里百炼无 models 端点），所以回退是常态而非异常。
 */
export async function fetchVendorModels(v: Vendor, apiKey: string, deps: FetchModelsDeps = {}): Promise<FetchModelsResult> {
  const fallback = (error: string): FetchModelsResult => ({ models: v.models.slice(), live: false, error })
  if (!v.listable) return fallback("no-list-endpoint")
  const key = String(apiKey || "").trim()
  if (!key && v.group !== "local") return fallback("no-api-key")
  if (!trimSlash(v.base)) return fallback("no-base-url")
  const doFetch = deps.fetchImpl || (typeof fetch === "function" ? fetch : null)
  if (!doFetch) return fallback("no-fetch")
  const url = modelsEndpoint(v)
  const headers: Record<string, string> = { accept: "application/json" }
  const request: RequestInit = { method: "GET", headers, signal: deps.signal }
  if (v.kind === "anthropic") {
    headers["x-api-key"] = key
    headers["anthropic-version"] = ANTHROPIC_VERSION
  } else if (v.kind !== "gemini") {
    headers.authorization = "Bearer " + key
  }
  const ctrl = typeof AbortController === "function" ? new AbortController() : null
  const timer = deps.timeoutMs ? setTimeout(() => ctrl?.abort(), deps.timeoutMs) : null
  const target = v.kind === "gemini" ? url + "?key=" + encodeURIComponent(key) : url
  try {
    const res = await doFetch(target, {
      ...request,
      headers,
      signal: deps.signal || ctrl?.signal,
    })
    if (!res.ok) return fallback("http-" + res.status)
    const models = parseModels(v.kind, await res.json())
    if (!models.length) return fallback("empty-list")
    return { models, live: true, error: "" }
  } catch {
    return fallback("network-or-cors")
  } finally {
    if (timer) clearTimeout(timer)
  }
}