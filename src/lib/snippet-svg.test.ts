import { describe, expect, it } from "vitest"
import { safeSvg } from "./snippet"

describe("safeSvg · 图标注入闸口", () => {
  it("保留正常 SVG", () => {
    const ok = '<svg viewBox="0 0 24 24"><path d="M4 4h16v16H4z" fill="currentColor"/></svg>'
    expect(safeSvg(ok)).toBe(ok)
  })

  it("★ 删掉 <script>（含内容）", () => {
    const bad = '<svg><script>alert(1)</script><path d="M0 0"/></svg>'
    const out = safeSvg(bad)
    expect(out).not.toMatch(/script/i)
    expect(out).not.toContain("alert(1)")
    expect(out).toContain("<path")
  })

  it("★ 删掉 on* 事件属性（单双引号都算）", () => {
    expect(safeSvg('<svg onload="alert(1)"><path/></svg>')).not.toMatch(/onload/i)
    expect(safeSvg("<svg onload='alert(1)'><path/></svg>")).not.toMatch(/onload/i)
    expect(safeSvg('<circle onclick=alert(1)/>')).not.toMatch(/onclick/i)
  })

  it("★ 删掉 foreignObject（HTML 走私通道）", () => {
    expect(safeSvg('<svg><foreignObject><div>x</div></foreignObject></svg>')).not.toMatch(/foreignObject/i)
  })

  it("★ 删掉 javascript: 与外部 href", () => {
    expect(safeSvg('<svg><a xlink:href="javascript:alert(1)"><path/></a></svg>')).not.toContain("javascript:")
    expect(safeSvg('<svg><a href="https://evil/x"><path/></a></svg>')).not.toContain("evil")
  })

  it("空值不抛", () => {
    expect(safeSvg("")).toBe("")
  })
})
