import { afterEach, beforeEach } from "vitest"
import { cleanup } from "@testing-library/react"

/**
 * 默认把「首次引导」标成已看过。
 *
 * 引导是 `App` 的常驻浮层（z-index 200，带全屏遮罩），它一出现就会挡住
 * 所有「点标题栏 / 点 rail」的用例 —— 那些用例测的是主界面，不是引导。
 * 想测引导本身的用例在自己的 `beforeEach` 里 `localStorage.removeItem` 即可
 * （键名与 `components/onboarding/Onboarding.tsx` 的 `ONBOARDED_KEY` 同源）。
 */
beforeEach(() => {
  // 启动动画带真实定时器；jsdom 不推进时间，用例结束后它们仍在跑（act 警告 +
  // 卸载后 setState）。测试里直接跳过覆盖层；想测动画的用例直接渲染
  // `StartupAnimation`，不经过 Boot。
  window.__ETD_SKIP_STARTUP_ANIM__ = true
  try {
    localStorage.setItem("etd.onboarded.v1", "1")
  } catch {
    /* 隐私模式下没有 localStorage，跳过 */
  }
})

if (!window.matchMedia) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })
}

class StubObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
  root = null
  rootMargin = ""
  thresholds: number[] = []
}

if (!("ResizeObserver" in window)) {
  Object.defineProperty(window, "ResizeObserver", { writable: true, value: StubObserver })
}
if (!("IntersectionObserver" in window)) {
  // `configurable: true` is load-bearing. Without it a spec cannot install its own fake
  // (jsdom does ship a real IntersectionObserver, so the `if` above is false and this
  // branch usually does not even run — but on a jsdom without one it does, and then
  // `Object.defineProperty` from the spec throws "Cannot redefine property").
  Object.defineProperty(window, "IntersectionObserver", {
    writable: true,
    configurable: true,
    value: StubObserver,
  })
}

Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
  writable: true,
  value: () => null,
})

// jsdom 未实现 scrollIntoView（命令面板等会用到）
if (typeof Element.prototype.scrollIntoView !== "function") {
  Object.defineProperty(Element.prototype, "scrollIntoView", { writable: true, value: () => {} })
}

if (!globalThis.crypto) {
  Object.defineProperty(globalThis, "crypto", { writable: true, value: {} })
}
if (!globalThis.crypto.randomUUID) {
  Object.defineProperty(globalThis.crypto, "randomUUID", {
    writable: true,
    value: () => "00000000-0000-4000-8000-" + Math.random().toString(16).slice(2, 14),
  })
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})
