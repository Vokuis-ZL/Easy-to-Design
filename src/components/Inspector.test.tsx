import { describe, expect, it, beforeEach } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import Inspector from "./Inspector"
import { StoreProvider } from "../store"
import { useStore } from "../store/context"
import { G11nProvider } from "./G11n"
import { KEY } from "../store/persist"
import { doc, page } from "../test/factory"
import type { CanvasComp } from "../types"

/** 探针：暴露选中组件的 action / link / back 与撤销可用性 */
function Probe() {
  const { doc, undo, canUndo, select } = useStore()
  const c = doc.pages.flatMap((p) => p.comps).find((x) => x.id === doc.selected)
  return (
    <div>
      <span data-testid="act">{c ? JSON.stringify(c.action ?? null) : "-"}</span>
      <span data-testid="link">{c?.link ?? "-"}</span>
      <span data-testid="back">{String(c?.back ?? false)}</span>
      <span data-testid="canundo">{String(canUndo)}</span>
      {/* migrate() 会清空 selected，所以选中要走 store 的 select */}
      <button onClick={() => select("b1")}>select</button>
      <button onClick={undo}>undo</button>
    </div>
  )
}

function mount(d: ReturnType<typeof doc>) {
  localStorage.setItem(KEY, JSON.stringify(d))
  const r = render(
    <StoreProvider>
      <G11nProvider initial="en">
        <>
          <Inspector />
          <Probe />
        </>
      </G11nProvider>
    </StoreProvider>,
  )
  fireEvent.click(screen.getByText("select"))
  return r
}

const one = (c: CanvasComp) =>
  doc({
    pages: [page({ id: "p1", name: "Home", comps: [c] }), page({ id: "p2", name: "Detail" })],
    activePage: "p1",
    selected: "b1",
  })

const btn = (patch: Partial<CanvasComp> = {}) => ({
  id: "b1",
  kind: "button" as const,
  x: 16, y: 16, w: 160, h: 48, text: "Go", icon: "", src: "", variant: "filled",
  anim: "none", duration: 600, delay: 0, loop: false, radius: 16, link: "", back: false,
  gid: "", locked: false, note: "", on: true, htmlId: "", htmlCode: "", ...patch,
})

describe("Inspector · 动作编辑器接线", () => {
  beforeEach(() => localStorage.removeItem(KEY))

  it("不再有裸的「点击跳转 / 支持返回」下拉，换成 8 个图标动作按钮", () => {
    mount(one(btn()))
    expect(screen.queryByText("Tap to go")).toBeNull()
    expect(screen.queryByText("Allow back")).toBeNull()
    expect(screen.getAllByRole("button", { pressed: true }).length).toBeGreaterThan(0)
    // 8 个动作类型都是图标按钮
    expect(screen.getByRole("button", { name: "Open link" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Show toast" })).toBeTruthy()
  })

  it("选动作 → 文档同时更新 action 与旧 link/back，且可一次撤销", () => {
    mount(one(btn()))
    fireEvent.click(screen.getByRole("button", { name: "Go back" }))
    expect(screen.getByTestId("act").textContent).toBe(JSON.stringify({ kind: "back" }))
    expect(screen.getByTestId("back").textContent).toBe("true")
    expect(screen.getByTestId("canundo").textContent).toBe("true")
    fireEvent.click(screen.getByText("undo"))
    expect(screen.getByTestId("act").textContent).toBe("-")
    expect(screen.getByTestId("back").textContent).toBe("false")
  })

  it("跳转页面：选目标页后 link 同步成该页 id（旧导出器仍正确）", () => {
    mount(one(btn()))
    fireEvent.click(screen.getByRole("button", { name: "Go to page" }))
    fireEvent.change(screen.getByTestId("action-page"), { target: { value: "p2" } })
    expect(screen.getByTestId("link").textContent).toBe("p2")
    expect(screen.getByTestId("act").textContent).toBe(JSON.stringify({ kind: "goto", target: "p2" }))
  })

  it("老存档（只有 link）打开检查器时正确显示为跳转页面", () => {
    mount(one(btn({ link: "p2" })))
    expect(screen.getByRole("button", { name: "Go to page" }).getAttribute("aria-pressed")).toBe("true")
    expect((screen.getByTestId("action-page") as HTMLSelectElement).value).toBe("p2")
  })

  it("纯装饰组件（bg / divider / html）不显示动作编辑器", () => {
    mount(one(btn({ kind: "divider" })))
    expect(screen.queryByText("On tap")).toBeNull()
  })
})