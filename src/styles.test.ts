/**
 * 令牌层（`src/styles.css`）的守卫测试。
 *
 * 为什么字体要单独守：
 * **字体加载失败是完全静默的。** 路径写错、包没装、构建阈值被调低 ——
 * 浏览器一律悄悄回退 `system-ui`，控制台不报错、构建不警告、jsdom 测试测不到
 * （它读不到外部样式表）。等到肉眼发现"界面好像变难看了"，已经无从追溯。
 *
 * 所以下面每条断言都对应一个具体的静默失败模式，不是形式检查。
 */
import { describe, expect, it } from "vitest"
// 仓库没装 @types/node，node 内置模块只在测试里用（惯例见 SettingsPanel.test.tsx）
// @ts-expect-error node:fs 没有类型声明
import { readFileSync, existsSync, statSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"

declare const process: { cwd: () => string }

const css = readFileSync(resolve(process.cwd(), "src", "styles.css"), "utf8")

/**
 * 先剥注释再查规则。
 *
 * 与 `styles-contrast.test.ts` / `check-css-vars.mjs` 同一个坑：
 * 注释里出现 `--x:#hex;` 或某个属性名，会被当成真声明读走。
 * 这里尤其要紧 —— `ruleHas()` 断言的是「这条规则**含**某段文本」，
 * 注释里提一嘴就足以让它**恒绿**。恒绿的断言等于没测。
 *  剥注释必须保行数。
 */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + " ".repeat(Math.max(0, m.length - p1.length)))
}
const cssCode = stripComments(css)
const viteCfg = readFileSync(resolve(process.cwd(), "vite.config.ts"), "utf8")

/** 从 `--name:` 或 `--name: ` 起读到分号为止 */
function token(name: string): string {
  const m = new RegExp("--" + name + ":([^;]+);").exec(css)
  return m ? m[1].trim() : ""
}

/** 从 `selector{` 起取出块内容（不处理嵌套，够用即可）。已剥注释。 */
function rule(selector: string): string {
  const i = cssCode.indexOf(selector + "{")
  if (i < 0) return ""
  const end = cssCode.indexOf("}", i)
  return cssCode.slice(i + selector.length + 1, end)
}

/** 该选择器的规则里有没有出现某段文本 */
function ruleHas(selector: string, needle: string): boolean {
  return rule(selector).includes(needle)
}

/**
 * 该选择器里 `prop` 的**生效值**，跟着 `var(--x)` 解析一层。
 *
 * 为什么需要这一层：守卫要断言的是「body 上的数字必须用等宽字形」，
 * 而 `font-variant-numeric:var(--tnum)` 与 `font-variant-numeric:tabular-nums`
 * 的计算值完全相同。断言字面量的话，令牌化一改就红 —— 红的是守卫不是代码。
 *
 * 只跟一层 `var()`：够用，且不会变成一个半吊子的 CSS 解析器。
 * 代价是 `--tnum:foo` 里的 `foo` 不会再往下追一层，但那种令牌本来就不该存在。
 */
function ruleProp(selector: string, prop: string): string {
  const m = new RegExp(prop + ":([^;]+)").exec(rule(selector))
  if (!m) return ""
  return m[1].trim().replace(/var\(\s*--([a-z0-9-]+)\s*\)/gi, (_, name: string) => token(name))
}

describe("令牌层 · 编辑器 UI 字体（Inter）", () => {
  /** @font-face 的声明体。不做完整 CSS 解析，但要拿到 src 与字重范围 */
  const face = /@font-face\s*\{([^}]*)\}/.exec(css)
  const faceBody = face ? face[1] : ""
  const srcSpec = /url\("([^"]+)"\)/.exec(faceBody)
  const SPEC = srcSpec ? srcSpec[1] : ""

  it("@font-face 存在且声明了 InterVar", () => {
    expect(face, "styles.css 里没有 @font-face —— 字体没接上").toBeTruthy()
    expect(faceBody).toContain('"InterVar"')
  })

  it("src 指向 fontsource 的可变字重文件，且该文件真实存在", () => {
    expect(SPEC, "读不到 src 的 url()").toBeTruthy()
    expect(SPEC).toContain("@fontsource-variable/inter/")
    // 必须是可变字重文件（-wght-），固定字重文件只有两个字重，字重轴会缺
    expect(SPEC, "src 不是可变字重文件（缺 -wght-），可变字重轴就没了").toContain("-wght-")
    // 必须落在 latin 子集上：CJK 子集 400–600KB，且只覆盖界面词典，画布文案会回退
    expect(SPEC, "src 不是 latin 子集").toContain("latin")

    const onDisk = resolve(process.cwd(), "node_modules", SPEC)
    expect(existsSync(onDisk), "字体文件不存在：" + SPEC + "（pnpm install 过了吗）").toBe(true)
  })

  it("磁盘上的文件是真 woff2（魔数 wOF2），不是占位空文件", () => {
    const buf = readFileSync(resolve(process.cwd(), "node_modules", SPEC))
    expect(buf.subarray(0, 4).toString("hex"), "魔数不对，文件不是 woff2").toBe("774f4632")
    expect(buf.length, "字体小得可疑，可能是空壳").toBeGreaterThan(20 * 1024)
  })

  it("字重轴覆盖 100–900 全域（收窄范围会让中高字重静默回退）", () => {
    // 一个文件覆盖全部字重，所以这里必须是区间值，不能是单个数字
    expect(faceBody).toMatch(/font-weight:\s*100\s+900\s*;/)
  })

  it("--font-ui 存在，InterVar 在**最前**，且以 sans-serif 收尾", () => {
    const f = token("font-ui")
    expect(f, "--font-ui 令牌缺失").toBeTruthy()
    // InterVar 必须在最前，否则拉丁与数字根本不会走 Inter
    expect(f.startsWith('"InterVar"'), "InterVar 不在最前，CJK 兜底会把它挤掉").toBe(true)
    // 合法字体栈必须以通用族收尾，否则某些平台会掉到浏览器默认衬线体
    expect(/,\s*sans-serif$/.test(f), "--font-ui 没有以 sans-serif 收尾").toBe(true)
  })

  it("--font-ui 里 CJK 兜底齐全（缺了中文会掉进浏览器兜底字体）", () => {
    const f = token("font-ui")
    for (const fam of ["PingFang SC", "Microsoft YaHei", "Noto Sans SC"]) {
      expect(f, "CJK 兜底缺 " + fam).toContain(fam)
    }
  })

  it("body 用 var(--font-ui)，没有另抄一份字面量字体栈（单一真相）", () => {
    expect(ruleHas("body", "font-family:var(--font-ui)")).toBe(true)
    // body 里不得再出现 InterVar 字面量 —— 那会与令牌分叉
    expect(rule("body")).not.toContain("InterVar")
    // 也不该残留旧的系统字体栈起点
    expect(rule("body")).not.toContain("Segoe UI Variable Text")
  })

  it("★ body 开了 tabular-nums（换字体的必要补偿，不是排版美化）", () => {
    // 实测：Inter 默认比例数字，逐位宽 25.24/16.27/23.74/24.75；
    // 开 tnum 后全是 25.94。原先的系统字体默认就等宽，
    // 所以不写这一行 = 悄悄拆掉检查器 x/y/w/h 与状态栏坐标的对齐前提。
    expect(ruleProp("body", "font-variant-numeric"), "body 缺 tabular-nums").toBe("tabular-nums")
  })

  // 字距刻度。下面两条守的不是「好不好看」，是那条**不变式**本身 ——
  // 它正是深色块存在的理由，字面量一旦被谁手工改回去就静默失效，而失效的后果是
  // 「深色看着有点糊」，没有任何报错能指回来。
  const TRACKING_ROLES = ["display", "title", "body", "label", "meta", "eyebrow"] as const

  it("字距刻度：两套外壳都声明全 6 个角色", () => {
    const darkBlock = css.split('html[data-shell="dark"]')[1] ?? ""
    for (const role of TRACKING_ROLES) {
      expect(token(`tr-${role}`), `浅色缺 --tr-${role}`).not.toBe("")
      //  断言必须打在**匹配结果**上，不能打在 `m?.[1]?.trim()` 上：
      // 正则不匹配时那是 `undefined`，而 `expect(undefined).not.toBe("")` 是**绿的** ——
      // 这条断言会变成恒真，等于没写（AGENTS.md：「恒绿的断言等于没测」）。
      expect(new RegExp(`--tr-${role}:([^;]+);`).test(darkBlock), `深色缺 --tr-${role}`).toBe(true)
    }
  })

  it("字距刻度：深色的每个值都不比浅色更紧（浅字深底要补偿）", () => {
    // impeccable/reference/typeset.md：深色表面上的浅色文字要在字距上补偿。
    // 数值越小 = 越紧；深色值必须 >= 浅色值。
    for (const role of TRACKING_ROLES) {
      const light = parseFloat(token(`tr-${role}`).replace("em", ""))
      const dark = parseFloat(
        (new RegExp(`--tr-${role}:([^;]+);`).exec(css.split('html[data-shell="dark"]')[1] ?? "")?.[1] ?? "0em").replace(
          "em",
          "",
        ),
      )
      expect(dark, `--tr-${role} 深色(${dark}) 比浅色(${light}) 更紧，浅字会更糊`).toBeGreaterThanOrEqual(light)
    }
  })

  it("★ 画布侧没被编辑器字体污染", () => {
    // 设计工具绝不该把自己的字体强加到用户的设计上。
    // 画布组件走 node.tsx 内联的 fontFamily: fam（来自 fontFor(m3)）。
    const node = readFileSync(resolve(process.cwd(), "src", "node.tsx"), "utf8")
    expect(node, "node.tsx 不再内联 fontFamily，画布会继承外壳字体").toMatch(/fontFamily:\s*fam/)
    // .theme-* 四行是画布侧的皮肤字体，也不得指向 --font-ui
    for (const skin of ["glass", "clay", "mui", "wild"]) {
      expect(ruleHas(".theme-" + skin, "--font-ui"), skin + " 皮肤被指向了编辑器字体").toBe(false)
    }
    expect(ruleHas(".etd-screen", "--font-ui")).toBe(false)
    expect(ruleHas(".etd-comp", "--font-ui")).toBe(false)
  })

  it("★ 构建仍会把字体 base64 内联进产物", () => {
    // 这是字体能进产物的**唯一机制**。assetsInlineLimit 被调低
    // （比如有人为了产物瘦身改成默认 4096）→ 47KB 的 woff2 不再内联
    // → 产物里多出一个 .woff2 文件 → 离线打开时字体失效。
    // 症状是"本地开发看着正常，发给别人就变字体"，极难归因。
    //
    //  这里原来还断言存在 `viteSingleFile`（单文件产物插件）。Tauri 移植后**故意去掉了**：
    //   桌面应用的页面由应用包通过 `tauri://` / `http://tauri.localhost` 提供，
    //   不再要求「双击一个 index.html 就能离线打开」，单文件插件连同它那套
    //   `assetsInlineLimit: 1e8` 的极端内联一起失去了意义。
    //   真正守住离线字体的是下面这两条 assetsInlineLimit 断言 —— 它们没变，
    //   而且才是**机制**；viteSingleFile 只是旧机制的一个实现细节。
    //   （同时 AGENTS.md 不变量 7「单文件产物是核心卖点」已随本次移植作废。）
    const lim = /assetsInlineLimit:\s*(\d+)/.exec(viteCfg)
    expect(lim, "vite.config.ts 没有显式设 assetsInlineLimit").toBeTruthy()
    expect(Number(lim![1]), "assetsInlineLimit 太小，47KB 的 woff2 不会被内联").toBeGreaterThan(64 * 1024)
  })

  it("字体文件体积维持在预算内（超了先想 latin-ext，不要换 CJK 子集）", () => {
    const size = statSync(resolve(process.cwd(), "node_modules", SPEC)).size
    // 当前 47.1KB。base64 后约 63KB，是单文件产物里最大的一块新增。
    // 上限放到 80KB 是为了给字形微调留余量，同时挡住"顺手换成全量字体"这种 10 倍膨胀。
    expect(size, "字体涨到 " + Math.round(size / 1024) + "KB，超出 latin 子集的合理范围").toBeLessThan(80 * 1024)
  })
})