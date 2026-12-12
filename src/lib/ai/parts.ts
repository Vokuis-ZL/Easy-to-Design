/**
 * 对话消息的「分片」模型 —— 对齐 opencode 的 message parts。
 *
 * ## 为什么要拆成 parts
 *
 * 一条助手回复里其实有四种东西：**思考**、**工具调用**、**正文**、**步骤边界**。
 * 上一版把它们压成一个 `text` 字符串，于是：
 * - 模型的 reasoning（DeepSeek 的 `reasoning_content`、Anthropic 的 thinking）被丢掉；
 * - 「我生成了 3 屏 / 24 个组件」只能混在正文里，用户分不清哪句是它说的、哪件是它做的；
 * - 想折叠思考过程也没有结构可折。
 *
 * opencode 的做法是消息带 `parts[]`，每种 part 有自己的渲染方式（reasoning 折叠、
 * tool 显示状态与输入输出、text 直接排版）。这里用同一套形状，但**只保留这个应用
 * 真的会产生的三种** —— 没有 file/patch/snapshot 那些，因为 ETD 不改用户的仓库。
 *
 * ## 兼容旧存档
 *
 * 上一版存的是 `{ role, text }`。`toChatMsg()` 会把它们迁移成
 * `{ role, parts: [{ type: "text", text }] }`，所以老对话打开后仍然可读 ——
 * 迁移放在读取处而不是写盘处，坏数据不会传染给新消息。
 */

/** 种类化的分片（opencode 的 Part 设计：后端用类型承载不同内容，前端按类型分发渲染）。 */
export type ChatPart =
  /** 最终回答正文，流式追加 */
  | { type: "text"; text: string }
  /** 思考过程：可折叠；带开始/结束时间（spec 一.1） */
  | {
      type: "reasoning"
      text: string
      /** 总耗时（旧存档就有；新存档同时也有 startedAt/endedAt） */
      ms?: number
      startedAt?: number
      endedAt?: number
    }
  /** 工具调用：一张四态卡片（pending → running → completed / error） */
  | ToolPart
  /**
   * AI 向用户的提问记录（ask_user 的完成后形态）。
   * pending/running 期间走独立的实时问询 UI（见 AiQuestion），不落 part；
   * 回答完成才落一条，切换会话/重开应用后 Q&A 仍然可读。
   */
  | { type: "question"; id: string; question: string; options: string[]; answer: string }
  /**
   * 预留：插件/工具注入的 UI 卡片（spec 五.4，opencode ui_render / ui_ask 的形状）。
   * 目前没有产生方；先让类型与迁移认得它，渲染器给通用兜底（可折叠可复制），
   * 等真有插件时只加渲染器不改数据层。
   */
  | { type: "ui"; id: string; hook: string; title?: string; /** JSON 文本（保持可序列化/可存盘） */ payload: string }
  /** 内部分步标记（agent 每一轮工具循环 = 一步）。不直接渲染，用于分组与耗时。 */
  | { type: "step-start"; round: number }
  | { type: "step-finish"; round: number; ms?: number }

/** 工具调用的四态状态机（spec 一.2）。 */
export type ToolStatus = "pending" | "running" | "completed" | "error"

export interface ToolPart {
  type: "tool"
  /** 稳定 callID：同一轮里多次同名调用要能区分 */
  id: string
  /** 工具名，与 g11n 键 `ai2.tool.<tool>` 对应 */
  tool: string
  status: ToolStatus
  /** 一行摘要（例如「3 屏 / 24 个组件」），各工具自己的格式 */
  title?: string
  /** 折叠后的输入（JSON 或人话），可选 */
  input?: string
  /** 折叠后的输出（completed 时），可选 */
  output?: string
  /** error 时的人类可读消息——错误卡片必现这一条，不吞成因为一行「失败了」 */
  error?: string
  /** 这一步自身的耗时（可选） */
  ms?: number
  /** 结构化元数据（路径 / pattern / URL / 命中数…），渲染器按工具挑用 */
  meta?: Record<string, string>
}

export interface ChatMsg {
  role: "user" | "assistant"
  parts: ChatPart[]
  /** 毫秒时间戳；旧存档没有，渲染时当 0 处理 */
  at?: number
  /**
   * 本轮总结（WorkBuddy 的回复末尾统计条）。只在一条助手回复**完成时**写一次：
   * 总耗时 / 工具调用次数 / 输入输出 tokens。旧存档没有，渲染时忽略。
   */
  stats?: { ms: number; tools: number; tokensIn: number; tokensOut: number }
  /**
   * 同一条用户消息的其他问法（user 消息编辑的产物）。variants[variant] 是当前显示的那句，
   * variants[0] 永远是最初的原话 —— 第一轮永远可回退。
   */
  variants?: string[]
  variant?: number
}

/** 只取正文 —— 用于「把历史发回模型」和写盘前的搜索。 */
export function textOf(msg: ChatMsg): string {
  return msg.parts
    .filter((p): p is Extract<ChatPart, { type: "text" }> => p.type === "text")
    .map((p) => p.text)
    .join("")
}

/**
 * 取「当前显示的那条用户话」：编辑过的消息按 variant 回读，
 * 没编辑过的走 textOf。重发 / 重生成必须发**显示中的**那句，不是别的问法。
 */
export function userText(msg: ChatMsg): string {
  if (msg.role !== "user" || !msg.variants || msg.variant === undefined) return textOf(msg)
  return msg.variants[msg.variant] ?? textOf(msg)
}

/** 整条消息有没有可见内容（空回复不该渲染成一个空气泡）。隐藏工具不算可见。 */
export function hasVisible(msg: ChatMsg): boolean {
  return msg.parts.some((p) => {
    if (!renderable(p)) return false
    if (p.type === "text" || p.type === "reasoning") return p.text.trim().length > 0
    return true
  })
}

/**
 * 旧格式迁移 + 脏数据兜底。
 *
 * 接受三种输入：新格式 `{role, parts}`、旧格式 `{role, text}`、以及任何垃圾 ——
 * 最后一种返回 null，由调用方过滤掉。**不抛**：一条坏消息不该让整段对话打不开。
 */
export function toChatMsg(raw: unknown): ChatMsg | null {
  if (!raw || typeof raw !== "object") return null
  const r = raw as Record<string, unknown>
  const role = r.role === "assistant" ? "assistant" : r.role === "user" ? "user" : null
  if (!role) return null
  const at = typeof r.at === "number" && Number.isFinite(r.at) ? r.at : undefined

  if (Array.isArray(r.parts)) {
    const parts = r.parts.filter(isPart)
    if (!parts.length) return null
    // stats 是可选附加物：形状不对就丢弃，不抛 —— 一条坏数据不该毁掉整段对话
    const variants = Array.isArray(r.variants) ? r.variants.filter((x): x is string => typeof x === "string") : undefined
    const variant = typeof r.variant === "number" && Number.isFinite(r.variant) ? r.variant : undefined
    return { role, parts, at, stats: isStats(r.stats) ? r.stats : undefined, variants, variant }
  }
  if (typeof r.text === "string") {
    return r.text ? { role, parts: [{ type: "text", text: r.text }], at } : null
  }
  return null
}

function isPart(v: unknown): v is ChatPart {
  if (!v || typeof v !== "object") return false
  const p = v as Record<string, unknown>
  if (p.type === "text" || p.type === "reasoning") return typeof p.text === "string"
  if (p.type === "question") return typeof p.id === "string" && typeof p.question === "string" && Array.isArray(p.options) && typeof p.answer === "string"
  if (p.type === "ui") return typeof p.id === "string" && typeof p.hook === "string" && typeof p.payload === "string"
  if (p.type === "step-start" || p.type === "step-finish") return typeof (p as { round?: unknown }).round === "number"
  if (p.type === "tool") {
    if (typeof p.tool !== "string") return false
    // 旧存档是 "done"，迁移成 completed —— 读取处迁移，坏数据不会写回去传染新消息
    if (p.status === "done") p.status = "completed"
    if (p.status !== "pending" && p.status !== "running" && p.status !== "completed" && p.status !== "error") return false
    return true
  }
  return false
}

function isStats(v: unknown): v is NonNullable<ChatMsg["stats"]> {
  if (!v || typeof v !== "object") return false
  const s = v as Record<string, unknown>
  return [s.ms, s.tools, s.tokensIn, s.tokensOut].every((x) => typeof x === "number" && Number.isFinite(x))
}

/** 追加正文。没有 text part 就新建一个；有就接在最后一个后面（保持流式顺序）。 */
export function appendText(parts: ChatPart[], delta: string): ChatPart[] {
  if (!delta) return parts
  const last = parts[parts.length - 1]
  if (last?.type === "text") return [...parts.slice(0, -1), { ...last, text: last.text + delta }]
  return [...parts, { type: "text", text: delta }]
}

/**
 * 追加思考。与正文分开累积：模型经常「先想后说」再「边说边想」，
 * 合并成一段会让折叠块把正文也吞进去。
 *
 * `startedAt`（毫秒）在**新建**该思考块时写入 —— spec 一.1 要求思考带开始/结束时间。
 * 调用方传 `Date.now()`，本文件不读时钟（保持可测）。
 */
export function appendReasoning(parts: ChatPart[], delta: string, startedAt?: number): ChatPart[] {
  if (!delta) return parts
  const last = parts[parts.length - 1]
  if (last?.type === "reasoning") return [...parts.slice(0, -1), { ...last, text: last.text + delta }]
  return [...parts, { type: "reasoning", text: delta, ...(startedAt !== undefined ? { startedAt } : {}) }]
}

/** 插入或替换一条工具调用（同 id 覆盖，用于 pending → running → completed）。 */
export function upsertTool(parts: ChatPart[], tool: ToolPart): ChatPart[] {
  const i = parts.findIndex((p) => p.type === "tool" && p.id === tool.id)
  if (i < 0) return [...parts, tool]
  const next = parts.slice()
  next[i] = tool
  return next
}

/** 插入或替换一条提问记录（ask_user 的完成后形态；同 id 覆盖）。 */
export function upsertQuestion(parts: ChatPart[], q: Extract<ChatPart, { type: "question" }>): ChatPart[] {
  const i = parts.findIndex((p) => p.type === "question" && p.id === q.id)
  if (i < 0) return [...parts, q]
  const next = parts.slice()
  next[i] = q
  return next
}

/** 插入或替换一步标记（agent 分步）。同 round 覆盖，步标记不渲染只分组。 */
export function upsertStep(parts: ChatPart[], mark: Extract<ChatPart, { type: "step-start" | "step-finish" }>): ChatPart[] {
  if (mark.type === "step-start") {
    const i = parts.findIndex((p) => p.type === "step-start" && p.round === mark.round)
    if (i < 0) return [...parts, mark]
    const next = parts.slice()
    next[i] = mark
    return next
  }
  return [...parts, mark]
}

/**
 * 思考收尾：盖 `endedAt`（spec 一.1），并把每段思考的耗时算成「自己这段」的——
 * 有 startedAt 的段用 endedAt - startedAt；旧存档没有 startedAt，回退 caller 给的整轮值。
 * 只在流结束后算一次，避免每帧重算。已算过的段不动。
 */
export function stampReasoning(parts: ChatPart[], fallbackMs: number, endedAt?: number): ChatPart[] {
  const end = endedAt ?? Date.now()
  return parts.map((p) => {
    if (p.type !== "reasoning" || p.ms !== undefined) return p
    const ms = p.startedAt !== undefined ? Math.max(0, end - p.startedAt) : fallbackMs
    return { ...p, ms, endedAt: p.endedAt ?? end }
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// 渲染规则（spec 一.3 / 一.4）：集中在这里，不散落进各个组件。
// ─────────────────────────────────────────────────────────────────────────────

/**
 * 不渲染的工具：ask_user 有**替身** —— 问与答作为 `question` part 记录（一等公民），
 * pending/running 期间只走独立的实时问询 UI、不往消息流里塞卡片。
 */
export const HIDDEN_TOOLS = new Set(["ask_user"])

/** 连续同类工具的「上下文读取」分组：这些工具都是往上下文里搬内容，不是改东西。 */
export const CONTEXT_TOOLS = new Set(["list_files", "read_file", "grep_files"])

/** 渲染单元：单分片，或合并后的「上下文读取」工具组（spec 一.4）。 */
export type RenderUnit = { kind: "part"; part: ChatPart } | { kind: "toolGroup"; parts: ToolPart[] }

/** 不直接渲染的分片：隐藏工具（有替身）、内部步标记（用于分组与耗时）。 */
export function renderable(p: ChatPart): boolean {
  if (p.type === "tool") return !HIDDEN_TOOLS.has(p.tool)
  if (p.type === "step-start" || p.type === "step-finish") return false
  return true
}

/** 把一条消息的分片整理成渲染单元：隐藏规则 + 相邻同类分片/工具合并成组。 */
export function unitize(parts: ChatPart[]): RenderUnit[] {
  const out: RenderUnit[] = []
  const group: ToolPart[] = []
  const flush = () => {
    if (group.length) {
      out.push({ kind: "toolGroup", parts: [...group] })
      group.length = 0
    }
  }
  for (const p of parts) {
    if (p.type === "tool" && CONTEXT_TOOLS.has(p.tool)) {
      group.push(p)
      continue
    }
    // 非同类工具 / text / reasoning / 标记 —— 都会**结束**当前分组（spec 一.4）
    flush()
    if (!renderable(p)) continue
    // 相邻的 text / reasoning 合成一个 part：「边想边说」时 delta 级没收干净，
    // 会产生 reasoning,text,reasoning,text… 的碎片，不合并就是一串零散的
    // 折叠块和断行。只合**相邻**的 —— 隔着正文的思考仍各自成段（它本来就是两段）。
    const prev = out.length ? out[out.length - 1] : null
    const prevPart = prev?.kind === "part" ? prev.part : null
    if (prevPart && p.type === "text" && prevPart.type === "text") {
      out[out.length - 1] = { kind: "part", part: { type: "text", text: prevPart.text + p.text } }
      continue
    }
    if (prevPart && p.type === "reasoning" && prevPart.type === "reasoning") {
      const merged: Extract<ChatPart, { type: "reasoning" }> = {
        type: "reasoning",
        text: prevPart.text + p.text,
        ms: (prevPart.ms ?? 0) + (p.ms ?? 0) || undefined,
        startedAt: prevPart.startedAt ?? p.startedAt,
        endedAt: p.endedAt ?? prevPart.endedAt,
      }
      out[out.length - 1] = { kind: "part", part: merged }
      continue
    }
    out.push({ kind: "part", part: p })
  }
  flush()
  return out
}

/** 组里有没有失败（组摘要行要不要带出错误）。 */
export function groupHasError(parts: ToolPart[]): boolean {
  return parts.some((p) => p.status === "error")
}

/**
 * 平滑输出：一次从缓冲里吐多少个字符。
 *
 * 24ms 一跳，积压越多一次吐越多 —— 但**至少 1 个**：
 * 掉到 0 会让缓冲永远排不空（而网络那边已经结束了）。
 *
 * 为什么是 /8 而不是固定值：固定 2 字/跳 = 83 字/秒，长回答会明显落后于模型；
 * 固定 40 字/跳又等于没有平滑。按积压比例取，既追得上，也不会一帧刷一屏。
 */
export function drainStep(pending: number): number {
  if (pending <= 0) return 0
  return Math.max(1, Math.ceil(pending / 8))
}
