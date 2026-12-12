/**
 * 检查器分组的守卫。
 *
 * 三件事被守住，每一件都对应一次真实的退化：
 * 1. **默认展开的组包含主能力**（内容 / 布局 / 交互）。
 *    早先把「交互」也默认折叠了，`ActionEditor` 的按钮点不到 ——
 *    而动作模型（8 种 + link/back 同步）是这个产品与"画图工具"的分水岭，
 *    藏进折叠区等于把这个差异藏起来。这条断言就是防那个。
 * 2. **折叠状态是模块级的**：面板卸载不丢。与灵感库 `libview.ts` 同一条纪律。
 * 3. **`getInsGroups()` 返回稳定引用** —— 每次调用都造新对象会让
 *    `useSyncExternalStore` 无限循环（这是模块级外部状态最经典的坑）。
 */
import { afterEach, describe, expect, it } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import {
  DEFAULT_OPEN_FOR_TEST,
  GROUPS,
  getInsGroups,
  getInsGroupsServer,
  isGroupOpen,
  openInsGroup,
  resetInsGroups,
  subscribeInsGroups,
  toggleInsGroup,
} from "./inspector-groups"
import { InsSection } from "../components/InspectorSections"

afterEach(() => {
  // 模块级状态跨用例不重置会互相污染 —— 每条用例都必须复位
  resetInsGroups()
})

describe("检查器分组 · 状态层", () => {
  it("GROUPS 里每个 id 都能在默认展开表里找到（漏一个就是 undefined）", () => {
    for (const g of GROUPS) {
      expect(typeof DEFAULT_OPEN_FOR_TEST[g], `${g} 缺默认值`).toBe("boolean")
    }
  })

  it("★ 主能力默认展开：内容 / 布局 / 交互不能藏起来", () => {
    for (const g of ["content", "layout", "action"] as const) {
      expect(DEFAULT_OPEN_FOR_TEST[g], `${g} 不该默认折叠`).toBe(true)
    }
  })

  it("锦上添花的组默认收起（外观 / 动效 / 图层）", () => {
    for (const g of ["look", "motion", "layer"] as const) {
      expect(DEFAULT_OPEN_FOR_TEST[g], `${g} 不该默认展开`).toBe(false)
    }
  })

  it("切换后状态变化并通知订阅者", () => {
    let n = 0
    const off = subscribeInsGroups(() => n++)
    const before = isGroupOpen("look")
    toggleInsGroup("look")
    expect(isGroupOpen("look"), "切换后状态没变").toBe(!before)
    expect(n, "订阅者没被通知").toBe(1)
    off()
    toggleInsGroup("look")
    expect(n, "取消订阅后仍在通知").toBe(1)
  })

  it("★ getInsGroups 返回稳定引用（否则 useSyncExternalStore 无限循环）", () => {
    const a = getInsGroups()
    const b = getInsGroups()
    expect(a, "两次调用应返回同一个对象引用").toBe(b)
    // 状态没变时，读出来的布尔值也必须一致（这一条才是 useSyncExternalStore 真正要的）
    expect(a.look).toBe(b.look)
    openInsGroup("motion")
    const c = getInsGroups()
    expect(c.motion, "状态应已变为展开").toBe(true)
    expect(c, "状态变了快照必须换新引用，否则订阅者收不到通知").not.toBe(a)
  })

  it("服务端快照存在且默认交互展开（getServerSnapshot 不能返回 undefined）", () => {
    expect(getInsGroupsServer().action, "SSR 下交互组应展开").toBe(true)
  })

  it("openInsGroup 对已展开的组幂等（不重复通知）", () => {
    let n = 0
    const off = subscribeInsGroups(() => n++)
    openInsGroup("content")
    expect(n, "已展开的组不该再触发一次更新").toBe(0)
    off()
  })
})

describe("检查器分组 · 组件", () => {
  it("渲染出可折叠的分区，aria-expanded 反映状态", () => {
    render(
      <>
        <InsSection group="look" title="外观">
          <button>内部按钮</button>
        </InsSection>
      </>,
    )
    const head = screen.getByRole("button", { name: /外观/ })
    expect(head.getAttribute("aria-expanded"), "默认收起的组应报 false").toBe("false")
    fireEvent.click(head)
    expect(head.getAttribute("aria-expanded"), "点击后应展开").toBe("true")
  })

  it("折叠时子内容仍在 DOM 里（grid 收起，不是 display:none）", () => {
    const { container } = render(
      <InsSection group="motion" title="动效">
        <button>内部按钮</button>
      </InsSection>,
    )
    //  关键区别：内容在 DOM 里（`querySelector` 能找到），
    // 但对辅助技术与 `getByRole` 不可见（`aria-hidden` 让 role 查询忽略它）。
    // 若是 display:none，DOM 里也会被移走，焦点在展开时会丢位置。
    const inner = container.querySelector(".etd-ins-sec-inner")
    expect(inner, "折叠时内容应仍在 DOM 里").toBeTruthy()
    expect(container.querySelector(".etd-ins-sec-body")?.getAttribute("aria-hidden"), "折叠时应对辅助技术隐藏").toBe("true")
  })

  it("展开后 aria-hidden 变 false", () => {
    const { container } = render(
      // 用默认收起的 look 组 —— content 组的默认就是展开的，点一下会收起
      <InsSection group="look" title="外观">
        <span>x</span>
      </InsSection>,
    )
    expect(container.querySelector(".etd-ins-sec-body")?.getAttribute("aria-hidden")).toBe("true")
    fireEvent.click(screen.getByRole("button", { name: /外观/ }))
    expect(container.querySelector(".etd-ins-sec-body")?.getAttribute("aria-hidden")).toBe("false")
  })

  it("折叠时给出摘要提示，展开后消失", () => {
    render(
      <InsSection group="layer" title="图层" hint="3 项">
        <span>x</span>
      </InsSection>,
    )
    expect(screen.getByText("3 项")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /图层/ }))
    expect(screen.queryByText("3 项"), "展开后摘要应消失").toBeNull()
  })

  it("分区头是唯一的交互控件（标题不是独立的可点元素）", () => {
    render(
      <InsSection group="content" title="内容">
        <span>x</span>
      </InsSection>,
    )
    // 整个分区只有一个 button：分区头。标题只是它内部的文本，
    // 不该额外产生一个可聚焦控件（否则 Tab 序列会多停一次）。
    const buttons = screen.getAllByRole("button")
    expect(buttons.length, "分区内应只有一个按钮").toBe(1)
    expect(buttons[0].getAttribute("aria-expanded")).toBe("true")
  })
})