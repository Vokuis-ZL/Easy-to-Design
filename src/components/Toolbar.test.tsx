import { describe, expect, it, beforeEach } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import Toolbar from "./Toolbar"
import { StoreProvider } from "../store"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { KEY } from "../store/persist"

const noop = () => {}

function mount() {
  return render(
    <StoreProvider>
      <G11nProvider initial="en">
        <ToastProvider>
          <Toolbar onPreview={noop} onExport={noop} onCommand={noop} onVersions={noop} />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
}

describe("顶栏 · 不再有选择/抓手工具切换", () => {
  beforeEach(() => {
    localStorage.removeItem(KEY)
  })

  it("不渲染 tool 切换按钮（按 title 定位）", () => {
    mount()
    expect(screen.queryByTitle(/^Select\b/)).toBeNull()
    expect(screen.queryByTitle(/^Hand\b/)).toBeNull()
    // 旧按钮的 title 形如 "Select V" / "Hand H"（快捷键后缀）
    expect(screen.queryByTitle(/ V$/)).toBeNull()
    expect(screen.queryByTitle(/ H$/)).toBeNull()
  })

  it("顶栏里没有任何按钮写死 tool: select / hand", () => {
    const { container } = mount()
    const titles = Array.from(container.querySelectorAll("button")).map((b) =>
      b.getAttribute("title") || "",
    )
    expect(titles.filter((t) => /^(Select|Hand)\b/.test(t))).toHaveLength(0)
    expect(titles.filter((t) => / [VH]$/.test(t))).toHaveLength(0)
  })

  it("其余顶栏按钮仍在（保存 / 打开 / 导出 / 命令面板 / 收起面板）", () => {
    const { container } = mount()
    expect(container.querySelector("[data-etd-save]")).toBeTruthy()
    expect(screen.getByTitle(/Open file/)).toBeTruthy()
    expect(screen.getByTitle(/Command palette/)).toBeTruthy()
    expect(container.querySelector("[data-dock-toggle]")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Export" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Open" })).toBeTruthy()
  })

  it("★ 版本历史 / 复制分享链接收进 ⋯：不删控件，只重新分组", () => {
    // 2026-10 顶栏精简：这两项从常驻位退到二级菜单。
    // 判据是「是不是工作流里的常驻动作」—— 事后回溯与外发链接都不是。
    // 这条测试的**意图**是「它们没被删掉」，所以关着菜单时断言不存在、
    // 打开菜单后断言存在，两头都守。
    mount()
    expect(screen.queryByTitle(/Version/)).toBeNull()
    expect(screen.queryByTitle(/Share/)).toBeNull()

    fireEvent.click(screen.getByTitle(/More/))
    expect(screen.getByRole("menuitem", { name: /Version/ })).toBeTruthy()
    expect(screen.getByRole("menuitem", { name: /share link/i })).toBeTruthy()
  })

  it("撤销/重做仍在（退化成图标按钮，但可点）", () => {
    mount()
    expect(screen.getByTitle(/Undo/)).toBeTruthy()
    expect(screen.getByTitle(/Redo/)).toBeTruthy()
    // 次要动作退化成纯图标后，**可访问名不能跟着消失** ——
    // `.etd-iconbtn` 用 `font-size:0` 藏文字，可访问名得靠 aria-label 兜住。
    expect(screen.getByRole("button", { name: "Undo" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Redo" })).toBeTruthy()
  })

  it("顶栏是三段式：控件归 zone，pill 不再直接挂在 .etd-top 下", () => {
    const { container } = mount()
    const top = container.querySelector(".etd-top")
    expect(top).toBeTruthy()
    // 三段都在
    expect(top!.querySelector(".etd-topzone-start")).toBeTruthy()
    expect(top!.querySelector(".etd-topzone-mid")).toBeTruthy()
    expect(top!.querySelector(".etd-topzone-end")).toBeTruthy()
    // 旧结构：pill 是 .etd-top 的直接子元素。现在它们在 zone 内 ——
    // 这条断言的作用是**防止有人把控件又摊回顶层**，那正是本次要消灭的平铺。
    expect(top!.querySelectorAll(":scope > .pill")).toHaveLength(0)
    expect(top!.querySelectorAll(".etd-topzone .pill").length).toBeGreaterThanOrEqual(1)
  })

  it("★ 顶栏里只有一个实心强调按钮（导出）", () => {
    // 「同一时刻全窗口只允许一个实心 --accent」是这次改造的核心纪律。
    // 改造前首屏同时有 4 个：导出主按钮 + 实心屏幕页签 + pill.on + rail 滑块。
    // jsdom 读不到外部样式表，所以只能断言**结构**（primary 按钮的数量），
    // 但这条结构断言正是「别再摆第二个药丸主按钮」的唯一机器拦。
    const { container } = mount()
    expect(container.querySelectorAll(".etd-top .etd-btn-primary")).toHaveLength(1)
    // 屏幕页签不许再用填充选中态（改成 2px 下划线）
    const tabs = Array.from(container.querySelectorAll(".etd-page-tab.on"))
    expect(tabs.length).toBeLessThanOrEqual(1)
    for (const el of tabs) expect(el.className).not.toMatch(/etd-btn-primary/)
  })
})