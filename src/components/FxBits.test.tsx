/**
 * 微交互包装（`src/components/FxBits.tsx`）的守卫。
 *
 * 每条断言都对应一个**具体的静默失败**：
 * - jsdom 读不到外部样式表，所以 CSS 规则本身由 `fxbits.css.test.ts` 从源码校验；
 *   这里只测「组件在渲染期做对的事」与「减弱动效下真的不动」。
 * - 减弱动效的断言不是「有没有某个类名」，而是**rAF 循环有没有被启动** ——
 *   火花是 canvas 画的，DOM 上看不出区别，只有帧调度能说明它动没动。
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen, cleanup, fireEvent } from "@testing-library/react"
import { FxSpark } from "./FxBits"
import { FX_GLARE, fxGlare } from "../fxbits/glare-class"
import { MOTION_ATTR } from "../lib/prefs"

/**
 * 给 jsdom 装一个能记账的假 2d 上下文。
 * setup.ts 把 `getContext` 打桩成 null（防 canvas 泄漏警告），所以这里必须自己装回来。
 * 用箭头函数 + 闭包拿元素，不写 `function(){ this }` —— eslint 的 `no-this-alias` 会拦。
 */
function installCanvas(): void {
  const proto = HTMLCanvasElement.prototype as unknown as { getContext: (id: string) => unknown }
  proto.getContext = (id: string) => {
    void id
    return { clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} }
  }
}

/** jsdom 的 getBoundingClientRect 全是 0；火花需要真实尺寸才会生成。 */
const BOX: DOMRect = { width: 80, height: 32, left: 0, top: 0, right: 80, bottom: 32, x: 0, y: 0, toJSON: () => "" }
function giveBox(el: Element): void {
  el.getBoundingClientRect = () => BOX
}
/** 覆盖层与 canvas 都给盒子（真实浏览器里两者 `inset:0`，同尺寸）。 */
function sparkBox(container: HTMLElement): Element {
  giveBox(container.querySelector(".etd-fxb-spark")!)
  const c = container.querySelector("canvas")!
  giveBox(c)
  return c
}

/**
 * 共享时钟：rAF 替身与 `performance.now()` 读同一个。
 *
 *  这两个**必须**同源。火花的起点取 `performance.now()`，而寿命由 rAF 传入的
 *   `timestamp - startTime` 算 —— 混用两个时钟（一个真实、一个常数 0）会让
 *   elapsed 恒为负 → 火花永远「还活着」→ 同步递归爆栈。
 *   真实浏览器里两者是同一个时钟，所以这是替身特有的坑。
 *   每帧推进 250ms（> `--fxb-spark-dur` 220ms），于是「画完即停」可断言。
 */
let clock = 0
let rafSpy: ReturnType<typeof vi.spyOn>
let nowSpy: ReturnType<typeof vi.spyOn>
let rafCalls: number

beforeEach(() => {
  clock = 0
  rafCalls = 0
  rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation(((cb: FrameRequestCallback) => {
    rafCalls++
    clock += 250
    cb(clock)
    return rafCalls
  }) as typeof window.requestAnimationFrame)
  nowSpy = vi.spyOn(performance, "now").mockImplementation(() => clock)
  document.documentElement.removeAttribute(MOTION_ATTR)
})

afterEach(() => {
  cleanup()
  rafSpy.mockRestore()
  nowSpy.mockRestore()
  document.documentElement.removeAttribute(MOTION_ATTR)
})

describe("FxSpark · 渲染", () => {
  it("渲染出一个 canvas 且对辅助技术隐藏", () => {
    const { container } = render(<FxSpark />)
    const c = container.querySelector("canvas")
    expect(c).not.toBeNull()
    expect(c!.getAttribute("aria-hidden")).toBe("true")
  })

  it("画布不吃指针事件（否则它会盖住按钮本体）", () => {
    const { container } = render(<FxSpark />)
    // pointer-events 在 CSS 里；这里能测的契约是 canvas 没有自己的 role / tabindex，
    // 即它不是可聚焦元素，不会插进 tab 顺序。
    const c = container.querySelector("canvas")!
    expect(c.getAttribute("tabindex")).toBeNull()
    expect(c.getAttribute("role")).toBeNull()
  })

  it("点击宿主时事件仍然到达宿主（覆盖层不能吞掉按钮的 onClick）", () => {
    const onClick = vi.fn()
    render(
      <button onClick={onClick}>
        <FxSpark />
        go
      </button>,
    )
    fireEvent.click(screen.getByText("go").closest("button")!)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("点击时起一个帧循环（火花真的要画出来）", () => {
    installCanvas()
    const { container } = render(<FxSpark />)
    const host = sparkBox(container)
    fireEvent.click(host, { clientX: 10, clientY: 10 })
    expect(rafCalls).toBeGreaterThan(0)
  })

  it("空转即停：火花画完循环自己结束（上游是永久 rAF 空转）", () => {
    installCanvas()
    const { container } = render(<FxSpark />)
    const host = sparkBox(container)
    // 渲染与点击之前完全没起过循环
    expect(rafCalls).toBe(0)
    fireEvent.click(host, { clientX: 10, clientY: 10 })
    // 时长 220ms、替身每帧推进 250ms → 第一帧就画完并停住。
    // 恒大于 1 就是「永远画下去」，正是上游那个每秒 60 次无谓绘制提交的写法。
    expect(rafCalls).toBe(1)
  })
})

describe("FxSpark · 减弱动效（R5.3 逐项降级）", () => {
  it("data-motion=reduced 时点击不起帧循环", () => {
    installCanvas()
    document.documentElement.setAttribute(MOTION_ATTR, "reduced")
    const { container } = render(<FxSpark />)
    const host = sparkBox(container)
    fireEvent.click(host, { clientX: 10, clientY: 10 })
    expect(rafCalls).toBe(0)
  })

  it("系统 prefers-reduced-motion 时同样不起帧循环", () => {
    installCanvas()
    const mm = vi.spyOn(window, "matchMedia").mockImplementation(((q: string) => ({
      matches: q.includes("prefers-reduced-motion"),
      media: q,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia)
    const { container } = render(<FxSpark />)
    const host = sparkBox(container)
    fireEvent.click(host, { clientX: 10, clientY: 10 })
    expect(rafCalls).toBe(0)
    mm.mockRestore()
  })

  it("减弱动效下按钮本身仍然可点（反馈没有被 blanket 抹掉）", () => {
    installCanvas()
    document.documentElement.setAttribute(MOTION_ATTR, "reduced")
    const onClick = vi.fn()
    render(
      <button onClick={onClick}>
        <FxSpark />
        go
      </button>,
    )
    fireEvent.click(screen.getByText("go").closest("button")!)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("非 reduced 时一定动（否则上面两条就是恒绿的假阴性）", () => {
    installCanvas()
    document.documentElement.setAttribute(MOTION_ATTR, "full")
    const { container } = render(<FxSpark />)
    const host = sparkBox(container)
    fireEvent.click(host, { clientX: 10, clientY: 10 })
    expect(rafCalls).toBeGreaterThan(0)
  })
})

describe("fxGlare", () => {
  it("无已有类名时只给扫光类", () => {
    expect(fxGlare()).toBe(FX_GLARE)
  })

  it("已有类名时拼在前面（保留既有选择器可命中）", () => {
    expect(fxGlare("etd-theme on")).toBe(`${FX_GLARE} etd-theme on`)
  })

  it("不产生重复类名（check-css-ownership 禁的那条）", () => {
    const out = fxGlare("etd-theme")
    expect(out.split(/\s+/).length).toBe(new Set(out.split(/\s+/)).size)
  })
})
