import { describe, expect, it } from "vitest"
import { diffDocs, diffSummary } from "./diff"
import { comp, doc, page } from "../test/factory"

describe("diff · 文档差异", () => {
  it("识别新增页面与组件", () => {
    const a = doc({ pages: [page({ id: "p1", name: "A", comps: [comp("button", { id: "c1" })] })] })
    const b = doc({
      pages: [
        page({ id: "p1", name: "A", comps: [comp("button", { id: "c1" }), comp("card", { id: "c2" })] }),
        page({ id: "p2", name: "B", comps: [comp("title", { id: "c3" })] }),
      ],
    })
    const d = diffDocs(a, b)
    expect(d.pagesAdded).toBe(1)
    expect(d.compsAdded).toBe(2)
    expect(d.compsRemoved).toBe(0)
    expect(diffSummary(d)).toContain("+1 页")
  })

  it("识别删除与修改", () => {
    const a = doc({ pages: [page({ id: "p1", name: "A", comps: [comp("button", { id: "c1" }), comp("card", { id: "c2" })] })] })
    const b = doc({ pages: [page({ id: "p1", name: "A2", comps: [comp("button", { id: "c1", x: 200 })] })] })
    const d = diffDocs(a, b)
    expect(d.compsRemoved).toBe(1)
    expect(d.compsChanged).toBe(1)
    expect(d.pagesChanged).toBe(1)
    expect(d.details[0].changed.length).toBe(1)
  })

  it("识别整页删除", () => {
    const a = doc({ pages: [page({ id: "p1", name: "A" }), page({ id: "p2", name: "B", comps: [comp("list", { id: "z" })] })] })
    const b = doc({ pages: [page({ id: "p1", name: "A" })] })
    const d = diffDocs(a, b)
    expect(d.pagesRemoved).toBe(1)
    expect(d.compsRemoved).toBe(1)
  })

  it("相同文档无差异", () => {
    const a = doc({ pages: [page({ id: "p1", comps: [comp("button", { id: "c1" })] })] })
    expect(diffSummary(diffDocs(a, a))).toBe("无差异")
  })
})
