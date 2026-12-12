import { describe, expect, it } from "vitest"
import { docToIr, type Ir, type IrBrand } from "../ir"
import { buildPrompt } from "../prompt"
import { doc, page, comp, fullPage } from "../../test/factory"
import { exportAll, exportIr, exportTokens, exportZipEntries, PLATFORMS } from "./index"
import { brandHeaderLines, colorRef, escapeXml, kebab, pascal, relativeLuminance, screenDir, screenName } from "./common"

const rich = () =>
  doc({
    pages: [
      page({
        id: "page1",
        name: "首页",
        bg: "#FEF7FF",
        swipeLeft: "page2",
        comps: [
          comp("appbar", { id: "a", text: "发现", x: 0, y: 0, w: 412, h: 88 }),
          comp("primary", { id: "b", text: "登录", x: 16, y: 200, w: 180, h: 54, link: "page2" }),
          comp("card", { id: "c", text: "今日精选", x: 16, y: 300, w: 380, h: 200 }),
          comp("navbar", { id: "d", text: "首页 发现 我的", x: 0, y: 788, w: 412, h: 104 }),
          comp("input", { id: "e", text: "手机号", x: 16, y: 540, w: 380, h: 56 }),
          comp("switch", { id: "f", x: 300, y: 610, on: false }),
          comp("slider", { id: "i", x: 16, y: 700, w: 380, h: 44 }),
        ],
      }),
      page({ id: "page2", name: "详情页", comps: [comp("title", { id: "g", text: "内容" })] }),
    ],
  })

const ir = docToIr(rich(), { title: "设计助手", brief: "快速出界面", platform: "web" })

const all = exportAll(ir)
const byPath = (files: { path: string; content: string }[]) => Object.fromEntries(files.map((f) => [f.path, f.content]))

/* ---------- 品牌 IR：令牌层吃品牌，导出层只读 Ir.brand ---------- */

const DJI: IrBrand = {
  id: "dji",
  name: "DJI",
  primary: "#0070D5",
  bg: "#EDEDED",
  ink: "#111111",
  radius: 4,
  font: "Open Sans",
  dark: false,
  category: "consumer",
}

const withBrand = (brand: Partial<IrBrand> | null): Ir => {
  if (!brand) return ir
  return { ...ir, brand: { ...DJI, ...brand } }
}

const branded = withBrand({})
const brandless = ir
const texts = (r: { files: { content: string }[] }) => r.files.map((f) => f.content).join("\n")
const has = (haystack: string, needle: string) => haystack.toLowerCase().includes(needle.toLowerCase())

/**
 * 产物内容的确定性指纹（FNV-1a 32bit × 三轮不同种子，输出 24 位十六进制）。
 * 纯 TS 实现 —— 本仓库没装 @types/node，测试里不许 import node 内置模块。
 */
function fingerprint(s: string): string {
  let out = ""
  for (const seed of [0x811c9dc5, 0x01000193, 0x9e3779b9]) {
    let h = seed >>> 0
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i)
      h = Math.imul(h, 0x01000193) >>> 0
    }
    out += h.toString(16).padStart(8, "0")
  }
  return out
}

describe("export · 共同特性", () => {
  it.each(PLATFORMS)("%s：产出文件非空且包含 README", (target) => {
    const result = exportIr(ir, target)
    expect(result.files.length).toBeGreaterThan(2)
    expect(result.files.some((f) => f.path === "README.md")).toBe(true)
  })

  it.each(PLATFORMS)("%s：结果确定（同输入同输出）", (target) => {
    expect(JSON.stringify(exportIr(ir, target))).toBe(JSON.stringify(exportIr(ir, target)))
  })

  it.each(PLATFORMS)("%s：导出物不含 DTCG 花括号引用语法", (target) => {
    for (const f of exportIr(ir, target).files) {
      expect(f.content, f.path).not.toMatch(/\{(semantic|component)\.[^}]+\}/)
    }
  })

  it.each(PLATFORMS)("%s：每个屏幕都有一个主文件", (target) => {
    const result = exportIr(ir, target)
    ir.screens.forEach((s, i) => {
      const hit = result.files.some((f) => f.path.includes(screenName(s, i)) || f.path.includes(screenDir(s, i)))
      expect(hit, target + " " + s.name).toBe(true)
    })
  })

  it("所有平台共享同一 IR：节点数一致", () => {
    const home = screenName(ir.screens[0], 0)
    const dir = screenDir(ir.screens[0], 0)
    expect(byPath(all.react.files)["src/screens/" + home + ".tsx"]).toContain("登录")
    expect(byPath(all.android.files)["ui/screen/" + home + "Screen.kt"]).toContain("登录")
    expect(byPath(all.ios.files)["Screens/" + home + "View.swift"]).toContain("登录")
    expect(byPath(all.miniprogram.files)["pages/" + dir + "/index.wxml"]).toContain("登录")
  })

  it("跳转关系在所有平台可见", () => {
    const home = screenName(ir.screens[0], 0)
    const dir = screenDir(ir.screens[0], 0)
    expect(byPath(all.react.files)["src/screens/" + home + ".tsx"]).toContain("page2")
    expect(byPath(all.android.files)["ui/screen/" + home + "Screen.kt"]).toContain("page2")
    expect(byPath(all.ios.files)["Screens/" + home + "View.swift"]).toContain("page2")
    expect(byPath(all.miniprogram.files)["pages/" + dir + "/index.js"]).toContain("page2")
  })
})

describe("export · React", () => {
  const files = byPath(all.react.files)
  const home = screenName(ir.screens[0], 0)
  const scr = files["src/screens/" + home + ".tsx"]

  it("tokens.css 同时包含浅色与深色块", () => {
    expect(files["src/tokens.css"]).toContain(":root {")
    expect(files["src/tokens.css"]).toContain('[data-theme="dark"] {')
    expect(files["src/tokens.css"]).toContain("--color-primary:")
  })

  it("屏幕组件引用 CSS 变量而非字面色值", () => {
    expect(scr).toContain("var(--color-primary)")
    expect(scr).toContain("var(--radius-lg)")
    expect(scr).not.toContain("background: '#1A1A1A'")
  })

  it("含可运行的路由", () => {
    expect(files["src/App.tsx"]).toContain("useState")
    expect(files["src/App.tsx"]).toContain("page1")
    expect(files["src/main.tsx"]).toContain("createRoot")
  })

  it("barrel 导出全部屏幕", () => {
    expect(files["src/screens/index.ts"]).toContain(home)
    expect(files["src/screens/index.ts"]).toContain(screenName(ir.screens[1], 1))
  })

  it("导航类组件渲染条目按钮", () => {
    expect(scr).toContain("发现")
    expect(scr).toContain("我的")
  })

  it("可访问性：交互元素带 aria-label，导航有 role", () => {
    expect(scr).toContain("aria-label")
    expect(scr).toContain('role="navigation"')
    expect(scr).toContain('role="textbox"')
  })

  it("输入框导出为可编辑 input", () => {
    expect(scr).toContain("placeholder=")
  })
})

describe("export · Compose", () => {
  const files = byPath(all.android.files)
  const scr = files["ui/screen/" + screenName(ir.screens[0], 0) + "Screen.kt"]

  it("主题含明暗两套 ColorScheme", () => {
    expect(files["ui/theme/Color.kt"]).toContain("lightColorScheme")
    expect(files["ui/theme/Color.kt"]).toContain("darkColorScheme")
    expect(files["ui/theme/Theme.kt"]).toContain("MaterialTheme")
  })

  it("颜色引用 MaterialTheme.colorScheme 角色而非字面色值", () => {
    expect(scr).toContain("MaterialTheme.colorScheme.primary")
    expect(scr).not.toContain("Color(0xFF1A1A1A)")
  })

  it("组件映射为 Compose 组件", () => {
    expect(scr).toContain("Button(")
    expect(scr).toContain("NavigationBar")
    expect(scr).toContain("OutlinedTextField")
    expect(scr).toContain("Switch(")
  })

  it("含 NavHost 式路由", () => {
    expect(files["ui/screen/Router.kt"]).toContain("mutableStateOf")
    expect(files["ui/screen/Router.kt"]).toContain("page2")
  })

  it("字号字重来自 IR 文字档位", () => {
    expect(files["ui/theme/Type.kt"]).toContain("bodyMedium")
    expect(files["ui/theme/Type.kt"]).toContain("labelLarge")
  })
})

describe("export · SwiftUI", () => {
  const files = byPath(all.ios.files)
  const scr = files["Screens/" + screenName(ir.screens[0], 0) + "View.swift"]

  it("颜色走 AppColors 角色且明暗自适应", () => {
    expect(files["Theme.swift"]).toContain("enum AppColors")
    expect(files["Theme.swift"]).toContain("userInterfaceStyle")
    expect(scr).toContain("AppColors.primary")
  })

  it("组件映射为 SwiftUI 视图", () => {
    expect(scr).toContain("Button(")
    expect(scr).toContain("Toggle(")
    expect(scr).toContain("Slider(")
  })

  it("含状态路由", () => {
    expect(files["Theme.swift"]).toContain("@State")
    expect(files["Theme.swift"]).toContain("page2")
  })
})

describe("export · 小程序", () => {
  const files = byPath(all.miniprogram.files)
  const dir = screenDir(ir.screens[0], 0)
  const scr = files["pages/" + dir + "/index.wxml"]

  it("app.json 注册全部页面", () => {
    const app = JSON.parse(files["app.json"])
    expect(app.pages.length).toBe(2)
    expect(app.pages[0]).toContain("pages/")
  })

  it("app.wxss 含设计令牌变量", () => {
    expect(files["app.wxss"]).toContain("--color-primary:")
  })

  it("WXML 引用变量并写绝对定位", () => {
    const wxml = scr
    expect(wxml).toContain("var(--color-primary)")
    expect(wxml).toContain("left:16px")
    expect(wxml).toContain("登录")
  })

  it("跳转映射进页面 JS", () => {
    expect(files["pages/" + dir + "/index.js"]).toContain("wx.navigateTo")
    expect(files["pages/" + dir + "/index.js"]).toContain("page2")
  })
})

describe("export · 令牌包", () => {
  it("tokens 目录含 DTCG / CSS / Kotlin / Swift / Tailwind / 小程序", () => {
    const tokens = byPath(exportTokens(ir))
    for (const p of ["tokens/tokens.light.json", "tokens/tokens.dark.json", "tokens/tokens.css", "tokens/Color.kt", "tokens/Theme.swift", "tokens/tailwind.css", "tokens/app.wxss"]) {
      expect(tokens[p], p).toBeTruthy()
    }
    expect(JSON.parse(tokens["tokens/tokens.light.json"]).color.primary.$type).toBe("color")
    expect(tokens["tokens/tailwind.css"]).toContain("@theme {")
    expect(tokens["tokens/tailwind.css"]).toContain("--spacing-1: 4px;")
  })
})

describe("export · ZIP 条目", () => {
  it("合并目标文件与令牌，路径不重复", () => {
    const entries = exportZipEntries(ir, "android")
    const paths = entries.map((e) => e.path)
    expect(new Set(paths).size).toBe(paths.length)
    expect(entries.some((e) => e.path === "android/ui/theme/Color.kt")).toBe(true)
    expect(entries.some((e) => e.path === "tokens/tokens.light.json")).toBe(true)
  })
})

describe("export · 命名与转义工具", () => {
  it("pascal 处理中文与非法字符", () => {
    expect(pascal("首页")).toBe("首页")
    expect(pascal("page 1")).toBe("Page1")
    expect(pascal("123 abc")).toBe("S123Abc")
    expect(pascal("")).toBe("Screen")
  })
  it("kebab 归一化为小写连字符", () => {
    expect(kebab("my Button")).toBe("my-button")
    expect(kebab("")).toBe("node")
  })
  it("colorRef 把令牌路径转成 var()，字面值原样", () => {
    expect(colorRef("color.primary")).toBe("var(--color-primary)")
    expect(colorRef("#112233")).toBe("#112233")
    expect(colorRef(null)).toBe("transparent")
  })
  it("escapeXml 转义特殊字符", () => {
    expect(escapeXml('<b"a&b">')).toBe("&lt;b&quot;a&amp;b&quot;&gt;")
  })
  it("relativeLuminance 区分深浅底色", () => {
    expect(relativeLuminance("#000000")).toBeLessThan(0.35)
    expect(relativeLuminance("#FFFFFF")).toBeGreaterThan(0.35)
    expect(relativeLuminance("#EDEDED")).toBeGreaterThan(0.35)
    expect(relativeLuminance("#101014")).toBeLessThan(0.35)
    expect(relativeLuminance("nonsense")).toBe(1)
  })
})

/* ============ 缺口 1/2/3：导出层消费 ir.brand ============ */

describe("export · brandHeaderLines", () => {
  it("有品牌时给出非空短行（溯源 + 令牌摘要）", () => {
    const lines = brandHeaderLines(branded)
    expect(lines.length).toBeGreaterThanOrEqual(1)
    for (const l of lines) expect(l.trim().length).toBeGreaterThan(0)
    expect(has(lines.join("\n"), "DJI")).toBe(true)
    expect(has(lines.join("\n"), "#0070D5")).toBe(true)
  })

  it("无品牌时返回空数组（调用方展开即逐字节不变）", () => {
    expect(brandHeaderLines(brandless)).toEqual([])
    expect(ir.brand).toBeUndefined()
  })
})

describe("export · 品牌溯源（六平台）", () => {
  it.each(PLATFORMS)("%s：产物里能搜到品牌名与主色（大小写不敏感）", (target) => {
    const body = texts(exportIr(branded, target))
    expect(has(body, "DJI"), target).toBe(true)
    expect(has(body, "#0070D5"), target).toBe(true)
  })

  it.each(PLATFORMS)("%s：README 的品牌行在标题之后、目标平台之前", (target) => {
    const readme = exportIr(branded, target).files.find((f) => f.path === "README.md")!.content
    const iBrand = readme.indexOf("品牌：")
    const iPlatform = readme.indexOf("目标平台：")
    expect(iBrand).toBeGreaterThan(readme.indexOf("# "))
    expect(iBrand).toBeGreaterThan(-1)
    expect(iPlatform).toBeGreaterThan(iBrand)
  })

  it("各平台文件头注释带品牌名与主色，且品牌名已折行安全化", () => {
    const byFile = (t: Parameters<typeof exportIr>[1]) => byPath(exportIr(branded, t).files)
    expect(byFile("react")["src/App.tsx"].split("\n")[0]).toBe("// easy to design · 品牌 DJI · 主色 #0070D5")
    expect(byFile("android")["ui/theme/Theme.kt"].split("\n")[0]).toBe("// easy to design · 品牌 DJI · 主色 #0070D5")
    expect(byFile("ios")["Theme.swift"].split("\n")[0]).toBe("// easy to design · 品牌 DJI · 主色 #0070D5")
    expect(byFile("flutter")["lib/theme.dart"].split("\n")[0]).toBe("// easy to design · 品牌 DJI · 主色 #0070D5")

    const weird = byPath(exportIr(withBrand({ name: "A\nB" }), "react").files)
    expect(weird["src/App.tsx"].split("\n")[0]).toBe("// easy to design · 品牌 A B · 主色 #0070D5")
  })
})

describe("export · 品牌导出仍保持确定性", () => {
  it.each(PLATFORMS)("%s：同一份带品牌 IR 连续两次导出逐字节相同", (target) => {
    const a = exportIr(branded, target)
    const b = exportIr(branded, target)
    expect(JSON.stringify(b)).toBe(JSON.stringify(a))
    expect(b.files.length).toBe(a.files.length)
  })
})

describe("export · 无品牌回归（逐字节不变）", () => {
  it.each(PLATFORMS)("%s：无品牌时与「把 brand 全部抹掉」的结果完全一致", (target) => {
    // 该 fixture 的 Ir 就没有 brand 键，导出层必须读不到任何品牌信息
    const stripped: Ir = { ...brandless }
    delete stripped.brand
    expect(stripped.brand).toBeUndefined()
    const a = exportIr(stripped, target)
    const b = exportIr(brandless, target)
    expect(JSON.stringify(b)).toBe(JSON.stringify(a))
  })

  it.each(PLATFORMS)("%s：无品牌产物里搜不到品牌痕迹", (target) => {
    const body = texts(exportIr(brandless, target))
    expect(body).not.toMatch(/DJI/)
    expect(body).not.toMatch(/#0070D5/)
    expect(body).not.toContain("品牌：")
    expect(body).not.toContain('name="generator"')
    expect(body).not.toContain("projectname")
  })

  it("无品牌时 README 头部仍是原样的「标题 + 空行 + 目标平台 + 屏幕数量」", () => {
    for (const t of PLATFORMS) {
      const readme = exportIr(brandless, t).files.find((f) => f.path === "README.md")!.content
      expect(readme.startsWith("# 设计助手\n\n目标平台：" + t + "\n屏幕数量：2\n\n## 文件清单"), t).toBe(true)
    }
  })
})

describe("export · 小程序导航栏跟随品牌底色", () => {
  const navOf = (i: Ir) => JSON.parse(byPath(exportIr(i, "miniprogram").files)["app.json"]).window

  it("无品牌：保持 #FFFFFF + black", () => {
    const w = navOf(brandless)
    expect(w.navigationBarBackgroundColor).toBe("#FFFFFF")
    expect(w.navigationBarTextStyle).toBe("black")
  })

  it("浅色品牌底：品牌底色 + 黑字", () => {
    const w = navOf(withBrand({ bg: "#EDEDED", dark: false }))
    expect(w.navigationBarBackgroundColor).toBe("#EDEDED")
    expect(w.navigationBarTextStyle).toBe("black")
  })

  it("深色品牌底：品牌底色 + 白字", () => {
    const w = navOf(withBrand({ bg: "#101014", dark: true }))
    expect(w.navigationBarBackgroundColor).toBe("#101014")
    expect(w.navigationBarTextStyle).toBe("white")
  })

  it("品牌底色不是合法 hex 时回落 #FFFFFF + black", () => {
    const w = navOf(withBrand({ bg: "not-a-color" }))
    expect(w.navigationBarBackgroundColor).toBe("#FFFFFF")
    expect(w.navigationBarTextStyle).toBe("black")
  })

  it("有品牌时 app.json 带 projectname，无品牌时不带该键", () => {
    const withB = JSON.parse(byPath(exportIr(branded, "miniprogram").files)["app.json"])
    expect(withB.projectname).toBe("DJI")
    const without = JSON.parse(byPath(exportIr(brandless, "miniprogram").files)["app.json"])
    expect("projectname" in without).toBe(false)
  })
})

describe("export · IR 与提示词同源", () => {
  it("同一份 IR 既能出代码也能出提示词", () => {
    const prompt = buildPrompt(
      {
        title: ir.meta.title,
        brief: ir.meta.brief,
        platform: ir.meta.platform,
        theme: {
          skin: ir.theme.skin,
          shape: ir.theme.shape,
          font: ir.theme.font,
          dark: ir.theme.dark,
          motion: ir.theme.motion,
          contrast: ir.theme.contrast,
          tokens: ir.tokens.filter((t) => t.layer === "primitive" && t.type === "color").map((t) => ({ path: t.path, value: t.value })),
        },
        screens: ir.screens.map((s) => ({
          id: s.id,
          name: s.name,
          w: s.w,
          h: s.h,
          bg: s.bg,
          swipe: s.swipe,
          nodes: s.nodes.map((n) => ({ id: n.id, kind: n.kind, label: n.content.text, x: n.frame.x, y: n.frame.y, w: n.frame.w, h: n.frame.h, linkTo: n.interaction?.to })),
        })),
      },
      "zh",
    )
    expect(prompt).toContain("登录")
    expect(prompt).toContain("color.primary")
  })
})

describe("export · 类型完整性", () => {
  it("导出的 Ir 对象满足类型", () => {
    const check: Ir = ir
    expect(check.screens.length).toBeGreaterThan(0)
    expect(check.palettes.light.primary).toBeTruthy()
  })
})

/* ---------- CanvasComp.style → IrNode.fillOverride → 六平台 ---------- */

/** 覆盖 STYLE_KINDS 的三个 kind，外加一个非白名单的 button 做反例 */
type SampleKind = "bg" | "box" | "card" | "button"

const styledDoc = (style: string | undefined, kind: SampleKind = "bg") =>
  doc({
    pages: [
      page({
        id: "page1",
        name: "首页",
        bg: "#FEF7FF",
        comps: [comp(kind, { id: "hero", x: 0, y: 0, w: 412, h: 400, ...(style === undefined ? {} : { style }) })],
      }),
    ],
  })

const styledIr = (style: string | undefined, kind: SampleKind = "bg") =>
  docToIr(styledDoc(style, kind), { title: "DJI", platform: "web" })

/** 按指定 IR 取某个平台的产物表 */
const filesOf2 = (target: Ir, platform: Parameters<typeof exportIr>[1]) => byPath(exportIr(target, platform).files)

const dji = styledIr("#000000")
const filesOf = (platform: Parameters<typeof exportIr>[1]) => filesOf2(dji, platform)

/**
 * 「无 style 逐字节不变」的黄金基线。
 *
 * 这批指纹是在**接入 `CanvasComp.style` 之前**从改动前的产物 dump 出来的，
 * 覆盖 3 屏 / 全组件页（fullPage）× 六平台共 52 个文件。
 * 任何一次改动只要动了无 style 路径的输出，这里立刻红。
 * 指纹用纯 TS 的 FNV-1a（三轮不同种子）而不是 node:crypto ——
 * 本仓库没装 @types/node，测试里不许出现 node 内置模块。
 *
 * ── 刷新记录（刷之前必须先取证，不要盲刷）──
 * 本轮有 11 个指纹变化，**每一组都先查过成因**才更新：
 *
 * 1. **4 个颜色文件**（`Color.kt` / `Theme.kt` / `Theme.swift` / `theme.dart`）
 *    —— 画布**深色调色板重做**。这四个文件内嵌 `DarkColorScheme`，深色重做必然改它们。
 *    已用受控 A/B（同代码状态、切 dark 前后）证明 **light 段逐字节相同**
 *    （`LightColorScheme` 仍是 `0xFF0B57D0` / `0xFFD2E3FC` / `0xFFFFFFFF`），
 *    全部差异都在 `DarkColorScheme` 内。
 *
 * 2. **7 个 Screen3 相关**（`Screen3Screen.kt` / `Screen3View.swift` / `screen-3/index.wxml` /
 *    `Screen3.tsx` / `Screen3.html` / `index.html` / `Screen3Screen.dart`）
 *    —— 新增 12 个 kind。`src/test/factory.ts` 的 `fullPage()` 会**枚举 `PARTS` 里的每一个 kind**
 *    铺成两列，所以「全组件页」的定义就是「当前所有组件」。
 *    加组件必然改它，这是 fixture 在正常履职，**不是回归**。
 *
 * 反向证据：`Screen1Screen.kt` / `Screen2Screen.kt` 这两个**不经过 `fullPage()`** 的产物
 * 自始至终未变，仍是 `0x549cbd5bbe8fc9f903b8bfef` / `0xa9c8dab82fc38122877b9f2c` ——
 * 它们是「与新增组件/调色板无关」的对照组，**这两个指纹永远不该动**。
 *
 * ── 本轮刷新（6 个文件，成因单一）──
 * `readmeFor()`（`export/common.ts`，六平台共用）新增「素材与来源」一节：
 * 导出 README 随包告知 uiverse.io（MIT）/ SmoothUI（MIT）的素材来源。
 * 差异仅 README.md ×6，Screen1/Screen2 对照组逐字节未动，非回归。
 */
const NO_STYLE_GOLDENS: readonly string[] = [
  "android|ui/theme/Color.kt|0xe7e2fcefb07bddd1a6fbb8eb",
  "android|ui/theme/Shape.kt|0xc88fc165a202c383f7dbbb69",
  "android|ui/theme/Type.kt|0x205c274e8a4d526832581a82",
  "android|ui/theme/Theme.kt|0x74ca6df4aa11439606ed3980",
  "android|ui/screen/Screen1Screen.kt|0x549cbd5bbe8fc9f903b8bfef",
  "android|ui/screen/Screen2Screen.kt|0xa9c8dab82fc38122877b9f2c",
  "android|ui/screen/Screen3Screen.kt|0x6b6258eafc9caa3cc491f09e",
  "android|ui/screen/Router.kt|0x7c51249c1ac82ae6cf82a990",
  "android|README.md|0xd3fa3ea019c50c5e3c4aa064",
  "ios|Theme.swift|0x9c13747009014cb66b3c493c",
  "ios|Screens/Screen1View.swift|0x4c451717e2eeeae17973c3b3",
  "ios|Screens/Screen2View.swift|0x34a20f3c68a962ca140914d0",
  "ios|Screens/Screen3View.swift|0xfba626ce3a840608685629e2",
  "ios|README.md|0xd9a94c8299c5b708a0c21c26",
  "miniprogram|app.json|0x9a8c52f0fcfc31aa5e80c68c",
  "miniprogram|sitemap.json|0x9519b4d4e9d44d6ecbf3e6d8",
  "miniprogram|app.wxss|0xf08a725cb0899ecee6ff5068",
  "miniprogram|pages/screen-1/index.wxml|0x184f8f53124df2dd2dccfc17",
  "miniprogram|pages/screen-1/index.wxss|0x811c9dc5010001939e3779b9",
  "miniprogram|pages/screen-1/index.json|0x6cd81c3a1a95887032e28456",
  "miniprogram|pages/screen-1/index.js|0x142c7fd68208048c5dedf3da",
  "miniprogram|pages/screen-2/index.wxml|0x228126de3c014d14d77531fa",
  "miniprogram|pages/screen-2/index.wxss|0x811c9dc5010001939e3779b9",
  "miniprogram|pages/screen-2/index.json|0xbac102ef9421c861d64ef37b",
  "miniprogram|pages/screen-2/index.js|0x142c7fd68208048c5dedf3da",
  "miniprogram|pages/screen-3/index.wxml|0xc0d729f4542b34be5b540040",
  "miniprogram|pages/screen-3/index.wxss|0x811c9dc5010001939e3779b9",
  "miniprogram|pages/screen-3/index.json|0x6cd81c3a1a95887032e28456",
  "miniprogram|pages/screen-3/index.js|0x142c7fd68208048c5dedf3da",
  "miniprogram|README.md|0xb16bb3f6c2976580a5242e3a",
  "react|src/tokens.css|0xa6a86a12bb4624f4aa31487e",
  "react|src/screens/Screen1.tsx|0x2bcd6446c4c2a13099018ad2",
  "react|src/screens/Screen2.tsx|0x06f43d2b2f27f0f102039e3f",
  "react|src/screens/Screen3.tsx|0xd7dfb705a040d033a34d99d9",
  "react|src/screens/index.ts|0x2290ff026861005ca5ac92ce",
  "react|src/App.tsx|0x4106c2d34ec4ce69970cf0ef",
  "react|src/main.tsx|0x03657a3497396cd6420acdf0",
  "react|README.md|0xd10a46f24c2ca11c33764c26",
  "web|tokens.css|0x84f43074aa6e4b3656163818",
  "web|styles.css|0xe72440f2bb4529207cfdf606",
  "web|Screen1.html|0x9825090b68b5c76959d7a257",
  "web|Screen2.html|0xb1e17aa625555ef493cecdc2",
  "web|Screen3.html|0xb1d954f499b8a9ba245790b0",
  "web|index.html|0x57aa0a3f46efc2b101942cfb",
  "web|README.md|0x2226d82d7e8f02b3a307ce31",
  "flutter|lib/theme.dart|0xc5e5bac09921a166cfb733ac",
  "flutter|lib/main.dart|0xb46562b05c9c888ecf94a98c",
  "flutter|lib/screens/Screen1Screen.dart|0xaedec863df59c61de3e19d7f",
  "flutter|lib/screens/Screen2Screen.dart|0x86b376bc963a2412805653d0",
  "flutter|lib/screens/Screen3Screen.dart|0x1fb2721441c0d5721e8a9810",
  "flutter|pubspec.yaml|0x76127e50d688b9d29d2c0cc4",
  "flutter|README.md|0x6f5288f020035eaa77d83ccc",
]

/** 无 style 的基准文档：3 屏（含全组件页），与黄金基线同源 */
const noStyleDoc = () =>
  doc({
    pages: [
      page({
        id: "page1",
        name: "首页",
        bg: "#FEF7FF",
        swipeLeft: "page2",
        comps: [
          comp("appbar", { id: "a", text: "发现", x: 0, y: 0, w: 412, h: 88 }),
          comp("primary", { id: "b", text: "登录", x: 16, y: 200, w: 180, h: 54, link: "page2" }),
          comp("card", { id: "c", text: "今日精选", x: 16, y: 300, w: 380, h: 200 }),
          comp("navbar", { id: "d", text: "首页 发现 我的", x: 0, y: 788, w: 412, h: 104 }),
          comp("input", { id: "e", text: "手机号", x: 16, y: 540, w: 380, h: 56 }),
          comp("switch", { id: "f", x: 300, y: 610, on: false }),
          comp("slider", { id: "i", x: 16, y: 700, w: 380, h: 44 }),
          comp("bg", { id: "j", x: 0, y: 100, w: 412, h: 300 }),
          comp("box", { id: "k", text: "占位", x: 16, y: 420, w: 380, h: 80 }),
        ],
      }),
      page({ id: "page2", name: "详情页", comps: [comp("title", { id: "g", text: "内容" })] }),
      fullPage(),
    ],
  })

describe("export · 无 style 逐字节回归（黄金基线）", () => {
  const baseline = docToIr(noStyleDoc(), { title: "基线", brief: "无 style 回归基线", platform: "web" })

  it("IR 上没有 fillOverride 键（JSON 快照不变）", () => {
    expect(JSON.stringify(baseline)).not.toContain("fillOverride")
  })

  it.each(PLATFORMS)("%s：52 个产物指纹与改动前完全一致", (target) => {
    const actual = exportIr(baseline, target).files.map((f) => target + "|" + f.path + "|0x" + fingerprint(f.content))
    const expected = NO_STYLE_GOLDENS.filter((g) => g.startsWith(target + "|"))
    expect(actual.length).toBe(expected.length)
    expect(actual).toEqual(expected)
  })

  it("六个平台合计 52 个文件全部命中基线", () => {
    let n = 0
    for (const target of PLATFORMS) {
      for (const f of exportIr(baseline, target).files) {
        const key = target + "|" + f.path + "|0x" + fingerprint(f.content)
        expect(NO_STYLE_GOLDENS, key).toContain(key)
        n++
      }
    }
    expect(n).toBe(52)
  })
})

describe("export · fillOverride（作者显式纯色）落地", () => {
  it("无 style：IR 上没有 fillOverride 这个键", () => {
    expect(styledIr(undefined).screens[0].nodes[0].fillOverride).toBeUndefined()
  })

  it("DJI 黑 hero：六平台都能搜到纯色（各自的惯用写法）", () => {
    // CSS 平台原样落色
    expect(filesOf("web")["Screen1.html"]).toContain("background:#000000")
    expect(filesOf("react")["src/screens/Screen1.tsx"]).toContain('background: "#000000"')
    expect(filesOf("miniprogram")["pages/screen-1/index.wxml"]).toContain("background:#000000")
    // 原生平台转成各自的数字字面量
    expect(filesOf("android")["ui/screen/Screen1Screen.kt"]).toContain("Color(0xFF000000)")
    expect(filesOf("ios")["Screens/Screen1View.swift"]).toContain("Color(red: 0.000, green: 0.000, blue: 0.000)")
    expect(filesOf("flutter")["lib/screens/Screen1Screen.dart"]).toContain("const Color(0xFF000000)")
  })

  it("HTML：bg 有纯色时不再吐 ph ph-cover 渐变占位", () => {
    const f = filesOf("web")["Screen1.html"]
    expect(f).toContain("background:#000000")
    expect(f).not.toContain("ph ph-cover")
  })

  it("HTML / React / 小程序：有纯色时不再塞占位图", () => {
    expect(filesOf("react")["src/screens/Screen1.tsx"]).not.toContain("placehold.co")
    expect(filesOf("miniprogram")["pages/screen-1/index.wxml"]).not.toContain("placehold.co")
  })

  it("rgb() / rgba() 也能落地：原生平台转成对应数字", () => {
    const rgbIr = styledIr("rgb(10, 20, 30)")
    expect(filesOf2(rgbIr, "react")["src/screens/Screen1.tsx"]).toContain('"rgb(10, 20, 30)"')
    expect(filesOf2(rgbIr, "android")["ui/screen/Screen1Screen.kt"]).toContain("Color(0xFF0A141E)")
    expect(filesOf2(rgbIr, "ios")["Screens/Screen1View.swift"]).toContain("Color(red: 0.039, green: 0.078, blue: 0.118)")
    expect(filesOf2(rgbIr, "flutter")["lib/screens/Screen1Screen.dart"]).toContain("const Color(0xFF0A141E)")
  })

  it("box / card 同样受支持（STYLE_KINDS 的三个 kind）", () => {
    for (const kind of ["box", "card"] as const) {
      const target = styledIr("#123456", kind)
      expect(target.screens[0].nodes[0].fillOverride, kind).toBe("#123456")
      expect(filesOf2(target, "web")["Screen1.html"], kind).toContain("background:#123456")
      expect(filesOf2(target, "flutter")["lib/screens/Screen1Screen.dart"], kind).toContain("const Color(0xFF123456)")
    }
  })

  it("transparent 保留语义：CSS 平台原样，原生平台回落到令牌而非坏字面量", () => {
    const t = styledIr("transparent")
    expect(filesOf2(t, "web")["Screen1.html"]).toContain("background:transparent")
    // transparent 没有等价的十六进制，原生平台必须回落
    const kt = filesOf2(t, "android")["ui/screen/Screen1Screen.kt"]
    // 屏幕底色本来就是 Color(0xFEF7FF)，节点那一行必须回落 colorScheme
    expect(kt).toContain("background(MaterialTheme.colorScheme.primary)")
    expect(kt).not.toContain("Color(0x00000000)")
    expect(filesOf2(t, "ios")["Screens/Screen1View.swift"]).toContain("AppColors.primaryContainer")
    expect(filesOf2(t, "flutter")["lib/screens/Screen1Screen.dart"]).toContain("AppColors.primaryContainer")
  })

  it("非法值被 ovColorOf 过滤：六平台与无 style 时逐字节相同", () => {
    const bad = docToIr(styledDoc("url(javascript:alert(1))"), { title: "DJI", platform: "web" })
    expect(bad.screens[0].nodes[0].fillOverride).toBeUndefined()
    for (const target of PLATFORMS) {
      expect(filesOf2(bad, target), target).toEqual(filesOf2(styledIr(undefined), target))
    }
  })

  it("非白名单 kind（button）被忽略：与无 style 逐字节相同", () => {
    const b = docToIr(styledDoc("#000000", "button"), { title: "DJI", platform: "web" })
    expect(b.screens[0].nodes[0].fillOverride).toBeUndefined()
    for (const target of PLATFORMS) {
      expect(filesOf2(b, target), target).toEqual(filesOf2(styledIr(undefined, "button"), target))
    }
  })

  it("确定性：带 fillOverride 的 IR 连续导出两次逐字节相同", () => {
    for (const target of PLATFORMS) {
      expect(JSON.stringify(exportIr(dji, target)), target).toBe(JSON.stringify(exportIr(dji, target)))
    }
  })
})

/* ---------- CanvasComp.action → IrNode.action → 六平台 ---------- */

type Act = Record<string, unknown>

/** 一个只含单个按钮的文档，用来隔离「这个动作单独产出什么」 */
const actionDoc = (action: Act, patch: Record<string, unknown> = {}) =>
  doc({
    pages: [
      page({ id: "page1", name: "首页", bg: "#FFFFFF", comps: [comp("primary", { id: "btn", text: "按钮", x: 16, y: 20, ...patch, action } as never)] }),
      page({ id: "page2", name: "详情页", comps: [comp("title", { id: "t", text: "内容" })] }),
    ],
  })

const actionIr = (action: Act, patch: Record<string, unknown> = {}) =>
  docToIr(actionDoc(action, patch), { title: "动作", platform: "web" })

const bodyOf = (i: Ir, target: Parameters<typeof exportIr>[1]) => texts(exportIr(i, target))

describe("export · 动作层逐字节不变（与 PARTS / 调色板无关的子集）", () => {
  /**
   * 52 个黄金指纹里的 Screen1/Screen2 **完全由手写 comp 组成**，不经过 `fullPage()`，
   * 因此不受 `PARTS` 增删影响。这两条断言把「导出器本身有没有被动作改动」钉死：
   * 指纹必须与 `NO_STYLE_GOLDENS` 里的历史值逐字节相同。
   */
  const stableDoc = () =>
    doc({
      pages: [
        page({
          id: "page1",
          name: "首页",
          bg: "#FEF7FF",
          swipeLeft: "page2",
          comps: [
            comp("appbar", { id: "a", text: "发现", x: 0, y: 0, w: 412, h: 88 }),
            comp("primary", { id: "b", text: "登录", x: 16, y: 200, w: 180, h: 54, link: "page2" }),
            comp("card", { id: "c", text: "今日精选", x: 16, y: 300, w: 380, h: 200 }),
            comp("navbar", { id: "d", text: "首页 发现 我的", x: 0, y: 788, w: 412, h: 104 }),
            comp("input", { id: "e", text: "手机号", x: 16, y: 540, w: 380, h: 56 }),
            comp("switch", { id: "f", x: 300, y: 610, on: false }),
            comp("slider", { id: "i", x: 16, y: 700, w: 380, h: 44 }),
            comp("bg", { id: "j", x: 0, y: 100, w: 412, h: 300 }),
            comp("box", { id: "k", text: "占位", x: 16, y: 420, w: 380, h: 80 }),
          ],
        }),
        page({ id: "page2", name: "详情页", comps: [comp("title", { id: "g", text: "内容" })] }),
      ],
    })

  /** 与黄金基线同源的手写屏（没有 fullPage 那一屏） */
  it("android Screen1Screen.kt / Screen2Screen.kt 指纹与历史基线逐字节相同", () => {
    const files = byPath(exportIr(docToIr(stableDoc(), { title: "基线", brief: "无 style 回归基线", platform: "web" }), "android").files)
    const keys = ["android|ui/screen/Screen1Screen.kt", "android|ui/screen/Screen2Screen.kt"]
    for (const k of keys) {
      const hit = NO_STYLE_GOLDENS.find((g) => g.startsWith(k + "|"))
      expect(hit, k).toBeTruthy()
      expect(k + "|0x" + fingerprint(files[k.split("|")[1]]), k).toBe(hit)
    }
  })

  it("无 action 的文档：六端产物里搜不到任何动作标记", () => {
    const i = docToIr(stableDoc(), { title: "基线", brief: "无 style 回归基线", platform: "web" })
    for (const target of PLATFORMS) {
      const body = texts(exportIr(i, target))
      for (const marker of ["data-action", "onToggle", "etdSheet", "onOpenUrl", "Toast.makeText", "url_launcher", "ScrollViewReader", "navigateBack", "wx.showToast"]) {
        expect(body, target + " / " + marker).not.toContain(marker)
      }
    }
  })
})

describe("export · 动作贯通（六平台 · 8 种动作）", () => {
  /* ---- goto：与既有 link 导出结果完全一致（不是替换，是扩展） ---- */

  it("goto：新组件（action:goto）与老组件（link）在六端逐字节相同", () => {
    const viaLink = docToIr(
      doc({
        pages: [
          page({ id: "page1", name: "首页", bg: "#FFFFFF", comps: [comp("primary", { id: "btn", text: "按钮", x: 16, y: 20, link: "page2" })] }),
          page({ id: "page2", name: "详情页", comps: [comp("title", { id: "t", text: "内容" })] }),
        ],
      }),
      { title: "动作", platform: "web" },
    )
    const viaAction = actionIr({ kind: "goto", target: "page2" })
    expect(JSON.stringify(viaAction)).toBe(JSON.stringify(viaLink))
    for (const target of PLATFORMS) {
      expect(JSON.stringify(exportIr(viaAction, target)), target).toBe(JSON.stringify(exportIr(viaLink, target)))
    }
  })

  it("goto：六端各自惯用的跳转写法都在，且目标页面 id 可见", () => {
    const body: Record<string, string> = { web: "", react: "", android: "", ios: "", miniprogram: "", flutter: "" }
    for (const target of PLATFORMS) body[target] = bodyOf(actionIr({ kind: "goto", target: "page2" }), target)
    expect(body.web).toContain('data-link="page2"')
    expect(body.web).toContain("location.href")
    expect(body.react).toContain('onNavigate?.("page2")')
    expect(body.android).toContain('onNavigate("page2")')
    expect(body.ios).toContain('onNavigate("page2")')
    expect(body.miniprogram).toContain('data-to="page2"')
    expect(body.miniprogram).toContain("wx.navigateTo")
    expect(body.flutter).toContain("onNavigate('page2')")
  })

  /* ---- back ---- */

  it("back：六端都落成各自惯用的返回", () => {
    const i = actionIr({ kind: "back" })
    expect(bodyOf(i, "web")).toContain("history.back()")
    expect(bodyOf(i, "react")).toContain("onBack?.()")
    expect(bodyOf(i, "android")).toContain("onBack()")
    expect(bodyOf(i, "android")).toContain("onBack = back")
    expect(bodyOf(i, "ios")).toContain("dismiss()")
    expect(bodyOf(i, "miniprogram")).toContain("wx.navigateBack")
    expect(bodyOf(i, "flutter")).toContain("Navigator.of(context).maybePop()")
  })

  it("back：老字段 back:true 也走同一条路（不依赖新 action 字段）", () => {
    const legacy = docToIr(
      doc({
        pages: [
          page({ id: "page1", name: "首页", bg: "#FFFFFF", comps: [comp("primary", { id: "btn", text: "按钮", x: 16, y: 20, back: true })] }),
          page({ id: "page2", name: "详情页", comps: [comp("title", { id: "t", text: "内容" })] }),
        ],
      }),
      { title: "动作", platform: "web" },
    )
    const viaAction = actionIr({ kind: "back" })
    expect(JSON.stringify(legacy)).toBe(JSON.stringify(viaAction))
    for (const target of PLATFORMS) {
      expect(JSON.stringify(exportIr(legacy, target)), target).toBe(JSON.stringify(exportIr(viaAction, target)))
    }
  })

  /* ---- url ---- */

  it("url：六端都落成各自惯用的外链打开", () => {
    const i = actionIr({ kind: "url", url: "https://dji.com" })
    expect(bodyOf(i, "web")).toContain('data-url="https://dji.com"')
    expect(bodyOf(i, "web")).toContain("window.open")
    expect(bodyOf(i, "react")).toContain('window.open("https://dji.com", "_blank", "noopener")')
    expect(bodyOf(i, "android")).toContain("Intent(Intent.ACTION_VIEW, Uri.parse(\"https://dji.com\"))")
    expect(bodyOf(i, "ios")).toContain('openURL(url)')
    expect(bodyOf(i, "ios")).toContain('@Environment(\\.openURL)')
    expect(bodyOf(i, "miniprogram")).toContain("wx.setClipboardData")
    expect(bodyOf(i, "flutter")).toContain("onOpenUrl('https://dji.com')")
    expect(bodyOf(i, "flutter")).toContain("url_launcher")
  })

  it("url：裸域名补协议后仍能导出", () => {
    const i = actionIr({ kind: "url", url: "dji.com" })
    expect(i.screens[0].nodes[0].action).toEqual({ kind: "url", url: "https://dji.com" })
    expect(bodyOf(i, "web")).toContain("https://dji.com")
  })

  /* ---- toggle ---- */

  it("toggle：六端都落成切换状态", () => {
    const i = actionIr({ kind: "toggle", value: "dark" })
    expect(bodyOf(i, "web")).toContain('data-action="toggle"')
    expect(bodyOf(i, "react")).toContain("setToggles(")
    expect(bodyOf(i, "android")).toContain('onToggle("dark")')
    expect(bodyOf(i, "ios")).toContain('etdToggle("dark")')
    expect(bodyOf(i, "miniprogram")).toContain("this.setData({ ['toggles.' + key]: !on })")
    expect(bodyOf(i, "flutter")).toContain("onToggle('dark')")
  })

  /* ---- sheet ---- */

  it("sheet：六端都落成弹层", () => {
    const i = actionIr({ kind: "sheet", value: "详情" })
    expect(bodyOf(i, "web")).toContain("<dialog")
    expect(bodyOf(i, "web")).toContain("showModal()")
    expect(bodyOf(i, "react")).toContain('role="dialog"')
    expect(bodyOf(i, "android")).toContain("etdSheet = \"详情\"")
    expect(bodyOf(i, "ios")).toContain(".sheet(isPresented:")
    expect(bodyOf(i, "miniprogram")).toContain("this.setData({ sheet:")
    expect(bodyOf(i, "flutter")).toContain("showModalBottomSheet(")
  })

  /* ---- toast ---- */

  it("toast：六端都落成轻提示", () => {
    const i = actionIr({ kind: "toast", value: "已保存" })
    expect(bodyOf(i, "web")).toContain('data-layer="toast"')
    expect(bodyOf(i, "react")).toContain('role="status"')
    expect(bodyOf(i, "android")).toContain("Toast.makeText(LocalContext.current, \"已保存\", Toast.LENGTH_SHORT).show()")
    expect(bodyOf(i, "ios")).toContain(".alert(\"提示\"")
    expect(bodyOf(i, "miniprogram")).toContain("wx.showToast(")
    expect(bodyOf(i, "flutter")).toContain("ScaffoldMessenger.of(context).showSnackBar(SnackBar(")
  })

  /* ---- scroll ---- */

  it("scroll：六端都落成滚动到目标", () => {
    const i = actionIr({ kind: "scroll", value: "bottom" })
    expect(bodyOf(i, "web")).toContain("scrollIntoView(")
    expect(bodyOf(i, "react")).toContain('document.getElementById("bottom")?.scrollIntoView(')
    expect(bodyOf(i, "android")).toContain('onScroll("bottom")')
    expect(bodyOf(i, "ios")).toContain("ScrollViewReader")
    expect(bodyOf(i, "ios")).toContain("proxy.scrollTo(target, anchor: .top)")
    expect(bodyOf(i, "miniprogram")).toContain("wx.pageScrollTo(")
    expect(bodyOf(i, "flutter")).toContain("onScroll('bottom')")
  })

  /* ---- 安全：非法 URL 一律落空 ---- */

  it("★ 安全：javascript: 之类非法 URL 在六端产物里一个字符都不出现", () => {
    for (const bad of ["javascript:alert(1)", "JavaScript:alert(1)", "data:text/html,<script>", "vbscript:x", "file:///etc/passwd", "java\nscript:alert(1)"]) {
      const i = actionIr({ kind: "url", url: bad })
      expect(i.screens[0].nodes[0].action, bad).toEqual({ kind: "url", url: undefined })
      for (const target of PLATFORMS) {
        const body = bodyOf(i, target)
        expect(body, target + " / " + bad).not.toContain("javascript:")
        expect(body, target + " / " + bad).not.toContain("data:text/html")
        expect(body, target + " / " + bad).not.toContain("vbscript:")
      }
    }
  })

  it("安全：手工构造的 IR（绕过 docToIr 的清洗）也不会导出 javascript:", () => {
    // IR 可能来自导入的工程文件或 Agent 协议，导出层必须自己再过一次闸
    const dirty: Ir = JSON.parse(JSON.stringify(actionIr({ kind: "url", url: "https://ok.com" })))
    dirty.screens[0].nodes[0].action = { kind: "url", url: "javascript:alert(1)" }
    for (const target of PLATFORMS) expect(bodyOf(dirty, target), target).not.toContain("javascript:")
  })

  it("安全：非法 URL 时不产出任何指向它的绑定或处理代码", () => {
    const i = actionIr({ kind: "url", url: "javascript:alert(1)" })
    const none = actionIr({ kind: "none" })
    for (const target of PLATFORMS) {
      // 非法外链等价于「没配动作」—— 与 kind:none 的产物逐字节相同
      expect(JSON.stringify(exportIr(i, target)), target).toBe(JSON.stringify(exportIr(none, target)))
    }
    expect(bodyOf(i, "web")).not.toContain('data-url="')
    expect(bodyOf(i, "miniprogram")).not.toContain('data-url="')
    expect(bodyOf(i, "android")).not.toContain("Intent(")
  })

  /* ---- none 与逐字节不变 ---- */

  it("★ none：与「根本没写 action 字段」的文档在六端逐字节相同", () => {
    const withNone = actionIr({ kind: "none" })
    const without = docToIr(
      doc({
        pages: [
          page({ id: "page1", name: "首页", bg: "#FFFFFF", comps: [comp("primary", { id: "btn", text: "按钮", x: 16, y: 20 })] }),
          page({ id: "page2", name: "详情页", comps: [comp("title", { id: "t", text: "内容" })] }),
        ],
      }),
      { title: "动作", platform: "web" },
    )
    expect(JSON.stringify(withNone)).toBe(JSON.stringify(without))
    for (const target of PLATFORMS) {
      expect(JSON.stringify(exportIr(withNone, target)), target).toBe(JSON.stringify(exportIr(without, target)))
    }
  })

  it("★ 无动作时不会多出任何动作相关的 import / 运行时代码", () => {
    const plain = docToIr(doc({ pages: [page({ comps: [comp("primary", { id: "b" })] })] }))
    for (const target of PLATFORMS) {
      const body = bodyOf(plain, target)
      for (const marker of ["data-action", "onToggle", "onScroll", "etdSheet", "etdAlert", "onOpenUrl", "showModal", "Toast.makeText", "scrollIntoView", "navigateBack", "wx.showToast", "wx.pageScrollTo", "url_launcher", "useState<Record"]) {
        expect(body, target + " / " + marker).not.toContain(marker)
      }
    }
  })

  /**
   * 逐行 diff 探针：同一份文档分别以「无 action」与「七种动作齐全」导出，
   * 证明**差异只在动作相关行**。
   *
   * 做法：对每个文件取「去掉缩进后的行多重集合」，要求无 action 版的每一行
   * 在有 action 版里出现至少同样多次。唯一允许变化的是**函数签名/参数列表**
   * —— 那是承载新回调必须变宽的地方（`fun X(onNavigate, onBack, …)`、
   * `const X({super.key, required this.onNavigate, this.onToggle})`、
   * `<Current onNavigate={…} onBack={…} />`）。
   * 除签名外的非动作行差异必须为 0。
   */
  it("★ 差异只在动作相关行：非签名的非动作行差异为 0", () => {
    const shell = (extra: Record<string, unknown>[]) =>
      doc({
        pages: [
          page({
            id: "page1",
            name: "首页",
            bg: "#FEF7FF",
            comps: [
              comp("appbar", { id: "a", text: "发现", x: 0, y: 0, w: 412, h: 88 }),
              comp("primary", { id: "b", text: "登录", x: 16, y: 200, w: 180, h: 54 }),
              comp("card", { id: "c", text: "今日精选", x: 16, y: 300, w: 380, h: 200 }),
              ...extra.map((p, i) => comp("button", { id: "x" + i, text: "T" + i, x: 16, y: 600 + i * 60, ...p } as never)),
            ],
          }),
        ],
      })
    const without = shell([])
    const with7 = shell([
      { action: { kind: "back" } },
      { action: { kind: "url", url: "https://dji.com" } },
      { action: { kind: "toggle", value: "dark" } },
      { action: { kind: "sheet", value: "详情" } },
      { action: { kind: "toast", value: "已保存" } },
      { action: { kind: "scroll", value: "bottom" } },
    ])
    const opts = { title: "P", platform: "web" as const }
    const a = docToIr(without, opts)
    const b = docToIr(with7, opts)

    /** 函数签名 / 路由分发行：新增回调参数必然让它变宽，视为动作相关 */
    const SIGNATURE =
      /fun \w+\(|"[^"]+": \w+\(|export function \w+\(\{|const \w+\(\{|const \w+: Record<|export interface |  const \w+\(|  final |  var \w|  const \[|<Current |Screen\(onNavigate|^}$/

    for (const target of PLATFORMS) {
      const ma = Object.fromEntries(exportIr(a, target).files.map((f) => [f.path, f.content]))
      const mb = Object.fromEntries(exportIr(b, target).files.map((f) => [f.path, f.content]))
      for (const path of Object.keys(ma)) {
        const count = (src: string) => {
          const m = new Map<string, number>()
          for (const l of src.split("\n")) {
            const k = l.trim()
            m.set(k, (m.get(k) || 0) + 1)
          }
          return m
        }
        const ca = count(ma[path])
        const cb = count(mb[path] || "")
        const stray: string[] = []
        for (const [line, n] of ca) {
          // 空行、组件计数与签名行不计
          if (!line || /\d+ 组件/.test(line) || SIGNATURE.test(line)) continue
          for (let k = n - (cb.get(line) || 0); k > 0; k--) stray.push(line)
        }
        expect(stray.slice(0, 3), target + " / " + path).toEqual([])
      }
    }
  })

  /* ---- 非按钮 kind 也能带动作 ---- */

  it("非按钮组件（card）带动作时，六端都找得到对应的点击处理", () => {
    const i = actionIr({ kind: "toast", value: "已保存" }, { id: "card1", kind: "card", w: 380, h: 120 } as never)
    expect(i.screens[0].nodes[0].kind).toBe("card")
    expect(bodyOf(i, "android")).toContain(".clickable { Toast.makeText(")
    expect(bodyOf(i, "ios")).toContain(".onTapGesture { etdAlert = \"已保存\" }")
    expect(bodyOf(i, "web")).toContain('data-action="toast"')
    expect(bodyOf(i, "react")).toContain("setToast(")
  })

  /* ---- 确定性 ---- */

  it("确定性：带全部七种动作的文档在六端连续导出两次逐字节相同", () => {
    const all = docToIr(
      doc({
        pages: [
          page({
            id: "page1",
            name: "首页",
            comps: [
              comp("primary", { id: "a1", text: "跳转", x: 16, y: 20, action: { kind: "goto", target: "page2" } as never }),
              comp("ghost", { id: "a2", text: "返回", x: 16, y: 100, action: { kind: "back" } as never }),
              comp("button", { id: "a3", text: "外链", x: 16, y: 180, action: { kind: "url", url: "https://dji.com" } as never }),
              comp("button", { id: "a4", text: "开关", x: 16, y: 260, action: { kind: "toggle", value: "dark" } as never }),
              comp("button", { id: "a5", text: "面板", x: 16, y: 340, action: { kind: "sheet", value: "详情" } as never }),
              comp("button", { id: "a6", text: "提示", x: 16, y: 420, action: { kind: "toast", value: "已保存" } as never }),
              comp("button", { id: "a7", text: "滚动", x: 16, y: 500, action: { kind: "scroll", value: "bottom" } as never }),
            ],
          }),
          page({ id: "page2", name: "详情页", comps: [comp("title", { id: "t", text: "内容" })] }),
        ],
      }),
    )
    for (const target of PLATFORMS) {
      expect(JSON.stringify(exportIr(all, target)), target).toBe(JSON.stringify(exportIr(all, target)))
    }
  })

  it("六端结构一致：七种动作一个平台都不漏实现", () => {
    const all = docToIr(
      doc({
        pages: [
          page({
            id: "page1",
            name: "首页",
            comps: [
              comp("button", { id: "a2", text: "返回", x: 16, y: 100, action: { kind: "back" } as never }),
              comp("button", { id: "a3", text: "外链", x: 16, y: 180, action: { kind: "url", url: "https://dji.com" } as never }),
              comp("button", { id: "a4", text: "开关", x: 16, y: 260, action: { kind: "toggle", value: "dark" } as never }),
              comp("button", { id: "a5", text: "面板", x: 16, y: 340, action: { kind: "sheet", value: "详情" } as never }),
              comp("button", { id: "a6", text: "提示", x: 16, y: 420, action: { kind: "toast", value: "已保存" } as never }),
              comp("button", { id: "a7", text: "滚动", x: 16, y: 500, action: { kind: "scroll", value: "bottom" } as never }),
            ],
          }),
        ],
      }),
    )
    // 每个平台对每种动作都要有自己的特征串（六格都不许空）
    const marks: Record<Parameters<typeof exportIr>[1], string[]> = {
      web: ["history.back()", "window.open", 'data-action="toggle"', "<dialog", 'data-layer="toast"', "scrollIntoView("],
      react: ["onBack?.()", "window.open", "setToggles(", "setSheet(", "setToast(", "scrollIntoView("],
      android: ["onBack()", "Intent(Intent.ACTION_VIEW", "onToggle(", "etdSheet = ", "Toast.makeText(", "onScroll("],
      ios: ["dismiss()", "openURL(url)", "etdToggle(", "etdSheet = ", 'etdAlert = ', "etdScroll("],
      miniprogram: ["wx.navigateBack", "wx.setClipboardData", "this.setData({ ['toggles.", "this.setData({ sheet:", "wx.showToast(", "wx.pageScrollTo("],
      flutter: ["Navigator.of(context).maybePop()", "onOpenUrl(", "onToggle(", "showModalBottomSheet(", "showSnackBar(", "onScroll("],
    }
    for (const target of PLATFORMS) {
      const body = bodyOf(all, target)
      for (const m of marks[target]) expect(body, target + " 缺 " + m).toContain(m)
    }
  })

  it("产物里不含 DTCG 花括号引用语法（动作没破坏既有约束）", () => {
    const i = actionIr({ kind: "sheet", value: "详情" })
    for (const target of PLATFORMS) {
      for (const f of exportIr(i, target).files) expect(f.content, target + " " + f.path).not.toMatch(/\{(semantic|component)\.[^}]+\}/)
    }
  })
})
