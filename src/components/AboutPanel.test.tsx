/**
 * 关于页 · 作品引用守卫。
 *
 * 这一节的价值全在「能不能核对」上：只写名字不写链接，等于没法验证引用是否成立。
 * 所以断言都围绕 URL，并且**从 DOM 里读**而不是 import 常量 ——
 * 组件文件只导出组件（react-refresh 的约束），数据通过 `data-credit` 暴露。
 */
import { describe, expect, it, vi, beforeEach } from "vitest"
import { fireEvent, render, waitFor } from "@testing-library/react"
import AboutPanel from "./AboutPanel"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"

const openExternal = vi.fn((_u: string) => Promise.resolve())
const writeClipboard = vi.fn((_t: string) => Promise.resolve())
vi.mock("../lib/platform", () => ({
  openExternal: (u: string) => openExternal(u),
  writeClipboard: (t: string) => writeClipboard(t),
  // 浏览器构建（测试就是这种）：`isTauri()` 为 false，才允许退回 window.open
  isTauri: () => false,
}))

beforeEach(() => openExternal.mockClear())

const mount = () => {
  const utils = render(
    <G11nProvider>
      <ToastProvider>
        <AboutPanel />
      </ToastProvider>
    </G11nProvider>,
  )
  const rows = [...utils.container.querySelectorAll<HTMLElement>("[data-credit]")]
  return { ...utils, rows }
}

describe("关于页 · 作品引用", () => {
  it("至少 5 条引用，每条都有可点的 https 链接（数量只设下限——引用表会增删）", () => {
    const { rows } = mount()
    expect(rows.length).toBeGreaterThanOrEqual(5)
    for (const row of rows) {
      const url = row.getAttribute("title") || ""
      expect(url.startsWith("https://"), row.dataset.credit).toBe(true)
    }
  })

  it("id 唯一（重复会让文案互相覆盖）", () => {
    const { rows } = mount()
    const ids = rows.map((r) => r.dataset.credit)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("每一行都渲染出外链标记与说明文字", () => {
    const { rows } = mount()
    for (const row of rows) {
      expect(row.textContent, row.dataset.credit).toContain("↗")
      // 文案不是 key 本身：出现 about.credit.xxx 说明词典漏了
      expect(row.textContent, row.dataset.credit).not.toContain("about.credit.")
    }
  })

  it("点一行会用那条 URL 打开外链", () => {
    const { rows } = mount()
    fireEvent.click(rows[0])
    expect(openExternal).toHaveBeenCalledWith(rows[0].getAttribute("title"))
  })
})

describe("关于页 · 外链兜底（task 2）", () => {
  it("★ opener 失败时退回 window.open，不再「点了没反应」", async () => {
    openExternal.mockRejectedValueOnce(new Error("opener unavailable"))
    const open = vi.fn(() => ({}) as Window)
    vi.stubGlobal("open", open)
    const { rows } = mount()
    fireEvent.click(rows[0])
    // openUrl 是 async：rejection 要走一个微任务才轮到 window.open
    await waitFor(() => expect(open).toHaveBeenCalledWith(rows[0].getAttribute("title"), "_blank", "noopener,noreferrer"))
    vi.unstubAllGlobals()
  })

  it("★ opener 与 window.open 都失败时复制链接并提示", async () => {
    openExternal.mockRejectedValueOnce(new Error("no opener"))
    vi.stubGlobal("open", vi.fn(() => null))
    const { rows } = mount()
    fireEvent.click(rows[0])
    await waitFor(() => expect(writeClipboard).toHaveBeenCalledWith(rows[0].getAttribute("title")))
    vi.unstubAllGlobals()
  })
})
