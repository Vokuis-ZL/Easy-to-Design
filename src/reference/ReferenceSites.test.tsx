/**
 * 参考网站列表的接线守卫。
 *
 * 这一页现在只有一件事要做对：**点一行就用系统默认浏览器打开那个 URL**。
 * 所以断言围绕 URL —— 列表渲染、点击打开、搜索收窄，三件事各一条。
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import ReferenceSites from "./ReferenceSites"
import { G11nProvider } from "../components/G11n"
import { ToastProvider } from "../components/Toast"
import { REF_SITES } from "./sites"

const openExternal = vi.fn((_u: string) => Promise.resolve())
const writeClipboard = vi.fn((_t: string) => Promise.resolve())
vi.mock("../lib/platform", () => ({
  openExternal: (u: string) => openExternal(u),
  writeClipboard: (t: string) => writeClipboard(t),
  isTauri: () => false,
}))

beforeEach(() => {
  openExternal.mockClear()
  writeClipboard.mockClear()
})

const mount = () =>
  render(
    <G11nProvider initial="zh">
      <ToastProvider>
        <ReferenceSites />
      </ToastProvider>
    </G11nProvider>,
  )

describe("参考网站列表", () => {
  it("渲染出全部条目与分组标题", () => {
    const { container } = mount()
    expect(container.querySelectorAll("[data-site]").length).toBe(REF_SITES.length)
    expect(container.querySelectorAll(".etd-refsite-gh").length).toBeGreaterThan(0)
  })

  it("★ 点一行用系统浏览器打开该 URL", () => {
    const { container } = mount()
    const row = container.querySelector('[data-site="awwwards"]') as HTMLElement
    expect(row, "Awwwards 条目应存在").toBeTruthy()
    fireEvent.click(row)
    expect(openExternal).toHaveBeenCalledWith("https://www.awwwards.com/")
  })

  it("搜索把结果收窄，且仍有命中", () => {
    const { container } = mount()
    const input = screen.getByRole("searchbox")
    fireEvent.change(input, { target: { value: "mobbin" } })
    const rows = container.querySelectorAll("[data-site]")
    expect(rows.length).toBeLessThan(REF_SITES.length)
    expect(rows.length).toBeGreaterThan(0)
  })

  it("★ 四语描述齐全：每个站点在四种语言下都不是空串", () => {
    for (const s of REF_SITES) {
      for (const loc of ["zh", "en", "ja", "ko"] as const) {
        expect(s.desc[loc]?.trim(), `${s.id}.${loc}`).toBeTruthy()
      }
    }
  })
})
