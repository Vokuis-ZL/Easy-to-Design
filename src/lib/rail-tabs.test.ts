import { describe, expect, it } from "vitest"
import { FIRST_PINNED, RAIL_TABS, railTabOf } from "./rail-tabs"
import { LUCIDE_NAMES } from "../lucide/icons"

describe("rail · tab 表", () => {
  it("每个 tab 的图标都在 LUCIDE_NAMES 里（写错会渲染成空白且不报错）", () => {
    const missing = RAIL_TABS.filter((t) => !LUCIDE_NAMES.includes(t.icon)).map((t) => t.id + " → " + t.icon)
    expect(missing).toEqual([])
  })

  it("关于 tab 用 circle-help：这个子集里没有 info", () => {
    expect(LUCIDE_NAMES.includes("info")).toBe(false)
    expect(LUCIDE_NAMES.includes("circle-help")).toBe(true)
    expect(railTabOf("about")?.icon).toBe("circle-help")
  })

  it("id 与 labelKey 都唯一且非空", () => {
    const ids = RAIL_TABS.map((t) => t.id)
    const keys = RAIL_TABS.map((t) => t.labelKey)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(keys).size).toBe(keys.length)
    for (const t of RAIL_TABS) {
      expect(t.id.length).toBeGreaterThan(0)
      expect(t.labelKey.length).toBeGreaterThan(0)
    }
  })

  /**
   * pinned = 贴在侧边栏最底部的常驻项。
   *
   * 这条断言原来写的是「关于是**唯一** pinned 项」—— 设置面板接进来之后
   * pinned 变成两项（设置 → 关于），所以契约本身改了，这里跟着改成新契约：
   * **真正要守的不变式**是「pinned 项连续排在表尾，且关于永远在最底」，
   * 而不是「只有一项」。写成「唯一」会让以后再加一个常驻入口时又来改一次测试。
   */
  it("pinned 项连续排在表尾，关于永远是最底那一个", () => {
    const pinned = RAIL_TABS.filter((t) => t.pinned)
    expect(pinned.map((t) => t.id)).toEqual(["settings", "about"])
    // pinned 段必须与普通段相邻，中间不能夹一个非 pinned 项（否则底部分组会被劈开）
    expect(RAIL_TABS.slice(FIRST_PINNED)).toEqual(pinned)
    expect(RAIL_TABS[RAIL_TABS.length - 1].id).toBe("about")
  })

  it("设置项在关于的上方（用户要求的位置）", () => {
    expect(RAIL_TABS.findIndex((t) => t.id === "settings")).toBe(RAIL_TABS.findIndex((t) => t.id === "about") - 1)
    expect(railTabOf("settings")?.pinned).toBe(true)
  })

  it("未知 id 返回 null", () => {
    expect(railTabOf("nope")).toBeNull()
    expect(railTabOf("")).toBeNull()
  })
})