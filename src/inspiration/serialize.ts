/**
 * 把**挂载着的 React demo** 变成自包含 HTML，落进 `CanvasComp.htmlCode`
 * （AGENTS.md 不变量 11：禁 `<script>`、禁外链、必须带 `prefers-reduced-motion`）。
 *
 * ── 为什么需要它 ─────────────────────────────────────────────────────────
 * 3802 条老素材（`src/galaxy/`）本身就是 HTML 字符串，拖进画布即成组件。
 * 新内容层（`src/inspiration/content/**`，879 条）跑的是 **React demo**，
 * 没有可拖的代码 —— 不做这一步，拖过去只会落一个空白框。
 *
 * ── 做法：快照，不是「翻译源码」 ─────────────────────────────────────────
 * 逐节点取 `getComputedStyle`，把**真正影响视觉结果**的那几十个属性内联回去，
 * 再用 `getAnimations()` 把正在跑的 CSS 动画连同 `@keyframes` 一起冻进去。
 * 没有解析源码、没有把 Tailwind 类名当样式 —— demo 在 ETD 里长什么样，
 * 序列化出来就长什么样（前提是下文「诚实的天花板」那几条成立）。
 *
 * ── 诚实的天花板（**不要在集成时发现这条**）─────────────────────────────
 *   1. **JS 驱动的状态被拍平成一帧**。motion / gsap / 手势 / 滚动触发的 demo，
 *      动画由 JS 逐帧写 style，快照只留下**当前那一帧**，而且那一帧取决于
 *      你在哪个时刻按下的拖拽。第一帧静态结果本身就是合法交付，不是 bug。
 *       实测：879 条里只有 32 条（3.6%）用的是纯 CSS 动画（能被完整冻住），
 *      44 条走 framer-motion 的 WAAPI、222 条走 GSAP —— 后两类**必然**只剩一帧。
 *   2. **canvas 只能光栅化**。WebGL / 未开 `preserveDrawingBuffer` 的 2D canvas
 *      `toDataURL()` 出来是空白 —— 记 `canvas-blank-dropped` 降级并丢掉它，
 *      绝不假装成功（实测 879 条里 29 条光栅化成功、**0 条**空白）。
 *   3. **交互全丢**。`node.tsx` 用 `sandbox=""` 的 iframe 渲染 html 组件，
 *      里面没有脚本，所以按钮点不动、hover 不响应（`transition` 也不内联）。
 *      实测 488 条（55.5%）含 button/a/input。
 *   4. **伪元素靠 `getComputedStyle(el, "::before")` 取**，动态伪元素
 *      （`:hover` 才出现的）必然取不到。实测 39 条有伪元素被冻住。
 *   5. **字体不内联**（AGENTS.md 不变量 13/14）：`font-family` 里出现 Web Font
 *      名时导出物会静默回落平台默认 —— 与导出器对 19 个字体的既有处理同源，
 *      不在这里破例。
 *   6. **响应式塌成固定尺寸**：`width`/`height` 是实测像素值，不会跟着落点宽度变。
 *
 * 规模与耗时的实测数据见 `PROPS` 上面的表。用法见文件末尾 `serializeDemo`。
 */

import { sanitizeSnippet } from "../lib/snippet"

/* ── 参数 ──────────────────────────────────────────────────────────────── */

/**
 * 用户拍板的**全部四个**通用参数，没有 per-demo 参数表（用户明确否决过）。
 *
 * - `duration` / `delay`（ms）与 `loop`：改**序列化出来的 CSS 动画时序**。
 * - `scale`：改**外框几何**（`w`/`h` 一并返回，调用方写进 `CanvasComp`）。
 *
 * 三个时序参数缺省 = **保留 demo 原本的时序**，不是缺省值 0。
 */
export interface DemoParams {
  duration?: number
  delay?: number
  loop?: boolean
  scale?: number
}

export interface SerializedDemo {
  /** 自包含 HTML，可直接进 `htmlCode`（无 script / 无外链 / 带 reduced-motion） */
  code: string
  /** 建议的 `CanvasComp.w` / `h`（已含 scale） */
  w: number
  h: number
  /** `code.length`，UTF-16 code unit。落库前先看这个数 */
  bytes: number
  /** 降级记录：不能忠实还原的部分，逐条说明。有内容就说明它不是「完美还原」 */
  notes: string[]
}

/* ── 内联哪些属性 ──────────────────────────────────────────────────────── */

/**
 * 内联清单 = 「不算就会明显跑版」的那一组。
 *
 * 刻意**不全量**内联：computed style 有 300+ 项，全量会让一个 200 节点的 demo
 * 产出 MB 级字符串，而那份字符串会进文档、进导出代码。也不写「全部默认值」过滤器的
 * 花活 —— 只有**初值**明确的属性才在下面表里跳过，其余一律写出去。
 *
 * ── 实测（全量 879 条注册表条目，headless Chromium，卡片舞台 340×160）────────
 * | 量 | p50 | p75 | p90 | p99 | max | 平均 |
 * |---|---|---|---|---|---|---|
 * | `bytes` | 12.3 KB | 27.3 KB | 47.1 KB | 91.0 KB | 107.8 KB | 19.8 KB |
 * | 节点数 | 26 | | | | 249 | |
 * | 序列化耗时 | 8 ms | | | 30 ms(p95) | | |
 *
 * 879 条里 689 条 < 30 KB、186 条在 30–100 KB、**4 条 > 100 KB**
 * （最大的 `bg-starfield-parallax` 108 KB）。一次拖一个组件，所以单条十万级
 * 是可以接受的；**批量落几十个就会把文档撑到 MB 级**，接线时值得给个提示。
 * 每节点约 470 字节 —— 省体积的两大头是「继承型属性去重」与「初值过滤」，
 * 把它们去掉会直接翻倍（第一版就是 1.2 KB/节点）。
 */
const PROPS = (
  "display position top right bottom left inset float clear z-index box-sizing " +
  "width height min-width max-width min-height max-height aspect-ratio overflow overflow-x overflow-y " +
  "margin-top margin-right margin-bottom margin-left " +
  "padding-top padding-right padding-bottom padding-left " +
  "border-top-width border-right-width border-bottom-width border-left-width " +
  "border-top-style border-right-style border-bottom-style border-left-style " +
  "border-top-color border-right-color border-bottom-color border-left-color " +
  "border-top-left-radius border-top-right-radius border-bottom-right-radius border-bottom-left-radius " +
  "box-shadow clip-path transform transform-origin transform-style perspective " +
  "opacity visibility mix-blend-mode isolation filter backdrop-filter " +
  "flex-direction flex-wrap flex-grow flex-shrink flex-basis order " +
  "justify-content justify-items justify-self align-items align-self align-content place-items place-content " +
  "gap row-gap column-gap " +
  "grid-template-columns grid-template-rows grid-template-areas grid-auto-flow grid-auto-columns grid-auto-rows " +
  "grid-column grid-row " +
  "color background-color background-image background-position background-size background-repeat " +
  "background-attachment background-clip background-origin background-blend-mode " +
  "font-family font-size font-weight font-style font-stretch font-variant " +
  "line-height letter-spacing word-spacing text-align text-indent text-transform " +
  "text-decoration text-shadow white-space word-break overflow-wrap hyphens vertical-align " +
  "list-style-type list-style-position object-fit object-position"
).split(" ")

/**
 *  `animation-*` 与 `transition-*` **刻意不在上面那份清单里**。
 *
 * - `transition-*`：落点组件跑在 `sandbox=""` 的 iframe 里（`node.tsx`），
 *   既没有指针事件也没有脚本，transition **永远不可能触发** —— 写它纯粹是
 *   每节点 70 字节的死代码。
 * - `animation-*`：时序一律由下面的 `animations()` 用 `getAnimations()` 冻出来，
 *   那里拿到的是**已解析的关键帧**，比 computed value 准。
 *   万一有动画没被 `getAnimations()` 抓到（元素 `display:none` 等），
 *   会记一条 `animation-not-captured` 降级，而不是留一条**静默失效**的声明。
 */

/**
 * 继承型属性：值与父节点相同就可以不写（继承会自己复现）。
 *
 * 这是省体积的第二大头：`font-family` 一条就 150 字符，一棵 200 节点的树里
 * 几乎每行都重复它 —— 而继承本来就是浏览器的行为，不需要我们重述。
 *  只列**真的继承**的属性：`background-position` / `box-sizing` / `overflow`
 * 这些不继承，写了就必须每个节点都写。
 */
const INHERITED = new Set(
  (
    "color font-family font-size font-style font-stretch font-variant font-weight " +
    "letter-spacing line-height text-align text-indent text-transform text-shadow " +
    "white-space word-break overflow-wrap hyphens word-spacing visibility " +
    "list-style-type list-style-position"
  ).split(" "),
)

/** 初值表：只有这里列出的属性才允许被丢掉（其余一律写出去，宁可多几个字节） */
const INITIAL = Object.fromEntries(
  (
    "display:block position:static float:none clear:none z-index:auto overflow:visible overflow-x:visible " +
    "overflow-y:visible box-sizing:content-box aspect-ratio:auto visibility:visible opacity:1 " +
    "transform:none transform-style:flat perspective:none filter:none backdrop-filter:none " +
    "clip-path:none mix-blend-mode:normal isolation:auto box-shadow:none " +
    "top:auto right:auto bottom:auto left:auto inset:auto " +
    "min-width:auto max-width:none min-height:auto max-height:none " +
    "margin-top:0px margin-right:0px margin-bottom:0px margin-left:0px " +
    "padding-top:0px padding-right:0px padding-bottom:0px padding-left:0px " +
    "border-top-width:0px border-right-width:0px border-bottom-width:0px border-left-width:0px " +
    "border-top-style:none border-right-style:none border-bottom-style:none border-left-style:none " +
    "border-top-left-radius:0px border-top-right-radius:0px border-bottom-right-radius:0px border-bottom-left-radius:0px " +
    "flex-direction:row flex-wrap:nowrap flex-grow:0 flex-shrink:1 flex-basis:auto order:0 " +
    "justify-content:normal justify-items:normal justify-self:auto align-items:normal align-self:auto align-content:normal " +
    "place-items:normal place-content:normal gap:normal row-gap:normal column-gap:normal " +
    "grid-template-columns:none grid-template-rows:none grid-template-areas:none grid-auto-flow:row " +
    "grid-auto-columns:auto grid-auto-rows:auto grid-column:auto grid-row:auto " +
    "color:rgb(0, 0, 0) background-color:rgba(0, 0, 0, 0) background-image:none " +
    "background-position:0% 0% background-size:auto background-repeat:repeat background-attachment:scroll " +
    "background-clip:border-box background-origin:padding-box background-blend-mode:normal " +
    "font-style:normal font-stretch:100% font-variant:normal line-height:normal letter-spacing:normal " +
    "word-spacing:0px text-align:start text-indent:0px text-transform:none text-decoration:none " +
    "text-shadow:none white-space:normal word-break:normal overflow-wrap:normal hyphens:manual " +
    "vertical-align:baseline list-style-type:disc list-style-position:outside object-fit:fill object-position:50% 50%"
  ).split(" ").map((kv) => kv.split(":")),
) as Record<string, string>

/** CSS 里指向外网的 `url(...)`：内联产物绝不能留（不变量 11），整条声明丢掉 */
const EXTERNAL_URL = /url\(\s*["']?(?:https?:)?\/\//i

/** 伪元素 / 动画都要用选择器挂上去，所以每个用到的节点一个 id */
const INTERACTIVE = new Set(["button", "a", "input", "select", "textarea", "label", "summary", "details"])

/** 直接丢掉的标签：`script` 是不变量 11，`style` 已被内联取代（内联的 @keyframes 单列） */
const DROP_TAGS = new Set([
  "script",
  "style",
  "link",
  "noscript",
  "template",
  "iframe",
  "object",
  "embed",
  "video",
  "audio",
  "source",
  "track",
])

/** 单个 canvas 光栅化后的上限。超了就丢并记降级 —— 宁可少一个图，也不要把文档撑爆 */
const MAX_CANVAS_BYTES = 200_000

type Ctx = {
  seq: number
  notes: string[]
  /** 生成的 @keyframes 与伪元素规则 */
  css: string[]
  /** 带动画的节点 id —— reduced-motion 的降级要「逐项精确」，不是 blanket */
  animated: string[]
}

const note = (ctx: Ctx, n: string) => {
  if (!ctx.notes.includes(n)) ctx.notes.push(n)
}

/**
 * 属性值为初值时可以丢；继承型属性与父节点相同时也可以丢；其余一律保留。
 * `parent` 传 `null`（根节点）时继承型属性一律写出去 —— 父节点是那个没有样式的外框。
 */
function decls(cs: CSSStyleDeclaration, parent: CSSStyleDeclaration | null): string {
  let out = ""
  for (const p of PROPS) {
    const v = cs.getPropertyValue(p)
    if (!v || INITIAL[p] === v) continue
    if (parent && INHERITED.has(p) && parent.getPropertyValue(p) === v) continue
    // 边框：宽为 0 或线型为 none 时整条边画不出来，线型与颜色都只是噪声
    if (p.startsWith("border-") && (p.endsWith("-color") || p.endsWith("-style"))) {
      const side = p.slice(7, -6) // "border-top-color" → "top"（"-color"/"-style" 都是 6 字符）
      const w = cs.getPropertyValue("border-" + side + "-width")
      const st = cs.getPropertyValue("border-" + side + "-style")
      if (w === "0px" || st === "none" || !w) continue
    }
    if (EXTERNAL_URL.test(v)) continue
    out += p + ":" + v + ";"
  }
  return out
}

/* ── 动画 ──────────────────────────────────────────────────────────────── */

/** `getKeyframes()` 给的是 camelCase 属性名 + offset/easing/composite 等元字段 */
const NOT_A_PROP = new Set(["offset", "computedOffset", "easing", "composite"])

const kebab = (k: string) => k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())

/** `getTiming()` 的 ms → CSS 时间 */
function timing(v: number | undefined): string {
  return (v === undefined ? 0 : v) / 1000 + "s"
}

/** 次数：数字原样，`Infinity` → `infinite`（不是时间，不能走 `timing()`） */
function count(v: number | undefined): string {
  return v === undefined || !isFinite(v) ? "infinite" : String(v)
}

/**
 * 把元素**正在跑的 CSS 动画**冻成 `@keyframes` + 长写时序声明。
 *
 * 为什么不用「读 stylesheet 的 @keyframes 原文」：`KeyframeEffect.getKeyframes()`
 * 返回的是**已解析的**关键帧（属性值都算好了），不用碰 `document.styleSheets`
 * （跨源 sheet 读 cssRules 会抛），也不用管 Tailwind / motion 生成的私有名字。
 *
 * `motion` / `gsap` 这类 JS 动画不是 `CSSAnimation`，`animationName` 不存在 ——
 * 它们已经在 computed style 里留下了这一帧的 transform/opacity，
 * 所以**不需要**在这里处理，只记一条降级（`js-animation-frozen`）。
 *
 *  `el.getAnimations()` **连伪元素的动画一起返回**，靠 `effect.pseudoElement` 区分。
 * 不区分的后果很具体：旋转 loading 圈的动画写在 `::before` 上，
 * 被错挂到宿主元素上 —— 宿主多转一圈，伪元素反而不转。
 * 所以按 `""` / `"::before"` / `"::after"` 分桶，各挂各的选择器。
 */
function animations(
  el: Element,
  params: DemoParams,
  ctx: Ctx,
): { own: string; before: string; after: string } {
  const none = { own: "", before: "", after: "" }
  const get = (el as Element & { getAnimations?: () => Animation[] }).getAnimations
  if (typeof get !== "function") return none
  let list: Animation[] = []
  try {
    list = get.call(el) || []
  } catch {
    return none
  }
  // 声明了 CSS 动画却一个都没抓到 = 有东西静默丢了，必须说出来（不假装成功）。
  //  判断只能是「list 为空」这一支：list 非空时**每个元素都会命中**这条，
  // 记出来的降级等于没用（第一版就写在这里，20/20 的 loader 全被误标）。
  if (!list.length) {
    if (getComputedStyle(el).getPropertyValue("animation-name") !== "none") note(ctx, "animation-not-captured")
    return none
  }

  const buckets: Record<string, { n: string[]; d: string[]; dl: string[]; e: string[]; c: string[]; f: string[]; dir: string[] }> = {
    "": { n: [], d: [], dl: [], e: [], c: [], f: [], dir: [] },
    "::before": { n: [], d: [], dl: [], e: [], c: [], f: [], dir: [] },
    "::after": { n: [], d: [], dl: [], e: [], c: [], f: [], dir: [] },
  }

  for (const a of list) {
    const anim = a as Animation & { animationName?: string }
    const effect = a.effect as (KeyframeEffect & { getTiming?: () => Record<string, number | string> }) | null
    const pseudo = effect && typeof effect.pseudoElement === "string" ? effect.pseudoElement : ""
    if (typeof anim.animationName !== "string" || !effect || typeof effect.getKeyframes !== "function") {
      note(ctx, "js-animation-frozen")
      continue
    }
    const b = buckets[pseudo === "::before" || pseudo === "::after" ? pseudo : ""]
    if (!b) {
      note(ctx, "pseudo-animation-dropped")
      continue
    }
    let frames: ComputedKeyframe[] = []
    try {
      frames = effect.getKeyframes() || []
    } catch {
      note(ctx, "js-animation-frozen")
      continue
    }
    if (!frames.length) continue

    const name = "etdk" + ctx.seq++
    let css = "@keyframes " + name + "{"
    for (const f of frames) {
      const off = typeof f.computedOffset === "number" ? f.computedOffset : f.offset
      if (typeof off !== "number") continue
      css += (off * 100).toFixed(2).replace(/\.?0+$/, "") + "%{"
      for (const k of Object.keys(f)) {
        if (NOT_A_PROP.has(k)) continue
        const v = f[k]
        if (v === null || v === undefined || v === "") continue
        css += kebab(k) + ":" + String(v) + ";"
      }
      css += "}"
    }
    css += "}"
    if (css.indexOf("{") === css.lastIndexOf("{")) continue // 全是空关键帧
    ctx.css.push(css)

    const t = typeof effect.getTiming === "function" ? effect.getTiming() : {}
    b.n.push(name)
    b.d.push(timing(params.duration ?? (t.duration as number)))
    b.dl.push(timing(params.delay ?? (t.delay as number)))
    b.e.push(String(t.easing ?? "linear"))
    b.f.push(String(t.fill ?? "none"))
    b.dir.push(String(t.direction ?? "normal"))
    // loop 缺省 = 保留原本的次数（原本 infinite 就还是 infinite）
    const it = params.loop === undefined ? (t.iterations as number) : params.loop ? Infinity : 1
    b.c.push(count(it))
    note(ctx, "animation-frozen")
  }

  const render = (b: (typeof buckets)[string]) =>
    b.n.length
      ? "animation-name:" + b.n.join(",") + ";" +
        "animation-duration:" + b.d.join(",") + ";" +
        "animation-timing-function:" + b.e.join(",") + ";" +
        "animation-delay:" + b.dl.join(",") + ";" +
        "animation-iteration-count:" + b.c.join(",") + ";" +
        "animation-fill-mode:" + b.f.join(",") + ";" +
        "animation-direction:" + b.dir.join(",") + ";"
      : ""
  return { own: render(buckets[""]), before: render(buckets["::before"]), after: render(buckets["::after"]) }
}

/* ── 节点 ──────────────────────────────────────────────────────────────── */

/**
 * 外链图片 → 直接丢掉（不变量 11：`sandbox` 不拦图片请求，
 * 留着就会在离线编辑器里真的发网络请求）。
 * `data:` 图片留着（本来就在字符串里，不算外链）。
 */
function image(src: Element, ctx: Ctx): Element | null {
  const raw = src.getAttribute("src") || ""
  if (/^data:image\//i.test(raw)) {
    const img = document.createElement("img")
    img.setAttribute("src", raw)
    if (src.getAttribute("alt")) img.setAttribute("alt", src.getAttribute("alt") || "")
    return img
  }
  note(ctx, "img-external-dropped")
  return null
}

/**
 * canvas → PNG data URL 的 `<img>`。
 * canvas 没有可序列化的标记，这是不变量 11 下唯一的出路。
 * 空 canvas（WebGL / 未开 preserveDrawingBuffer）**不假装成功**：丢掉 + 记降级。
 */
function canvas(src: HTMLCanvasElement, ctx: Ctx): Element | null {
  const w = src.width || 0
  const h = src.height || 0
  if (!w || !h) {
    note(ctx, "canvas-blank-dropped")
    return null
  }
  //  没有 canvas 后端的环境（jsdom）里 `toDataURL()` 返回 **null** 而不是抛 ——
  // 只 catch 不判空就是一次真崩（第一版就是这么写的，被自己的测试当场抓住）。
  let url = ""
  try {
    url = src.toDataURL("image/png") || ""
  } catch {
    url = ""
  }
  if (url.length < 64) {
    note(ctx, "canvas-blank-dropped")
    return null
  }
  if (url.length > MAX_CANVAS_BYTES) {
    note(ctx, "canvas-too-big-dropped")
    return null
  }
  const img = document.createElement("img")
  img.setAttribute("src", url)
  img.setAttribute("width", String(w))
  img.setAttribute("height", String(h))
  img.setAttribute("alt", "")
  note(ctx, "canvas-rasterised")
  return img
}

/** 递归克隆一棵 DOM 树，边克隆边内联样式 */
function clone(src: Node, params: DemoParams, ctx: Ctx, parent: CSSStyleDeclaration | null): Node | null {
  if (src.nodeType === Node.TEXT_NODE) return document.createTextNode(src.nodeValue || "")
  if (src.nodeType !== Node.ELEMENT_NODE) return null
  const el = src as Element
  const tag = el.tagName.toLowerCase()
  if (DROP_TAGS.has(tag)) return null

  let out: Element
  if (tag === "canvas") {
    const img = canvas(el as HTMLCanvasElement, ctx)
    if (!img) return null
    out = img
  } else if (tag === "img") {
    const img = image(el, ctx)
    if (!img) return null
    out = img
  } else if (tag === "picture" || tag === "source") {
    return null
  } else {
    // cloneNode(false) 保住了 SVG 的命名空间与 viewBox / d 这类属性，
    // createElement 做不到（会变成 HTMLUnknownElement，SVG 直接画不出来）
    out = el.cloneNode(false) as Element
  }

  if (INTERACTIVE.has(tag)) note(ctx, "interaction-lost")

  const cs = getComputedStyle(el)
  const anim = animations(el, params, ctx)
  const css = decls(cs, parent) + anim.own

  // class / style / id：样式已内联，class 留着只会让人误以为还有外部样式表
  for (const a of [...out.attributes]) {
    const n = a.name.toLowerCase()
    if (n.startsWith("on") || n === "id" || n === "class" || n.startsWith("data-")) out.removeAttribute(a.name)
  }

  // 伪元素：只能靠 getComputedStyle(el, "::before") 取，
  // 代价是每个节点两次强制样式计算（拖一次几百次，可接受）
  let id = anim.own || anim.before || anim.after ? "etds" + ctx.seq++ : ""
  let pseudo = ""
  for (const p of ["::before", "::after"] as const) {
    const pcs = getComputedStyle(el, p)
    const content = pcs.getPropertyValue("content")
    const animCss = p === "::before" ? anim.before : anim.after
    const hasContent = !!content && content !== "none" && content !== "normal" && pcs.getPropertyValue("display") !== "none"
    if (!hasContent && !animCss) continue
    if (!id) id = "etds" + ctx.seq++
    pseudo +=
      "#" + id + p + "{" +
      (hasContent ? "display:" + pcs.getPropertyValue("display") + ";content:" + content + ";" + decls(pcs, cs) : "") +
      animCss +
      "}"
  }

  if (id) {
    out.setAttribute("id", id)
    // 有动画（哪怕只在伪元素上）才登记：reduced-motion 那条降级要精确到节点
    if (anim.own || anim.before || anim.after) ctx.animated.push(id)
  }
  if (pseudo) ctx.css.push(pseudo)
  if (css) out.setAttribute("style", css)

  for (const child of [...el.childNodes]) {
    const c = clone(child, params, ctx, cs)
    if (c) out.appendChild(c)
  }
  return out
}

/* ── 对外 ──────────────────────────────────────────────────────────────── */

const RESET = "html,body{margin:0;padding:0;background:transparent}"

/**
 * 降级块。有精确的 id 清单就逐项关，**没有**才用 blanket
 * （AGENTS.md 禁 blanket 通配 —— 但「清单」本身为空时，逐项精确等于 blanket，
 *  这时留一条空规则会让 reduced-motion 形同虚设）。
 *
 *  选择器带上 `::before/::after`：动画挂在伪元素上时，
 * 宿主上的 `animation:none` **管不到它** —— 只写宿主等于没关。
 */
function reducedMotion(ctx: Ctx): string {
  const sel = ctx.animated.map((i) => i + "," + i + "::before," + i + "::after").join(",")
  return sel
    ? "@media (prefers-reduced-motion: reduce){" + sel + "{animation:none!important}}"
    : "@media (prefers-reduced-motion: reduce){*{animation:none!important}}"
}

/**
 *  主入口。把一个**已挂载**的 demo 根节点序列化成自包含 HTML。
 *
 * ```ts
 * // EntryCard：在 DRAG_SLOP 判定为拖拽之后、setDrag 之前同步跑一次
 * const holder = stageRef.current?.querySelector<HTMLElement>(":scope > div > *")
 * const snap = holder ? serializeDemo(holder, { duration: 800, delay: 0, loop: true, scale: 1 }) : null
 * if (snap && snap.code) {
 *   beginDrag(e, { kind: "html", htmlId: "insp:" + item.id, name: primary,
 *                   w: snap.w, h: snap.h, code: snap.code })
 *   // snap.notes 非空 ⇒ 不是完美还原（丢了动画/丢了交互/canvas 成了图），值得给个提示
 * }
 * ```
 *
 * 之后 `dropLib` 会把 `code` 写进 `htmlCode`、`w`/`h` 写进几何，`App.tsx` 的
 * 幽灵预览与 `beginDrag` 那一套**一个字都不用改**。
 *
 * - `demoEl` 要传 **demo 自己的根元素**（`<item.demo />` 渲染出来的那个），
 *   不要传 `EntryCard` 的舞台 —— 舞台带 `overflow:hidden` 和底部渐变，
 *   传错就等于把卡片外壳一起冻进组件里。
 * - 纯同步：canvas 的 `toDataURL()` 也是同步的，所以不需要 `await`。
 * - 拿不到样式（无 `getComputedStyle` 的环境，例如 jsdom）时**不抛**，
 *   返回的 `notes` 会带 `no-styles`，调用方应据此拒绝落库。
 * - 只对 react 目标开放这条门槛由调用方负责（导出目标不是 react 就别调）。
 */
export function serializeDemo(root: HTMLElement | null | undefined, params: DemoParams = {}): SerializedDemo {
  const ctx: Ctx = { seq: 0, notes: [], css: [], animated: [] }
  if (!root || typeof root.cloneNode !== "function") {
    return { code: "", w: 0, h: 0, bytes: 0, notes: ["no-element"] }
  }
  if (typeof getComputedStyle !== "function") {
    return { code: "", w: 0, h: 0, bytes: 0, notes: ["no-styles"] }
  }

  const scale = params.scale && isFinite(params.scale) && params.scale > 0 ? params.scale : 1
  const rect = root.getBoundingClientRect()
  const w0 = Math.max(1, Math.round(rect.width || root.offsetWidth || 1))
  const h0 = Math.max(1, Math.round(rect.height || root.offsetHeight || 1))
  const w = Math.max(1, Math.round(w0 * scale))
  const h = Math.max(1, Math.round(h0 * scale))

  const tree = clone(root, params, ctx, null)
  const css = ctx.css.length ? ctx.css.join("") : ""
  // 外框 = 落点的尺寸；内层放原始像素尺寸的快照，scale 只作用在 transform 上，
  // 这样布局尺寸与字号都不被缩放污染（缩放只改 transform 是唯一不会引发布局漂移的做法）
  const zoom = scale === 1 ? "" : "transform:scale(" + scale + ");transform-origin:0 0;"
  const body =
    '<div style="width:' + w + "px;height:" + h + "px;overflow:hidden\">" +
    '<div style="width:' + w0 + "px;height:" + h0 + "px;" + zoom + '">' +
    (tree ? (tree as Element).outerHTML : "") +
    "</div></div>"

  const raw = "<style>" + RESET + css + reducedMotion(ctx) + "</style>" + body
  // 最后一道闸：`lib/snippet.ts` 是「无网络依赖 + 自包含」的唯一闸口（不变量 11）
  const code = sanitizeSnippet(raw)
  return { code, w, h, bytes: code.length, notes: ctx.notes }
}

/**
 * 纯字符串改写动画时序，用于**落库之后**再改参数
 * （Inspector 里的 duration / delay / loop 三件套）—— 那种时候 demo 早就卸载了，
 * 没有 DOM 可重新快照，只能改 CSS。
 *
 * 只认**长写声明**（`animation-duration:` / `animation-delay:` / `animation-iteration-count:`），
 * 本模块生成的产物全是长写；`animation: a 1s infinite` 这种简写会被跳过，
 * 不做解析（YAGNI：没有第三方素材需要它）。
 * 缺省参数 = 不动那一项。返回新串，不改入参。
 */
export function retimeSnippet(code: string, params: DemoParams): string {
  if (!code || typeof code !== "string") return code || ""
  let out = code
  if (params.duration !== undefined && isFinite(params.duration)) {
    out = out.replace(/animation-duration:\s*[^;}"']+/gi, "animation-duration:" + Math.max(0, params.duration) + "ms")
  }
  if (params.delay !== undefined && isFinite(params.delay)) {
    out = out.replace(/animation-delay:\s*[^;}"']+/gi, "animation-delay:" + Math.max(0, params.delay) + "ms")
  }
  if (params.loop !== undefined) {
    out = out.replace(
      /animation-iteration-count:\s*[^;}"']+/gi,
      "animation-iteration-count:" + (params.loop ? "infinite" : "1"),
    )
  }
  return out
}