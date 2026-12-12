import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

/**
 * 在场层的**决策**测试：什么时候发、发几次、谁的坐标被保留、掉线怎么算。
 *
 *  全 mock `@tauri-apps/api/*`（同 `collab-sync.test.tsx`）：这里没有 socket，
 * 只有 `invoke`。真要两个人同房是两台机器的事。
 */
const core = vi.hoisted(() => ({ invoke: vi.fn(), listen: vi.fn() }))

vi.mock("@tauri-apps/api/core", () => ({ invoke: core.invoke }))
vi.mock("@tauri-apps/api/event", () => ({ listen: core.listen }))

import {
  applyPresence,
  getFollowing,
  getPeers,
  peerHue,
  prunePresence,
  publishPresence,
  resetPresence,
  setFollowing,
  setPresenceRoom,
} from "./presence"

function sends(): Record<string, unknown>[] {
  return core.invoke.mock.calls
    .filter((c) => c[0] === "collab_send")
    .map((c) => JSON.parse(String((c[1] as { payload: string }).payload)))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] })
  vi.setSystemTime(0)
  core.invoke.mockReset()
  core.invoke.mockImplementation(() => Promise.resolve(undefined))
  resetPresence()
})

afterEach(() => {
  resetPresence()
  vi.useRealTimers()
})

describe("presence · 收到别人的状态", () => {
  it("房主自报的名字优先于 fromName —— 房主的 fromName 在线上是空串", () => {
    applyPresence("host", { t: "presence", name: "评审间", fromName: "", page: "p1", x: 3, y: 4, sel: "" })
    applyPresence("c1", { t: "presence", name: "", fromName: "ann", page: "p1", x: 5, y: 6, sel: "c9" })
    const peers = getPeers()
    expect(peers.map((p) => p.name)).toEqual(["评审间", "ann"])
    expect(peers[1]).toMatchObject({ id: "c1", page: "p1", x: 5, y: 6, sel: "c9" })
  })

  it("同一个人再来一条是**更新**，不是多一个头像", () => {
    applyPresence("c1", { t: "presence", name: "ann", page: "p1", x: 0, y: 0, sel: "" })
    applyPresence("c1", { t: "presence", name: "ann", page: "p2", x: 40, y: 50, sel: "c2" })
    expect(getPeers()).toHaveLength(1)
    expect(getPeers()[0]).toMatchObject({ page: "p2", x: 40, y: 50, sel: "c2" })
  })

  it("超过 TTL 没心跳就当走了；正在跟随的人被淘汰时跟随一起停", () => {
    applyPresence("c1", { t: "presence", name: "ann", page: "p1", x: 0, y: 0, sel: "" })
    setFollowing("c1")
    expect(getFollowing()).toBe("c1")
    // TTL 是 15s：14s 还在，16s 就没了。
    expect(prunePresence(14_000)).toBe(false)
    expect(prunePresence(16_000)).toBe(true)
    expect(getPeers()).toEqual([])
    expect(getFollowing()).toBeNull()
  })

  it("颜色由 id 决定，同一个 id 永远同一个色相", () => {
    expect(peerHue("c1")).toBe(peerHue("c1"))
    expect(peerHue("c1")).toBeGreaterThanOrEqual(0)
    expect(peerHue("c1")).toBeLessThan(360)
  })
})

describe("presence · 发自己的状态", () => {
  it("不在房间里一个字节都不发", () => {
    publishPresence({ x: 1, y: 2 })
    vi.advanceTimersByTime(500)
    expect(sends()).toEqual([])
  })

  it("节流 80ms，而且补发**最后**那个位置（不是第一帧）", () => {
    setPresenceRoom(true, { name: "ann", role: "editor" })
    vi.advanceTimersByTime(80)
    expect(sends()).toHaveLength(1)
    expect(sends()[0]).toMatchObject({ t: "presence", name: "ann", role: "editor" })

    core.invoke.mockClear()
    vi.advanceTimersByTime(100)
    // 窗口已经过去：这一发立刻出去
    publishPresence({ x: 10 })
    expect(sends()).toHaveLength(1)
    // 后面两帧挤在同一个窗口里，只留一个定时器（不该已经发出去）
    publishPresence({ x: 20 })
    publishPresence({ x: 30 })
    expect(sends()).toHaveLength(1)
    vi.advanceTimersByTime(80)
    expect(sends()).toHaveLength(2)
    // 尾沿补发的是**最后**那个位置 —— 否则光标会停在 20
    expect(sends()[1]).toMatchObject({ x: 30 })
  })

  it("离开房间：清空在场表并停掉心跳（否则离开后还在发包）", () => {
    applyPresence("c1", { t: "presence", name: "ann", page: "p1", x: 0, y: 0, sel: "" })
    setPresenceRoom(true, { name: "ann", role: "editor" })
    vi.advanceTimersByTime(80)
    setPresenceRoom(false)
    core.invoke.mockClear()
    vi.advanceTimersByTime(5000)
    expect(sends()).toEqual([])
    expect(getPeers()).toEqual([])
  })
})
