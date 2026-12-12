import type { Ir, IrNode, IrScreen } from "../ir"
import { bundleOf } from "../ir"
import { toCssVars } from "../tokens"
import {
  escapeXml,
  exportWarnings,
  readmeFor,
  screenName,
  type ExportedFile,
  type ExportResult,
} from "./common"
import { actionOf, actionUrl, actionValue, gotoTarget, nodesUse } from "./action"

/**
 * 零框架的 HTML/CSS 导出：单文件、可离线打开、无构建依赖。
 * 作为「万能兜底」交付物：任何环境都能直接双击查看。
 */

const geom = (n: IrNode) => `--x:${n.frame.x}px;--y:${n.frame.y}px;--w:${n.frame.w}px;--h:${n.frame.h}px`

/** 作者显式纯色落成内联 CSS（值已经过 spec.ts 的 ovColorOf 白名单过滤，CSS 原样即可用） */
const overrideCss = (n: IrNode) => (n.fillOverride ? ";background:" + n.fillOverride : "")

function inner(n: IrNode): string {
  const text = escapeXml(n.content.text || "")
  const icon = n.content.icon || ""
  switch (n.kind) {
    case "button":
    case "primary":
    case "ghost":
    case "extfab":
    case "splitbtn":
    case "chip":
    case "badge":
    case "snack":
    case "text":
    case "title":
    case "list":
    case "dialog":
      return "<span>" + text + "</span>"
    case "iconbtn":
    case "fab":
      return "<span class=\"ic\">" + escapeXml(icon || "+") + "</span>"
    case "avatar":
      return "<span class=\"ph ph-avatar\"></span>"
    case "cover":
    case "bg":
      // 作者显式指定了纯色就别再吐渐变占位 —— DJI 那种纯黑 hero 要的是真背景。
      return n.fillOverride ? "" : "<span class=\"ph ph-cover\"></span>"
    case "appbar":
      return (
        "<span class=\"bar-row\"><span class=\"ic\">☰</span><span class=\"bar-title\">" +
        text +
        "</span><span class=\"ic\">⋮</span></span>"
      )
    case "navbar":
    case "navrail": {
      const items = n.composite ? n.composite.items : []
      const cells = items
        .map((it, i) => "<span class=\"nav-item" + (i === (n.composite ? n.composite.selected : 0) ? " on" : "") + "\"><span class=\"dot\"></span>" + escapeXml(it.label) + "</span>")
        .join("")
      return "<span class=\"nav-row\">" + cells + "</span>"
    }
    case "tabs": {
      const items = n.composite ? n.composite.items : []
      return items
        .map((it, i) => "<span class=\"tab" + (i === (n.composite ? n.composite.selected : 0) ? " on" : "") + "\">" + escapeXml(it.label) + "</span>")
        .join("")
    }
    case "search":
    case "input":
      return "<span class=\"field\">" + text + "</span>"
    case "switch":
      return "<span class=\"switch\"><span class=\"knob\"></span></span>"
    case "check":
      return "<span class=\"box\"></span><span>" + text + "</span>"
    case "radio":
      return "<span class=\"radio\"></span><span>" + text + "</span>"
    case "slider":
      return "<span class=\"track\"><span class=\"fill\"></span><span class=\"thumb\"></span></span>"
    case "card":
      return "<span class=\"thumb\"></span><span class=\"card-title\">" + text + "</span>"
    case "divider":
      return "<span class=\"line\"></span>"
    case "box":
      return text ? "<span>" + text + "</span>" : ""
    case "html":
      return "<span class=\"snippet\">" + text + "</span>"
    case "licon":
      return "<span class=\"ic\">" + escapeXml(icon || "★") + "</span>"
    default:
      return "<span>" + text + "</span>"
  }
}

/** 动作属性：`goto` 落成 `data-link`（与改动前逐字节一致），其余落成 `data-action` + 参数 */
function actionAttrs(n: IrNode): string {
  const a = actionOf(n)
  switch (a.kind) {
    case "none":
      return ""
    case "goto": {
      const to = gotoTarget(a, n)
      return to ? " data-link=\"" + escapeXml(to) + "\"" : ""
    }
    case "back":
      return ' data-action="back"'
    case "url": {
      const u = actionUrl(a)
      return u ? ' data-action="url" data-url="' + escapeXml(u) + '"' : ""
    }
    case "toggle":
      return ' data-action="toggle" data-value="' + escapeXml(actionValue(a, n.id)) + '"'
    case "sheet":
      return ' data-action="sheet" data-value="' + escapeXml(actionValue(a, "面板")) + '"'
    case "toast":
      return ' data-action="toast" data-value="' + escapeXml(actionValue(a, "已保存")) + '"'
    case "scroll":
      return ' data-action="scroll" data-value="' + escapeXml(actionValue(a, "top")) + '"'
  }
}

function nodeHtml(n: IrNode): string {
  const cls = ["n", "n-" + n.kind, "v-" + n.variant].filter(Boolean).join(" ")
  const style = geom(n) + overrideCss(n)
  const a11y = n.interactive ? " role=\"" + n.a11y.role + "\" aria-label=\"" + escapeXml(n.a11y.label) + "\"" : " role=\"" + n.a11y.role + "\""
  return "<div class=\"" + cls + "\" style=\"" + style + "\"" + a11y + actionAttrs(n) + ">" + inner(n) + "</div>"
}

function screenHtml(ir: Ir, s: IrScreen, index: number, fileOf: (id: string) => string): string {
  const body = s.nodes
    .slice()
    .sort((a, b) => a.z - b.z)
    .map(nodeHtml)
    .join("\n      ")
  const cls = ["screen", s.bgCls].filter(Boolean).join(" ")
  const bgSize = s.bgSize ? "background-size:" + s.bgSize + ";" : ""
  const brand = ir.brand
  const title = [s.name, ir.meta.title || ir.theme.skin, brand ? brand.name : ""].filter(Boolean).join(" · ")
  const generator = brand
    ? '<meta name="generator" content="easy to design · ' + escapeXml(brand.name) + '"/>\n'
    : ""
  const layer = actionLayer(s)
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
${generator}<title>${escapeXml(title)}</title>
<link rel="stylesheet" href="tokens.css"/>
<link rel="stylesheet" href="styles.css"/>
</head>
<body>
  <div class="${cls}" style="width:${s.w}px;height:${s.h}px;background:${s.bg};${bgSize}">
      ${body}${layer ? "\n      " + layer : ""}
  </div>
  <script>
${scriptBlock(s, JSON.stringify(Object.fromEntries(ir.screens.map((x) => [x.id, fileOf(x.id)]))))}
  </script>
</body>
</html>
`
}

/** 弹层 / 提示挂载点：只在用上 sheet/toast 时插进屏幕 DOM */
function actionLayer(s: IrScreen): string {
  const parts: string[] = []
  if (nodesUse(s.nodes, "sheet")) parts.push('<dialog class="n n-dialog" data-layer="sheet"></dialog>')
  if (nodesUse(s.nodes, "toast")) parts.push('<div class="n n-snack" data-layer="toast" role="status" hidden></div>')
  return parts.join("\n      ")
}

/**
 * 页面运行时：跳转沿用原有的 `data-link` → `location.href` 逻辑（逐字节不变），
 * 其余动作走 `data-action` 分派。无动作的屏幕脚本块与改动前完全一致。
 */
function scriptBlock(s: IrScreen, mapJson: string): string {
  const extra: string[] = []
  if (nodesUse(s.nodes, "back"))
    extra.push(
      "    document.querySelectorAll('[data-action=\"back\"]').forEach(function (el) { el.addEventListener('click', function () { history.back(); }); });",
    )
  if (nodesUse(s.nodes, "url"))
    extra.push(
      "    document.querySelectorAll('[data-action=\"url\"]').forEach(function (el) { el.addEventListener('click', function () { var u = el.getAttribute('data-url'); if (u) window.open(u, '_blank', 'noopener'); }); });",
    )
  if (nodesUse(s.nodes, "toggle"))
    extra.push(
      "    document.querySelectorAll('[data-action=\"toggle\"]').forEach(function (el) { el.addEventListener('click', function () { var on = el.getAttribute('data-on') === '1'; el.setAttribute('data-on', on ? '0' : '1'); }); });",
    )
  if (nodesUse(s.nodes, "sheet"))
    extra.push(
      "    document.querySelectorAll('[data-action=\"sheet\"]').forEach(function (el) { el.addEventListener('click', function () { var d = document.querySelector('[data-layer=\"sheet\"]'); if (d) { d.textContent = el.getAttribute('data-value') || ''; if (d.showModal) d.showModal(); } }); });",
    )
  if (nodesUse(s.nodes, "toast"))
    extra.push(
      "    document.querySelectorAll('[data-action=\"toast\"]').forEach(function (el) { el.addEventListener('click', function () { var t = document.querySelector('[data-layer=\"toast\"]'); if (t) { t.textContent = el.getAttribute('data-value') || ''; t.hidden = false; } }); });",
    )
  if (nodesUse(s.nodes, "scroll"))
    extra.push(
      "    document.querySelectorAll('[data-action=\"scroll\"]').forEach(function (el) { el.addEventListener('click', function () { var t = document.getElementById(el.getAttribute('data-value') || ''); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); });",
    )
  const base = `    document.querySelectorAll('[data-link]').forEach(function (el) {
      el.addEventListener('click', function () {
        var t = el.getAttribute('data-link');
        var map = ${mapJson};
        if (map[t]) location.href = map[t];
      });
    });`
  return extra.length ? base + "\n" + extra.join("\n") : base
}

/**
 * 样式 = 基础 STYLES + 动作相关的补充规则。
 * 没有非 goto 动作时**原样返回 STYLES** —— 保证「无动作逐字节不变」。
 */
function actionCss(ir: Ir): string {
  const extra: string[] = []
  if (nodesUse(ir.screens.flatMap((s) => s.nodes), "back", "url", "toggle", "sheet", "toast", "scroll"))
    extra.push(".n[data-action] { cursor: pointer; }")
  if (nodesUse(ir.screens.flatMap((s) => s.nodes), "toggle"))
    extra.push('.n[data-action="toggle"][data-on="1"] { outline: 2px solid var(--color-primary); }')
  if (nodesUse(ir.screens.flatMap((s) => s.nodes), "sheet"))
    extra.push('dialog[data-layer="sheet"] { border: none; padding: 22px; border-radius: var(--radius-xl); background: var(--color-surface-container-high); color: var(--color-on-surface); }')
  if (nodesUse(ir.screens.flatMap((s) => s.nodes), "toast"))
    extra.push('[data-layer="toast"][hidden] { display: none; }')
  return extra.length ? STYLES + extra.join("\n") + "\n" : STYLES
}

export function htmlFileNames(ir: Ir): Map<string, string> {
  const map = new Map<string, string>()
  ir.screens.forEach((s, i) => {
    const base = screenName(s, i).replace(/[^\w\u4e00-\u9fff-]/g, "") || "screen-" + (i + 1)
    map.set(s.id, base + ".html")
  })
  return map
}

const STYLES = `/* easy-to-design · zero-framework stylesheet */
:root { --font-family-sans: Roboto, system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; }
* { box-sizing: border-box; }
body {
  margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
  background: #ececec; font-family: var(--font-family-sans); -webkit-font-smoothing: antialiased;
}
.screen { position: relative; overflow: hidden; box-shadow: 0 24px 70px rgba(0,0,0,.28); }
.n { position: absolute; left: var(--x); top: var(--y); width: var(--w); height: var(--h); display: flex; align-items: center; justify-content: center; overflow: hidden; font-family: var(--font-family-sans); }
.n[data-link] { cursor: pointer; transition: transform .16s ease; }
.n[data-link]:active { transform: scale(.97); }
.ic { font-size: 20px; line-height: 1; }
.ph { display: block; width: 100%; height: 100%; background: linear-gradient(135deg, var(--color-primary-container), var(--color-surface-container-highest)); }
.ph-avatar { border-radius: 999px; }
.n-button, .n-primary, .n-extfab, .n-splitbtn { gap: 8px; padding: 0 22px; font-size: 15px; font-weight: 500; }
.n-button, .n-primary { background: var(--color-primary); color: var(--color-on-primary); border-radius: var(--radius-xl); }
.n-ghost { background: transparent; color: var(--color-primary); border: 1px solid var(--color-outline); border-radius: var(--radius-xl); }
.n-iconbtn { background: var(--color-primary-container); color: var(--color-on-primary-container); border-radius: 999px; }
.n-fab { background: var(--color-secondary-container); color: var(--color-on-secondary-container); border-radius: var(--radius-lg); box-shadow: var(--elevation-2); }
.n-extfab { background: var(--color-primary-container); color: var(--color-on-primary-container); border-radius: var(--radius-lg); }
.n-chip { background: var(--color-secondary-container); color: var(--color-on-secondary-container); border-radius: var(--radius-sm); font-size: 13px; gap: 6px; }
.n-badge { background: var(--color-error); color: var(--color-on-error); border-radius: 8px; font-size: 11px; font-weight: 700; }
.n-appbar { flex-direction: column; align-items: stretch; background: var(--color-surface-container); color: var(--color-on-surface); border-radius: 0; }
.bar-row { display: flex; align-items: center; gap: 10px; width: 100%; height: 100%; padding: 0 12px; }
.bar-title { flex: 1; font-size: 19px; }
.n-navbar, .n-navrail { background: var(--color-surface-container); color: var(--color-on-surface-variant); border-radius: 0; }
.nav-row { display: flex; width: 100%; height: 100%; align-items: center; justify-content: space-around; }
.nav-item { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 11px; }
.nav-item .dot { width: 52px; height: 30px; border-radius: 16px; background: transparent; display: block; }
.nav-item.on { color: var(--color-on-surface); font-weight: 700; }
.nav-item.on .dot { background: var(--color-secondary-container); }
.n-tabs { background: var(--color-surface); border-bottom: 1px solid var(--color-outline-variant); gap: 18px; font-size: 13px; }
.tab.on { color: var(--color-primary); font-weight: 700; border-bottom: 3px solid var(--color-primary); padding-bottom: 6px; }
.n-search, .n-input { justify-content: flex-start; padding: 0 16px; background: var(--color-surface-container-high); color: var(--color-on-surface-variant); border-radius: var(--radius-xl); font-size: 14px; }
.n-switch { background: var(--color-primary); border-radius: 999px; }
.switch { width: 52px; height: 32px; border-radius: 16px; background: var(--color-primary); position: relative; display: block; }
.switch .knob { position: absolute; right: 4px; top: 4px; width: 24px; height: 24px; border-radius: 999px; background: var(--color-on-primary); display: block; }
.n-check, .n-radio { justify-content: flex-start; gap: 8px; padding: 0 8px; font-size: 14px; color: var(--color-on-surface); }
.box { width: 18px; height: 18px; border-radius: 3px; background: var(--color-primary); display: block; }
.radio { width: 20px; height: 20px; border-radius: 999px; background: var(--color-primary); display: block; }
.n-slider .track { width: 78%; height: 16px; border-radius: 8px; background: var(--color-secondary-container); position: relative; display: block; }
.n-slider .fill { position: absolute; left: 0; top: 0; width: 40%; height: 16px; border-radius: 8px; background: var(--color-primary); }
.n-slider .thumb { position: absolute; left: 40%; top: -14px; width: 4px; height: 44px; border-radius: 2px; background: var(--color-primary); }
.n-card { flex-direction: column; align-items: flex-start; justify-content: flex-start; gap: 6px; padding: 16px; background: var(--color-surface-container-highest); color: var(--color-on-surface); border-radius: var(--radius-lg); }
.n-card .thumb { width: 100%; height: 46%; border-radius: var(--radius-md); background: var(--color-primary-container); display: block; flex-shrink: 0; }
.card-title { font-size: 16px; font-weight: 600; }
.n-list { justify-content: flex-start; gap: 14px; padding: 0 16px; background: var(--color-surface-container-low); color: var(--color-on-surface); font-size: 15px; }
.n-dialog { flex-direction: column; gap: 10px; padding: 22px; background: var(--color-surface-container-high); color: var(--color-on-surface); border-radius: var(--radius-xl); font-size: 18px; }
.n-snack { justify-content: flex-start; padding: 0 16px; background: var(--color-inverse-surface); color: var(--color-inverse-on-surface); border-radius: var(--radius-sm); font-size: 13px; }
.n-divider { background: transparent; }
.n-divider .line { width: 100%; height: 1px; background: var(--color-outline-variant); display: block; }
.n-box { background: var(--color-surface-container-high); border: 1px dashed var(--color-outline); color: var(--color-on-surface-variant); font-size: 13px; }
.n-text { justify-content: flex-start; color: var(--color-on-surface); font-size: 14px; }
.n-title { justify-content: flex-start; color: var(--color-on-surface); font-size: 25px; font-weight: 700; }
.n-avatar { background: transparent; }
.n-cover { background: var(--color-primary-container); border-radius: var(--radius-lg); }
.n-bg { border-radius: var(--radius-lg); }
.n-html { background: var(--color-surface-container-high); color: var(--color-on-surface-variant); font-size: 12px; }
@media (prefers-reduced-motion: reduce) { .n[data-link] { transition: none; } }
`

export function exportHtml(ir: Ir): ExportResult {
  const light = bundleOf(ir, "light")
  const dark = bundleOf(ir, "dark")
  const names = htmlFileNames(ir)
  const fileOf = (id: string) => names.get(id) || "index.html"
  const files: ExportedFile[] = []
  files.push({ path: "tokens.css", content: toCssVars(light, ":root") + "\n\n" + toCssVars(dark, '[data-theme="dark"]') + "\n", lang: "css" })
  files.push({ path: "styles.css", content: actionCss(ir), lang: "css" })
  ir.screens.forEach((s, i) => {
    files.push({ path: fileOf(s.id), content: screenHtml(ir, s, i, fileOf), lang: "html" })
  })
  const nav = ir.screens
    .map((s) => '<a href="' + fileOf(s.id) + '"><b>' + escapeXml(s.name) + "</b><span>" + s.w + "×" + s.h + " · " + s.nodes.length + " 组件</span></a>")
    .join("\n")
  const genMeta = ir.brand
    ? '<meta name="generator" content="easy to design · ' + escapeXml(ir.brand.name) + '"/>\n'
    : ""
  const homeTitle = [ir.meta.title || "easy to design", ir.brand ? ir.brand.name : ""].filter(Boolean).join(" · ")
  files.push({
    path: "index.html",
    content: `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
${genMeta}<title>${escapeXml(homeTitle)}</title>
<style>body{margin:0;font-family:${"Roboto, system-ui, sans-serif"};background:#f4f4f4;padding:36px;color:#111}
h1{font-size:22px;margin:0 0 18px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;max-width:960px}
a{display:flex;flex-direction:column;gap:4px;background:#fff;border:1px solid #111;border-radius:14px;padding:18px;text-decoration:none;color:#111}
a:hover{background:#111;color:#fff}span{opacity:.6;font-size:12px}</style></head>
<body><h1>${escapeXml(ir.meta.title || "easy to design")} · 导出导航</h1><div class="grid">${nav}</div></body></html>
`,
    lang: "html",
  })
  const warnings = exportWarnings(ir).filter((w) => !/动效片段/.test(w))
  files.push(readmeFor(ir, "web", files))
  return { target: "html", files, warnings }
}
