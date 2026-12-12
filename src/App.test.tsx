import { describe, expect, it } from "vitest"
import { fireEvent, render, screen, within } from "@testing-library/react"
import App from "./App"
import { G11nProvider } from "./components/G11n"
import { ToastProvider } from "./components/Toast"
import { StoreProvider } from "./store"

const mount = (locale: "en" | "zh" = "en") =>
  render(
    <G11nProvider initial={locale}>
      <ToastProvider>
        <StoreProvider>
          {/* 标题栏（工具栏 / 项目标签条 / 窗口控件）归 `Boot` 渲染，`App` 只管主区。
              所以这里断言的是主区结构；顶栏那条见 `Toolbar.test.tsx`。 */}
          <App />
        </StoreProvider>
      </ToastProvider>
    </G11nProvider>,
  )

describe("App · 外壳冒烟", () => {
  it("渲染左侧停靠与两条可拖动分隔条", () => {
    mount()
    // 标题栏（工具栏/项目标签/窗口控件）归 Boot 渲染，App 只管主区（Toolbar.test.tsx 测标题栏）
    expect(screen.getAllByRole("separator").length).toBe(2)
    expect(screen.getAllByRole("separator", { name: "Resize panel" }).length).toBe(2)
  })

  it("英文界面下组件调色板使用英文名（语言切换生效）", () => {
    mount("en")
    expect(screen.getAllByText("Buttons").length).toBeGreaterThan(0)
    expect(screen.queryByText("按钮")).toBeNull()
  })

  it("中文界面下使用中文名", () => {
    mount("zh")
    expect(screen.getAllByText("按钮").length).toBeGreaterThan(0)
  })

  it("默认载入示例工程（3 屏）", () => {
    mount()
    const tabs = screen.getAllByText(/首页|Home/)
    expect(tabs.length).toBeGreaterThan(0)
  })
})

describe("App · Agent 设计导入", () => {
  it("⌘K → 导入 Agent 设计 会打开导入面板（无隐藏 input/ref）", () => {
    const { container } = mount()
    fireEvent.keyDown(window, { key: "k", ctrlKey: true })
    const input = screen.getByPlaceholderText(/command|Type a command/i)
    fireEvent.change(input, { target: { value: "Import agent" } })
    fireEvent.keyDown(input, { key: "Enter" })
    expect(container.querySelector(".etd-drop")).toBeTruthy()
    expect(screen.getByRole("button", { name: /agent\.md/ })).toBeTruthy()
  })
})

describe("Canvas · 屏内运行不破坏画布（回归：退出运行后设计消失）", () => {
  const setup = () => {
    const { container } = mount()
    const world = () => container.querySelector(".etd-world") as HTMLElement | null
    const stage = () => container.querySelector(".etd-stage") as HTMLElement
    // 画布栏与运行视图里各有一个「退出运行」，用画布栏内的那个关闭运行。
    //  这里**不按类名**去捞那个栏：画布工具条正在从「stage 上方的一条药丸」
    // 改成「浮在 stage 上的 HUD」，类名会变。用 role + 取第一个，
    // 这样工具条怎么搬都不会把这条回归守卫一起搬坏。
    const exitRun = () => screen.getAllByRole("button", { name: "Exit run" })[0]
    // 缩放读数的**权威来源是状态栏**：纪律是「HUD 管动作、状态栏管数字」。
    // 所以这里必须在 `.etd-status` 范围内查 —— 用裸 `getByText("80%")` 的话，
    // 画布上任何一处碰巧也显示 80% 就会撞成 "Found multiple elements"，
    // 断言会随无关的 UI 改动而漂移。
    const zoom = () => within(container.querySelector(".etd-status") as HTMLElement)
    return { container, world, stage, exitRun, zoom }
  }

  it("运行期间滚轮/缩放不会改动隐藏的画布视图", () => {
    const { world, stage, exitRun, zoom } = setup()
    const before = world()!.style.transform
    expect(before).toBeTruthy()
    expect(zoom().getByText("80%")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Run in canvas" }))
    expect(world()).toBeNull()

    fireEvent.wheel(stage(), { deltaY: 300, deltaX: 120 })
    fireEvent.wheel(stage(), { deltaY: -400, ctrlKey: true })
    expect(zoom().getByText("80%")).toBeTruthy()
    expect(zoom().queryByText("96%")).toBeNull()

    fireEvent.click(exitRun())
    expect(world()).not.toBeNull()
    expect(world()!.style.transform).toBe(before)
  })

  it("运行期间的编辑快捷键被屏蔽", () => {
    const { world, exitRun, zoom } = setup()
    const before = world()!.style.transform
    fireEvent.click(screen.getByRole("button", { name: "Run in canvas" }))
    fireEvent.keyDown(window, { key: "ArrowRight" })
    fireEvent.keyDown(window, { key: "0" })
    fireEvent.keyDown(window, { key: "+" })
    fireEvent.keyDown(window, { key: "Delete" })
    expect(zoom().getByText("80%")).toBeTruthy()
    fireEvent.click(exitRun())
    expect(world()!.style.transform).toBe(before)
  })

  it("Esc 可退出运行，且退出后画布仍在", () => {
    const { world } = setup()
    const before = world()!.style.transform
    fireEvent.click(screen.getByRole("button", { name: "Run in canvas" }))
    fireEvent.keyDown(window, { key: "Escape" })
    expect(screen.getByRole("button", { name: "Run in canvas" })).toBeTruthy()
    expect(world()!.style.transform).toBe(before)
  })
})
