import { describe, expect, it } from "vitest"
import { ARCHETYPES } from "../../lib/web-tpl"
import { LUCIDE_NAMES } from "../../lucide/icons"
import {
  ALL_WEB_LANDINGS,
  ALL_WEB_ROWS,
  ALL_WEB_SITES,
  WEB_ARCHETYPE_ICON,
  archetypeOfWebId,
  webArchetypeIcon,
} from "./index"

describe("web 模板聚合出口", () => {
  //  刻意不写死套数。原来是 30/30/60，A 轮加 6 套专业长页后变 30/36/66，
  // 于是这条一起变红 —— 而新增模板是好事（同族陷阱见 AGENTS.md「模板接线」节）。
  // 这里守的是**聚合出口的守恒关系**：两个来源 + 一张合成表，数量必须对得上。
  // 合成表 `ALL_WEB_ROWS` 同时也是灵感库筛选与计数的事实来源，
  // 所以下面断言它等于两个来源之和，而不是某个字面量。
  it("合成表 = 站点 + 长页（三种形态都在聚合出口里，没漏接线）", () => {
    expect(ALL_WEB_ROWS).toHaveLength(ALL_WEB_SITES.length + ALL_WEB_LANDINGS.length)
    // 三者都要非空，否则「守恒」会因为一边是 0 而假通过
    expect(ALL_WEB_SITES.length).toBeGreaterThan(0)
    expect(ALL_WEB_LANDINGS.length).toBeGreaterThan(0)
    // 按形态切出来的行数必须与来源一致（筛选按 kind 走的就是这条）
    expect(ALL_WEB_ROWS.filter((r) => r.kind === "site")).toHaveLength(ALL_WEB_SITES.length)
    expect(ALL_WEB_ROWS.filter((r) => r.kind === "landing")).toHaveLength(ALL_WEB_LANDINGS.length)
  })

  it("id 唯一", () => {
    const ids = [...ALL_WEB_SITES.map((x) => x.id), ...ALL_WEB_LANDINGS.map((x) => x.id)]
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("每个原型恰好一套站点 + 一套长页", () => {
    for (const a of ARCHETYPES) {
      expect(ALL_WEB_SITES.filter((s) => archetypeOfWebId(s.id) === a.key)).toHaveLength(1)
      expect(ALL_WEB_LANDINGS.filter((l) => archetypeOfWebId(l.id) === a.key)).toHaveLength(1)
    }
  })

  it("★ 图标名全部真实存在（子集只有 467 个且被裁剪过）", () => {
    const missing = ARCHETYPES.map((a) => a.key + " → " + webArchetypeIcon(a.key))
      .filter((line) => {
        const icon = line.slice(line.indexOf("→") + 2)
        return !LUCIDE_NAMES.includes(icon)
      })
    expect(missing).toEqual([])
  })

  it("原型之间图标不重样（30 个原型 30 个不同图标）", () => {
    const icons = ARCHETYPES.map((a) => webArchetypeIcon(a.key))
    expect(new Set(icons).size).toBe(ARCHETYPES.length)
  })

  it("未知原型回落 layout-grid 而不是空", () => {
    expect(webArchetypeIcon("根本不存在")).toBe("layout-grid")
    expect(LUCIDE_NAMES).toContain("layout-grid")
  })

  it("30 个原型都配了图标，没有漏", () => {
    expect(Object.keys(WEB_ARCHETYPE_ICON).sort()).toEqual(ARCHETYPES.map((a) => a.key).sort())
  })

  it("60 行每行都带齐字段", () => {
    for (const r of ALL_WEB_ROWS) {
      expect(r.name.length).toBeGreaterThan(0)
      expect(r.desc.length).toBeGreaterThan(0)
      expect(r.styleNote.length).toBeGreaterThan(0)
      expect(["cn", "intl"]).toContain(r.region)
      expect(r.icon.length).toBeGreaterThan(0)
      if (r.kind === "site") expect(r.site).toBeDefined()
      else expect(r.landing).toBeDefined()
    }
  })

  it("archetypeOfWebId 能从两种 id 都反推出来", () => {
    expect(archetypeOfWebId("web-cn-b-finance-bank")).toBe("finance-bank")
    expect(archetypeOfWebId("web-cn-b-finance-bank-landing")).toBe("finance-bank")
    expect(archetypeOfWebId("web-intl-a-minimal-luxe")).toBe("minimal-luxe")
  })
})
