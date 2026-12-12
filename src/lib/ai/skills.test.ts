import { describe, expect, it } from "vitest"
import { buildSkillBrief, loadSelected, MAX_SKILL_CHARS, SKILL_BY_ID, SKILLS, skillsOf } from "./skills"

describe("约束库目录", () => {
  it("jakub 的 14 个技能全在", () => {
    expect(skillsOf("jakub")).toHaveLength(14)
  })

  it("Hallmark 是 3 层 gate + 48 个主题", () => {
    const h = skillsOf("hallmark")
    expect(h).toHaveLength(51)
    expect(h.filter((s) => s.id.startsWith("hallmark/theme/"))).toHaveLength(48)
  })

  it("Open Design 的设计技能与设计系统都非空", () => {
    expect(skillsOf("odesign").length).toBeGreaterThanOrEqual(20)
    expect(skillsOf("system").length).toBeGreaterThanOrEqual(100)
  })

  it("id 唯一、名字非空、描述键非空", () => {
    expect(new Set(SKILLS.map((s) => s.id)).size).toBe(SKILLS.length)
    for (const s of SKILLS) {
      expect(s.name.trim(), s.id).not.toBe("")
      expect(s.descKey.trim(), s.id).not.toBe("")
      expect(s.brief.trim(), s.id).not.toBe("")
      expect(s.source.trim(), s.id).not.toBe("")
    }
  })

  it("每条 brief 都短于 200 字（约束不是文档）", () => {
    for (const s of SKILLS) expect(s.brief.length, s.id).toBeLessThan(200)
  })
})

describe("buildSkillBrief", () => {
  it("没勾选 = 空串（空串不进 system）", () => {
    expect(buildSkillBrief([])).toBe("")
  })

  it("★ 只注入勾选的：没选的那条一个字都不许出现", () => {
    const one = SKILL_BY_ID.get("jakub/better-ui")!
    const other = SKILL_BY_ID.get("hallmark/floor")!
    const text = buildSkillBrief([one.id])
    expect(text).toContain(one.brief)
    expect(text).not.toContain(other.brief)
  })

  it("★ 未知 id 被忽略（旧版本存下来的 id 不该让注入炸掉）", () => {
    const text = buildSkillBrief(["jakub/better-ui", "ghost/skill"])
    expect(text).toContain(SKILL_BY_ID.get("jakub/better-ui")!.brief)
    expect(text).not.toContain("ghost")
  })

  it("按组排序：hallmark 在 jakub 之前（三层 gate 要连着念）", () => {
    const text = buildSkillBrief(["jakub/better-ui", "hallmark/floor"])
    expect(text.indexOf("地板层")).toBeLessThan(text.indexOf("打磨表面"))
  })

  it("超过字符上限时截断并留一句说明", () => {
    const all = SKILLS.map((s) => s.id)
    const text = buildSkillBrief(all)
    expect(text.length).toBeLessThanOrEqual(MAX_SKILL_CHARS + 200)
    expect(text).toContain("未注入")
  })
})

describe("loadSelected", () => {
  it("损坏数据一律当空", () => {
    expect(loadSelected(null)).toEqual([])
    expect(loadSelected("{oops")).toEqual([])
    expect(loadSelected('"not-an-array"')).toEqual([])
  })

  it("过滤掉不存在的 id", () => {
    expect(loadSelected(JSON.stringify(["jakub/better-ui", "gone"]))).toEqual(["jakub/better-ui"])
  })
})
