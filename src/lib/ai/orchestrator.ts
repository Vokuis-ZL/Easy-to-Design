import type { Doc } from "../../types"
import {
  chat,
  estimateCost,
  estimateTokens,
  extractJson,
  inferModel,
  normalizeKind,
  priceOf,
  type ChatResult,
  type ModelPrice,
  type ProviderConfig,
  type ProviderKind,
} from "./provider"
import {
  buildChatMessages,
  buildCloneMessages,
  buildGenerateMessages,
  buildImageMessages,
  buildNoteMessages,
  buildPageDescMessages,
  buildRefineMessages,
  type BuildOptions,
} from "./prompt"
import {
  designToDoc,
  validateDesign,
  type AiDesign,
  type DesignIssue,
  type DesignToDocResult,
  type ValidateOptions,
} from "./schema"
import type { Locale } from "../g11n"
import { recordInjectedPrompt } from "./inject-log"
import { buildOptimizeMessages } from "./optimize"
import { runTool, TOOL_DEFS, type ToolCall, type ToolCtx, type ToolOutcome } from "./tools"
import type { ToolCallOut } from "./provider"

export const AI_SETTINGS_KEY = "easy-to-design-ai-v2"
export const AI_LEGACY_KEY = "easy-to-design-ai-v1"
export const AI_VENDOR_KEY = "easy-to-design-ai-vendors-v1"
export const AI_MY_MODELS_KEY = "easy-to-design-ai-my-models-v1"

/** 每个厂商各自记住 base / key / 上次选的模型，切换厂商时自动恢复 */
export interface VendorSlot {
  apiKey: string
  baseUrl: string
  model: string
}

export type VendorSlots = Record<string, VendorSlot>

export interface AiSettings {
  provider: ProviderKind
  apiKey: string
  baseUrl: string
  model: string
  stream: boolean
  designSystem: boolean
  autoApply: boolean
  maxTokens: number
  temperature: number
  /** 当前选中的厂商 id；空串 = 沿用旧行为（只认 provider+baseUrl） */
  vendor: string
}

export const DEFAULT_AI_SETTINGS: AiSettings = {
  provider: "openai",
  apiKey: "",
  baseUrl: "",
  model: "",
  stream: true,
  designSystem: true,
  autoApply: false,
  maxTokens: 8000,
  temperature: 0.4,
  vendor: "",
}

export interface AiStorage {
  getItem: (k: string) => string | null
  setItem: (k: string, v: string) => void
}

export function loadAiSettings(storage?: AiStorage | null): AiSettings {
  const read = (k: string) => {
    try {
      return storage ? storage.getItem(k) : null
    } catch {
      return null
    }
  }
  const parse = (raw: string | null): Record<string, unknown> | null => {
    if (!raw) return null
    try {
      const v = JSON.parse(raw)
      return v && typeof v === "object" ? (v as Record<string, unknown>) : null
    } catch {
      return null
    }
  }
  const v2 = parse(read(AI_SETTINGS_KEY))
  const legacy = parse(read(AI_LEGACY_KEY))
  const src = v2 || legacy
  if (!src) return { ...DEFAULT_AI_SETTINGS }
  const bool = (v: unknown, fb: boolean) => (typeof v === "boolean" ? v : fb)
  const str = (v: unknown, fb: string) => (typeof v === "string" ? v : fb)
  const numOf = (v: unknown, fb: number) => (typeof v === "number" && Number.isFinite(v) ? v : fb)
  return {
    provider: normalizeKind(str(src.provider, "openai")),
    apiKey: str(src.apiKey ?? src.key, ""),
    baseUrl: str(src.baseUrl ?? src.base, ""),
    model: str(src.model, ""),
    stream: bool(src.stream, true),
    designSystem: bool(src.designSystem, true),
    autoApply: bool(src.autoApply, false),
    maxTokens: numOf(src.maxTokens, DEFAULT_AI_SETTINGS.maxTokens),
    temperature: numOf(src.temperature, DEFAULT_AI_SETTINGS.temperature),
    vendor: str(src.vendor, ""),
  }
}

/** 读取「每厂商各自的 key / base / 模型」；损坏数据一律当空，不影响主设置 */
export function loadVendorSlots(storage?: AiStorage | null): VendorSlots {
  try {
    const raw = storage ? storage.getItem(AI_VENDOR_KEY) : null
    if (!raw) return {}
    const v = JSON.parse(raw)
    if (!v || typeof v !== "object" || Array.isArray(v)) return {}
    const out: VendorSlots = {}
    for (const [id, slot] of Object.entries(v as Record<string, unknown>)) {
      if (!id || !slot || typeof slot !== "object") continue
      const s = slot as Record<string, unknown>
      const str = (x: unknown) => (typeof x === "string" ? x : "")
      out[id] = { apiKey: str(s.apiKey), baseUrl: str(s.baseUrl), model: str(s.model) }
    }
    return out
  } catch {
    return {}
  }
}

export function saveVendorSlots(storage: AiStorage | null | undefined, slots: VendorSlots): boolean {
  try {
    storage?.setItem(AI_VENDOR_KEY, JSON.stringify(slots))
    return true
  } catch {
    return false
  }
}

/** 读取「我的模型」：用户手敲并存下来的模型 id，按厂商分组 */
export function loadMyModels(storage?: AiStorage | null): VendorSlots {
  try {
    const raw = storage ? storage.getItem(AI_MY_MODELS_KEY) : null
    if (!raw) return {}
    const v = JSON.parse(raw)
    if (!v || typeof v !== "object" || Array.isArray(v)) return {}
    const out: VendorSlots = {}
    for (const [id, slot] of Object.entries(v as Record<string, unknown>)) {
      if (!id || !slot || typeof slot !== "object") continue
      const list = (slot as { models?: unknown }).models
      out[id] = { apiKey: "", baseUrl: "", model: Array.isArray(list) ? list.filter((x): x is string => typeof x === "string").join(",") : "" }
    }
    return out
  } catch {
    return {}
  }
}

export function saveMyModels(storage: AiStorage | null | undefined, slots: VendorSlots): boolean {
  const out: Record<string, { models: string[] }> = {}
  for (const id of Object.keys(slots)) {
    const list = myModelList(slots, id)
    if (list.length) out[id] = { models: list }
  }
  try {
    storage?.setItem(AI_MY_MODELS_KEY, JSON.stringify(out))
    return true
  } catch {
    return false
  }
}

export function myModelList(slots: VendorSlots, vendorId: string): string[] {
  const raw = slots[vendorId]?.model || ""
  return raw
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
}

export function withMyModel(slots: VendorSlots, vendorId: string, model: string, limit = 30): VendorSlots {
  const id = String(model || "").trim()
  if (!vendorId || !id) return slots
  const list = myModelList(slots, vendorId)
  if (list.includes(id)) return slots
  return { ...slots, [vendorId]: { apiKey: "", baseUrl: "", model: list.concat(id).slice(-limit).join(",") } }
}

export function withoutMyModel(slots: VendorSlots, vendorId: string, model: string): VendorSlots {
  const list = myModelList(slots, vendorId).filter((x) => x !== model)
  const next = { ...slots }
  if (list.length) next[vendorId] = { apiKey: "", baseUrl: "", model: list.join(",") }
  else delete next[vendorId]
  return next
}

export function saveAiSettings(storage: AiStorage | null | undefined, settings: AiSettings): boolean {
  try {
    storage?.setItem(AI_SETTINGS_KEY, JSON.stringify(settings))
    return true
  } catch {
    return false
  }
}

export function settingsToConfig(s: AiSettings): ProviderConfig {
  return {
    kind: s.provider,
    apiKey: s.apiKey,
    baseUrl: s.baseUrl || undefined,
    model: s.model || undefined,
    maxTokens: s.maxTokens,
    temperature: s.temperature,
  }
}

export interface AiUsageView {
  input: number
  output: number
  cost: number | null
  price: ModelPrice | null
  model: string
  ms: number
  attempts: number
}

export function usageView(result: ChatResult, sendText: string, recvText: string): AiUsageView {
  const price = priceOf(result.model)
  const input = result.usage.input || estimateTokens(sendText)
  const output = result.usage.output || estimateTokens(recvText)
  return {
    input,
    output,
    price,
    cost: price ? estimateCost({ input, output }, price) : null,
    model: result.model,
    ms: result.ms,
    attempts: result.attempts,
  }
}

export interface RunOptions extends BuildOptions {
  settings: AiSettings
  doc: Doc
  signal?: AbortSignal
  onDelta?: (delta: string, full: string) => void
  /** 思考增量。没有 reasoning 的模型永远不会调用它 —— 调用方不必特判。 */
  onReasoning?: (delta: string, full: string) => void
  fetchImpl?: typeof fetch
  locale?: Locale
}

export interface DesignResult {
  ok: boolean
  design: AiDesign
  issues: DesignIssue[]
  raw: string
  usage: AiUsageView
  error?: string
}

/**
 * 发出去的消息文本（多模态消息只取文本部分）。监测页与用量估算共用这一份 ——
 * 两处各算一次就是两份真相，而它们必须给出完全一样的字符串。
 */
function promptTextOf(messages: { content: unknown }[]): string {
  return messages.map((m) => (typeof m.content === "string" ? m.content : "")).join("\n")
}

async function run(
  opts: RunOptions,
  messages: Parameters<typeof chat>[1]["messages"],
  json: boolean,
  tools?: Parameters<typeof chat>[1]["tools"],
): Promise<{ raw: string; usage: AiUsageView; reasoning: string; toolCalls: ToolCallOut[] }> {
  const cfg = settingsToConfig(opts.settings)
  if (!cfg.apiKey) throw Object.assign(new Error("缺少 API Key"), { name: "ConfigError" })
  //  全部五条路（生成 / 改图 / 重绘 / 对话 / 备注）都从这里过，所以监测页的
  // 「注入后的提示词」在**这一个**位置记一次就够 —— 漏一条的代价是「某种模式下
  // 监测页显示的还是上一条」，而那种错没人查得出来。
  const promptText = promptTextOf(messages)
  recordInjectedPrompt(promptText, { model: cfg.model, json })
  let full = ""
  let think = ""
  // 失败也要记：监测页的价值恰好在这一行。“发出去了什么”和
  // “它回了什么 / 怎么错的”必须在同一条记录里，否则监测页上只有半个事实。
  try {
    const result = await chat(
      cfg,
      {
        messages,
        json,
        stream: opts.settings.stream,
        signal: opts.signal,
        maxTokens: opts.settings.maxTokens,
        temperature: opts.settings.temperature,
        tools,
        onDelta: (d) => {
          full += d
          opts.onDelta?.(d, full)
        },
        onReasoning: (d) => {
          think += d
          opts.onReasoning?.(d, think)
        },
      },
      opts.fetchImpl,
    )
    // 同一条 prompt 重记一次（带返回）：inject-log 里会把上一条同 prompt 的空返回替掉。
    recordInjectedPrompt(promptText, { model: cfg.model, json }, result.text || "(empty)")
    const sendText = promptText
    const model = inferModel(cfg.kind, cfg.model)
    const withModel: ChatResult = result.model ? result : { ...result, model }
    // 思考可能在流里，也可能只在非流式响应里 —— 以 provider 的汇总为准，
    // 流里收到的作为兜底（部分兼容层两者都给）。
    return {
      raw: result.text,
      usage: usageView(withModel, sendText, result.text),
      reasoning: result.reasoning || think,
      toolCalls: result.toolCalls || [],
    }
  } catch (e) {
    recordInjectedPrompt(promptText, { model: cfg.model, json }, `❌ ${(e as Error)?.name ?? "Error"}: ${(e as Error)?.message ?? String(e)}`)
    throw e
  }
}

function finish(raw: string, usage: AiUsageView, validateOpts: ValidateOptions): DesignResult {
  const parsed = extractJson(raw)
  if (parsed === null) {
    return {
      ok: false,
      design: { title: "", brief: "", screens: [] },
      issues: [{ level: "error", path: "$", message: "模型未返回可解析的 JSON" }],
      raw,
      usage,
      error: "模型未返回可解析的 JSON",
    }
  }
  const v = validateDesign(parsed, validateOpts)
  return { ok: v.ok, design: v.design, issues: v.issues, raw, usage, error: v.ok ? undefined : "生成结构未通过校验" }
}

export async function generateDesign(brief: string, opts: RunOptions & { screens?: number }): Promise<DesignResult> {
  const messages = buildGenerateMessages(brief, opts)
  const { raw, usage } = await run(opts, messages, true)
  return finish(raw, usage, { screenW: opts.screenW, screenH: opts.screenH })
}

export async function designFromImage(dataUrl: string, mime: string, opts: RunOptions): Promise<DesignResult> {
  const messages = buildImageMessages(dataUrl, mime, opts)
  const { raw, usage } = await run(opts, messages as never, true)
  return finish(raw, usage, { screenW: opts.screenW, screenH: opts.screenH })
}

/**
 * 页面复刻：把结构简报还原成一屏设计。
 *
 * 与 `generateDesign` 共用同一条 `run`（监测页、用量、注入日志都在那里），
 * 只是换了一份消息。放在 orchestrator 而不是 `clone.ts`：所有「发一次请求」
 * 的路径都从这里走，多一条就多一份「监测页看不到这种模式」的风险。
 */
export async function cloneDesign(brief: string, opts: RunOptions): Promise<DesignResult> {
  const messages = buildCloneMessages(brief, opts)
  const { raw, usage } = await run(opts, messages, true)
  return finish(raw, usage, { screenW: opts.screenW, screenH: opts.screenH })
}

export async function refineDesign(instruction: string, opts: RunOptions): Promise<DesignResult> {
  const messages = buildRefineMessages(instruction, opts.doc, opts)
  const { raw, usage } = await run(opts, messages, true)
  return finish(raw, usage, { screenW: opts.screenW, screenH: opts.screenH })
}

export async function chatOnce(
  history: { role: "user" | "assistant"; content: string }[],
  instruction: string,
  opts: RunOptions,
): Promise<{ text: string; usage: AiUsageView; design: DesignResult | null; reasoning: string }> {
  const messages = buildChatMessages(history, instruction, opts.doc, opts)
  const { raw, usage, reasoning } = await run(opts, messages, false)
  const parsed = extractJson(raw)
  let design: DesignResult | null = null
  if (parsed && typeof parsed === "object" && Array.isArray((parsed as Record<string, unknown>).screens)) {
    design = finish(raw, usage, { screenW: opts.screenW, screenH: opts.screenH })
  }
  return { text: raw, usage, design, reasoning }
}

export interface AgentOptions extends RunOptions {
  /** 工具的宿主能力（列/读/写 + 权限）。没有就不带工具。 */
  toolCtx?: ToolCtx
  /** 每完成一次工具调用回调一次（界面把它渲染成一行工具记录） */
  onTool?: (call: ToolCall, outcome: ToolOutcome) => void
  /**
   * 模刚要跑一个工具（还没执行）。界面用它在 `completed` 前先挂一张
   * pending/running 卡 —— 四态状态机的起点（spec 一.2）。
   */
  onPending?: (call: ToolCall) => void
  /**
   * agent 循环每轮一步（opencode 的 step-start / step-finish）：
   * 不渲染，用于分步折叠与耗时统计（spec 一.1）。
   */
  onStep?: (kind: "start" | "finish", round: number, ms: number) => void
  /** 最多几轮「模型要工具 → 执行 → 再问」。6 轮足够，再多说明它在绕圈。 */
  maxRounds?: number
}

/**
 * 带工具的对话 —— opencode 的 agent 循环。
 *
 * 一轮的形状：请求（带工具）→ 流式吐出正文/思考 → 如果模型要求调工具，
 * 执行并把结果作为 `role: "tool"` 回填 → 再请求，直到它不再要工具或到上限。
 *
 *  只有 OpenAI 兼容协议真的支持工具（见 `buildRequest`）。其余协议下
 * `tools` 不会进请求体，模型也就不会要求调用 —— 循环自然只跑一轮。
 */
export async function agentChat(
  history: { role: "user" | "assistant"; content: string }[],
  instruction: string,
  opts: AgentOptions,
): Promise<{ text: string; usage: AiUsageView; design: DesignResult | null; reasoning: string }> {
  const messages = buildChatMessages(history, instruction, opts.doc, opts)
  const rounds = opts.maxRounds ?? 6
  const tools = opts.toolCtx ? TOOL_DEFS : undefined
  let usage: AiUsageView | null = null
  let raw = ""
  let reasoning = ""
  for (let i = 0; i < rounds; i++) {
    const t0 = Date.now()
    opts.onStep?.("start", i, t0)
    const r = await run(opts, messages, false, tools)
    // 多轮工具调用的用量按字段相加（`AiUsageView` 是「一次请求」的视图，
    // 这里把它累加成「这一轮对话」的总量；price/model 取最后一次）
    usage = usage
      ? {
          ...r.usage,
          input: usage.input + r.usage.input,
          output: usage.output + r.usage.output,
          cost: usage.cost == null || r.usage.cost == null ? (r.usage.cost ?? usage.cost) : usage.cost + r.usage.cost,
          ms: usage.ms + r.usage.ms,
          attempts: usage.attempts + r.usage.attempts,
        }
      : r.usage
    raw = r.raw || raw
    if (r.reasoning) reasoning = r.reasoning
    const calls = r.toolCalls || []
    if (!calls.length || !opts.toolCtx) {
      // 最后那轮（只有正文没有工具）也算一步 —— 步骤收口，方便界面按步折叠
      opts.onStep?.("finish", i, Date.now() - t0)
      break
    }
    // 把「它要调什么」原样记进历史，否则下一轮模型会忘了自己刚要求过
    messages.push({ role: "assistant", content: r.raw || "", tool_calls: calls })
    for (const c of calls) {
      const call: ToolCall = { id: c.id, name: c.name, args: parseArgs(c.arguments) }
      opts.onPending?.(call)
      const outcome = await runTool(call, opts.toolCtx)
      opts.onTool?.(call, outcome)
      messages.push({ role: "tool", tool_call_id: c.id, content: outcome.text })
    }
    opts.onStep?.("finish", i, Date.now() - t0)
  }
  const u: AiUsageView = usage ?? { input: 0, output: 0, cost: null, price: null, model: "", ms: 0, attempts: 0 }
  const parsed = extractJson(raw)
  const design =
    parsed && typeof parsed === "object" && Array.isArray((parsed as Record<string, unknown>).screens)
      ? finish(raw, u, { screenW: opts.screenW, screenH: opts.screenH })
      : null
  return { text: raw, usage: u, design, reasoning }
}

/** 工具参数是模型给的 JSON 字符串；解析失败就给空对象（工具会自己报错）。 */
function parseArgs(raw: string): Record<string, unknown> {
  try {
    const v = JSON.parse(raw || "{}")
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/**
 * 给会话起名（opencode 的标题逻辑）：把第一句用户输入压成 ≤20 字的短标题。
 *
 * 为什么单独一次调用而不是复用 `chatOnce`：那个会注入设计系统与画布上下文，
 * 而「起名」这件事看见画布只会起出「关于当前设计的标题」—— 用户问的是别的事。
 */
export async function nameConversation(firstMessage: string, opts: RunOptions): Promise<string> {
  const messages = [
    {
      role: "system" as const,
      content:
        "把用户的这句话概括成一个对话标题。要求：不超过 20 个字，不要标点结尾，不要引号，" +
        "保留关键对象（做什么页面/什么风格/哪个组件）。只输出标题本身。",
    },
    { role: "user" as const, content: firstMessage.slice(0, 500) },
  ]
  const { raw } = await run(opts, messages, false)
  return raw.replace(/^["'「『]|[”"'」』]$/g, "").replace(/\s+/g, " ").trim().slice(0, 24)
}

/**
 * 提示词深度优化：一次纯文本请求，不注入设计系统、不带画布上下文。
 *
 * 为什么不复用 `chatOnce`：那个会把 system 换成「设计助手 + 组件白名单 + 当前画布」，
 * 而改写提示词这件事**不该看见画布** —— 看见之后它会把「当前设计」写进改写结果，
 * 用户的原意就被替换掉了。
 */
export async function optimizePrompt(text: string, opts: RunOptions): Promise<{ text: string; usage: AiUsageView }> {
  const messages = buildOptimizeMessages(text, opts.locale ?? "zh")
  const { raw, usage } = await run(opts, messages, false)
  return { text: raw.trim(), usage }
}

export async function writeNote(component: { kind: string; label: string }, opts: RunOptions): Promise<string> {
  const messages = buildNoteMessages(component, opts.locale)
  const { raw } = await run(opts, messages, false)
  return raw.trim().replace(/^["'“”「」]+|["'“”「」]+$/g, "").slice(0, 160)
}

export async function writePageDesc(page: { name: string; w: number; h: number; comps: number }, opts: RunOptions): Promise<string> {
  const messages = buildPageDescMessages(page, opts.locale)
  const { raw } = await run(opts, messages, false)
  return raw.trim().replace(/^["'“”「」]+|["'“”「」]+$/g, "").slice(0, 160)
}

export function applyDesign(design: AiDesign, doc: Doc, mode: "append" | "replace-active"): DesignToDocResult {
  return designToDoc(design, doc, mode)
}

export const AI_PRESETS: { kind: ProviderKind; label: string; base: string; model: string; vision: boolean }[] = [
  { kind: "openai", label: "OpenAI", base: "https://api.openai.com", model: "gpt-4o-mini", vision: true },
  { kind: "anthropic", label: "Anthropic Claude", base: "https://api.anthropic.com", model: "claude-sonnet-4-5", vision: true },
  { kind: "gemini", label: "Google Gemini", base: "https://generativelanguage.googleapis.com", model: "gemini-2.0-flash", vision: true },
  { kind: "openai", label: "DeepSeek", base: "https://api.deepseek.com", model: "deepseek-chat", vision: false },
  { kind: "openai", label: "Moonshot Kimi", base: "https://api.moonshot.cn", model: "moonshot-v1-8k", vision: false },
  { kind: "openai", label: "Ollama (本地)", base: "http://localhost:11434/v1", model: "llama3.1", vision: false },
]
