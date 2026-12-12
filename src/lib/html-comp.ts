/**
 * HTML 导出的**组件内部结构** —— 47 个 kind 各自该长什么样。纯函数、零 React。
 *
 * ── 过去的问题 ──
 * `exportHTML` 对所有 kind 都吐同一段东西：
 *
 *     <div class="ec-box" style="left:96px;top:24px;..."><span>box</span></div>
 *
 * 两个后果：
 * 1. `esc(c.text || c.kind)` —— 文案为空时**把 kind 名当文案印出来**。
 *    于是导出结果里肉眼可见 `box` / `iconbtn` / `divider` / `avatargroup` / `image` / `camera`
 *    这些英文标识，看起来像没做完的半成品。
 * 2. 所有 kind 都是「一个 div 装一行字」，按钮不像按钮、标题不像标题、chip 不像 chip。
 *
 * ── 与画布对齐的三条规则 ──
 * 1. **字号以 `node.tsx` 为准**。画布上 `box` 的文字是 13px、`text` 是 14px、`badge` 是 11px，
 *    这些是「在给定盒子里读得清」的实测值。导出如果按 `0.42×高` 反推，
 *    一个 272×72 的数字卡片会拿到 30px，文字撑爆换行 —— 这就是「不美观」的一条主要来源。
 *    只有画布没写死字号的 kind 才走高度反推 + **自动缩字**。
 * 2. **形状类 kind 不写字**：`divider`/`avatargroup`/`image` 系一律空内容，视觉由 CSS 伪元素画。
 * 3. **多项类 kind 拆成子项**：`navbar`/`tabs`/`tabbar`/`chipgroup`/`navrail`/`list`/`fabmenu`
 *    按空白拆成若干 `<a class="ec-i">`，每项**各自带 `data-link`** ——
 *    这样「首页 方案 案例 定价 关于」导出后每一项都能真的跳。
 */
import { specOf } from "./spec"
import { parseProgress, progressText, ringGeometry, splitWords } from "./parts"
import type { CanvasComp } from "../types"

/**
 * 覆盖 `spec.semantics.tag` 的少数几种：`tag` 是给 React 导出用的（真的 `<input>`、`<li>`、`<img>`），
 * 而静态导出需要往里塞子内容 / 占位块，这些标签装不下。
 */
const TAG_OVERRIDE: Record<string, string> = {
  list: "div",
  input: "div",
  search: "div",
  check: "div",
  radio: "div",
  slider: "div",
  avatar: "div",
  cover: "div",
  bg: "div",
  image: "div",
  camera: "div",
  html: "div",
  licon: "div",
  fxbg: "div",
}

/** 导出用的标签：小写语义标签优先，其余退化成 div + role */
export function htmlTag(kind: string): string {
  const over = TAG_OVERRIDE[kind]
  if (over) return over
  const tag = specOf(kind).semantics.tag
  return /^(div|span|p|h2|nav|header|article|hr|button|dialog)$/.test(tag) ? tag : "div"
}

/** 多种子 kind：一行文字代表多个可点项 */
export const MULTI_KINDS: ReadonlySet<string> = new Set([
  "navbar",
  "navrail",
  "tabs",
  "tabbar",
  "chipgroup",
  "list",
  "fabmenu",
  "ftoolbar",
])

/** 视觉上没有任何文字的 kind：内容一律留空，交给 CSS 画 */
const SHAPE_KINDS: ReadonlySet<string> = new Set([
  "divider",
  "avatargroup",
  "image",
  "cover",
  "camera",
  "bg",
  "map",
  "skeleton",
  "loader",
  "circularbar",
  "linearbar",
  "html",
  "licon",
  "fxbg",
])

/** 有「开/关」两态的 kind：`on` 走 CSS 类，不依赖 JS（静态导出也要读得懂） */
const TOGGLE_KINDS: ReadonlySet<string> = new Set(["switch", "check", "radio"])

/**
 * 画布（`node.tsx`）里写死的字号 —— **逐个照抄，不自己另发明一套**。
 *
 * 这些值是「在 `KIND_SPECS` 给的默认盒子里读得清」的实测结果，所以导出必须以它们为基准。
 * 之前导出用 `0.42 × 组件高` 反推，一个 260×148 的统计卡片会拿到 40px，
 * 「1,280 万 零售客户」被撑成两行且断在奇怪的位置 —— 这是「不美观」的一条主要来源。
 * `0.42×高` 这条规则只对**单行文字型**组件成立，对容器型（card/dialog/chipgroup）完全不成立。
 *
 * 画布的字号是按**手机尺寸**的默认盒子调的，网页模板是 1280 宽的桌面版式，
 * 所以还要按「组件高 / 默认高」的比例放大（见 htmlFontSize）。
 */
const FONT_FIXED: Record<string, number> = {
  // 按钮族
  button: 15,
  primary: 15,
  ghost: 15,
  extfab: 14,
  splitbtn: 14,
  fabmenu: 13,
  chip: 13,
  badge: 11,
  iconbtn: 18,
  fab: 22,
  // 导航族（画布上 navbar/tabbar 是 10px，那是 340px 宽手机导航条的调法，桌面上太小 → 取 13/12）
  navbar: 13,
  navrail: 13,
  tabs: 13,
  tabbar: 12,
  ftoolbar: 13,
  appbar: 19,
  search: 14,
  // 表单族
  input: 14,
  dropdown: 14,
  check: 14,
  radio: 14,
  switch: 13,
  slider: 13,
  // 内容族
  card: 16,
  list: 15,
  dialog: 20,
  snack: 13,
  box: 13,
  text: 14,
  title: 25,
  dividertext: 13,
  chipgroup: 12,
  linearbar: 12,
  circularbar: 13,
  avatar: 20,
}

/**
 * 这些 kind 的「组件比默认盒子矮」是**正常的**（统计卡片只有 72 高、导航条只有 44 高），
 * 不该跟着一起缩小 —— 所以缩放下限取 1.0 而不是全局的 0.85。
 */
const NO_SHRINK: ReadonlySet<string> = new Set([
  "box",
  "text",
  "badge",
  "snack",
  "navbar",
  "navrail",
  "tabs",
  "tabbar",
  "ftoolbar",
  "chipgroup",
  "chip",
  "dividertext",
  "search",
  "input",
])

/** 一个字符的平均宽度（em）。CJK 按 1.0，ASCII 按 0.56 —— 用于自动缩字估算。 */
function textEm(s: string): number {
  let w = 0
  for (const ch of s) w += /[\x20-\x7e]/.test(ch) ? 0.56 : 1
  return w
}

/** 内边距（px）。左右内边距会让可用宽度变窄，估算时必须扣掉。 */
function padX(c: CanvasComp): number {
  if (c.kind === "primary" || c.kind === "button" || c.kind === "ghost") return 24
  if (c.kind === "extfab") return 20
  if (c.kind === "chip" || c.kind === "badge") return 20
  if (c.kind === "search" || c.kind === "input") return 32
  if (c.kind === "appbar") return 48
  if (c.kind === "navbar") return 8
  if (c.kind === "card" || c.kind === "dialog") return 36
  return 8
}

const MIN_FONT = 10
const SINGLE_LINE: ReadonlySet<string> = new Set([
  "title",
  "appbar",
  "primary",
  "ghost",
  "button",
  "extfab",
  "chip",
  "badge",
  "splitbtn",
  "snack",
  "iconbtn",
  "fab",
  "linearbar",
  "circularbar",
])

/**
 * 字号 = **画布固定值 × 高度比例** → 上限 46 → **按内容只缩不涨**。
 *
 * 三步各有各的理由：
 * 1. 基准照抄画布，保证「画布什么样、导出就什么样」；
 * 2. 按 `组件高 / KIND_SPECS 默认高` 放大，让 1280 宽的桌面版式不会顶着手机字号；
 * 3. 自动缩字是安全网：文案特别长时一像素一像素往下收，绝不让文字撑破盒子。
 */
export function htmlFontSize(c: CanvasComp, text = ""): number {
  const sp = specOf(c.kind)
  const fixed = FONT_FIXED[c.kind]
  let fs: number
  if (fixed !== undefined && sp.h > 0) {
    const ratio = c.h / sp.h
    const lo = NO_SHRINK.has(c.kind) ? 1 : 0.85
    fs = fixed * Math.min(1.7, Math.max(lo, ratio))
  } else {
    fs = c.h * 0.42
  }
  fs = Math.max(MIN_FONT, Math.min(46, Math.round(fs)))
  const body = (text || "").trim()
  if (!body) return fs

  const inner = Math.max(8, c.w - padX(c) * 2)
  const em = textEm(body)
  if (em <= 0) return fs
  const single = SINGLE_LINE.has(c.kind)
  const cap = single ? 1 : Math.max(1, Math.floor(c.h / (fs * 1.45)))
  if (Math.ceil(em / (inner / fs)) <= cap) return fs

  let out = fs
  for (let guard = 0; guard < 40 && out > MIN_FONT; guard++) {
    out -= 1
    const fits = single ? 1 : Math.max(1, Math.floor(c.h / (out * 1.45)))
    if (Math.ceil(em / (inner / out)) <= fits) return out
  }
  return Math.max(MIN_FONT, out)
}

/**
 * 「外壳栏」里**文案是兜底标题**的那种 kind —— 目前只有顶栏。
 *
 *  刻意**不含** navbar / navrail / tabs / tabbar / ftoolbar：
 *   它们的 `text` 是**菜单项本身**（画布上就是 `c.text.split(" ")` 渲染成一排按钮），
 *   不是兜底标题。网页模板的常规做法是在栏里再摆自己的 logo 与图标按钮，
 *   这时栏自己再把 `text` 印一遍会压字 —— 但那是顶栏独有的问题。
 *   曾经把 6 个外壳栏一起纳入，结果「栏内被填满 → 不印 text」这条规则把**导航项整条吞掉**，
 *   5 个菜单项一个都没渲染出来（见 html-export.test.ts 的重叠守卫）。
 */
export const CHROME_KINDS: ReadonlySet<string> = new Set(["appbar"])

/**
 * 屏名 → 页面 id 的匹配索引。
 *
 * ── 为什么不能只做精确匹配 ──
 * 模板的屏名与导航文案是对**人**写的两套词，精确相等经常不成立：
 *   屏名「订阅定价」 vs 导航项「定价」
 *   屏名「家居方案」 vs 导航项「方案」
 *   屏名「关于我们」 vs 导航项「关于」
 * 实测一套 6 屏站点只有 1/5 个导航项能精确命中，其余全悬空 —— 也就是「看起来有导航、其实点不动」。
 *
 * ── 匹配顺序（先精确后模糊，宁可漏也不错）──
 * 1. 与某个屏名**完全相等**
 * 2. 屏名**包含**该词（≥2 字，避免「的」这种单字乱命中）
 * 3. 该词**包含**屏名（≥2 字）
 * 取第 2/3 档里**最长**的那个屏名（"家居方案" 优先于 "方案"）。
 * 词更长的一方优先，所以 "订阅定价" 不会被 "定价" 半路截走。
 *
 * 返回的匹配函数对没有命中的词返回空串 —— 导出时不写 `data-link`，
 * 宁可这一项不跳，也不要跳错屏。
 */
export function buildScreenIndex(pages: readonly { id: string; name: string }[]): (token: string) => string {
  const exact = new Map<string, string>()
  const list: { name: string; id: string }[] = []
  for (const pg of pages) {
    const n = (pg.name || "").trim()
    if (!n) continue
    if (!list.some((x) => x.name === n)) list.push({ name: n, id: pg.id })
    if (!exact.has(n)) exact.set(n, pg.id)
  }
  if (list.length < 2) {
    // 只有一屏时没什么可跳的，但同名匹配仍要能用
    const only = list[0]
    return (t) => ((t || "").trim() === only?.name ? only.id : "")
  }
  return (token: string): string => {
    const t = (token || "").trim()
    if (!t) return ""
    const hit = exact.get(t)
    if (hit) return hit
    if (t.length < 2) return ""
    let best: { name: string; id: string } | null = null
    for (const s of list) {
      const fits = s.name.includes(t) || t.includes(s.name)
      if (!fits) continue
      if (!best || s.name.length > best.name.length) best = s
    }
    return best ? best.id : ""
  }
}

export interface InnerOpts {
  /** 文案 → 目标页面 id。返回空串表示这一项不跳转。 */
  linkFor?: (text: string) => string
  /** 单项文字的转义函数（由调用方传入，避免这里依赖 codegen 的 esc） */
  esc: (s: string) => string
  /** 环形进度条的直径（由调用方按组件尺寸算好） */
  ring?: { size: number; stroke: number; cx: number; cy: number; r: number; dash: string }
  /** 外壳栏内部已被别的组件填满 → 不要再印自己的兜底标题 */
  chromeFilled?: boolean
}

/**
 * 组件的内部 HTML。
 *
 * @param raw  作者写的文案，可能是空串
 */
export function htmlCompInner(c: CanvasComp, raw: string, o: InnerOpts): string {
  const esc = o.esc
  const text = (raw || "").trim()
  const k = c.kind

  // 进度类：从文案里解析百分比（"配置进度 68%" → 68），与画布同一个纯函数
  if (k === "linearbar") {
    const pct = parseProgress(raw)
    return '<span class="ec-t">' + esc(progressText(raw, pct)) + "</span>"
  }
  if (k === "circularbar") {
    const pct = parseProgress(raw)
    const g = o.ring || ringGeometry(Math.max(32, Math.min(c.w, c.h) - 4), 6, pct)
    return (
      '<svg class="ec-ring" width="' + g.size + '" height="' + g.size + '" viewBox="0 0 ' + g.size + " " + g.size + '" role="progressbar" aria-valuenow="' + Math.round(pct) + '">' +
      '<circle cx="' + g.cx + '" cy="' + g.cy + '" r="' + g.r + '" fill="none" stroke-width="' + g.stroke + '" class="ec-ring-track"/>' +
      '<circle cx="' + g.cx + '" cy="' + g.cy + '" r="' + g.r + '" fill="none" stroke-width="' + g.stroke + '" class="ec-ring-arc" stroke-dasharray="' + g.dash + '"/>' +
      "</svg><span class=\"ec-ring-label\">" + esc(progressText(raw, pct)) + "</span>"
    )
  }

  // 外壳栏：内部已被模板自己的组件填满 → 兜底标题不印（否则压字）
  if (CHROME_KINDS.has(k) && o.chromeFilled) return ""
  // 多种子：一行文字 → 若干可点子项，每项独立 data-link；首项为选中态（与画布一致）
  if (MULTI_KINDS.has(k)) {
    const items = splitWords(raw, "", k === "fabmenu" ? 6 : 8).filter(Boolean)
    if (!items.length) return ""
    return items
      .map((w, i) => {
        const to = o.linkFor ? o.linkFor(w) : ""
        return (
          '<a class="ec-i' +
          (i === 0 && k !== "fabmenu" && k !== "navrail" && k !== "list" ? " is-on" : "") +
          '" href="#"' +
          (to ? ' data-link="' + esc(to) + '"' : "") +
          ">" +
          esc(w) +
          "</a>"
        )
      })
      .join("")
  }

  if (SHAPE_KINDS.has(k)) {
    // box 的作者文案仍然要显示（box 常拿来当「数字卡片」，直接印文字是对的）
    if (!text) return ""
    if (k === "box") return '<span class="ec-t">' + esc(text) + "</span>"
    return ""
  }

  if (TOGGLE_KINDS.has(k)) {
    if (k === "slider") return '<span class="ec-dot"></span>'
    const on = c.on === false ? "" : " on"
    return text ? '<span class="ec-t' + on + '">' + esc(text) + "</span>" : ""
  }

  if (k === "iconbtn" || k === "fab") return text ? '<span class="ec-t">' + esc(text) + "</span>" : ""
  if (k === "avatar") return text ? '<span class="ec-t">' + esc(text.slice(0, 1)) + "</span>" : ""
  if (!text) return ""
  // 长正文允许折行，单行标签截断
  const wrap = k === "text" || k === "card" || k === "dialog" || k === "box" || k === "list" || k === "snack"
  return '<span class="' + (wrap ? "ec-wrap" : "ec-t") + '">' + esc(text) + "</span>"
}

/** 组件根元素的 class 名（含 `on` 态与皮肤/主题标记） */
export function htmlCompClass(c: CanvasComp, theme: string): string {
  const on = TOGGLE_KINDS.has(c.kind) && c.on !== false ? " on" : ""
  return "ec-" + c.kind + " theme-" + theme + " anim-" + (c.anim || "none") + on
}
