/**
 * 功能菜单：一个入口，五件事。
 *
 * 这里锁的是「**没有丢功能**」：菜单展开后必须能看到上传、复刻、优化、约束、提示词五条，
 * 点条目要回调到正确的 id —— 上一版把四个按钮平铺在输入区，改成菜单最容易丢的就是其中一条。
 */
import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import AiToolsMenu from "./AiToolsMenu"
import { G11nProvider } from "../G11n"

const mount = (onPick = vi.fn(), onUpload = vi.fn()) =>
  render(
    <G11nProvider>
      <AiToolsMenu t={(k, v) => (v ? k + JSON.stringify(v) : k)} onPick={onPick} onUpload={onUpload} skillCount={2} />
    </G11nProvider>,
  )

describe("AI 功能菜单", () => {
  it("默认收起，点一下展开（浮层 portal 到 body，不在面板容器里）", () => {
    const { container } = mount()
    expect(container.querySelector(".etd-ai2-menu-pop")).toBeNull()
    fireEvent.click(screen.getByTestId("ai2-menu"))
    expect(document.body.querySelector(".etd-ai2-menu-pop")).toBeTruthy()
  })

  it("★ 五个条目一个不少", () => {
    mount()
    fireEvent.click(screen.getByTestId("ai2-menu"))
    for (const id of ["upload", "clone", "audit", "skills", "optimize"]) {
      expect(screen.getByTestId("ai2-menu-" + id), id).toBeTruthy()
    }
  })

  it("点「上传文件」走 onUpload，不走 onPick", () => {
    const onPick = vi.fn()
    const onUpload = vi.fn()
    mount(onPick, onUpload)
    fireEvent.click(screen.getByTestId("ai2-menu"))
    fireEvent.click(screen.getByTestId("ai2-menu-upload"))
    expect(onUpload).toHaveBeenCalledTimes(1)
    expect(onPick).not.toHaveBeenCalled()
  })

  it("点工具条目回调对应 id，并收起菜单", () => {
    const onPick = vi.fn()
    mount(onPick)
    fireEvent.click(screen.getByTestId("ai2-menu"))
    fireEvent.click(screen.getByTestId("ai2-menu-clone"))
    expect(onPick).toHaveBeenCalledWith("clone")
    expect(document.body.querySelector(".etd-ai2-menu-pop")).toBeNull()
  })

  it("已勾选的约束条数显示在按钮上", () => {
    mount()
    expect(screen.getByTestId("ai2-menu").textContent).toContain("2")
  })
})
