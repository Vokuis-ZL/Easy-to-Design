/**
 * `serialize.ts` 的守具。断言只放在**可检查**的三条不变量上：
 * 无 `<script>`、无外链、带 `prefers-reduced-motion`。
 *
 *  jsdom 读不到外部样式表，也没有 `getAnimations()` —— 所以这里**不写**
 * 「内联出来的样式等于某个具体 CSS 值」这种断言：那种断言在 jsdom 里恒绿，
 * 等于没测（AGENTS.md 测试约定）。真实数据在浏览器里跑，见报告里的实测一节。
 */
import { describe, expect, it } from "vitest"
import { retimeSnippet, serializeDemo } from "./serialize"

/** 与 `lib/snippet.ts` 同源的闸口：真有一条不过，就是不变量 11 被破了 */
function violations(code: string): string[] {
  const out: string[] = []
  if (/<script[\s>]/i.test(code)) out.push("script")
  if (/<link\b/i.test(code)) out.push("link")
  if (/\b(?:src|href|poster|xlink:href)\s*=\s*["']\s*(?:https?:)?\/\//i.test(code)) out.push("external-attr")
  if (/url\(\s*["']?(?:https?:)?\/\//i.test(code)) out.push("external-css-url")
  if (/@import/i.test(code)) out.push("import")
  if (!/@media\s*\(prefers-reduced-motion/i.test(code)) out.push("no-reduced-motion")
  return out
}

/**
 * 造一棵**故意很脏**的 demo 树：script / 外链图 / 外链 a / canvas / class / 事件属性。
 * 元素必须挂到 document 上，否则 jsdom 的 `getComputedStyle` 只会回空串。
 */
function dirtyDemo(): HTMLElement {
  document.body.innerHTML = `
    <div id="demo" class="flex items-center gap-3" style="color:#123456">
      <style>.x{color:red}</style>
      <script>window.__nope = 1<\/script>
      <button id="b" class="btn" onclick="alert(1)" style="border-radius:8px">Go</button>
      <a id="a" href="https://example.com/x">link</a>
      <img id="i" src="https://example.com/i.png" alt="x">
      <img id="d" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="d">
      <canvas id="c" width="4" height="4"></canvas>
      <svg id="s" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"></circle></svg>
      <p id="t">hello &amp; <b>world</b></p>
    </div>`
  return document.getElementById("demo") as HTMLElement
}

describe("serializeDemo — 不变量 11", () => {
  it("产物无 script / 无外链 / 带 reduced-motion", () => {
    const r = serializeDemo(dirtyDemo())
    expect(r.code.length).toBeGreaterThan(0)
    expect(violations(r.code)).toEqual([])
  })

  it("script 与外链资源真的被丢掉了（不是靠正则漏检）", () => {
    const r = serializeDemo(dirtyDemo())
    expect(r.code).not.toContain("__nope")
    expect(r.code).not.toContain("example.com")
    // 内联的 data: 图留着 —— 它本来就在字符串里，不是网络请求
    expect(r.code).toContain("data:image/gif;base64")
  })

  it("降级是明说的：外链图丢了、canvas 丢了、按钮点了没反应", () => {
    const r = serializeDemo(dirtyDemo())
    expect(r.notes).toContain("img-external-dropped")
    expect(r.notes).toContain("canvas-blank-dropped")
    expect(r.notes).toContain("interaction-lost")
  })

  it("w/h 至少 1px，且 bytes 与 code 一致（落库前先看这个数）", () => {
    const r = serializeDemo(dirtyDemo())
    expect(r.w).toBeGreaterThanOrEqual(1)
    expect(r.h).toBeGreaterThanOrEqual(1)
    expect(r.bytes).toBe(r.code.length)
  })

  it("scale 只改外框几何，内层像素尺寸不变", () => {
    const a = serializeDemo(dirtyDemo(), { scale: 2 })
    const b = serializeDemo(dirtyDemo(), { scale: 1 })
    expect(a.w).toBe(b.w * 2)
    expect(a.h).toBe(b.h * 2)
    expect(a.code).toContain("transform:scale(2)")
    expect(b.code).not.toContain("transform:scale(")
  })

  it("拿不到元素 / 样式时返回空串而不是抛（drop 处理器不能因此崩）", () => {
    expect(serializeDemo(null).notes).toEqual(["no-element"])
    expect(serializeDemo(undefined).code).toBe("")
  })
})

describe("retimeSnippet — 落库之后再改 duration / delay / loop", () => {
  const src = "<style>#a{animation-name:k;animation-duration:0.6s;animation-delay:0.1s;animation-iteration-count:infinite}</style><div></div>"

  it("三个参数逐项改写长写声明", () => {
    const out = retimeSnippet(src, { duration: 1200, delay: 250, loop: false })
    expect(out).toContain("animation-duration:1200ms")
    expect(out).toContain("animation-delay:250ms")
    expect(out).toContain("animation-iteration-count:1")
  })

  it("缺省项不动那一项（不是清零）", () => {
    const out = retimeSnippet(src, { loop: true })
    expect(out).toContain("animation-duration:0.6s")
    expect(out).toContain("animation-delay:0.1s")
    expect(out).toContain("animation-iteration-count:infinite")
  })

  it("入参不被改（纯函数）", () => {
    retimeSnippet(src, { duration: 1 })
    expect(src).toContain("animation-duration:0.6s")
  })

  it("负数被夹到 0（非法 CSS 时序不该落库）", () => {
    expect(retimeSnippet(src, { duration: -50 })).toContain("animation-duration:0ms")
  })

  it("往返：序列化 → 改时序 → 仍满足不变量 11", () => {
    const r = serializeDemo(dirtyDemo())
    expect(violations(retimeSnippet(r.code, { duration: 900, delay: 0, loop: true }))).toEqual([])
  })
})