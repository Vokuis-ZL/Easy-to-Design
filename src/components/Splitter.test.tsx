import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import Splitter from "./Splitter"
import { G11nProvider } from "./G11n"

const setup = () => {
  const onDelta = vi.fn()
  const onReset = vi.fn()
  render(
    <G11nProvider initial="en">
      <Splitter onDelta={onDelta} onReset={onReset} />
    </G11nProvider>,
  )
  return { onDelta, onReset, el: screen.getByRole("separator") }
}

describe("Splitter · 拖动", () => {
  it("指针拖动按位移回调 delta", () => {
    const { onDelta, el } = setup()
    fireEvent.pointerDown(el, { clientX: 100, button: 0 })
    fireEvent.pointerMove(el, { clientX: 140 })
    fireEvent.pointerMove(el, { clientX: 130 })
    expect(onDelta).toHaveBeenNthCalledWith(1, 40)
    expect(onDelta).toHaveBeenNthCalledWith(2, -10)
    fireEvent.pointerUp(el)
    fireEvent.pointerMove(el, { clientX: 300 })
    expect(onDelta).toHaveBeenCalledTimes(2)
  })

  it("未按下时移动不触发", () => {
    const { onDelta, el } = setup()
    fireEvent.pointerMove(el, { clientX: 200 })
    expect(onDelta).not.toHaveBeenCalled()
  })

  it("右键不启动拖动", () => {
    const { onDelta, el } = setup()
    fireEvent.pointerDown(el, { clientX: 100, button: 2 })
    fireEvent.pointerMove(el, { clientX: 200 })
    expect(onDelta).not.toHaveBeenCalled()
  })
})

describe("Splitter · 键盘与复位", () => {
  it("方向键每次 16px", () => {
    const { onDelta, el } = setup()
    fireEvent.keyDown(el, { key: "ArrowLeft" })
    fireEvent.keyDown(el, { key: "ArrowRight" })
    expect(onDelta).toHaveBeenNthCalledWith(1, -16)
    expect(onDelta).toHaveBeenNthCalledWith(2, 16)
  })

  it("Home 与双击复位", () => {
    const { onReset, el } = setup()
    fireEvent.keyDown(el, { key: "Home" })
    fireEvent.doubleClick(el)
    expect(onReset).toHaveBeenCalledTimes(2)
  })

  it("无障碍属性与可聚焦", () => {
    const { el } = setup()
    expect(el.getAttribute("aria-orientation")).toBe("vertical")
    expect(el.getAttribute("tabindex")).toBe("0")
  })
})
