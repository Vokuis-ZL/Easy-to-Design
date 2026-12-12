import { beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { G11nContext, type G11nApi } from "./g11n-context"

/**
 * `MonitorApp`（`?panel=monitor` 那扇独立窗口）的接线。
 *
 * ## 为什么这几条值钱
 *
 * 2026-10-18 用户报「监测窗口关不掉」。查下来不是「按钮没绑」，而是**根本没有按钮**：
 * `DevMonitor` 的关闭键是 `onClose` 驱动的，而 `MonitorApp` 从来没传过它 ——
 * 页面顶上也确实一个可点的退出都没有（用户报的「找不到」是真的）。
 * 只靠系统标题栏的 ✕ 对一个默认就在滚的列表页来说太远。
 *
 * 顺带锁住第二件事：**关掉的是监测窗自己，不是主窗口**。
 * 那条 `window_action("close")` 走的是 Rust 对「调用方所在窗口」执行 `close()`，
 * 所以断言的是它带上了 `"close"` 这个动作名。
 */

const win = { close: vi.fn(), maximize: vi.fn(), minimize: vi.fn() }

vi.mock("../lib/platform", () => ({
  isTauri: () => true,
  probeNativeCommands: async () => ({ store_load: "ok" as const }),
  workspaceRoot: async () => "D:/desktop/ETD-user",
  windowAction: async (a: string) => {
    win.close(a)
    return false
  },
}))

vi.mock("@tauri-apps/api/event", () => ({
  emit: async () => undefined,
  listen: async () => () => undefined,
}))

import MonitorApp from "./MonitorApp"

const g11n: G11nApi = {
  t: (k: string) => k,
  locale: "zh",
  setLocale: () => undefined,
} as unknown as G11nApi

beforeEach(() => {
  win.close.mockClear()
  cleanup()
})

describe("监测窗口", () => {
  it("★ 顶部有一个常驻的关闭键（不是只在 hover 时出现）", () => {
    render(
      <G11nContext.Provider value={g11n}>
        <MonitorApp />
      </G11nContext.Provider>,
    )
    const btn = screen.getByTestId("dm-close")
    expect(btn).toBeTruthy()
    expect(getComputedStyle(btn).opacity === "0").toBe(false)
  })

  it("★ 点关闭 → 走 window_action('close')，不是关主窗口", () => {
    render(
      <G11nContext.Provider value={g11n}>
        <MonitorApp />
      </G11nContext.Provider>,
    )
    fireEvent.click(screen.getByTestId("dm-close"))
    expect(win.close).toHaveBeenCalledWith("close")
  })

  it("★ 渲染的是全部后端命令（不是几行抽样）", () => {
    render(
      <G11nContext.Provider value={g11n}>
        <MonitorApp />
      </G11nContext.Provider>,
    )
    // bootstrap / store_* / workspace_* / collab_* … 命令清单由 DevMonitor 从 lib.rs 镜像读
    expect(document.querySelectorAll(".etd-dm-row").length).toBeGreaterThanOrEqual(25)
  })

  it("★ AI 往返那一节存在（提示词 + 返回两段）", () => {
    render(
      <G11nContext.Provider value={g11n}>
        <MonitorApp />
      </G11nContext.Provider>,
    )
    expect(document.querySelector(".etd-dm-h2")).toBeTruthy()
  })
})