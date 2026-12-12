/**
 * 「容器把字切了」的守卫。
 *
 * 用户报过「容器卡片遮挡字体」。根因是一类**可以静态查出来**的模式：
 * 同一个声明块里同时有 `overflow:hidden` 和 `line-height:1`（或更小）。
 * `overflow:hidden` 的盒子里，1 的行高装不下 CJK 字形与拉丁下行部（g/y/p/部），
 * 观感就是「字被盖子削平」—— 而且只在特定语言/字体下出现，最难复现。
 *
 * 所以这条守卫扫全部 `src/ui/*.css`：命中就报出选择器与行号。
 * 例外（`ALLOW`）必须写明理由 —— 纯图标盒、装饰性字符不算。
 */
import { describe, expect, it } from "vitest"
// 仓库没装 @types/node（AGENTS.md：不为一个守卫加类型依赖），
// 所以 node 内置模块按 layout.test.ts 的老办法引：@ts-expect-error + 手写 process。
// @ts-expect-error — node 内置模块，无类型声明
import { readdirSync, readFileSync } from "node:fs"
// @ts-expect-error — 同上
import { resolve } from "node:path"

declare const process: { cwd(): string }

/** 已知安全：盒子里只有图标 / 装饰字符，没有文字下行部。 */
const ALLOW: { file: string; selector: string; why: string }[] = []

interface Rule {
  file: string
  line: number
  selector: string
  body: string
}

function rulesOf(file: string, css: string): Rule[] {
  const out: Rule[] = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(css))) {
    const selector = m[1].trim().replace(/\s+/g, " ")
    if (!selector || selector.startsWith("@")) continue
    const line = css.slice(0, m.index).split("\n").length
    out.push({ file, line, selector, body: m[2] })
  }
  return out
}

const files = (readdirSync(resolve(process.cwd(), "src/ui")) as string[]).filter((f: string) => f.endsWith(".css"))

describe("CSS · 容器不切字", () => {
  it("★ overflow:hidden 的块里行高必须 ≥1.2", () => {
    const bad: string[] = []
    for (const f of files) {
      const css = readFileSync(resolve(process.cwd(), "src/ui", f), "utf8")
      for (const r of rulesOf(f, css)) {
        const hidden = /overflow\s*:\s*hidden/.test(r.body)
        if (!hidden) continue
        const lh = /line-height\s*:\s*([\d.]+)/.exec(r.body)
        if (!lh) continue
        const n = Number(lh[1])
        if (n >= 1.2) continue
        const ok = ALLOW.some((a) => a.file === f && a.selector === r.selector)
        if (ok) continue
        bad.push(`${f}:${r.line}  ${r.selector}  (line-height:${n} + overflow:hidden)`)
      }
    }
    expect(bad, bad.join("\n")).toEqual([])
  })
})
