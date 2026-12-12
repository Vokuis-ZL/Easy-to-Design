import { describe, expect, it } from "vitest"
import { EASE_STANDARD } from "../motion"
import { fullBrief, injectPrompt, lightBrief } from "./spec-inject"

/**
 * 注入的**契约**只有三条，但每条都承重：
 * 用户原话必须逐字保留（改一个字，AI 回答的就不是用户问的）；
 * 第一条必须带完整规范（新项目第一次开口，AI 对项目一无所知）；
 * 之后必须**不带**完整规范（否则每轮重发一遍就是马尾辫要治的浪费）。
 */
describe("AI 提示词规范注入", () => {
  const text = "把首页改成深色卡片风格"

  it("用户原话逐字保留，规范是前缀不是改写", () => {
    const out = injectPrompt(text, { first: true })
    expect(out.endsWith(text), "用户原话必须原样出现在末尾").toBe(true)
    expect(out.length, "规范必须是前缀").toBeGreaterThan(text.length)
  })

  it("第一条给完整规范（UI + 动效 + ETD 显示）", () => {
    const out = fullBrief()
    expect(out).toContain("UI 规范")
    expect(out).toContain("动效规范")
    expect(out).toContain("ETD 画布与显示规范")
    // 动效常数来自 `lib/motion.ts`，不是本文件抄的第二份
    expect(out, "缓动曲线必须从 motion.ts 派生").toContain(EASE_STANDARD)
  })

  it("第一条之后只给马尾辫，不再重复完整规范", () => {
    const out = injectPrompt(text, { first: false })
    expect(out).toContain("马尾辫")
    expect(out, "之后不该再发一遍 UI 规范").not.toContain("UI 规范（硬约束）")
    expect(out.length).toBeLessThan(fullBrief().length)
    expect(lightBrief().length).toBeGreaterThan(0)
  })
})
