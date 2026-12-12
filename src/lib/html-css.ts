/**
 * HTML 导出的样式表 —— 47 个 kind 的视觉语言。**纯函数、零 React。**
 *
 * ── 关于 `?raw` 这条缝（唯一一处，且刻意收窄）──
 * 布局与配色**完全不依赖** `?raw`：`ecCss()` 是纯 TS，任何环境下产出逐字节相同。
 * 只有 `@keyframes` 动画块来自 `styles.css?raw`（keyframes 的单一真相在 CSS 里，
 * 不复制一份到 TS 就是两份真相）。vitest 默认不处理 `?raw`，在测试里拿到空串，
 * 于是测试中的导出结果**不含动画关键帧** —— 这是刻意的：
 * 关键帧的有无不影响版式，测试要守住的是版式。
 * 抠取逻辑本身由 `keyframesFrom()` 的单测覆盖（直接喂真 CSS 文本）。
 *
 * ── 为什么需要这个文件（一个长期存在的真 bug）──
 * `exportHTML` 过去是这样出页面的：
 *   1. `import appCss from "./styles.css?raw"` —— 把**整个编辑器外壳样式表（61KB）**塞进每个导出页，
 *      而那份 CSS 里 `.ec-*` 规则数是 **0**（编辑器用的是 `.etd-*`）；
 *   2. 内联样式只写 `left/top/width/height/border-radius`，**没有任何规则把组件绝对定位**。
 *
 * 结果：导出的 HTML 里所有组件按文档流竖排成一摞，`left/top` 被浏览器直接忽略。
 * 60 套网页模板的坐标数据（那是模板里唯一值钱的东西）全部失效，
 * 灵感库缩略图就是一堆无样式的文字框 —— 这就是「与原网站模板严重不符、不美观」的真实原因。
 *
 * ── 三个设计决定 ──
 * 1. **绝对定位写在这里，不写在调用方**：`.ec-screen>*{position:absolute}`。
 *    内联样式继续只管坐标与尺寸，两者职责不重叠（也就不会互相覆盖）。
 * 2. **颜色全部来自 `paletteFor(doc.m3)`**：过去导出**完全忽略调色板**，
 *    所以 6 个预设、75 个品牌、4 套皮肤在导出结果里一个都看不出来。
 *    现在用 CSS 变量把 21 个 M3 令牌喂给各 kind 的规则。
 * 3. **字号由调用方按组件高度内联算**（与画布 `node.tsx` 的 `max(12, min(30, round(h*0.42)))` 同源），
 *    本文件只管「这个 kind 该多粗、什么颜色、什么底、怎么对齐」。
 *    这样同一份 CSS 能同时服务 44px 的手机按钮和 1280px 的桌面 hero。
 *
 * 与 `skins.ts` 同一套纪律：**只用 transform/filter/opacity 做动效，布局位移一律不用**；
 * 圆角一律走 `--r-*` 变量，不写死数值。
 */
import { fontFor, paletteFor } from "./palette"
import { scaleR } from "../material"
import type { Doc } from "../types"

/** 从任意 CSS 文本里抠出指定名字的 `@keyframes` 块（纯函数，可单测）。 */
export function keyframesFrom(css: string, names: readonly string[]): string {
  if (!css) return ""
  const want = new Set(names.filter(Boolean))
  const out: string[] = []
  // 匹配 @keyframes name{ ... } —— 深度计数找配对的 `}`，不用正则嵌套（CSS 里没有嵌套语法）
  const re = /@keyframes\s+([A-Za-z0-9_-]+)\s*\{/g
  let m: RegExpExecArray | null
  while ((m = re.exec(css))) {
    const name = m[1]
    if (!want.has(name)) continue
    let depth = 1
    let i = m.index + m[0].length
    for (; i < css.length && depth > 0; i++) {
      const ch = css[i]
      if (ch === "{") depth++
      else if (ch === "}") depth--
    }
    out.push(css.slice(m.index, i))
    want.delete(name)
    if (want.size === 0) break
  }
  return out.join("\n")
}

/**
 * 一份完整的导出样式表。
 *
 * @param doc    决定调色板 / 字体栈 / 圆角刻度
 * @param keyframes 已经在别处抠好的 `@keyframes` 文本（通常是空串）
 */
export function ecCss(doc: Doc, keyframes = ""): string {
  const m = doc.m3
  const p = paletteFor(m)
  const fam = fontFor(m)
  // 与画布一致：方形刻度把圆角整体收紧，全圆刻度放到头
  const rBase = scaleR(16, m.shape)
  const v = [
    "--p:" + p.primary,
    "--onp:" + p.onPrimary,
    "--pc:" + p.primaryContainer,
    "--onpc:" + p.onPrimaryContainer,
    "--sc:" + p.secondaryContainer,
    "--onsc:" + p.onSecondaryContainer,
    "--tc:" + p.tertiaryContainer,
    "--ontc:" + p.tertiaryContainer,
    "--surf:" + p.surface,
    "--scl:" + p.surfaceContainerLow,
    "--scc:" + p.surfaceContainer,
    "--sch:" + p.surfaceContainerHigh,
    "--schh:" + p.surfaceContainerHighest,
    "--ons:" + p.onSurface,
    "--onsv:" + p.onSurfaceVariant,
    "--ol:" + p.outline,
    "--olv:" + p.outlineVariant,
    "--inv:" + p.inverseSurface,
    "--oninv:" + p.inverseOnSurface,
    "--err:" + p.error,
    "--onerr:" + p.onError,
    "--r:" + rBase + "px",
    "--r-sm:" + scaleR(6, m.shape) + "px",
    "--r-lg:" + scaleR(20, m.shape) + "px",
    "--r-pill:999px",
  ].join(";")

  return [
    ".ec-screen{" + v + ";position:relative;overflow:hidden;flex-shrink:0;font-family:" + fam + ";color:var(--ons);line-height:1.45;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}",
    //  定位单一真相：所有组件绝对定位到 .ec-screen。
    //   过去这条规则压根不存在，于是 left/top 全部失效、组件竖排。
    //  默认居中：与画布 `node.tsx` 的 `base`（alignItems/justifyContent: center）一致。
    //   漏掉这一条的后果是 box 里的文字贴左上角、chip 组的药丸被拉满高度。
    //  必须排除 script：`.ec-screen > *` 会覆盖 UA 样式表里 `script{display:none}`，
    //   于是 <script> 的源码会被当正文渲染出来（作者用 html 组件塞进来的脚本也会中招）。
    ".ec-screen>*:not(script){position:absolute;box-sizing:border-box;margin:0;overflow:hidden;display:flex;align-items:center;justify-content:center}",
    ".ec-screen>script{display:none}",
    ".ec-screen *,.ec-screen *::before,.ec-screen *::after{box-sizing:border-box}",
    ".ec-screen p,.ec-screen h1,.ec-screen h2,.ec-screen h3,.ec-screen h4,.ec-screen ul,.ec-screen li{margin:0;padding:0;list-style:none;font:inherit;color:inherit}",
    // 单行文字统一裁切；多行正文走 .ec-wrap
    ".ec-t{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:100%}",
    ".ec-wrap{display:block;overflow:hidden;word-break:break-word}",
    // 子项默认继承颜色并去掉下划线：`.ec-i` 是 <a>，不重置就是浏览器默认的蓝+下划线
    ".ec-screen a.ec-i,.ec-screen .ec-i{color:inherit;text-decoration:none}",

    // ── 按钮族 ───────────────────────────────────────────────
    ".ec-button{align-items:center;justify-content:center;border:1px solid var(--ol);color:var(--p);background:transparent;font-weight:600}",
    ".ec-primary{align-items:center;justify-content:center;background:var(--p);color:var(--onp);font-weight:700;letter-spacing:.01em}",
    ".ec-ghost{align-items:center;justify-content:center;background:var(--sc);color:var(--onsc);font-weight:600}",
    ".ec-iconbtn{align-items:center;justify-content:center;border-radius:var(--r-pill);border:1px solid var(--olv);color:var(--onsv);font-weight:400}",
    ".ec-fab{align-items:center;justify-content:center;border-radius:var(--r-pill);background:var(--pc);color:var(--onpc);font-weight:700}",
    ".ec-extfab{align-items:center;padding:0 20px;border-radius:var(--r-lg);background:var(--pc);color:var(--onpc);font-weight:700;gap:8px}",
    ".ec-splitbtn{align-items:center;padding-left:20px;background:var(--p);color:var(--onp);font-weight:700}",
    ".ec-splitbtn::after{content:\"\";align-self:stretch;width:1px;margin:10px 14px 10px 0;background:color-mix(in srgb,var(--onp) 34%,transparent)}",
    ".ec-splitbtn::before{order:9;content:\"\";width:0;height:0;margin-right:20px;border:5px solid transparent;border-top-color:var(--onp);transform:translateY(2px)}",
    ".ec-fabmenu{flex-direction:column;gap:8px;padding:10px;background:var(--scl);border-radius:var(--r-lg);box-shadow:0 6px 20px rgba(0,0,0,.14)}",
    ".ec-chip{align-items:center;padding:0 14px;border-radius:var(--r-pill);background:var(--sch);color:var(--onsv);font-weight:600;border:1px solid transparent}",
    ".ec-badge{align-items:center;justify-content:center;padding:0 10px;border-radius:var(--r-pill);background:var(--err);color:var(--onerr);font-weight:700;letter-spacing:.04em}",
    // 标签组：外层是低一档的底 + 描边，内层是药丸，**首项为选中态**（与画布一致）
    ".ec-chipgroup{align-items:center;gap:8px;padding:0 10px;background:var(--scl);border:1px solid var(--olv);border-radius:var(--r-pill)}",
    ".ec-chipgroup .ec-i{padding:4px 12px;border-radius:var(--r-pill);font-weight:500;color:var(--onsv);border:1px solid transparent;white-space:nowrap}",
    ".ec-chipgroup .ec-i.is-on{background:var(--sc);color:var(--onsc);font-weight:700;border-color:transparent}",

    // ── 导航族 ───────────────────────────────────────────────
    ".ec-navbar{align-items:center;gap:26px;padding:0 4px;color:var(--onsv)}",
    ".ec-navbar .ec-i{color:inherit;text-decoration:none;font-weight:500;white-space:nowrap}",
    ".ec-navbar .ec-i:first-child{color:var(--p);font-weight:800}",
    ".ec-navrail{flex-direction:column;gap:6px;padding:12px 8px;background:var(--scl);border-radius:var(--r-lg);align-items:stretch}",
    ".ec-navrail .ec-i{padding:10px 8px;border-radius:var(--r);color:var(--onsv);text-decoration:none;text-align:center;font-weight:600}",
    ".ec-navrail .ec-i:first-child{background:var(--pc);color:var(--onpc)}",
    ".ec-appbar{align-items:center;padding:0 24px;font-weight:800;letter-spacing:-.01em;background:var(--surf)}",
    ".ec-appbar::after{content:\"\";position:absolute;left:0;right:0;bottom:0;height:1px;background:var(--olv)}",
    ".ec-tabs{align-items:stretch;gap:4px;border-bottom:1px solid var(--olv)}",
    ".ec-tabs .ec-i{padding:0 18px;display:flex;align-items:center;color:var(--onsv);text-decoration:none;font-weight:600;border-bottom:3px solid transparent}",
    ".ec-tabs .ec-i:first-child{color:var(--p);border-bottom-color:var(--p)}",
    ".ec-ftoolbar{align-items:center;gap:4px;padding:6px;background:var(--scc);border-radius:var(--r-lg)}",
    ".ec-ftoolbar .ec-i{width:44px;height:100%;display:flex;align-items:center;justify-content:center;border-radius:var(--r);color:var(--onsv);text-decoration:none}",
    ".ec-search{align-items:center;gap:10px;padding:0 16px;border-radius:var(--r-pill);background:var(--sch);color:var(--onsv)}",
    ".ec-search::before{content:\"\";flex:0 0 auto;width:14px;height:14px;border:2px solid currentColor;border-radius:50%;opacity:.65}",
    ".ec-tabbar{align-items:stretch;justify-content:space-around;padding:6px 4px;background:var(--surf)}",
    ".ec-tabbar::before{content:\"\";position:absolute;left:0;right:0;top:0;height:1px;background:var(--olv)}",
    ".ec-tabbar .ec-i{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:var(--onsv);text-decoration:none;font-weight:600}",
    ".ec-tabbar .ec-i:first-child{color:var(--p)}",
    ".ec-tabbar .ec-i::before{content:\"\";width:18px;height:18px;border-radius:var(--r-pill);background:currentColor;opacity:.22}",

    // ── 表单族 ───────────────────────────────────────────────
    ".ec-input{align-items:center;padding:0 16px;background:var(--sch);color:var(--onsv);border-radius:var(--r);border:1px solid transparent}",
    ".ec-switch{align-items:center;padding:0 3px;border-radius:var(--r-pill);background:var(--ol)}",
    ".ec-switch::before{content:\"\";width:26px;height:26px;border-radius:var(--r-pill);background:var(--surf);box-shadow:0 1px 3px rgba(0,0,0,.3)}",
    // on 态由调用方加 .on 类（读 CanvasComp.on），不用 JS —— 静态导出也要看得懂
    ".ec-switch.on{background:var(--p)}.ec-switch.on::before{margin-left:auto;background:var(--onp)}",
    ".ec-check{align-items:center;gap:10px;color:var(--ons);font-weight:500}",
    ".ec-check::before{content:\"\";flex:0 0 auto;width:20px;height:20px;border-radius:var(--r-sm);border:2px solid var(--ol)}",
    ".ec-check.on::before{background:var(--p);border-color:var(--p)}",
    ".ec-check.on::after{content:\"\";flex:0 0 auto;width:11px;height:6px;margin-left:-30px;border:2px solid var(--onp);border-top:0;border-right:0;transform:rotate(-45deg) translate(1px,-2px)}",
    ".ec-radio{align-items:center;gap:10px;color:var(--ons);font-weight:500}",
    ".ec-radio::before{content:\"\";flex:0 0 auto;width:20px;height:20px;border-radius:50%;border:2px solid var(--ol)}",
    ".ec-radio.on::before{border-color:var(--p)}",
    ".ec-radio.on::after{content:\"\";flex:0 0 auto;width:10px;height:10px;margin-left:-30px;border-radius:50%;background:var(--p)}",
    ".ec-slider{align-items:center}",
    ".ec-slider::before{content:\"\";position:absolute;left:0;right:0;height:6px;border-radius:var(--r-pill);background:var(--sc)}",
    ".ec-slider::after{content:\"\";position:absolute;left:0;width:58%;height:6px;border-radius:var(--r-pill);background:var(--p)}",
    ".ec-slider .ec-dot{position:absolute;left:58%;width:18px;height:18px;margin-left:-9px;border-radius:50%;background:var(--p);box-shadow:0 1px 4px rgba(0,0,0,.3)}",
    ".ec-dropdown{align-items:center;justify-content:space-between;padding:0 16px;background:var(--sch);color:var(--ons);border-radius:var(--r);border:1px solid var(--olv);font-weight:600}",
    ".ec-dropdown::after{content:\"\";flex:0 0 auto;width:0;height:0;margin-left:10px;border:5px solid transparent;border-top-color:var(--onsv);transform:translateY(3px)}",

    // ── 内容族 ───────────────────────────────────────────────
    //  下面每一条的**默认底色都必须与 `node.tsx` 逐个对齐**。
    //   对不齐的后果很具体：`.ec-box` 曾经写成 `background:transparent`，
    //   而画布上 `box` 无 style 覆盖时是 `surfaceContainerHigh` ——
    //   于是 60 套模板里 241 个 box 在导出/缩略图里成了「裸文字浮在页面上」，
    //   看起来就是「组件样式缺失」。canvas 默认底色速查：
    //   box=surfaceContainerHigh · card=surfaceContainerHighest · list=surfaceContainerLow
    //   dialog=surfaceContainerHigh · cover=primaryContainer · bg=surface
    // card 与画布同构：顶部一块媒体区（46% 高）+ 主标题 + 说明。
    // 少了媒体区，一个 260×148 的卡片就是一块空白板，文字孤零零飘在中间。
    ".ec-card{flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:6px;padding:16px;background:var(--schh);border-radius:var(--r-lg);border:1px solid var(--olv)}",
    ".ec-card::before{content:\"\";width:100%;height:46%;flex:0 0 auto;border-radius:var(--r);background:var(--pc)}",
    ".ec-card .ec-wrap{font-weight:600}",
    ".ec-list{flex-direction:column;align-items:stretch;justify-content:flex-start;background:var(--scl);border-radius:var(--r-lg);border:1px solid var(--olv)}",
    ".ec-list .ec-i{flex:1 1 auto;display:flex;align-items:center;padding:0 14px;color:var(--ons);text-decoration:none;font-weight:500;border-top:1px solid var(--olv)}",
    ".ec-list .ec-i:first-child{border-top:0}",
    ".ec-text{display:block;align-items:flex-start;justify-content:flex-start;color:var(--onsv);font-weight:400}",
    ".ec-title{display:block;align-items:flex-start;justify-content:flex-start;color:var(--ons);font-weight:800;letter-spacing:-.02em;line-height:1.15}",
    ".ec-dialog{flex-direction:column;justify-content:center;gap:8px;padding:22px;background:var(--sch);border-radius:var(--r-lg);box-shadow:0 10px 34px rgba(0,0,0,.22)}",
    ".ec-snack{align-items:center;padding:0 18px;background:var(--inv);color:var(--oninv);border-radius:var(--r);font-weight:500}",
    ".ec-divider{align-items:center}",
    ".ec-divider::before{content:\"\";width:100%;height:1px;background:var(--olv)}",
    // box 是画布上最常用的「带底面的方块」，绝不能透明
    ".ec-box{background:var(--sch);border-radius:var(--r);border:1px solid var(--olv);font-weight:400;color:var(--onsv)}",
    // 线性进度：轨道 + 右侧百分比标签（与画布 `.etd-linearbar` 同构：标签在右、primary 色）
    ".ec-linearbar{flex-direction:row;align-items:center;gap:12px;padding:0 4px}",
    ".ec-linearbar::before{content:\"\";flex:1 1 auto;height:10px;border-radius:var(--r-pill);background:linear-gradient(90deg,var(--p) 0 var(--ec-pct,62%),var(--schh) var(--ec-pct,62%) 100%)}",
    ".ec-linearbar .ec-t{flex:0 0 auto;min-width:34px;text-align:right;color:var(--p);font-weight:700;font-size:12px}",
    // 环形进度：内联 SVG（与画布同一套 `ringGeometry`，禁止用 transform 转旋转）
    ".ec-circularbar{position:absolute;align-items:center;justify-content:center}",
    ".ec-ring{display:block}",
    ".ec-ring-track{stroke:var(--schh)}",
    ".ec-ring-arc{stroke:var(--p);stroke-linecap:round}",
    ".ec-ring-label{position:absolute;font-size:13px;font-weight:700;color:var(--ons)}",
    ".ec-loader{align-items:center;justify-content:center;border-radius:50%;border:4px solid var(--schh);border-top-color:var(--p);animation:ec-spin 900ms linear infinite}",
    ".ec-avatargroup{align-items:center}",
    // 三个交叠的圆 + 一圈 surface 描边把相邻两个分开（画布上是四个）
    ".ec-avatargroup::before{content:\"\";width:44px;height:44px;border-radius:50%;background:var(--sch);box-shadow:0 0 0 3px var(--surf),26px 0 0 0 var(--sch),26px 0 0 3px var(--surf),52px 0 0 0 var(--sch),52px 0 0 3px var(--surf)}",
    ".ec-dividertext{align-items:center;gap:12px;color:var(--onsv);font-weight:700;letter-spacing:.04em}",
    ".ec-dividertext::before,.ec-dividertext::after{content:\"\";flex:1 1 0;height:1px;background:var(--olv)}",
    ".ec-skeleton{flex-direction:column;gap:9px;padding:14px;background:var(--scl);border-radius:var(--r-lg)}",
    ".ec-skeleton::before,.ec-skeleton::after{content:\"\";height:11px;border-radius:var(--r-pill);background:var(--schh)}",
    ".ec-skeleton::before{width:62%}.ec-skeleton::after{width:88%}",

    // ── 图像族：无 src 时给「有意为之」的占位，**不写字** ──
    ".ec-avatar{align-items:center;justify-content:center;border-radius:50%;overflow:hidden;background:var(--sch);color:var(--onsv);font-weight:700}",
    // cover 的默认底色是 primaryContainer（与画布一致），不是中性灰 ——
    // 图片占位带一点品牌色，整页才有「这是一套设计」而不是「这是一堆灰块」的感觉。
    // bg 无覆盖时是 surface（画布 node.tsx L365）
    // 用调色板染的柔和斜纹，而不是中性灰 —— 1280×440 的 hero 灰一块太像没加载完
    ".ec-image,.ec-camera,.ec-map{align-items:center;justify-content:center;background:linear-gradient(135deg,var(--sch) 0%,var(--schh) 100%)}",
    //  cover / bg 的默认底色必须排在上面那条共享渐变**之后**：同特异性下后写的赢。
    //   写反了的话 cover 又会退回中性灰渐变，与画布的 primaryContainer 对不齐。
    ".ec-cover{align-items:center;justify-content:center;background:var(--pc)}",
    ".ec-bg{align-items:center;justify-content:center;background:var(--surf)}",
    ".ec-cover::before,.ec-image::before,.ec-camera::before,.ec-bg::before,.ec-map::before{content:\"\";position:absolute;inset:0;background:repeating-linear-gradient(135deg,transparent 0 13px,rgba(255,255,255,.42) 13px 14px);opacity:.5}",
    ".ec-cover::after,.ec-image::after,.ec-camera::after,.ec-bg::after,.ec-map::after{content:\"\";position:absolute;inset:0;box-shadow:inset 0 0 90px rgba(0,0,0,.06)}",
    // 图片没有 src 时不要塞 <img src=""> —— 那是个破图标，比占位还难看
    ".ec-screen img{width:100%;height:100%;object-fit:cover;display:block}",

    // ── 交互反馈（静态导出也该有的层次）─────────────────────
    "a.ec-i,.ec-i[href]{cursor:pointer}",
    ".ec-primary:active,.ec-button:active,.ec-ghost:active,.ec-chip:active{opacity:.82}",
    // 导出页默认不要滚动条：页面高度就是屏幕高度
    ".ec-screen ::-webkit-scrollbar{width:0;height:0}",
    "@media (prefers-reduced-motion:reduce){.ec-loader{animation:none}.ec-primary:active,.ec-button:active,.ec-ghost:active,.ec-chip:active{opacity:1}}",
    "@keyframes ec-spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}",
    keyframes,
  ]
    .filter(Boolean)
    .join("\n")
}
