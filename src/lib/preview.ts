/**
 * 灵感库预览的**两件**事：居中 + 关掉滚动条。
 *
 * ## 1. 居中
 *
 * 3802 条素材各自带 scoped class 与自己的容器布局，其中一部分已经显式定义了
 * `body { display: … }`。所以这里**在作者没有指定 body 布局时**才补居中样式；
 * 作者定过了就不动，避免把人家精心排好的版式改成 flex。
 * 只注入样式，不重组 DOM —— 重排会打断 `height:100%` 的链式布局。
 *
 * ## 2. 关掉滚动条（ 两条路径都要注入，这是本文件唯一有争议的设计）
 *
 * 素材的 iframe 是独立文档，外壳的 `::-webkit-scrollbar { width:6px }`
 * **不穿透**（见 `styles.css` 的全局滚动条规则）。于是素材内部一旦溢出，
 * 出的是**浏览器默认的 15px 粗条** —— 同一个界面里两种粗细差 2.5 倍，
 * 一眼就能看见。更糟的是卡片预览是 `pointer-events:none`（`library.css`），
 * 用户**滚不动也关不掉**，只能看着它杵在那里。
 *
 * 实测两条来源：素材自己写了 `overflow:auto/scroll` 的约 12 条（聊天窗、终端、
 * 横向卡片流…），以及「没写 overflow 但内容超出」的（数量更多）。
 * `src/lib/html-css.ts:247` 的导出器**早就**有 `.ec-screen::-webkit-scrollbar{width:0}`，
 * 素材预览这条路径缺了对等处理 —— 是遗漏，不是设计。
 *
 *  为什么滚动条样式不受「作者定过 body 布局就一个字都不动」约束：
 * 居中会**改变版式**，所以必须让路；滚动条只是**视觉**，不动任何布局
 * （`overflow:hidden` 只裁溢出，不影响元素位置与尺寸），
 * 而且缩略图里显示滚动条本来就是错的（那不是能交互的东西）。
 * 所以两条路径都注入，但用**两个独立 style 块**，
 * 让「居中那条走短路、滚动条这条永远走」的意图在代码里一眼可辨。
 *
 * 注意：这只用于**预览**。落到画布上的组件必须原样渲染自己的代码 ——
 * 画布上素材要是能滚就该让它滚（终端、代码块滚起来是对的）。
 */

/** body 是否已经声明了 display（flex/grid/block/绝对定位链） */
const HAS_BODY_DISPLAY = /body\s*\{[^}]*display\s*:/i
/** body 是否已经声明了 margin */
const HAS_BODY_MARGIN = /body\s*\{[^}]*margin\s*:/i

/** 居中：只在作者没定 body 布局时注入 */
const CSS_CENTER = (resetMargin: boolean) =>
  `<style>html,body{height:100%}body{${resetMargin ? "margin:0;" : ""}display:flex;align-items:center;justify-content:center}</style>`

/**
 * 关滚动条：两条路径都注入。
 *
 * `*{scrollbar-width:none}` 走标准属性；`::-webkit-scrollbar` 那行是给
 * Chromium/WebKit 用的（`scrollbar-width` 在旧内核上不生效）。
 * 两条都写是必要的 —— 只写标准属性在 Chromium 上会退化成默认条。
 *
 * 只作用在**预览文档**里，不动素材自己的布局，也不改它的 `htmlCode`，
 * 所以导出产物与落到画布上的组件**逐字节不变**（AGENTS.md：素材预览只影响预览）。
 */
const CSS_NO_SCROLL =
  '<style>*{scrollbar-width:none}::-webkit-scrollbar{width:0;height:0;display:none}</style>'

/** 在 `<head>` 之后插入；没有 `<head>` 就前置 */
const inject = (code: string, css: string) =>
  /<head>/i.test(code) ? code.replace(/<head>/i, (m) => m + css) : css + code

/** 让预览内容水平 + 垂直居中，并隐藏预览窗口里的滚动条；不可用时原样返回 */
export function centerSnippet(code: string): string {
  if (!code) return code
  // 滚动条：永远注入（理由见文件头 §2）
  const noScroll = inject(code, CSS_NO_SCROLL)
  // 居中：作者定过 body 布局就让路
  if (HAS_BODY_DISPLAY.test(code)) return noScroll
  return inject(noScroll, CSS_CENTER(!HAS_BODY_MARGIN.test(code)))
}

/* ============================================================================
 * §3 悬停循环：把一次性动画变成「悬停即从头循环」
 *
 * ## 为什么需要
 * 缩略图 iframe 是**懒挂**的（`LazyFrame` 的 IntersectionObserver），
 * 一挂上 CSS 动画就开始跑，等用户把鼠标移过去时早就播完了 ——
 * 于是「素材是个会动的效果」这件事，在列表里是**看不见**的。
 * 而这批素材里动效占了绝大多数（3802 条里绝大多数是动画而不是静态样式）。
 *
 * ## 为什么要「重挂」而不是「暂停/继续」
 * iframe 被 `sandbox=""` 完全限制：没有脚本，父页面拿不到 `contentWindow`，
 * 也就**无法**调用元素的 `getAnimations()` / `play()` / `currentTime = 0`。
 * 所以「让动画从头再来」在沙箱里唯一的办法就是**换掉 srcDoc，让文档重新解析**。
 * 这也是为什么悬停的实现是「用递增的 key 重挂 iframe」，而不是去驱动它。
 *
 * ## 为什么循环要包在 `prefers-reduced-motion: no-preference` 里
 * AGENTS.md 不变量 12 要求每个素材都自带 `prefers-reduced-motion` 处理，
 * 而这段注入若是无条件的 `!important`，就会**盖掉作者自己的降级** ——
 * 用户开了减弱动效，素材本该停下，我们却强行让它无限循环。
 * 所以循环整块放进 `no-preference` 里：开了减弱动效的用户看到的仍是静止帧。
 *
 *  与 §2 同一条纪律：这只改**预览文档**，不改 `htmlCode` 本身，
 * 所以落到画布上的组件与导出产物**逐字节不变**。
 * ========================================================================== */
const CSS_LOOP =
  '<style>@media (prefers-reduced-motion: no-preference){' +
  "*,*::before,*::after{" +
  "animation-iteration-count:infinite!important;" +
  "animation-play-state:running!important" +
  "}}</style>"

/** 注入「悬停时无限循环」所需的那一条 CSS（幂等可重复调用） */
export function loopCss(): string {
  return CSS_LOOP
}
/**
 * §4 只关滚动条，**不**动布局（不居中）。
 *
 * 为什么单开一个：整页模板 / 品牌模板的预览要**顶对齐**地呈现整页内容，
 * 居中反而会把首屏顶到中间去。但滚动条必须照关 —— 之前 `TplPreview` 走的是
 * `code + loopCss()`，漏掉了 §2 的去滚动条注入，于是全站恰恰是
 * **最需要滚动条的模板预览在出 15px 粗条**（用户报的"有滑动条"就是它）。
 */
export function noScrollSnippet(code: string): string {
  if (!code) return code
  return inject(code, CSS_NO_SCROLL)
}
