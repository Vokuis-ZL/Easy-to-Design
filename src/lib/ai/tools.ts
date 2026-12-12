/**
 * AI 的工具（对齐 opencode 的 tool calling）。
 *
 * ## 这个软件里「工具」是什么
 *
 * 不是任意文件系统：工程目录里只有 `doc.json / ui.json / snaps.json / trash.json`
 * 和 `ai/*.json`（Rust 侧 `safe_rel` 的白名单）。所以工具就是**读写这些工程文件**：
 *
 * - `list_files`  —— 工程里有哪些文件（模型先看一眼，别瞎猜路径）
 * - `read_file`   —— 读一个（`doc.json` 就是整份设计稿）
 * - `write_file`  —— 写一个（**必须过权限**：这是唯一会改用户数据的能力）
 *
 * 没有 `run_command`：这是个设计工具，工程目录里没有可执行的代码。
 * 给一个任意 shell 等于把用户的机器交出去，而它换不来任何东西。
 *
 * ## 为什么要先过 `approve`
 *
 * opencode 的写操作前会问。这里一样：`permWrite === "ask"` 时 `approve` 会挂起，
 * 等用户在对话里点「允许 / 拒绝」。拒绝 → 工具返回 `ok: false` 并说明原因，
 * 模型会据此改口，而不是假装写成功了。
 */
import type { Translator } from "../../components/ai/ConfigCard"

export interface ToolDef {
  name: string
  description: string
  parameters: Record<string, unknown>
}

export interface ToolCall {
  id: string
  name: string
  args: Record<string, unknown>
}

export interface ToolOutcome {
  ok: boolean
  /** 一行摘要，显示在工具行上 */
  title: string
  /** 回填给模型的正文 */
  text: string
}

export interface ToolCtx {
  list: () => Promise<{ path: string; size: number }[]>
  read: (path: string) => Promise<string | null>
  write: (path: string, text: string) => Promise<void>
  /**
   * 写之前问一次（Codex 式审批，task 8）。
   * 返回三选一：`once` 放行这一次、`always` 放行且本会话记住、`deny` 拒绝。
   */
  approve: (detail: string) => Promise<"once" | "always" | "deny">
  /**
   * 向用户提问（opencode 的 question tool）。
   * 返回用户选的选项文字，或「其他」里填的内容。**不能退化成纯文本**：
   * 界面一定渲染选项按钮（见 `AiQuestion`）。
   */
  ask: (spec: AskSpec) => Promise<string>
  /**
   * 这条工具允许跑吗（四键权限 write/read/list/ask 的判定）。
   * 组件集中判定；缺省 = 允许 —— 没配权限界面的宿主不该被工具卡死。
   */
  permit?: (tool: string) => boolean
  /** Rust 侧跨域取页面（`platform.httpFetch`）。没有时 web 工具报「需要桌面版」。 */
  http?: (url: string, maxBytes?: number) => Promise<{ status: number; body: string }>
  t: Translator
}

export interface AskSpec {
  question: string
  options: string[]
  multiple?: boolean
}

/** 单次读的上限：一份 doc.json 可以很大，但一次塞 1MB 进上下文只会把窗口顶满。 */
const READ_MAX = 60_000

export const TOOL_DEFS: ToolDef[] = [
  {
    name: "list_files",
    description: "List the files in this design project (doc.json is the whole design document).",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "read_file",
    description: "Read one project file by path, e.g. doc.json or ai/<id>.json.",
    parameters: {
      type: "object",
      properties: { path: { type: "string", description: "Path returned by list_files" } },
      required: ["path"],
      additionalProperties: false,
    },
  },
  {
    name: "write_file",
    description: "Overwrite one project file. The user is asked to approve before it is written.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Path returned by list_files" },
        content: { type: "string", description: "Full new file contents" },
      },
      required: ["path", "content"],
      additionalProperties: false,
    },
  },
  {
    name: "ask_user",
    description:
      "Ask the user a question with concrete options. Use it whenever the request is ambiguous: " +
      "the UI renders the options as buttons, so never ask a yes/no question in plain text.",
    parameters: {
      type: "object",
      properties: {
        question: { type: "string", description: "One sentence, what you need to decide" },
        options: {
          type: "array",
          items: { type: "string" },
          description: "2–5 short options. Keep them mutually exclusive.",
        },
        multiple: { type: "boolean", description: "Allow picking several" },
      },
      required: ["question", "options"],
      additionalProperties: false,
    },
  },
  {
    name: "grep_files",
    description:
      "Search inside the project files (doc.json is the whole design document). " +
      "Give either a plain substring or a JavaScript regular expression.",
    parameters: {
      type: "object",
      properties: {
        pattern: { type: "string", description: "Substring or regex to match" },
        ignoreCase: { type: "boolean", description: "Case-insensitive (default true)" },
      },
      required: ["pattern"],
      additionalProperties: false,
    },
  },
  {
    name: "websearch",
    description: "Search the web for design references. Returns matched titles, links and snippets.",
    parameters: {
      type: "object",
      properties: { query: { type: "string", description: "Search keywords" } },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "webfetch",
    description: "Read one web page as plain text (HTML is stripped). Use after websearch or for a URL the user gave.",
    parameters: {
      type: "object",
      properties: { url: { type: "string", description: "http(s) URL" } },
      required: ["url"],
      additionalProperties: false,
    },
  },
]

/** 只有这些后缀允许被写：工程里所有文件都是 JSON，写别的说明模型在瞎编路径。 */
const WRITABLE = /\.json$/i

/**
 * 写之前的差异预览：只报「几行变几行 + 前几行变化」。
 *
 * 不做完整 unified diff：对话里的工具行只有一行高度，给 40 行 diff 也没人读。
 * 但「改了多少」必须真实 —— 否则「允许」这个动作就是盲签。
 */
export function diffSummary(before: string, after: string): string {
  const a = before ? before.split("\n") : []
  const b = after ? after.split("\n") : []
  const n = Math.max(a.length, b.length)
  let changed = 0
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) changed++
  const bytes = new TextEncoder().encode(after).length
  return `±${changed} 行 · ${a.length} → ${b.length} 行 · ${(bytes / 1024).toFixed(1)} KB`
}

export async function runTool(call: ToolCall, ctx: ToolCtx): Promise<ToolOutcome> {  const { t } = ctx
  // 四键权限（write/read/list/ask）在这里**统一落闸**：宿主给一个判定闭包，
  // 不给等于全放行 —— 没配权限界面的宿主不该被工具卡死。
  if (ctx.permit && !ctx.permit(call.name)) {
    return { ok: false, title: t("ai2.tool.permitDenied", { name: call.name }), text: `permission denied: ${call.name}` }
  }
  try {
    if (call.name === "list_files") {
      const files = await ctx.list()
      if (!files.length) return { ok: true, title: t("ai2.tool.listEmpty"), text: "(no files)" }
      const text = files.map((f) => `${f.path}  ${(f.size / 1024).toFixed(1)} KB`).join("\n")
      return { ok: true, title: t("ai2.tool.list", { n: files.length }), text }
    }

    if (call.name === "read_file") {
      const path = String(call.args.path || "")
      const body = await ctx.read(path)
      if (body == null) return { ok: false, title: t("ai2.tool.readMissing", { path }), text: `file not found: ${path}` }
      const cut = body.length > READ_MAX ? body.slice(0, READ_MAX) + "\n…(truncated)" : body
      return { ok: true, title: t("ai2.tool.read", { path }), text: cut }
    }

    if (call.name === "ask_user") {
      const spec: AskSpec = {
        question: String(call.args.question || ""),
        options: Array.isArray(call.args.options) ? (call.args.options as unknown[]).map((x) => String(x)).filter(Boolean) : [],
        multiple: call.args.multiple === true,
      }
      if (!spec.options.length) {
        return { ok: false, title: t("ai2.ask.noOptions"), text: "ask_user needs at least one option" }
      }
      const answer = await ctx.ask(spec)
      return { ok: true, title: t("ai2.ask.answered"), text: answer }
    }

    if (call.name === "write_file") {
      const path = String(call.args.path || "")
      const content = String(call.args.content ?? "")
      if (!WRITABLE.test(path)) {
        return { ok: false, title: t("ai2.tool.writeRejected", { path }), text: `refusing to write non-json path: ${path}` }
      }
      const before = (await ctx.read(path)) || ""
      const verdict = await ctx.approve(`${path}\n${diffSummary(before, content)}`)
      if (verdict === "deny") {
        return { ok: false, title: t("ai2.tool.denied", { path }), text: "user denied the write" }
      }
      await ctx.write(path, content)
      return { ok: true, title: t("ai2.tool.wrote", { path }), text: `written: ${path} (${diffSummary(before, content)})` }
    }

    if (call.name === "grep_files") {
      const pattern = String(call.args.pattern || "")
      if (!pattern) return { ok: false, title: t("ai2.tool.grepNoPattern"), text: "grep_files needs a pattern" }
      const hit = matcher(pattern, call.args.ignoreCase !== false)
      const files = await ctx.list()
      let filesHit = 0
      let total = 0
      const lines: string[] = []
      for (const f of files) {
        const body = (await ctx.read(f.path)) || ""
        let inFile = 0
        let lno = 0
        for (const ln of body.slice(0, READ_MAX).split("\n")) {
          lno++
          if (!hit(ln)) continue
          inFile++
          total++
          // 给模型的正文带行号；给 UI 的行截到 90 字 —— JSON 一行能有几 KB。
          lines.push(`${f.path}:${lno}: ${ln.trim().slice(0, 90)}`)
        }
        if (inFile) filesHit++
        if (lines.length >= 40) break
      }
      if (!total) return { ok: true, title: t("ai2.tool.grepEmpty", { pattern }), text: `no matches: ${pattern}` }
      return {
        ok: true,
        title: t("ai2.tool.grep", { n: total, files: filesHit }),
        text: lines.slice(0, 40).join("\n") + (total > 40 ? `\n…(${total - 40} more)` : ""),
      }
    }

    if (call.name === "websearch") {
      const query = String(call.args.query || "").trim()
      if (!query) return { ok: false, title: t("ai2.tool.searchNoQuery"), text: "websearch needs a query" }
      if (!ctx.http) return { ok: false, title: t("ai2.tool.webNeedsDesktop"), text: "websearch requires the desktop build (http_fetch)" }
      // ponytail: DuckDuckGo Lite 的 HTML 正则解析 —— 无 key 的最低成本方案；
      // 它家改版就整条退错误卡（不会静默假成功），升级路径是换搜索源（要 key 的）或 Rust 侧解析。
      const r = await ctx.http("https://lite.duckduckgo.com/lite/?q=" + encodeURIComponent(query), 200_000)
      if (r.status !== 200) return { ok: false, title: t("ai2.tool.searchFailed", { code: r.status }), text: `http ${r.status}` }
      const hits = parseLite(r.body).slice(0, 5)
      if (!hits.length) return { ok: false, title: t("ai2.tool.searchEmpty"), text: `no results parsed: ${query}` }
      return {
        ok: true,
        title: t("ai2.tool.search", { query, n: hits.length }),
        text: hits.map((h) => `${h.title}\n${h.url}\n${h.snippet}`).join("\n\n"),
      }
    }

    if (call.name === "webfetch") {
      const url = String(call.args.url || "")
      if (!/^https?:\/\//i.test(url)) return { ok: false, title: t("ai2.tool.webBadUrl"), text: `bad url: ${url}` }
      if (!ctx.http) return { ok: false, title: t("ai2.tool.webNeedsDesktop"), text: "webfetch requires the desktop build (http_fetch)" }
      const r = await ctx.http(url, 1_000_000)
      if (r.status !== 200) return { ok: false, title: t("ai2.tool.fetchedFailed", { code: r.status }), text: `http ${r.status}` }
      const text = htmlToText(r.body)
      if (!text) return { ok: false, title: t("ai2.tool.fetchedEmpty"), text: `no text: ${url}` }
      return {
        ok: true,
        title: t("ai2.tool.fetched", { url }),
        text: text.slice(0, 4000) + (text.length > 4000 ? "\n…(truncated)" : ""),
      }
    }

    return { ok: false, title: t("ai2.tool.unknown", { name: call.name }), text: `unknown tool: ${call.name}` }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { ok: false, title: t("ai2.tool.failed", { name: call.name }), text: `tool failed: ${msg}` }
  }
}

/** grep 的匹配器：能当正则就当正则（模型常给 `/…/`），不能就老实按明文找。 */
function matcher(pattern: string, ignoreCase: boolean): (s: string) => boolean {
  const raw = pattern.replace(/^\/(.*)\/[a-z]*$/s, "$1")
  try {
    const re = new RegExp(raw, ignoreCase ? "i" : "")
    return (s) => re.test(s)
  } catch {
    const needle = ignoreCase ? raw.toLowerCase() : raw
    return (s) => (ignoreCase ? s.toLowerCase() : s).includes(needle)
  }
}

/** DuckDuckGo Lite 的极简解析：拿标题 / 真链接 / 摘要，前 8 条。解析不出就空数组。 */
export function parseLite(html: string): { title: string; url: string; snippet: string }[] {
  const strip = (s: string) => s.replace(/<[^>]+>/g, "").trim()
  const out: { title: string; url: string; snippet: string }[] = []
  const links = [...html.matchAll(/<a[^>]+class="result-link"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
  const snips = [...html.matchAll(/<td[^>]+class="result-snippet"[^>]*>([\s\S]*?)<\/td>/g)].map((m) => strip(m[1]))
  for (const [i, m] of links.entries()) {
    const raw = m[1]
    let url = raw
    // Lite 的链接是 `//duckduckgo.com/l/?uddg=<encoded>&amp;rut=…` 的中转 —— 要解回真地址
    const uddg = /uddg=([^&]+)/.exec(raw)?.[1]
    if (uddg) {
      try {
        url = decodeURIComponent(uddg)
      } catch {
        /* 解不出就原样给出 */
      }
    }
    const title = strip(m[2])
    if (!title || !url.startsWith("http")) continue
    out.push({ title, url, snippet: snips[i] || "" })
  }
  return out
}

/** 网页 → 纯文本：剪 script/style，标签换空格，常见实体还原，空白折叠。 */
export function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}
