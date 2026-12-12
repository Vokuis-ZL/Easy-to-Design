/**
 * `src/ui/fxbits.css` 的守卫。
 *
 * 为什么 CSS 规则本身要读源码测：jsdom 读不到外部样式表，
 * 「扫光在减弱动效下不动」这种断言写进组件测试会**恒绿**（恒绿等于没测）。
 * AGENTS.md 已经为令牌层立了这个规矩（`styles.test.ts` / `depth.test.ts` /
 * `css-syntax.test.ts` 都直接读源码），这里沿用。
 *
 * 每条断言对应一条具体的静默失败：
 * - 时长写成字面量 → 越过 R5.4 的 320ms 上限，而界面上看不出差别；
 * - 只写 `prefers-reduced-motion` 不写 `data-motion` → 在设置面板里显式
 *   关掉动效的用户仍然看动画（那条开关是本仓自己的，不在系统偏好里）；
 * - blanket 通配 → R5.3 点名禁止的「把状态信号一起抹掉」的反模式；
 * - `will-change` 留在静止态 → R7。
 */

import { describe, expect, it } from "vitest"
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"

declare const process: { cwd: () => string }

const raw = readFileSync(resolve(process.cwd(), "src", "ui", "fxbits.css"), "utf8")

/** 剥注释但保行数 —— 注释里写 `--x:` 或 `will-change` 会凭空登记声明。 */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + " ".repeat(Math.max(0, m.length - p1.length)))
}
const css = stripComments(raw)

/**
 * 取 `selector{…}` 的**全部**匹配块并拼起来。
 *
 *  不能用 `indexOf`：同一个选择器在本文件里出现多次（`.etd-fxb-spark` 有两条 ——
 *   布局一条、颜色一条），只取第一处会让「颜色取 currentColor」那条断言
 *   恒绿 —— 恒绿的断言等于没测。
 */
function rule(sel: string): string {
  const out: string[] = []
  let from = 0
  for (;;) {
    // `sel` 与 `{` 之间允许空白 —— 本文件是多行格式化的，写死 `sel + "{"`
    // 会让每一条规则都查不到（症状是全部断言返回空串）。
    const re = new RegExp(escapeRe(sel) + "\\s*\\{", "g")
    re.lastIndex = from
    const m = re.exec(css)
    if (!m) break
    // 左右边界：`.etd-fxb-glare` 不能误命中 `.etd-fxb-glare::before` 或
    // `html[data-motion] .etd-fxb-glare`（后者是**更长的**选择器的一部分）。
    const prev = m.index === 0 ? "" : css[m.index - 1]
    const next = css[m.index + sel.length]
    if ((m.index === 0 || /[\s,{}]/.test(prev)) && (next === undefined || /[\s,{:]/.test(next))) {
      const bodyStart = m.index + m[0].length
      const end = css.indexOf("}", bodyStart)
      if (end < 0) break
      // 归一化：去掉冒号/分号两侧空白与换行。本文件是多行格式化的，
      // 不归一化的话下面每条 `toContain("position:absolute")` 都会红 ——
      // 而红在一个**正确**的规则上，就是恒红守卫的同款病。
      out.push(css.slice(bodyStart, end).replace(/\s*:\s*/g, ":").replace(/\s+/g, " ").trim())
      from = end + 1
    } else {
      from = m.index + 1
    }
  }
  return out.join("\n")
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

describe("fxbits.css · 令牌", () => {
  it("火花时长与扫光时长都取自语义令牌，不写字面量（R5.4）", () => {
    // 扫光走 `--m-leave`（180ms）。火花在 canvas 里、读的是 `--m-flash`（220ms），
    // 由 ClickSpark.tsx 的 cssNumber() 读 —— 所以这里守「CSS 不另立一个别名变量」，
    // 而别名变量的风险是「和 --m-flash 对不上，症状只是火花收得略慢」。
    expect(css).toMatch(/--fxb-glare-dur\s*:\s*(var\(--m-leave\)|180ms)/)
    expect(css).not.toMatch(/--fxb-spark-dur\s*:/)
    const spark = readFileSync(
      resolve(process.cwd(), "src", "fxbits", "ClickSpark", "ClickSpark.tsx"),
      "utf8",
    )
    expect(stripComments(spark)).toMatch(/cssNumber\("--m-flash",/)
  })

  it("CSS 里不存在任何 >320ms 的时长字面量（R5.4 上限）", () => {
    for (const m of css.matchAll(/(\d+(?:\.\d+)?)ms/g)) {
      expect(Number(m[1])).toBeLessThanOrEqual(320)
    }
  })

  it("扫光颜色两套外壳各给一次（否则深色下不可见）", () => {
    expect(rule(":root")).toMatch(/--fxb-glare-c\s*:/)
    expect(rule('html[data-shell="dark"]')).toMatch(/--fxb-glare-c\s*:/)
  })

  it("深色的扫光色与浅色不同（照抄同一个值 = 深色下看不见）", () => {
    const light = /--fxb-glare-c\s*:\s*([^;]+)/.exec(rule(":root"))?.[1]
    const dark = /--fxb-glare-c\s*:\s*([^;]+)/.exec(rule('html[data-shell="dark"]'))?.[1]
    expect(light).toBeTruthy()
    expect(dark).toBeTruthy()
    expect(dark).not.toBe(light)
  })

  it("只引用已声明的 CSS 变量（抄错变量名 = 整条声明静默失效）", () => {
    const declared = new Set<string>()
    for (const m of css.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)) declared.add(m[1])
    // 外部令牌由 styles.css 提供，这里只查 fxbits 自己声明的
    const external = new Set([
      "--r-lg",
      "--m-leave",
      "--m-press",
      "--ease",
      "--ease-out",
      "--ease-spring",
      // 由 `fxbits/GlareHover/GlareHover.tsx` 以内联 style 注入（上游同款做法：
      // 角度与光斑尺寸是组件参数，不是主题的一部分）。
      "--gh-angle",
      "--gh-size",
    ])
    for (const m of css.matchAll(/var\(\s*(--[a-zA-Z0-9-]+)\s*[,)]/g)) {
      expect(declared.has(m[1]) || external.has(m[1]), `未声明的变量 ${m[1]}`).toBe(true)
    }
  })
})

describe("fxbits.css · R5.1 缓动分工", () => {
  it("扫光过渡用 --ease（paint 类，不过冲），不用 --ease-spring", () => {
    const b = rule(".etd-fxb-glare::before")
    expect(b).toMatch(/transition:\s*background-position[^;]*var\(--ease\)/)
    expect(b).not.toContain("--ease-spring")
  })

  it("没有任何一条 transition 用 --ease-spring（位移/缩放专用，这里没有那种动画）", () => {
    // 扫光只动 background-position（paint）；火花在 canvas 里，不走 CSS transition。
    for (const m of css.matchAll(/transition\s*:\s*([^;]+)/g)) {
      expect(m[1]).not.toContain("--ease-spring")
    }
  })
})

describe("fxbits.css · R5.2 只动 paint 属性", () => {
  it("扫光规则里不出现 width/height/top/left 的过渡（那是逐帧 layout）", () => {
    const b = rule(".etd-fxb-glare::before")
    expect(b).not.toMatch(/transition[^;]*(width|height|top|left)/)
    // 常态只搬 background-position（paint）。
    //  归一化后冒号两侧无空格，但 `transition:opacity …`（降级分支）也是合法的
    //   —— 那里只淡入不搬运。所以只断言「不搬 layout 属性」，不穷举合法属性集。
    const base = /transition:background-position[^;]*/.exec(b)
    expect(base, "扫光的常态过渡必须搬 background-position").not.toBeNull()
    expect(base![0]).toContain("var(--ease)")
  })
})

describe("fxbits.css · R5.3 逐项降级（双通道）", () => {
  it("系统偏好与 ETD 自己的开关两条都覆盖", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)")
    expect(css).toContain(`html[data-motion="reduced"]`)
  })

  it("两条降级路径都真的改到扫光规则（不是只写了个空壳选择器）", () => {
    const sys = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"))
    expect(sys).toMatch(/\.etd-fxb-glare::before\s*\{[^}]*background-position/)
    const attr = css.slice(css.indexOf('html[data-motion="reduced"] .etd-fxb-glare::before'))
    expect(attr).toMatch(/html\[data-motion="reduced"\]\s+\.etd-fxb-glare::before\s*\{[^}]*background-position/)
  })

  it("降级后扫光停在画面内（不再从画外搬进来）", () => {
    // 系统通道与属性通道都必须把 background-position 钉在 0 0
    const pinned = (s: string) => /background-position\s*:\s*0 0/.test(s)
    const sys = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"))
    expect(pinned(sys)).toBe(true)
    const attr = css.slice(css.indexOf('html[data-motion="reduced"] .etd-fxb-glare::before'))
    expect(pinned(attr)).toBe(true)
  })

  it("没有 blanket 通配规则（R5.3 点名禁止的反模式）", () => {
    // `* { animation: none }` 这类。必须是 `.etd-fxb-*` 或具体类名。
    expect(css).not.toMatch(/(^|[}\s,])\*\s*\{/)
  })

  it("降级时火花仍然保留按压反馈的来源（按钮的 :active 不在本文件里被关掉）", () => {
    expect(css).not.toMatch(/\.etd-btn:active/)
  })
})

describe("fxbits.css · R7 will-change", () => {
  it("通篇不出现 will-change（火花与扫光都不是已知昂贵的动画）", () => {
    expect(css).not.toContain("will-change")
  })
})

describe("fxbits.css · 结构契约", () => {
  it("覆盖层不吃指针事件（否则它会盖住按钮）", () => {
    expect(rule(".etd-fxb-spark")).toContain("pointer-events:none")
  })

  it("覆盖层是绝对定位的，宿主必须 relative —— 而 relative 由 shell.css 提供", () => {
    expect(rule(".etd-fxb-spark")).toContain("position:absolute")
    const shell = stripComments(readFileSync(resolve(process.cwd(), "src", "ui", "shell.css"), "utf8"))
    // 宿主契约：没有这一条火花会画到按钮外面去
    expect(shell).toMatch(/\.etd-btn,\s*\.etd-iconbtn\s*\{\s*position:relative/)
  })

  it("覆盖层圆角继承宿主（否则 spark 会从圆角按钮的直角里溢出来）", () => {
    expect(rule(".etd-fxb-spark")).toContain("border-radius:inherit")
  })

  it("扫光不拥有表面：背景透明、不加边框（R2.2 禁止新增第四级描边）", () => {
    const g = rule(".etd-fxb-glare")
    expect(g).toContain("background:transparent")
    expect(g).toContain("border:0 solid transparent")
  })

  it("圆角取表面族令牌而不是字面量（R4.1：卡片 20–36px）", () => {
    expect(rule(":root")).toMatch(/--fxb-glare-r\s*:\s*var\(--r-lg\)/)
    expect(rule(".etd-fxb-glare")).toContain("border-radius:var(--fxb-glare-r)")
    expect(rule(".etd-fxb-glare")).not.toMatch(/border-radius\s*:\s*\d+px/)
  })
})
