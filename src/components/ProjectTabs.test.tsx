import type { ComponentProps } from "react"
import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { ProjectTabs, type OpenTab } from "./ProjectTabs"
import { targetIndex } from "../lib/tabs"
import { G11nContext } from "./g11n-context"

/**
 *  这些断言**曾经**写的是键名本身（`"lch.newTab"`），靠 `t()` 在词典缺键时回落到键
 * 来通过。四语词典补齐之后 DOM 里渲染的是中文，断言再也匹配不上 —— 那批测试当时
 * 断言的是「还没写文案」这个中间状态。现在断言真实文案。
 *
 * 下面那条注入假 `t` 的测试仍然保留：它要验的是**插值**（`{name}` 有没有被替换），
 * 真实词典那条验不出这个 —— 换语言后文案也变了，那是另一回事。
 */
const S = {
  tabsLabel: "打开的项目",
  newTab: "打开其他项目",
  closeTab: "关闭 ",
} as const

const tab = (id: string): OpenTab => ({ id, name: "P" + id, icon: "*" })

const handlers = () => ({ onSelect: vi.fn(), onClose: vi.fn(), onNew: vi.fn(), onReorder: vi.fn() })

function mount(p: Partial<ComponentProps<typeof ProjectTabs>> = {}) {
  const h = handlers()
  render(<ProjectTabs tabs={[tab("a"), tab("b"), tab("c")]} activeId="b" {...h} {...p} />)
  return h
}

describe("ProjectTabs", () => {
  it("每个打开的项目一个 tab，激活态用 aria-selected 表达", () => {
    mount()
    expect(screen.getAllByRole("tab").map((x) => x.getAttribute("aria-selected"))).toEqual(["false", "true", "false"])
    expect(screen.getByRole("tablist", { name: S.tabsLabel })).toBeTruthy()
  })

  it("切标签 = 报告那个 id", () => {
    const h = mount()
    fireEvent.click(screen.getAllByRole("tab")[2])
    expect(h.onSelect).toHaveBeenCalledWith("c")
  })

  it("关闭按钮只报关闭，不顺带切标签", () => {
    const h = mount()
    const closes = screen.getAllByRole("button", { name: new RegExp("^" + S.closeTab) })
    expect(closes.length).toBe(3)
    fireEvent.click(closes[2])
    expect(h.onClose).toHaveBeenCalledWith("c")
    // 关闭按钮与 tab 按钮是兄弟节点；一旦嵌套，点关闭会先触发切标签。
    expect(h.onSelect).not.toHaveBeenCalled()
  })

  it("关闭按钮的可访问名带上项目名 —— 三个 ✕ 不该都只念「关闭」", () => {
    render(
      <G11nContext.Provider
        value={{
          locale: "zh",
          setLocale: () => {},
          t: (k, v) => (v && "name" in v ? k + ":" + v.name : k),
        }}
      >
        <ProjectTabs tabs={[tab("a"), tab("b"), tab("c")]} activeId="b" {...handlers()} />
      </G11nContext.Provider>,
    )
    const names = screen.getAllByRole("button", { name: /^lch\.closeTab/ }).map((b) => b.getAttribute("aria-label"))
    // 这条注入的是假 `t`，所以可访问名是**键 + 插值结果**，不是词典里的中文 ——
    // 它要验的是「{name} 有没有被替换」，而不是文案。
    expect(names).toEqual(["lch.closeTab:Pa", "lch.closeTab:Pb", "lch.closeTab:Pc"])
  })

  it("「+」回到启动页新建", () => {
    const h = mount()
    fireEvent.click(screen.getByRole("button", { name: S.newTab }))
    expect(h.onNew).toHaveBeenCalledTimes(1)
  })

  it("一个标签都没有 → 什么都不渲染（启动页已经占着屏幕，留个孤立 ✕ 没有上下文）", () => {
    mount({ tabs: [] })
    expect(screen.queryByRole("tablist")).toBeNull()
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("全部是原生 button，可聚焦", () => {
    mount()
    for (const b of screen.getAllByRole("button")) {
      expect(b.tagName).toBe("BUTTON")
      expect(b.getAttribute("type")).toBe("button")
    }
    const first = screen.getAllByRole("tab")[0]
    first.focus()
    expect(document.activeElement).toBe(first)
  })
})

describe("ProjectTabs 拖动排序", () => {
  /** 空位算法：其余标签里「中心在指针左边」的个数就是插入位。 */
  it("按中线计数，而不是看指针压在哪个矩形上", () => {
    // 三张各 100 宽：中心 50 / 150 / 250
    const rects = [0, 100, 200].map((left) => ({ left, width: 100 }))
    expect(targetIndex(rects, 0)).toBe(0)
    expect(targetIndex(rects, 49)).toBe(0)
    expect(targetIndex(rects, 51)).toBe(1)
    expect(targetIndex(rects, 251)).toBe(3)
  })

  it("小于阈值算点击：不报重排，且照常切标签", () => {
    const h = mount()
    const tab = screen.getAllByRole("tab")[0]
    const box = tab.parentElement as HTMLElement
    fireEvent.pointerDown(box, { button: 0, clientX: 10 })
    fireEvent.pointerMove(box, { clientX: 13 })
    expect(h.onReorder).not.toHaveBeenCalled()
    fireEvent.pointerUp(box)
    fireEvent.click(tab)
    expect(h.onSelect).toHaveBeenCalledWith("a")
  })

  it("超过阈值报重排，松手后那发 click 被吞掉（否则拖完还会切过去）", () => {
    const h = mount()
    const tab = screen.getAllByRole("tab")[0]
    const box = tab.parentElement as HTMLElement
    fireEvent.pointerDown(box, { button: 0, clientX: 10 })
    fireEvent.pointerMove(box, { clientX: 200 })
    expect(h.onReorder).toHaveBeenCalledWith("a", expect.any(Number))
    fireEvent.pointerUp(box)
    fireEvent.click(tab)
    expect(h.onSelect).not.toHaveBeenCalled()
  })
})