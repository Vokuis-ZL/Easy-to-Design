import { describe, expect, it, beforeEach, vi } from "vitest"
import { useState } from "react"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import LintPanel from "./LintPanel"
import { StoreProvider } from "../store"
import { useStore } from "../store/context"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { KEY } from "../store/persist"
import { comp, doc, page } from "../test/factory"

/** 探针：把 store 里当前的组件几何与撤销能力暴露成可断言的文本 */
function Probe() {
  const { doc, undo, canUndo } = useStore()
  const geom = doc.pages
    .flatMap((p) => p.comps)
    .map((c) => `${c.id}:${c.x},${c.y},${c.w},${c.h}`)
    .join(" ")
  return (
    <div>
      <span data-testid="geom">{geom}</span>
      <span data-testid="canundo">{String(canUndo)}</span>
      <span data-testid="selected">{doc.selected}</span>
      <span data-testid="active">{doc.activePage}</span>
      <button onClick={undo}>undo</button>
    </div>
  )
}

/** 画布上的替身：LintPanel 的「定位」靠 [data-comp-id] + scrollIntoView 把画布滚过去 */
function FakeCanvas() {
  const [ids] = useState(() => ["a", "b", "c"])
  return (
    <div>
      {ids.map((id) => (
        <div key={id} data-comp-id={id} data-testid={"comp-" + id} />
      ))}
    </div>
  )
}

/** 造一份「有多种布局问题」的文档：越界 + 偏离网格 + 触控过小 + 互相重叠 */
const broken = () =>
  doc({
    pages: [
      page({
        id: "p1",
        name: "首页",
        w: 412,
        h: 892,
        comps: [
          comp("button", { id: "a", x: 400, y: 20, w: 160, h: 40 }),
          comp("card", { id: "b", x: 13, y: 200, w: 33, h: 33 }),
          comp("chip", { id: "c", x: 24, y: 210, w: 40, h: 40 }),
        ],
      }),
    ],
    activePage: "p1",
  })

const clean = () =>
  doc({
    pages: [
      page({
        id: "p1",
        name: "首页",
        w: 412,
        h: 892,
        comps: [comp("button", { id: "a", x: 16, y: 20, w: 200, h: 52 }), comp("card", { id: "b", x: 16, y: 120, w: 200, h: 200 })],
      }),
    ],
    activePage: "p1",
  })

function mount(d: ReturnType<typeof broken>) {
  localStorage.setItem(KEY, JSON.stringify(d))
  return render(
    <StoreProvider>
      <G11nProvider initial="en">
        <ToastProvider>
          <LintPanel />
          <Probe />
          <FakeCanvas />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
}

const fixBtn = () => screen.getByRole("button", { name: /Fix all layout issues/ }) as HTMLButtonElement
const geom = () => screen.getByTestId("geom").textContent || ""

beforeEach(() => {
  localStorage.clear()
})

describe("LintPanel · 一键修复布局问题", () => {
  it("按钮显示待修复数量", () => {
    mount(broken())
    const btn = fixBtn()
    expect(btn.disabled).toBe(false)
    expect(Number(btn.textContent?.replace(/\D/g, ""))).toBeGreaterThan(0)
  })

  it("一键修复后：越界拉回、吸附 4dp、撑到最小触控尺寸、错开重叠", () => {
    mount(broken())
    const before = geom()
    expect(before).toBe("a:400,20,160,40 b:13,200,33,33 c:24,210,40,40")

    fireEvent.click(fixBtn())

    const after = geom()
    const g = Object.fromEntries(
      after.split(" ").map((s) => {
        const [id, box] = s.split(":")
        return [id, box.split(",").map(Number)]
      }),
    )
    // a 原本 x+w=560 超出 412 宽，且 h=40 < 48 触控尺寸
    expect(g.a[0] + g.a[2]).toBeLessThanOrEqual(412)
    expect(g.a[3]).toBeGreaterThanOrEqual(48)
    // b 原本 x=13 偏离 4dp 网格且未对齐 16dp 边距
    expect(g.b[0] % 4).toBe(0)
    expect(g.b[1] % 4).toBe(0)
    expect(g.b[2] % 4).toBe(0)
    expect(g.b[3] % 4).toBe(0)
    expect(g.b[0]).toBe(16)
    // 修完之后没有可自动修复项了
    expect(fixBtn().disabled).toBe(true)
  })

  it("整批修复只落一个撤销点：一次 Ctrl+Z 全部回退", () => {
    mount(broken())
    const before = geom()

    fireEvent.click(fixBtn())
    expect(geom()).not.toBe(before)
    expect(screen.getByTestId("canundo").textContent).toBe("true")

    fireEvent.click(screen.getByRole("button", { name: "undo" }))
    expect(geom()).toBe(before)
  })

  it("没有可修项时按钮禁用", () => {
    mount(clean())
    expect(fixBtn().disabled).toBe(true)
  })
})

describe("LintPanel · 空状态有信息量", () => {
  it("全通过时不只丢一句「无问题」：说清查了多少屏 / 多少组件 / 几条规则", () => {
    const { container } = mount(clean())
    const clear = container.querySelector(".etd-lint-clear") as HTMLElement | null
    expect(clear).toBeTruthy()
    // 数量用 data 属性暴露：文案是 g11n 的，数字才是契约
    expect(clear!.dataset.screens).toBe("1")
    expect(clear!.dataset.nodes).toBe("2")
    expect(clear!.dataset.rules).toBe("7")
    const txt = (clear!.textContent || "").trim()
    expect(txt).toContain("No issues found")
    // 七条规则逐个列出来，用户才知道「自检到底查了什么」
    for (const r of ["Bounds", "Contrast", "Touch", "Overlap"]) expect(txt).toContain(r)
  })

  it("有问题时不再显示空状态块", () => {
    const { container } = mount(broken())
    expect(container.querySelector(".etd-lint-clear")).toBe(null)
  })

  it("顶部有一句价值说明", () => {
    const { container } = mount(clean())
    const lede = container.querySelector(".etd-lint-lede")
    expect(lede).toBeTruthy()
    // 独立成块，不混进评分那一行
    expect(lede!.closest(".etd-sec-head")).toBe(null)
  })
})

describe("LintPanel · 问题条目能跳到出问题的组件", () => {
  it("点「定位」会选中对应组件并把画布滚过去", async () => {
    mount(broken())
    const btn = screen.getAllByRole("button", { name: "Locate" })[0]
    const target = String(btn.closest(".etd-issue")!.querySelector(".msg > div:last-child")!.textContent).split(" ·")[0]

    const el = screen.getByTestId("comp-" + target)
    const spy = vi.fn()
    el.scrollIntoView = spy

    fireEvent.click(btn)
    expect(screen.getByTestId("selected").textContent).toBe(target)
    // 滚动等一帧（要等 switchPage / select 先把组件挂到 DOM 上）
    await waitFor(() => expect(spy).toHaveBeenCalled())
  })

  it("点问题行本身也能定位（不必精确点到按钮）", () => {
    mount(broken())
    const row = screen.getAllByRole("button", { name: "Locate" })[0].closest(".etd-issue") as HTMLElement
    const expectId = String(row.querySelector(".msg > div:last-child")!.textContent).split(" ·")[0]
    fireEvent.click(row.querySelector(".msg") as HTMLElement)
    expect(screen.getByTestId("selected").textContent).toBe(expectId)
  })

  it("定位切到别的屏时，先跳屏再选中（跨帧，不能被同 tick 的旧闭包吃掉）", async () => {
    const twoPages = doc({
      pages: [
        page({ id: "p1", name: "Home", w: 412, h: 892, comps: [comp("button", { id: "a", x: 16, y: 20, w: 200, h: 52 })] }),
        page({
          id: "p2",
          name: "Detail",
          w: 412,
          h: 892,
          comps: [comp("button", { id: "z", x: 400, y: 20, w: 200, h: 40 })],
        }),
      ],
      activePage: "p1",
    })
    mount(twoPages)
    // 只有 p2 上的 z 越界，所以第一条问题必然指向 z
    fireEvent.click(screen.getAllByRole("button", { name: "Locate" })[0])
    await waitFor(() => expect(screen.getByTestId("active").textContent).toBe("p2"))
    await waitFor(() => expect(screen.getByTestId("selected").textContent).toBe("z"))
  })
})
