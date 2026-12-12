import { beforeEach, describe, expect, it } from "vitest"
import {
  __resetQueueSeq,
  editQueued,
  enqueue,
  moveQueued,
  removeQueued,
  sendAction,
  takeFirst,
  type QueuedMsg,
} from "./queue"

beforeEach(() => __resetQueueSeq())

describe("sendAction（回车决策表）", () => {
  it("空闲 + 有内容 = 普通发送（不排队）", () => {
    expect(sendAction({ busy: false, hasText: true })).toBe("send")
  })

  it("忙碌 + 回车 = 排队", () => {
    expect(sendAction({ busy: true, hasText: true })).toBe("queue")
  })

  it("忙碌 + Alt/Meta+回车 = 引导", () => {
    expect(sendAction({ busy: true, hasText: true, altKey: true })).toBe("steer")
  })

  it("空输入永远什么都不做（忙不忙都一样）", () => {
    expect(sendAction({ busy: true, hasText: false, altKey: true })).toBe("ignore")
    expect(sendAction({ busy: false, hasText: false })).toBe("ignore")
  })
})

describe("队列操作", () => {
  const seed = (): QueuedMsg[] => enqueue(enqueue([], "第一条"), "第二条")

  it("入队保留顺序，空白不产生条目", () => {
    const q = seed()
    expect(q.map((x) => x.text)).toEqual(["第一条", "第二条"])
    expect(enqueue(q, "   ")).toBe(q)
  })

  it("id 唯一", () => {
    const q = enqueue(enqueue([], "a"), "b")
    expect(new Set(q.map((x) => x.id)).size).toBe(2)
  })

  it("takeFirst 取出队首，空队列返回 null", () => {
    const { first, rest } = takeFirst(seed())
    expect(first?.text).toBe("第一条")
    expect(rest.map((x) => x.text)).toEqual(["第二条"])
    expect(takeFirst([]).first).toBeNull()
  })

  it("删除按 id，删不存在的 id 不改动", () => {
    const q = seed()
    expect(removeQueued(q, q[0].id).map((x) => x.text)).toEqual(["第二条"])
    expect(removeQueued(q, "nope")).toBe(q)
  })

  it("编辑成空白 = 删除（空消息不该再发一次空请求）", () => {
    const q = seed()
    expect(editQueued(q, q[1].id, "  ").map((x) => x.text)).toEqual(["第一条"])
    expect(editQueued(q, q[1].id, "改过").map((x) => x.text)).toEqual(["第一条", "改过"])
  })

  it("上下移动夹取边界，越界不抛", () => {
    const q = seed()
    const up = moveQueued(q, q[1].id, -1)
    expect(up.map((x) => x.text)).toEqual(["第二条", "第一条"])
    const down = moveQueued(q, q[0].id, -1)
    expect(down.map((x) => x.text)).toEqual(["第一条", "第二条"])
    expect(moveQueued(q, "nope", 1)).toBe(q)
  })
})
