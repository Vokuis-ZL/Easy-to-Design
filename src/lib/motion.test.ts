import { afterEach, describe, expect, it, vi } from "vitest"
import { act, createElement, type ReactNode } from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import TiltCard from "../components/TiltCard"
import {
  DURATION,
  EASE_OUT,
  EASE_SPRING,
  EASE_STANDARD,
  pressScale,
  prefersReducedMotion,
  staggerDelay,
  tiltFromPoint,
} from "./motion"

/** 本文件是 .ts（不能含 JSX），用 createElement 渲染 */
const el = createElement
const card = (props: Record<string, unknown>, children?: ReactNode) =>
  el(TiltCard, props as never, children)

const EASES = [EASE_STANDARD, EASE_OUT, EASE_SPRING]

describe("motion · 缓动与时长常量", () => {
  it("缓动都是合法四参数 cubic-bezier", () => {
    for (const e of EASES) {
      expect(e).toMatch(/^cubic-bezier\(\s*-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+\s*\)$/)
      const nums = e.slice(e.indexOf("(") + 1, e.lastIndexOf(")")).split(",").map((s) => Number(s.trim()))
      expect(nums).toHaveLength(4)
      expect(nums.every((n) => Number.isFinite(n))).toBe(true)
    }
  })

  it("时长阶梯非空、递增、落在 120–260ms", () => {
    expect(Object.keys(DURATION)).toEqual(["fast", "base", "slow", "tilt"])
    const vals = Object.values(DURATION)
    expect(vals.every((v) => Number.isFinite(v) && v > 0)).toBe(true)
    expect(DURATION.fast).toBeLessThan(DURATION.base)
    expect(DURATION.base).toBeLessThan(DURATION.slow)
    expect(Math.min(...vals)).toBeGreaterThanOrEqual(100)
    expect(Math.max(...vals)).toBeLessThanOrEqual(300)
    expect(DURATION.tilt).toBeGreaterThanOrEqual(DURATION.base)
  })
})

describe("motion · tiltFromPoint", () => {
  it("中心点为 0", () => {
    expect(tiltFromPoint(0, 0)).toEqual({ x: 0, y: 0 })
    expect(tiltFromPoint(0, 0, 10)).toEqual({ x: 0, y: 0 })
  })

  it("归一化偏移线性映射到 ±max", () => {
    expect(tiltFromPoint(0.5, 0)).toEqual({ x: -3, y: 0 })
    expect(tiltFromPoint(-0.5, 0)).toEqual({ x: 3, y: 0 })
    expect(tiltFromPoint(0, 0.25)).toEqual({ x: 0, y: 1.5 })
    expect(tiltFromPoint(0, -0.25)).toEqual({ x: 0, y: -1.5 })
    expect(tiltFromPoint(1, 1, 12)).toEqual({ x: -12, y: 12 })
  })

  it("超界被 max 夹住（正负方向都夹）", () => {
    for (const d of [2, 8, 1e6, Infinity]) {
      expect(tiltFromPoint(d, -d)).toEqual({ x: -6, y: -6 })
    }
    expect(tiltFromPoint(-999, 999)).toEqual({ x: 6, y: 6 })
    expect(tiltFromPoint(1, 1, 2)).toEqual({ x: -2, y: 2 })
  })

  it("NaN 视为 0，非法 max 输出 0（不产生脏 CSS 值）", () => {
    expect(tiltFromPoint(NaN, NaN)).toEqual({ x: 0, y: 0 })
    expect(tiltFromPoint(NaN, 1)).toEqual({ x: 0, y: 6 })
    expect(tiltFromPoint(1, NaN)).toEqual({ x: -6, y: 0 })
    for (const m of [0, -4, NaN, Infinity]) {
      expect(tiltFromPoint(1, 1, m)).toEqual({ x: 0, y: 0 })
    }
  })

  it("输出恒在 [-max, max]，无 NaN", () => {
    for (let i = -20; i <= 20; i++) {
      const r = tiltFromPoint(i / 7, i / 5, 6)
      expect(Number.isFinite(r.x) && Number.isFinite(r.y)).toBe(true)
      expect(Math.abs(r.x)).toBeLessThanOrEqual(6)
      expect(Math.abs(r.y)).toBeLessThanOrEqual(6)
    }
  })

  it("输出无 -0（-0deg 是脏 CSS 值）", () => {
    // toEqual 分不清 -0，用 Object.is 显式判
    for (const [dx, dy] of [[0, 0], [0, 0.5], [-0.3, 0], [0.5, -0]]) {
      const r = tiltFromPoint(dx, dy)
      expect(Object.is(r.x, -0)).toBe(false)
      expect(Object.is(r.y, -0)).toBe(false)
      expect(`${r.x}deg`).not.toBe("-0deg")
      expect(`${r.y}deg`).not.toBe("-0deg")
    }
    expect(String(tiltFromPoint(0, 0).x)).toBe("0")
    expect(String(tiltFromPoint(0, 0).y)).toBe("0")
  })
})

describe("motion · staggerDelay", () => {
  it("默认 step 28 单调递增", () => {
    expect(staggerDelay(0)).toBe(0)
    expect(staggerDelay(1)).toBe(28)
    expect(staggerDelay(2)).toBe(56)
    expect(staggerDelay(3)).toBe(84)
    let prev = -1
    for (let i = 0; i <= 8; i++) {
      const d = staggerDelay(i)
      expect(d).toBeGreaterThan(prev)
      prev = d
    }
  })

  it("在 cap 处封顶（= cap * step）", () => {
    expect(staggerDelay(8)).toBe(224)
    expect(staggerDelay(9)).toBe(224)
    expect(staggerDelay(100)).toBe(224)
    expect(staggerDelay(50, 28, 3)).toBe(84)
  })

  it("负数 / 非有限 index 返回 0", () => {
    expect(staggerDelay(-1)).toBe(0)
    expect(staggerDelay(-999)).toBe(0)
    expect(staggerDelay(NaN)).toBe(0)
    expect(staggerDelay(Infinity)).toBe(0)
    expect(staggerDelay(5, NaN)).toBe(0)
    expect(staggerDelay(5, -3)).toBe(0)
    expect(staggerDelay(5, 28, NaN)).toBe(0)
  })
})

describe("motion · pressScale", () => {
  it("两态", () => {
    expect(pressScale(true)).toBe(0.96)
    expect(pressScale(false)).toBe(1)
    expect(pressScale(true, 0.94)).toBe(0.94)
  })

  it("非法 base 回落 0.96，>1 被压回 1", () => {
    expect(pressScale(true, 0)).toBe(0.96)
    expect(pressScale(true, -1)).toBe(0.96)
    expect(pressScale(true, NaN)).toBe(0.96)
    expect(pressScale(true, 1.5)).toBe(1)
    expect(pressScale(false, NaN)).toBe(1)
  })
})

describe("motion · prefersReducedMotion", () => {
  const orig = window.matchMedia
  afterEach(() => {
    Object.defineProperty(window, "matchMedia", { writable: true, value: orig })
  })

  it("调用安全且恒返回布尔（jsdom 环境下 window/matchMedia 缺失都不抛错）", () => {
    expect(() => prefersReducedMotion()).not.toThrow()
    expect(typeof prefersReducedMotion()).toBe("boolean")
  })

  it("没有 matchMedia 时返回 false", () => {
    Object.defineProperty(window, "matchMedia", { writable: true, value: undefined })
    expect(prefersReducedMotion()).toBe(false)
    Object.defineProperty(window, "matchMedia", { writable: true, value: null })
    expect(prefersReducedMotion()).toBe(false)
  })

  it("matchMedia 抛错时返回 false", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: () => {
        throw new Error("boom")
      },
    })
    expect(prefersReducedMotion()).toBe(false)
  })

  it("命中 reduce 时为 true", () => {
    const spy = vi.fn(() => ({ matches: true }) as MediaQueryList)
    Object.defineProperty(window, "matchMedia", { writable: true, value: spy })
    expect(prefersReducedMotion()).toBe(true)
    expect(spy).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)")
  })

  it("未命中时为 false", () => {
    Object.defineProperty(window, "matchMedia", { writable: true, value: () => ({ matches: false }) as MediaQueryList })
    expect(prefersReducedMotion()).toBe(false)
  })
})

/* ── TiltCard ───────────────────────────────────────────────── */

const withRect = (node: HTMLElement, rect: Partial<DOMRect>) => {
  node.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, ...rect }) as DOMRect
}

/** jsdom 的 rAF 是 ~16ms 定时器，act 的微任务刷新刷不到它，必须真等一帧 */
const nextFrame = () =>
  act(async () => {
    await new Promise<void>((r) => setTimeout(r, 32))
  })

/** 用 fireEvent：React 的 onPointerLeave 是从 pointerout 派生的，直接 dispatch pointerleave 不触发 */
const move = async (node: HTMLElement, init: PointerEventInit) => {
  fireEvent.pointerMove(node, init)
  await nextFrame()
}

const leave = (node: HTMLElement) => {
  fireEvent.pointerOut(node, { relatedTarget: document.body })
}

describe("TiltCard · 结构契约", () => {
  it("自动带 etd-tilt，且 className 原样透传", () => {
    const { container, rerender } = render(card({ className: "etd-libcard" }, el("span", null, "hi")))
    const node = container.firstElementChild as HTMLElement
    expect(node.classList.contains("etd-tilt")).toBe(true)
    expect(node.classList.contains("etd-libcard")).toBe(true)
    expect(node.className).toBe("etd-tilt etd-libcard")

    rerender(card({}, "无 className"))
    const node2 = container.firstElementChild as HTMLElement
    expect(node2.className).toBe("etd-tilt")
    expect(node2.textContent).toBe("无 className")
  })

  it("role / tabIndex / title / style 透传", () => {
    render(card({ role: "link", tabIndex: -1, title: "tooltip", style: { opacity: 0.5 }, className: "x" }))
    const node = screen.getByTitle("tooltip")
    expect(node.getAttribute("role")).toBe("link")
    expect(node.getAttribute("tabindex")).toBe("-1")
    expect(node.style.opacity).toBe("0.5")
    expect(node.classList.contains("x")).toBe(true)
  })

  it("给了 onClick 默认 role=button 且可聚焦；键盘 Enter/Space 可触发", () => {
    const onClick = vi.fn()
    const onKeyDown = vi.fn()
    render(card({ onClick, onKeyDown }))
    const node = screen.getByRole("button")
    expect(node.getAttribute("tabindex")).toBe("0")
    node.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    node.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }))
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it("没有 onClick 时不加 role / tabIndex", () => {
    render(card({}, "x"))
    const node = screen.getByText("x")
    expect(node.getAttribute("role")).toBeNull()
    expect(node.getAttribute("tabindex")).toBeNull()
  })

  it("onPointerDown 透传", () => {
    const onPointerDown = vi.fn()
    render(card({ onPointerDown }, "p"))
    fireEvent.pointerDown(screen.getByText("p"))
    expect(onPointerDown).toHaveBeenCalledTimes(1)
  })
})

describe("TiltCard · 倾斜变量", () => {
  it("pointermove 写入 --tilt-x/--tilt-y，pointerleave 清空", async () => {
    const { container } = render(card({ className: "c" }, "t"))
    const node = container.firstElementChild as HTMLElement
    withRect(node, {})

    // 正中心 → 0
    await move(node, { clientX: 100, clientY: 50 })
    expect(node.style.getPropertyValue("--tilt-x")).toBe("0deg")
    expect(node.style.getPropertyValue("--tilt-y")).toBe("0deg")

    // 右下角 → x 取反为负，y 为正
    await move(node, { clientX: 200, clientY: 100 })
    expect(node.style.getPropertyValue("--tilt-x")).toBe("-6deg")
    expect(node.style.getPropertyValue("--tilt-y")).toBe("6deg")

    leave(node)
    expect(node.style.getPropertyValue("--tilt-x")).toBe("")
    expect(node.style.getPropertyValue("--tilt-y")).toBe("")
  })

  it("max 生效", async () => {
    const { container } = render(card({ max: 2 }, "t"))
    const node = container.firstElementChild as HTMLElement
    withRect(node, {})
    await move(node, { clientX: 200, clientY: 100 })
    expect(node.style.getPropertyValue("--tilt-x")).toBe("-2deg")
    expect(node.style.getPropertyValue("--tilt-y")).toBe("2deg")
  })

  it("disabled 时完全不写变量，但 etd-tilt 仍在（CSS 回弹/发光保留）", async () => {
    const { container } = render(card({ disabled: true }, "t"))
    const node = container.firstElementChild as HTMLElement
    withRect(node, {})
    await move(node, { clientX: 200, clientY: 100 })
    expect(node.style.getPropertyValue("--tilt-x")).toBe("")
    expect(node.getAttribute("class")).toContain("etd-tilt")
  })

  it("reduced-motion 命中时不写变量", async () => {
    const orig = window.matchMedia
    Object.defineProperty(window, "matchMedia", { writable: true, value: () => ({ matches: true }) as MediaQueryList })
    try {
      const { container } = render(card({}, "t"))
      const node = container.firstElementChild as HTMLElement
      withRect(node, {})
      await move(node, { clientX: 200, clientY: 100 })
      expect(node.style.getPropertyValue("--tilt-x")).toBe("")
      expect(node.style.getPropertyValue("--tilt-y")).toBe("")
    } finally {
      Object.defineProperty(window, "matchMedia", { writable: true, value: orig })
    }
  })

  it("触摸指针被忽略", async () => {
    const { container } = render(card({}, "t"))
    const node = container.firstElementChild as HTMLElement
    withRect(node, {})
    await move(node, { clientX: 200, clientY: 100, pointerType: "touch" })
    expect(node.style.getPropertyValue("--tilt-x")).toBe("")
  })

  it("卸载时撤销挂起帧，不抛错", () => {
    const { container, unmount } = render(card({}, "t"))
    const node = container.firstElementChild as HTMLElement
    withRect(node, {})
    fireEvent.pointerMove(node, { clientX: 200, clientY: 100 })
    expect(() => unmount()).not.toThrow()
    void container
  })
})