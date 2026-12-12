/**
 * 首次引导的接线守卫。
 *
 * 这里锁的是「第一次打开能不能走完」，而不是文案：
 *   1. **进入软件就出现**（挂在 Boot 上，编辑器还没挂载时也能看欢迎页）；
 *   2. 任何一步都能一次性跳过，跳过后不再出现；
 *   3. 巡游的说明卡**跟着目标换位置**（这是「位置随下一步变化」的可执行版本）；
 *   4. 目标元素不存在时说明卡仍然渲染（否则窄屏用户会卡在一片遮罩里）。
 */
import { beforeEach, describe, expect, it } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import Onboarding from "./Onboarding"
import { ONBOARDED_KEY } from "../../lib/onboarding"
import { G11nProvider } from "../G11n"

beforeEach(() => {
  localStorage.removeItem(ONBOARDED_KEY)
  document.body.innerHTML = ""
})

const mount = (editorReady = false) =>
  render(
    <G11nProvider>
      <Onboarding editorReady={editorReady} />
    </G11nProvider>,
  )

/** 造一个「真实存在」的目标：jsdom 没有布局，rect 必须自己给。 */
const target = (selector: string, box: { left: number; top: number; width: number; height: number }) => {
  const el = document.createElement("div")
  if (selector.startsWith(".")) el.className = selector.slice(1)
  else if (selector.startsWith("[")) el.dataset.rail = /"([^"]+)"/.exec(selector)?.[1] || ""
  document.body.appendChild(el)
  el.getBoundingClientRect = () =>
    ({
      ...box,
      right: box.left + box.width,
      bottom: box.top + box.height,
      x: box.left,
      y: box.top,
      toJSON: () => box,
    }) as DOMRect
  return el
}

/** 欢迎 → AI 配置 → 引导建项目 → 巡游第一步 */
const intoTour = () => {
  fireEvent.click(screen.getByTestId("onb-start"))
  fireEvent.click(screen.getByTestId("onb-ai-next"))
  // 2026-10 起 AI 之后多了一站「先建一个项目」
  fireEvent.click(screen.getByTestId("onb-create"))
}

describe("首次引导 · 进入软件就出现", () => {
  it("首屏是欢迎卡：语言可选、有「开始设置」", () => {
    const { container } = mount()
    expect(screen.getByTestId("onboarding")).toBeTruthy()
    expect(container.querySelectorAll(".etd-onb-lang").length).toBeGreaterThanOrEqual(4)
    expect(screen.getByTestId("onb-start")).toBeTruthy()
  })

  it("★ 编辑器还没挂载（还在启动页）时也能走完欢迎与 AI 配置", () => {
    mount(false)
    fireEvent.click(screen.getByTestId("onb-start"))
    expect(screen.queryByTestId("onb-card")).toBeTruthy()
    expect(document.querySelector(".etd-ai2-card")).toBeTruthy()
  })

  it("配完 AI 但编辑器还没起来 → 什么都不画（不能压住启动页）", () => {
    mount(false)
    intoTour()
    expect(screen.queryByTestId("onboarding")).toBeNull()
  })

  it("★ 编辑器挂载后自动接上巡游第一步", async () => {
    target('[data-rail="parts"]', { left: 0, top: 200, width: 48, height: 320 })
    mount(true)
    intoTour()
    const tip = await screen.findByTestId("onb-tip")
    expect(tip).toBeTruthy()
    // 步数文案随语言变（「第 1 / 7 步」/「Step 1 of 7」），所以只断言数字
    const count = document.querySelector(".etd-onb-count")?.textContent || ""
    expect(count).toContain("1")
    expect(count).toContain("7")
  })

  it("全部跳过：立刻消失，并写下「已看过」标记", () => {
    mount()
    fireEvent.click(screen.getByTestId("onb-skip"))
    expect(screen.queryByTestId("onboarding")).toBeNull()
    expect(localStorage.getItem(ONBOARDED_KEY)).toBe("1")
  })

  it("Esc 也是全部跳过", () => {
    mount()
    fireEvent.keyDown(window, { key: "Escape" })
    expect(screen.queryByTestId("onboarding")).toBeNull()
    expect(localStorage.getItem(ONBOARDED_KEY)).toBe("1")
  })

  it("已看过就什么都不渲染", () => {
    localStorage.setItem(ONBOARDED_KEY, "1")
    mount()
    expect(screen.queryByTestId("onboarding")).toBeNull()
  })
})

describe("首次引导 · 巡游", () => {
  it("★ 换一步，说明卡换位置（不是原地换字）", async () => {
    target('[data-rail="parts"]', { left: 0, top: 200, width: 48, height: 320 })
    target(".etd-stage", { left: 60, top: 40, width: 900, height: 600 })
    mount(true)
    intoTour()

    // 首帧还没量（box 为 null），等聚光真的框住目标
    await waitFor(() => expect(document.querySelector(".etd-onb-hole")).toBeTruthy())
    const first = screen.getByTestId("onb-tip")
    // 左侧栏很窄、右边有大片空地 → 卡片放右边
    expect(first.dataset.side).toBe("right")
    // 洞 = 目标 + 6px 呼吸
    const hole = document.querySelector(".etd-onb-hole") as HTMLElement
    expect(hole.style.left).toBe("-6px")
    expect(hole.style.width).toBe("60px")
    const firstTransform = first.getAttribute("style")

    fireEvent.click(screen.getByTestId("onb-next"))
    // 画布几乎占满整屏 → 两侧都没有 320px，于是放左边
    await waitFor(() => expect(screen.getByTestId("onb-tip").dataset.side).toBe("left"))
    expect(screen.getByTestId("onb-tip").getAttribute("style")).not.toBe(firstTransform)
  })

  it("★ 目标元素不存在时说明卡仍然渲染（不会卡在遮罩里）", async () => {
    mount(true)
    intoTour()
    const tip = await screen.findByTestId("onb-tip")
    expect(tip).toBeTruthy()
    // 没有目标就没有洞：整屏压暗（而不是一块贴在 (0,0) 的小方块）
    expect(document.querySelector(".etd-onb-hole")).toBeNull()
    expect(document.querySelector(".etd-onb-scrim")).toBeTruthy()
  })

  it("上一步回到上一条，说明卡位置也跟着回退", async () => {
    target('[data-rail="parts"]', { left: 0, top: 200, width: 48, height: 320 })
    target(".etd-stage", { left: 60, top: 40, width: 900, height: 600 })
    mount(true)
    intoTour()
    await waitFor(() => expect(document.querySelector(".etd-onb-hole")).toBeTruthy())
    fireEvent.click(screen.getByTestId("onb-next"))
    await waitFor(() => expect(screen.getByTestId("onb-tip").dataset.side).toBe("left"))
    fireEvent.click(screen.getByTestId("onb-prev"))
    await waitFor(() => expect(screen.getByTestId("onb-tip").dataset.side).toBe("right"))
  })

  it("★ 走完七步 → 完成页 → 结束，遮罩消失", async () => {
    mount(true)
    intoTour()
    await screen.findByTestId("onb-tip")
    for (let i = 0; i < 7; i++) fireEvent.click(screen.getByTestId("onb-next"))
    expect(screen.getByTestId("onb-finish")).toBeTruthy()
    fireEvent.click(screen.getByTestId("onb-finish"))
    expect(screen.queryByTestId("onboarding")).toBeNull()
    expect(localStorage.getItem(ONBOARDED_KEY)).toBe("1")
  })
})
