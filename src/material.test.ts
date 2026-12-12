import { describe, expect, it } from "vitest"
import {
  GAP,
  GRID,
  JOIN_GAP_X,
  JOIN_GAP_Y,
  R_FULL,
  R_INNER,
  famOf,
  innerOf,
  magneticPull,
  onGrid,
  outerOf,
  runRadii,
  scaleR,
  variantStyle,
  PRESETS,
  DARK_PRESETS,
  DEFAULT_PRESET,
  darkPresetOf,
  lightKeyOfDark,
  type Palette,
} from "./material"

const PALETTE_KEYS: (keyof Palette)[] = [
  "primary",
  "onPrimary",
  "primaryContainer",
  "onPrimaryContainer",
  "secondaryContainer",
  "onSecondaryContainer",
  "tertiaryContainer",
  "onTertiaryContainer",
  "surface",
  "surfaceContainerLow",
  "surfaceContainer",
  "surfaceContainerHigh",
  "surfaceContainerHighest",
  "onSurface",
  "onSurfaceVariant",
  "outline",
  "outlineVariant",
  "inverseSurface",
  "inverseOnSurface",
  "error",
  "onError",
]
const HEX6 = /^#[0-9a-fA-F]{6}$/

/** 灰阶判定：r≈g≈b（容差 6/255）即为「无彩色」 */
function isGray(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return Math.max(r, g, b) - Math.min(r, g, b) <= 6
}

describe("PRESETS", () => {
  it("默认预设是第一项且有常量指向它", () => {
    expect(DEFAULT_PRESET).toBe(PRESETS[0].key)
  })

  it("每个预设字段集完整、每个字段都是合法 hex", () => {
    for (const pre of PRESETS) {
      expect(Object.keys(pre.p).sort(), `${pre.key} 字段集与 interface 不一致`).toEqual([...PALETTE_KEYS].sort())
      for (const k of PALETTE_KEYS) {
        expect(pre.p[k], `${pre.key}.${k} 缺失`).toBeTruthy()
        expect(String(pre.p[k]), `${pre.key}.${k} 不是 6 位 hex: ${pre.p[k]}`).toMatch(HEX6)
      }
    }
  })

  it("key 唯一、label 非空", () => {
    expect(new Set(PRESETS.map((p) => p.key)).size).toBe(PRESETS.length)
    for (const p of PRESETS) expect(p.label.length).toBeGreaterThan(0)
  })

  it("primary 互不相同（切预设必须真的换主色）", () => {
    const primaries = PRESETS.map((p) => p.p.primary)
    expect(new Set(primaries).size).toBe(primaries.length)
  })

  it("不能全都退回灰阶 —— 至少三个预设的主色是真彩色", () => {
    const colored = PRESETS.filter((p) => !isGray(p.p.primary))
    expect(colored.length, "预设主色几乎都是灰阶，切换看起来会「不管用」").toBeGreaterThanOrEqual(3)
    // 含蓝色：需求明确要求
    expect(colored.some((p) => {
      const n = parseInt(p.p.primary.slice(1), 16)
      return ((n >> 16) & 255) > ((n >> 8) & 255) && ((n >> 8) & 255) > (n & 255)
    })).toBe(true)
  })

  it("黑白派用户的 ink / graphite 必须保留", () => {
    for (const k of ["ink", "graphite"]) {
      expect(PRESETS.some((p) => p.key === k)).toBe(true)
    }
  })

  it("每个预设的 primary 与 onPrimary 对比度 ≥ 4.5:1", () => {
    for (const p of PRESETS) {
      const a = lin(p.p.primary)
      const b = lin(p.p.onPrimary)
      expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), `${p.key} 主色/前景对比不足`).toBeGreaterThanOrEqual(4.5)
    }
  })
})

/** sRGB → 相对亮度（WCAG 定义，测试里自带一份，不依赖运行环境） */
function lin(h: string): number {
  const n = parseInt(h.slice(1), 16)
  const [r, g, b] = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((c) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function ratio(a: string, b: string): number {
  const [x, y] = [lin(a), lin(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

describe("DARK_PRESETS（6 个预设的深色版）", () => {
  it("数量、key、label 都对，且深浅两套 key 互不重复", () => {
    expect(DARK_PRESETS.length).toBe(PRESETS.length)
    expect(DARK_PRESETS.map((d) => d.key)).toEqual(PRESETS.map((p) => p.key + "Dark"))
    for (const d of DARK_PRESETS) {
      expect(d.label.length, `${d.key} label 为空`).toBeGreaterThan(0)
      expect(lightKeyOfDark(d.key)).toBe(d.key.replace(/Dark$/, ""))
    }
    const all = [...PRESETS.map((p) => p.key), ...DARK_PRESETS.map((d) => d.key)]
    expect(new Set(all).size).toBe(all.length)
  })

  it("**不进 PRESETS**：深色是同一风格的另一种模式，不是第七种风格", () => {
    // PRESETS 是预设选择器的数据源，深色版混进去会多出 6 个假选项
    expect(PRESETS.some((p) => /Dark$/.test(p.key))).toBe(false)
    expect(PRESETS.some((p) => p.key === "signalDark")).toBe(false)
  })

  it("字段集与浅色版完全一致、每个字段都是合法 hex", () => {
    for (const pre of PRESETS) {
      const d = DARK_PRESETS.find((x) => x.key === pre.key + "Dark")!
      expect(Object.keys(d.p).sort(), `${d.key} 字段集与浅色版不一致`).toEqual(Object.keys(pre.p).sort())
      for (const k of PALETTE_KEYS) {
        expect(d.p[k], `${d.key}.${k} 缺失`).toBeTruthy()
        expect(String(d.p[k]), `${d.key}.${k} 不是 6 位 hex`).toMatch(HEX6)
      }
    }
  })

  it("深色版是确定性的（导出器要求同输入同输出）", () => {
    for (const d of DARK_PRESETS) expect(d.p).toEqual(darkPresetOf(d.key))
    for (const d of DARK_PRESETS) expect(d.p).toEqual(darkPresetOf(d.key.replace(/Dark$/, "")))
  })

  it("正文类对比度全部 ≥ 4.5:1、大字/描边类 ≥ 3:1", () => {
    for (const d of DARK_PRESETS) {
      for (const [fg, bg, min] of [
        ["onSurface", "surface", 4.5],
        ["onSurfaceVariant", "surface", 4.5],
        ["onPrimary", "primary", 4.5],
        ["onPrimaryContainer", "primaryContainer", 4.5],
        ["onSecondaryContainer", "secondaryContainer", 4.5],
        ["onTertiaryContainer", "tertiaryContainer", 4.5],
        ["onError", "error", 4.5],
        ["inverseOnSurface", "inverseSurface", 4.5],
        ["outline", "surface", 3],
        ["primary", "surface", 3],
      ] as [keyof Palette, keyof Palette, number][]) {
        expect(ratio(d.p[fg], d.p[bg]), `${d.key} ${fg}/${bg} = ${ratio(d.p[fg], d.p[bg]).toFixed(2)}:1`).toBeGreaterThanOrEqual(min)
      }
    }
  })

  it("深色 surface 显著暗于浅色 surface，且不是纯黑", () => {
    for (const pre of PRESETS) {
      const d = darkPresetOf(pre.key)
      expect(lin(d.surface), `${pre.key} 深色 surface 应显著暗于浅色`).toBeLessThan(lin(pre.p.surface) / 4)
      expect(lin(d.surface), `${pre.key} 深色 surface 不该是纯黑`).toBeGreaterThan(0)
      const n = parseInt(d.surface.slice(1), 16)
      expect((n & 255) - ((n >> 16) & 255), `${pre.key} 深色 surface 应带蓝相`).toBeGreaterThanOrEqual(4)
    }
  })

  it("黑白派预设 ink / graphite 在深色下依然无彩色", () => {
    for (const key of ["ink", "graphite"]) {
      const d = darkPresetOf(key)
      const n = parseInt(d.primary.slice(1), 16)
      const spread = Math.max((n >> 16) & 255, (n >> 8) & 255, n & 255) - Math.min((n >> 16) & 255, (n >> 8) & 255, n & 255)
      expect(spread, `${key} 深色主色被染色了`).toBeLessThanOrEqual(6)
    }
  })

  it("深色下容器阶梯单调抬升（不是亮度反转把阶梯倒过来）", () => {
    for (const d of DARK_PRESETS) {
      expect(lin(d.p.surfaceContainerLow)).toBeGreaterThan(lin(d.p.surface))
      expect(lin(d.p.surfaceContainer)).toBeGreaterThan(lin(d.p.surfaceContainerLow))
      expect(lin(d.p.surfaceContainerHigh)).toBeGreaterThan(lin(d.p.surfaceContainer))
      expect(lin(d.p.surfaceContainerHighest)).toBeGreaterThan(lin(d.p.surfaceContainerHigh))
    }
  })

  it("彩色预设的深色主色仍是彩色（切预设真的换色）", () => {
    const primaries = DARK_PRESETS.map((d) => d.p.primary)
    expect(new Set(primaries).size).toBe(primaries.length)
    for (const key of ["signal", "forest", "brick", "violet"]) {
      expect(isGray(darkPresetOf(key).primary), `${key} 深色主色不该塌成灰阶`).toBe(false)
    }
  })
})

const box = (id: string, kind: string, x: number, y: number, w = 100, h = 52) => ({ id, kind, x, y, w, h })

describe("scaleR / 圆角缩放", () => {
  it("rounded 保持原值", () => {
    expect(scaleR(16, "rounded")).toBe(16)
  })
  it("square 收缩到 35%", () => {
    expect(scaleR(20, "square")).toBe(7)
  })
  it("full 给胶囊 999（不再用 ×1.6 近似，旧值 16）", () => {
    expect(scaleR(10, "full")).toBe(999)
    expect(scaleR(28, "full")).toBe(999)
  })
  it("未知形状按 rounded 处理", () => {
    expect(scaleR(9, "xxx")).toBe(9)
  })
})

describe("outerOf / innerOf", () => {
  it("chip 使用更小的外圆角", () => {
    expect(outerOf("chip", "rounded")).toBe(16)
    expect(innerOf("chip", "rounded")).toBe(4)
  })
  it("按钮族使用 M3 大圆角与小内圆角", () => {
    expect(outerOf("button", "rounded")).toBe(R_FULL)
    expect(innerOf("button", "rounded")).toBe(R_INNER)
  })

  // 下面三条是补的覆盖缺口：`full` 档改成胶囊 999 之后，
  // 连接族的关节也会跟着变成 999，而原来只测了 `rounded`，这个后果没人盯。
  // 浏览器会把超过短边的 border-radius 按比例夹下去，所以任意尺寸都不溢出 ——
  // 但「连成一片的按钮组在 full 档下会不会散成一颗颗胶囊」是视觉决策，必须钉死。
  it("full 档：连接族关节也是胶囊 999", () => {
    for (const k of ["button", "primary", "ghost", "iconbtn", "chip"]) {
      expect(outerOf(k, "full")).toBe(999)
      expect(innerOf(k, "full")).toBe(999)
    }
  })
  it("square 档：内外圆角都收缩，且内圆角不大于外圆角", () => {
    for (const k of ["button", "chip"]) {
      const o = outerOf(k, "square")
      const i = innerOf(k, "square")
      expect(o).toBeLessThan(outerOf(k, "rounded"))
      expect(i).toBeLessThan(innerOf(k, "rounded"))
      expect(i).toBeLessThanOrEqual(o)
    }
  })
  it("三档单调：square ≤ rounded ≤ full", () => {
    for (const k of ["button", "chip"]) {
      expect(outerOf(k, "square")).toBeLessThanOrEqual(outerOf(k, "rounded"))
      expect(outerOf(k, "rounded")).toBeLessThanOrEqual(outerOf(k, "full"))
      expect(innerOf(k, "square")).toBeLessThanOrEqual(innerOf(k, "rounded"))
      expect(innerOf(k, "rounded")).toBeLessThanOrEqual(innerOf(k, "full"))
    }
  })
})

describe("famOf / 连接族判定", () => {
  it("按钮族沿 x 轴", () => {
    for (const k of ["button", "primary", "ghost", "iconbtn"]) {
      expect(famOf(k)).toEqual({ fam: "button", axis: "x" })
    }
  })
  it("chip 沿 x 轴", () => {
    expect(famOf("chip")).toEqual({ fam: "chip", axis: "x" })
  })
  it("list 沿 y 轴", () => {
    expect(famOf("list")).toEqual({ fam: "list", axis: "y" })
  })
  it("其余无连接族", () => {
    expect(famOf("card").fam).toBe("")
    expect(famOf("appbar").fam).toBe("")
  })
})

describe("variantStyle", () => {
  const p = PRESETS[0].p
  it("filled 用主色 + 反色", () => {
    expect(variantStyle("filled", p)).toEqual({ background: p.primary, color: p.onPrimary, border: "none" })
  })
  it("tonal 用 secondaryContainer", () => {
    expect(variantStyle("tonal", p).background).toBe(p.secondaryContainer)
  })
  it("outlined 是透明底 + 描边", () => {
    const s = variantStyle("outlined", p)
    expect(s.background).toBe("transparent")
    expect(s.border).toContain(p.outline)
  })
  it("text 是透明底 + 无描边", () => {
    const s = variantStyle("text", p)
    expect(s.background).toBe("transparent")
    expect(s.border).toBe("none")
  })
  it("未知变体退化为 filled", () => {
    expect(variantStyle("zzz", p).background).toBe(p.primary)
  })
})

describe("runRadii / 相连组件圆角融合", () => {
  it("无连接族时不产生融合", () => {
    const m = runRadii([box("a", "card", 0, 0), box("b", "card", 0, 100)], "rounded")
    expect(m.size).toBe(0)
  })

  it("单个元素不构成 run", () => {
    const m = runRadii([box("a", "button", 0, 0)], "rounded")
    expect(m.has("a")).toBe(false)
  })

  it("两个水平相接按钮：首尾大圆角、内侧小圆角", () => {
    const a = box("a", "button", 0, 0, 100, 52)
    const b = box("b", "button", 100 + GAP, 0, 100, 52)
    const m = runRadii([a, b], "rounded")
    expect(m.get("a")).toEqual({ tl: R_FULL, bl: R_FULL, tr: R_INNER, br: R_INNER })
    expect(m.get("b")).toEqual({ tl: R_INNER, bl: R_INNER, tr: R_FULL, br: R_FULL })
  })

  it("三个连续按钮：中间完全内圆角", () => {
    const xs = [0, 103, 206]
    const m = runRadii(
      xs.map((x, i) => box("c" + i, "button", x, 0, 100, 52)),
      "rounded",
    )
    expect(m.get("c1")).toEqual({ tl: R_INNER, bl: R_INNER, tr: R_INNER, br: R_INNER })
  })

  it("间距超过 JOIN_GAP_X 则不融合", () => {
    const a = box("a", "button", 0, 0, 100, 52)
    const b = box("b", "button", 100 + JOIN_GAP_X + 20, 0, 100, 52)
    const m = runRadii([a, b], "rounded")
    expect(m.size).toBe(0)
  })

  it("纵向重叠度不足（<50%）不融合", () => {
    const a = box("a", "button", 0, 0, 100, 52)
    const b = box("b", "button", 103, 40, 100, 52)
    const m = runRadii([a, b], "rounded")
    expect(m.size).toBe(0)
  })

  it("list 族沿 y 轴融合，纵向首尾大圆角", () => {
    const a = box("a", "list", 0, 0, 300, 64)
    const b = box("b", "list", 0, 64 + GAP, 300, 64)
    const m = runRadii([a, b], "rounded")
    expect(m.get("a")).toEqual({ tl: R_FULL, tr: R_FULL, bl: R_INNER, br: R_INNER })
    expect(m.get("b")).toEqual({ tl: R_INNER, tr: R_INNER, bl: R_FULL, br: R_FULL })
  })

  it("不同连接族不会互相融合", () => {
    const a = box("a", "button", 0, 0, 100, 52)
    const b = box("b", "chip", 103, 0, 100, 52)
    expect(runRadii([a, b], "rounded").size).toBe(0)
  })

  it("纵向间距超过 JOIN_GAP_Y 不融合", () => {
    const a = box("a", "list", 0, 0, 300, 64)
    const b = box("b", "list", 0, 64 + JOIN_GAP_Y + 20, 300, 64)
    expect(runRadii([a, b], "rounded").size).toBe(0)
  })

  it("传入 corner 时统一使用该外圆角，内圆角取其 30%", () => {
    const a = box("a", "button", 0, 0, 100, 52)
    const b = box("b", "button", 103, 0, 100, 52)
    const m = runRadii([a, b], "rounded", 20)
    expect(m.get("a")!.tl).toBe(20)
    expect(m.get("a")!.tr).toBe(6)
  })

  it("corner 过小时内圆角保底为 4", () => {
    const a = box("a", "button", 0, 0, 100, 52)
    const b = box("b", "button", 103, 0, 100, 52)
    const m = runRadii([a, b], "rounded", 5)
    expect(m.get("a")!.tr).toBe(4)
  })

  it("square 形状下按比例收紧", () => {
    const a = box("a", "button", 0, 0, 100, 52)
    const b = box("b", "button", 103, 0, 100, 52)
    const m = runRadii([a, b], "square")
    expect(m.get("a")!.tl).toBe(scaleR(R_FULL, "square"))
  })
})

describe("onGrid", () => {
  it("对齐到 4dp 网格（以 origin 为基准）", () => {
    expect(GRID).toBe(4)
    expect(onGrid(0, 0)).toBe(0)
    expect(onGrid(1, 0)).toBe(0)
    expect(onGrid(2, 0)).toBe(4)
    expect(onGrid(6, 0)).toBe(8)
  })
  it("origin 偏移时相对量仍对齐网格", () => {
    expect(onGrid(103, 100)).toBe(104)
    expect(onGrid(101, 100)).toBe(100)
  })
})

describe("magneticPull / 磁吸", () => {
  it("无连接族时零吸引", () => {
    const r = magneticPull({ x: 0, y: 0, w: 100, h: 52 }, [{ x: 103, y: 0, w: 100, h: 52 }], "", "x")
    expect(r).toEqual({ x: 0, y: 0, pull: 0 })
  })

  it("无其他元素时零吸引", () => {
    const r = magneticPull({ x: 0, y: 0, w: 100, h: 52 }, [], "button", "x")
    expect(r.pull).toBe(0)
  })

  it("进入吸附场时被拉向贴合位（右侧槽）", () => {
    const r = magneticPull({ x: 106, y: 0, w: 100, h: 52 }, [{ x: 0, y: 0, w: 100, h: 52 }], "button", "x")
    expect(r.pull).toBeGreaterThan(0.75)
    expect(r.x).toBe(103)
    expect(r.y).toBe(0)
  })

  it("极远时不被吸引", () => {
    const r = magneticPull({ x: 2000, y: 2000, w: 100, h: 52 }, [{ x: 0, y: 0, w: 100, h: 52 }], "button", "x")
    expect(r.pull).toBe(0)
    expect(r.x).toBe(2000)
  })

  it("吸引强度随距离单调递减", () => {
    const others = [{ x: 0, y: 0, w: 100, h: 52 }]
    const near = magneticPull({ x: 104, y: 0, w: 100, h: 52 }, others, "button", "x").pull
    const far = magneticPull({ x: 118, y: 0, w: 100, h: 52 }, others, "button", "x").pull
    expect(near).toBeGreaterThan(far)
  })

  it("y 轴族从上方吸附", () => {
    const r = magneticPull({ x: 0, y: 60, w: 300, h: 64 }, [{ x: 0, y: 0, w: 300, h: 64 }], "list", "y")
    expect(r.pull).toBeGreaterThan(0)
    expect(r.y).toBeGreaterThan(60)
    expect(r.y).toBeLessThanOrEqual(67)
  })

  it("对侧（左槽）也能吸附", () => {
    const r = magneticPull({ x: -106, y: 0, w: 100, h: 52 }, [{ x: 0, y: 0, w: 100, h: 52 }], "button", "x")
    expect(r.pull).toBeGreaterThan(0.5)
    expect(r.x).toBe(-103)
  })
})
