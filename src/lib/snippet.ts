/**
 * 灵感库素材净化（不变量 6「无网络依赖」+ 不变量 12「自包含 HTML」的唯一闸口）。
 *
 * 素材本身来自第三方站（如 uiverse.io），抓取时保留了原始标记，于是夹带三类东西：
 * 1. `<script>` —— sandboxed iframe 会拦，但导出/复制路径未必安全，直接删掉；
 * 2. 外链资源（`<img src="https://…">`、`<link>`、`@import`、`xlink:href`）
 *    —— **sandbox 不拦图片请求**，不处理就会在用户离线编辑器里真的发网络请求；
 * 3. 缺 `prefers-reduced-motion` —— 全量 3802 条都缺，补一段 blanket 降级。
 *
 * 只做减法与占位替换：不重排 DOM、不改作者的类名与版式，
 * 也不碰 `xmlns="http://www.w3.org/2000/svg"`（那是命名空间标识，不是网络请求）。
 */

const BLANK =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E"

const PRM = `@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}}`

const HAS_PRM = /@media\s*\(prefers-reduced-motion/i
const SCRIPT_BLOCK = /<script\b[\s\S]*?<\/script\s*>/gi
const SCRIPT_TAG = /<\/?script\b[^>]*>/gi
const LINK_TAG = /<link\b[^>]*>/gi
const EXTERNAL_ATTR = /\b(src|poster|data-src|xlink:href)\s*=\s*(["'])\s*(?:https?:)?\/\/[^"']*\2/gi
const EXTERNAL_HREF = /\bhref\s*=\s*(["'])\s*(?:https?:)?\/\/[^"']*\1/gi
const CSS_IMPORT = /@import\s+(?:url\()?\s*["'][^"']*["']\s*\)?\s*;?/gi

export interface SanitizeReport {
  scripts: number
  links: number
  external: number
  addedReducedMotion: boolean
  changed: boolean
}

export function sanitizeSnippet(code: string): string {
  return inspectSnippet(code).code
}

export function inspectSnippet(code: string): { code: string; report: SanitizeReport } {
  const report: SanitizeReport = { scripts: 0, links: 0, external: 0, addedReducedMotion: false, changed: false }
  if (!code) return { code: code || "", report }
  let out = code

  const scripts = out.match(SCRIPT_BLOCK) || []
  report.scripts = scripts.length
  if (scripts.length) {
    out = out.replace(SCRIPT_BLOCK, "")
    report.changed = true
  }
  if (SCRIPT_TAG.test(out)) {
    SCRIPT_TAG.lastIndex = 0
    out = out.replace(SCRIPT_TAG, "")
    report.changed = true
  }
  SCRIPT_TAG.lastIndex = 0

  const links = out.match(LINK_TAG) || []
  report.links = links.length
  if (links.length) {
    out = out.replace(LINK_TAG, "")
    report.changed = true
  }

  const external = (out.match(EXTERNAL_ATTR) || []).length + (out.match(EXTERNAL_HREF) || []).length
  report.external = external
  if (external) {
    out = out.replace(EXTERNAL_ATTR, (m, attr) => (attr.toLowerCase() === "href" ? 'href="#"' : attr + '="' + BLANK + '"'))
    out = out.replace(EXTERNAL_HREF, 'href="#"')
    report.changed = true
  }

  if (CSS_IMPORT.test(out)) {
    CSS_IMPORT.lastIndex = 0
    out = out.replace(CSS_IMPORT, "")
    report.changed = true
  }
  CSS_IMPORT.lastIndex = 0

  if (!HAS_PRM.test(out)) {
    const style = "<style>" + PRM + "</style>"
    if (/<head[^>]*>/i.test(out)) out = out.replace(/<head[^>]*>/i, (m) => m + style)
    else if (/<body[^>]*>/i.test(out)) out = out.replace(/<body[^>]*>/i, (m) => m + style)
    else out = style + out
    report.addedReducedMotion = true
    report.changed = true
  }

  return { code: out, report }
}

/** 合规自检：给测试与体检脚本用，不改内容 */
export function snippetViolations(code: string): string[] {
  const out: string[] = []
  if (/<script[\s>]/i.test(code)) out.push("script")
  if (/<link\b/i.test(code)) out.push("link")
  if (EXTERNAL_ATTR.test(code) || EXTERNAL_HREF.test(code)) out.push("external")
  if (CSS_IMPORT.test(code)) out.push("import")
  if (!HAS_PRM.test(code)) out.push("no-reduced-motion")
  EXTERNAL_ATTR.lastIndex = 0
  EXTERNAL_HREF.lastIndex = 0
  CSS_IMPORT.lastIndex = 0
  return out
}

/**
 * SVG 图标的安全闸口 —— 给 `dangerouslySetInnerHTML` 用。
 *
 * 为什么不能复用 `sanitizeSnippet`：那个会给片段**追加**一段
 * `@media (prefers-reduced-motion…)` 文本，注入到 `<div dangerouslySetInnerHTML>` 里
 * 会当成可见文字显示出来（它不是 `<style>` 块）。图标只需要「删掉能动的东西」。
 *
 * 删三类（够用且可审计）：
 * 1. `<script>` / `<foreignObject>`：前者直接执行，后者能把 HTML 塞进 SVG 里再执行；
 * 2. `on*` 事件属性：`onload=` / `onclick=` 在 SVG 里同样会跑；
 * 3. `href` / `xlink:href` 里的 `javascript:` 与外部 URL。
 *
 * 图标数据现在是静态的，但「静态数据」不是安全边界 —— 将来它可能来自用户导入。
 */
export function safeSvg(code: string): string {
  return String(code || "")
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<\/?script\b[^>]*>/gi, "")
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject\s*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\b(href|xlink:href)\s*=\s*("|')\s*javascript:[^"']*\2/gi, "")
    .replace(/\b(href|xlink:href)\s*=\s*("|')\s*(?:https?:)?\/\/[^"']*\2/gi, "")
}
