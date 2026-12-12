/**
 * 上下文用量估算 —— 发送键左侧那个圆环的唯一数据来源。
 *
 * ## 为什么不引 tokenizer
 *
 * 精确分词要按厂商各带一套（OpenAI 的 tiktoken、Anthropic 的计数端点、
 * Gemini 的 countTokens），三套都是 MB 级依赖或额外网络请求，而这里要回答的
 * 只是一个「大概用了多少、还能聊几轮」的问题。所以用**字符估算**：
 * 中日韩字符按 1 token/字，其余按 3.6 字符/token —— 这是各家常被引用的经验值，
 * 对中英混排的实际误差在 ±15% 以内。
 *
 * 界面必须**标明这是估算**（`estimated: true`），并且未知模型不能假装有精确值。
 *
 * ## 为什么分母要一张表
 *
 * `vendors.ts` 里没有上下文窗口字段（它只管请求怎么发）。窗口是**模型属性**，
 * 换模型就变；写成常量会让「换到 1M 窗口的模型后圆环仍然按 128k 算」，
 * 用户看到的余量永远是错的。表里没有的模型一律按 128k 并标 `guessedWindow`。
 */
import type { Doc } from "../../types"
import { docContext } from "./prompt"

/** 一个上下文分项。`key` 用于 g11n（`ctx.part.<key>`），不要在 UI 里另写一套文案。 */
export interface ContextPart {
  key: "system" | "skills" | "doc" | "history" | "input"
  tokens: number
}

export interface ContextUsage {
  parts: ContextPart[]
  used: number
  window: number
  /** used / window，夹在 0–1 */
  ratio: number
  /** 分母是不是猜的（模型不在表里） */
  guessedWindow: boolean
  /** 分子是不是估算（永远是 true，保留字段是为了将来接精确计数时不用改调用方） */
  estimated: boolean
  /** 还能再放多少 token */
  remaining: number
}

/**
 * 模型 → 上下文窗口（token）。
 *
 * 顺序有意义：**先匹配到的赢**，所以更具体的 id 必须排在更泛的前面
 * （`gpt-4.1-mini` 要在 `gpt-4` 之前，否则会被 4 的 128k 吃掉）。
 * 只收常见模型；新增模型时改这一张表，不要在各处写常量。
 */
const WINDOWS: { match: string; window: number }[] = [
  { match: "claude", window: 200_000 },
  { match: "gemini-1.5-pro", window: 2_000_000 },
  { match: "gemini", window: 1_000_000 },
  { match: "gpt-4.1", window: 1_000_000 },
  { match: "gpt-4o", window: 128_000 },
  { match: "gpt-4-turbo", window: 128_000 },
  { match: "gpt-4", window: 8_192 },
  { match: "gpt-3.5", window: 16_385 },
  { match: "o1", window: 200_000 },
  { match: "o3", window: 200_000 },
  { match: "o4", window: 200_000 },
  { match: "deepseek", window: 128_000 },
  { match: "moonshot", window: 128_000 },
  { match: "kimi", window: 128_000 },
  { match: "qwen", window: 128_000 },
  { match: "glm", window: 128_000 },
  { match: "grok", window: 131_072 },
  { match: "llama", window: 128_000 },
  { match: "mistral", window: 128_000 },
  { match: "command-r", window: 128_000 },
]

/** 未知模型按 128k 估 —— 这是当下最普遍的档位，猜错也不会差一个数量级。 */
export const DEFAULT_WINDOW = 128_000

export function windowFor(model: string): { window: number; guessed: boolean } {
  const id = (model || "").toLowerCase()
  if (!id) return { window: DEFAULT_WINDOW, guessed: true }
  for (const row of WINDOWS) if (id.includes(row.match)) return { window: row.window, guessed: false }
  return { window: DEFAULT_WINDOW, guessed: true }
}

const CJK = /[\u3000-\u9fff\uf900-\ufaff\uff00-\uffef]/

/**
 * 字符 → token 估算。
 *
 * 逐字符判 CJK 而不是「统计 CJK 数量再算剩下」：后者要跑两遍正则，
 * 而这里最长也就几万字符，一次遍历更简单也更快。
 */
export function estimateTokens(text: string): number {
  if (!text) return 0
  let cjk = 0
  for (const ch of text) if (CJK.test(ch)) cjk++
  const rest = text.length - cjk
  return Math.max(1, Math.round(cjk + rest / 3.6))
}

export interface ContextInput {
  /** system 里的设计系统说明（组件白名单 + 布局规则 + 输出格式） */
  system: string
  /** 本轮注入的 skill 约束文本（可能为空） */
  skills?: string
  /** 画布上下文（`docContext()` 的产物） */
  doc?: Doc | string
  /** 历史消息（只算真正会发出去的那 8 条） */
  history?: { role: string; content: string }[]
  /** 输入框里的当前文本 */
  input?: string
  model: string
  /** 覆盖历史条数上限，默认 8（与 `buildChatMessages` 的 slice(-8) 同源） */
  historyLimit?: number
}

/**
 * 分项统计。
 *
 *  历史条数必须与 `buildChatMessages` 的 `slice(-8)` 一致 —— 两处各写一个数字，
 * 圆环就会显示「还有 40k 余量」而实际发出去时被截断。
 */
export function contextUsage(input: ContextInput): ContextUsage {
  const limit = input.historyLimit ?? 8
  const hist = (input.history ?? []).slice(-limit)
  const docText = typeof input.doc === "string" ? input.doc : input.doc ? docContext(input.doc) : ""

  const parts: ContextPart[] = [
    { key: "system", tokens: estimateTokens(input.system) },
    { key: "skills", tokens: estimateTokens(input.skills ?? "") },
    { key: "doc", tokens: estimateTokens(docText) },
    { key: "history", tokens: hist.reduce((n, m) => n + estimateTokens(m.content), 0) },
    { key: "input", tokens: estimateTokens(input.input ?? "") },
  ]

  const used = parts.reduce((n, p) => n + p.tokens, 0)
  const w = windowFor(input.model)
  return {
    parts,
    used,
    window: w.window,
    ratio: Math.max(0, Math.min(1, used / w.window)),
    guessedWindow: w.guessed,
    estimated: true,
    remaining: Math.max(0, w.window - used),
  }
}

/** 圆环的语义档位。颜色只在这三档之间切换 —— 不做渐变，渐变读不出「快满了」。 */
export type ContextLevel = "ok" | "warn" | "full"

export function contextLevel(ratio: number): ContextLevel {
  if (ratio >= 0.9) return "full"
  if (ratio >= 0.7) return "warn"
  return "ok"
}
