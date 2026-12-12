import { describe, expect, it } from "vitest"
import { LUCIDE_NAMES } from "../lucide/icons"
import { TPLS } from "../templates"
import { TPL_ICON, TPL_ICON_FALLBACK, tplIcon, tplIconOf } from "./tplicon"

const NAMES = new Set(LUCIDE_NAMES)
const IDS = TPLS.map((t) => t.id)

describe("模板图标映射", () => {
  it("覆盖 TPLS 里的每一个 id（漏了就是卡片上一个空图标）", () => {
    const missing = IDS.filter((id) => !TPL_ICON[id])
    expect(missing).toEqual([])
  })

  it("没有多余的键：表里不能出现 TPLS 之外的 id（说明模板已删或拼错了）", () => {
    const extra = Object.keys(TPL_ICON).filter((id) => !IDS.includes(id))
    expect(extra).toEqual([])
  })

  it("每个图标名都真实存在于 Lucide 子集（防静默渲染成空白）", () => {
    const missing = Object.values(TPL_ICON).filter((n) => !NAMES.has(n))
    expect(missing).toEqual([])
  })

  it("兜底图标也真实存在（未登记的模板不能拿到空图标）", () => {
    expect(NAMES.has(TPL_ICON_FALLBACK)).toBe(true)
  })

  it("不同模板不复用同一图标，保证一眼能分辨", () => {
    const seen = new Map<string, string[]>()
    for (const t of TPLS) {
      const list = seen.get(tplIconOf(t.id)) || []
      list.push(t.id)
      seen.set(tplIconOf(t.id), list)
    }
    const shared = [...seen.entries()].filter(([, v]) => v.length > 1).map(([n, v]) => n + ":" + v.join(","))
    expect(shared).toEqual([])
  })

  it("tplIcon 接受模板对象或 id，且未登记的 id 回退到真实图标而非 undefined", () => {
    for (const t of TPLS) {
      expect(tplIcon(t)).toBe(TPL_ICON[t.id])
      expect(tplIcon(t.id)).toBe(TPL_ICON[t.id])
    }
    for (const bad of ["t-不存在", "", "T-LOGIN"]) {
      const got = tplIcon(bad)
      expect(got).toBe(TPL_ICON_FALLBACK)
      expect(NAMES.has(got)).toBe(true)
    }
    expect(tplIconOf("t-nope")).toBe("square-stack")
  })
})
