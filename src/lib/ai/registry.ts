/**
 * 模型目录 —— **照 opencode 的那套来源顺序**拼出来。
 *
 * ## opencode 是怎么知道「有哪些厂商、每个厂商有哪些模型」的
 *
 * 1. **models.dev** 是唯一真相：`https://models.dev/api.json` 里每个 provider 带
 *    `npm`（用哪个 AI SDK 包）、`api`（默认 baseURL）、`env`（认哪个环境变量）、
 *    以及 `models` 的完整清单（含上下文长度、是否支持推理/工具/视觉）。
 * 2. **凭据**在 `auth.json`（`~/.local/share/opencode/auth.json`），形如
 *    `{ "anthropic": { "type": "api", "key": "sk-…" } }`。
 * 3. **自定义 provider** 写在 `opencode.json` 的 `provider.<id>`（baseURL / apiKey /
 *    额外 models）—— 这一层是**追加**，不是替代。
 *
 * 三者合起来才是 opencode 里看到的那个列表。之前这里只读了第 3 层，
 * 于是「从 opencode 导入」只能拿到用户在 config 里手写过的那几个模型 ——
 * 内置的几十个全丢了。这就是「模型列表读不全」的全部原因。
 *
 * ## 边界
 *
 * - **只读**：不写 opencode 的任何文件（`auth.json` 只解析，不回写）。
 * - **可离线**：models.dev 拉不到就用上次缓存，再不行就用内置 `VENDORS`。
 * - **可测**：解析与合并是纯函数（`parseModelsDev` / `buildRegistry`），
 *   网络与文件读取在外面。
 */
import { httpFetch, readTextFile } from "../platform"
import type { Vendor } from "./vendors"
import type { ProviderKind } from "./provider"

export interface RegistryModel {
  id: string
  name: string
  /** 上下文窗口（tokens）。0 = 未知 */
  context: number
  /** 支持思考 / 推理 */
  reasoning: boolean
  /** 支持工具调用 */
  tool: boolean
  /** 支持图片输入 */
  vision: boolean
}

export interface RegistryProvider {
  id: string
  name: string
  kind: ProviderKind
  base: string
  /** 凭据来源。`none` = 还没接（仍列出，用户点进去填 Key） */
  auth: "key" | "oauth" | "none"
  /** 内置厂商表里的同名条目（有就复用它的小组 / 推荐模型） */
  vendor: Vendor | null
  models: RegistryModel[]
  /** 这份条目的主要来源 */
  source: "opencode" | "models-dev" | "builtin"
}

interface ModelsDevProvider {
  id: string
  name: string
  npm?: string
  api?: string
  env?: string[]
  models: RegistryModel[]
}

export const MODELS_DEV_URL = "https://models.dev/api.json"
/** 缓存键。`v1` 留给结构变更时作废旧缓存。 */
export const MODELS_DEV_CACHE = "etd.modelsdev.v1"
/** 缓存有效期：一天。模型目录变动不频繁，一天足够新。 */
const TTL = 24 * 60 * 60 * 1000

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "")
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0)

/**
 * npm 包名 → 我们这边支持的三种线协议。
 *
 * models.dev 的 provider 用的是 AI SDK 的包名。这里只认得出「协议」这一层，
 * 认不出的（`@ai-sdk/openai-compatible`、各家自定义包）一律按 openai 兼容处理 ——
 * 它们绝大多数就是 OpenAI 形状的 `/chat/completions`。
 */
export function kindOfNpm(npm: string): ProviderKind {
  const s = npm.toLowerCase()
  if (s.includes("anthropic")) return "anthropic"
  if (s.includes("google")) return "gemini"
  return "openai"
}

/** 解析 models.dev 的 api.json。字段缺失一律给安全默认值，不抛。 */
export function parseModelsDev(raw: string): ModelsDevProvider[] {
  let root: unknown
  try {
    root = JSON.parse(raw)
  } catch {
    return []
  }
  const map = asRecord(root)
  if (!map) return []
  const out: ModelsDevProvider[] = []
  for (const [id, entry] of Object.entries(map)) {
    // `meta` 是 models.dev 自己的元信息，不是 provider
    if (id === "meta") continue
    const v = asRecord(entry)
    if (!v) continue
    const models = asRecord(v.models) || {}
    const list: RegistryModel[] = []
    for (const [mid, m] of Object.entries(models)) {
      const mv = asRecord(m) || {}
      const limit = asRecord(mv.limit)
      list.push({
        id: mid,
        name: str(mv.name) || mid,
        context: num(limit?.context),
        reasoning: mv.reasoning === true,
        tool: mv.tool_call === true,
        vision: mv.attachment === true,
      })
    }
    if (!list.length) continue
    // 模型按名字排：同厂的模型 id 往往带版本号，名字排更接近「从新到旧」
    list.sort((a, b) => a.name.localeCompare(b.name))
    out.push({
      id,
      name: str(v.name) || id,
      npm: str(v.npm),
      api: str(v.api),
      env: Array.isArray(v.env) ? (v.env as unknown[]).filter((x): x is string => typeof x === "string") : [],
      models: list,
    })
  }
  out.sort((a, b) => a.name.localeCompare(b.name))
  return out
}

export interface OpencodeConfigProvider {
  id: string
  name: string
  baseUrl: string
  apiKey: string
  models: string[]
}

export interface OpencodeAuth {
  /** providerId → 凭据类型。**Key 本身不离开本模块** */
  kind: Record<string, "key" | "oauth">
  /** providerId → key（只用于填表单） */
  key: Record<string, string>
}

export function parseOpencodeAuth(raw: string): OpencodeAuth {
  const empty: OpencodeAuth = { kind: {}, key: {} }
  let root: unknown
  try {
    root = JSON.parse(raw)
  } catch {
    return empty
  }
  const map = asRecord(root)
  if (!map) return empty
  for (const [id, entry] of Object.entries(map)) {
    const v = asRecord(entry)
    if (!v) continue
    const type = str(v.type)
    const key = str(v.key)
    if (key) {
      empty.kind[id] = "key"
      empty.key[id] = key
    } else if (type === "oauth") {
      empty.kind[id] = "oauth"
    }
  }
  return empty
}

/**
 * 合并三层来源。纯函数 —— 顺序即优先级：
 * **内置厂商表**（决定分组/推荐模型）→ **models.dev**（决定完整模型清单）→
 * **opencode config**（用户的覆盖：baseURL / apiKey / 额外模型）。
 */
export function buildRegistry(input: {
  vendors: Vendor[]
  modelsDev: ModelsDevProvider[]
  config: OpencodeConfigProvider[]
  auth: OpencodeAuth
}): RegistryProvider[] {
  const { vendors, modelsDev, config, auth } = input
  const byId = new Map<string, RegistryProvider>()

  const put = (p: RegistryProvider) => {
    byId.set(p.id, p)
  }

  for (const v of vendors) {
    put({
      id: v.id,
      name: v.label,
      kind: v.kind,
      base: v.base,
      auth: auth.kind[v.id] ? auth.kind[v.id] : "none",
      vendor: v,
      models: v.models.map((id) => ({ id, name: id, context: 0, reasoning: false, tool: true, vision: false })),
      source: "builtin",
    })
  }

  for (const md of modelsDev) {
    const prev = byId.get(md.id)
    const vendor = prev?.vendor || vendors.find((v) => v.id === md.id) || null
    put({
      id: md.id,
      name: vendor?.label || md.name,
      kind: vendor?.kind || kindOfNpm(md.npm || ""),
      base: prev?.base || md.api || vendor?.base || "",
      auth: auth.kind[md.id] ? auth.kind[md.id] : prev?.auth || "none",
      vendor,
      // models.dev 是完整清单；内置表里那些它没有的（新模型）补在后面
      models: mergeModels(md.models, prev?.models || []),
      source: "models-dev",
    })
  }

  for (const c of config) {
    const prev = byId.get(c.id)
    const vendor = prev?.vendor || vendors.find((v) => v.id === c.id) || null
    const extra: RegistryModel[] = c.models.map((id) => ({
      id,
      name: prev?.models.find((m) => m.id === id)?.name || id,
      context: prev?.models.find((m) => m.id === id)?.context || 0,
      reasoning: prev?.models.find((m) => m.id === id)?.reasoning || false,
      tool: true,
      vision: prev?.models.find((m) => m.id === id)?.vision || false,
    }))
    put({
      id: c.id,
      name: prev?.name || c.name,
      kind: prev?.kind || (vendor ? vendor.kind : "openai"),
      base: c.baseUrl || prev?.base || vendor?.base || "",
      auth: c.apiKey ? "key" : prev?.auth || "none",
      vendor,
      models: mergeModels(prev?.models || [], extra),
      source: "opencode",
    })
  }

  return [...byId.values()].sort((a, b) => {
    // 已接入的排前面 —— 用户最先要选的是「我已经有 Key 的那些」
    const rank = (p: RegistryProvider) => (p.auth === "none" ? 1 : 0)
    const d = rank(a) - rank(b)
    return d !== 0 ? d : a.name.localeCompare(b.name)
  })
}

/** 合并模型清单：`primary` 的顺序为主，`extra` 里 primary 没有的补在后面。 */
function mergeModels(primary: RegistryModel[], extra: RegistryModel[]): RegistryModel[] {
  const seen = new Set(primary.map((m) => m.id))
  const out = [...primary]
  for (const m of extra) {
    if (seen.has(m.id)) continue
    seen.add(m.id)
    out.push(m)
  }
  return out
}

/** 从缓存里读。过期的缓存仍然返回（离线时比空列表有用），由调用方决定是否刷新。 */
export function readModelsDevCache(store: Storage | null): { at: number; providers: ModelsDevProvider[] } | null {
  if (!store) return null
  try {
    const raw = store.getItem(MODELS_DEV_CACHE)
    if (!raw) return null
    const v = asRecord(JSON.parse(raw))
    if (!v || !Array.isArray(v.providers)) return null
    return { at: num(v.at), providers: v.providers as ModelsDevProvider[] }
  } catch {
    return null
  }
}

export function writeModelsDevCache(store: Storage | null, providers: ModelsDevProvider[]): void {
  if (!store) return
  try {
    store.setItem(MODELS_DEV_CACHE, JSON.stringify({ at: Date.now(), providers }))
  } catch {
    // 配额满 / 隐私模式：缓存失败不影响这次使用
  }
}

const memory = { providers: null as ModelsDevProvider[] | null, at: 0 }

/**
 * 拉 models.dev。Tauri 里走 Rust 的 `http_fetch`（webview 的 fetch 带
 * `tauri://` origin，会被 CORS 挡）；浏览器 / 测试里直接返回空。
 */
export async function loadModelsDev(store: Storage | null = safeLocal(), force = false): Promise<ModelsDevProvider[]> {
  if (!force && memory.providers && Date.now() - memory.at < TTL) return memory.providers
  const cached = readModelsDevCache(store)
  if (!force && cached && Date.now() - cached.at < TTL) {
    memory.providers = cached.providers
    memory.at = cached.at
    return cached.providers
  }
  try {
    // 6MB 的目录：给 8MB 上限，留出余量
    const res = await httpFetch(MODELS_DEV_URL, 8 * 1024 * 1024)
    const list = parseModelsDev(res.body)
    if (list.length) {
      memory.providers = list
      memory.at = Date.now()
      writeModelsDevCache(store, list)
      return list
    }
  } catch {
    // 离线 / 浏览器 / 被墙：退回缓存（可能过期），再退回空
  }
  return cached?.providers || []
}

/** localStorage 在 webview 里可能抛；读不到就当没有缓存。 */
function safeLocal(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage
  } catch {
    return null
  }
}

/** 读 opencode 的 auth.json（Windows: `~/.local/share/opencode/auth.json`）。 */
export async function readOpencodeAuth(): Promise<OpencodeAuth> {
  const paths = [".local/share/opencode/auth.json", ".config/opencode/auth.json"]
  for (const rel of paths) {
    try {
      const home = await homeDir()
      if (!home) return { kind: {}, key: {} }
      const raw = await readTextFile(home.replace(/[\\/]+$/, "") + "/" + rel)
      const parsed = parseOpencodeAuth(raw)
      if (Object.keys(parsed.kind).length) return parsed
    } catch {
      // 换下一个候选路径
    }
  }
  return { kind: {}, key: {} }
}

async function homeDir(): Promise<string> {
  try {
    const { homeDir: h } = await import("@tauri-apps/api/path")
    return await h()
  } catch {
    return ""
  }
}

/** 模型切换器要显示的东西：一个 provider 下的模型 + 它是不是当前这个。 */
export function modelsOf(registry: RegistryProvider[], providerId: string): RegistryModel[] {
  return registry.find((p) => p.id === providerId)?.models || []
}
