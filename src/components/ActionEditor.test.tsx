import { describe, expect, it } from "vitest"
import { useState } from "react"
import { render, screen, fireEvent } from "@testing-library/react"
import ActionEditor from "./ActionEditor"
import { G11nProvider } from "./G11n"
import { comp, page } from "../test/factory"
import { ACTION_KINDS } from "../lib/actions"
import { DICTS, LOCALES, translate } from "../lib/g11n"
import type { CanvasComp, Page } from "../types"

const PAGES: Page[] = [
  page({ id: "p1", name: "Home", w: 412, h: 892 }),
  page({ id: "p2", name: "Detail", w: 412, h: 1200 }),
  page({ id: "p3", name: "About", w: 800, h: 600 }),
]

/** 记录 onChange 收到的 patch，断言「新字段为主 + 旧 link/back 同步」。
 *  用一个受控壳子把 patch 合并回 comp —— 生产里 updateComp 就是这么把文档改掉的。 */
function Harness({ initial, pages, activePageId, calls }: {
  initial: CanvasComp
  pages: Page[]
  activePageId: string
  calls: Partial<CanvasComp>[]
}) {
  const [c, setC] = useState(initial)
  return (
    <G11nProvider initial="en">
      <ActionEditor
        comp={c}
        pages={pages}
        activePageId={activePageId}
        onChange={(patch) => {
          calls.push(patch)
          setC((prev) => ({ ...prev, ...patch }))
        }}
      />
    </G11nProvider>
  )
}

function mount(c: CanvasComp, pages: Page[] = PAGES) {
  const calls: Partial<CanvasComp>[] = []
  const r = render(<Harness initial={c} pages={pages} activePageId="p1" calls={calls} />)
  return { ...r, calls }
}

/** 按 ActionKind 取类型按钮（aria-label 是 g11n 后的动作名，所以用 translate 还原） */
const kindBtn = (kind: string) =>
  screen.getByRole("button", { name: translate("en", ACTION_KINDS.find((k) => k.kind === kind)!.labelKey) })

describe("action.* 四语文案", () => {
  it("ACTION_KINDS 引用的 16 个键四语齐全且非占位符", () => {
    for (const k of ACTION_KINDS) {
      for (const loc of LOCALES) {
        const v = DICTS[loc][k.labelKey]
        expect(v, `${loc} ${k.labelKey}`).toBeTruthy()
        expect(v, `${loc} ${k.labelKey}`).not.toBe(k.labelKey)
        const d = DICTS[loc][k.descKey]
        expect(d, `${loc} ${k.descKey}`).toBeTruthy()
        expect(d, `${loc} ${k.descKey}`).not.toBe(k.descKey)
      }
    }
  })

  it("编辑器 UI 用的键四语齐全", () => {
    const ui = [
      "action.title", "action.targetPage", "action.targetUrl", "action.param", "action.targetNone",
      "action.urlErrScheme", "action.urlErrFormat",
      "action.phUrl", "action.phToggle", "action.phSheet", "action.phToast", "action.phScroll",
    ]
    for (const key of ui) {
      for (const loc of LOCALES) {
        expect(DICTS[loc][key], `${loc} ${key}`).toBeTruthy()
        expect(DICTS[loc][key], `${loc} ${key}`).not.toBe(key)
      }
    }
  })
})

describe("ActionEditor · 动作类型选择", () => {
  it("8 种动作都是图标按钮（不是裸 select），选中态带 aria-pressed", () => {
    mount(comp("button"))
    const btns = screen.getAllByRole("button")
    expect(btns).toHaveLength(ACTION_KINDS.length)
    // 类型切换区里不允许出现原生下拉（参数区才有）
    expect(screen.queryByTestId("action-page")).toBeNull()
    expect(btns.filter((b) => b.getAttribute("aria-pressed") === "true")).toHaveLength(1)
  })

  it("每个动作按钮都带图标 svg 与 g11n aria-label", () => {
    const { container } = mount(comp("button"))
    const btns = container.querySelectorAll(".etd-row > button")
    expect(btns).toHaveLength(ACTION_KINDS.length)
    for (const b of btns) {
      expect(b.querySelector("svg")).toBeTruthy()
      expect(b.getAttribute("aria-label")).toBeTruthy()
    }
  })
})

describe("ActionEditor · 参数区按 field 动态切换", () => {
  it('field=none（无动作 / 返回）不显示任何参数区', () => {
    mount(comp("button", { action: { kind: "none" } }))
    expect(screen.queryByTestId("action-page")).toBeNull()
    expect(screen.queryByTestId("action-url")).toBeNull()
    expect(screen.queryByTestId("action-value")).toBeNull()
  })

  it('input="page" 的选项来自 doc.pages，含页面名与 w×h，且不含当前页', () => {
    mount(comp("button", { action: { kind: "goto", target: "p2" } }))
    const sel = screen.getByTestId("action-page") as HTMLSelectElement
    const values = Array.from(sel.options).map((o) => o.value)
    expect(values).toContain("p2")
    expect(values).toContain("p3")
    expect(values).not.toContain("p1") // 当前页不能跳自己
    expect(Array.from(sel.options).find((o) => o.value === "p3")!.textContent).toContain("800×600")
    // 跳转目标预览：列出目标页名与尺寸，不只是页 id
    expect(screen.getByTestId("action-page-preview").textContent).toContain("Detail · 412×1200")
  })

  it('input="url" 非法地址被 sanitizeUrl 拒绝并给出红框提示', () => {
    const { calls } = mount(comp("button", { action: { kind: "url" } }))
    const input = screen.getByTestId("action-url") as HTMLInputElement
    fireEvent.change(input, { target: { value: "javascript:alert(1)" } })
    expect(screen.getByTestId("action-url-err")).toBeTruthy()
    expect(screen.getByTestId("action-url-err").textContent).toMatch(/http/)
    // 非法值绝不写进文档
    expect(calls[calls.length - 1].action).toEqual({ kind: "url" })
  })

  it('input="url" 合法地址会补 https:// 并写入文档', () => {
    const { calls } = mount(comp("button", { action: { kind: "url" } }))
    fireEvent.change(screen.getByTestId("action-url"), { target: { value: "example.com" } })
    expect(screen.queryByTestId("action-url-err")).toBeNull()
    expect(calls[calls.length - 1].action).toEqual({ kind: "url", url: "https://example.com" })
  })

  it('input="text"（切换开关 / 弹层 / 提示 / 滚动）显示单行文本框与占位说明', () => {
    const ph: Record<string, string> = {
      toggle: "Switch component id",
      sheet: "Sheet title",
      toast: "Message",
      scroll: "Target position",
    }
    for (const [kind, marker] of Object.entries(ph)) {
      const { unmount } = mount(comp("button", { action: { kind: kind as never } }))
      const input = screen.getByTestId("action-value") as HTMLInputElement
      expect(input.getAttribute("placeholder")).toContain(marker)
      unmount()
    }
  })

  it("切到 back 时参数区立刻消失", () => {
    const { calls } = mount(comp("button", { action: { kind: "url", url: "https://example.com" } }))
    expect(screen.getByTestId("action-url")).toBeTruthy()
    fireEvent.click(kindBtn("back"))
    expect(screen.queryByTestId("action-url")).toBeNull()
    expect(calls[0].action).toEqual({ kind: "back" })
  })
})

describe("ActionEditor · 写回与向后兼容", () => {
  it("选中动作后 patch 带 action，并且同步旧 link / back", () => {
    const { calls } = mount(comp("button"))
    fireEvent.click(kindBtn("back"))
    expect(calls[0]).toEqual({ action: { kind: "back" }, link: "", back: true })

    fireEvent.click(kindBtn("goto"))
    expect(calls[1]).toMatchObject({ link: "", back: false })
    fireEvent.change(screen.getByTestId("action-page"), { target: { value: "p3" } })
    expect(calls[2]).toEqual({ action: { kind: "goto", target: "p3" }, link: "p3", back: false })
  })

  it("没有 action 字段的老组件：从旧 link 显示出「跳转页面」并回填 target", () => {
    mount(comp("button", { link: "p2", back: false }))
    expect(kindBtn("goto").getAttribute("aria-pressed")).toBe("true")
    expect((screen.getByTestId("action-page") as HTMLSelectElement).value).toBe("p2")
  })

  it("没有 action 字段且 back=true 的老组件：显示为「返回」", () => {
    mount(comp("button", { link: "", back: true }))
    expect(kindBtn("back").getAttribute("aria-pressed")).toBe("true")
    expect(screen.queryByTestId("action-page")).toBeNull()
  })

  it("旧 link 与 back 都被清掉时显示为「无动作」", () => {
    mount(comp("button", { link: "", back: false }))
    expect(kindBtn("none").getAttribute("aria-pressed")).toBe("true")
  })
})