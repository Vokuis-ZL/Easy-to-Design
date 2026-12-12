/**
 * 网页模板（`WebSite` 多屏整套 / `WebLanding` 长滚动单页）→ 画布 `Page` + 灵感库缩略图。
 *
 * ── 为什么单独一个文件 ──
 * `src/lib/web-tpl.ts` 是**纯模型 + 纯校验**层（不 import 任何数据，6 个切片都依赖它），
 * `src/lib/tpl-preview.ts` 只认单屏手机模板 `Tpl`。本文件负责把两者之间缺的这段接上：
 * 1. 转换：网页模板 → 画布上真正能编辑的 `Page`；
 * 2. 预览：**走现成的 `exportHTML()` 真导出路径**，不另画一套假线框缩略图。
 *
 * ── 三条容易做错的地方 ──
 * 1. **预览必须走真导出**。用户看到的缩略图 = 导出得到的 HTML，所见即所得。
 *    缩放交给 `exportHTML` 自带的 `@media (max-width:W){.ec-screen{transform:scale(calc(100vw/W))}}`，
 *    所以**不写死任何缩放系数** —— 缩略图盒子宽度变了，显示的区域自动跟着变。
 * 2. **组件与页面 id 必须重新生成**。模板里的坐标能复用，id 绝不能复用：
 *    同一套模板导两次（或两套模板导进同一份文档）撞 id 会让选中/删除/撤销整块错乱。
 * 3. **长页不能按原尺寸塞进缩略图**。1280×3480 的长页按原尺寸渲染，卡片会变成一条 3 米长的滚动条。
 *    这里只显示**顶部 `WEB_THUMB_VIEW_H` 像素**，靠 `aspect-ratio` 让缩放倍率随卡片宽度自适应，
 *    4 列矩阵与 2+1 非对称这两种骨架在顶部区间内就能分辨出来。
 */
import { uid } from "../data"
import { exportHTML, htmlCompsOf } from "../codegen"
import { tplPage } from "./tpl-preview"
import { buildScreenIndex } from "./html-comp"
import { DEFAULT_PRESET } from "../material"
import type { Tpl } from "../templates"
import type { Doc, M3Theme, Page, ThemeKey } from "../types"
import type { WebLanding, WebScreen, WebSite } from "./web-tpl"

/** 新屏之间的横向间距，与 `store` 的 `addPage` / `applyTemplate` 保持同一套落点数学 */
export const WEB_PAGE_GAP = 160

/**
 * 缩略图最多显示页面**顶部**这么多「源像素」（在 1280 宽的坐标系里量）。
 *
 * 取值依据（对 30 套长页实测过）：最早的一处「同排 ≥3 个同 kind 组件」的栅格出现在 y=416，
 * 最晚的在 y=2496（那套是刻意错落网格的作品集，顶部本来就没有矩阵）。
 * 1600 覆盖了 29/30 套的 hero + 第一段栅格，卡片高度同时压在 1.25 倍宽以内。
 */
export const WEB_THUMB_VIEW_H = 1600

/** 缩略图盒子的宽高比 = `页面宽 : 顶部可见像素高`。
 *  iframe 内部是「按宽度等比缩放」，所以这个比值同时决定了**固定看到哪一段**，与卡片实际宽度无关。 */
export function webThumbAspect(pageW: number, pageH: number): string {
  const w = Math.max(1, Math.round(pageW))
  const h = Math.max(1, Math.min(Math.round(pageH), WEB_THUMB_VIEW_H))
  return w + " / " + h
}

/** 灵感库一行 = 一套模板。结构上与 `templates/web/index.ts` 的 `WebTplRow` 兼容（这里只声明用到的字段） */
export interface WebPreviewRow {
  id: string
  kind: "site" | "landing"
  site?: WebSite
  landing?: WebLanding
}

// ───────────────────────────── 转换 ─────────────────────────────

/**
 * 把一屏的 `items` 铺成 `Page`。
 *
 * 组件构造**复用 `tpl-preview.ts` 的 `tplPage()`**（它内部用 `mkComp` 做了 kind 白名单过滤、
 * 尺寸取整与文案截断）—— 不在这里重写第二份，否则两份过滤规则迟早会分叉。
 * 传一个 `Tpl` 进去只是因为它的结构是 `WebScreen` 的超集。
 */
function pageFromItems(name: string, bg: string, w: number, h: number, items: Tpl["items"], tag: string): Page {
  const p = tplPage({ id: tag, name, desc: "", bg, items }, w, h)
  //  id 全部重新生成：模板只提供「版式」，不提供「身份」
  p.id = "page" + tag
  p.comps = p.comps.map((c, i) => ({ ...c, id: "c" + tag + "-" + i }))
  return p
}

/** 多屏网站里的一屏 → 一个画布页面。`tag` 只进 id，正常调用不用传。 */
export function webScreenToPage(screen: WebScreen, tag: string = uid()): Page {
  return pageFromItems(screen.name, screen.bg, screen.w, screen.h, screen.items, tag)
}

/** 长滚动单页 → 一个画布页面（1280 × 2400~4200，页面本身就是一屏）。 */
export function webLandingToPage(l: WebLanding, tag: string = uid()): Page {
  return pageFromItems(l.name, l.bg, l.w, l.h, l.items, tag)
}

/**
 * 单一目标、可以整块跳转的 kind —— 导航栏/标签组那类多项 kind 由导出器按项拆开处理（`htmlCompInner`）。
 */
const JUMP_KINDS: ReadonlySet<string> = new Set([
  "primary",
  "ghost",
  "button",
  "extfab",
  "splitbtn",
  "fab",
  "iconbtn",
  "card",
  "list",
  "search",
])

/**
 * 把「文案 / 说明里提到的屏名」接成真跳转。
 *
 * ── 为什么需要 ──
 * `TItem` 里**没有 link 字段**，`itemsToComps` 也不做任何跳转接线，
 * 所以 60 套模板落进画布之后 `links: 0` —— 点「看看本期方案」什么都不会发生，
 * 多屏站点等于 6 张互不相干的死图。这是「没有完整的交互」的直接原因。
 *
 * ── 匹配规则（保守、可预测，不猜）──
 * 1. **文案与屏名完全相等** → 跳那一屏。导航项由导出器逐项处理，这里只管整块跳转的 CTA。
 * 2. **`note` 里出现某个屏名** → 跳那一屏。手机模板早就在用 `note: "跳转到首页"` 描述意图，
 *    之前这句话只是注释，现在真的生效。
 * 3. 已经配过 `link` 或非 `none` 动作的组件**一律不动**（不覆盖作者的选择）。
 * 4. 匹配不上的保持原样 —— 绝不按「第一个按钮跳第二屏」这种启发式乱接。
 */
export function wireLinks(pages: Page[]): Page[] {
  const match = buildScreenIndex(pages)
  if (pages.length < 2) return pages
  return pages.map((pg) => ({
    ...pg,
    comps: pg.comps.map((c) => {
      if (c.link || (c.action && c.action.kind !== "none")) return c
      if (!JUMP_KINDS.has(c.kind)) return c
      const text = (c.text || "").trim()
      const byText = text ? match(text) : ""
      if (byText) return { ...c, link: byText }
      const note = (c.note || "").trim()
      if (note) {
        // 说明句里可能提到屏名（「跳转到首页」），逐个屏名找一遍，命中即接
        const pages2 = pages.filter((x) => note.includes((x.name || "").trim()) && (x.name || "").trim().length >= 2)
        const byNote = pages2.length === 1 ? pages2[0].id : ""
        if (byNote) return { ...c, link: byNote }
      }
      return c
    }),
  }))
}

/** 整套多屏网站 → 一组页面，页数 = 屏数，页名与源数据的屏名一一对应，并接好跳转。 */
export function webSiteToPages(site: WebSite, tag: string = uid()): Page[] {
  return wireLinks(site.screens.map((s, i) => webScreenToPage(s, tag + "-" + i)))
}

/** 一行模板（站点或长页）落进画布会变成哪几屏。 */
export function webRowPages(row: WebPreviewRow): Page[] {
  if (row.kind === "site" && row.site) return webSiteToPages(row.site)
  if (row.landing) return [webLandingToPage(row.landing)]
  return []
}

/**
 * 把生成好的页面接到文档右侧（一次落点算完整批），并切到第一张新页。
 *
 * 落点沿用 store 里 `addPage` / `applyTemplate` 的同一套算法：**当前最大页右边界 + 160**，
 * 批内每张再依次 + `页宽 + 160`。不硬编码坐标。
 * 注意：本函数**只算不落**，撤销点由调用方在 `setDoc` 之前 `begin()`（硬性不变量 5）。
 */
export function webInsertPages(doc: Doc, pages: Page[]): Doc {
  if (!pages.length) return doc
  const maxR = doc.pages.length ? Math.max(...doc.pages.map((p) => p.x + p.w)) : 0
  let x = maxR + WEB_PAGE_GAP
  const placed = pages.map((p) => {
    const q: Page = { ...p, x, y: 0 }
    x = q.x + q.w + WEB_PAGE_GAP
    return q
  })
  return { ...doc, pages: [...doc.pages, ...placed], activePage: placed[0].id, selected: "" }
}

/** 卡片副标题要用的统计：屏数 / 首屏尺寸 / 组件总数（不跑转换，零成本） */
export function webRowStats(row: WebPreviewRow): { screens: number; w: number; h: number; comps: number } {
  if (row.kind === "site" && row.site) {
    const s = row.site.screens
    const first = s[0]
    return {
      screens: s.length,
      w: first ? first.w : 0,
      h: first ? first.h : 0,
      comps: s.reduce((n, sc) => n + sc.items.length, 0),
    }
  }
  const l = row.landing
  return { screens: l ? 1 : 0, w: l ? l.w : 0, h: l ? l.h : 0, comps: l ? l.items.length : 0 }
}

// ───────────────────────────── 预览 ─────────────────────────────

const DEF_M3: M3Theme = {
  preset: DEFAULT_PRESET,
  dark: false,
  contrast: "standard",
  shape: "rounded",
  font: "system",
  emphasized: true,
  motion: "standard",
}

/** 预览用的最小 Doc：只需要 `theme` 与页面列表，导出器不读别的 */
function previewDoc(p: Page, theme: ThemeKey, all?: Page[]): Doc {
  return { pages: all || [p], activePage: p.id, theme, device: "custom", selected: "", m3: { ...DEF_M3 } }
}

/** 只接受字面色值，避免把模板数据里的任意字符串塞进 `<style>` */
const HEX_BG = /^#[0-9a-fA-F]{3,8}$/

/**
 * 预览专用样式，注入在 `</head>` 之前（**必须压过导出器自带的那条**）：
 * 导出页的 `body` 是 `display:flex;justify-content:center`，页面被缩放后会在居中时左右溢出并被裁掉左边。
 * 改成左上对齐后，`@media` 里那条 `transform-origin:top left` 的等比缩放才落在正确位置。
 */
function previewCss(bg: string): string {
  const safe = HEX_BG.test(bg) ? bg : "#ffffff"
  return (
    "<style>html,body{height:auto;margin:0;padding:0;overflow:hidden}" +
    "body{display:block;background:" + safe + "}.ec-screen{transform-origin:top left}</style>"
  )
}

const cache = new Map<string, string>()
/** 60 套 × 多屏，缓存必须有上限，否则长时间开着灵感库会一直涨 */
const CACHE_MAX = 160

/**
 * 一屏的缩略图 HTML —— **真导出器产物**，再去掉脚本。
 *
 * @param key   由调用方给（模板 id + 屏序号），这样同一套模板换卡片尺寸复用时不必重算
 * @param all   同一套模板的**全部**页面。只给一屏时导出器看不到别的屏名，
 *              导航栏/标签组的菜单项就一个都链接不上（实测 5 个菜单项只有「首页」命中自己）。
 *              多屏站点必须把整套传进来。
 */
export function webPreviewHTML(page: Page, key: string, theme: ThemeKey = "mui", all?: Page[]): string {
  const ck = "web:" + key + ":" + theme
  const hit = cache.get(ck)
  if (hit !== undefined) return hit
  const html = exportHTML(page, previewDoc(page, theme, all))
    .replace(/<script>[\s\S]*?<\/script>/g, "")
    .replace(/<\/head>/i, (m) => previewCss(page.bg) + m)
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  cache.set(ck, html)
  return html
}

/** 列表缩略图：多屏站点取**首屏**（决定用户点不点进去的就是它），长页取整页顶部。 */
export function webRowPreviewHTML(row: WebPreviewRow, theme: ThemeKey = "mui"): string {
  if (row.kind === "site" && row.site && row.site.screens.length) {
    return webPreviewHTML(webScreenToPage(row.site.screens[0]), row.id + "#0", theme)
  }
  if (row.landing) return webPreviewHTML(webLandingToPage(row.landing), row.id, theme)
  return ""
}

/**
 * 多屏站点的缩略图 —— **每一屏都真的能点进去**。
 *
 * ── 为什么要单独做一份 ──
 * 灵感库的 iframe 里只能塞一个 `srcdoc`，所以过去多屏站点只做了首屏的死预览：
 * 导航栏上写着「首页 方案 案例 定价 关于」，点哪都没反应。
 * 而这套模板的卖点恰恰是「多屏、屏屏有内容」—— 只看首屏等于把卖点藏起来了。
 *
 * ── 做法 ──
 * 把每一屏的组件 HTML 都内联进同一个文档的 `<script type="text/html">` 里（不会被执行、也不会渲染），
 * 再用一个 12 行的脚本在点击 `data-link` 时把 `.ec-screen` 的内容换成对应那一屏。
 * 用 `type="text/html"` 而不是 `<template>`：template 需要额外的 API 接线，
 * 而 `script[type=text/html]` 的内容浏览器不会解析成 DOM，取出来 `innerHTML` 即可。
 *
 * 仍然**零外部请求、零 `<script src>`**，符合素材库自包含的硬约束。
 */
export function webSitePreviewHTML(row: WebPreviewRow, theme: ThemeKey = "mui"): string {
  const site = row.site
  if (!site || !site.screens.length) return webRowPreviewHTML(row, theme)
  const tag = row.id
  const pages = webSiteToPages(site, tag)
  // 整套页面传给预览器：`htmlCompsOf` 与导出器才能按屏名解析出每一项的 data-link
  const doc = previewDoc(pages[0], theme, pages)
  const first = webPreviewHTML(pages[0], row.id + "#0", theme, pages)
  if (pages.length < 2) return first

  const others = pages
    .slice(1)
    .map((p, i) => {
      const html = htmlCompsOf(p, doc)
      return '<script type="text/html" id="ec-scr-' + (i + 1) + '">' + html.replace(/<\/script/gi, "<\\/script") + "</" + "script>"
    })
    .join("")
  const index = JSON.stringify(pages.map((p) => p.id))
  const swap =
    "<script>(function(){var map=" +
    index +
    ";var scr=document.querySelector('.ec-screen');if(!scr)return;document.addEventListener('click',function(e){var el=e.target.closest?e.target.closest('[data-link]'):null;if(!el)return;var t=el.getAttribute('data-link');var i=map.indexOf(t);if(i<1)return;e.preventDefault();var src=document.getElementById('ec-scr-'+i);if(!src)return;scr.innerHTML=src.innerHTML;scr.scrollTop=0;},false);})();</" +
    "script>"
  return first.replace("</body>", others + swap + "</body>")
}

/** 测试与「换主题」入口：清空预览缓存 */
export function clearWebPreviewCache(): void {
  cache.clear()
}