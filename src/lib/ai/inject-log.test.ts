import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

/**
 * `inject-log` 的跨窗口广播。
 *
 * ## 为什么这条测试值钱
 *
 * 2026-10-18 的真 bug：监测窗口是 Rust `window_open` 开出来的**第二个 webview**，
 * 每个 webview 有**各自的 JS 堆**，所以本模块的模块级缓冲在监测窗口里**永远是空的** ——
 * 用户看到「尚未发起请求」，而主窗口明明刚发过一次。
 *
 * 这类错**任何组件测试都抓不到**：在同一个 webview 里缓冲当然是好的。
 * 能抓住它的只有「另一个堆收到了广播」这条事实，所以这里显式模拟第二次订阅。
 */
const emitted: { event: string; payload: unknown }[] = []

vi.mock("@tauri-apps/api/event", () => ({
  emit: (event: string, payload: unknown) => {
    emitted.push({ event, payload })
    return Promise.resolve()
  },
  listen: () => Promise.resolve(() => undefined),
}))

import {
  EXCHANGE_EVENT,
  adoptRemoteExchange,
  getInjectedPrompts,
  latestExchange,
  onInjectedPrompts,
  recordInjectedPrompt,
  resetInjectedPrompts,
} from "./inject-log"

/** 广播走 `await import(...)`，所以断言前放一个宏任务轮次让 promise 落定 */
const flush = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  emitted.length = 0
  resetInjectedPrompts()
})

afterEach(() => {
  resetInjectedPrompts()
})

describe("AI 往返记录", () => {
  it("记一次往返后，本窗口能读到提示词**和**返回", () => {
    recordInjectedPrompt("你是屏幕设计助手", { model: "gpt-4o-mini" }, '{"screens":[]}')
    const last = latestExchange()
    expect(last?.prompt).toBe("你是屏幕设计助手")
    expect(last?.response).toBe('{"screens":[]}')
  })

  it("★ 同一条 prompt 的第二次记录会顶掉第一次的空返回（而不是留下两条）", () => {
    recordInjectedPrompt("P", {}, "")
    recordInjectedPrompt("P", {}, "R")
    expect(getInjectedPrompts()).toHaveLength(1)
    expect(latestExchange()?.response).toBe("R")
  })

  it("★ 每次记录都广播一次，事件名固定", async () => {
    recordInjectedPrompt("A", {}, "a")
    recordInjectedPrompt("B", {}, "b")
    await flush()
    expect(emitted).toHaveLength(2)
    expect(emitted[0].event).toBe(EXCHANGE_EVENT)
    expect(emitted[1].payload).toMatchObject({ prompt: "B", response: "b" })
  })

  it("空提示词不入缓冲也不广播（否则「尚未发起请求」这句话变成谎话）", () => {
    recordInjectedPrompt("   ", {}, "x")
    expect(getInjectedPrompts()).toHaveLength(0)
    expect(emitted).toHaveLength(0)
  })

  /**
   * 监测窗口走的就是这条：本地缓冲天生是空的，靠广播把记录**喂进视图**。
   * 它不进 `buf` —— 否则收到一条就再广播一次，两个窗口会对着广播。
   */
  it("★ 另一个窗口（本地缓冲为空）能通过 adopt 看到主窗口的往返", () => {
    resetInjectedPrompts()
    expect(latestExchange()).toBeNull()

    let seen: string | null = null
    const un = onInjectedPrompts((x) => {
      seen = x.prompt
    })
    adoptRemoteExchange({ prompt: "来自主窗口", response: "OK", meta: { model: "m" }, at: 1 })
    un()
    expect(seen).toBe("来自主窗口")
    // 本地缓冲仍然是空的：远端的记录不归我们存（存了就会再广播，两个窗口对着广播）
    expect(latestExchange()).toBeNull()
  })

  it("★ 广播失败不许把调用方带崩（浏览器里没有事件总线）", async () => {
    const core = await import("@tauri-apps/api/event")
    vi.spyOn(core, "emit").mockRejectedValueOnce(new Error("no IPC"))
    expect(() => recordInjectedPrompt("X", {}, "y")).not.toThrow()
  })
})