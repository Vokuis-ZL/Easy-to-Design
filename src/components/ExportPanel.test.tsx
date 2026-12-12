import { describe, expect, it, beforeEach } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import ExportPanel from "./ExportPanel"
import { StoreProvider } from "../store"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { KEY } from "../store/persist"
import { PLATFORMS } from "../lib/export"
import { comp, doc, page } from "../test/factory"

const clean = () =>
  doc({
    pages: [page({ id: "p1", name: "Home", w: 412, h: 892, comps: [comp("button", { id: "a", x: 16, y: 20, w: 200, h: 52 })] })],
    activePage: "p1",
  })

/** 越界 + 触控过小：导出前体检应当看到，且不阻断导出 */
const broken = () =>
  doc({
    pages: [
      page({
        id: "p1",
        name: "Home",
        w: 412,
        h: 892,
        comps: [comp("button", { id: "a", x: 400, y: 20, w: 160, h: 40 }), comp("card", { id: "b", x: 16, y: 200, w: 33, h: 33 })],
      }),
    ],
    activePage: "p1",
  })

function mount(d: ReturnType<typeof clean>) {
  localStorage.setItem(KEY, JSON.stringify(d))
  return render(
    <StoreProvider>
      <G11nProvider initial="en">
        <ToastProvider>
          <ExportPanel close={() => {}} />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
})

describe("导出面板 · 6 个平台都在，且按组分组", () => {
  it("三个分组标题都在（移动端 / 桌面端 / 国内）", () => {
    const { container } = mount(clean())
    const heads = Array.from(container.querySelectorAll(".etd-export-group-h b")).map((b) => b.textContent)
    expect(heads).toHaveLength(3)
  })

  it("每组都有一句「这组适合什么」", () => {
    const { container } = mount(clean())
    const descs = Array.from(container.querySelectorAll(".etd-export-group-h span")).map((s) => s.textContent || "")
    expect(descs).toHaveLength(3)
    for (const d of descs) expect(d.trim().length).toBeGreaterThan(0)
  })

  it("6 个平台一个不少、一个不多", () => {
    const { container } = mount(clean())
    const pills = Array.from(container.querySelectorAll(".etd-export-pill")) as HTMLElement[]
    expect(PLATFORMS).toHaveLength(6)
    expect(pills).toHaveLength(6)
    expect(pills.map((p) => p.dataset.platform).sort()).toEqual(PLATFORMS.slice().sort())
  })

  it("分组不重不漏：6 张卡分散在 3 组里", () => {
    const { container } = mount(clean())
    const groups = Array.from(container.querySelectorAll(".etd-export-group"))
    const all = groups.flatMap((g) => Array.from(g.querySelectorAll(".etd-export-pill")))
    expect(all).toHaveLength(6)
    const counts = groups.map((g) => g.querySelectorAll(".etd-export-pill").length)
    expect(counts.reduce((a, b) => a + b, 0)).toBe(6)
    for (const n of counts) expect(n).toBeGreaterThan(0)
  })
})

describe("导出面板 · 价值说明与产物概览", () => {
  it("顶部有一句独立的价值说明（「这不是截图，是能跑的生产代码」）", () => {
    const { container } = mount(clean())
    const lede = container.querySelector(".etd-export-lede")
    expect(lede).toBeTruthy()
    expect(lede!.closest(".etd-modal-head")).toBe(null)
  })

  it("每张平台卡都带产物概览（文件数 + 行数 + 令牌数）", () => {
    const { container } = mount(clean())
    const pills = Array.from(container.querySelectorAll(".etd-export-pill")) as HTMLElement[]
    expect(pills).toHaveLength(6)
    for (const p of pills) {
      expect(Number(p.dataset.files), p.dataset.platform!).toBeGreaterThan(0)
      expect(Number(p.dataset.lines), p.dataset.platform!).toBeGreaterThan(0)
      expect(Number(p.dataset.tokens), p.dataset.platform!).toBeGreaterThan(0)
      expect(p.querySelector(".etd-export-pill-meta")).toBeTruthy()
    }
  })

  it("选中平台的概览条列出文件 / 行数 / 令牌，且跟着选中走", () => {
    const { container } = mount(clean())
    const ov = container.querySelector(".etd-export-ov") as HTMLElement
    expect(ov.querySelectorAll("span")).toHaveLength(3)
    const webFiles = Number(ov.dataset.files)
    expect(webFiles).toBeGreaterThan(0)

    const ios = container.querySelector('.etd-export-pill[data-platform="ios"]') as HTMLElement
    fireEvent.click(ios)
    const ov2 = container.querySelector(".etd-export-ov") as HTMLElement
    expect(ov2.dataset.platform).toBe("ios")
    expect(Number(ov2.dataset.files)).toBeGreaterThan(0)
  })
})

describe("导出面板 · 导出前体检（提示但不阻断）", () => {
  it("干净文档显示「体检通过」", () => {
    const { container } = mount(clean())
    const box = container.querySelector(".etd-export-check") as HTMLElement
    expect(box.className).toContain("ok")
    expect(box.dataset.total).toBe("0")
    expect(box.querySelector(".etd-export-check-list")).toBe(null)
  })

  it("有问题时逐条列出规则与数量（越界 / 触控过小）", () => {
    const { container } = mount(broken())
    const box = container.querySelector(".etd-export-check") as HTMLElement
    expect(box.className).toContain("warn")
    expect(Number(box.dataset.total)).toBeGreaterThan(0)
    const items = Array.from(box.querySelectorAll(".etd-export-check-list li")) as HTMLElement[]
    expect(items.length).toBeGreaterThan(0)
    const rules = items.map((li) => li.dataset.rule)
    expect(rules).toContain("bounds")
    expect(rules).toContain("touch")
    for (const li of items) expect(Number(li.dataset.n)).toBeGreaterThan(0)
  })

  it("有体检问题也照样能导出：下载 zip 按钮没被禁用", () => {
    mount(broken())
    const zip = screen.getByRole("button", { name: /Download/ }) as HTMLButtonElement
    expect(zip.disabled).toBe(false)
  })

  it("体检只提示不代劳修复：面板里没有第二个「一键修复」", () => {
    const { container } = mount(broken())
    expect(container.querySelector(".etd-export-check .etd-fixall")).toBe(null)
  })
})