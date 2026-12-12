import { describe, expect, it } from "vitest"
import { LUCIDE_NAMES } from "../lucide/icons"
import { KIND_ICON, kindIcon } from "./kindicon"
import { KIND_SPECS } from "./spec"
import type { PartKind } from "../types"

const ALL_KINDS = KIND_SPECS.map((s) => s.kind) as PartKind[]

describe("组件图标映射", () => {
  it("覆盖 KIND_SPECS 里的每一个 kind（不能漏，否则列表里出现空图标）", () => {
    const missing = ALL_KINDS.filter((k) => !KIND_ICON[k])
    expect(missing).toEqual([])
  })

  it("没有多余的键：表里不能出现 KIND_SPECS 之外的 kind", () => {
    const extra = Object.keys(KIND_ICON).filter((k) => !ALL_KINDS.includes(k as PartKind))
    expect(extra).toEqual([])
  })

  it("每个图标名都真实存在于 Lucide 子集（防静默渲染成空白）", () => {
    const names = new Set(LUCIDE_NAMES)
    const missing = Object.values(KIND_ICON).filter((n) => !names.has(n))
    expect(missing).toEqual([])
  })

  it("未知 kind 兜底为 box，不返回 undefined", () => {
    expect(kindIcon("不存在的kind")).toBe("box")
    expect(kindIcon("")).toBe("box")
    expect(kindIcon("button")).toBe(KIND_ICON.button)
  })

  it("同一 kind 在调色板与图层拿到的是同一个图标（单一真相）", () => {
    for (const k of ALL_KINDS) expect(kindIcon(k)).toBe(KIND_ICON[k])
  })

  it("不同 kind 尽量不复用同一图标，便于一眼分辨", () => {
    const seen = new Map<string, PartKind[]>()
    for (const k of ALL_KINDS) {
      const list = seen.get(KIND_ICON[k]) || []
      list.push(k)
      seen.set(KIND_ICON[k], list)
    }
    // 允许少量复用（容器类语义本来就近），但不允许一个图标被 3 个以上 kind 共用
    const heavy = [...seen.entries()].filter(([, v]) => v.length >= 3).map(([n, v]) => n + ":" + v.join(","))
    expect(heavy).toEqual([])
  })
})