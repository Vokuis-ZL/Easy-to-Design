import { describe, expect, it } from "vitest"
import {
  CONTAINER_KINDS,
  ICON_CAT_KEY,
  INTERACTIVE_KINDS,
  KIND_ALIASES,
  KIND_SPECS,
  PALETTE_GROUPS,
  PALETTE_SPECS,
  SPEC,
  axisOfKind,
  famOfKind,
  iconCatKey,
  matchesKind,
  specOf,
} from "./spec"
import { DICTS, LOCALES } from "./g11n"
import { ICON_CATS } from "../data"

/**
 * 第二批新增的 12 个 kind。
 * 这张清单同时是 `KIND_SPECS` 条目数、`types.ts` 的 PartKind、g11n 键的守卫基准 ——
 * 少登记一个，下面的断言会立刻指出是哪一个。
 */
const NEW_KINDS = [
  "dropdown", "image", "camera", "map",
  "linearbar", "circularbar", "loader",
  "tabbar", "avatargroup", "dividertext", "skeleton", "chipgroup",
] as const

describe("spec · 单一真相表", () => {
  it("条目数锁死：35 → 47（第二批 +12）", () => {
    expect(KIND_SPECS.length).toBe(47)
  })
  it("每个 kind 唯一，且字段完整", () => {
    const seen = new Set<string>()
    for (const s of KIND_SPECS) {
      expect(seen.has(s.kind), s.kind).toBe(false)
      seen.add(s.kind)
      expect(s.label.length).toBeGreaterThan(0)
      expect(s.labelKey).toBe("part." + s.kind)
      expect(s.w).toBeGreaterThan(0)
      expect(s.h).toBeGreaterThan(0)
      expect(s.semantics.tag.length).toBeGreaterThan(0)
      expect(s.semantics.role.length).toBeGreaterThan(0)
    }
  })

  it("调色板分组覆盖全部可插入组件且无重复", () => {
    const all = PALETTE_GROUPS.flatMap((g) => g.kinds)
    expect(new Set(all).size).toBe(all.length)
    expect(all.length).toBe(PALETTE_SPECS.length)
    expect(all).toContain("button")
    expect(all).toContain("list")
    expect(all).not.toContain("html")
  })

  it("相连族与轴来自 spec", () => {
    expect(famOfKind("button")).toBe("button")
    expect(famOfKind("primary")).toBe("button")
    expect(famOfKind("chip")).toBe("chip")
    expect(famOfKind("list")).toBe("list")
    expect(famOfKind("card")).toBe("")
    expect(axisOfKind("list")).toBe("y")
    expect(axisOfKind("button")).toBe("x")
  })

  it("specOf 对未知 kind 回退到安全默认", () => {
    const s = specOf("not-a-kind")
    expect(s.kind).toBe("not-a-kind")
    expect(s.semantics.role).toBe("group")
    expect(s.container).toBe(true)
  })

  it("容器与交互集合由 spec 派生", () => {
    expect(CONTAINER_KINDS).toContain("card")
    expect(CONTAINER_KINDS).toContain("dialog")
    expect(CONTAINER_KINDS).not.toContain("divider")
    expect(INTERACTIVE_KINDS).toContain("button")
    expect(INTERACTIVE_KINDS).not.toContain("title")
  })

  it("组件名称四语齐全（切语言后不再显示中文）", () => {
    for (const loc of LOCALES) {
      for (const s of PALETTE_SPECS) {
        const v = DICTS[loc][s.labelKey]
        expect(v, loc + " " + s.labelKey).toBeTruthy()
        expect(v, loc + " " + s.labelKey).not.toBe(s.labelKey)
      }
    }
  })

  it("有默认文案的组件四语齐全（无文案的如 switch/slider 跳过）", () => {
    for (const loc of LOCALES) {
      for (const s of PALETTE_SPECS) {
        if (!s.text) continue
        const v = DICTS[loc]["sample." + s.kind]
        expect(v, loc + " sample." + s.kind).toBeTruthy()
        expect(v, loc + " sample." + s.kind).not.toBe("sample." + s.kind)
      }
    }
  })

  it("图标分类中文名都有 g11n 键且四语齐全", () => {
    for (const c of ICON_CATS) {
      const key = iconCatKey(c)
      expect(key, c).not.toBe(c)
      expect(ICON_CAT_KEY[c], c).toBeTruthy()
      for (const loc of LOCALES) {
        const v = DICTS[loc][key]
        expect(v, loc + " " + key).toBeTruthy()
        expect(v, loc + " " + key).not.toBe(key)
      }
    }
  })

  it("别名检索命中中英文与拼音", () => {
    expect(matchesKind("button", "按钮")).toBe(true)
    expect(matchesKind("button", "btn")).toBe(true)
    expect(matchesKind("list", "列表")).toBe(true)
    expect(matchesKind("navbar", "bottom nav")).toBe(true)
    expect(matchesKind("button", "")).toBe(true)
    expect(matchesKind("button", "zzz")).toBe(false)
    expect(Object.keys(KIND_ALIASES).length).toBeGreaterThan(20)
  })
})

describe("spec · 第二批新增的 12 个 kind", () => {
  it("全部已登记，且字段完整（labelKey / 尺寸 / tag）", () => {
    for (const k of NEW_KINDS) {
      const s = specOf(k)
      expect(s.kind, k).toBe(k)
      expect(s.label.length, k).toBeGreaterThan(0)
      expect(s.labelKey, k).toBe("part." + k)
      expect(s.w, k).toBeGreaterThan(0)
      expect(s.h, k).toBeGreaterThan(0)
      expect(s.semantics.tag.length, k).toBeGreaterThan(0)
      expect(s.semantics.role.length, k).toBeGreaterThan(0)
    }
  })

  it("12 个都在 KIND_SPECS 里，且恰好是 35 → 47 的增量", () => {
    for (const k of NEW_KINDS) expect(KIND_SPECS.map((s) => s.kind)).toContain(k)
    expect(KIND_SPECS.length).toBe(35 + NEW_KINDS.length)
  })

  it("labelKey 与 kind 一一对应，不串号", () => {
    for (const k of NEW_KINDS) {
      const s = KIND_SPECS.find((x) => x.kind === k)!
      expect(s.labelKey).toBe("part." + k)
      expect(SPEC[k]).toBe(s)
    }
  })

  it("全部在组件调色板里可见（PALETTE_GROUPS 覆盖）", () => {
    const all = PALETTE_GROUPS.flatMap((g) => g.kinds)
    for (const k of NEW_KINDS) {
      expect(PALETTE_SPECS.map((s) => s.kind), k).toContain(k)
      expect(all, k).toContain(k)
    }
  })

  it("interactive 标注：只有真正可点的三个为 true", () => {
    for (const k of NEW_KINDS) {
      const on = specOf(k).semantics.interactive
      if (k === "dropdown" || k === "tabbar" || k === "chipgroup") expect(on, k).toBe(true)
      else expect(on, k).toBe(false)
    }
    // 明确点名：纯展示件绝不能被当成可交互
    for (const k of ["skeleton", "map", "loader"] as const) {
      expect(specOf(k).semantics.interactive, k).toBe(false)
      expect(INTERACTIVE_KINDS, k).not.toContain(k)
    }
  })

  it("container 只给真正容纳子组件的容器", () => {
    for (const k of NEW_KINDS) {
      const c = specOf(k).container
      if (k === "dropdown" || k === "tabbar" || k === "chipgroup" || k === "image" || k === "camera") expect(c, k).toBe(true)
      else expect(c, k).toBe(false)
    }
    expect(CONTAINER_KINDS).toContain("dropdown")
    expect(CONTAINER_KINDS).not.toContain("skeleton")
  })

  it("family / axis 表达同族联动，不新造取值", () => {
    expect(famOfKind("chipgroup")).toBe("chip")
    for (const k of NEW_KINDS) {
      expect(["button", "chip", "list", ""], k).toContain(specOf(k).family)
      expect(["x", "y"], k).toContain(axisOfKind(k))
    }
    // chipgroup 与 chip 同族、沿 x 轴并排
    expect(axisOfKind("chipgroup")).toBe("x")
    expect(axisOfKind("chip")).toBe("x")
  })

  it("别名检索：进度 / 骨架 / 下拉 都能命中", () => {
    expect(matchesKind("linearbar", "进度")).toBe(true)
    expect(matchesKind("circularbar", "进度")).toBe(true)
    expect(matchesKind("linearbar", "progress")).toBe(true)
    expect(matchesKind("circularbar", "progress")).toBe(true)
    expect(matchesKind("skeleton", "骨架")).toBe(true)
    expect(matchesKind("skeleton", "skeleton")).toBe(true)
    expect(matchesKind("loader", "loading")).toBe(true)
    expect(matchesKind("dropdown", "下拉")).toBe(true)
    expect(matchesKind("dropdown", "select")).toBe(true)
    expect(matchesKind("chipgroup", "筛选")).toBe(true)
    expect(matchesKind("camera", "相机")).toBe(true)
    expect(matchesKind("map", "地图")).toBe(true)
    // 不串味：骨架不该命中下拉，进度不该命中骨架
    expect(matchesKind("skeleton", "进度")).toBe(false)
    expect(matchesKind("dropdown", "骨架")).toBe(false)
  })

  it("四语词典键齐全（part.* 与有文案的 sample.*）", () => {
    for (const loc of LOCALES) {
      for (const k of NEW_KINDS) {
        const s = specOf(k)
        const v = DICTS[loc][s.labelKey]
        expect(v, loc + " " + s.labelKey).toBeTruthy()
        expect(v, loc + " " + s.labelKey).not.toBe(s.labelKey)
        if (s.text) {
          const sv = DICTS[loc]["sample." + k]
          expect(sv, loc + " sample." + k).toBeTruthy()
          expect(sv, loc + " sample." + k).not.toBe("sample." + k)
        }
      }
    }
  })
})
