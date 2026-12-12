import { describe, expect, it } from "vitest"
import { EMPTY_INDEX, filterSessions, groupSessions, parseIndex, removeSession, renameSession, rollbackTo, titleOf, upsertSession } from "./session"
import type { ChatMsg } from "./parts"

const msg = (role: "user" | "assistant", text: string): ChatMsg => ({
  role,
  parts: [{ type: "text", text }],
})

describe("titleOf", () => {
  it("取第一句用户输入", () => {
    expect(titleOf([msg("assistant", "你好"), msg("user", "做一个登录页"), msg("user", "再来一版")])).toBe("做一个登录页")
  })

  it("过长截断并加省略号", () => {
    const t = titleOf([msg("user", "x".repeat(60))])
    expect(t.endsWith("…")).toBe(true)
    expect(t.length).toBeLessThanOrEqual(33)
  })

  it("没有用户消息 → 空串（界面回落成「新对话」）", () => {
    expect(titleOf([msg("assistant", "嗨")])).toBe("")
    expect(titleOf([])).toBe("")
  })
})

describe("parseIndex", () => {
  it("坏数据 → 空索引，不抛", () => {
    expect(parseIndex(null)).toEqual(EMPTY_INDEX)
    expect(parseIndex({})).toEqual(EMPTY_INDEX)
    expect(parseIndex({ sessions: "x" })).toEqual(EMPTY_INDEX)
  })

  it("丢掉没有 id 的条目，并按更新时间倒序", () => {
    const idx = parseIndex({
      sessions: [
        { id: "a", title: "A", createdAt: 1, updatedAt: 10 },
        { title: "无 id" },
        { id: "b", title: "B", createdAt: 1, updatedAt: 20 },
      ],
    })
    expect(idx.sessions.map((s) => s.id)).toEqual(["b", "a"])
  })
})

describe("upsertSession / removeSession / renameSession", () => {
  it("新条目排最前", () => {
    const idx = upsertSession(EMPTY_INDEX, { id: "a", title: "A", createdAt: 1, updatedAt: 1 })
    expect(idx.sessions[0].id).toBe("a")
  })

  it("★ 已有条目不丢标题（当前消息里没有用户输入时也不会清空）", () => {
    let idx = upsertSession(EMPTY_INDEX, { id: "a", title: "登录页", createdAt: 1, updatedAt: 1 })
    idx = upsertSession(idx, { id: "a", title: "", createdAt: 999, updatedAt: 5 })
    expect(idx.sessions).toHaveLength(1)
    expect(idx.sessions[0].title).toBe("登录页")
    expect(idx.sessions[0].createdAt).toBe(1)
  })

  it("删除不存在的 id 返回同一个对象（不触发重渲染）", () => {
    const idx = upsertSession(EMPTY_INDEX, { id: "a", title: "A", createdAt: 1, updatedAt: 1 })
    expect(removeSession(idx, "zzz")).toBe(idx)
    expect(removeSession(idx, "a").sessions).toEqual([])
  })

  it("改名去空白并截断", () => {
    const idx = upsertSession(EMPTY_INDEX, { id: "a", title: "A", createdAt: 1, updatedAt: 1 })
    expect(renameSession(idx, "a", "  新名字  ").sessions[0].title).toBe("新名字")
    expect(renameSession(idx, "a", "   ").sessions[0].title).toBe("A")
  })
})

describe("rollbackTo", () => {
  const list = [msg("user", "1"), msg("assistant", "2"), msg("user", "3"), msg("assistant", "4")]

  it("保留到指定下标（含）", () => {
    expect(rollbackTo(list, 1)).toHaveLength(2)
    expect(rollbackTo(list, 1)[1]).toEqual(list[1])
  })

  it("越界夹到合法范围", () => {
    expect(rollbackTo(list, -5)).toHaveLength(1)
    expect(rollbackTo(list, 99)).toHaveLength(4)
  })

  it("空数组原样返回", () => {
    expect(rollbackTo([], 0)).toEqual([])
  })
})

describe("filterSessions / groupSessions", () => {
  const list = [
    { id: "a", title: "登录页", createdAt: 1, updatedAt: 100 },
    { id: "b", title: "Dashboard", createdAt: 1, updatedAt: 200 },
    { id: "c", title: "", createdAt: 1, updatedAt: 300 },
  ]

  it("按标题不区分大小写过滤；空关键词全过", () => {
    expect(filterSessions(list, "")).toHaveLength(3)
    expect(filterSessions(list, "dash").map((s) => s.id)).toEqual(["b"])
  })

  it("按更新时间分组，空组不出现", () => {
    const now = 100 * 86_400_000
    const g = groupSessions(
      [
        { id: "t", title: "", createdAt: 1, updatedAt: now - 1000 }, // today
        { id: "w", title: "", createdAt: 1, updatedAt: now - 3 * 86_400_000 }, // week
        { id: "m", title: "", createdAt: 1, updatedAt: now - 20 * 86_400_000 }, // month
        { id: "o", title: "", createdAt: 1, updatedAt: now - 60 * 86_400_000 }, // older
      ],
      now,
    )
    expect(g.map((x) => x.id)).toEqual(["today", "week", "month", "older"])
    expect(g[0].items.map((s) => s.id)).toEqual(["t"])
    // 全是旧时间（> 30 天）→ 只剩 older 一组
    const allOld = groupSessions(list, 60 * 86_400_000)
    expect(allOld.map((x) => x.id)).toEqual(["older"])
    expect(allOld[0].items).toHaveLength(3)
  })
})
