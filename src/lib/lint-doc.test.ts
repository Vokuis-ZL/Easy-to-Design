import { describe, expect, it } from "vitest"
import { docToLint, lintDocToDoc } from "./lint-doc"
import { autoPass, lintDoc } from "./lint"
import { comp, doc, page } from "../test/factory"

const sample = () =>
  doc({
    pages: [
      page({
        id: "p1",
        name: "首页",
        w: 412,
        h: 892,
        comps: [
          comp("button", { id: "a", text: "登录", x: 10, y: 20, w: 100, h: 48, link: "p2" }),
          comp("card", { id: "b", x: 16, y: 200, locked: true, gid: "g1" }),
          comp("text", { id: "c", text: "隐藏", hidden: true }),
        ],
      }),
      page({ id: "p2", name: "详情", x: 600, comps: [] }),
    ],
  })

describe("lint-doc · Doc → LintDoc", () => {
  it("投影屏幕尺寸与节点几何", () => {
    const ld = docToLint(sample())
    expect(ld.screens.length).toBe(2)
    expect(ld.screens[0].w).toBe(412)
    const a = ld.screens[0].nodes.find((n) => n.id === "a")!
    expect(a).toMatchObject({ kind: "button", x: 10, y: 20, w: 100, h: 48, linkTo: "p2" })
  })

  it("隐藏组件不参与自检", () => {
    const ld = docToLint(sample())
    expect(ld.screens[0].nodes.some((n) => n.id === "c")).toBe(false)
  })

  it("保留锁定与分组标记，空跳转归一为 undefined", () => {
    const ld = docToLint(sample())
    const b = ld.screens[0].nodes.find((n) => n.id === "b")!
    expect(b.locked).toBe(true)
    expect(b.group).toBe("g1")
    expect(b.linkTo).toBeUndefined()
  })
})

describe("lint-doc · LintDoc → Doc", () => {
  it("回写几何、并四舍五入取整", () => {
    const d = sample()
    const ld = docToLint(d)
    ld.screens[0].nodes = ld.screens[0].nodes.map((n) => (n.id === "a" ? { ...n, x: 33.4, y: 41.6, w: 120.2, h: 50.9 } : n))
    const out = lintDocToDoc(d, ld)
    const a = out.pages[0].comps.find((c) => c.id === "a")!
    expect(a).toMatchObject({ x: 33, y: 42, w: 120, h: 51 })
  })

  it("回写跳转；linkTo 为空串时清空跳转", () => {
    const d = sample()
    const ld = docToLint(d)
    ld.screens[0].nodes = ld.screens[0].nodes.map((n) => (n.id === "a" ? { ...n, linkTo: "" } : n))
    const out = lintDocToDoc(d, ld)
    expect(out.pages[0].comps.find((c) => c.id === "a")!.link).toBe("")
  })

  it("回写跳转；linkTo 为 undefined 时保持原 link 不变（只有空串才是清空）", () => {
    const d = sample()
    const ld = docToLint(d)
    ld.screens[0].nodes = ld.screens[0].nodes.map((n) => (n.id === "a" ? { ...n, linkTo: undefined } : n))
    const out = lintDocToDoc(d, ld)
    expect(out.pages[0].comps.find((c) => c.id === "a")!.link).toBe("p2")
  })

  it("unlink 往返：autoPass 修悬空跳转 → 回写 Doc 清空 link → 重新自检 error 消失", () => {
    const d = doc({
      pages: [
        page({ id: "p1", name: "首页", comps: [comp("button", { id: "a", text: "去详情", link: "ghost" })] }),
        page({ id: "p2", name: "详情", x: 600 }),
      ],
    })
    expect(lintDoc(docToLint(d)).some((i) => i.rule === "interaction" && i.severity === "error")).toBe(true)
    const res = autoPass(docToLint(d))
    expect(res.byRule.interaction).toBeGreaterThan(0)
    const out = lintDocToDoc(d, res.doc)
    expect(out.pages[0].comps.find((c) => c.id === "a")!.link).toBe("")
    expect(lintDoc(docToLint(out)).some((i) => i.rule === "interaction")).toBe(false)
  })

  it("未在 LintDoc 中出现的组件保持原样", () => {
    const d = sample()
    const ld = docToLint(d)
    ld.screens.forEach((s) => (s.nodes = s.nodes.filter((n) => n.id !== "c")))
    const out = lintDocToDoc(d, ld)
    const c = out.pages[0].comps.find((x) => x.id === "c")!
    expect(c.hidden).toBe(true)
    expect(c.text).toBe("隐藏")
  })

  it("尺寸被钳制为不小于 8，避免出现零尺寸", () => {
    const d = sample()
    const ld = docToLint(d)
    ld.screens[0].nodes = ld.screens[0].nodes.map((n) => (n.id === "a" ? { ...n, w: 0.2, h: -5 } : n))
    const out = lintDocToDoc(d, ld)
    const a = out.pages[0].comps.find((c) => c.id === "a")!
    expect(a.w).toBeGreaterThanOrEqual(8)
    expect(a.h).toBeGreaterThanOrEqual(8)
  })

  it("往返无损：未修改时位置尺寸一致", () => {
    const d = sample()
    const out = lintDocToDoc(d, docToLint(d))
    const before = d.pages[0].comps.find((c) => c.id === "b")!
    const after = out.pages[0].comps.find((c) => c.id === "b")!
    expect({ x: after.x, y: after.y, w: after.w, h: after.h }).toEqual({ x: before.x, y: before.y, w: before.w, h: before.h })
  })

  it("不改动原始文档（纯函数）", () => {
    const d = sample()
    const snapshot = JSON.stringify(d)
    lintDocToDoc(d, docToLint(d))
    expect(JSON.stringify(d)).toBe(snapshot)
  })
})
