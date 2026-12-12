export type ProviderKind = "openai" | "anthropic" | "gemini"

export interface ProviderConfig {
  kind: ProviderKind
  apiKey: string
  baseUrl?: string
  model?: string
  maxTokens?: number
  temperature?: number
  /** 可用的工具。只有 OpenAI 兼容协议实现了（见 `buildRequest` 的注释）。 */
  tools?: ToolSpec[]
}

export type Part = { type: "text"; text: string } | { type: "image"; mime: string; dataUrl: string }

export interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool"
  content: string | Part[]
  /** assistant 轮里模型要求的工具调用（原样回传给下一轮） */
  tool_calls?: ToolCallOut[]
  /** role=tool 时对应哪一次调用 */
  tool_call_id?: string
}

/** 模型要求的一次工具调用。`arguments` 是**原始字符串**（各家都这样给）。 */
export interface ToolCallOut {
  id: string
  name: string
  arguments: string
}

/** 工具声明（OpenAI function calling 的形状，其余协议按需转换）。 */
export interface ToolSpec {
  name: string
  description: string
  parameters: Record<string, unknown>
}

export interface ChatRequest {
  messages: ChatMessage[]
  json?: boolean
  stream?: boolean
  signal?: AbortSignal
  onDelta?: (delta: string) => void
  /** 思考增量（DeepSeek 的 reasoning_content / Anthropic 的 thinking）。 */
  onReasoning?: (delta: string) => void
  maxTokens?: number
  temperature?: number
  /** 可用的工具。只有 OpenAI 兼容协议实现了（见 `buildRequest` 的注释）。 */
  tools?: ToolSpec[]
}

export interface Usage {
  input: number
  output: number
}

export interface ChatResult {
  text: string
  /** 模型这一轮要求调用的工具（空 = 说完了） */
  toolCalls?: ToolCallOut[]
  /** 模型的思考过程（可能为空串）。不进正文，只用于界面上那个折叠块。 */
  reasoning?: string
  model: string
  usage: Usage
  ms: number
  attempts: number
}

export const DEFAULT_BASE: Record<ProviderKind, string> = {
  openai: "https://api.openai.com",
  anthropic: "https://api.anthropic.com",
  gemini: "https://generativelanguage.googleapis.com",
}

export const DEFAULT_MODEL: Record<ProviderKind, string> = {
  openai: "gpt-4o-mini",
  anthropic: "claude-sonnet-4-5",
  gemini: "gemini-2.0-flash",
}

export const VISION_MODEL_HINT = "出图/读图请选择支持视觉输入的模型"

const LEGACY_KIND: Record<string, ProviderKind> = {
  openai: "openai",
  deepseek: "openai",
  moonshot: "openai",
  qwen: "openai",
  ollama: "openai",
  claude: "anthropic",
  anthropic: "anthropic",
  gemini: "gemini",
  google: "gemini",
}

export function normalizeKind(raw: string): ProviderKind {
  return LEGACY_KIND[String(raw || "").toLowerCase()] || "openai"
}

export function inferModel(kind: ProviderKind, explicit?: string): string {
  const m = (explicit || "").trim()
  return m || DEFAULT_MODEL[kind]
}

/**
 * 去掉 base 结尾的**版本段**（`/v1`、`/v2`、`/v1beta` …）。
 *
 * 为什么要去：三种协议的 URL 都是自己往后拼版本段的 ——
 * openai `base + "/v1/chat/completions"`、anthropic `base + "/v1/messages"`、
 * gemini `base + "/v1beta/models/…"`。所以 base **必须不带**版本段。
 *
 * 而**所有 OpenAI 兼容中转/聚合平台的文档都让你填「带 /v1 的 base url」**
 * （apihub、oneapi、newapi、各类 proxy 都是）。
 * 不去掉就会拼出 `https://apihub.agnes-ai.com/v1/v1/chat/completions` —— 404，
 * 而且报错是「模型不存在/无权限」这种误导性文案，用户根本查不到是自己填多了个 `/v1`。
 *
 * 只去**结尾那一段**，中间的路径段原样保留：
 * `https://openrouter.ai/api/v1` → `https://openrouter.ai/api` → 拼出 `/api/v1/chat/completions` ✓
 */
function stripVersionSuffix(base: string): string {
  return base.replace(/\/v\d+(?:[a-z]+)?$/i, "")
}

export function resolveBase(kind: ProviderKind, explicit?: string): string {
  const raw = (explicit || "").trim() || DEFAULT_BASE[kind]
  const trimmed = raw.replace(/\/+$/, "")
  const stripped = stripVersionSuffix(trimmed)
  // 用户只填了 "/v1" 之类（极端输入）时不要返回空串，否则会拼出 "/v1/chat/completions"
  return stripped || trimmed || raw
}

function textOf(content: string | Part[]): string {
  if (typeof content === "string") return content
  return content.filter((p) => p.type === "text").map((p) => p.text).join("\n")
}

function imagesOf(content: string | Part[]): { mime: string; data: string }[] {
  if (typeof content === "string") return []
  return content
    .filter((p): p is { type: "image"; mime: string; dataUrl: string } => p.type === "image")
    .map((p) => {
      const comma = p.dataUrl.indexOf(",")
      return { mime: p.mime || "image/png", data: comma >= 0 ? p.dataUrl.slice(comma + 1) : p.dataUrl }
    })
}

export function toOpenAiMessages(messages: ChatMessage[]) {
  return messages.map((m) => {
    // tool 结果与 assistant 的 tool_calls 必须原样带回去，否则第二轮模型会失忆
    if (m.role === "tool") return { role: "tool", tool_call_id: m.tool_call_id || "", content: textOf(m.content) }
    const imgs = imagesOf(m.content)
    if (!imgs.length) {
      return m.tool_calls?.length
        ? { role: m.role, content: textOf(m.content) || null, tool_calls: m.tool_calls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: c.arguments } })) }
        : { role: m.role, content: textOf(m.content) }
    }
    return {
      role: m.role,
      content: [
        { type: "text", text: textOf(m.content) },
        ...imgs.map((i) => ({ type: "image_url", image_url: { url: "data:" + i.mime + ";base64," + i.data } })),
      ],
    }
  })
}

export function toAnthropicMessages(messages: ChatMessage[]) {
  const system = messages.filter((m) => m.role === "system").map((m) => textOf(m.content)).join("\n\n")
  const rest = messages
    .filter((m) => m.role !== "system")
    .map((m) => {
      const imgs = imagesOf(m.content)
      if (!imgs.length) return { role: m.role, content: textOf(m.content) }
      return {
        role: m.role,
        content: [
          ...imgs.map((i) => ({ type: "image", source: { type: "base64", media_type: i.mime, data: i.data } })),
          { type: "text", text: textOf(m.content) },
        ],
      }
    })
  return { system, messages: rest }
}

export function toGeminiContents(messages: ChatMessage[]) {
  const system = messages.filter((m) => m.role === "system").map((m) => textOf(m.content)).join("\n\n")
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => {
      const imgs = imagesOf(m.content)
      const parts: Record<string, unknown>[] = imgs.map((i) => ({ inline_data: { mime_type: i.mime, data: i.data } }))
      parts.push({ text: textOf(m.content) })
      return { role: m.role === "assistant" ? "model" : "user", parts }
    })
  return { system, contents }
}

export interface BuiltRequest {
  url: string
  init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }
}

export function buildRequest(cfg: ProviderConfig, req: ChatRequest): BuiltRequest {
  const kind = cfg.kind
  const model = inferModel(kind, cfg.model)
  const maxTokens = req.maxTokens || cfg.maxTokens || 4096
  const temperature = req.temperature ?? cfg.temperature ?? 0.4
  const base = resolveBase(kind, cfg.baseUrl)

  if (kind === "anthropic") {
    const { system, messages } = toAnthropicMessages(req.messages)
    return {
      url: base + "/v1/messages",
      init: {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": cfg.apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          temperature,
          stream: !!req.stream,
          ...(system ? { system } : {}),
          messages,
        }),
        signal: req.signal,
      },
    }
  }

  if (kind === "gemini") {
    const { system, contents } = toGeminiContents(req.messages)
    const method = req.stream ? "streamGenerateContent?alt=sse&key=" : "generateContent?key="
    return {
      url: base + "/v1beta/models/" + model + ":" + method + cfg.apiKey,
      init: {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contents,
          ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
          generationConfig: {
            maxOutputTokens: maxTokens,
            temperature,
            ...(req.json ? { responseMimeType: "application/json" } : {}),
          },
        }),
        signal: req.signal,
      },
    }
  }

  return {
    url: base + "/v1/chat/completions",
    init: {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + cfg.apiKey },
      body: JSON.stringify({
        model,
        messages: toOpenAiMessages(req.messages),
        max_tokens: maxTokens,
        temperature,
        stream: !!req.stream,
        ...(req.json ? { response_format: { type: "json_object" } } : {}),
        // 工具只接 OpenAI 兼容协议：Anthropic / Gemini 的 schema 与流式增量都不同，
        // 半套实现比没有更糟（模型以为有工具、调完拿不到结果）。
        ...(req.tools && req.tools.length
          ? { tools: req.tools.map((t) => ({ type: "function", function: t })), tool_choice: "auto" }
          : {}),
      }),
      signal: req.signal,
    },
  }
}

export function parseResponse(kind: ProviderKind, payload: unknown): { text: string; usage: Usage } {
  const p = (payload || {}) as Record<string, never>
  if (kind === "anthropic") {
    const blocks = (p.content as unknown as { type: string; text?: string }[]) || []
    return {
      text: blocks.filter((b) => b.type === "text").map((b) => b.text || "").join(""),
      usage: {
        input: (p.usage as unknown as { input_tokens?: number })?.input_tokens || 0,
        output: (p.usage as unknown as { output_tokens?: number })?.output_tokens || 0,
      },
    }
  }
  if (kind === "gemini") {
    const cands = (p.candidates as unknown as { content?: { parts?: { text?: string }[] } }[]) || []
    const text = cands.map((c) => (c.content?.parts || []).map((x) => x.text || "").join("")).join("")
    const um = p.usageMetadata as unknown as { promptTokenCount?: number; candidatesTokenCount?: number }
    return { text, usage: { input: um?.promptTokenCount || 0, output: um?.candidatesTokenCount || 0 } }
  }
  const choices = (p.choices as unknown as { message?: { content?: string } }[]) || []
  const um = p.usage as unknown as { prompt_tokens?: number; completion_tokens?: number }
  return {
    text: choices.map((c) => c.message?.content || "").join(""),
    usage: { input: um?.prompt_tokens || 0, output: um?.completion_tokens || 0 },
  }
}

/**
 * 非流式响应里的思考。
 *
 * 流式路径在 `parseSseParts` 里逐块收集，这里补上「一次性返回」的那条路 ——
 * 有些兼容层（自建代理、部分 Ollama 前端）不支持 stream，思考只在 message 里出现一次。
 */
export function parseReasoning(kind: ProviderKind, payload: unknown): string {
  const p = (payload || {}) as Record<string, unknown>
  if (kind === "anthropic") {
    const blocks = (p.content as { type?: string; thinking?: string }[]) || []
    return blocks.filter((b) => b.type === "thinking").map((b) => b.thinking || "").join("")
  }
  if (kind === "gemini") {
    const cands = (p.candidates as { content?: { parts?: { text?: string; thought?: boolean }[] } }[]) || []
    return cands
      .map((c) => (c.content?.parts || []).filter((x) => x.thought).map((x) => x.text || "").join(""))
      .join("")
  }
  const choices = (p.choices as { message?: { reasoning_content?: string; reasoning?: string } }[]) || []
  return choices.map((c) => c.message?.reasoning_content || c.message?.reasoning || "").join("")
}

/** 非流式响应里的工具调用（只有 OpenAI 兼容协议有）。 */
export function parseToolCalls(kind: ProviderKind, payload: unknown): ToolCallOut[] {
  if (kind !== "openai") return []
  const p = (payload || {}) as { choices?: { message?: { tool_calls?: { id?: string; function?: { name?: string; arguments?: string } }[] } }[] }
  const list = p.choices?.[0]?.message?.tool_calls || []
  return list
    .filter((c) => c.function?.name)
    .map((c) => ({ id: c.id || "", name: c.function!.name!, arguments: c.function?.arguments || "{}" }))
}

export function parseErrorPayload(payload: unknown): string {
  const p = (payload || {}) as Record<string, unknown>
  const err = p.error as Record<string, unknown> | undefined
  if (err && typeof err.message === "string") return err.message
  if (typeof p.message === "string") return p.message
  if (typeof p.error === "string") return p.error
  return ""
}

export interface ErrorHint {
  title: string
  detail: string
  retriable: boolean
}

export function describeError(status: number, payload: unknown): ErrorHint {
  const raw = parseErrorPayload(payload)
  if (status === 401 || status === 403) {
    return { title: "密钥无效或无权限", detail: raw || "请检查 API Key 是否填写正确、是否已开通该模型", retriable: false }
  }
  if (status === 404) {
    return { title: "模型或接口地址不存在", detail: raw || "请检查模型名与自定义地址是否正确", retriable: false }
  }
  if (status === 429) {
    return { title: "触发限流或额度用尽", detail: raw || "稍后重试，或更换模型/账号", retriable: true }
  }
  if (status >= 500) {
    return { title: "服务商暂时不可用", detail: raw || "稍后重试", retriable: true }
  }
  return { title: "请求失败（HTTP " + status + "）", detail: raw || "请检查网络与配置", retriable: status >= 500 }
}

export function describeThrown(err: unknown): ErrorHint {
  const e = err as Error
  const name = e?.name || ""
  const msg = e?.message || String(err)
  if (name === "AbortError") return { title: "已取消", detail: msg, retriable: false }
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
    return {
      title: "无法连接服务商",
      detail: "常见原因：网络不可达、服务商未开放浏览器直连（CORS）、或自定义地址不包含协议与路径。可在「自定义地址」中填入自建代理。",
      retriable: true,
    }
  }
  return { title: "请求异常", detail: msg, retriable: true }
}

export interface SsePart {
  text?: string
  reasoning?: string
  /** 工具调用的增量（OpenAI 兼容协议） */
  tool?: { index: number; id?: string; name?: string; args?: string }
}

/**
 * 解析一段 SSE 里的增量。
 *
 * 为什么不是「再加一个 parseReasoningSse」：同一个 chunk 只能解析一次，
 * 两个函数各扫一遍既慢又容易漂移（一个加了协议分支、另一个忘了）。
 * 所以唯一真相是 `parseSseParts`，`parseSseLines` 退化成它的薄包装。
 */
export function parseSseParts(kind: ProviderKind, chunk: string): SsePart[] {
  const out: SsePart[] = []
  for (const rawLine of chunk.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith(":") || line.startsWith("event:")) continue
    if (!line.startsWith("data:")) continue
    const data = line.slice(5).trim()
    if (!data || data === "[DONE]") continue
    try {
      const j = JSON.parse(data) as Record<string, unknown>
      if (kind === "anthropic") {
        if (j.type === "content_block_delta") {
          const d = j.delta as { type?: string; text?: string; thinking?: string } | undefined
          // 思考块走 thinking_delta，正文走 text_delta —— 两者必须分开收集，
          // 否则思考会被当成正文渲染在气泡里。
          if (d?.type === "thinking_delta" && d.thinking) out.push({ reasoning: d.thinking })
          else if (d?.text) out.push({ text: d.text })
        }
      } else if (kind === "gemini") {
        const cands = j.candidates as { content?: { parts?: { text?: string; thought?: boolean }[] } }[] | undefined
        for (const c of cands || []) {
          for (const p of c.content?.parts || []) {
            if (!p.text) continue
            out.push(p.thought ? { reasoning: p.text } : { text: p.text })
          }
        }
      } else {
        const choices = j.choices as
          | {
              delta?: {
                content?: string
                reasoning_content?: string
                reasoning?: string
                tool_calls?: { index?: number; id?: string; function?: { name?: string; arguments?: string } }[]
              }
            }[]
          | undefined
        for (const c of choices || []) {
          const d = c.delta
          for (const tc of d?.tool_calls || []) {
            out.push({
              tool: { index: typeof tc.index === "number" ? tc.index : 0, id: tc.id, name: tc.function?.name, args: tc.function?.arguments },
            })
          }
          // 三家字段名：DeepSeek/多数兼容层用 reasoning_content，OpenRouter 用 reasoning
          const r = d?.reasoning_content || d?.reasoning
          if (r) out.push({ reasoning: r })
          if (d?.content) out.push({ text: d.content })
        }
      }
    } catch {
      void 0
    }
  }
  return out
}

/** 兼容入口：只要正文。既有调用与测试不用改。 */
export function parseSseLines(kind: ProviderKind, chunk: string): string[] {
  return parseSseParts(kind, chunk)
    .map((p) => p.text)
    .filter((x): x is string => !!x)
}

const RETRYABLE = new Set([408, 409, 425, 429, 500, 502, 503, 504])

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const id = setTimeout(resolve, ms)
    if (signal) {
      const onAbort = () => {
        clearTimeout(id)
        reject(new DOMException("Aborted", "AbortError"))
      }
      if (signal.aborted) onAbort()
      else signal.addEventListener("abort", onAbort, { once: true })
    }
  })

export async function chat(cfg: ProviderConfig, req: ChatRequest, fetchImpl: typeof fetch = fetch): Promise<ChatResult> {
  if (!cfg.apiKey) throw Object.assign(new Error("缺少 API Key"), { name: "ConfigError" })
  const kind = cfg.kind
  const model = inferModel(kind, cfg.model)
  const t0 = Date.now()
  let lastHint: ErrorHint | null = null
  let attempts = 0

  for (let attempt = 0; attempt < 3; attempt++) {
    attempts = attempt + 1
    const built = buildRequest(cfg, req)
    try {
      const res = await fetchImpl(built.url, built.init)
      if (!res.ok) {
        let payload: unknown = null
        try {
          payload = await res.json()
        } catch {
          try {
            payload = { message: await res.text() }
          } catch {
            payload = null
          }
        }
        lastHint = describeError(res.status, payload)
        if (RETRYABLE.has(res.status) && attempt < 2 && !req.signal?.aborted) {
          await sleep(400 * Math.pow(2, attempt), req.signal)
          continue
        }
        throw Object.assign(new Error(lastHint.title + "：" + lastHint.detail), { name: "ProviderError", hint: lastHint })
      }

      if (req.stream && res.body) {
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let raw = ""
        let pending = ""
        let text = ""
        let reasoning = ""
        const calls = new Map<number, { id: string; name: string; args: string }>()
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value, { stream: true })
          raw += chunk
          pending += chunk
          const idx = pending.lastIndexOf("\n")
          if (idx < 0) continue
          const ready = pending.slice(0, idx + 1)
          pending = pending.slice(idx + 1)
          for (const piece of parseSseParts(kind, ready)) {
            if (piece.tool) {
              const cur = calls.get(piece.tool.index) || { id: "", name: "", args: "" }
              if (piece.tool.id) cur.id = piece.tool.id
              if (piece.tool.name) cur.name = piece.tool.name
              if (piece.tool.args) cur.args += piece.tool.args
              calls.set(piece.tool.index, cur)
            }
            if (piece.reasoning) {
              reasoning += piece.reasoning
              req.onReasoning?.(piece.reasoning)
            }
            if (piece.text) {
              text += piece.text
              req.onDelta?.(piece.text)
            }
          }
        }
        const tail = decoder.decode()
        raw += tail
        pending += tail
        for (const piece of parseSseParts(kind, pending)) {
          if (piece.tool) {
            const cur = calls.get(piece.tool.index) || { id: "", name: "", args: "" }
            if (piece.tool.id) cur.id = piece.tool.id
            if (piece.tool.name) cur.name = piece.tool.name
            if (piece.tool.args) cur.args += piece.tool.args
            calls.set(piece.tool.index, cur)
          }
          if (piece.reasoning) {
            reasoning += piece.reasoning
            req.onReasoning?.(piece.reasoning)
          }
          if (piece.text) {
            text += piece.text
            req.onDelta?.(piece.text)
          }
        }
        if (!text && raw.trim()) {
          try {
            text = parseResponse(kind, JSON.parse(raw)).text
          } catch {
            void 0
          }
        }
        return {
          text,
          reasoning,
          toolCalls: [...calls.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([, c]) => ({ id: c.id, name: c.name, arguments: c.args }))
            .filter((c) => c.name),
          model,
          usage: { input: 0, output: 0 },
          ms: Date.now() - t0,
          attempts,
        }
      }

      const payload = await res.json()
      const { text, usage } = parseResponse(kind, payload)
      const reasoning = parseReasoning(kind, payload)
      if (reasoning) req.onReasoning?.(reasoning)
      const toolCalls = parseToolCalls(kind, payload)
      return { text, reasoning, toolCalls, model, usage, ms: Date.now() - t0, attempts }
    } catch (err) {
      const e = err as Error & { name?: string; hint?: ErrorHint }
      if (e.name === "AbortError" || e.name === "ProviderError") throw err
      lastHint = describeThrown(err)
      if (attempt < 2 && !req.signal?.aborted) {
        await sleep(400 * Math.pow(2, attempt), req.signal)
        continue
      }
      throw Object.assign(new Error(lastHint.title + "：" + lastHint.detail), { name: "ProviderError", hint: lastHint })
    }
  }

  throw Object.assign(new Error(lastHint ? lastHint.title + "：" + lastHint.detail : "请求失败"), { name: "ProviderError", hint: lastHint })
}

export function extractJson(text: string): unknown | null {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
  const raw = fenced ? fenced[1] : text
  const first = Math.min(
    ...[raw.indexOf("{"), raw.indexOf("[")].filter((i) => i >= 0).concat([Number.POSITIVE_INFINITY]),
  )
  if (!Number.isFinite(first)) return null
  const open = raw[first]
  const close = open === "{" ? "}" : "]"
  let depth = 0
  let inStr = false
  let esc = false
  for (let i = first; i < raw.length; i++) {
    const ch = raw[i]
    if (inStr) {
      if (esc) esc = false
      else if (ch === "\\") esc = true
      else if (ch === '"') inStr = false
      continue
    }
    if (ch === '"') inStr = true
    else if (ch === open) depth++
    else if (ch === close) {
      depth--
      if (depth === 0) {
        try {
          return JSON.parse(raw.slice(first, i + 1))
        } catch {
          return null
        }
      }
    }
  }
  return null
}

export function estimateTokens(text: string): number {
  let cjk = 0
  for (const ch of text) if (/[\u3000-\u9fff\uf900-\ufaff]/.test(ch)) cjk++
  const rest = text.length - cjk
  return Math.ceil(cjk * 1.6 + rest / 4)
}

export interface ModelPrice {
  input: number
  output: number
}

export const MODEL_PRICES: Record<string, ModelPrice> = {
  "gpt-4o-mini": { input: 0.15, output: 0.6 },
  "gpt-4o": { input: 2.5, output: 10 },
  "claude-sonnet-4-5": { input: 3, output: 15 },
  "gemini-2.0-flash": { input: 0.1, output: 0.4 },
  "deepseek-chat": { input: 0.27, output: 1.1 },
}

export function priceOf(model: string, table: Record<string, ModelPrice> = MODEL_PRICES): ModelPrice | null {
  const key = String(model || "").toLowerCase()
  if (table[key]) return table[key]
  const hit = Object.keys(table).find((k) => key.startsWith(k) || key.includes(k))
  return hit ? table[hit] : null
}

export function estimateCost(usage: Usage, price: ModelPrice): number {
  return (usage.input * price.input + usage.output * price.output) / 1_000_000
}
