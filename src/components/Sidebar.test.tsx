import { describe, expect, it, beforeEach } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import Palette from "./Palette"
import { StoreProvider } from "../store"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { KEY } from "../store/persist"
import { PALETTE_GROUPS } from "../lib/spec"
import { RAIL_TABS } from "../lib/rail-tabs"
import { comp, doc, page } from "../test/factory"
import { patchPrefs, resetPrefsModule } from "../lib/prefs-store"

function mount() {
  localStorage.setItem(
    KEY,
    JSON.stringify(
      doc({
        pages: [page({ id: "p1", name: "Home", w: 412, h: 892, comps: [comp("button", { id: "a", x: 16, y: 20 })] })],
        activePage: "p1",
      }),
    ),
  )
  return render(
    <StoreProvider>
      <G11nProvider initial="en">
        <ToastProvider>
          <Palette />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
}

const tab = (name: RegExp) => screen.getByRole("button", { name })

describe("侧栏 · 每个 tab 只有一张大卡", () => {
  const TABS: [RegExp, string][] = [
    [/Components/, "components"],
    [/Layers/, "layers"],
    [/Animations/, "anims"],
    [/Theme/, "theme"],
    [/checks/i, "checks"],
  ]

  it.each(TABS)("%s 页恰好一张 .etd-sheet", (name) => {
    const { container, unmount } = mount()
    fireEvent.click(tab(name))
    expect(container.querySelectorAll(".etd-sheet")).toHaveLength(1)
    expect(container.querySelectorAll(".etd-sheet .etd-panel")).toHaveLength(0)
    unmount()
  })

  /**
   * 「AI 对话」与「多人协作」各占**整个面板体**，不是分区里的一张 sheet。
   *
   * 它们不进 TABS 表：切过去时 `.etd-dockbody` 里换成了 `.etd-ai2` / `.etd-collab`，
   * 上面那条 `it.each` 断言的 `.etd-sheet` 数量会是 0 —— 那不是「多了一张卡」，
   * 那是**换了一张卡**。这两个自带内层滚动（消息流 / 成员列表要独立滚，
   * 头与底要钉住），用 sheet 那层滚动会把它们的头顶出视野。
   * 这里守的是同一条不变式的另一个形状：面板体里始终只有一张大卡。
   */
  it.each([
    [/AI/i, ".etd-ai2"],
    [/Collab/i, ".etd-collab"],
  ])("独立卡片 %s 页恰好一张 %s", (name, sel) => {
    const { container, unmount } = mount()
    fireEvent.click(tab(name as RegExp))
    expect(container.querySelectorAll(sel as string)).toHaveLength(1)
    expect(container.querySelectorAll((sel as string) + " .etd-panel")).toHaveLength(0)
    const body = container.querySelector(".etd-dockbody") as HTMLElement
    expect(body.children).toHaveLength(1)
    unmount()
  })

  it("大卡是 dock 体的唯一内容（中间那层只负责切换动画，不参与排版）", () => {
    const { container } = mount()
    const body = container.querySelector(".etd-dockbody") as HTMLElement
    expect(body).toBeTruthy()
    expect(body.children).toHaveLength(1)
    // 2026-10：多了一层 `.etd-dock-swap`（keyed 的切换动画容器，flex:1 且自身不滚动）。
    // 不变量没变：**只有一个**大卡、卡的高度仍由 flex 决定，切 tab 不跳动。
    const swap = body.firstElementChild as HTMLElement
    expect(swap.classList.contains("etd-dock-swap")).toBe(true)
    expect(swap.querySelectorAll(":scope > .etd-sheet").length).toBe(1)
  })

  it("卡内没有任何 max-height 造成的内层滚动容器", () => {
    const { container } = mount()
    const scoped = Array.from(container.querySelectorAll(".etd-sheet *")) as HTMLElement[]
    const hidden = scoped.filter((el) => {
      const s = el.style
      return (s.maxHeight && s.maxHeight !== "none") || s.overflowY === "auto" || s.overflowY === "scroll"
    })
    expect(hidden.map((el) => el.className || el.tagName)).toEqual([])
  })
})

describe("侧栏 · 分组标题与全展开", () => {
  it("每个分组都有纯标题，没有折叠符号", () => {
    const { container } = mount()
    const heads = Array.from(container.querySelectorAll(".etd-sec-head"))
    expect(heads.length).toBeGreaterThanOrEqual(PALETTE_GROUPS.length)
    for (const h of heads) {
      const txt = (h.textContent || "").trim()
      expect(txt).not.toBe("")
      // 折叠头是「标题 + 单独的 + / −」，这里必须是纯标题
      expect(txt).not.toMatch(/[+−]\s*$/)
    }
  })

  it("分组默认全部展开：每个 kind 都能在卡里找到自己的行", () => {
    const { container } = mount()
    const missing: string[] = []
    for (const g of PALETTE_GROUPS) for (const k of g.kinds) if (!container.querySelector(`[title="${k}"]`)) missing.push(k)
    expect(missing).toEqual([])
  })
})

describe("侧栏 · 组件行有可辨识图标", () => {
  it("调色板里每个部件行都渲染了图标", () => {
    const { container } = mount()
    const bad: string[] = []
    for (const g of PALETTE_GROUPS) {
      for (const k of g.kinds) {
        const row = container.querySelector(`[title="${k}"]`) as HTMLElement | null
        if (!row || !row.querySelector(".etd-row-ico svg")) bad.push(k)
      }
    }
    expect(bad).toEqual([])
  })

  it("图层的每一行也带图标（与调色板同一套映射）", () => {
    const { container } = mount()
    fireEvent.click(tab(/Layers/))
    const row = container.querySelector(".etd-row-item") as HTMLElement
    expect(row.querySelector(".etd-row-ico svg")).toBeTruthy()
  })
})

describe("侧栏 · 图层行的原有行为未丢", () => {
  it("仍可拖拽排序，仍保留 5 个动作按钮", () => {
    const { container } = mount()
    fireEvent.click(tab(/Layers/))
    const row = container.querySelector(".etd-row-item") as HTMLElement
    expect(row.getAttribute("draggable")).toBe("true")
    expect(row.querySelectorAll(".etd-layer-actions button").length).toBeGreaterThanOrEqual(5)
  })
})

/**
 * rail 的文字：2026-10 起**常驻**（与启动页同一套：图标药丸 + 下方文字），
 * 不再是 hover 才出现的浮标。守两件事：每个按钮都有 `title`（原生 tooltip，
 * 允许追加数量/状态），且都带一个文案非空的 `.etd-rail-cap`。
 */
describe("侧栏 · rail 文字常驻", () => {
  it("每个 rail 按钮都有非空 title 与 .etd-rail-cap", () => {
    const { container } = mount()
    const buttons = Array.from(container.querySelectorAll(".etd-rail button")) as HTMLButtonElement[]
    expect(buttons.length).toBeGreaterThanOrEqual(RAIL_TABS.length)
    const bad: string[] = []
    for (const b of buttons) {
      const id = b.dataset.rail || "?"
      if (!(b.getAttribute("title") || "").trim()) bad.push(id + ":title")
      const label = b.querySelector(".etd-rail-cap")
      if (!label || !(label.textContent || "").trim()) bad.push(id + ":label")
      // CSS 标签必须以 title 开头：title 允许追加数量补充，但不能与标签毫无关系
      if (label && !(b.getAttribute("title") || "").startsWith((label.textContent || "").trim())) bad.push(id + ":mismatch")
    }
    expect(bad).toEqual([])
  })

  it("rail 按钮恰好覆盖 RAIL_TABS（没有多也没有少）", () => {
    const { container } = mount()
    const ids = Array.from(container.querySelectorAll(".etd-rail button")).map((b) => (b as HTMLElement).dataset.rail)
    expect(ids.slice().sort()).toEqual(RAIL_TABS.map((r) => r.id).sort())
  })

  it("灵感库的 tooltip 带上面材数量（3802 素材 / 467 图标 / 75 品牌不再不可见）", () => {
    const { container } = mount()
    const lib = container.querySelector('.etd-rail button[data-rail="lib"]') as HTMLElement
    expect(lib.getAttribute("title") || "").toMatch(/\d/)
  })

  it("rail 图标不挂任何数字角标（保持极简），提示只走蓝点", () => {
    const { container } = mount()
    const dots = Array.from(container.querySelectorAll(".etd-rail button")).filter((b) => b.querySelector(".etd-rail-badge"))
    expect(dots).toEqual([])
  })
})

describe("侧栏 · 动效页不再用药丸卡", () => {
  it("动效条目是分割线行，不是 chip", () => {
    const { container } = mount()
    fireEvent.click(tab(/Animations/))
    expect(container.querySelectorAll(".etd-sheet .etd-animchip")).toHaveLength(0)
    expect(container.querySelectorAll(".etd-sheet .etd-row-item").length).toBeGreaterThan(3)
  })
})

/**
 * 收起左 dock。
 *
 * 守两件容易做错的事：
 * 1. **收起不等于隐藏 rail**。rail 是唯一的主导航入口，藏掉就得靠快捷键找回来。
 *    所以收起后它必须还在、按钮一个不少。
 * 2. 收起状态是**偏好**（`Settings.dockCollapsed`），要持久化；
 *    而不是组件 `useState` —— 否则关掉浮层/刷新就丢。
 *
 *  宽度数值**不在这里断言**：`--rail-w` / `--sp-3` 是 CSS 令牌，
 * jsdom 读不到外部样式表（见 AGENTS.md「组件改动的测试边界」）。
 * 真实的「画布变宽」在浏览器里量过（248px 面板 → 60px，画布 +188px）。
 */
describe("侧栏 · 收起左 dock（画布让出空间）", () => {
  const isCollapsed = () => JSON.parse(localStorage.getItem("easy-to-design-settings-v1") || "{}").dockCollapsed === true

  // prefs-store 是**模块级**真相（AGENTS.md「组件会卸载的状态」那一节的同款），
  // 不复位会跨用例污染 —— 后面的用例会读到上一个用例留下的 dockCollapsed。
  beforeEach(() => {
    resetPrefsModule()
  })

  it("偏好默认展开；改成 true 后被持久化（不是组件 state）", () => {
    const { unmount } = mount()
    expect(isCollapsed(), "默认应是展开的").toBe(false)

    patchPrefs({ dockCollapsed: true })
    expect(isCollapsed(), "改了偏好没落盘").toBe(true)

    // 重新挂载后仍是收起 —— 证明它来自 store/localStorage 而不是组件 state
    unmount()
    mount()
    expect(isCollapsed()).toBe(true)
  })

  it("收起时 rail 与它全部按钮仍在（收起的是大卡，不是导航）", () => {
    patchPrefs({ dockCollapsed: true })
    const { container } = mount()
    // rail 本身照旧
    expect(container.querySelector(".etd-rail"), "收起把 rail 也撤了 → 用户没法导航回来").toBeTruthy()
    const buttons = Array.from(container.querySelectorAll(".etd-rail button")) as HTMLElement[]
    expect(
      buttons.map((b) => b.dataset.rail).sort(),
      "收起态下 rail 少了按钮",
    ).toEqual(RAIL_TABS.map((r) => r.id).sort())
  })

  it("收起是面板级偏好，不进 Doc（Doc 会跟着工程文件走）", () => {
    patchPrefs({ dockCollapsed: true })
    const { container } = mount()
    // 文档原样写回 localStorage 的那份，不含任何面板可见性字段
    const raw = localStorage.getItem(KEY) || "{}"
    expect(raw, "面板偏好混进了工程文件").not.toContain("dockCollapsed")
    expect(container.querySelector(".etd-dockbody"), "dockbody 应仍在 DOM 里（收起靠 CSS，不靠卸载）").toBeTruthy()
  })

  /**
   * 这条守的是用户实际报的现象：「左侧列表无法弹出，直接消失了」。
   *
   * 收起态下 `.etd-dockbody` 是 `display:none`，所以原先点 rail 只切 `tab`：
   * 状态变了、屏幕上**一个像素都没变** —— 用户看到的是「点主导航也没用」。
   * rail 是唯一常驻的主导航，这是最糟的一类交互故障。
   *
   * 修法：点任何 rail tab 都先把面板放出来。
   */
  it("★ 收起时点 rail 的任何一个 tab 都会把面板展开", () => {
    patchPrefs({ dockCollapsed: true })
    // 覆盖全部 tab（含灵感库 / 设置这种「开出别的东西」的）
    for (const r of RAIL_TABS) {
      resetPrefsModule()
      patchPrefs({ dockCollapsed: true })
      const { container, unmount } = mount()
      const btn = container.querySelector(`.etd-rail button[data-rail="${r.id}"]`) as HTMLElement
      expect(btn, `rail 上没有 ${r.id}`).toBeTruthy()
      fireEvent.click(btn)
      // 判据是**偏好被清掉**，而不是量宽度 —— jsdom 读不到外部样式表，
      // 真正的宽度由 shell.css 的 `.is-collapsed` 算（见 AGENTS.md「左 dock 可收起」）。
      expect(isCollapsed(), `点 rail 的「${r.id}」没有把面板展开 → 用户看到的是「点了没反应」`).toBe(false)
      unmount()
    }
  })

  it("展开态下点 rail 不会误改收起状态", () => {
    const { container } = mount()
    fireEvent.click(container.querySelector('.etd-rail button[data-rail="layers"]') as HTMLElement)
    expect(isCollapsed(), "展开态下点 rail 把面板收起了").toBe(false)
  })
})

beforeEach(() => {
  localStorage.clear()
})