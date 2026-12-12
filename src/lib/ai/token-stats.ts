/**
 * token 用量 → 钱的纯函数层。UI 层（`components/TokenStats.tsx`）一行算术都不许有。
 *
 *  **这里的单价是估算，不是账单。** 官方定价随时会调，`PRICE_AS_OF` 就是为此存在的：
 * 调价后必须改这张表并更新日期，否则界面上那个金额是在骗人 —— 用户按它做预算，
 * 账单对不上时第一个被怀疑的是这个应用。
 *
 * 未知模型**宁可显示「—」也不要瞎猜一个价格**：`$0.00` 说的是「免费」，
 * 而真相是「不知道」。所以 `priceOf()` 查不到就返回 `null`，一路传到 UI。
 *
 * 单价的单位是「每 `per` 个 token」。真实报价表绝大多数按 1M 记，但保留 `per` 字段是
 * 为了让 1K 口径的行直接写进来 —— 计价时统一除以 `per`，两种写法算出同一个数。
 */

/** 价格表快照日期。调价必改。 */
export const PRICE_AS_OF = "2026-10-16"

/** 四条互斥的桶：输入 / 读缓存 / 写缓存 / 输出 */
export interface TokenUsage {
  /** 未命中缓存的输入 token */
  input: number
  /** 命中缓存读到的 token */
  cacheRead: number
  /** 写入缓存的 token */
  cacheWrite: number
  /** 补全 / 推理产出的 token */
  output: number
}

export const ZERO_USAGE: TokenUsage = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 }

/** 用量持久化的键。**跨会话、跨工程累加** —— 用户要知道的是「这个月烧了多少」。 */
export const TOKEN_TOTAL_KEY = "etd.ai2.tokenTotal.v1"

/** 读累计用量。坏数据 / 隐私模式一律回到 0，不抛。 */
export function loadTokenTotal(store: Storage | null): TokenUsage {
  if (!store) return ZERO_USAGE
  try {
    const v = JSON.parse(store.getItem(TOKEN_TOTAL_KEY) || "null") as Partial<TokenUsage> | null
    if (!v) return ZERO_USAGE
    const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0)
    return { input: n(v.input), cacheRead: n(v.cacheRead), cacheWrite: n(v.cacheWrite), output: n(v.output) }
  } catch {
    return ZERO_USAGE
  }
}

/** 写累计用量。失败就失败：用量统计不该让对话发不出去。 */
export function saveTokenTotal(store: Storage | null, u: TokenUsage): void {
  if (!store) return
  try {
    store.setItem(TOKEN_TOTAL_KEY, JSON.stringify(u))
  } catch {
    /* 配额满 / 隐私模式 */
  }
}

/**
 * 一行单价。`cacheRead` / `cacheWrite` 为 `null` 表示**该厂商不单独计价**，
 * 计价时回落到 `input` 价（回落到 0 等于白送，是错的）。
 */
export interface PriceEntry {
  vendor: string
  /** 单价对应的 token 数，1_000 或 1_000_000 */
  per: number
  input: number
  output: number
  cacheRead: number | null
  cacheWrite: number | null
}

/** 单次调用的分项费用（美元） */
export interface TokenCost {
  input: number
  cacheRead: number
  cacheWrite: number
  output: number
  total: number
}

/**
 * 公开单价（美元 / 每 1M token，估算值，见 `PRICE_AS_OF`）。
 * 国内厂商按官方人民币价折算，汇率波动会让这些行偏几个百分点 —— 用途是量级感知。
 */
export const PRICE_TABLE: Record<string, PriceEntry> = {
  // —— DeepSeek：命中缓存比未命中便宜约两个数量级，这是它最值钱的一条
  "deepseek-chat": { vendor: "deepseek", per: 1_000_000, input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: 0 },
  "deepseek-reasoner": { vendor: "deepseek", per: 1_000_000, input: 0.55, output: 2.19, cacheRead: 0.14, cacheWrite: 0 },

  // —— OpenAI
  "gpt-4o": { vendor: "openai", per: 1_000_000, input: 2.5, output: 10, cacheRead: 1.25, cacheWrite: null },
  "gpt-4o-mini": { vendor: "openai", per: 1_000_000, input: 0.15, output: 0.6, cacheRead: 0.075, cacheWrite: null },
  "gpt-4.1": { vendor: "openai", per: 1_000_000, input: 2, output: 8, cacheRead: 0.5, cacheWrite: null },
  "gpt-4.1-mini": { vendor: "openai", per: 1_000_000, input: 0.4, output: 1.6, cacheRead: 0.1, cacheWrite: null },
  "gpt-4.1-nano": { vendor: "openai", per: 1_000_000, input: 0.1, output: 0.4, cacheRead: 0.025, cacheWrite: null },
  o3: { vendor: "openai", per: 1_000_000, input: 2, output: 8, cacheRead: 0.5, cacheWrite: null },
  "o3-mini": { vendor: "openai", per: 1_000_000, input: 1.1, output: 4.4, cacheRead: 0.55, cacheWrite: null },
  "o4-mini": { vendor: "openai", per: 1_000_000, input: 1.1, output: 4.4, cacheRead: 0.275, cacheWrite: null },

  // —— Anthropic：写缓存按 input 的 1.25 倍收，读缓存 0.1 倍
  "claude-opus-4-1": { vendor: "anthropic", per: 1_000_000, input: 15, output: 75, cacheRead: 1.5, cacheWrite: 18.75 },
  "claude-sonnet-4-5": { vendor: "anthropic", per: 1_000_000, input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
  "claude-haiku-4-5": { vendor: "anthropic", per: 1_000_000, input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1.25 },

  // —— Google
  "gemini-2.5-pro": { vendor: "google", per: 1_000_000, input: 1.25, output: 10, cacheRead: 0.31, cacheWrite: null },
  "gemini-2.5-flash": { vendor: "google", per: 1_000_000, input: 0.3, output: 2.5, cacheRead: 0.075, cacheWrite: null },
  "gemini-2.5-flash-lite": { vendor: "google", per: 1_000_000, input: 0.1, output: 0.4, cacheRead: 0.025, cacheWrite: null },

  // —— xAI
  "grok-4": { vendor: "xai", per: 1_000_000, input: 3, output: 15, cacheRead: 0.75, cacheWrite: null },
  "grok-4-fast": { vendor: "xai", per: 1_000_000, input: 0.2, output: 0.5, cacheRead: 0.05, cacheWrite: null },
  "grok-3": { vendor: "xai", per: 1_000_000, input: 3, output: 15, cacheRead: 0.75, cacheWrite: null },
  "grok-3-mini": { vendor: "xai", per: 1_000_000, input: 0.3, output: 0.5, cacheRead: 0.075, cacheWrite: null },

  // —— Moonshot Kimi（人民币折算，不单独计价缓存 → null 回落到 input 价）
  "kimi-k2": { vendor: "moonshot", per: 1_000_000, input: 0.6, output: 2.5, cacheRead: null, cacheWrite: null },
  "kimi-latest": { vendor: "moonshot", per: 1_000_000, input: 0.6, output: 2.5, cacheRead: null, cacheWrite: null },
  "moonshot-v1-8k": { vendor: "moonshot", per: 1_000_000, input: 0.2, output: 2, cacheRead: null, cacheWrite: null },
  "moonshot-v1-32k": { vendor: "moonshot", per: 1_000_000, input: 0.4, output: 2, cacheRead: null, cacheWrite: null },
  "moonshot-v1-128k": { vendor: "moonshot", per: 1_000_000, input: 0.8, output: 2, cacheRead: null, cacheWrite: null },

  // —— 通义千问
  "qwen-max": { vendor: "qwen", per: 1_000_000, input: 2.4, output: 9.6, cacheRead: null, cacheWrite: null },
  "qwen-plus": { vendor: "qwen", per: 1_000_000, input: 0.4, output: 1.2, cacheRead: null, cacheWrite: null },
  "qwen-turbo": { vendor: "qwen", per: 1_000_000, input: 0.05, output: 0.2, cacheRead: null, cacheWrite: null },
  "qwen-long": { vendor: "qwen", per: 1_000_000, input: 0.05, output: 0.2, cacheRead: null, cacheWrite: null },

  // —— 智谱 GLM
  "glm-4.5": { vendor: "zhipu", per: 1_000_000, input: 0.6, output: 2.2, cacheRead: null, cacheWrite: null },
  "glm-4.5-air": { vendor: "zhipu", per: 1_000_000, input: 0.2, output: 0.8, cacheRead: null, cacheWrite: null },
  "glm-4-plus": { vendor: "zhipu", per: 1_000_000, input: 0.7, output: 0.7, cacheRead: null, cacheWrite: null },
  "glm-4-air": { vendor: "zhipu", per: 1_000_000, input: 0.02, output: 0.02, cacheRead: null, cacheWrite: null },
  "glm-4-flash": { vendor: "zhipu", per: 1_000_000, input: 0.007, output: 0.007, cacheRead: null, cacheWrite: null },
}

/** 降序排一次即可：前缀匹配必须先试最长的键，`gpt-4o-mini` 绝不能命中 `gpt-4o` 的价 */
const PRICE_KEYS = Object.keys(PRICE_TABLE).sort((a, b) => b.length - a.length)

/** 脏数据闸：非有限 / 负数 / 非 number 全部归零。厂商返回的 usage 不可信 */
function num0(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null
}

/** 模型 id → 单价。精确优先，再最长前缀；日期后缀（`-2024-08-06`）由前缀天然覆盖 */
export function priceOf(model: string): PriceEntry | null {
  const id = typeof model === "string" ? model.trim().toLowerCase() : ""
  if (!id) return null
  if (Object.prototype.hasOwnProperty.call(PRICE_TABLE, id)) return PRICE_TABLE[id]
  for (const k of PRICE_KEYS) if (id.startsWith(k)) return PRICE_TABLE[k]
  return null
}

/** 分桶计价。`null` 单价回落到 `input` 价，`per` 缺失按 1 算（保证结果有限） */
export function costOf(u: TokenUsage, p: PriceEntry): TokenCost {
  const per = p.per > 0 ? p.per : 1
  const unit = (n: unknown, price: number | null): number => (num0(n) * (price ?? p.input)) / per
  const c = {
    input: unit(u.input, p.input),
    cacheRead: unit(u.cacheRead, p.cacheRead),
    cacheWrite: unit(u.cacheWrite, p.cacheWrite),
    output: unit(u.output, p.output),
  }
  return { ...c, total: c.input + c.cacheRead + c.cacheWrite + c.output }
}

/**
 * 厂商 usage → 四条桶。**永远不抛**：四家字段名各不相同，且都可能缺字段。
 * 关键差别是缓存 token 是不是 `prompt` 的子集：
 * - DeepSeek：`hit` / `miss` 是**并列两桶**，同时给 `prompt_tokens`，不能做减法；
 * - OpenAI / Gemini：`cached` 是 `prompt` 的**子集**，要减掉；
 * - Anthropic：`input_tokens` 之外**额外**给了读写缓存，不减。
 * 做错这一步就是 100% 的量级偏差（DeepSeek 全命中会被算成 1700 而不是 900）。
 */
export function usageFromPayload(payload: unknown): TokenUsage {
  const p = asRecord(payload)
  if (!p) return { ...ZERO_USAGE }
  const u = asRecord(p.usage) ?? asRecord(p.usageMetadata) ?? {}

  const hit = num0(u.prompt_cache_hit_tokens)
  const miss = num0(u.prompt_cache_miss_tokens)
  if ("prompt_cache_hit_tokens" in u || "prompt_cache_miss_tokens" in u) {
    return { input: miss, cacheRead: hit, cacheWrite: 0, output: num0(u.completion_tokens) }
  }

  const prompt = num0(u.promptTokenCount)
  const gCached = num0(u.cachedContentTokenCount)
  if ("promptTokenCount" in u || "cachedContentTokenCount" in u) {
    return { input: Math.max(0, prompt - gCached), cacheRead: gCached, cacheWrite: 0, output: num0(u.candidatesTokenCount) }
  }

  if ("input_tokens" in u || "output_tokens" in u) {
    return {
      input: num0(u.input_tokens),
      cacheRead: num0(u.cache_read_input_tokens),
      cacheWrite: num0(u.cache_creation_input_tokens),
      output: num0(u.output_tokens),
    }
  }

  const oCached = num0(asRecord(u.prompt_tokens_details)?.cached_tokens)
  return { input: Math.max(0, num0(u.prompt_tokens) - oCached), cacheRead: oCached, cacheWrite: 0, output: num0(u.completion_tokens) }
}

/** 提示词总量 = 三条输入桶之和 */
export function promptTokens(u: TokenUsage): number {
  return num0(u?.input) + num0(u?.cacheRead) + num0(u?.cacheWrite)
}

/** 总量 = 提示词 + 输出 */
export function totalTokens(u: TokenUsage): number {
  return promptTokens(u) + num0(u?.output)
}

/** 逐桶相加。负数与 NaN 在入口就被夹掉，总数不会被脏数据拉小 */
export function addUsage(a: TokenUsage, b: TokenUsage): TokenUsage {
  return {
    input: num0(a?.input) + num0(b?.input),
    cacheRead: num0(a?.cacheRead) + num0(b?.cacheRead),
    cacheWrite: num0(a?.cacheWrite) + num0(b?.cacheWrite),
    output: num0(a?.output) + num0(b?.output),
  }
}

/** 缓存命中率 0–1。没提示词时返回 0 而不是 NaN —— 界面上不出现 `NaN%` */
export function cacheHitRate(u: TokenUsage): number {
  const hit = num0(u?.cacheRead)
  const total = hit + num0(u?.input)
  return total > 0 ? hit / total : 0
}

/** 一次性拿齐 UI 需要的三个值。未知模型 → `price`/`cost` 为 null（界面显示「—」） */
export function statsFor(u: TokenUsage, model: string): { price: PriceEntry | null; cost: TokenCost | null; asOf: string } {
  const price = priceOf(model)
  return { price, cost: price ? costOf(u, price) : null, asOf: PRICE_AS_OF }
}

/** `1234 → "1.2k"`。位数随量级走，999 不带 `k`，负数与 NaN 显示 0 而不是 `NaN` */
export function formatTokens(n: number): string {
  const v = Math.round(num0(n))
  if (v < 1_000) return String(v)
  const k = v / 1_000
  if (k < 1_000) return k.toFixed(k < 10 ? 1 : 0) + "k"
  const m = v / 1_000_000
  return m.toFixed(m < 10 ? 1 : 0) + "M"
}

/**
 * 美元金额。小数位随量级增长：`$0.00030` / `$0.0500` / `$3.50`。
 * **非零金额绝不显示成 `$0.00`** —— 那是在宣称免费。低于 $0.0001 一律 `<$0.0001`，
 * `null` / `NaN`（价格未知）显示 `—`，与「免费」在视觉上分开。
 */
export function formatUsd(n: number | null | undefined): string {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—"
  if (n === 0) return "$0"
  const v = Math.abs(n)
  if (v < 0.0001) return "<$0.0001"
  // 小数位取「能显示到第 2 位有效数字」并向上取偶数档：0.3→2、0.05→4、0.0003→5（封顶）
  const dp = Math.min(5, Math.max(2, 2 * Math.ceil(Math.max(1, 1 - Math.floor(Math.log10(v))) / 2)))
  return (n < 0 ? "-$" : "$") + v.toFixed(dp)
}