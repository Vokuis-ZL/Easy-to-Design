import { describe, expect, it } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { Node } from "./node"
import { G11nProvider } from "./components/G11n"
import { StoreProvider } from "./store"
import { mkComp } from "./store/persist"
import { galaxyCode } from "./inspire"

const wrap = (ui: React.ReactElement) =>
  render(
    <G11nProvider>
      <StoreProvider>{ui}</StoreProvider>
    </G11nProvider>,
  )

const THEME = {
  preset: "material3",
  dark: false,
  contrast: "medium",
  shape: "rounded",
  font: "system",
  emphasized: true,
  motion: "standard",
  brand: null,
}

describe("m3node · 输入类组件可交互", () => {
  it("非 live 时渲染静态文本（编辑态不抢指针）", () => {
    const c = mkComp("input", 0, 0, "", "手机号")
    wrap(<Node c={c} skin="mui" m3={THEME} />)
    expect(screen.queryByRole("textbox")).toBeNull()
    expect(screen.getByText("手机号")).toBeTruthy()
  })

  it("live 时渲染真实 input，可接收输入并回写", () => {
    const c = mkComp("input", 0, 0, "", "手机号")
    const seen: string[] = []
    wrap(<Node c={c} skin="mui" m3={THEME} live={{ live: true, onText: (id, v) => seen.push(v) }} />)
    const box = screen.getByRole("textbox") as HTMLInputElement
    fireEvent.change(box, { target: { value: "1380000" } })
    expect(seen).toEqual(["1380000"])
  })

  it("search 同样是真实 input", () => {
    const c = mkComp("search", 0, 0, "", "搜索灵感")
    wrap(<Node c={c} skin="mui" m3={THEME} live={{ live: true, onText: () => undefined }} />)
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("搜索灵感")
  })

  it("live 开关/复选/单选可点击切换并回写 on", () => {
    for (const kind of ["switch", "check", "radio"] as const) {
      const c = mkComp(kind, 0, 0, "", "开")
      const seen: boolean[] = []
      const { unmount } = wrap(
        <Node c={c} skin="mui" m3={THEME} live={{ live: true, onToggle: (id, v) => seen.push(v) }} />,
      )
      const el = screen.getByRole(kind === "switch" ? "switch" : kind === "check" ? "checkbox" : "radio")
      expect(el.getAttribute("aria-checked")).toBe("true")
      fireEvent.click(el)
      expect(seen).toEqual([false])
      unmount()
    }
  })

  it("非 live 时开关不可点（编辑器里交给画布拖拽）", () => {
    const c = mkComp("switch", 0, 0, "", "开")
    wrap(<Node c={c} skin="mui" m3={THEME} />)
    expect(screen.getByRole("switch").hasAttribute("disabled")).toBe(true)
  })
})

describe("m3node · 灵感库组件的指针放行", () => {
  it("未选中时 iframe 不吃指针（保证画布能拖动）", () => {
    const c = mkComp("html", 0, 0, "", "")
    c.htmlId = "0x3ther_afraid_eagle_38"
    wrap(<Node c={c} skin="mui" m3={THEME} />)
    const frame = document.querySelector("iframe") as HTMLIFrameElement
    expect(frame.style.pointerEvents).toBe("none")
  })

  it("live 时放行指针，组件内部可交互", () => {
    const c = mkComp("html", 0, 0, "", "")
    c.htmlId = "0x3ther_afraid_eagle_38"
    wrap(<Node c={c} skin="mui" m3={THEME} live={{ live: true }} />)
    const frame = document.querySelector("iframe") as HTMLIFrameElement
    expect(frame.style.pointerEvents).toBe("auto")
    expect(frame.getAttribute("sandbox")).toBe("")
  })

  it("无 htmlId 时不渲染空 iframe（只留虚线占位）", () => {
    const c = mkComp("html", 0, 0, "", "")
    wrap(<Node c={c} skin="mui" m3={THEME} live={{ live: true }} />)
    expect(document.querySelector("iframe")).toBeNull()
  })

  it("素材代码经净化后不含外链", () => {
    const c = mkComp("html", 0, 0, "", "")
    c.htmlId = "0senno_warm_cheetah_38"
    const code = galaxyCode(c.htmlId)
    expect(code).toBeTruthy()
    expect(/<img[^>]+src="https?:/i.test(code)).toBe(false)
  })
})