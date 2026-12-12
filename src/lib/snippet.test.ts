import { describe, expect, it } from "vitest"
import { inspectSnippet, sanitizeSnippet, snippetViolations } from "./snippet"
import { GALAXY, GALAXY_CATS } from "../galaxy"
import { SMOOTHUI } from "../smoothui"
import { SVGFX } from "../fx"
import { galaxyCode } from "../inspire"

const IMG = /<img[^>]*src=["']([^"']*)["']/i

function externalSrc(code: string): string[] {
  const out: string[] = []
  for (const m of code.matchAll(/<(?:img|video|audio|source|iframe|embed)\b[^>]*>/gi)) {
    const s = m[0].match(/(?:src|poster)\s*=\s*["']([^"']+)["']/i)
    if (s && /^(?:https?:)?\/\//.test(s[1])) out.push(s[1])
  }
  return out
}

describe("snippet · 净化", () => {
  it("空输入原样返回", () => {
    expect(sanitizeSnippet("")).toBe("")
    expect(sanitizeSnippet("")).toBe("")
  })

  it("删掉 script 块与残留 script 标签", () => {
    const out = sanitizeSnippet(`<div class="a">hi</div><script>alert(1)</script><script src="x.js"></script>`)
    expect(out).not.toMatch(/<script/i)
    expect(out).toContain("hi")
    expect(inspectSnippet(`<script>x</script>`).report.scripts).toBe(1)
  })

  it("外链图片换成占位图，不发网络请求", () => {
    const out = sanitizeSnippet(`<img src="https://uiverse.io/build/_assets/a.png" alt="">`)
    expect(externalSrc(out)).toEqual([])
    const src = out.match(IMG)![1]
    expect(src.startsWith("data:image/svg+xml")).toBe(true)
    expect(inspectSnippet(`<img src="https://a.com/x.png">`).report.external).toBe(1)
  })

  it("外链锚点与 xlink:href 失活", () => {
    const out = sanitizeSnippet(`<a href="https://www.facebook.com/x"><svg xlink:href="https://cdn.com/i.svg#a"></svg></a>`)
    expect(out).not.toContain("facebook.com")
    expect(out).not.toContain("cdn.com")
    expect(out).toContain('href="#"')
  })

  it("删掉 link 标签与 CSS @import", () => {
    expect(sanitizeSnippet(`<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/x.css"><p>ok</p>`)).not.toMatch(/<link/i)
    expect(sanitizeSnippet(`<style>@import url("https://fonts.googleapis.com/css2?family=X");p{color:red}</style>`)).toContain("p{color:red}")
  })

  it("绝不碰 xmlns 命名空间与 data: URI", () => {
    const src = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><image href="data:image/png;base64,AAAA"/></svg>`
    const out = sanitizeSnippet(src)
    expect(out).toContain('xmlns="http://www.w3.org/2000/svg"')
    expect(out).toContain("data:image/png;base64,AAAA")
  })

  it("缺 prefers-reduced-motion 时补一段 blanket 降级", () => {
    const out = sanitizeSnippet(`<html><head></head><body><div class="a"></div></body></html>`)
    expect(out).toContain("prefers-reduced-motion")
    expect(out.indexOf("@media")).toBeLessThan(out.indexOf("<body"))
    expect(inspectSnippet(`<div></div>`).report.addedReducedMotion).toBe(true)
  })

  it("已有 prefers-reduced-motion 不重复注入", () => {
    const src = `<style>@media (prefers-reduced-motion:reduce){*{animation:none}}</style><div></div>`
    const r = inspectSnippet(src)
    expect(r.report.addedReducedMotion).toBe(false)
    expect(r.code).toBe(src)
  })

  it("没有 head/body 时也能注入", () => {
    expect(sanitizeSnippet(`<div class="a"></div>`)).toContain("prefers-reduced-motion")
  })

  it("不重排 DOM：只做减法与占位替换", () => {
    const src = `<div class="card"><h2>标题</h2><p>正文</p></div>`
    const out = sanitizeSnippet(src)
    expect(out).toContain(`<div class="card"><h2>标题</h2><p>正文</p></div>`)
  })
})

describe("snippet · 合规自检", () => {
  it("干净素材零违规", () => {
    expect(snippetViolations(`<style>@media (prefers-reduced-motion:reduce){*{animation:none}}</style><div class="a"></div>`)).toEqual([])
  })

  it("逐类报违规", () => {
    expect(snippetViolations(`<script></script>`)).toContain("script")
    expect(snippetViolations(`<img src="https://a.com/a.png">`)).toContain("external")
    expect(snippetViolations(`<div></div>`)).toContain("no-reduced-motion")
  })
})

describe("灵感库全量素材 · 不变量 6 / 12", () => {
  const codes = GALAXY.map((g) => ({ id: g.id, code: galaxyCode(g.id) }))

  it("3802 条全部可取到代码", () => {
    expect(codes.length).toBe(3802)
    for (const c of codes) expect(c.code.length).toBeGreaterThan(0)
  })

  it("净化后无 script、无外链、无 link、无 @import", () => {
    const bad: string[] = []
    for (const c of codes) {
      const v = snippetViolations(c.code)
      const hard = v.filter((x) => x !== "no-reduced-motion")
      if (hard.length) bad.push(c.id + ":" + hard.join(","))
      if (externalSrc(c.code).length) bad.push(c.id + ":external-src")
    }
    expect(bad.slice(0, 5)).toEqual([])
    expect(bad.length).toBe(0)
  })

  it("净化后每条都带 prefers-reduced-motion", () => {
    let missing = 0
    for (const c of codes) if (!/prefers-reduced-motion/i.test(c.code)) missing++
    expect(missing).toBe(0)
  })

  it("净化是幂等的：再跑一次不产生新差异", () => {
    for (const c of codes.slice(0, 300)) expect(sanitizeSnippet(c.code)).toBe(c.code)
  })

  it("smoothui 与 SVG 特效同样过闸", () => {
    for (const s of SMOOTHUI) expect(snippetViolations(galaxyCode(s.id)).filter((x) => x !== "no-reduced-motion")).toEqual([])
    for (const f of SVGFX) expect(snippetViolations(galaxyCode(f.id)).filter((x) => x !== "no-reduced-motion")).toEqual([])
  })

  it("分类计数与目录一致", () => {
    for (const c of GALAXY_CATS) expect(GALAXY.filter((g) => g.cat === c.id).length).toBe(c.count)
  })
})