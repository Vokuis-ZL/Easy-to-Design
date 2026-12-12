import { describe, expect, it, beforeEach, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import Canvas from "./Canvas"
import { StoreProvider } from "../store"
import { useStore } from "../store/context"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { KEY } from "../store/persist"
import { TRASHK } from "../store/trash"
import { comp, doc, page } from "../test/factory"

/** 探针：暴露 store 的文档几何 / 回收站条目数 */
function Probe() {
  const { doc, trash, undo } = useStore()
  return (
    <div>
      <span data-testid="ids">{doc.pages.flatMap((p) => p.comps.map((c) => c.id)).join(",")}</span>
      <span data-testid="pages">{doc.pages.map((p) => p.id).join(",")}</span>
      <span data-testid="trash">{trash.map((e) => e.id + ":" + e.type).join(",")}</span>
      <span data-testid="trashn">{String(trash.length)}</span>
      <button onClick={undo}>undo</button>
    </div>
  )
}

const two = () =>
  doc({
    pages: [
      page({
        id: "p1",
        name: "首页",
        w: 412,
        h: 892,
        comps: [comp("button", { id: "a", x: 16, y: 20, w: 160, h: 52 })],
      }),
      page({ id: "p2", name: "第二屏", w: 412, h: 892, x: 700, y: 0, comps: [] }),
    ],
    activePage: "p1",
  })

function mount() {
  localStorage.setItem(KEY, JSON.stringify(two()))
  return render(
    <StoreProvider>
      <G11nProvider initial="en">
        <ToastProvider>
          {/* TrashBin 由 Canvas 自己挂在画布右下角 */}
          <Canvas onPreview={() => undefined} />
          <Probe />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
}

const ids = () => screen.getByTestId("ids").textContent
const trashn = () => screen.getByTestId("trashn").textContent

/** 让命中测试返回指定元素：jsdom 根本没实现 elementFromPoint */
function hit(el: Element | null) {
  Object.defineProperty(document, "elementFromPoint", { value: () => el, configurable: true, writable: true })
}

/** 指针按下 → 移动过阈值 → 抬起，全程命中 target。
 *  事件打在拖拽元素自己身上才会冒泡到 stage 的 React 处理器（window 上打不会向下走）。 */
function dragTo(from: Element, target: Element | null, dx = 40, dy = 260) {
  const r = from.getBoundingClientRect()
  const sx = r.left + 10
  const sy = r.top + 10
  hit(target)
  fireEvent.pointerDown(from, { clientX: sx, clientY: sy, button: 0, pointerId: 1 })
  act(() => {
    fireEvent.pointerMove(from, { clientX: sx + dx, clientY: sy + dy, pointerId: 1 })
  })
  act(() => {
    fireEvent.pointerUp(from, { clientX: sx + dx, clientY: sy + dy, pointerId: 1 })
  })
}

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe("回收站 · 拖组件进去", () => {
  it("按钮常驻右下角，空时不显示角标", () => {
    const { container } = mount()
    const bin = container.querySelector("[data-trash]") as HTMLElement
    expect(bin).toBeTruthy()
    expect(bin.querySelector(".etd-trash-badge")).toBeNull()
  })

  it("把画布上的组件拖到垃圾桶 → 组件移出文档、进入回收站", () => {
    const { container } = mount()
    const comp0 = container.querySelector('[data-comp-id="a"]') as HTMLElement
    expect(ids()).toBe("a")

    dragTo(comp0, container.querySelector("[data-trash]"))

    expect(ids()).toBe("")
    expect(trashn()).toBe("1")
    expect(screen.getByTestId("trash").textContent).toContain(":comp")
  })

  it("删除仍然可撤销：Ctrl+Z 一次回到删除前", () => {
    const { container } = mount()
    dragTo(container.querySelector('[data-comp-id="a"]') as HTMLElement, container.querySelector("[data-trash]"))
    expect(ids()).toBe("")

    fireEvent.click(screen.getByRole("button", { name: "undo" }))
    expect(ids()).toBe("a")
  })

  it("删到别处（不垃圾桶）→ 只是移动，回收站为空", () => {
    const { container } = mount()
    const screen1 = container.querySelector("[data-screen]") as HTMLElement
    dragTo(container.querySelector('[data-comp-id="a"]') as HTMLElement, screen1, 20, 120)

    expect(ids()).toBe("a")
    expect(trashn()).toBe("0")
  })
})

describe("回收站 · 面板与恢复", () => {
  it("点击按钮升起面板，空态有引导文案", () => {
    const { container } = mount()
    fireEvent.click(container.querySelector("[data-trash]") as HTMLElement)
    expect(screen.getByText("Trash is empty")).toBeTruthy()
    expect(screen.getByText("Drag a component or a whole screen here")).toBeTruthy()
  })

  it("垃圾桶有条数角标；面板里能恢复组件且原位回来", () => {
    const { container } = mount()
    dragTo(container.querySelector('[data-comp-id="a"]') as HTMLElement, container.querySelector("[data-trash]"))

    const bin = container.querySelector("[data-trash]") as HTMLElement
    expect(bin.querySelector(".etd-trash-badge")?.textContent).toBe("1")

    fireEvent.click(bin)
    fireEvent.click(screen.getByTitle("Restore"))

    expect(ids()).toBe("a")
    expect(trashn()).toBe("0")
  })

  it("彻底删除：从回收站消失且不可恢复", () => {
    const { container } = mount()
    dragTo(container.querySelector('[data-comp-id="a"]') as HTMLElement, container.querySelector("[data-trash]"))

    fireEvent.click(container.querySelector("[data-trash]") as HTMLElement)
    fireEvent.click(screen.getByTitle("Delete forever"))
    expect(trashn()).toBe("0")
  })

  it("清空需要二次确认：第一次只变成确认态", () => {
    const { container } = mount()
    dragTo(container.querySelector('[data-comp-id="a"]') as HTMLElement, container.querySelector("[data-trash]"))
    fireEvent.click(container.querySelector("[data-trash]") as HTMLElement)

    fireEvent.click(screen.getByRole("button", { name: "Empty" }))
    expect(trashn()).toBe("1")

    fireEvent.click(screen.getByRole("button", { name: "Confirm empty" }))
    expect(trashn()).toBe("0")
  })

  it("跨会话保留：回收站写进独立 localStorage 键，不污染工程文件", () => {
    const { container } = mount()
    dragTo(container.querySelector('[data-comp-id="a"]') as HTMLElement, container.querySelector("[data-trash]"))

    const raw = localStorage.getItem(TRASHK)
    expect(raw).toBeTruthy()
    expect(JSON.parse(raw!)[0].type).toBe("comp")
    // 工程文件里不能出现回收站数据
    expect(localStorage.getItem(KEY)).not.toContain("easy-to-design-trash")
  })

  it("重挂载后回收站还在（重新进编辑器能接着恢复）", () => {
    const { container, unmount } = mount()
    dragTo(container.querySelector('[data-comp-id="a"]') as HTMLElement, container.querySelector("[data-trash]"))
    unmount()
    expect(JSON.parse(localStorage.getItem(TRASHK) || "[]")).toHaveLength(1)
  })
})

describe("回收站 · 整屏", () => {
  it("把屏幕标签拖进回收站 → 整屏移出文档并可整屏恢复", () => {
    const { container } = mount()
    const label = container.querySelector(".etd-frame-label") as HTMLElement
    // p1 是活动屏且是两块屏之一，删除后应剩 p2
    dragTo(label, container.querySelector("[data-trash]"), 0, 200)
    expect(screen.getByTestId("pages").textContent).toBe("p2")
    expect(trashn()).toBe("1")
    expect(screen.getByTestId("trash").textContent).toContain(":page")
  })
})