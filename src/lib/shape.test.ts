import { describe, expect, it } from "vitest"
import {
  DEFAULT_SHAPE_TIER,
  PILL_RADIUS,
  SHAPE_TIERS,
  appliesToManualRadius,
  isShapeTier,
  shapeRadius,
  shapeRatio,
  shapeTier,
} from "./shape"

const KEYS = SHAPE_TIERS.map((t) => t.key)

describe("shape · 三档定义", () => {
  it("恰好三档，顺序为 方形 → 圆角 → 全圆", () => {
    expect(KEYS).toEqual(["square", "rounded", "full"])
  })

  it("每档都声明了 g11n 键，且三档的键互不重复", () => {
    for (const t of SHAPE_TIERS) {
      expect(t.labelKey.length, t.key + " 缺 labelKey").toBeGreaterThan(0)
      expect(t.descKey.length, t.key + " 缺 descKey").toBeGreaterThan(0)
    }
    expect(new Set(SHAPE_TIERS.map((t) => t.labelKey)).size).toBe(3)
    expect(new Set(SHAPE_TIERS.map((t) => t.descKey)).size).toBe(3)
  })

  it("labelKey 复用既有四语键，主 agent 只需补 descKey", () => {
    // 这些键在 zh/en/ja/ko 四份词典里都已存在（见 locales/*.ts 的 theme.shape* 段）
    expect(SHAPE_TIERS.map((t) => t.labelKey)).toEqual([
      "theme.shapeSquare",
      "theme.shapeRounded",
      "theme.shapeFull",
    ])
  })

  it("radius 单调：方形 ≤ 圆角 < 全圆（对一组基准值都成立）", () => {
    for (const base of [4, 8, 10, 16, 20, 28, 40, 100, 200]) {
      const sq = shapeRadius("square", base)
      const ro = shapeRadius("rounded", base)
      const fu = shapeRadius("full", base)
      expect(sq, `base=${base}`).toBeLessThanOrEqual(ro)
      expect(ro, `base=${base}`).toBeLessThan(fu)
    }
  })

  it("square 档仍是 ×0.35（与历史实现逐字节一致）", () => {
    expect(shapeRadius("square", 20)).toBe(7)
    expect(shapeRadius("square", 28)).toBe(10)
  })

  it("rounded 档原样返回", () => {
    expect(shapeRadius("rounded", 16)).toBe(16)
    expect(shapeRadius("rounded", 7)).toBe(7)
  })
})

describe("shape · full 档给胶囊", () => {
  it("对任意有限基准都给 999，不再是 ×1.6 的近似", () => {
    for (const base of [1, 4, 8, 10, 16, 20, 28, 40, 100, 200, 998]) {
      expect(shapeRadius("full", base), `base=${base}`).toBe(PILL_RADIUS)
    }
  })

  it("任务书点名的 shapeRadius(full, 200) = 999（不是 320）", () => {
    expect(shapeRadius("full", 200)).toBe(999)
  })

  it("PILL_RADIUS 就是 999，与 skins.ts 的胶囊哨兵同值", () => {
    expect(PILL_RADIUS).toBe(999)
  })
})

describe("shape · 哨兵值永不被破坏", () => {
  it("999 输入在三档下都返回 999（胶囊永不被形状档位改写）", () => {
    for (const key of KEYS) {
      expect(shapeRadius(key, 999), key).toBe(999)
    }
  })

  it("0 输入在三档下都返回 0（作者显式要方角）", () => {
    for (const key of KEYS) {
      expect(shapeRadius(key, 0), key).toBe(0)
    }
  })

  it("负数与非有限值归零，不产生 NaN / 负半径进 inline style", () => {
    for (const key of KEYS) {
      expect(shapeRadius(key, -5), key).toBe(0)
      expect(shapeRadius(key, Number.NaN), key).toBe(0)
      expect(shapeRadius(key, Number.POSITIVE_INFINITY), key).toBe(0)
    }
  })
})

describe("shape · 未知档位回落", () => {
  it("shapeTier 未知值回落到 rounded", () => {
    expect(shapeTier("xxx")).toBe("rounded")
    expect(shapeTier("")).toBe("rounded")
    expect(shapeTier("ROUNDED")).toBe("rounded")
    expect(DEFAULT_SHAPE_TIER).toBe("rounded")
  })

  it("shapeRatio 未知值回落到 1，且绝不抛错", () => {
    expect(() => shapeRatio("xxx")).not.toThrow()
    expect(shapeRatio("xxx")).toBe(shapeRatio("rounded"))
    expect(shapeRatio("xxx")).toBe(1)
    expect(shapeRatio("")).toBe(1)
  })

  it("shapeRadius 未知档位按 rounded 处理（老存档不许把画布搞崩）", () => {
    expect(shapeRadius("xxx", 9)).toBe(9)
    expect(shapeRadius("xxx", 20)).toBe(shapeRadius("rounded", 20))
    expect(shapeRadius("xxx", 999)).toBe(999)
    expect(shapeRadius("xxx", 0)).toBe(0)
  })

  it("isShapeTier 只认三档", () => {
    expect(isShapeTier("square")).toBe(true)
    expect(isShapeTier("rounded")).toBe(true)
    expect(isShapeTier("full")).toBe(true)
    expect(isShapeTier("xxx")).toBe(false)
    expect(isShapeTier("")).toBe(false)
  })
})

describe("shape · 手动圆角优先", () => {
  it("作者手动设过圆角时，形状档位不覆盖", () => {
    expect(appliesToManualRadius(true)).toBe(false)
  })

  it("没手动设过时，形状档位照常生效", () => {
    expect(appliesToManualRadius(false)).toBe(true)
  })

  it("文档级轴优先于组件级输入：手动设过的组件完全不受档位影响", () => {
    const manual = 12
    // 三档在手动圆角上统统不适用
    for (const key of KEYS) expect(appliesToManualRadius(true), key).toBe(false)
    // 反证：若没有这条语义，manual 会被下面两个值悄悄改掉
    expect(shapeRadius("full", manual)).not.toBe(manual)
    expect(shapeRadius("square", manual)).not.toBe(manual)
  })
})

describe("shape · 不对齐 4dp（有意决定）", () => {
  it("半径可以不是 4 的倍数 —— 圆角是曲线参数，不是布局尺寸", () => {
    // 旧实现锁定的值：0.35×20 = 7，7 % 4 = 3，从不在网格上
    expect(shapeRadius("square", 20) % 4).toBe(3)
    expect(shapeRadius("square", 4) % 4).toBe(1)
    expect(shapeRadius("square", 40) % 4).toBe(2)
  })

  it("不返回小数，避免 inline style 里出现 7.5px", () => {
    for (const key of KEYS) {
      for (const base of [1, 3, 7, 11, 13, 17, 23, 29, 31, 37]) {
        const v = shapeRadius(key, base)
        expect(Number.isInteger(v), `${key}/${base} => ${v}`).toBe(true)
      }
    }
  })
})
