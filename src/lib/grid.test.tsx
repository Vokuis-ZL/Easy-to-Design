import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { gridLayout } from "./grid"
import VirtualGrid from "../components/VirtualGrid"

const base = { itemHeight: 200, gap: 14, minColWidth: 220, overscan: 2, scrollTop: 0, viewportHeight: 600 }

describe("gridLayout · 纯布局计算", () => {
  it("按容器宽度决定列数", () => {
    expect(gridLayout({ ...base, count: 100, width: 220 }).cols).toBe(1)
    expect(gridLayout({ ...base, count: 100, width: 460 }).cols).toBe(2)
    expect(gridLayout({ ...base, count: 100, width: 1000 }).cols).toBe(4)
  })

  it("列宽填满容器（含 gap 扣除）", () => {
    const l = gridLayout({ ...base, count: 10, width: 1000 })
    expect(l.cols).toBe(4)
    expect(l.colWidth).toBeCloseTo((1000 - 14 * 3) / 4, 5)
  })

  it("总高度 = 行数 × 行高 - 末尾 gap", () => {
    const l = gridLayout({ ...base, count: 10, width: 460 })
    expect(l.rows).toBe(5)
    expect(l.totalHeight).toBe(5 * 200 + 4 * 14)
  })

  it("只计算可见窗口，带 overscan", () => {
    const l = gridLayout({ ...base, count: 1000, width: 460, scrollTop: 0 })
    expect(l.startIndex).toBe(0)
    expect(l.endIndex).toBeLessThan(30)
    const mid = gridLayout({ ...base, count: 1000, width: 460, scrollTop: 2000 })
    expect(mid.startIndex).toBeGreaterThan(0)
    expect(mid.endIndex).toBeGreaterThan(mid.startIndex)
    expect(mid.endIndex).toBeLessThan(1000)
  })

  it("滚到底部时窗口不越界", () => {
    const l = gridLayout({ ...base, count: 17, width: 460, scrollTop: 1e6 })
    expect(l.endIndex).toBe(16)
    expect(l.startIndex).toBeLessThanOrEqual(16)
  })

  it("空列表与零宽（jsdom）安全", () => {
    const l = gridLayout({ ...base, count: 0, width: 0 })
    expect(l.cols).toBe(1)
    expect(l.totalHeight).toBe(0)
    expect(l.endIndex).toBe(-1)
  })

  it("宽高为 0 时回退到最小列宽，不产生 NaN", () => {
    const l = gridLayout({ ...base, count: 5, width: 0 })
    expect(Number.isFinite(l.colWidth)).toBe(true)
    expect(l.colWidth).toBe(220)
  })
})

describe("gridLayout · 自适应行高（aspect）", () => {
  it("列宽越宽，行高越高（卡片随可用宽度缩放）", () => {
    const narrow = gridLayout({ ...base, count: 10, width: 224, aspect: 1.6, extraHeight: 96 })
    const wide = gridLayout({ ...base, count: 10, width: 448, aspect: 1.6, extraHeight: 96 })
    expect(narrow.cols).toBe(1)
    expect(wide.cols).toBe(1)
    expect(narrow.itemHeight).toBe(236)
    expect(wide.itemHeight).toBe(376)
    expect(wide.itemHeight).toBeGreaterThan(narrow.itemHeight)
  })

  it("行高 = 列宽 / 宽高比 + 附加高度", () => {
    const l = gridLayout({ ...base, count: 4, width: 460, aspect: 2, extraHeight: 100 })
    expect(l.itemHeight).toBe(Math.round(l.colWidth / 2 + 100))
  })

  it("maxItemHeight 限制超宽容器下的行高", () => {
    const l = gridLayout({ ...base, count: 1, width: 400, aspect: 1, extraHeight: 0, maxItemHeight: 320 })
    expect(l.cols).toBe(1)
    expect(l.itemHeight).toBe(320)
    expect(l.totalHeight).toBe(320)
  })

  it("总高与行高保持一致，不出现负值或 NaN", () => {
    const l = gridLayout({ ...base, count: 7, width: 700, aspect: 1.5, extraHeight: 80 })
    expect(l.itemHeight).toBeGreaterThan(0)
    expect(l.totalHeight).toBe(l.rows * l.itemHeight + (l.rows - 1) * base.gap)
  })
})

describe("VirtualGrid · 渲染窗口", () => {
  const items = Array.from({ length: 500 }, (_, i) => "item-" + i)

  it("只渲染窗口内的条目，而不是 500 条", () => {
    render(<VirtualGrid items={items} itemHeight={200} minColWidth={220} renderItem={(x) => <span>{x}</span>} />)
    expect(screen.getByText("item-0")).toBeTruthy()
    expect(screen.queryByText("item-400")).toBeNull()
    expect(screen.getAllByRole("listitem").length).toBeLessThan(40)
  })

  it("空列表时展示 empty 文案", () => {
    render(<VirtualGrid items={[]} itemHeight={200} minColWidth={220} renderItem={(x) => <span>{String(x)}</span>} empty={<span>nothing</span>} />)
    expect(screen.getByText("nothing")).toBeTruthy()
    expect(screen.queryAllByRole("listitem").length).toBe(0)
  })

  it("header 不参与虚拟化", () => {
    render(<VirtualGrid items={items} itemHeight={200} minColWidth={220} header={<div>HEAD</div>} renderItem={(x) => <span>{x}</span>} />)
    expect(screen.getByText("HEAD")).toBeTruthy()
  })

  it("aspect 模式下也能渲染", () => {
    render(<VirtualGrid items={items} itemHeight={200} minColWidth={220} aspect={1.6} extraHeight={96} renderItem={(x) => <span>{x}</span>} />)
    expect(screen.getByText("item-0")).toBeTruthy()
  })
})
