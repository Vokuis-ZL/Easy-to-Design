import { describe, expect, it } from "vitest"
import { contextLevel, contextUsage, estimateTokens, windowFor, DEFAULT_WINDOW } from "./context"

describe("windowFor", () => {
  it("常见模型命中窗口表", () => {
    expect(windowFor("claude-sonnet-4-5").window).toBe(200_000)
    expect(windowFor("gpt-4o-mini").window).toBe(128_000)
    expect(windowFor("gemini-2.5-flash").window).toBe(1_000_000)
    expect(windowFor("deepseek-chat").window).toBe(128_000)
  })

  it("更具体的 id 优先于更泛的（gpt-4.1 不能被 gpt-4 的 8k 吃掉）", () => {
    expect(windowFor("gpt-4.1-mini").window).toBe(1_000_000)
    expect(windowFor("gpt-4-turbo").window).toBe(128_000)
    expect(windowFor("gpt-4").window).toBe(8_192)
  })

  it("未知模型按 128k 并标记为猜的", () => {
    const r = windowFor("my-private-model")
    expect(r.window).toBe(DEFAULT_WINDOW)
    expect(r.guessed).toBe(true)
  })

  it("空模型也算猜的", () => {
    expect(windowFor("").guessed).toBe(true)
  })
})

describe("estimateTokens", () => {
  it("中文按 1 token/字，英文按 3.6 字符/token", () => {
    expect(estimateTokens("你好世界")).toBe(4)
    expect(estimateTokens("abcdefghijklmnopqrstuvwxyz")).toBe(7) // 26 / 3.6 ≈ 7.2
  })

  it("空串是 0，纯空白也至少给 1（不能返回 0 让比例除零）", () => {
    expect(estimateTokens("")).toBe(0)
    expect(estimateTokens(" ")).toBe(1)
  })

  it("中英混排落在两者之间", () => {
    const mixed = estimateTokens("hello 世界")
    expect(mixed).toBeGreaterThan(2)
    expect(mixed).toBeLessThan(12)
  })
})

describe("contextUsage", () => {
  const base = { system: "系统提示", model: "gpt-4o" }

  it("五个分项都在，且 used 等于分项之和", () => {
    const u = contextUsage({ ...base, skills: "约束", history: [{ role: "user", content: "hi" }], input: "你好" })
    expect(u.parts.map((p) => p.key)).toEqual(["system", "skills", "doc", "history", "input"])
    expect(u.used).toBe(u.parts.reduce((n, p) => n + p.tokens, 0))
  })

  it("ratio 落在 0–1，remaining 不为负", () => {
    const u = contextUsage({ ...base, system: "x".repeat(2_000_000) })
    expect(u.ratio).toBeLessThanOrEqual(1)
    expect(u.remaining).toBeGreaterThanOrEqual(0)
  })

  it("历史只算最后 8 条（与 buildChatMessages 的 slice(-8) 同源）", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ role: "user", content: "第" + i + "条消息内容" }))
    const u = contextUsage({ ...base, history: many })
    const hist = u.parts.find((p) => p.key === "history")!
    const last8 = many.slice(-8).reduce((n, m) => n + estimateTokens(m.content), 0)
    const all20 = many.reduce((n, m) => n + estimateTokens(m.content), 0)
    expect(hist.tokens).toBe(last8)
    expect(hist.tokens).toBeLessThan(all20)
  })

  it("永远标着这是估算", () => {
    expect(contextUsage(base).estimated).toBe(true)
  })
})

describe("contextLevel", () => {
  it("三档阈值：70% / 90%", () => {
    expect(contextLevel(0.1)).toBe("ok")
    expect(contextLevel(0.69)).toBe("ok")
    expect(contextLevel(0.7)).toBe("warn")
    expect(contextLevel(0.89)).toBe("warn")
    expect(contextLevel(0.9)).toBe("full")
    expect(contextLevel(1)).toBe("full")
  })
})
