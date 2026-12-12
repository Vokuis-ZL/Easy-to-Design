/**
 * CSS 结构完整性守卫。
 *
 * 为什么需要：批量改 CSS（尤其是用脚本删/改 box-shadow 的层）时，
 * 很容易留下**括号不配平**或**值被截断**。这类损坏有三个恶劣特点：
 *   1. 报错位置往往在**别处** —— 实际是上一行的声明被截断，
 *      而 esbuild 指向的是下一行那个"看起来缺东西"的括号
 *   2. 浏览器容错很宽 —— 整条规则可能被静默丢弃，界面少一块但不崩
 *   3. jsdom 读不到外部样式表，**任何组件测试都测不到**
 *
 * 真实的两次翻车（都出在批量去辉光的脚本上）：
 *   src/ui/canvas.css     `.etd-handle:hover` 的 `rgba(0,0,0,.24)` 被截成 `rgba(0,0,0`
 *   src/ui/inspector.css  `.etd-scorebar i` 的 `linear-gradient(90deg,…)` 被截成 `linear-gradient(90deg`
 *
 *  配平必须在**整文件**层面判定，不能逐行：
 * CSS 规则合法跨行（`{` 在一行、`}` 在十几行之后），逐行算必然误报。
 * 早期版本逐行判，六个文件全红 —— 那是断言写错，不是代码坏了。
 */
import { describe, expect, it } from "vitest"
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"

declare const process: { cwd: () => string }

/** 与 main.tsx 的加载顺序一致 —— 归属表里的六个文件 */
const FILES = ["styles.css", "ui/shell.css", "ui/canvas.css", "ui/inspector.css", "ui/library.css", "ui/floats.css"]

/**
 * 去掉块注释。
 *  不能顺手去 `//` 行注释 —— CSS 没有行注释，而 `url(data:…)` 与
 * `url(https://…)` 里含有 `//`，按行注释切会把后面的有效声明一起吃掉。
 */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, " ")
}

/**
 * 取出一行里"最后一个分号/大括号之后"的片段，且**只在它确实是声明时**才返回。
 *
 *  必须排除选择器：多行选择器列表会写成
 *   `html[data-motion="reduced"] .etd-foo,`   ← 行尾是逗号，里面还有冒号
 * 直接按"含冒号"判会把它们全当成悬空逗号的声明。
 */
function declTail(line: string): string | null {
  const t = line.trim()
  const cut = Math.max(t.lastIndexOf(";"), t.lastIndexOf("{"), t.lastIndexOf("}")) + 1
  const val = t.slice(cut)
  return /^-{0,2}[a-z][\w-]*\s*:/.test(val) ? val : null
}

describe("CSS 结构完整性", () => {
  for (const f of FILES) {
    describe(f, () => {
      const css = stripComments(readFileSync(resolve(process.cwd(), "src", f), "utf8"))

      it("整文件括号配平（`() 与 `{}` 各自归零）", () => {
        let round = 0, curly = 0
        let roundAt = 0, curlyAt = 0
        css.split("\n").forEach((ln, i) => {
          for (const ch of ln) {
            if (ch === "(") { if (++round === 1) roundAt = i + 1 }
            else if (ch === ")") { if (--round === 0) roundAt = i + 1 }
            else if (ch === "{") { if (++curly === 1) curlyAt = i + 1 }
            else if (ch === "}") { if (--curly === 0) curlyAt = i + 1 }
          }
        })
        expect(
          round,
          `小括号净 ${round} 个（最后一次变化在第 ${roundAt} 行附近）。` +
            "典型的成因：某个值里的 rgba()/linear-gradient()/drop-shadow() 被截断。",
        ).toBe(0)
        expect(curly, `大括号净 ${curly} 个（最后一次变化在第 ${curlyAt} 行附近）`).toBe(0)
      })

      it("没有未闭合的颜色函数与渐变", () => {
        const broken: string[] = []
        css.split("\n").forEach((ln, i) => {
          const t = ln.trim()
          // 这些函数在本项目里都是单行使用，所以单行判未闭合就等于判损坏
          if (/rgba?\([^)]*$/.test(t)) broken.push(`第 ${i + 1} 行：${t.slice(0, 90)}`)
          if (/(^|[^-])linear-gradient\([^)]*$/.test(t)) broken.push(`第 ${i + 1} 行：${t.slice(0, 90)}`)
          if (/radial-gradient\([^)]*$/.test(t)) broken.push(`第 ${i + 1} 行：${t.slice(0, 90)}`)
          if (/(^|[^-])cubic-bezier\([^)]*$/.test(t)) broken.push(`第 ${i + 1} 行：${t.slice(0, 90)}`)
        })
        expect(broken, `函数未闭合：\n${broken.join("\n")}`).toEqual([])
      })

      it("多值属性不以逗号收尾（删阴影层最容易留下悬空逗号）", () => {
        const broken: string[] = []
        css.split("\n").forEach((ln, i) => {
          const val = declTail(ln)
          if (!val) return
          if (/,\s*$/.test(val)) broken.push(`第 ${i + 1} 行：${val.slice(0, 90)}`)
        })
        expect(broken, `多值属性以逗号收尾：\n${broken.join("\n")}`).toEqual([])
      })

      it("值里没有裸的 `--` 结尾（令牌漏名分号）", () => {
        const broken: string[] = []
        css.split("\n").forEach((ln, i) => {
          const val = declTail(ln)
          if (!val) return
          if (/var\(--[\w-]*$/.test(val)) broken.push(`第 ${i + 1} 行：${val.slice(0, 90)}`)
        })
        expect(broken, `var() 未闭合：\n${broken.join("\n")}`).toEqual([])
      })
    })
  }
})