import { describe, expect, it } from "vitest"
import type { CanvasComp, Doc, Page } from "../../types"
import { applyAudit, auditDoc, auditSummary } from "./audit"

function comp(over: Partial<CanvasComp> & Pick<CanvasComp, "id" | "kind">): CanvasComp {
  return {
    x: 16,
    y: 100,
    w: 100,
    h: 48,
    text: "hello",
    icon: "",
    src: "",
    variant: "filled",
    anim: "none",
    duration: 600,
    delay: 0,
    loop: false,
    radius: 8,
    link: "",
    back: false,
    gid: "",
    locked: false,
    note: "",
    on: true,
    htmlId: "",
    htmlCode: "",
    ...over,
  }
}

function page(comps: CanvasComp[], over: Partial<Page> = {}): Page {
  return {
    id: "p1",
    name: "首页",
    bg: "#FFFFFF",
    bgSize: "cover",
    bgCls: "",
    w: 412,
    h: 892,
    x: 0,
    y: 0,
    comps,
    swipeLeft: "",
    swipeRight: "",
    swipeUp: "",
    swipeDown: "",
    ...over,
  }
}

function doc(pages: Page[]): Doc {
  return {
    pages,
    activePage: pages[0]?.id ?? "",
    theme: "mui",
    device: "phone",
    selected: "",
    m3: { preset: "default", dark: false, contrast: "standard", shape: "round", font: "inter", emphasized: false, motion: "standard" },
  }
}


describe("auditDoc", () => {
  it("干净文档没有问题", () => {
    const d = doc([page([comp({ id: "c1", kind: "button", x: 16, y: 100, w: 120, h: 48 })])])
    expect(auditDoc(d)).toEqual([])
  })

  it("越界：报 error 并给出夹取后的坐标", () => {
    const d = doc([page([comp({ id: "c1", kind: "text", x: 400, y: 100, w: 100, h: 40 })])])
    const issues = auditDoc(d)
    const bounds = issues.find((i) => i.rule === "bounds")!
    expect(bounds.level).toBe("error")
    expect(bounds.patch).toMatchObject({ x: 312, w: 100 })
  })

  it("4dp 网格：坐标与尺寸都会被吸附", () => {
    const d = doc([page([comp({ id: "c1", kind: "text", x: 10, y: 101, w: 101, h: 41 })])])
    const grid = auditDoc(d).find((i) => i.rule === "grid")!
    expect(grid.patch).toMatchObject({ x: 12, y: 100, w: 100, h: 40 })
  })

  it("触控区：可点组件小于 48 才报，静态组件不报", () => {
    const d = doc([
      page([
        comp({ id: "b", kind: "button", x: 16, y: 100, w: 40, h: 40 }),
        comp({ id: "t", kind: "text", x: 200, y: 100, w: 40, h: 20 }),
      ]),
    ])
    const touch = auditDoc(d).filter((i) => i.rule === "touch")
    expect(touch).toHaveLength(1)
    expect(touch[0].compId).toBe("b")
    expect(touch[0].patch).toMatchObject({ w: 48, h: 48 })
  })

  it("圆角：中间值归到控件族 8", () => {
    const d = doc([page([comp({ id: "c1", kind: "card", radius: 14, x: 16, y: 100, w: 200, h: 120 })])])
    const r = auditDoc(d).find((i) => i.rule === "radius")!
    expect(r.patch).toMatchObject({ radius: 8 })
  })

  it("圆角：999（圆形）与 20–36（表面族）不报", () => {
    const d = doc([
      page([
        comp({ id: "a", kind: "avatar", radius: 999, x: 16, y: 100 }),
        comp({ id: "b", kind: "card", radius: 24, x: 16, y: 200, w: 200, h: 120 }),
      ]),
    ])
    expect(auditDoc(d).filter((i) => i.rule === "radius")).toHaveLength(0)
  })

  it("间距：同一列间隙不在体系内会被吸到最近的档位", () => {
    const d = doc([
      page([
        comp({ id: "a", kind: "text", x: 16, y: 100, w: 200, h: 40 }),
        comp({ id: "b", kind: "text", x: 16, y: 145, w: 200, h: 40 }), // gap = 5
      ]),
    ])
    const sp = auditDoc(d).find((i) => i.rule === "spacing")!
    expect(sp.compId).toBe("b")
    expect(sp.patch).toMatchObject({ y: 148 }) // 100 + 40 + 8
  })

  it("重叠：只报一次，且容器不算重叠", () => {
    const d = doc([
      page([
        comp({ id: "a", kind: "text", x: 16, y: 100, w: 200, h: 40 }),
        comp({ id: "b", kind: "button", x: 100, y: 110, w: 200, h: 40 }),
      ]),
    ])
    const ov = auditDoc(d).filter((i) => i.rule === "overlap")
    expect(ov).toHaveLength(1)
    expect(ov[0].level).toBe("error")

    const withBox = doc([
      page([
        comp({ id: "bg", kind: "box", x: 0, y: 0, w: 412, h: 400 }),
        comp({ id: "a", kind: "text", x: 16, y: 100, w: 200, h: 40 }),
      ]),
    ])
    expect(auditDoc(withBox).filter((i) => i.rule === "overlap")).toHaveLength(0)
  })

  it("文案：空的文字组件会报；超 80 字报另一条", () => {
    const d = doc([
      page([
        comp({ id: "a", kind: "text", text: "", x: 16, y: 100 }),
        comp({ id: "b", kind: "text", text: "字".repeat(90), x: 16, y: 200 }),
      ]),
    ])
    const text = auditDoc(d).filter((i) => i.rule === "text" || i.rule === "textLong")
    expect(text).toHaveLength(2)
    expect(text.find((i) => i.compId === "b")!.patch).toMatchObject({ text: "字".repeat(80) })
  })

  it("id 稳定：同一个问题重跑还是同一个 id", () => {
    const d = doc([page([comp({ id: "c1", kind: "text", x: 10, y: 100 })])])
    const a = auditDoc(d).map((i) => i.id)
    const b = auditDoc(d).map((i) => i.id)
    expect(a).toEqual(b)
  })

  it("严重度排序：error 在前", () => {
    const d = doc([page([comp({ id: "c1", kind: "text", x: 10, y: 100 })])])
    const levels = auditDoc(d).map((i) => i.level)
    const rank = { error: 0, warn: 1, info: 2 } as const
    for (let i = 1; i < levels.length; i++) {
      expect(rank[levels[i]]).toBeGreaterThanOrEqual(rank[levels[i - 1]])
    }
  })
})

describe("applyAudit", () => {
  it("只应用勾选的条目", () => {
    const d = doc([page([comp({ id: "c1", kind: "text", x: 10, y: 101 })])])
    const issues = auditDoc(d)
    const onlyGrid = issues.filter((i) => i.rule === "grid").map((i) => i.id)
    const out = applyAudit(d, issues, onlyGrid)
    const c = out.doc.pages[0].comps[0]
    expect(c.x).toBe(12)
    expect(c.y).toBe(100)
  })

  it("同一个组件的多条 patch 叠加（后写的字段覆盖先写的）", () => {
    const d = doc([page([comp({ id: "c1", kind: "text", x: 410, y: 100, w: 100, h: 40 })])])
    const issues = auditDoc(d)
    const ids = issues.map((i) => i.id)
    const out = applyAudit(d, issues, ids)
    const c = out.doc.pages[0].comps[0]
    expect(c.x + c.w).toBeLessThanOrEqual(412)
    expect(c.x % 4).toBe(0)
    expect(out.changed).toBe(1)
  })

  it("没勾任何条目 = 原样返回（同一个对象，不制造无意义的新 doc）", () => {
    const d = doc([page([comp({ id: "c1", kind: "text", x: 10 })])])
    const issues = auditDoc(d)
    const out = applyAudit(d, issues, [])
    expect(out.doc).toBe(d)
    expect(out.changed).toBe(0)
  })

  it("不改 activePage / selected（优化不该改变用户当前看的那屏）", () => {
    const d = doc([page([comp({ id: "c1", kind: "text", x: 10 })])])
    const issues = auditDoc(d)
    const out = applyAudit(d, issues, issues.map((i) => i.id))
    expect(out.doc.activePage).toBe(d.activePage)
    expect(out.doc.selected).toBe(d.selected)
  })
})

describe("auditSummary", () => {
  it("按级别计数", () => {
    const d = doc([page([comp({ id: "c1", kind: "text", x: 10, y: 100 })])])
    const s = auditSummary(auditDoc(d))
    expect(s.error + s.warn + s.info).toBeGreaterThan(0)
    expect(s.warn).toBeGreaterThanOrEqual(1)
  })
})
