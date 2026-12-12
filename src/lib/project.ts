import type { Doc } from "../types"
import { migrate } from "../store/persist"
import { docToIr } from "./ir"
import { exportHtml } from "./export/html"
import { escapeXml } from "./export/common"
import { inspectSnippet, type SanitizeReport } from "./snippet"

/**
 * 工程文件（.json）：带版本号的 JSON 信封，可离线保存、可 diff、可被 Agent 读写。
 * 与 localStorage 的“临时态”不同，它是用户真正拥有的工程资产。
 *
 * format/version/app 是 **JSON 内容里的 schema 标记**，不是文件扩展名。
 * format 的值仍是历史沿用的 "advx" 字符串：老工程文件必须继续能被识别，
 * 改它等于让存量用户的存档全部打不开。
 */

export const ADVX_FORMAT = "advx"
export const ADVX_VERSION = 1
export const ADVX_APP = "easy-to-design"

/** 工程文件扩展名。历史上的 .advx 已废弃，全链路统一为 .json。 */
export const PROJECT_EXT = ".json"

export interface ProjectMeta {
  name?: string
  author?: string
  description?: string
  appVersion?: string
}

export interface ProjectFile {
  format: typeof ADVX_FORMAT
  version: number
  app: string
  createdAt: string
  updatedAt: string
  meta?: ProjectMeta
  doc: Doc
}

export interface SerializeOptions {
  name?: string
  author?: string
  description?: string
  appVersion?: string
  now?: string
  createdAt?: string
}

const iso = (now?: string) => {
  if (now) return now
  try {
    return new Date().toISOString()
  } catch {
    return "1970-01-01T00:00:00.000Z"
  }
}

/** 去掉易变的选中态，保证同文档序列化结果稳定（可用于 diff 与哈希） */
export function canonicalDoc(doc: Doc): Doc {
  return { ...doc, selected: "" }
}

export function serializeProject(doc: Doc, opts: SerializeOptions = {}): string {
  const ts = iso(opts.now)
  const file: ProjectFile = {
    format: ADVX_FORMAT,
    version: ADVX_VERSION,
    app: ADVX_APP,
    createdAt: opts.createdAt || ts,
    updatedAt: ts,
    ...(opts.name || opts.author || opts.description || opts.appVersion
      ? {
          meta: {
            ...(opts.name ? { name: opts.name } : {}),
            ...(opts.author ? { author: opts.author } : {}),
            ...(opts.description ? { description: opts.description } : {}),
            ...(opts.appVersion ? { appVersion: opts.appVersion } : {}),
          },
        }
      : {}),
    doc: canonicalDoc(doc),
  }
  return JSON.stringify(file, null, 2) + "\n"
}

export type ParseResult =
  | { ok: true; file: ProjectFile; doc: Doc; warnings: string[] }
  | { ok: false; error: string }

function isObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v)
}

/**
 * 宽容解析：接受工程 JSON 信封；也接受裸 Doc（便于用户手工粘贴或旧数据），
 * 以及仅含 doc 字段的简化信封。始终经过 migrate() 兜底。
 */
export function parseProject(input: string | unknown): ParseResult {
  let raw: unknown = input
  if (typeof input === "string") {
    const text = input.trim()
    if (!text) return { ok: false, error: "空文件" }
    try {
      raw = JSON.parse(text)
    } catch {
      return { ok: false, error: "不是合法的 JSON" }
    }
  }
  if (!isObject(raw)) return { ok: false, error: "顶层结构必须是对象" }

  const warnings: string[] = []
  const isEnvelope = raw.format === ADVX_FORMAT
  if (isEnvelope && typeof raw.version === "number" && raw.version > ADVX_VERSION) {
    warnings.push("工程版本高于当前编辑器（" + raw.version + " > " + ADVX_VERSION + "），可能有字段被忽略")
  }

  const docSource = isEnvelope ? raw.doc : isObject(raw.doc) ? raw.doc : raw
  if (!isObject(docSource) || !Array.isArray(docSource.pages) || !docSource.pages.length) {
    return { ok: false, error: "缺少 pages 或页面为空" }
  }

  let doc: Doc
  try {
    doc = migrate(docSource)
  } catch {
    return { ok: false, error: "文档结构损坏，无法迁移" }
  }

  const ts = iso()
  const file: ProjectFile = {
    format: ADVX_FORMAT,
    version: typeof raw.version === "number" ? raw.version : ADVX_VERSION,
    app: typeof raw.app === "string" ? raw.app : ADVX_APP,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : ts,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : ts,
    ...(isObject(raw.meta) ? { meta: raw.meta as ProjectMeta } : {}),
    doc: canonicalDoc(doc),
  }
  if (!isEnvelope) warnings.push("文件没有工程信封，已按裸文档导入")
  return { ok: true, file, doc, warnings }
}

export function projectFileName(meta?: ProjectMeta, now?: string): string {
  return baseFileName(meta, now) + PROJECT_EXT
}

function baseFileName(meta?: ProjectMeta, now?: string): string {
  const base = (meta?.name || "").trim() || "design"
  const safe = base.replace(/[\\/:*?"<>|\s]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "design"
  const d = (now ? new Date(now) : new Date())
  const stamp = Number.isNaN(d.getTime())
    ? "00000000"
    : String(d.getFullYear()) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0")
  return safe + "-" + stamp
}

export function projectSummary(doc: Doc): { pages: number; comps: number; links: number } {
  let comps = 0
  let links = 0
  for (const p of doc.pages) {
    comps += p.comps.length
    links += p.comps.filter((c) => c.link).length
  }
  return { pages: doc.pages.length, comps, links }
}

const MIME = "application/json"

export function downloadText(filename: string, text: string, mime: string = MIME): void {
  const blob = new Blob([text], { type: mime + ";charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** 下载工程 JSON（.json）。命令面板与版本面板都在用，勿删。 */
export function downloadProject(doc: Doc, opts: SerializeOptions = {}): string {
  const name = projectFileName({ name: opts.name }, opts.now)
  downloadText(name, serializeProject(doc, opts))
  return name
}

/* ── HTML 工程（顶栏「保存」的交付物）：自包含单文件，双击即可离线打开 ── */

export const HTML_EXT = ".html"

export function htmlProjectFileName(meta?: ProjectMeta, now?: string): string {
  return baseFileName(meta, now) + HTML_EXT
}

const NAV_CSS = `body{display:block;min-height:0;background:#f0f0f0;padding:0 0 64px}
.etd-nav{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:14px 24px;background:#111;color:#fff;font-size:13px}
.etd-nav b{font-size:15px}
.etd-nav a{color:#fff;opacity:.72;text-decoration:none;border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:4px 12px}
.etd-nav a:hover{opacity:1;background:rgba(255,255,255,.16)}
.etd-section{display:flex;flex-direction:column;align-items:center;gap:12px;padding:40px 24px 0}
.etd-section h2{align-self:flex-start;margin:0;font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.5}`

const BODY = /<body[^>]*>([\s\S]*)<\/body>/i
const SCRIPT = /<script\b[\s\S]*?<\/script\s*>/gi

/**
 * 把 Doc 摊平成一个自包含 HTML：复用 export/html 的产物（同一份 IR、同一套令牌与样式），
 * 把 tokens.css / styles.css 内联、每屏锚点化并串成一份可离线浏览的单文件工程。
 * 确定性输出：同输入同字节。
 */
export function htmlProjectContent(doc: Doc, opts: SerializeOptions = {}): string {
  const title = (opts.name || (doc.pages[0] ? doc.pages[0].name : "") || "easy to design").trim()
  const out = exportHtml(docToIr(doc, { title, platform: "web" }))
  const css = out.files
    .filter((f) => f.path.endsWith(".css"))
    .map((f) => f.content)
    .join("\n")
  const pages = out.files
    .filter((f) => f.path.endsWith(HTML_EXT) && f.path !== "index.html")
    .map((f) => ({
      name: f.path.slice(0, -HTML_EXT.length),
      html: (BODY.exec(f.content)?.[1] || "").replace(SCRIPT, "").trim(),
    }))
  const nav = pages.map((p, i) => '<a href="#s' + (i + 1) + '">' + escapeXml(p.name) + "</a>").join("")
  const body = pages
    .map((p, i) => '<section class="etd-section" id="s' + (i + 1) + '"><h2>' + escapeXml(p.name) + "</h2>" + p.html + "</section>")
    .join("\n")
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeXml(title)}</title>
<style>
${css}
</style>
<style>
${NAV_CSS}
</style>
</head>
<body>
<header class="etd-nav"><b>${escapeXml(title)}</b>${nav}</header>
${body}
</body>
</html>
`
}

export function downloadHtmlProject(doc: Doc, opts: SerializeOptions = {}): string {
  const name = htmlProjectFileName({ name: opts.name }, opts.now)
  downloadText(name, htmlProjectContent(doc, opts), "text/html")
  return name
}

/* ── 打开文件：工程存档 / HTML 片段 / 其它源码 ── */

export const SOURCE_EXTS = [".html", ".htm", ".css", ".js", ".jsx", ".ts", ".tsx", ".txt"]

export const OPEN_ACCEPT = [PROJECT_EXT, ...SOURCE_EXTS].join(",")

export type OpenKind = "project" | "html" | "source"

export function fileExt(name: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(String(name || "").trim())
  return m ? "." + m[1].toLowerCase() : ""
}

/** 未识别后缀一律按工程解析：.json / 裸 Doc / 旧 .advx 存档的既有行为保持不变 */
export function classifyOpenFile(name: string): OpenKind {
  const ext = fileExt(name)
  if (ext === ".html" || ext === ".htm") return "html"
  if (SOURCE_EXTS.indexOf(ext) >= 0) return "source"
  return "project"
}

export const SNIPPET_MAX_BYTES = 512 * 1024

export type SnippetImport =
  | { ok: true; code: string; name: string; report: SanitizeReport }
  | { ok: false; error: string }

/**
 * 源码文件导入的最小还原：单个 .html 落为一块 HTML 组件。
 * 内容一律过 sanitizeSnippet（禁 script / 外链 / @import，补 prefers-reduced-motion），
 * 不做任何 DOM 反解 —— 反解成工程语义属于臆造。
 */
export function htmlFileToSnippet(fileName: string, text: string): SnippetImport {
  if (!text || !text.trim()) return { ok: false, error: "空文件" }
  if (text.length > SNIPPET_MAX_BYTES) return { ok: false, error: "超过 " + Math.round(SNIPPET_MAX_BYTES / 1024) + "KB 上限" }
  const { code, report } = inspectSnippet(text)
  if (!code.trim()) return { ok: false, error: "净化后没有可导入的内容" }
  const name = (fileName || "html").replace(/\.[^.]+$/, "").slice(0, 40) || "html"
  return { ok: true, code, name, report }
}

/** .css/.js/.ts 等只有片段、没有工程语义的源码：读入并计量，不臆造还原 */
export function inspectSourceFile(fileName: string, text: string): { ok: boolean; name: string; bytes: number; error: string } {
  const name = (fileName || "").slice(0, 60)
  if (!text || !text.trim()) return { ok: false, name, bytes: 0, error: "空文件" }
  return { ok: true, name, bytes: text.length, error: "" }
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result || ""))
    r.onerror = () => reject(new Error("读取文件失败"))
    r.readAsText(file)
  })
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result || ""))
    r.onerror = () => reject(new Error("读取图片失败"))
    r.readAsDataURL(file)
  })
}
