import { beforeEach, describe, expect, it } from "vitest"
import { __resetAiPanel, AI_DOCK, isAiActive, setAiActive, setAiOpen, isAiOpen, setAiWidth, getAiWidth } from "./aipanel"
import { AI_LIMITS } from "./layout"

beforeEach(() => __resetAiPanel())

describe("AI 分区宽度", () => {
  it("★ 双栏分开后 AI 分区最窄 640：过程栏要放得下工具卡，画布即结果栏", () => {
    expect(AI_DOCK.min).toBe(640)
  })

  it("比任何视口下的旧下限都宽（248 × 1.5 = 372）", () => {
    expect(AI_DOCK.min).toBeGreaterThan(372)
  })
})

describe("aiActive 开关", () => {
  it("默认关：不是 AI 页签时不动 dock 宽度", () => {
    expect(isAiActive()).toBe(false)
  })

  it("设置后能读到，且重复设置不会抖动", () => {
    setAiActive(true)
    expect(isAiActive()).toBe(true)
    setAiActive(true)
    expect(isAiActive()).toBe(true)
    setAiActive(false)
    expect(isAiActive()).toBe(false)
  })
})

describe("既有开关没被破坏", () => {
  it("面板开合仍是模块级状态", () => {
    setAiOpen(true)
    expect(isAiOpen()).toBe(true)
    __resetAiPanel()
    expect(isAiOpen()).toBe(false)
  })

  it("宽度夹取仍在 AI_LIMITS 内", () => {
    setAiWidth(99999)
    expect(getAiWidth()).toBe(AI_LIMITS.max)
    setAiWidth(-1)
    expect(getAiWidth()).toBe(AI_LIMITS.min)
  })
})
