import { describe, expect, it } from "vitest"
import { ANIM_GROUPS, GROUPED_ANIM_IDS } from "./anim"
import { ANIMS } from "../data"
import { DICTS, LOCALES } from "./g11n"

describe("anim · 动效分组", () => {
  it("分组覆盖全部动效且无重复", () => {
    const all = ANIMS.map((a) => a.id).sort()
    const grouped = [...GROUPED_ANIM_IDS].sort()
    expect(grouped).toEqual(all)
    expect(new Set(GROUPED_ANIM_IDS).size).toBe(GROUPED_ANIM_IDS.length)
  })

  it("分组键四语皆有翻译", () => {
    for (const l of LOCALES) {
      for (const g of ANIM_GROUPS) {
        const v = DICTS[l]["animGroup." + g.key]
        expect(v, l + " " + g.key).toBeTruthy()
        expect(v).not.toBe("animGroup." + g.key)
      }
    }
  })

  it("每个动效 id 四语皆有翻译", () => {
    for (const l of LOCALES) {
      for (const a of ANIMS) {
        const v = DICTS[l]["anim." + a.id]
        expect(v, l + " " + a.id).toBeTruthy()
        expect(v).not.toBe("anim." + a.id)
      }
    }
  })
})
