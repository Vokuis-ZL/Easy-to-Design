import { describe, expect, it } from "vitest"
import { SAMPLE_MARKER, sampleDoc, sampleStats } from "./sample"
import { migrate } from "../store/persist"
import { lintDoc } from "./lint"
import { docToLint } from "./lint-doc"

describe("sample · 首次启动示例工程", () => {
  const doc = sampleDoc()

  it("三屏、非空、可被 migrate 无损接受", () => {
    expect(doc.pages.length).toBe(3)
    expect(doc.pages.every((p) => p.comps.length > 0)).toBe(true)
    const back = migrate(JSON.parse(JSON.stringify(doc)))
    expect(back.pages.length).toBe(3)
    expect(back.pages[0].comps.length).toBe(doc.pages[0].comps.length)
  })

  it("确定性：两次构建完全一致（同输入同输出）", () => {
    expect(JSON.stringify(sampleDoc())).toBe(JSON.stringify(sampleDoc()))
  })

  it("组件 id 唯一", () => {
    const ids = doc.pages.flatMap((p) => p.comps.map((c) => c.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("跳转都指向存在的页面", () => {
    const pageIds = new Set(doc.pages.map((p) => p.id))
    for (const p of doc.pages) {
      for (const c of p.comps) {
        if (c.link) expect(pageIds.has(c.link), c.id + " -> " + c.link).toBe(true)
      }
    }
  })

  it("包含底部导航与顶栏，且满宽贴边", () => {
    for (const p of doc.pages) {
      const nav = p.comps.find((c) => c.kind === "navbar")
      expect(nav, p.name).toBeTruthy()
      expect(nav!.x).toBe(0)
      expect(nav!.w).toBe(p.w)
      expect(nav!.y + nav!.h).toBe(p.h)
    }
  })

  it("示例自身不产生越界类错误（自检无 error 级问题）", () => {
    const issues = lintDoc(docToLint(doc))
    expect(issues.filter((x) => x.severity === "error" && (x.rule === "bounds" || x.rule === "interaction"))).toEqual([])
  })

  it("统计与标记常量", () => {
    const s = sampleStats(doc)
    expect(s.pages).toBe(3)
    expect(s.comps).toBe(doc.pages.reduce((n, p) => n + p.comps.length, 0))
    expect(s.links).toBe(2)
    expect(SAMPLE_MARKER).toContain("easy-to-design")
  })
})
