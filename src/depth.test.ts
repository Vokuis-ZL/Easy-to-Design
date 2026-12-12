/**
 * 景深分区守卫 —— 「区 0 外壳不得有投影 / 模糊」。
 *
 * ## 为什么需要这个文件
 *
 * AGENTS.md 的景深表把界面分成三层：
 *   区 0 外壳  顶栏 / 状态栏 / 左 dock 大卡 / 右栏面板 / 顶栏各控件组
 *              = 纯 `--surf` 表面，只用 1px `--line` 分隔，**无投影、无 backdrop-filter**
 *   区 1 画布  只有浮在画布上的东西允许投影（画框、HUD、拖拽幽灵、度量片）
 *   区 2 浮层  模态 / 菜单 / HUD，`--sh-4` + hairline；模糊只加在**遮罩**上，不加在卡片上
 *
 * 这条规则**没有任何机器能守**：
 *   · jsdom 读不到外部样式表（`vitest` 默认 `css:false`），组件测试一律看不到投影
 *   · `check-css-ownership.mjs` 只查「字面重复类名 / dock 骨架泄漏 / 卡内嵌套滚动」
 *   · 于是「把 `--sh-2` 加回 `.etd-sheet`」是完全合法的一行改动，
 *     tsc 过、eslint 过、2400 个测试全绿 —— 界面却多出一层不该有的浮起。
 *
 * ## 真实翻车（本次修的就是它）
 *
 * 外壳从「玻璃浮卡」改成「扁平区 0」时，只去了 `backdrop-filter` 和 `glass`，
 * **`box-shadow` 全留在原地**。为什么一直没被看见：
 * 浅色 `--sh-2` 只有 **7%** 透明度（几乎隐形），
 * 深色 `--sh-2` 是 **46% 纯黑 + 5% 白环** —— 同一个声明在深色下才突然变成重投影。
 * 于是同一个值在浅色下验证过、深色下没人验证，四个区域同时「看起来重叠」。
 *
 * 更麻烦的是它不是一处而是**散落在五个文件**：
 *   shell.css     `.etd-sheet` `--shd-panel`、`.etd-rail` `--shd-rail`、hover 冒影若干
 *   inspector.css `.etd-right>.pill` `--sh-1`（把 shell.css 特意去掉的投影又加了回来）
 *   styles.css    同名规则的**第二份真相**（`.etd-sheet` / `.etd-theme` / `.etd-sw`）
 * 归属表允许 `inspector.css` 写 `.etd-right*`，所以「两个主人」守卫也拦不住它。
 *
 * ## 判据为什么是「解析规则块」而不是「grep 一下选择器」
 *
 * 规则合法跨行（`{` 在一行、`}` 在十几行之后），而且同一选择器会在多个文件里
 * 各出现一次（基线 `styles.css` + 覆盖层 `ui/*.css`）。
 * 所以必须：① 先剥注释 ② 扫出每个文件的**全部规则块** ③ 在块里找 `box-shadow` 声明。
 * 不剥注释的话，本文件自己解释规则的注释会逐字命中禁令（AGENTS.md 记过一次恒红）。
 */
import { describe, expect, it } from "vitest"
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"

declare const process: { cwd: () => string }

const FILES = [
  "styles.css",
  "ui/shell.css",
  "ui/canvas.css",
  "ui/inspector.css",
  "ui/library.css",
  "ui/floats.css",
  "ui/newproject.css",
  "ui/fxbits.css",
  "ui/devmonitor.css",
  "ui/launcher.css",
  "ui/ai.css",
  "ui/collab.css",
  "inspiration/styles/detail.css",
]

/**  必须先剥注释：本文件与被改的 CSS 里都大量引用被禁写法本身。
 *   用空格替换而不是直接删 —— 直接删会让注释里的换行消失、行号整体前移，
 *     于是报错指向一个完全无关的行（"恒绿的守卫更糟"的同类坑：恒红的守卫更糟）。 */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
}

/**
 * 区 0 外壳成员。
 *
 *  刻意**不含** `.etd-btn-primary`：AGENTS.md 明文允许导出按钮保留 `--sh-1/2`
 * （它是强调动作，不是外壳表面）。把它列进来这条守卫就会逼人做错事。
 *  也不含 `.etd-btn` 的静止态：它那条 `alpha .05` 的发丝影是有意保留的
 * （代码里有注释说明），近乎隐形；守卫只拦 hover/active 态**凭空冒出来**的影。
 */
const ZONE0 = [".etd-top", ".etd-status", ".etd-sheet", ".etd-rail", ".etd-panel", ".etd-right", ".pill"]

interface Rule {
  file: string
  line: number
  sel: string
  body: string
}

/** 扫出全部规则块（跨行安全） */
function rulesOf(file: string): Rule[] {
  const abs = resolve(process.cwd(), "src", file)
  const src = stripComments(readFileSync(abs, "utf8"))
  const out: Rule[] = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(src))) {
    const sel = m[1].trim()
    if (!sel || sel.startsWith("@") || sel.includes("{")) continue
    out.push({
      file,
      line: src.slice(0, m.index).split("\n").length,
      sel,
      body: m[2],
    })
  }
  return out
}

const ALL: Rule[] = FILES.flatMap(rulesOf)

/** 取某条规则里的 `box-shadow` 声明值（没有则 null） */
function shadowOf(body: string): string | null {
  const m = body.match(/(?:^|;)\s*box-shadow\s*:\s*([^;]+)/)
  return m ? m[1].trim() : null
}

/**
 * 收集 `:root` 与 `[data-shell="dark"]` 里的自定义属性 → 值。
 *
 *  深浅两套都要收：`--sh-*` 在浅色是 7% 透明度（几乎隐形）、
 *   在深色是 46% 纯黑 —— 只看 `:root` 会漏掉「深色下才暴露」的那一类，
 *   而那恰恰是本守卫要拦的东西。
 */
function collectTokens(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const f of FILES) {
    const src = stripComments(readFileSync(resolve(process.cwd(), "src", f), "utf8"))
    const re = /(:root|\[data-shell="dark"\]|\[data-motion="reduced"\])\s*\{([^{}]*)\}/g
    let m: RegExpExecArray | null
    while ((m = re.exec(src))) {
      const body = m[2]
      const d = /(--[\w-]+)\s*:\s*([^;]+)/g
      let t: RegExpExecArray | null
      while ((t = d.exec(body))) {
        // 后写的块（深色）覆盖先写的（浅色）—— 保守取向：任一套里有投影就算有
        if (!(t[1] in out)) out[t[1]] = t[2].trim()
        else out[t[1]] = pickWorst(out[t[1]], t[2].trim())
      }
    }
  }
  return out
}

/** 两个值里取「更像投影」的那个（任一有模糊就算有） */
function pickWorst(a: string, b: string): string {
  return rawIsDrop(a) ? a : rawIsDrop(b) ? b : a
}

/**
 * 不做变量替换的裸判断（只看字面 px）。
 *
 *  `box-shadow` 一词被用来表达两件不同的事，必须分开：
 *   ① 投影（drop shadow）：**模糊半径 > 0**。区 0 禁止。
 *   ② 环 / 内嵌发丝线（ring / inset hairline）：`0 0 0 1px var(--line)`、
 *      `inset 0 1px 0 rgba(...)`，**模糊半径恒为 0**。
 *      AGENTS.md 景深表对区 0 的要求恰恰是「只用 1px `--line` 分隔」——
 *      也就是说零模糊的环是区 0 **唯一被批准**的分隔方式，不能一并禁掉。
 *
 * 早期版本只判 `!== "none"`，把 `0 0 0 1px var(--accent)` 这类选中环也判成违规，
 * 于是守卫逼人去删选中态的环 —— 那会把界面改坏，而守卫自己还理直气壮。
 */
function rawIsDrop(value: string): boolean {
  if (value === "none") return false
  for (const layer of value.split(/,(?![^(]*\))/)) {
    //  只解析**颜色函数之前**的前缀。
    //   原因：CSS 的第一个偏移量通常省略单位写成裸 `0`（`0 2px 10px rgba(...)`），
    //   而用 `-?\d*\.?\d+px` 去抓，`0` 因为没有 `px` 根本匹配不上 ——
    //   于是 `0 2px 10px` 只抓到 `['2px','10px']`，长度不足 3 被跳过，
    //   **本项目最常用的投影写法从来没有被判成投影**。
    //   守卫 10/10 全绿、五个变异全部确认生效却一个都没抓住，就是这么来的。
    //
    //   也不能图省事改成「px 可选」：`rgba(0,0,0,.46)` 里的 `0` / `.46`
    //   会被当成数值混进来，blur 取到什么全看运气。
    //   在第一个 `(` 处截断，就把颜色参数整个排除在外了。
    const prefix = layer.split("(")[0]
    const nums = prefix.match(/-?\d*\.?\d+/g)
    if (!nums || nums.length < 3) continue
    if (parseFloat(nums[2]) > 0) return true
  }
  return false
}

const TOKENS = collectTokens()

/**
 * 这个 `box-shadow` 是否产生了**投影**（真的会往外洇一层暗）。
 *
 *  本守卫最容易错的一处，而且错得很隐蔽：`box-shadow` 绝大多数是**令牌间接**的
 *    —— 写的是 `var(--sh-2)` 而不是字面的 `0 2px 10px …`。
 *    早期版本直接拿值去匹配 px，**结果一个都匹配不到**，于是
 *    `var(--shd-panel)`、`var(--sh-1)`、`var(--sh-2)` 全被判成「无害的环」——
 *    而这几个恰恰是本项目用得最多的投影写法。守卫 10/10 全绿，
 *    四个变异全部确认生效却一个都没抓住。**恒绿的守卫比没有守卫更糟。**
 *    现在必须先把 `var(--x)` 展开再判断。
 *
 *  展开不了时**必须判成违规**（fail closed）：一个解析不出来的令牌可能藏着任何东西，
 *    「查不到就放过」等于把守卫最该抓的那一类漏光。
 */
function isDropShadow(value: string): boolean {
  let v = value.trim()
  for (let i = 0; i < 5; i++) {
    const m = v.match(/var\(\s*(--[\w-]+)\s*(?:,([^)]*))?\)/)
    if (!m) break
    const name = m[1]
    const resolved = TOKENS[name]
    if (resolved === undefined) return true // fail closed
    v = v.replace(m[0], resolved + (m[2] ? `,${m[2]}` : ""))
  }
  if (/var\(/.test(v)) return true // 还有没展开完的 var —— 同样 fail closed
  return rawIsDrop(v)
}

/**
 * 选择器是否**指向这个元素本身**（而不是它的某个后代）。
 *
 *  `.etd-sheet .etd-theme.on` 里也"提到了" `.etd-sheet`，但它管的是色块，
 *   不是大卡本身。用「是否提到」判会把整条规则的 box-shadow 算到大卡头上。
 *   所以只看每个复合选择器的**最后一个成分**里有没有这个类。
 */
function targets(rule: Rule, cls: string): boolean {
  const bare = cls.replace(/^\./, "")
  return rule.sel
    .split(",")
    .some((part) => {
      const last = part.trim().split(/\s+|>/).pop() ?? ""
      return new RegExp("\\." + bare + "(?![\\w-])").test(last)
    })
}

describe("景深 · 区 0 外壳不得有投影", () => {
  /**
   *  刻意豁免 `.etd-rail-label`：它是 rail 的 tooltip，属**区 2 浮层**，
   *    投影是它该有的（浮层就该从表面上浮起来）。
   *    把它禁掉会逼人把 tooltip 拍平在面板上，反而更糟。
   */
  for (const cls of ZONE0) {
    it(`${cls} 自身不产生投影（零模糊的 1px 环允许）`, () => {
      const bad = ALL.filter((r) => targets(r, cls))
        .filter((r) => {
          const v = shadowOf(r.body)
          return v !== null && isDropShadow(v)
        })
      expect(
        bad.map((r) => `${r.file}:${r.line}  ${r.sel}  →  box-shadow:${shadowOf(r.body)}`),
        `${cls} 属区 0 外壳，AGENTS.md 景深表要求「无投影」（1px 环不算）。`,
      ).toEqual([])
    })
  }

  it("★ 区 0 的 hover / active 不凭空冒出投影", () => {
    const bad = ALL.filter((r) => /:hover|:active/.test(r.sel))
      .filter((r) => !targets(r, ".etd-rail-label"))
      .filter((r) => ZONE0.some((c) => targets(r, c)))
      .filter((r) => {
        const v = shadowOf(r.body)
        return v !== null && isDropShadow(v)
      })
    expect(
      bad.map((r) => `${r.file}:${r.line}  ${r.sel}  →  box-shadow:${shadowOf(r.body)}`),
      "区 0 的 hover 不该让控件浮起来 —— 深色下这些影是 40%~58% 纯黑。",
    ).toEqual([])
  })

  it("★ 区 0 不允许 backdrop-filter（模糊只加在遮罩上，不加在卡片上）", () => {
    const bad = ALL.filter((r) => ZONE0.some((c) => targets(r, c))).filter((r) =>
      /(?:^|;)\s*(?:-webkit-)?backdrop-filter\s*:\s*(?!none)/.test(r.body),
    )
    expect(bad.map((r) => `${r.file}:${r.line}  ${r.sel}`)).toEqual([])
  })
})

describe("景深 · 深色下的硬编码白", () => {
  /**
   * 深色外壳里写死 `#fff` 当背景，hover 时会变成一块刺眼的白方块，
   * 而且**不跟主题走**。这一条与投影无关，但同属「深色下才暴露」的一类问题。
   *
   *  判据必须是「**元素自身**被 hover」，不能是「祖先被 hover」。
   * 真实反例：`.etd-animchip:hover .dot{background:#fff}` ——
   * 那个 chip hover 时整体变成 `--accent`（深底），圆点**必须**转白才看得见，
   * 写 `#fff` 是正确的。早期版本用「选择器里出现 :hover 就算」，
   * 把这条正确写法判成违规 —— 守卫逼人改坏界面，比没有守卫更糟。
   */
  it("★ hover / active 态不把自身背景写死成白色", () => {
    const bad = ALL.filter((r) => {
      // :hover / :active 必须落在**最后一个复合选择器**里（即元素自身）
      const lastHasState = r.sel
        .split(",")
        .some((part) => /:hover|:active/.test((part.trim().split(/\s+|>/).pop() ?? "")))
      if (!lastHasState) return false
      return /(?:^|;)\s*background(?:-color)?\s*:\s*(?:#fff\b|#FFF\b|rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*(?:1(?:\.0+)?|0?\.9+)\s*\))/i.test(
        r.body,
      )
    })
    expect(
      bad.map((r) => `${r.file}:${r.line}  ${r.sel}`),
      "深色外壳下 hover 变白块：用表面令牌（--surf / --surf-2）代替字面白色。",
    ).toEqual([])
  })
})