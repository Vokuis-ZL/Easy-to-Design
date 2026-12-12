import { describe, expect, it } from "vitest"
import {
  drainStep,
  appendReasoning,
  appendText,
  groupHasError,
  hasVisible,
  stampReasoning,
  textOf,
  toChatMsg,
  unitize,
  upsertQuestion,
  upsertStep,
  upsertTool,
  userText,
  type ChatMsg,
  type ChatPart,
} from "./parts"

describe("toChatMsg（旧存档迁移）", () => {
  it("旧格式 {role,text} 变成 parts", () => {
    const m = toChatMsg({ role: "assistant", text: "你好" })
    expect(m).toEqual({ role: "assistant", parts: [{ type: "text", text: "你好" }], at: undefined })
  })

  it("新格式原样保留", () => {
    const parts: ChatPart[] = [{ type: "reasoning", text: "想一想" }, { type: "text", text: "好了" }]
    expect(toChatMsg({ role: "assistant", parts })?.parts).toEqual(parts)
  })

  it("垃圾数据返回 null，不抛", () => {
    expect(toChatMsg(null)).toBeNull()
    expect(toChatMsg("x")).toBeNull()
    expect(toChatMsg({ role: "system", text: "x" })).toBeNull()
    expect(toChatMsg({ role: "user", text: "" })).toBeNull()
  })

  it("parts 里混入非法项会被过滤，合法的留下", () => {
    const m = toChatMsg({ role: "assistant", parts: [{ type: "text", text: "ok" }, { type: "nope" }] })
    expect(m?.parts).toEqual([{ type: "text", text: "ok" }])
  })
})

describe("分片累积", () => {
  it("连续正文合并进同一个 text part（不产生一堆碎片）", () => {
    let p: ChatPart[] = []
    p = appendText(p, "你")
    p = appendText(p, "好")
    expect(p).toEqual([{ type: "text", text: "你好" }])
  })

  it("思考与正文分开累积", () => {
    let p: ChatPart[] = []
    p = appendReasoning(p, "先想")
    p = appendText(p, "再说")
    p = appendReasoning(p, "再想")
    expect(p.map((x) => x.type)).toEqual(["reasoning", "text", "reasoning"])
  })

  it("空增量不改数组", () => {
    const p: ChatPart[] = [{ type: "text", text: "a" }]
    expect(appendText(p, "")).toBe(p)
    expect(appendReasoning(p, "")).toBe(p)
  })
})

describe("工具分片", () => {
  it("同 id 覆盖（running → completed），不新增一条", () => {
    let p: ChatPart[] = []
    p = upsertTool(p, { type: "tool", id: "design", tool: "apply_design", status: "running" })
    p = upsertTool(p, { type: "tool", id: "design", tool: "apply_design", status: "completed", title: "3 屏" })
    expect(p).toHaveLength(1)
    expect(p[0]).toMatchObject({ status: "completed", title: "3 屏" })
  })

  it("不同 id 各占一条", () => {
    let p: ChatPart[] = []
    p = upsertTool(p, { type: "tool", id: "a", tool: "x", status: "completed" })
    p = upsertTool(p, { type: "tool", id: "b", tool: "y", status: "completed" })
    expect(p).toHaveLength(2)
  })
})

describe("隐藏与分组规则（spec 一.3 / 一.4）", () => {
  it("★ 旧存档的 status \"done\" 迁移成 completed", () => {
    const m = toChatMsg({
      role: "assistant",
      parts: [{ type: "tool", id: "1", tool: "read_file", status: "done" }],
    })
    expect(m?.parts[0]).toMatchObject({ status: "completed" })
  })

  it("ask_user 工具卡整体隐藏 —— 它的替身是 question part", () => {
    const m = toChatMsg({
      role: "assistant",
      parts: [
        { type: "tool", id: "1", tool: "ask_user", status: "completed", title: "已回答" },
        { type: "question", id: "q1", question: "选哪个？", options: ["A", "B"], answer: "A" },
      ],
    })
    expect(m && unitize(m.parts)).toEqual([
      { kind: "part", part: { type: "question", id: "q1", question: "选哪个？", options: ["A", "B"], answer: "A" } },
    ])
  })

  it("ask_user 之外的非法 status 会被过滤掉", () => {
    expect(toChatMsg({ role: "assistant", parts: [{ type: "tool", id: "1", tool: "x", status: "paused" }] })).toBeNull()
  })

  it("连续上下文读取合并成一组", () => {
    const m = toChatMsg({
      role: "assistant",
      parts: [
        { type: "tool", id: "1", tool: "list_files", status: "completed" },
        { type: "tool", id: "2", tool: "read_file", status: "completed" },
        { type: "tool", id: "3", tool: "grep_files", status: "completed" },
      ],
    })
    const u = m && unitize(m.parts)
    expect(u).toHaveLength(1)
    expect(u![0].kind).toBe("toolGroup")
  })

  it("非同类工具会结束分组；text 也会", () => {
    const m = toChatMsg({
      role: "assistant",
      parts: [
        { type: "tool", id: "1", tool: "read_file", status: "completed" },
        { type: "tool", id: "2", tool: "write_file", status: "completed" },
        { type: "text", text: "好了" },
      ],
    })
    const u = m && unitize(m.parts)
    expect(u).toHaveLength(3)
    expect(u![0].kind).toBe("toolGroup")
    expect(u![1]).toEqual({ kind: "part", part: { type: "tool", id: "2", tool: "write_file", status: "completed" } })
    expect(u![2]).toEqual({ kind: "part", part: { type: "text", text: "好了" } })
  })

  it("★ 组含错误时 groupHasError 为真 —— 摘要行要带出失败", () => {
    const group = [
      { type: "tool" as const, id: "1", tool: "read_file", status: "completed" as const },
      { type: "tool" as const, id: "2", tool: "grep_files", status: "error" as const, error: "boom" },
    ]
    expect(groupHasError(group)).toBe(true)
    expect(groupHasError([group[0]])).toBe(false)
  })

  it("隐藏工具不算有可见内容（只剩 ask_user 一条时不该渲染空气泡）", () => {
    expect(hasVisible({ role: "assistant", parts: [{ type: "tool", id: "1", tool: "ask_user", status: "completed" }] })).toBe(false)
  })

  it("step 标记不进渲染单元（内部标记只用于分组与耗时）", () => {
    const m = toChatMsg({
      role: "assistant",
      parts: [{ type: "step-start", round: 1 }, { type: "step-finish", round: 1, ms: 300 }, { type: "text", text: "答" }],
    })
    expect(m && unitize(m.parts)).toEqual([{ kind: "part", part: { type: "text", text: "答" } }])
  })

  it("★ 相邻思考/正文碎片各合成一段（边想边说的 delta 不留零散折叠块）", () => {
    const m = toChatMsg({
      role: "assistant",
      parts: [
        { type: "reasoning", text: "想一" },
        { type: "text", text: "答一" },
        { type: "text", text: "答二" },
        { type: "reasoning", text: "想二", ms: 100 },
        { type: "reasoning", text: "想三", ms: 50 },
      ],
    })
    const u = m && unitize(m.parts)
    expect(u).toEqual([
      { kind: "part", part: { type: "reasoning", text: "想一" } },
      { kind: "part", part: { type: "text", text: "答一答二" } },
      { kind: "part", part: { type: "reasoning", text: "想二想三", ms: 150 } },
    ])
  })

  it("隔着正文的思考不合并不分组（它本来就是两段独立的话）", () => {
    const m = toChatMsg({
      role: "assistant",
      parts: [
        { type: "reasoning", text: "想一" },
        { type: "text", text: "答一" },
        { type: "reasoning", text: "想二" },
      ],
    })
    const u = m && unitize(m.parts)
    expect(u).toHaveLength(3)
    expect(u![2].kind).toBe("part")
  })
})

describe("textOf / hasVisible / stampReasoning", () => {
  it("textOf 只取正文", () => {
    const m = {
      role: "assistant" as const,
      parts: [{ type: "reasoning" as const, text: "想" }, { type: "text" as const, text: "答" }],
    }
    expect(textOf(m)).toBe("答")
  })

  it("只有思考也算有内容（不该渲染成空气泡）", () => {
    expect(hasVisible({ role: "assistant", parts: [{ type: "reasoning", text: "想" }] })).toBe(true)
    expect(hasVisible({ role: "assistant", parts: [{ type: "text", text: "  " }] })).toBe(false)
  })

  it("思考耗时只盖一次", () => {
    const p: ChatPart[] = [{ type: "reasoning", text: "想" }]
    const once = stampReasoning(p, 1200)
    expect(once[0]).toMatchObject({ ms: 1200 })
    const twice = stampReasoning(once, 9999)
    expect(twice[0]).toMatchObject({ ms: 1200 })
  })

  it("有 startedAt 的思考段按自己这段算耗时（spec 一.1）", () => {
    const p: ChatPart[] = [{ type: "reasoning", text: "想", startedAt: 1000 }]
    const out = stampReasoning(p, 0, 1800)
    expect(out[0]).toMatchObject({ ms: 800, startedAt: 1000, endedAt: 1800 })
  })
})

describe("userText / upsertQuestion / upsertStep", () => {
  it("userText：无变体走正文；编辑过的按 variant 回读", () => {
    const plain: ChatMsg = { role: "user", parts: [{ type: "text", text: "原话" }] }
    expect(userText(plain)).toBe("原话")
    const edited: ChatMsg = {
      role: "user",
      parts: [{ type: "text", text: "新问法" }],
      variants: ["原话", "新问法"],
      variant: 1,
    }
    expect(userText(edited)).toBe("新问法")
  })

  it("upsertQuestion：同 id 覆盖，不同 id 追加", () => {
    let p = upsertQuestion([], { type: "question", id: "q1", question: "Q", options: ["a"], answer: "a" })
    p = upsertQuestion(p, { type: "question", id: "q1", question: "Q", options: ["a"], answer: "改" })
    expect(p).toHaveLength(1)
    expect(p[0]).toMatchObject({ type: "question", answer: "改" })
    p = upsertQuestion(p, { type: "question", id: "q2", question: "Q2", options: ["b"], answer: "b" })
    expect(p).toHaveLength(2)
  })

  it("upsertStep：start 同轮覆盖、finish 追加（只分组不渲染）", () => {
    let p = upsertStep([], { type: "step-start", round: 0 })
    p = upsertStep(p, { type: "step-start", round: 0 })
    expect(p).toHaveLength(1)
    p = upsertStep(p, { type: "step-finish", round: 0, ms: 10 })
    expect(p).toHaveLength(2)
    // 纯步标记不渲染：unitize 给空流
    expect(unitize(p)).toEqual([])
  })

  it("★ 带变体的存档能通过迁移且 variant 字段保留", () => {
    const m = toChatMsg({
      role: "user",
      parts: [{ type: "text", text: "新" }],
      variants: ["旧", "新"],
      variant: 1,
    })
    expect(m).toMatchObject({ variants: ["旧", "新"], variant: 1 })
  })
})

describe("drainStep（平滑输出的步长）", () => {
  it("空缓冲 → 0", () => {
    expect(drainStep(0)).toBe(0)
    expect(drainStep(-5)).toBe(0)
  })

  it("★ 永远至少 1：否则缓冲排不空", () => {
    expect(drainStep(1)).toBe(1)
    expect(drainStep(3)).toBe(1)
  })

  it("积压越多一次吐越多（但不会一次吐光）", () => {
    expect(drainStep(80)).toBe(10)
    expect(drainStep(800)).toBe(100)
    expect(drainStep(800)).toBeLessThan(800)
  })
})
