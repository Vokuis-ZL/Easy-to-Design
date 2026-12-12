import { describe, expect, it } from "vitest"
import { buildOptimizeMessages, optimizeDelta, optimizeSystem } from "./optimize"

describe("optimizeSystem", () => {
  it("四语都非空", () => {
    for (const l of ["zh", "en", "ja", "ko"] as const) {
      expect(optimizeSystem(l).length).toBeGreaterThan(20)
    }
  })

  it("★ 明确禁止增加用户没提的需求（不改原意）", () => {
    expect(optimizeSystem("zh")).toContain("不要增加")
    expect(optimizeSystem("en").toLowerCase()).toContain("never add")
  })

  it("★ 明确要求不要套固定模板（WorkBuddy 式，而非 prompt-optimizer 式五段壳）", () => {
    expect(optimizeSystem("zh")).toContain("模板")
    expect(optimizeSystem("en").toLowerCase()).toContain("template")
  })
})

describe("buildOptimizeMessages", () => {
  it("system + user 两条，user 就是原话", () => {
    const m = buildOptimizeMessages("做一个登录页", "zh")
    expect(m).toHaveLength(2)
    expect(m[0].role).toBe("system")
    expect(m[1]).toEqual({ role: "user", content: "做一个登录页" })
  })
})

describe("optimizeDelta", () => {
  it("给出字符与行数差", () => {
    const d = optimizeDelta("abc", "abc\n123")
    expect(d.chars).toBe(4)
    expect(d.lines).toBe(1)
  })
})
