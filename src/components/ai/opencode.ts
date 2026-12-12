/**
 * 读 opencode 的模型清单 —— **只读，绝不写回**。
 *
 * ## 为什么只读是硬约束而不是偏好
 *
 * `~/.config/opencode/opencode.json` 是 **opencode 自己的配置文件**，
 * 里面存着用户的 Key 与中转地址。这个文件不是我们的存储 —— 一旦写回，
 * 轻则把用户的排版/comments 冲掉，重则让 opencode 下次启动读到一个半截 JSON。
 * 所以本文件**没有任何一个 `invoke("write_*")`**，也没有 `setItem`。
 * 需要断言这件事的地方在 `opencode.test.ts`（「本模块不写盘」那条）。
 *
 * ## 路径怎么来
 *
 * `%USERPROFILE%\.config\opencode\opencode.json`。webview 里**没有环境变量**，
 * 也没有「用户主目录」这种东西 —— 唯一正确的取法是 `@tauri-apps/api/path`
 * 的 `homeDir()`（它走的是 OS 的 Known Folder 解析，OneDrive 重定向过的
 * 机器也对）。浏览器 / vitest 下它会抛，包住即可：读不到不是错误状态，
 * 只是「没有可导入的模型」。
 *
 * ## 解析要多保守
 *
 * 这是**别人的**配置文件，格式会随 opencode 版本变。所以：
 * - 任何一层不是对象 → 返回空，不抛；
 * - `provider` 下每个条目只取 `name` / `options.baseURL` / `options.apiKey` / `models` 的键；
 * - **Key 一律不导出到返回值之外的东西**，只在本模块内传给调用方填表单。
 */
import { readTextFile } from "../../lib/platform"
import { VENDORS } from "../../lib/ai/vendors"
import {
  buildRegistry,
  loadModelsDev,
  readOpencodeAuth,
  type OpencodeConfigProvider,
  type RegistryProvider,
} from "../../lib/ai/registry"

/** opencode 的 provider 配置里，我们只认这几个字段 */
export interface OpencodeProvider {
  /** opencode 里的 provider id（`provider.<id>` 的 `<id>`） */
  id: string
  /** 展示名。opencode 没写 `name` 时回落成 id */
  name: string
  /** `options.baseURL`。没写就是空串（官方直连的厂商可以不写） */
  baseUrl: string
  /** `options.apiKey`。**只用来自动填表单**，不回显到任何日志/持久化以外的地方 */
  apiKey: string
  /** `models` 的键（模型 id）。opencode 里 models 是对象，键才是 id */
  models: string[]
}

export interface OpencodeReadResult {
  providers: OpencodeProvider[]
  /** 读到了但解析不出任何 provider（文件在、格式不认识） */
  parsed: boolean
  /** 出错原因（路径不存在 / 不是 Tauri / JSON 坏了），空串 = 没问题 */
  error: string
  /** 实际尝试的路径，用于在界面上说清「读的是哪个文件」 */
  path: string
}

const REL = ".config/opencode/opencode.json"

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : ""
}

/** 从一段已解析的 JSON 里抽 provider 清单。纯函数，可单独测。 */
export function parseOpencodeConfig(raw: string): { providers: OpencodeProvider[]; error: string } {
  let root: unknown
  try {
    root = JSON.parse(raw)
  } catch {
    return { providers: [], error: "json-invalid" }
  }
  const providers = asRecord(asRecord(root)?.provider)
  if (!providers) return { providers: [], error: "no-provider" }

  const out: OpencodeProvider[] = []
  for (const [id, entry] of Object.entries(providers)) {
    const v = asRecord(entry)
    if (!v) continue
    const options = asRecord(v.options)
    const models = asRecord(v.models)
    out.push({
      id,
      name: str(v.name) || id,
      baseUrl: str(options?.baseURL) || str(options?.baseUrl),
      apiKey: str(options?.apiKey),
      models: models ? Object.keys(models) : [],
    })
  }
  // opencode 不保证 provider 的顺序。按名字排，界面上才是稳定的。
  out.sort((a, b) => a.name.localeCompare(b.name))
  return { providers: out, error: "" }
}

/** 用户主目录下的 opencode 配置。取不到就是空串（浏览器 / 无 homeDir）。 */
async function opencodeConfigPath(): Promise<string> {
  try {
    // 动态 import：浏览器构建里这个包也会被打进来，但只有真 Tauri 才调用得到
    const { homeDir } = await import("@tauri-apps/api/path")
    const home = await homeDir()
    return home.replace(/[\\/]+$/, "") + "/" + REL
  } catch {
    return ""
  }
}

/**
 * 读 opencode 的**完整**模型清单。
 *
 * ## 为什么要合成三份来源（这是「读不全」的修复）
 *
 * opencode 自己不存模型目录：`opencode.json` 的 `provider.<id>.models` 只是**追加/覆盖**，
 * 真正的清单来自 models.dev，凭据来自 `auth.json`。旧实现只读第一份，于是：
 *
 * - 用户在 opencode 里用的是 `anthropic`（凭据在 auth.json），config 里可能只写了一两个
 *   自定义模型 —— 导入过来就只有那一两个，`claude-sonnet-4-5` 之类全不见了；
 * - 只配了 Key 没写 config 的 provider 完全不会出现。
 *
 * 现在按 opencode 的顺序合成：models.dev（目录）× auth.json（凭据）× config（覆盖）。
 *
 * **任何一步失败都不抛**：这是「锦上添花」的功能，失败最多是列表短一点，
 * 绝不能把配置卡片变成一个红框。
 */
export async function readOpencodeProviders(): Promise<OpencodeReadResult> {
  const path = await opencodeConfigPath()
  let config: OpencodeConfigProvider[] = []
  let parsed = false
  let error = ""
  if (path) {
    try {
      const raw = await readTextFile(path)
      const r = parseOpencodeConfig(raw)
      config = r.providers.map((p) => ({ id: p.id, name: p.name, baseUrl: p.baseUrl, apiKey: p.apiKey, models: p.models }))
      parsed = true
      error = r.error
    } catch {
      error = "unreadable"
    }
  }
  const [modelsDev, auth] = await Promise.all([loadModelsDev(), readOpencodeAuth()])
  const registry = buildRegistry({ vendors: VENDORS, modelsDev, config, auth })

  // 只导出「真的能用的」：有凭据，或在 opencode 配置里显式写过。
  // 全量目录留给模型切换器（那里可以浏览全部厂商），导入按钮只导有 Key 的。
  const usable = registry.filter((p) => p.auth !== "none" || config.some((c) => c.id === p.id))
  const providers: OpencodeProvider[] = usable.map((p) => ({
    id: p.id,
    name: p.name,
    baseUrl: p.base,
    apiKey: auth.key[p.id] || config.find((c) => c.id === p.id)?.apiKey || "",
    models: p.models.map((m) => m.id),
  }))

  if (!providers.length) {
    return { providers: [], parsed, error: parsed ? "empty" : error || "unreadable", path: path || REL }
  }
  return { providers, parsed: true, error: "", path: path || REL }
}

/**
 * 完整目录（含没有凭据的厂商），给**模型切换器**用。
 *
 * 与 `readOpencodeProviders` 的区别是「浏览」vs「导入」：切换器要让用户看到
 * 「opencode 里一共有哪些厂商」，导入按钮只该导已经配好的那些。
 */
export async function loadModelRegistry(): Promise<RegistryProvider[]> {
  const path = await opencodeConfigPath()
  let config: OpencodeConfigProvider[] = []
  if (path) {
    try {
      const raw = await readTextFile(path)
      config = parseOpencodeConfig(raw).providers.map((p) => ({
        id: p.id,
        name: p.name,
        baseUrl: p.baseUrl,
        apiKey: p.apiKey,
        models: p.models,
      }))
    } catch {
      // 没有 opencode 也能用：models.dev + 内置表
    }
  }
  const [modelsDev, auth] = await Promise.all([loadModelsDev(), readOpencodeAuth()])
  return buildRegistry({ vendors: VENDORS, modelsDev, config, auth })
}