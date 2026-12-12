import { describe, expect, it } from "vitest"
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"
import {
  DEFAULT_LAYOUT,
  LAYOUT_KEY,
  PANEL_LIMITS,
  PANEL_MIN_FLOOR,
  availableForLeft,
  availableForRight,
  clampPanel,
  effMins,
  loadLayout,
  parseLayout,
  resetPanel,
  resizePanel,
  saveLayout,
  setPanel,
  type LayoutState,
} from "./layout"

const mem = (init: Record<string, string> = {}) => {
  const store = { ...init }
  return { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v), store }
}

declare const process: { cwd: () => string }

/**
 * rail 宽度**从 CSS 令牌读**，不在测试里另写一份数字。
 *
 * 为什么：`--rail-w` 住在 `src/styles.css` 的 `:root`，而这条断言要回答的是
 * 「dock 的地板值扣掉 rail 之后还剩多少」。两者说的是同一个尺寸，
 * 写成两处就等于第二份真相 —— 改令牌的人不会想到还要来改测试，
 * 于是「dock 够宽」这条守卫会拿着一个已经不存在的 rail 宽度继续绿。
 *
 * 读法沿用 `styles-contrast.test.ts`：仓库没装 `@types/node`，
 * 所以 `node:fs` / `node:path` 必须 `@ts-expect-error` + 手写 `process` 声明。
 */
const RAIL = (() => {
  const css = readFileSync(resolve(process.cwd(), "src", "styles.css"), "utf8")
  const m = /--rail-w:\s*(\d+(?:\.\d+)?)px/.exec(css)
  if (!m) throw new Error("styles.css 里找不到 --rail-w 令牌")
  return Number(m[1])
})()

describe("layout · 夹取", () => {
  it("低于下限取 min，高于上限取 max", () => {
    expect(clampPanel("left", 10)).toBe(PANEL_LIMITS.left.min)
    expect(clampPanel("left", 9999)).toBe(PANEL_LIMITS.left.max)
  })

  it("maxAvailable 进一步收紧上限，但不会低于 min", () => {
    expect(clampPanel("right", 800, 500)).toBe(500)
    expect(clampPanel("right", 800, 100)).toBe(PANEL_LIMITS.right.min)
  })

  it("非法输入回退默认值并取整", () => {
    expect(clampPanel("left", Number.NaN)).toBe(PANEL_LIMITS.left.def)
    expect(clampPanel("left", 320.6)).toBe(321)
  })
})

describe("layout · 状态操作", () => {
  const state: LayoutState = { left: 300, right: 560, lib: 210 }

  it("setPanel 只改目标面板", () => {
    const next = setPanel(state, "right", 700)
    expect(next).toEqual({ left: 300, right: 700, lib: 210 })
    expect(state.right).toBe(560)
  })

  it("resizePanel 累加并可回退", () => {
    const wider = resizePanel(state, "left", 80)
    expect(wider.left).toBe(380)
    expect(resizePanel(wider, "left", -80).left).toBe(300)
  })

  it("resetPanel 回到默认宽度", () => {
    expect(resetPanel({ left: 500, right: 800, lib: 400 }, "left")).toEqual({ left: PANEL_LIMITS.left.def, right: 800, lib: 400 })
  })

  it("窄屏可用宽度辅助函数（上限由 clampPanel 再夹一次）", () => {
    expect(availableForRight(1600, 300)).toBe(1020)
    expect(clampPanel("right", 1200, availableForRight(1600, 300))).toBe(900)
    expect(availableForRight(1000, 300)).toBe(420)
    // vw=1000 时左侧栏 min 已下调，可用上限不再被宽屏 min 抬高
    expect(availableForLeft(1000, 560)).toBe(PANEL_MIN_FLOOR.left)
  })
})

describe("layout · 持久化", () => {
  it("空存储返回默认", () => {
    expect(loadLayout(null)).toEqual(DEFAULT_LAYOUT)
    expect(loadLayout(mem())).toEqual(DEFAULT_LAYOUT)
  })

  it("保存后可读回", () => {
    const s = mem()
    const state: LayoutState = { left: 360, right: 720, lib: 260 }
    expect(saveLayout(s, state)).toBe(true)
    expect(s.store[LAYOUT_KEY]).toBeTruthy()
    expect(loadLayout(s)).toEqual(state)
  })

  it("损坏 JSON / 越界值被夹取", () => {
    expect(loadLayout(mem({ [LAYOUT_KEY]: "{oops" }))).toEqual(DEFAULT_LAYOUT)
    expect(loadLayout(mem({ [LAYOUT_KEY]: JSON.stringify({ left: 5, right: 99999, lib: "x" }) }))).toEqual({
      left: PANEL_LIMITS.left.min,
      right: PANEL_LIMITS.right.max,
      lib: PANEL_LIMITS.lib.def,
    })
  })

  it("存储异常时 saveLayout 返回 false", () => {
    expect(saveLayout({ getItem: () => null, setItem: () => { throw new Error("quota") } }, DEFAULT_LAYOUT)).toBe(false)
  })

  it("parseLayout 接受对象与字符串", () => {
    expect(parseLayout({ left: 333 })).toEqual({ left: 333, right: PANEL_LIMITS.right.def, lib: PANEL_LIMITS.lib.def })
    expect(parseLayout(JSON.stringify({ lib: 300 })).lib).toBe(300)
    expect(parseLayout(null)).toEqual(DEFAULT_LAYOUT)
  })
})

describe("layout · 按视口缩放的最小宽度", () => {
  it("宽屏 min 与 PANEL_LIMITS 完全一致（不传视口 = 宽屏，向后兼容）", () => {
    for (const vw of [undefined, 1280, 1440, 1920, Number.NaN]) {
      expect(effMins(vw)).toEqual({ left: PANEL_LIMITS.left.min, right: PANEL_LIMITS.right.min, lib: PANEL_LIMITS.lib.min })
    }
    expect(clampPanel("left", 10)).toBe(PANEL_LIMITS.left.min)
    expect(clampPanel("left", 10, undefined, 1920)).toBe(PANEL_LIMITS.left.min)
  })

  it("窄窗按锚点下调：1100 → 252/320，900 及以下 → 252/300", () => {
    expect(effMins(1100)).toEqual({ left: PANEL_LIMITS.left.min, right: 320, lib: PANEL_LIMITS.lib.min })
    expect(effMins(900)).toEqual({ left: PANEL_MIN_FLOOR.left, right: PANEL_MIN_FLOOR.right, lib: PANEL_LIMITS.lib.min })
    expect(effMins(760)).toEqual({ left: PANEL_MIN_FLOOR.left, right: 300, lib: PANEL_LIMITS.lib.min })
    expect(effMins(500)).toEqual({ left: PANEL_MIN_FLOOR.left, right: 300, lib: PANEL_LIMITS.lib.min })
    // 随视口单调不减，且永不超过 PANEL_LIMITS.max（无 min > max 矛盾）
    let prevL = 0
    let prevR = 0
    for (let vw = 500; vw <= 2000; vw += 20) {
      const m = effMins(vw)
      expect(m.left).toBeGreaterThanOrEqual(prevL)
      expect(m.right).toBeGreaterThanOrEqual(prevR)
      expect(m.left).toBeLessThanOrEqual(PANEL_LIMITS.left.max)
      expect(m.right).toBeLessThanOrEqual(PANEL_LIMITS.right.max)
      expect(m.left).toBeGreaterThanOrEqual(PANEL_MIN_FLOOR.left)
      expect(m.right).toBeGreaterThanOrEqual(PANEL_MIN_FLOOR.right)
      prevL = m.left
      prevR = m.right
    }
  })

  it("vw=760 下两条 splitter + padding 的固定开销后画布仍有 ≥150px", () => {
    const m = effMins(760)
    expect(m.left + m.right + 56).toBeLessThanOrEqual(760 - 150)
  })

  it("窄窗地板值不会把卡片挤到读不出字（dock 内含 rail，宽度取自 --rail-w）", () => {
    for (let vw = 500; vw <= 2000; vw += 20) {
      const m = effMins(vw)
      expect(m.left - RAIL).toBeGreaterThanOrEqual(180)
      expect(m.right).toBeGreaterThanOrEqual(260)
    }
  })

  it("clampPanel 接入视口 min：窄窗与宽屏都收到左侧下限（rail + 卡片可读的物理底线）", () => {
    expect(clampPanel("left", 10, undefined, 900)).toBe(PANEL_MIN_FLOOR.left)
    expect(clampPanel("left", 10, undefined, 1100)).toBe(PANEL_MIN_FLOOR.left)
    expect(clampPanel("left", 10, undefined, 1920)).toBe(PANEL_LIMITS.left.min)
    expect(clampPanel("right", 10, undefined, 900)).toBe(300)
    // maxAvailable 低于窄屏 min 时也不会产生 min > max
    expect(clampPanel("right", 800, 100, 900)).toBe(300)
    expect(clampPanel("right", 800, 500, 900)).toBe(500)
    expect(clampPanel("left", 9999, undefined, 900)).toBe(PANEL_LIMITS.left.max)
  })

  it("clamp 结果恒落在 [effMins(vw).min, min(max, maxAvailable)] 内", () => {
    const caps = [undefined, 0, 100, 300, 500, 10000]
    const values = [-100, 0, 100, 200, 320, 560, 900, 99999, Number.NaN]
    for (let vw = 500; vw <= 2000; vw += 40) {
      for (const kind of ["left", "right", "lib"] as const) {
        const min = effMins(vw)[kind]
        const max = PANEL_LIMITS[kind].max
        for (const cap of caps) {
          for (const v of values) {
            const got = clampPanel(kind, v, cap, vw)
            const hardMax = Math.max(min, cap === undefined ? max : Math.min(max, cap))
            expect(got).toBeGreaterThanOrEqual(min)
            expect(got).toBeLessThanOrEqual(hardMax)
            expect(min).toBeLessThanOrEqual(max)
          }
        }
      }
    }
  })

  it("availableFor* 永不为负，且下限就是该视口的 effMins", () => {
    for (let vw = 300; vw <= 2000; vw += 60) {
      for (const other of [0, 200, 560, 900, 5000]) {
        const r = availableForRight(vw, other)
        const l = availableForLeft(vw, other)
        expect(r).toBeGreaterThanOrEqual(0)
        expect(l).toBeGreaterThanOrEqual(0)
        expect(r).toBeGreaterThanOrEqual(effMins(vw).right)
        expect(l).toBeGreaterThanOrEqual(effMins(vw).left)
        expect(clampPanel("right", 99999, r, vw)).toBeLessThanOrEqual(r)
        expect(clampPanel("left", 99999, l, vw)).toBeLessThanOrEqual(l)
      }
    }
    expect(Number.isFinite(availableForRight(Number.NaN, 300))).toBe(true)
    expect(Number.isFinite(availableForLeft(Number.NaN, 300))).toBe(true)
  })

  it("向后兼容：已有 localStorage 宽度在宽屏原样读回，在窄屏被抬到窄屏 min", () => {
    const s = mem({ [LAYOUT_KEY]: JSON.stringify({ left: 300, right: 560, lib: 212 }) })
    expect(loadLayout(s, 1920)).toEqual({ left: 300, right: 560, lib: 212 })
    expect(loadLayout(s, 900)).toEqual({ left: 300, right: 560, lib: 212 })
    expect(parseLayout({ left: 50, right: 10 }, 900)).toEqual({ left: PANEL_MIN_FLOOR.left, right: 300, lib: PANEL_LIMITS.lib.def })
    expect(parseLayout({ left: 50, right: 10 })).toEqual({
      left: PANEL_LIMITS.left.min,
      right: PANEL_LIMITS.right.min,
      lib: PANEL_LIMITS.lib.def,
    })
  })

  it("resetPanel 在窄屏下也落在合法区间", () => {
    expect(resetPanel({ left: 500, right: 800, lib: 400 }, "left")).toEqual({ left: PANEL_LIMITS.left.def, right: 800, lib: 400 })
    expect(resetPanel({ left: 500, right: 800, lib: 400 }, "left", PANEL_MIN_FLOOR.left, 900)).toEqual({ left: PANEL_MIN_FLOOR.left, right: 800, lib: 400 })
  })
})
