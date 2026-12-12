import { beforeEach, describe, expect, it } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import NewProjectCard from "./NewProjectCard"
import { G11nProvider } from "./G11n"
import { StoreProvider } from "../store"
import { useStore } from "../store/context"
import { KEY } from "../store/persist"
import { comp, doc, page } from "../test/factory"

/** 探针：只暴露判据要看的三件事 —— 组件数 / 页数 / 灵感库开关 */
function Probe() {
  const { doc: d, lib } = useStore()
  return (
    <div>
      <span data-testid="comps">{String(d.pages.reduce((n, p) => n + p.comps.length, 0))}</span>
      <span data-testid="pages">{String(d.pages.length)}</span>
      <span data-testid="lib">{String(lib)}</span>
    </div>
  )
}

/** 两屏空白页（= `seed()` 的形状：刚开出来、还没往上拖任何东西） */
const blank = () => doc({ pages: [page({ id: "p1" }), page({ id: "p2", x: 700 })] })

function mount(d: ReturnType<typeof blank>) {
  localStorage.setItem(KEY, JSON.stringify(d))
  return render(
    <StoreProvider>
      <G11nProvider initial="en">
        <NewProjectCard />
        <Probe />
      </G11nProvider>
    </StoreProvider>,
  )
}

const val = (id: string) => screen.getByTestId(id).textContent
const card = () => screen.queryByRole("heading")

beforeEach(() => {
  localStorage.clear()
})

describe("空画布判据（经渲染覆盖）", () => {
  it("全文档零组件 → 显示（两屏空白页也算空）", () => {
    mount(blank())
    expect(card()).not.toBeNull()
  })

  it("当前屏为空、但**另一屏**有组件 → 不显示（否则会盖在有内容的那屏上）", () => {
    mount(doc({ pages: [page({ id: "p1" }), page({ id: "p2", x: 700, comps: [comp("text")] })] }))
    expect(card()).toBeNull()
  })

  it("当前屏有组件 → 不显示", () => {
    mount(doc({ pages: [page({ id: "p1", comps: [comp("button", { id: "a" })] }), page({ id: "p2", x: 700 })] }))
    expect(card()).toBeNull()
  })
})

describe("NewProjectCard", () => {
  it("渲染一个 heading + 两个真按钮，可访问名有落点", () => {
    mount(blank())
    const h = screen.getByRole("heading")
    // section 的 aria-labelledby 指回这个 heading（可访问名不是猜的）
    expect(document.getElementById(h.id)).toBe(h)
    const btns = screen.getAllByRole("button")
    expect(btns).toHaveLength(2)
    for (const b of btns) {
      expect(b.tagName).toBe("BUTTON") // 原生 button，不是 div onClick
      expect((b.textContent || "").trim().length).toBeGreaterThan(0)
      expect(b.getAttribute("type")).toBe("button")
    }
    expect(screen.getByRole("region", { name: (h.textContent || "").trim() })).toBeTruthy()
  })

  it("主按钮 = 载入示例工程：走 begin/commit，卡片随即自己撤掉", () => {
    mount(blank())
    expect(val("comps")).toBe("0")
    fireEvent.click(screen.getAllByRole("button")[0])
    expect(Number(val("comps"))).toBeGreaterThan(0)
    expect(Number(val("pages"))).toBeGreaterThan(1)
    expect(card()).toBeNull()
  })

  it("次按钮 = 打开灵感库", () => {
    mount(blank())
    expect(val("lib")).toBe("false")
    fireEvent.click(screen.getAllByRole("button")[1])
    expect(val("lib")).toBe("true")
  })

  it("键盘可达：两个按钮都能拿到焦点（Tab 序列里有它们）", () => {
    mount(blank())
    const btns = screen.getAllByRole("button")
    btns[0].focus()
    expect(document.activeElement).toBe(btns[0])
    btns[1].focus()
    expect(document.activeElement).toBe(btns[1])
  })
})