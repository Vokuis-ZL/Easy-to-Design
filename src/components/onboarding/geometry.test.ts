import { describe, expect, it } from "vitest"
import { flipOf, placeTip, TIP_H, TIP_W } from "./geometry"

const VW = 1440
const VH = 900

describe("placeTip · 放得下就放旁边", () => {
  it("右侧有空 → 放右边，尖角在左侧、对准目标中线", () => {
    const p = placeTip({ left: 0, top: 300, width: 48, height: 320 }, VW, VH)
    expect(p.side).toBe("right")
    expect(p.x).toBe(48 + 16)
    // 卡片垂直居中于目标：目标中线 460，卡片高 168 → 376
    expect(p.y).toBe(376)
    // 尖角对准目标中线：460 - 376 - 半个尖角(5)
    expect(p.caret).toBe(79)
  })

  it("右侧放不下 → 翻到左边", () => {
    const p = placeTip({ left: VW - 60, top: 300, width: 48, height: 320 }, VW, VH)
    expect(p.side).toBe("left")
    expect(p.x).toBe(VW - 60 - 16 - TIP_W)
  })

  it("两侧都放不下 → 放下面", () => {
    // 窄目标 + 视口只有 600 宽：左右都塞不进 320
    const p = placeTip({ left: 260, top: 200, width: 60, height: 100 }, 600, 900)
    expect(p.side).toBe("bottom")
    expect(p.y).toBe(300 + 16)
  })

  it("宽目标（画布）优先上下 —— 左右根本没有空位", () => {
    const p = placeTip({ left: 60, top: 40, width: 900, height: 500 }, VW, VH)
    expect(p.side).toBe("bottom")
  })

  it("★ 卡片永远不越界（小窗口里也不会跑到屏幕外）", () => {
    for (const box of [
      { left: 0, top: 0, width: 40, height: 40 },
      { left: 500, top: 860, width: 40, height: 40 },
      { left: 700, top: 0, width: 800, height: 900 },
    ]) {
      for (const [vw, vh] of [
        [1440, 900],
        [900, 600],
        [640, 480],
      ]) {
        const p = placeTip(box, vw, vh)
        expect(p.x).toBeGreaterThanOrEqual(12)
        expect(p.y).toBeGreaterThanOrEqual(12)
        expect(p.x + TIP_W).toBeLessThanOrEqual(Math.max(12 + TIP_W, vw - 12))
        expect(p.y + TIP_H).toBeLessThanOrEqual(Math.max(12 + TIP_H, vh - 12))
      }
    }
  })

  it("★ 贴顶的目标改放下面（否则卡片会压住标题栏里的工程名）", () => {
    const p = placeTip({ left: 12, top: 78, width: 48, height: 44 }, VW, VH)
    expect(p.side).toBe("bottom")
    expect(p.y).toBe(122 + 16)
  })

  it("贴底的目标改放上面", () => {
    const p = placeTip({ left: 12, top: VH - 60, width: 48, height: 40 }, VW, VH)
    expect(p.side).toBe("top")
  })

  it("尖角始终落在卡片内（不会贴在圆角上）", () => {
    const p = placeTip({ left: 0, top: 20, width: 48, height: 40 }, VW, VH)
    expect(p.caret).toBeGreaterThanOrEqual(18)
    expect(p.caret).toBeLessThanOrEqual(TIP_H - 18)
  })

  it("没有目标 → 居中", () => {
    const p = placeTip(null, VW, VH)
    expect(p.x).toBe(Math.round((VW - TIP_W) / 2))
    expect(p.y).toBe(Math.round((VH - TIP_H) / 2))
  })
})

describe("flipOf · 聚光换目标时的补偿量", () => {
  const PAD = 6

  it("同一块 → 增量为 0（不会白播一次动画）", () => {
    const b = { left: 100, top: 100, width: 200, height: 50 }
    expect(flipOf(b, b, PAD)).toEqual({ dx: 0, dy: 0, sx: 1, sy: 1 })
  })

  it("只移动不缩放", () => {
    const a = { left: 0, top: 100, width: 48, height: 300 }
    const b = { left: 400, top: 100, width: 48, height: 300 }
    expect(flipOf(a, b, PAD)).toEqual({ dx: -400, dy: 0, sx: 1, sy: 1 })
  })

  it("★ 补偿后的矩形正好等于旧矩形（这就是 FLIP 的定义）", () => {
    const a = { left: 10, top: 20, width: 100, height: 40 }
    const b = { left: 300, top: 500, width: 400, height: 200 }
    const f = flipOf(a, b, PAD)
    // 新矩形（含 padding）先平移再缩放，应回到旧矩形
    const nx = b.left - PAD + f.dx
    const ny = b.top - PAD + f.dy
    const nw = (b.width + PAD * 2) * f.sx
    const nh = (b.height + PAD * 2) * f.sy
    expect(nx).toBeCloseTo(a.left - PAD)
    expect(ny).toBeCloseTo(a.top - PAD)
    expect(nw).toBeCloseTo(a.width + PAD * 2)
    expect(nh).toBeCloseTo(a.height + PAD * 2)
  })

  it("零尺寸目标不会除出 Infinity", () => {
    const f = flipOf({ left: 0, top: 0, width: 0, height: 0 }, { left: 0, top: 0, width: 0, height: 0 }, PAD)
    expect(Number.isFinite(f.sx)).toBe(true)
    expect(Number.isFinite(f.sy)).toBe(true)
  })
})
