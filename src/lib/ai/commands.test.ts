import { describe, expect, it } from "vitest"
import { COMMAND_HINTS, compactPrompt, parseCommand, PLAN_BRIEF } from "./commands"

describe("parseCommand", () => {
  it("认白名单里的命令", () => {
    expect(parseCommand("/new")).toEqual({ name: "new", arg: "" })
    expect(parseCommand("/plan")).toEqual({ name: "plan", arg: "" })
    expect(parseCommand("/agent")).toEqual({ name: "agent", arg: "" })
    expect(parseCommand("/model gpt-4o")).toEqual({ name: "model", arg: "gpt-4o" })
    expect(parseCommand("  /compact  ")).toEqual({ name: "compact", arg: "" })
  })

  it("★ 不吞正常提问（这是最容易误伤的一类）", () => {
    expect(parseCommand("/api/v1 是什么")).toBeNull()
    expect(parseCommand("路径是 /model/x")).toBeNull()
    expect(parseCommand("你好 /new")).toBeNull()
    expect(parseCommand("/unknown")).toBeNull()
  })

  it("空串与纯斜杠不认", () => {
    expect(parseCommand("")).toBeNull()
    expect(parseCommand("/")).toBeNull()
  })
})

describe("提示与提示词", () => {
  it("命令提示覆盖所有命令", () => {
    expect(COMMAND_HINTS.map((c) => c.name).sort()).toEqual(["agent", "build", "clear", "compact", "help", "model", "new", "plan"])
  })

  it("Plan 约束里说清了「不动画布」", () => {
    expect(PLAN_BRIEF).toContain("Plan")
    expect(PLAN_BRIEF).toContain("不要修改画布")
  })

  it("压缩提示带上了原文", () => {
    expect(compactPrompt("用户：做登录页")).toContain("用户：做登录页")
  })
})
