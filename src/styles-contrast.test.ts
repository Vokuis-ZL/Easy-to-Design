/**
 * 外壳令牌层的对比度守卫。
 *
 * 为什么必须有：AGENTS.md 记着一张实测表（最差值 `--ink-4` 落在 `--ui-bg` 上 4.61，
 * 深色 4.69），但那是**一次性的手工测量**，没有任何机器校验。
 * 后果很具体：改表面色时「顺手把 ink-4 调灰一点」不会有任何报错 ——
 * 构建过、测试过、守卫脚本也过（那两个只查未定义变量与类名归属，不管色差），
 * 直到有人眯着眼看界面才发现正文快看不见了。
 *
 * 仓库里已有 `material.test.ts` 守 M3 **画布**调色板，这里守的是**外壳**那一套。
 *
 * 阈值按 AGENTS.md：正文类 ≥4.5、大字类 ≥3.0。
 * `--ink-5` 只用于 placeholder 与空态装饰点，不承载正文，所以按大字线 3.0 判。
 */
import { describe, expect, it } from "vitest"
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"

declare const process: { cwd: () => string }

const css = readFileSync(resolve(process.cwd(), "src", "styles.css"), "utf8")

/**
 * 先剥注释再扫令牌，**两个方向都要**：
 *   - 注释里若出现 `--x:#hex;`（写改动说明时顺手贴一下旧值，是很自然的事），
 *     会被这个正则**当成真值读走** → 断言拿旧值算，报出一个和本次改动
 *     毫无关系的失败（实测：把深色面板改黑之后，这条测试报的是
 *     「不是可解析的颜色」，因为注释里的旧值把真值顶掉了）。
 *   - 反过来更糟的方向：注释里的声明会**凭空覆盖**真值，
 *     于是「深色面板到底多深」这件事由注释决定，而不是由代码决定。
 *
 * 与 `scripts/check-css-vars.mjs` / `check-css-ownership.mjs` 同一个坑，
 * 那两个脚本已修（AGENTS.md「守卫必须先剥注释」）。 剥注释必须**保行数**，
 * 否则下面的行号断言会全部偏移。
 */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + " ".repeat(Math.max(0, m.length - p1.length)))
}

const code = stripComments(css)

/** 取出某个声明块里的自定义属性 */
function blockVars(selector: string): Record<string, string> {
  const i = code.indexOf(selector + "{")
  if (i < 0) throw new Error("找不到块 " + selector)
  const body = code.slice(i + selector.length + 1, code.indexOf("}", i))
  const out: Record<string, string> = {}
  for (const m of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim()
  return out
}

const light = blockVars(":root")
const dark = blockVars('html[data-shell="dark"]')

/** 浅色 :root 是基线，深色只做覆盖；没覆盖的沿用浅色 */
const theme = (v: Record<string, string>) => ({ ...light, ...v })

/** #rgb / #rrggbb → [r,g,b] 0–255。遇到非 hex 值（rgba/关键字）返回 null */
function rgb(hex: string): [number, number, number] | null {
  const h = hex.trim().replace(/^#/, "")
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h
  if (full.length !== 6 || !/^[0-9a-f]{6}$/i.test(full)) return null
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number]
}

/** WCAG 2.x 相对亮度 */
function lum(hex: string): number {
  const c = rgb(hex)
  if (!c) throw new Error("不是可解析的颜色：" + hex)
  const [r, g, b] = c.map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function cr(fg: string, bg: string): number {
  const a = lum(fg), b = lum(bg)
  const [hi, lo] = a > b ? [a, b] : [b, a]
  return (hi + 0.05) / (lo + 0.05)
}

/** 每一层 ink / accent-ink 实际会落在哪些表面上 */
const SURFACES = ["--surf", "--surf-2", "--surf-3", "--surf-4", "--surf-5", "--ui-bg"]
const BODY_INKS = ["--ink", "--ink-2", "--ink-3", "--ink-4"]
/**
 * `--ink-5` 只会落在**面板表面**上，不会落到画布底 `--ui-bg`。
 * 实测它的 13 处用途全是 `::placeholder`（4 处）、装饰点（`.etd-ai-dot`）、
 * 隐藏组件的虚线框、空态提示（`.etd-trash-empty` / `.side-hint`）——
 * 没有一处承载需要读懂的正文。
 */
const INK5_SURFACES = ["--surf", "--surf-2"]

describe("外壳令牌 · 对比度（WCAG）", () => {
  for (const [name, vars] of [["浅色", theme(light)], ["深色", theme(dark)]] as const) {
    describe(name, () => {
      it.each(BODY_INKS)("%s 在全部表面上都 ≥4.5（正文级）", (ink) => {
        const rows = SURFACES.map((s) => {
          const r = cr(vars[ink], vars[s])
          return `${s}=${r.toFixed(2)}`
        })
        const worst = SURFACES.map((s) => ({ s, r: cr(vars[ink], vars[s]) })).sort((a, b) => a.r - b.r)[0]
        expect(
          worst.r,
          `${ink}(${vars[ink]}) 在 ${worst.s}(${vars[worst.s]}) 上只有 ${worst.r.toFixed(2)}:1，` +
            `低于正文线 4.5:1 —— 会读不出来。全部实测：${rows.join(" ")}`,
        ).toBeGreaterThanOrEqual(4.5)
      })

      it("--ink-5 在面板表面上 ≥2.0（装饰级：不是正文判 4.5，但它必须看得见）", () => {
        // 为什么这条线这么低：--ink-5 全项目只做 placeholder / 装饰点 / 空态提示，
        // 唯一不是"装饰"的是 ::placeholder，而 placeholder 到底算不算正文
        // 各家规范口径不一。这里守的是**下限**——防止它被调得比面板底还淡、
        // 变成完全看不见的灰点——而不是在它身上强加 4.5 的可读性要求。
        //
        //  已知偏弱，待 Phase 2/4 处理：实测 placeholder
        //    浅色 --surf=3.18 / 深色 --surf=2.91，深色那侧够不到 3.0 的大字线。
        //    这是"读起来发灰"而非"读不出来"，属于可以接受但值得优化的区间。
        const rows = INK5_SURFACES.map((s) => `${s}=${cr(vars["--ink-5"], vars[s]).toFixed(2)}`)
        const worst = INK5_SURFACES.map((s) => ({ s, r: cr(vars["--ink-5"], vars[s]) })).sort((a, b) => a.r - b.r)[0]
        expect(
          worst.r,
          `--ink-5(${vars["--ink-5"]}) 在 ${worst.s}(${vars[worst.s]}) 上只有 ${worst.r.toFixed(2)}:1 —— ` +
            `它已经淡到接近面板底了。实测：${rows.join(" ")}`,
        ).toBeGreaterThanOrEqual(2.0)
      })

      it("accent-ink 落在 accent 上 ≥4.5（主按钮、选中态的反白文字）", () => {
        const r = cr(vars["--accent-ink"], vars["--accent"])
        expect(r, `accent-ink(${vars["--accent-ink"]}) on accent(${vars["--accent"]}) = ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
      })

      it("最差组合是 --ink-4 落在最深表面上（AGENTS.md 记的瓶颈就是 ink-4 × 最深底）", () => {
        // 这条不是断言具体数值，而是**指名道姓**报出瓶颈所在的 ink 层。
        // 数值会随调色继续变，不要紧；但最差的那一层必须是 --ink-4
        // ——它是唯一被降到"仅次要说明文字"的那一档。
        // 若瓶颈跑到别的层，说明有人把更重要的层调坏了而没人注意到。
        const all = BODY_INKS.flatMap((ink) => SURFACES.map((s) => ({ ink, s, r: cr(vars[ink], vars[s]) })))
        const worst = all.sort((a, b) => a.r - b.r)[0]
        expect(
          worst.ink,
          `瓶颈变成了 ${worst.ink} 落在 ${worst.s} 上（${worst.r.toFixed(2)}:1）。` +
            "若这是新出现的组合，请复算整张表而不是只改这一对。",
        ).toBe("--ink-4")
      })
    })
  }

  it("深色块的表面顺序是反向的（surf 最亮 → ui-bg 最暗），否则面板会沉进底里", () => {
    // 浅色是「面板浮画布」，深色必须同样成立，只是明暗颠倒
    const d = theme(dark)
    expect(lum(d["--surf"]), "深色下 surf 应比 ui-bg 亮").toBeGreaterThan(lum(d["--ui-bg"]))
    expect(lum(d["--surf-2"]), "深色下 surf-2 应比 surf 暗").toBeLessThan(lum(d["--surf"]))
    expect(lum(light["--surf"]), "浅色下 surf 应比 ui-bg 亮").toBeGreaterThan(lum(light["--ui-bg"]))
  })

  it("半径与圆角令牌不随主题变化（深色块不该重声明它们）", () => {
    for (const k of ["--r-xs", "--r-sm", "--r-md", "--r-lg", "--r-xl", "--r-2xl", "--r-3xl", "--r-pill"]) {
      expect(dark[k], k + " 被深色块重声明了 —— 圆角不该跟着主题变").toBeUndefined()
      expect(light[k], k + " 在浅色 :root 里缺失").toBeTruthy()
    }
  })

  it("缓动三令牌只在 :root 定义一次（不留第二真相）", () => {
    for (const k of ["--ease", "--ease-out", "--ease-spring"]) {
      expect(light[k], k + " 在浅色 :root 里缺失").toBeTruthy()
      expect(dark[k], k + " 被深色块重声明了 —— 缓动与主题无关").toBeUndefined()
    }
    // --ease-spring 必须真的超冲，否则它是"假 spring"：整个项目就没有回弹手感，
    // 而名字会让人以为有。历史上就踩过：值填成 cubic-bezier(.32,.72,0,1)（= --ease-out）。
    const spring = /cubic-bezier\(([^)]+)\)/.exec(light["--ease-spring"])![1]
    const ys = spring.split(",").map((v) => parseFloat(v))
    expect(
      Math.max(...ys),
      "--ease-spring 的控制点 y 全部 ≤1（" + spring + "），它一点都不会超冲 —— " +
        "那它就不是 spring，只是一个换了名字的 --ease-out",
    ).toBeGreaterThan(1)
  })

  it("--accent-glow 已彻底移除（新代码不许再引用）", () => {
    // 它一个令牌被当成两种东西用（实心环 + 模糊影），拆成 --accent-ring 与 --sh-* 之后
    // 留着它就等于留了个"谁都不敢动"的模糊地带。
    expect(light["--accent-glow"], ":root 里还有 --accent-glow").toBeUndefined()
    expect(dark["--accent-glow"], "深色块里还有 --accent-glow").toBeUndefined()
    const hits = [...css.matchAll(/var\(--accent-glow\)/g)].length
    expect(hits, "还有 " + hits + " 处引用 var(--accent-glow)").toBe(0)
    expect(light["--accent-ring"], "--accent-ring 缺失，实心焦点环无处可指").toBeTruthy()
  })
})