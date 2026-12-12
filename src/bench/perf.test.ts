import { describe, expect, it } from "vitest"
import { famOf, magneticPull, runRadii, PHONE_W } from "../material"
import { carryPage, clone, mkComp } from "../store/persist"
import { comp, doc, page } from "../test/factory"

const N = 200

function bigComps(n = N) {
  return Array.from({ length: n }, (_, i) =>
    comp(i % 3 === 0 ? "button" : i % 3 === 1 ? "list" : "card", {
      id: "c" + i,
      x: ((i % 5) * (PHONE_W - 60)) / 5,
      y: Math.floor(i / 5) * 44,
      w: 120,
      h: 40,
    }),
  )
}

const boxes = (n = N) =>
  Array.from({ length: n }, (_, i) => ({ id: "c" + i, kind: i % 3 === 0 ? "button" : "card", x: ((i % 5) * (PHONE_W - 60)) / 5, y: Math.floor(i / 5) * 44, w: 120, h: 40 }))

function time(label: string, fn: () => void): number {
  const t0 = performance.now()
  fn()
  const ms = performance.now() - t0
  console.log(`  [bench] ${label.padEnd(34)} ${ms.toFixed(2)} ms`)
  return ms
}

describe("性能基线 / 200 组件场景", () => {
  it("runRadii 计算相连圆角", () => {
    const data = boxes()
    const ms = time("runRadii(200)", () => {
      runRadii(data, "rounded")
    })
    expect(ms).toBeLessThan(60)
  })

  it("magneticPull 单次吸附决策（对 200 个候选）", () => {
    const data = boxes()
    const first = data[0]
    const ms = time("magneticPull(1 vs 200)", () => {
      for (const o of data) magneticPull({ x: first.x + 3, y: first.y, w: first.w, h: first.h }, [o], "button", "x")
    })
    expect(ms).toBeLessThan(60)
  })

  it("carryPage 整页尺寸迁移", () => {
    const p = bigComps()
    const ms = time("carryPage(200)", () => {
      carryPage(page({ comps: p }), 1280, 800)
    })
    expect(ms).toBeLessThan(60)
  })

  it("文档深拷贝（5 页 × 200 组件）", () => {
    const pages = Array.from({ length: 5 }, (_, i) => page({ id: "p" + i, comps: bigComps() }))
    const d = doc({ pages })
    const ms = time("clone(1000 comps)", () => {
      clone(d)
    })
    expect(ms).toBeLessThan(200)
  })

  it("组件工厂批量创建", () => {
    const ms = time("mkComp × 200", () => {
      for (let i = 0; i < N; i++) mkComp("button", i, i, "")
    })
    expect(ms).toBeLessThan(60)
  })

  it("famOf 判定", () => {
    const ms = time("famOf × 2000", () => {
      for (let i = 0; i < 2000; i++) famOf("button")
    })
    expect(ms).toBeLessThan(30)
  })

  it("整轮交互模拟（吸附 + 圆角 + 迁移 + 快照拷贝）", () => {
    const p = bigComps()
    const pg = page({ comps: p })
    const d = doc({ pages: [pg] })
    const ms = time("full interaction cycle", () => {
      runRadii(boxes(), "rounded")
      carryPage(pg, 1280, 800)
      clone(d)
    })
    expect(ms).toBeLessThan(260)
  })
})
