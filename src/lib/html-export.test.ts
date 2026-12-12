/**
 * HTML 导出的视觉与交互守卫。
 *
 * 这一整个文件是为了钉死**一轮真实返工**里踩到的坑。每条用例的注释都写明「当初是怎么坏的」，
 * 因为这些坑有一个共同点：**测试全绿、构建通过，只有把产物打开看才会发现**。
 *
 * 最典型的一条：`exportHTML` 曾经把整个编辑器样式表（61KB、`.ec-*` 规则数为 0）内联进每个导出页，
 * 同时**没有任何规则把组件绝对定位** —— 于是 60 套网页模板的坐标数据全部失效，
 * 灵感库缩略图是一摞竖排的无样式文字框，而 52 个黄金指纹全绿。
 */
import { describe, expect, it } from "vitest"
// 仓库没装 @types/node，node 内置模块只在测试里用（惯例见 SettingsPanel.test.tsx）
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"

declare const process: { cwd: () => string }
import { exportHTML } from "../codegen"
import { ecCss, keyframesFrom } from "./html-css"
import {
  buildScreenIndex,
  CHROME_KINDS,
  htmlCompClass,
  htmlCompInner,
  htmlFontSize,
  htmlTag,
  MULTI_KINDS,
} from "./html-comp"
import { KIND_SPECS } from "./spec"
import { clearWebPreviewCache, webSitePreviewHTML, webSiteToPages, wireLinks } from "./web-preview"
import { ALL_WEB_ROWS } from "../templates/web/index"
import { comp, page } from "../test/factory"
import type { Doc, M3Theme, PartKind } from "../types"
import type { WebSite } from "./web-tpl"

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
/**
 * 取某个 kind 的**组件行**（而不是 `<style>` 里的同名 CSS 规则行）。
 * 一开始直接 `split("\n").find(l => l.includes("ec-appbar"))`，结果每次都命中 CSS 规则，
 * 断言看起来像产品坏了，其实是探针写错了 —— 与之前三次把探针缺陷误判成产品缺陷同一类错。
 */
const compLine = (html: string, cls: string): string | undefined =>
  html.split("\n").find((l) => l.includes('class="' + cls + ' ') || l.includes('class="' + cls + '"'))

const DEF_M3: M3Theme = {
  preset: "signal",
  dark: false,
  contrast: "standard",
  shape: "rounded",
  font: "system",
  emphasized: true,
  motion: "standard",
}
const oneDoc = (): Doc =>
  ({ pages: [page({ id: "p", name: "页" })], activePage: "p", theme: "mui", device: "custom", selected: "", m3: DEF_M3 }) as Doc

describe("HTML 导出 · 视觉语言", () => {
  const css = ecCss(oneDoc())

  it("★ 47 个 kind 全部有视觉规则（当初一个都没有）", () => {
    // html / licon / fxbg 是作者贴入的外部内容，原样嵌入、绝不加材质层（AGENTS.md 硬约束），本就不该有规则
    const EXTERNAL = new Set(["html", "licon", "fxbg"])
    const missing = KIND_SPECS.filter(
      (s) =>
        !EXTERNAL.has(s.kind) &&
        !css.includes(".ec-" + s.kind + "{") &&
        !css.includes(".ec-" + s.kind + ",") &&
        !css.includes(".ec-" + s.kind + ":") &&
        !css.includes(".ec-" + s.kind + " ") &&
        !css.includes("." + s.kind + " .ec-"),
    )
    expect(missing.map((s) => s.kind)).toEqual([])
  })

  it("★ 组件绝对定位（当初 left/top 全被浏览器忽略，组件竖排成一摞）", () => {
    expect(css).toContain(".ec-screen>*:not(script){position:absolute")
    expect(css).toContain(".ec-screen>script{display:none}")
  })

  it("★ 不覆盖 <script> 的 display:none（覆盖后脚本源码会被当正文渲染）", () => {
    // 这条与上面那条配对：定位规则和居中规则都会命中所有直接子元素，
    // 包括 <script>。少了 :not(script) 就会把脚本内容印在页面上。
    const flexRule = /\.ec-screen>\*\{[^}]*display:flex/.exec(css)
    expect(flexRule).toBeNull()
  })

  it("★ 颜色来自调色板（当初导出完全忽略 m3，6 个预设 / 75 个品牌一个都看不出来）", () => {
    const branded = ecCss({ ...oneDoc(), m3: { ...DEF_M3, brand: { primary: "#B3261E", bg: "#FFFFFF", ink: null, radius: 8, font: "system" } } } as unknown as Doc)
    expect(branded).toContain("#B3261E")
    expect(branded).not.toBe(css)
  })

  it("★ 圆角走 --r-* 变量，不写死 px 数值（50% 的圆形不算，它不是刻度）", () => {
    expect(css).toContain("--r-pill:999px")
    expect(css).not.toMatch(/border-radius:\s*\d+px/)
  })

  /**
   * 导出与画布的**默认底色**必须逐个对齐。
   *
   * 这条是从一次真实事故里长出来的：`.ec-box` 写成了 `background:transparent`，
   * 而画布上 `box` 无 style 覆盖时是 `surfaceContainerHigh` ——
   * 于是 60 套模板里 241 个 box 在导出页与缩略图里成了「裸文字浮在页面上」，
   * 用户看到的现象就是「灵感库里部分组件样式缺失」。
   *
   * 断言方式：从 `node.tsx` 的源码文本里抠出该 kind 的 `background:` 默认值，
   * 再断言导出 CSS 里用的是同一个 CSS 变量。改任一边而忘了另一边，这里会红。
   */
  const CANVAS_DEFAULT_BG: [string, string][] = [
    ["box", "--sch"],
    ["card", "--schh"],
    ["list", "--scl"],
    ["dialog", "--sch"],
    ["cover", "--pc"],
    ["bg", "--surf"],
  ]

  it("★ 导出与画布的默认底色逐个对齐（box/card/list/dialog/cover/bg）", () => {
    // 直接读 node.tsx 源码抠出该 kind 的默认底色 —— 这样改任一边而忘了另一边，这里会红。
    const node = readFileSync(resolve(process.cwd(), "src", "node.tsx"), "utf8")
    for (const [kind, token] of CANVAS_DEFAULT_BG) {
      const m = new RegExp(
        'k === "' + kind + '"[\\s\\S]{0,400}?background: (?:ov \\|\\| )?(?:fill\\(p\\.(\\w+)\\)|p\\.(\\w+))',
      ).exec(node)
      const canvasToken = m ? m[1] || m[2] : null
      expect(canvasToken, "node.tsx 里读不到 " + kind + " 的默认底色（源码结构变了？）").toBeTruthy()
      // 画布的调色板字段名 → 导出 CSS 变量名。两边任一改动都会在这里暴露。
      const MAP: Record<string, string> = {
        surface: "--surf",
        surfaceContainerLow: "--scl",
        surfaceContainer: "--scc",
        surfaceContainerHigh: "--sch",
        surfaceContainerHighest: "--schh",
        primaryContainer: "--pc",
        secondaryContainer: "--sc",
      }
      expect(MAP[canvasToken as string], kind + " 的画布底色没有对应变量").toBe(token)
    }
  })

  it("★ 导出 CSS 里这 6 个 kind 用的确实是上面那张表里的变量", () => {
    for (const [kind, token] of CANVAS_DEFAULT_BG) {
      const rule = new RegExp("\\.ec-" + kind + "\\{([^}]*)\\}").exec(css)
      expect(rule, kind + " 没有 CSS 规则").toBeTruthy()
      expect(rule![1], kind + " 的底色不是 " + token).toContain("background:var(" + token + ")")
    }
  })

  it("★ box 绝不能透明（这是那次事故的直接后果）", () => {
    const rule = /\.ec-box\{([^}]*)\}/.exec(css)
    expect(rule![1]).not.toContain("transparent")
  })
})

describe("HTML 导出 · 不漏 kind 名", () => {
  /** 当初是 `esc(c.text || c.kind)`，文案为空时把 kind 名当文案印出来 */
  const shapeOnly: PartKind[] = ["divider", "avatargroup", "image", "cover", "camera", "bg", "map", "skeleton", "loader"]

  it("★ 形状类 kind 没有文案时不输出任何文字", () => {
    for (const kind of shapeOnly) {
      const c = comp(kind, { id: "x", text: "" })
      expect(htmlCompInner(c, "", { esc }), kind).toBe("")
    }
  })

  it("★ 文案为空时绝不回退到 kind 名", () => {
    for (const s of KIND_SPECS) {
      const c = comp(s.kind, { id: "x", text: "" })
      const inner = htmlCompInner(c, "", { esc })
      expect(inner.includes(">" + s.kind + "<"), s.kind + " 把 kind 名印成了文案").toBe(false)
    }
  })

  it("box 的作者文案仍然要显示（统计卡片直接印文字是对的）", () => {
    expect(htmlCompInner(comp("box", { id: "x", text: "96% 复购意愿" }), "96% 复购意愿", { esc })).toContain("96%")
  })
})

describe("HTML 导出 · 字号与画布对齐", () => {
  it("★ 画布写死的字号逐个照抄", () => {
    // 这些值来自 node.tsx，改了要两边一起改
    expect(htmlFontSize(comp("text", { w: 260, h: 40 }))).toBe(14)
    expect(htmlFontSize(comp("box", { w: 272, h: 160 }))).toBe(13)
    expect(htmlFontSize(comp("badge", { w: 90, h: 32 }))).toBe(11)
  })

  it("★ 桌面尺寸按高度比例放大（画布字号是按手机默认盒子调的）", () => {
    // title 默认盒子 280×56、画布 25px；做成 96 高就该放大
    expect(htmlFontSize(comp("title", { w: 768, h: 96 }))).toBeGreaterThan(25)
    expect(htmlFontSize(comp("title", { w: 768, h: 96 }))).toBeLessThanOrEqual(46)
  })

  it("★ 文案太长时自动缩字，绝不撑破盒子", () => {
    const long = "这是一段非常非常长的说明文字用来测试自动缩字是否真的生效"
    const c = comp("text", { w: 260, h: 40 })
    const fs = htmlFontSize(c, long)
    expect(fs).toBeLessThan(htmlFontSize(c, "短"))
    expect(fs).toBeGreaterThanOrEqual(10)
  })

  it("★ 统计卡片不会拿到离谱的大字（当初按 0.42×高 算出 40px，文字撑成两行）", () => {
    const fs = htmlFontSize(comp("card", { w: 260, h: 148 }), "1,280 万 零售客户")
    expect(fs).toBeLessThanOrEqual(20)
  })
})

describe("HTML 导出 · 结构与标签", () => {
  it("★ .ec-screen 的 div 必须闭合（当初一直没关，所有 <script> 都成了它的子元素）", () => {
    const html = exportHTML(page({ id: "p", name: "页", comps: [comp("text", { id: "a", text: "hi" })] }), oneDoc())
    const close = html.indexOf("</div>")
    const firstScript = html.indexOf("<script")
    expect(close).toBeGreaterThan(-1)
    expect(close).toBeLessThan(firstScript)
  })

  it("★ 用语义标签，装不下子内容的退化成 div", () => {
    expect(htmlTag("title")).toBe("h2")
    expect(htmlTag("divider")).toBe("hr")
    expect(htmlTag("navbar")).toBe("nav")
    expect(htmlTag("appbar")).toBe("header")
    expect(htmlTag("primary")).toBe("button")
    // 需要塞占位块 / 子项的标签不能用原标签
    expect(htmlTag("list")).toBe("div")
    expect(htmlTag("cover")).toBe("div")
    expect(htmlTag("input")).toBe("div")
  })

  it("多项 kind 拆成子项，首项为选中态", () => {
    const c = comp("chipgroup", { id: "x", text: "全部 进行中 已完成" })
    const inner = htmlCompInner(c, c.text, { esc })
    expect(inner.match(/class="ec-i/g)).toHaveLength(3)
    expect(inner).toContain("is-on")
    expect(inner).toContain("进行中")
  })

  it("开关类带 on 态类名（静态导出也要读得懂当前状态）", () => {
    expect(htmlCompClass(comp("switch", { id: "x" }), "mui")).toContain("ec-switch")
    expect(htmlCompClass(comp("switch", { id: "x" }), "mui")).toContain(" on")
    expect(htmlCompClass(comp("switch", { id: "x", on: false }), "mui")).not.toContain(" on")
  })
})

describe("HTML 导出 · 屏名匹配与跳转", () => {
  const pages = [
    { id: "a", name: "首页" },
    { id: "b", name: "家居方案" },
    { id: "c", name: "订阅定价" },
    { id: "d", name: "关于我们" },
  ]

  it("★ 精确匹配", () => {
    const m = buildScreenIndex(pages)
    expect(m("首页")).toBe("a")
    expect(m("家居方案")).toBe("b")
  })

  it("★ 包含式匹配（导航写「定价」、屏名叫「订阅定价」—— 当初只做精确匹配，5 个菜单项只有 1 个命中）", () => {
    const m = buildScreenIndex(pages)
    expect(m("定价")).toBe("c")
    expect(m("方案")).toBe("b")
    expect(m("关于")).toBe("d")
  })

  it("★ 匹配不上就不写链接，宁可漏也不错", () => {
    const m = buildScreenIndex(pages)
    expect(m("案例")).toBe("")
    expect(m("")).toBe("")
    expect(m("的")).toBe("")
  })

  it("★ 单字不参与模糊匹配（避免「的」这种乱命中）", () => {
    expect(buildScreenIndex([{ id: "a", name: "关于" }, { id: "b", name: "定价" }])("的")).toBe("")
  })

  it("导航栏每一项都带自己的 data-link", () => {
    const p = page({
      id: "p",
      name: "首页",
      comps: [comp("navbar", { id: "n", text: "首页 方案 定价" })],
    })
    const d = { ...oneDoc(), pages: [...pages, p], activePage: "p" } as never
    const html = exportHTML(p, d)
    expect(html).toContain('data-link="a"')
    expect(html).toContain('data-link="b"')
    expect(html).toContain('data-link="c"')
  })

  it("★ wireLinks：文案与屏名相等、note 里提到屏名，都要接上", () => {
    const ps = [
      page({ id: "p1", name: "首页", comps: [comp("primary", { id: "a", text: "定价" }), comp("ghost", { id: "b", text: "随便", note: "跳转到关于我们" })] }),
      page({ id: "p2", name: "定价", comps: [] }),
      page({ id: "p3", name: "关于我们", comps: [] }),
    ]
    const out = wireLinks(ps)
    expect(out[0].comps[0].link).toBe("p2")
    expect(out[0].comps[1].link).toBe("p3")
  })

  it("★ wireLinks：不覆盖作者已有的 link / 动作，也不按启发式乱接", () => {
    const ps = [
      page({ id: "p1", name: "首页", comps: [comp("primary", { id: "a", text: "定价", link: "pX" }), comp("primary", { id: "b", text: "无对应屏" })] }),
      page({ id: "p2", name: "定价", comps: [] }),
    ]
    const out = wireLinks(ps)
    expect(out[0].comps[0].link).toBe("pX")
    expect(out[0].comps[1].link).toBe("")
  })

  it("只有一屏时不做任何接线", () => {
    const ps = [page({ id: "p1", name: "首页", comps: [comp("primary", { id: "a", text: "首页" })] })]
    expect(wireLinks(ps)[0].comps[0].link).toBe("")
  })
})

describe("HTML 导出 · 深底上的文字", () => {
  it("★ 压在深色 cover 上的标题要用浅色字（CanvasComp 没有文字颜色字段）", () => {
    const p = page({
      id: "p",
      name: "页",
      comps: [
        comp("box", { id: "cv", x: 0, y: 0, w: 1280, h: 400, style: "#101828" }),
        comp("title", { id: "t", x: 96, y: 160, w: 768, h: 80, text: "把每一笔资金放在看得清的位置" }),
      ],
    })
    const html = exportHTML(p, oneDoc())
    const line = compLine(html, "ec-title")!
    expect(line).toContain("color:#FFFFFF")
  })

  it("★ 浅底上的标题仍用深色字", () => {
    const p = page({ id: "p", name: "页", comps: [comp("title", { id: "t", text: "标题" })] })
    const html = exportHTML(p, oneDoc())
    expect(compLine(html, "ec-title")).not.toContain("color:#FFFFFF")
  })

  it("★ 自己带底色覆盖的组件用自己的底色判断（box 不该看页面底色）", () => {
    const p = page({
      id: "p",
      name: "页",
      bg: "#FFFFFF",
      comps: [comp("box", { id: "b", x: 0, y: 0, w: 200, h: 80, text: "96%", style: "#101828" })],
    })
    expect(compLine(exportHTML(p, oneDoc()), "ec-box")).toContain("color:#FFFFFF")
  })
})

describe("HTML 导出 · 外壳栏的兜底标题", () => {
  const build = (comps: ReturnType<typeof comp>[]) => page({ id: "p", name: "页", comps })

  it("★ 顶栏里摆了 logo 与站名时，顶栏不再重复印自己的标题", () => {
    const html = exportHTML(
      build([
        comp("appbar", { id: "bar", x: 0, y: 0, w: 1280, h: 88, text: "木言好物" }),
        comp("box", { id: "logo", x: 96, y: 24, w: 40, h: 40 }),
        comp("text", { id: "name", x: 152, y: 28, w: 224, h: 32, text: "木言好物" }),
      ]),
      oneDoc(),
    )
    const bar = compLine(html, "ec-appbar")!
    expect(bar).not.toContain("木言好物")
    expect(bar).toContain("</header>")
  })

  it("★ 空顶栏仍然印自己的标题", () => {
    const html = exportHTML(build([comp("appbar", { id: "bar", x: 0, y: 0, w: 1280, h: 88, text: "木言好物" })]), oneDoc())
    expect(compLine(html, "ec-appbar")).toContain("木言好物")
  })

  it("★ 外壳栏套外壳栏不算「被填满」（顶栏 1280 宽会盖住里面的导航栏）", () => {
    const html = exportHTML(
      build([
        comp("appbar", { id: "bar", x: 0, y: 0, w: 1280, h: 88, text: "站名" }),
        comp("navbar", { id: "nav", x: 560, y: 24, w: 464, h: 44, text: "首页 方案" }),
      ]),
      oneDoc(),
    )
    expect(compLine(html, "ec-navbar")).toContain("首页")
  })

  it("★ 兜底标题抑制不得命中多项 kind（导航栏的 text 是菜单项，吞掉就整条空了）", () => {
    expect([...CHROME_KINDS].filter((k) => MULTI_KINDS.has(k))).toEqual([])
    // 反证：即使传了 chromeFilled，导航栏也照样渲染菜单项
    const nav = comp("navbar", { id: "n", text: "首页 方案" })
    expect(htmlCompInner(nav, nav.text, { esc, chromeFilled: true })).toContain("方案")
  })
})

describe("keyframesFrom", () => {
  const src = "@keyframes a{from{opacity:0}to{opacity:1}}body{color:red}@keyframes b{from{scale:0}to{scale:1}}"

  it("只抠指定名字的块", () => {
    expect(keyframesFrom(src, ["b"])).toBe("@keyframes b{from{scale:0}to{scale:1}}")
  })

  it("多个一起抠，保持源文件顺序", () => {
    expect(keyframesFrom(src, ["b", "a"]).match(/@keyframes/g)).toHaveLength(2)
    expect(keyframesFrom(src, ["b", "a"]).startsWith("@keyframes a")).toBe(true)
  })

  it("名字不存在时返回空串；CSS 为空（vitest 的 ?raw）时也返回空串", () => {
    expect(keyframesFrom(src, ["zzz"])).toBe("")
    expect(keyframesFrom("", ["a"])).toBe("")
  })

  it("★ 不把 <style> 整份内联进导出页（当初内联了 61KB 编辑器 CSS，.ec-* 规则数为 0）", () => {
    const html = exportHTML(page({ id: "p", name: "页", comps: [comp("text", { id: "a", text: "hi" })] }), oneDoc())
    expect(html).not.toContain(".etd-")
    expect(html).not.toContain("etd-node")
    // 体积也守一下：视觉语言本身只有几 KB
    expect(html.length).toBeLessThan(20000)
  })
})

describe("多屏站点的可点预览", () => {
  const row = ALL_WEB_ROWS.find((r) => r.id === "web-cn-a-warm-life")!
  const site: WebSite = row.kind === "site" ? (row.site as WebSite) : (undefined as never)
  const mk = (id: string) => webSitePreviewHTML({ id, kind: "site", site } as never, "mui")

  it("★ 每一屏都内联进同一个文档（当初只做首屏的死预览，多屏站点的卖点被藏起来了）", () => {
    clearWebPreviewCache()
    const html = mk("x")
    expect(html.match(/type="text\/html"/g) || []).toHaveLength(site.screens.length - 1)
    expect(html).toContain("ec-scr-")
  })

  it("★ 仍然零外部请求、零 script src（素材库自包含的硬约束）", () => {
    clearWebPreviewCache()
    const html = mk("x")
    expect(html).not.toContain("<script src")
    expect(html).not.toMatch(/<link[^>]+href="http/)
  })

  it("★ 导航项与 CTA 都带 data-link，且换页脚本在（不然点了没反应）", () => {
    clearWebPreviewCache()
    const html = mk("y")
    expect(html).toContain("data-link")
    expect(html).toContain("ec-scr-")
    expect(html).toMatch(/addEventListener\('click'/)
  })

  it("★ 30 套多屏站点落进画布后整套接好了跳转，且屏数不变", () => {
    let linked = 0
    let sites = 0
    for (const r of ALL_WEB_ROWS) {
      if (r.kind !== "site" || !r.site) continue
      sites++
      const pages = webSiteToPages(r.site)
      expect(pages).toHaveLength(r.site.screens.length)
      linked += pages.reduce((n, p2) => n + p2.comps.filter((c) => c.link).length, 0)
    }
    expect(sites).toBeGreaterThanOrEqual(30)
    expect(linked).toBeGreaterThanOrEqual(sites * 2)
  })
})
