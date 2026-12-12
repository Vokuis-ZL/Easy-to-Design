import { describe, expect, it } from "vitest"
import { BRANDS } from "../brands"
import { BRAND_MARKS, brandMark, brandMarkOrFallback } from "./brand-marks"

const PATH_CMD = /[MLCQAZHVST]|-|\d/

describe("brand-marks", () => {
  it("每条记录的 path 合法：长度合理且含路径指令", () => {
    for (const [id, m] of Object.entries(BRAND_MARKS)) {
      expect(m.title.length, id).toBeGreaterThan(0)
      expect(m.d.length, id).toBeGreaterThan(20)
      expect(m.d.length, id).toBeLessThanOrEqual(4096)
      expect(PATH_CMD.test(m.d), id).toBe(true)
      expect(/^[Mm]/.test(m.d.trim()), id).toBe(true)
      expect(/[^0-9.\-\sA-Za-z]/.test(m.d), id).toBe(false)
    }
  })

  it("总体积有上界（单文件产物不撑大）", () => {
    const bytes = Object.values(BRAND_MARKS).reduce((n, m) => n + m.d.length, 0)
    expect(bytes).toBeLessThanOrEqual(300 * 1024)
  })

  it("键全部来自 brands.ts，无孤儿键", () => {
    const ids = new Set(BRANDS.map((b) => b.id))
    for (const id of Object.keys(BRAND_MARKS)) expect(ids.has(id), id).toBe(true)
  })

  it("brandMark 对未知 id 返回 null", () => {
    expect(brandMark("__nope__")).toBe(null)
    expect(brandMark("")).toBe(null)
  })

  it("brandMark 对已知 id 返回记录", () => {
    const got = BRANDS.find((b) => BRAND_MARKS[b.id])
    expect(got).toBeTruthy()
    expect(brandMark(got!.id)).toBe(BRAND_MARKS[got!.id])
  })

  it("兜底函数对 brands.ts 每个 id 都返回非空", () => {
    for (const b of BRANDS) {
      const m = brandMarkOrFallback(b.id, b.name)
      expect(m.title.length, b.id).toBeGreaterThan(0)
      expect(m.d.length, b.id).toBeGreaterThan(10)
      expect(PATH_CMD.test(m.d), b.id).toBe(true)
    }
  })

  it("兜底确定：同 id 恒等，不同 id 多样", () => {
    expect(brandMarkOrFallback("zz", "ZZ")).toEqual(brandMarkOrFallback("zz", "ZZ"))
    const shapes = new Set(BRANDS.map((b) => brandMarkOrFallback("missing-" + b.id, b.name).d))
    expect(shapes.size).toBeGreaterThan(3)
  })

  it("兜底在有官方标识时原样返回", () => {
    const b = BRANDS.find((x) => BRAND_MARKS[x.id])!
    expect(brandMarkOrFallback(b.id, "x")).toBe(BRAND_MARKS[b.id])
  })
})