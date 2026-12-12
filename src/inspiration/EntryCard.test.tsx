import { describe, expect, it, beforeEach, afterEach, vi } from "vitest"
import { render, act, fireEvent } from "@testing-library/react"

import { EntryCard } from "./EntryCard"
import type { RegistryItem } from "@/lib/registry/raw"

/**
 * The library renders 373 motion demos. Mounting all of them measured a **median frame
 * of 50.1 ms (~20 fps)** with 38 `blur(40px)` layers and 14 canvases repainting at once,
 * so `EntryCard` mounts a demo only when the card is near the viewport.
 *
 * This locks that in. Without it the obvious "simplification" — drop the
 * IntersectionObserver because jsdom makes it awkward — takes the app from 60 fps back
 * to 20 fps and nothing fails.
 *
 * Scoped to `EntryCard` rather than the whole library on purpose: rendering the library
 * means mounting 373 demos per assertion, which is both slow and a standing invitation
 * for unrelated jsdom gaps (SVG globals) to break this file.
 */

let observers: FakeIO[] = []

class FakeIO {
  callback: IntersectionObserverCallback
  rootMargin: string
  elements = new Set<Element>()
  disconnected = false
  constructor(cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) {
    this.callback = cb
    this.rootMargin = opts?.rootMargin ?? "0px"
    observers.push(this)
  }
  observe(el: Element) {
    this.elements.add(el)
  }
  unobserve(el: Element) {
    this.elements.delete(el)
  }
  disconnect() {
    this.disconnected = true
    this.elements.clear()
  }
  takeRecords() {
    return []
  }
  /** Drive an intersection change the way a scroll would. */
  trigger(isIntersecting: boolean) {
    this.callback(
      [...this.elements].map((target) => ({ target, isIntersecting }) as IntersectionObserverEntry),
      this as unknown as IntersectionObserver,
    )
  }
}

/**
 * `setup.ts` may already have defined this, so `vi.stubGlobal` is not an option
 * ("Cannot redefine property"). Plain `defineProperty` with `configurable: true` is.
 */
function setIO(impl: unknown) {
  for (const g of [globalThis, window]) {
    Object.defineProperty(g, "IntersectionObserver", { writable: true, configurable: true, value: impl })
  }
}

const REAL_IO = (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver

const ITEM = {
  id: "t/one",
  name: { zh: "测试", en: "Test" },
  description: { zh: "描述", en: "Desc" },
  category: "entrance",
  tags: [],
  engines: ["css"],
  deps: [],
  demo: () => <div data-testid="demo">demo</div>,
} as unknown as RegistryItem

const liveDemos = (c: HTMLElement) => c.querySelectorAll('[data-testid="demo"]').length
const stageOf = (c: HTMLElement) => c.querySelector(".atlas-stage") as HTMLElement

describe("EntryCard · 只挂载可视区内的 demo", () => {
  beforeEach(() => {
    observers = []
    setIO(FakeIO)
  })

  afterEach(() => setIO(REAL_IO))

  it("观察者还没回报时不挂载 demo，但卡片与占位已在 DOM 里", () => {
    const { container } = render(<EntryCard item={ITEM} locale="zh" onOpen={() => {}} />)
    expect(stageOf(container), "舞台必须在 DOM 里，否则滚动条长度会跳").toBeTruthy()
    expect(liveDemos(container), "未进入视口就不该挂载 demo").toBe(0)
  })

  it("带 400px 预加载余量，避免快速滚动露出空帧", () => {
    render(<EntryCard item={ITEM} locale="zh" onOpen={() => {}} />)
    expect(observers[0]?.rootMargin).toBe("400px")
  })

  it("进入视口才挂载，离开视口就卸载", () => {
    const { container } = render(<EntryCard item={ITEM} locale="zh" onOpen={() => {}} />)
    act(() => observers[0].trigger(true))
    expect(liveDemos(container), "进入视口后没有挂载").toBe(1)
    act(() => observers[0].trigger(false))
    expect(liveDemos(container), "离开视口后没有卸载 —— 那等于全部常驻").toBe(0)
  })

  /**
   * Drag-to-canvas hands the host the demo's **own root element**, not the stage.
   *
   * The stage is our fixed preview box (h-28 / h-40). Serializing that would freeze the demo
   * at card size on the canvas, so the selector has to reach past the wrapper to the demo
   * itself. Getting this wrong is silent — a drag still "works", just at the wrong size.
   */
  it("拖拽时交出的是 demo 自己的根节点，不是预览舞台", () => {
    const onDragDemo = vi.fn()
    const { container } = render(
      <EntryCard item={ITEM} locale="zh" onOpen={() => {}} onDragDemo={onDragDemo} />,
    )
    act(() => observers[0].trigger(true))

    const stage = container.querySelector(".atlas-stage") as HTMLElement
    fireEvent.pointerDown(stage, { button: 0 })

    expect(onDragDemo, "按下没有触发拖拽回调").toHaveBeenCalledTimes(1)
    const [, demo, name] = onDragDemo.mock.calls[0]
    expect(demo, "没有拿到 demo 节点").toBeTruthy()
    expect(demo, "拿到的是预览舞台本身 —— 落下去会按卡片尺寸冻结").not.toBe(stage)
    expect(stage.contains(demo), "demo 节点不在舞台里").toBe(true)
    expect(name, "没有带上条目标题").toBe(ITEM.name.zh)
  })

  it("demo 未挂载时交出 null，而不是一个空的舞台", () => {
    const onDragDemo = vi.fn()
    const { container } = render(
      <EntryCard item={ITEM} locale="zh" onOpen={() => {}} onDragDemo={onDragDemo} />,
    )
    // never triggers true -> demo is unmounted (scrolled far away)
    fireEvent.pointerDown(container.querySelector(".atlas-stage") as HTMLElement, { button: 0 })
    expect(onDragDemo.mock.calls[0][1], "未挂载时应为 null，宿主据此判定不可拖").toBeNull()
  })

  it("非主键不触发拖拽", () => {
    const onDragDemo = vi.fn()
    const { container } = render(
      <EntryCard item={ITEM} locale="zh" onOpen={() => {}} onDragDemo={onDragDemo} />,
    )
    act(() => observers[0].trigger(true))
    fireEvent.pointerDown(container.querySelector(".atlas-stage") as HTMLElement, { button: 2 })
    expect(onDragDemo, "右键也发起了拖拽").not.toHaveBeenCalled()
  })

  it("没有 onDragDemo 时按卡片不报错（详情/只读场景）", () => {
    const { container } = render(<EntryCard item={ITEM} locale="zh" onOpen={() => {}} />)
    act(() => observers[0].trigger(true))
    expect(() =>
      fireEvent.pointerDown(container.querySelector(".atlas-stage") as HTMLElement, { button: 0 }),
    ).not.toThrow()
  })

  /**
   * The placeholder exists so the grid keeps its height while a demo is unmounted —
   * otherwise the scrollbar shrinks and the whole list jumps on scroll.
   *
   *  Asserted structurally, **not** by measuring. jsdom returns 0 for every
   * `getBoundingClientRect()`, so a height comparison here is a恒绿 assertion — it passes
   * no matter what. Mutation-tested: removing the placeholder left that version green.
   */
  it("未挂载时舞台里保留等高占位（滚动条长度不变）", () => {
    const { container } = render(<EntryCard item={ITEM} locale="zh" onOpen={() => {}} />)
    const stage = stageOf(container)
    expect(stage.querySelector('[aria-hidden="true"].h-full'), "占位没了，网格高度会塌").toBeTruthy()
    act(() => observers[0].trigger(true))
    expect(stage.querySelector('[aria-hidden="true"].h-full'), "挂载后占位应让位").toBeFalsy()
  })

  it("卸载时断开观察者（否则长列表会泄漏观察器）", () => {
    const { unmount } = render(<EntryCard item={ITEM} locale="zh" onOpen={() => {}} />)
    unmount()
    expect(observers[0].disconnected).toBe(true)
  })

  /**
   * The hit-area button once laid out at **28px tall** instead of the card's full height,
   * because `inset-0` did not stretch a content-less absolutely positioned button. That
   * single mistake shipped two user-visible bugs: a painted bar across the top of every
   * card, and a click target that missed everywhere except that bar — so the enlarged
   * preview never opened.
   *
   * Asserted on the **class contract**, not on computed style: `vitest.config.ts` sets
   * `css: false`, so no stylesheet is loaded and `getComputedStyle` returns UA defaults for
   * everything. A computed-style assertion here would be恒绿 — green no matter what.
   * Mutation-tested: putting `inset-0` back turns this red.
   */
  it("命中按钮用 longhand 铺满整卡，且带不绘制的工具类", () => {
    const { container } = render(<EntryCard item={ITEM} locale="zh" onOpen={() => {}} />)
    const btn = container.querySelector("button") as HTMLButtonElement
    expect(btn, "卡片没有命中按钮").toBeTruthy()

    const cls = btn.className.split(/\s+/)
    for (const need of ["absolute", "top-0", "left-0", "w-full", "h-full", "bg-transparent", "border-0", "p-0", "cursor-pointer"]) {
      expect(cls, `命中按钮缺少 ${need}（inset-0 曾经只长到 28px 高）`).toContain(need)
    }
    // The regression itself: `inset-0` must not come back.
    expect(cls, "又用回 inset-0 了 —— 零内容的绝对定位按钮不会被它拉伸").not.toContain("inset-0")
  })

  it("点击卡片会打开预览（命中区覆盖整卡，不是只有顶部一条）", () => {
    const onOpen = vi.fn()
    const { container } = render(<EntryCard item={ITEM} locale="zh" onOpen={onOpen} />)
    fireEvent.click(container.querySelector("button") as HTMLButtonElement)
    expect(onOpen, "点卡片没有打开预览").toHaveBeenCalledWith(ITEM)
  })

  /**
   * Without IntersectionObserver (a very old WebView, or a non-DOM env) the honest
   * degradation is "slow but correct", not "blank cards".
   */
  it("没有 IntersectionObserver 时降级为挂载，而不是空白卡片", () => {
    setIO(undefined)
    const { container } = render(<EntryCard item={ITEM} locale="zh" onOpen={() => {}} />)
    expect(liveDemos(container), "缺少 API 时应该照常显示").toBe(1)
  })
})
