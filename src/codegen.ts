import type { CanvasComp, Doc, Page, ThemeKey } from "./types"
import appCss from "./styles.css?raw"
import { galaxyCode } from "./inspire"
import { LICON_STATIC } from "./lucide/static"
import { translate } from "./lib/g11n"
import { ovColorOf } from "./lib/spec"
import { ecCss, keyframesFrom } from "./lib/html-css"
import { buildScreenIndex, CHROME_KINDS, htmlCompClass, htmlCompInner, htmlFontSize, htmlTag } from "./lib/html-comp"
import { lum, paletteFor } from "./lib/palette"
import { parseProgress } from "./lib/parts"
import { actionOf, sanitizeUrl } from "./lib/actions"

/**
 * `?raw` 只剩一个用途：从 `styles.css` 里抠本页用到的 `@keyframes`。
 *
 *  它**不再**被整体内联进导出页 —— 那是本轮修掉的一个长期 bug：
 * 每个导出页都带着 61KB 的编辑器外壳 CSS，而那份 CSS 里 `.ec-*` 规则数是 0，
 * 也就是说 61KB 一行都没起作用，纯占体积（也把 vitest 的 HTML 指纹污染成另一份样子）。
 */

/** 代码注释/文案的翻译器；默认中文，调用方可传入当前语言的 t */
export type Translator = (key: string, vars?: Record<string, string | number>) => string
export const zhT: Translator = (key, vars) => translate("zh", key, vars)

/** 组件类型名：走词典，未知 kind 回退为原始标识 */
export function kindLabel(kind: string, t: Translator = zhT): string {
  const k = "part." + kind
  const v = t(k)
  return v === k ? kind : v
}

function htmlExport(c: CanvasComp): string {
  return (c.htmlCode || galaxyCode(c.htmlId || "")).replace(/<\/script/gi, "<\\/script");
}
function liconExport(name: string, s: number): string {
  const inner = LICON_STATIC[name || ""] || "";
  const w = Math.max(16, Math.round(s));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' + w + '" height="' + w + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + "</svg>";
}
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/**
 * 组件动作 → HTML 属性。与 `lib/export/html.ts` 的 `data-action` 约定同源：
 * `goto` 走 `data-link`（老 `c.link` 的等价物），其余动作走 `data-action` + 参数。
 * 外链必须过 `sanitizeUrl()`，非法值落空 —— 绝不导出 `javascript:`。
 */
export function actionAttrs(c: CanvasComp): string {
  const a = actionOf(c)
  switch (a.kind) {
    case "none":
      return ""
    case "goto": {
      // `actionOf` 已把老 `link` 归一成 goto.target，两条路产出同一个属性
      const to = a.target || c.link || ""
      return to ? ' data-link="' + to + '"' : ""
    }
    case "back":
      return ' data-action="back"'
    case "url": {
      const u = sanitizeUrl(a.url || "")
      return u ? ' data-action="url" data-url="' + esc(u) + '"' : ""
    }
    default:
      return ' data-action="' + a.kind + '" data-value="' + esc(a.value || "") + '"'
  }
}

/** 预览页里的动作运行时代码（与导出 html.ts 的分派逻辑对齐） */
export function actionScript(): string {
  return (
    "document.querySelectorAll('[data-action]').forEach(function(el){el.addEventListener('click',function(){var k=el.getAttribute('data-action');var v=el.getAttribute('data-value')||'';var u=el.getAttribute('data-url')||'';if(k==='back'){history.back()}else if(k==='url'){if(u)window.open(u,'_blank','noopener')}else if(k==='toast'){alert(v)}else if(k==='scroll'){var t=document.getElementById(v);if(t)t.scrollIntoView({behavior:'smooth'})}else if(k==='toggle'){el.setAttribute('data-on',el.getAttribute('data-on')==='1'?'0':'1')}else if(k==='sheet'){var d=document.querySelector('[data-layer=\"sheet\"]');if(d){d.textContent=v;if(d.showModal)d.showModal()}}});});"
  )
}
export function animStyle(c: CanvasComp): string {
  if (c.anim === "none" || !c.anim) return ""
  const loop = c.loop ? "infinite" : "1"
  return "animation:" + c.anim + " " + c.duration + "ms ease " + c.delay + "ms " + loop + " both;"
}
export function compCode(c: CanvasComp, theme: ThemeKey, t: Translator = zhT): string {
  // 作者显式纯色：与 IR 走同一个白名单入口（spec.ts 的 ovColorOf），非法值一律落空
  const ov = ovColorOf(c.kind, c.style)
  const lines: string[] = []
  lines.push(t("code.componentType", { kind: c.kind, theme }))
  lines.push(t("code.rect", { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.w), h: Math.round(c.h) }))
  lines.push(
    t("code.style", { r: c.radius, anim: c.anim, d: c.duration, f: c.delay }) + " " + (c.loop ? t("code.loop") : t("code.once")),
  )
  if (c.link) lines.push(t("code.link", { to: c.link }) + (c.back ? t("code.back") : ""))
  if (c.htmlId) lines.push(t("code.asset", { id: c.htmlId }))
  if (c.note) lines.push(t("code.note", { note: c.note }))
  if (c.src) lines.push(t("code.imageFrom"))
  lines.push("function Comp_" + c.id + "() {")
  lines.push("  " + t("code.returnJsx"))
  lines.push("  return (")
  lines.push("    " + t("code.outerBox"))
  lines.push('    <div className="ec-' + c.kind + " theme-" + theme + " anim-" + c.anim + '"')
  lines.push("      " + t("code.inlineStyle"))
  lines.push('      style={{ left: ' + Math.round(c.x) + ', top: ' + Math.round(c.y) + ', width: ' + Math.round(c.w) + ', height: ' + Math.round(c.h) + ", borderRadius: " + c.radius + (ov ? ", background: '" + ov + "'" : "") + ", animationDuration: '" + c.duration + "ms', animationDelay: '" + c.delay + "ms' }}>")
  if (c.kind === "avatar" || c.kind === "cover" || c.kind === "bg") {
    lines.push("      " + t("code.imageComp"))
    lines.push('      <img src="' + (c.src || "placeholder") + '" alt="' + c.text + '" />')
  } else if (c.kind === "input" || c.kind === "search") {
    lines.push("      " + t("code.inputComp"))
    lines.push('      <input placeholder="' + c.text + '" />')
  } else if (c.kind === "switch") {
    lines.push("      " + t("code.switchComp"))
    lines.push('      <button className="ec-switch-dot" />')
  } else {
    lines.push("      " + t("code.textContent", { text: c.text || c.kind }))
    lines.push("      <span>" + (c.text || c.kind) + "</span>")
  }
  lines.push("    </div>")
  lines.push("  )")
  lines.push("}")
  return lines.join("\n")
}
export function pageCode(p: Page, theme: ThemeKey, t: Translator = zhT): string {
  const out: string[] = []
  out.push(t("code.pageInfo", { name: p.name, n: p.comps.length }))
  out.push(t("code.pageBg", { bg: p.bg }))
  out.push("export default function " + p.id.replace(/[^a-zA-Z0-9]/g, "") + "() {")
  out.push("  " + t("code.renderAll"))
  out.push("  return (")
  out.push('    <div className="ec-page theme-' + theme + '" style={{ background: "' + p.bg + '" }}>')
  for (const c of p.comps) {
    out.push("      " + t("code.compRef", { kind: c.kind, id: c.id }))
    out.push("      " + compCode(c, theme, t).split("\n").join("\n      "))
  }
  out.push("    </div>")
  out.push("  )")
  out.push("}")
  return out.join("\n")
}
export function docCss(_doc: Doc): string {
  return ".ec-page{position:relative;overflow:hidden}\n.ec-page img{width:100%;height:100%;object-fit:cover;display:block}\n.theme-glass{font-family:system-ui}\n.theme-clay{font-family:system-ui}\n.theme-mui{font-family:system-ui}\n.theme-wild{font-family:system-ui}"
}

/**
 * 这些 kind 的文字颜色由 CSS 自己定（按钮/输入框/开关/badge…），不许被下面的「压深色块」逻辑改写。
 * 其余「内容型」kind 的文字要跟它**实际压在什么颜色上面**走。
 */
const INK_KINDS: ReadonlySet<string> = new Set([
  "title",
  "text",
  "box",
  "card",
  "dialog",
  "list",
  "appbar",
  "navbar",
  "tabbar",
  "tabs",
  "navrail",
  "chipgroup",
  "dividertext",
  "ftoolbar",
  "fabmenu",
])

/**
 * 文字颜色：深色块上必须用浅色字，否则读不了。
 *
 * 真实踩到的例子：金融长页的 hero 是一个 `cover` + 深蓝底色覆盖，
 * 标题「把每一笔资金 放在看得清的位置」压在它上面。
 * `CanvasComp` 没有「文字颜色」字段，画布上靠 `m3` 的 onSurface 渲成近黑 ——
 * 于是在深蓝底上几乎看不见（截图里就是这个效果）。
 *
 * 判据：先看自己有没有底色覆盖 → 再看下方**面积最小的那个包住它的有色块**（最贴身的那层）
 * → 都没有就用页面底色。亮度低于 0.42 判为深底。
 */
function inkFor(p: Page, c: CanvasComp, onSurface: string, surfaceHigh: string): string {
  let bg = ovColorOf(c.kind, c.style)
  // box 没有显式底色时画布给它 surfaceContainerHigh（见 node.tsx）
  if (!bg && c.kind === "box") bg = surfaceHigh
  if (!bg) {
    let bestArea = Infinity
    for (const o of p.comps) {
      if (o === c) continue
      if (o.x >= c.x + c.w || o.x + o.w <= c.x || o.y >= c.y + c.h || o.y + o.h <= c.y) continue
      const ov = ovColorOf(o.kind, o.style)
      if (!ov) continue
      const area = o.w * o.h
      if (area < bestArea) {
        bestArea = area
        bg = ov
      }
    }
  }
  if (!bg) bg = p.bg
  return lum(bg) < 0.42 ? "#FFFFFF" : onSurface
}

/**
 * 外壳栏（顶栏/导航栏/底栏/导轨/标签页）内部是否已被别的组件填满。
 *
 * 判据要同时满足三条，少一条都会误判：
 * 1. **对方的中心点落在栏内** —— 用任意相交会把压在栏上的全宽 `cover` 也算进来。
 * 2. **对方不是外壳栏本身** —— 顶栏（1280×88）本来就盖住导航栏（464×44），
 *    只判「中心点在内」的话每一条顶栏里的导航栏都会被判成「已填满」，导航项全被吞掉。
 *    （实测踩过：木言好物的导航栏 5 个菜单项一个都没渲染出来。）
 * 3. **对方的面积比栏小** —— 「被填满」意味着栏里有若干小东西，不可能是被一个大块填满。
 */
function chromeFilled(p: Page, c: CanvasComp): boolean {
  const area = c.w * c.h
  for (const o of p.comps) {
    if (o === c) continue
    if (CHROME_KINDS.has(o.kind)) continue
    if (o.w * o.h >= area) continue
    // 判据方向：**对方的中心落在栏内**（是「谁摆在栏里」，不是「栏压在谁上面」）
    const ox = o.x + o.w / 2
    const oy = o.y + o.h / 2
    if (ox > c.x && ox < c.x + c.w && oy > c.y && oy < c.y + c.h) return true
  }
  return false
}

/**
 * 一个组件的完整 HTML。
 *
 *  这一段是本轮修的最大一个 bug：过去所有 kind 共用 `<div><span>文案或kind名</span></div>`，
 *   加上「没有 `position:absolute` 规则」，导出结果就是**一摞竖排的无样式文字框**，
 *   而且 `box` / `iconbtn` / `divider` / `image` 这些 kind 名被当文案印在页面上。
 *   现在：真实语义标签 + 按 kind 的内部结构（`html-comp.ts`）+ 完整视觉语言（`html-css.ts`）。
 */
function htmlComp(c: CanvasComp, doc: Doc, page: Page, linkFor: (t: string) => string): string {
  const ov = ovColorOf(c.kind, c.style)
  const cls = htmlCompClass(c, doc.theme)
  const act = actionAttrs(c)
  const pal = paletteFor(doc.m3)
  // 字号与画布对齐（写死的照抄 node.tsx，其余按高度反推并自动缩到装得下）
  const st =
    "left:" +
    Math.round(c.x) +
    "px;top:" +
    Math.round(c.y) +
    "px;width:" +
    Math.round(c.w) +
    "px;height:" +
    Math.round(c.h) +
    "px;border-radius:" +
    c.radius +
    "px;font-size:" +
    htmlFontSize(c, c.text) +
    "px;" +
    (ov ? "background:" + ov + ";" : "") +
    (INK_KINDS.has(c.kind) ? "color:" + inkFor(page, c, pal.onSurface, pal.surfaceContainerHigh) + ";" : "") +
    // 线性进度的填充比例交给 CSS 渐变，值来自文案里的百分比（与画布同一个 parseProgress）
    (c.kind === "linearbar" ? "--ec-pct:" + Math.round(parseProgress(c.text)) + "%;" : "") +
    animStyle(c)
  const tag = htmlTag(c.kind)

  // 作者自带的代码 / 图标：原样嵌入，绝不加材质层
  if (c.kind === "html" || c.kind === "fxbg") {
    return '<' + tag + ' class="' + cls + '"' + act + ' style="' + st + '">' + htmlExport(c) + "</" + tag + ">"
  }
  if (c.kind === "licon") {
    return (
      "<" + tag + ' class="' + cls + '"' + act + ' style="' + st + 'display:flex;align-items:center;justify-content:center">' +
      liconExport(c.htmlId || "", Math.min(c.w, c.h)) +
      "</" + tag + ">"
    )
  }

  // 有 src 才出 <img>；没 src 就走 CSS 占位。空 src 的 <img> 会渲染成破图标，比占位还难看。
  const imgKind = c.kind === "avatar" || c.kind === "cover" || c.kind === "bg" || c.kind === "image" || c.kind === "camera"
  if (imgKind && c.src && !ov) return "<" + tag + ' class="' + cls + '"' + act + ' style="' + st + '"><img src="' + esc(c.src) + '" alt=""/></' + tag + ">"

  const inner = htmlCompInner(c, c.text || "", {
    linkFor,
    esc,
    chromeFilled: CHROME_KINDS.has(c.kind) && chromeFilled(page, c),
  })
  return "<" + tag + ' class="' + cls + '"' + act + ' style="' + st + '">' + inner + "</" + tag + ">"
}

/**
 * 一页的组件 HTML（不含 `<html>` 外壳）。
 *
 * 单独暴露是为了让「多屏站点的缩略图」能把每一屏都内联进同一个 HTML 里做成可点的翻页 ——
 * 那是 `lib/web-preview.ts` 的 `webSitePreviewHTML` 需要的唯一积木。
 * 之前 `exportHTML` 把 comps 拼在长字符串中间，外部拿不到，就只能给每个站点只做首屏的死预览。
 */
export function htmlCompsOf(p: Page, doc: Doc, linkFor?: (t: string) => string): string {
  const resolve = linkFor || buildScreenIndex(doc.pages)
  return p.comps.map((c) => htmlComp(c, doc, p, resolve)).join("\n")
}

export function exportHTML(p: Page, doc: Doc, _t: Translator = zhT): string {
  // 文案 → 目标页面 id：让导航栏 / 标签组 / 列表的**每一项**都能真的跳
  const comps = htmlCompsOf(p, doc)
  const fit = "<style>@media (max-width:" + p.w + "px){.ec-screen{transform:scale(calc(100vw/" + p.w + "));transform-origin:top left;}}</style>"
  const scrCls = p.bgCls ? " " + p.bgCls : ""
  const scrSize = p.bgSize ? ";background-size:" + p.bgSize : ""
  // 弹层挂载点 + 动作分派脚本：只在真的用到非跳转动作时插进预览页
  const wantActions = p.comps.some((c) => actionOf(c).kind !== "none" && actionOf(c).kind !== "goto")
  const layer = wantActions && p.comps.some((c) => actionOf(c).kind === "sheet")
    ? '<dialog data-layer="sheet" style="border:none;border-radius:14px;padding:22px;color:#111;background:#fff"></dialog>'
    : ""
  const script = wantActions ? actionScript() : ""
  // 只抠本页真正用到的 @keyframes：styles.css 有 60 多条，全塞进来是纯浪费
  const usedAnims = [...new Set(p.comps.map((c) => c.anim || ""))].filter((a) => a && a !== "none")
  const kf = usedAnims.length ? keyframesFrom(appCss, usedAnims) : ""
  const pageMap = JSON.stringify(doc.pages.map((x) => x.id))
  return (
    "<!doctype html><html lang=\"zh-CN\"><head><meta charset=\"UTF-8\"/><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"/><title>" +
    esc(p.name) +
    "</title>" +
    fit +
    //  不再内联整个编辑器样式表（61KB、零条 .ec- 规则）。视觉语言全部来自 ecCss()。
    "<style>" +
    ecCss(doc, kf) +
    "</style><style>body{margin:0;background:#111;color:#111;font-family:system-ui;display:flex;justify-content:center;-webkit-user-select:text;user-select:text}.ec-screen{position:relative;overflow:hidden;flex-shrink:0}" +
    docCss(doc) +
    "</style></head><body><div class=\"ec-screen" +
    scrCls +
    "\" style=\"width:" +
    p.w +
    "px;height:" +
    p.h +
    "px;background:" +
    p.bg +
    scrSize +
    "\">" +
    comps +
    //  这里必须闭合 .ec-screen：<script> 不能成为它的子元素 —— UA 样式表把 script
    //   设成 display:none，但导出样式里 `.ec-screen>*{display:flex}` 会把覆盖掉，
    //   每段脚本代码就被当正文渲染出来。两边都修：这里闭合，CSS 那句也排除 script。
    "</div>" +
    layer +
    "<script>document.querySelectorAll('[data-link]').forEach(function(el){el.addEventListener('click',function(e){e.preventDefault();var t=el.getAttribute('data-link');var map=" +
    pageMap +
    ";var idx=map.indexOf(t);if(idx>=0){location.href='page-'+(idx+1)+'.html';}})});" +
    script +
    "</script></body></html>"
  )
}
export function exportIndex(doc: Doc, t: Translator = zhT): string {
  const cards = doc.pages.map((p, i) => '<a href="page-' + (i + 1) + '.html" style="display:block;background:#fff;border:1px solid #111;border-radius:14px;padding:18px;text-decoration:none;color:#111;"><b>' + esc(p.name) + '</b><span style="opacity:.6"> ' + p.w + "x" + p.h + " " + esc(t("code.compsSuffix", { n: p.comps.length })) + '</span></a>').join("\n")
  return "<!doctype html><html lang=\"zh-CN\"><head><meta charset=\"UTF-8\"/><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"/><title>easy to design</title><style>body{margin:0;font-family:system-ui;background:#f4f4f4;padding:32px}h1{font-size:22px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;max-width:900px}</style></head><body><h1>" + esc(t("code.navTitle")) + "</h1><div class=\"grid\">" + cards + "</div></body></html>"
}
export function exportJSX(p: Page, theme: ThemeKey, t: Translator = zhT): string {
  return pageCode(p, theme, t)
}
export function buildPromptCN(doc: Doc, pageId: string, target: string, t: Translator = zhT): string {
  const pages = pageId ? doc.pages.filter((p) => p.id === pageId) : doc.pages
  const out: string[] = []
  out.push("用" + (target === "android" ? "Android原生（Kotlin+Compose Material3 Expressive）" : "Web（React+纯CSS，无构建依赖）") + "实现以下界面，忠实还原布局与动效。")
  out.push("全局：黑白配色，形状" + (doc.m3.shape === "square" ? "方形" : doc.m3.shape === "full" ? "全圆" : "圆角") + "，" + (doc.m3.dark ? "深色" : "浅色") + "，动效" + (doc.m3.motion === "expressive" ? "弹簧" : "标准") + "。")
  for (const p of pages) {
    out.push("页面「" + p.name + "」（" + p.w + "x" + p.h + "，背景" + p.bg + "）：")
    for (const c of p.comps) {
      let s = "- " + kindLabel(c.kind, t) + "「" + (c.text || c.kind) + "」 位置(" + Math.round(c.x) + "," + Math.round(c.y) + ") 尺寸" + Math.round(c.w) + "x" + Math.round(c.h) + " 样式" + c.variant
      if (c.anim && c.anim !== "none") s += " 动效" + c.anim + c.duration + "ms延迟" + c.delay + "ms" + (c.loop ? "循环" : "")
      if (c.link) s += " 点击跳" + c.link
      // 非跳转动作：中文提示词里直接写成行为描述（这条路径固定中文，不走 g11n 词典）
      const act = actionOf(c)
      if (act.kind === "back") s += " 点击返回上一页"
      else if (act.kind === "url") {
        const u = sanitizeUrl(act.url || "")
        if (u) s += " 点击打开外链 " + u
      } else if (act.kind === "toggle") s += " 点击切换开关" + (act.value ? "「" + act.value + "」" : "")
      else if (act.kind === "sheet") s += " 点击弹出面板" + (act.value ? "「" + act.value + "」" : "")
      else if (act.kind === "toast") s += " 点击提示「" + (act.value || "已保存") + "」"
      else if (act.kind === "scroll") s += " 点击滚到「" + (act.value || "顶部") + "」"
      if (c.note) s += " 行为：" + c.note
      out.push(s)
    }
    const sw = [["左滑", p.swipeLeft], ["右滑", p.swipeRight], ["上滑", p.swipeUp], ["下滑", p.swipeDown]].filter((x) => x[1]).map((x) => x[0] + "到" + x[1]).join("，")
    if (sw) out.push("手势：" + sw + "。")
  }
  return out.join("\n")
}
