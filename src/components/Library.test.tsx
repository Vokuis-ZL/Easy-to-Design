/**
 * 灵感库面板 · 只剩「参考」页签的守卫。
 *
 * 这个面板现在是**一页**：设计网站外链列表。所以断言只有三件事：
 * 只剩一个页签、列表真的渲染出来了、面板能被关掉（按钮 / Esc / 点背景）。
 *
 * 为什么值得留一条：面板被砍到只剩一层壳之后，最容易出的错是「壳还在、内容没挂上」
 * —— 懒加载边界一旦接错（忘了 Suspense、或者把 `ReferenceSites` 直接 import 到别处），
 * 界面就是一个空面板，**不报错**。
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import Library from "./Library"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { REF_SITES } from "../reference/sites"

const openExternal = vi.fn((_u: string) => Promise.resolve())
vi.mock("../lib/platform", () => ({
  openExternal: (u: string) => openExternal(u),
  writeClipboard: (_t: string) => Promise.resolve(),
  isTauri: () => false,
}))

beforeEach(() => openExternal.mockClear())

const mount = () => {
  const close = vi.fn()
  const utils = render(
    <G11nProvider initial="zh">
      <ToastProvider>
        <Library close={close} />
      </ToastProvider>
    </G11nProvider>,
  )
  return { ...utils, close }
}

describe("灵感库 · 只剩参考页签", () => {
  it("页签只有一个，且是「参考」", () => {
    const { container } = mount()
    const tabs = [...container.querySelectorAll(".etd-lib-tabs button")]
    expect(tabs).toHaveLength(1)
    expect(tabs[0].textContent).toContain("参考")
    expect(tabs[0].className).toContain("on")
  })

  it("★ 列表真的挂上了（不是空壳）：条目数等于数据源", async () => {
    const { container } = mount()
    await waitFor(() => {
      expect(container.querySelectorAll("[data-site]").length).toBe(REF_SITES.length)
    })
  })

  it("点一行用系统浏览器打开", async () => {
    const { container } = mount()
    const row = await waitFor(() => {
      const el = container.querySelector('[data-site="awwwards"]') as HTMLElement | null
      expect(el, "Awwwards 条目应存在").toBeTruthy()
      return el as HTMLElement
    })
    fireEvent.click(row)
    expect(openExternal).toHaveBeenCalledWith("https://www.awwwards.com/")
  })

  it("三种关法都生效：关闭按钮 / Esc / 点背景", async () => {
    // 关闭按钮
    const a = mount()
    fireEvent.click(a.getByTitle("关闭"))
    expect(a.close).toHaveBeenCalledTimes(1)
    a.unmount()

    // Esc
    const b = mount()
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))
    })
    expect(b.close).toHaveBeenCalledTimes(1)
    b.unmount()

    // 点背景（`.etd-lib` 本身，不是窗口）
    const c = mount()
    fireEvent.click(c.container.querySelector(".etd-lib") as HTMLElement)
    expect(c.close).toHaveBeenCalledTimes(1)
  })
})
