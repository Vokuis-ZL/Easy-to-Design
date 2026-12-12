import { describe, expect, it } from "vitest"
import { applyFixes, autoPass, bestInkFor, fixContrast, formatReport, lintCost, lintDoc, lintScore, summarize, type LintDoc, type LintNode } from "./lint"
import { contrastRatio } from "./color"

const node = (over: Partial<LintNode> = {}): LintNode => ({
  id: "n1",
  kind: "button",
  label: "按钮",
  x: 16,
  y: 16,
  w: 160,
  h: 52,
  ...over,
})

const screen = (nodes: LintNode[], over: Partial<{ id: string; name: string; w: number; h: number }> = {}) => ({
  id: "s1",
  name: "首页",
  w: 412,
  h: 892,
  nodes,
  ...over,
})

const rules = (doc: LintDoc) => lintDoc(doc).map((i) => i.rule)

describe("lint · 边界", () => {
  it("越界报错并可自动移回", () => {
    const doc = { screens: [screen([node({ x: 400, w: 160 })])] }
    const issues = lintDoc(doc)
    const hit = issues.find((i) => i.rule === "bounds")!
    expect(hit.severity).toBe("error")
    expect(hit.fix!.patch.x).toBe(412 - 160)
    expect(hit.fix!.patch.y).toBe(16)
  })

  it("负坐标同样被修正", () => {
    const issues = lintDoc({ screens: [screen([node({ x: -20, y: -8 })])] })
    const hit = issues.find((i) => i.rule === "bounds")!
    expect(hit.fix!.patch.x).toBe(0)
    expect(hit.fix!.patch.y).toBe(0)
  })

  it("完全在屏内不报边界问题", () => {
    expect(rules({ screens: [screen([node()])] })).not.toContain("bounds")
  })

  it("锁定组件被跳过", () => {
    expect(lintDoc({ screens: [screen([node({ x: 999, locked: true })])] }).some((i) => i.rule === "bounds")).toBe(false)
  })
})

describe("lint · 对比度", () => {
  it("对比度不足报错并给出替换前景色", () => {
    const issues = lintDoc({ screens: [screen([node({ bg: "#777777", fg: "#888888" })])] })
    const hit = issues.find((i) => i.rule === "contrast")!
    expect(hit.severity).toBe("error")
    expect(hit.fix!.patch.fg).toMatch(/^#(FFFFFF|111111)$/)
  })

  it("对比度达标不报错", () => {
    expect(rules({ screens: [screen([node({ bg: "#FFFFFF", fg: "#111111" })])] })).not.toContain("contrast")
  })

  it("缺少 bg 或 fg 时跳过", () => {
    expect(rules({ screens: [screen([node({ bg: "#777777" })])] })).not.toContain("contrast")
    expect(rules({ screens: [screen([node({ fg: "#888888" })])] })).not.toContain("contrast")
  })

  it("修正后的前景色确实达标", () => {
    const doc = { screens: [screen([node({ bg: "#777777", fg: "#888888" })])] }
    const fixed = applyFixes(doc, lintDoc(doc))
    expect(rules(fixed)).not.toContain("contrast")
  })

  it("中间灰背景下仅换前景色无法达标，必须同时调整背景", () => {
    const bg = "#777777"
    const fg = "#888888"
    expect(contrastRatio(bg, "#FFFFFF")).toBeLessThan(4.5)
    expect(contrastRatio(bg, "#111111")).toBeLessThan(4.5)
    const fix = fixContrast(bg, fg)!
    expect(fix.bg).toBeTruthy()
    expect(contrastRatio(fix.bg!, fix.fg)).toBeGreaterThanOrEqual(4.5)
  })

  it("修复结果永远满足 AA（全色域抽样）", () => {
    for (const bg of ["#000000", "#222222", "#555555", "#777777", "#999999", "#CCCCCC", "#FFFFFF", "#6750A4"]) {
      for (const fg of ["#111111", "#444444", "#888888", "#BBBBBB", "#FFFFFF"]) {
        const fix = fixContrast(bg, fg)
        if (!fix) continue
        expect(contrastRatio(fix.bg || bg, fix.fg), bg + "/" + fg).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it("已达标时不需要修复", () => {
    expect(fixContrast("#000000", "#FFFFFF")).toBeNull()
    expect(fixContrast("#FFFFFF", "#111111")).toBeNull()
  })

  it("bestInkFor 选出对比更高的一侧", () => {
    expect(bestInkFor("#000000")).toBe("#FFFFFF")
    expect(bestInkFor("#FFFFFF")).toBe("#111111")
  })
})

describe("lint · 触控尺寸", () => {
  it("可点击元素过小给出警告与放大建议", () => {
    const issues = lintDoc({ screens: [screen([node({ w: 32, h: 32 })])] })
    const hit = issues.find((i) => i.rule === "touch")!
    expect(hit.severity).toBe("warn")
    expect(hit.fix!.patch).toEqual({ w: 48, h: 48 })
  })

  it("达到 48dp 不报警", () => {
    expect(rules({ screens: [screen([node({ w: 48, h: 48 })])] })).not.toContain("touch")
  })

  it("非可点击元素不受此规则约束", () => {
    expect(rules({ screens: [screen([node({ kind: "text", w: 32, h: 32 })])] })).not.toContain("touch")
    expect(rules({ screens: [screen([node({ kind: "divider", w: 32, h: 8 })])] })).not.toContain("touch")
  })

  it("导航栏与顶栏被识别为可点击元素", () => {
    expect(rules({ screens: [screen([node({ kind: "navbar", w: 40, h: 40 })])] })).toContain("touch")
  })
})

describe("lint · 网格", () => {
  it("不在 4dp 网格上给出建议并可吸附", () => {
    const issues = lintDoc({ screens: [screen([node({ x: 17, y: 19 })])] })
    const hit = issues.find((i) => i.rule === "spacing")!
    expect(hit.fix!.patch).toEqual({ x: 16, y: 20, w: 160, h: 52 })
  })

  it("对齐网格不报", () => {
    expect(rules({ screens: [screen([node()])] })).not.toContain("spacing")
  })

  it("整体铺满类组件跳过网格检查", () => {
    expect(
      rules({ screens: [screen([node({ kind: "appbar", x: 0, y: 0, w: 411, h: 88 })])] }),
    ).not.toContain("spacing")
  })
})

describe("lint · 安全边距与对齐", () => {
  it("左边距偏小给出建议", () => {
    const issues = lintDoc({ screens: [screen([node({ x: 8 })])] })
    const hit = issues.find((i) => i.rule === "alignment" && i.message.includes("安全边距"))!
    expect(hit.fix!.patch.x).toBe(16)
  })

  it("左边缘接近但不相等时给出对齐建议（不要求两者重叠）", () => {
    const doc = { screens: [screen([node({ id: "a", x: 100, y: 0, w: 100, h: 40 }), node({ id: "b", x: 102, y: 400, w: 100, h: 40 })])] }
    const issues = lintDoc(doc)
    expect(issues.some((i) => i.rule === "alignment" && i.message.includes("左边缘"))).toBe(true)
    expect(issues.some((i) => i.rule === "overlap")).toBe(false)
  })

  it("顶边缘接近但不相等时给出对齐建议", () => {
    const doc = { screens: [screen([node({ id: "a", x: 16, y: 300, w: 100, h: 40 }), node({ id: "b", x: 300, y: 302, w: 100, h: 40 })])] }
    expect(lintDoc(doc).some((i) => i.rule === "alignment" && i.message.includes("顶边缘"))).toBe(true)
  })

  it("完全对齐时不报对齐问题", () => {
    const doc = { screens: [screen([node({ id: "a", x: 16, y: 100, w: 100, h: 40 }), node({ id: "b", x: 16, y: 200, w: 100, h: 40 })])] }
    expect(lintDoc(doc).some((i) => i.rule === "alignment")).toBe(false)
  })
})

describe("lint · 交互目标", () => {
  it("跳转目标不存在时报错并建议解除", () => {
    const doc = { screens: [screen([node({ linkTo: "ghost" })])] }
    const hit = lintDoc(doc).find((i) => i.rule === "interaction")!
    expect(hit.severity).toBe("error")
    expect(hit.fix!.patch).toEqual({ linkTo: "" })
  })

  it("跳转目标存在时不报错", () => {
    const doc: LintDoc = {
      screens: [screen([node({ linkTo: "s2" })]), screen([], { id: "s2", name: "详情" })],
    }
    expect(rules(doc)).not.toContain("interaction")
  })

  it("解除后不再报错", () => {
    const doc = { screens: [screen([node({ linkTo: "ghost" })])] }
    const fixed = applyFixes(doc, lintDoc(doc))
    expect(rules(fixed)).not.toContain("interaction")
    // 空串是「清空跳转」的回写信号（lint-doc 据此把 link 写回 ""），不再 delete 成 undefined
    expect(fixed.screens[0].nodes[0].linkTo).toBe("")
  })

  it("unlink 修复经回写后确实清空 Doc 中的 link，重新自检该 error 消失", () => {
    const ld: LintDoc = { screens: [screen([node({ linkTo: "ghost" })])] }
    const res = autoPass(ld)
    expect(res.byRule.interaction).toBeGreaterThan(0)
    expect(res.doc.screens[0].nodes[0].linkTo).toBe("")
    expect(res.after.errors).toBe(0)
  })
})

describe("lint · 重叠", () => {
  it("大幅重叠给出警告", () => {
    const doc = {
      screens: [
        screen([node({ id: "a", x: 16, y: 100, w: 200, h: 100 }), node({ id: "b", x: 26, y: 110, w: 200, h: 100 })]),
      ],
    }
    expect(lintDoc(doc).some((i) => i.rule === "overlap")).toBe(true)
  })

  it("容器类组件与内容重叠不算问题", () => {
    const doc = {
      screens: [
        screen([node({ id: "a", kind: "box", x: 16, y: 100, w: 300, h: 200 }), node({ id: "b", x: 40, y: 120, w: 200, h: 60 })]),
      ],
    }
    expect(lintDoc(doc).some((i) => i.rule === "overlap")).toBe(false)
  })

  it("同一编组内的重叠被忽略", () => {
    const doc = {
      screens: [
        screen([
          node({ id: "a", x: 16, y: 100, w: 200, h: 100, group: "g" }),
          node({ id: "b", x: 26, y: 110, w: 200, h: 100, group: "g" }),
        ]),
      ],
    }
    expect(lintDoc(doc).some((i) => i.rule === "overlap")).toBe(false)
  })

  it("轻微重叠不报", () => {
    const doc = {
      screens: [
        screen([node({ id: "a", x: 16, y: 100, w: 200, h: 100 }), node({ id: "b", x: 216, y: 100, w: 200, h: 100 })]),
      ],
    }
    expect(lintDoc(doc).some((i) => i.rule === "overlap")).toBe(false)
  })

  it("重叠会给出修复方案：把后一个组件挪到刚好不重叠", () => {
    const doc = {
      screens: [
        screen([node({ id: "a", x: 16, y: 100, w: 200, h: 100 }), node({ id: "b", x: 26, y: 110, w: 200, h: 100 })]),
      ],
    }
    const issue = lintDoc(doc).find((i) => i.rule === "overlap")
    expect(issue?.fix).toBeTruthy()
    const next = applyFixes(doc, [issue!])
    const b = next.screens[0].nodes.find((n) => n.id === "b")!
    const a = next.screens[0].nodes.find((n) => n.id === "a")!
    // 完全分离，且仍留在屏幕内
    expect(b.y >= a.y + a.h || b.y + b.h <= a.y || b.x >= a.x + a.w || b.x + b.w <= a.x).toBe(true)
    expect(b.x).toBeGreaterThanOrEqual(0)
    expect(b.y).toBeGreaterThanOrEqual(0)
    expect(b.x + b.w).toBeLessThanOrEqual(412)
    expect(b.y + b.h).toBeLessThanOrEqual(892)
  })

  it("挪不开时不给修复方案（保留问题交给人工）", () => {
    // 屏幕只有 200 高，两个 200 高的组件重叠 → 上下都放不下
    const doc = {
      screens: [
        screen([node({ id: "a", x: 0, y: 0, w: 200, h: 200 }), node({ id: "b", x: 0, y: 100, w: 200, h: 200 })], {
          w: 200,
          h: 200,
        }),
      ],
    }
    const issue = lintDoc(doc).find((i) => i.rule === "overlap")
    expect(issue).toBeTruthy()
    expect(issue?.fix).toBeFalsy()
  })
})

describe("lint · 规模保护", () => {
  it("组件数超过阈值时跳过两两比较，只保留单体检查", () => {
    const nodes = Array.from({ length: 320 }, (_, i) =>
      node({ id: "n" + i, x: (i % 10) * 40, y: Math.floor(i / 10) * 44, w: 40, h: 40 }),
    )
    const issues = lintDoc({ screens: [screen(nodes)] })
    expect(issues.some((i) => i.rule === "overlap")).toBe(false)
    expect(issues.some((i) => i.rule === "alignment" && i.message.includes("边缘"))).toBe(false)
    expect(issues.length).toBeGreaterThan(0)
  })
})

describe("lint · 汇总与格式", () => {
  it("统计各严重级别与规则", () => {
    const doc = { screens: [screen([node({ x: 999, w: 160, h: 20 })])] }
    const stats = summarize(lintDoc(doc))
    expect(stats.total).toBeGreaterThan(0)
    expect(stats.errors).toBeGreaterThan(0)
    expect(stats.byRule.bounds).toBeGreaterThan(0)
    expect(stats.fixable).toBeGreaterThan(0)
  })

  it("报告文本可读且截断", () => {
    const nodes = Array.from({ length: 30 }, (_, i) => node({ id: "n" + i, x: 1, y: 1 }))
    const report = formatReport(lintDoc({ screens: [screen(nodes)] }), 5)
    expect(report).toContain("共 ")
    expect(report).toContain("其余")
    expect(report.split("\n").length).toBeLessThanOrEqual(8)
  })
})

describe("lint · 自动修复闭环", () => {
  it("可把错误清零", () => {
    const doc: LintDoc = {
      screens: [
        screen([
          node({ id: "a", x: 400, w: 160, h: 60, bg: "#777777", fg: "#888888", linkTo: "ghost" }),
          node({ id: "b", x: 17, y: 19, w: 33, h: 33, kind: "primary" }),
        ]),
      ],
    }
    const before = summarize(lintDoc(doc))
    expect(before.errors).toBeGreaterThan(0)
    const result = autoPass(doc)
    expect(result.after.errors).toBe(0)
    expect(result.rounds).toBeGreaterThan(0)
    expect(result.before.errors).toBe(before.errors)
  })

  it("已达标文档直接返回，不做改动", () => {
    const doc: LintDoc = {
      screens: [screen([node({ id: "a", x: 16, y: 100, w: 160, h: 52 }), node({ id: "b", x: 16, y: 200, w: 160, h: 52 })])],
    }
    const result = autoPass(doc)
    expect(result.rounds).toBe(0)
    expect(result.doc).toEqual(doc)
  })

  it("重叠类问题现在也能自动修复（原先无解）", () => {
    const doc: LintDoc = {
      screens: [
        screen([node({ id: "a", x: 16, y: 100, w: 200, h: 100 }), node({ id: "b", x: 26, y: 110, w: 200, h: 100 })]),
      ],
    }
    const result = autoPass(doc)
    expect(result.rounds).toBeGreaterThan(0)
    expect(result.byRule.overlap).toBeGreaterThan(0)
    expect(result.remaining).toBe(0)
  })

  it("无任何可修项时不进入循环", () => {
    // 两个同编组、且都在 4dp 网格上的组件：编组规则忽略其重叠 → 零问题、零可修项
    const doc: LintDoc = {
      screens: [
        screen([
          node({ id: "a", x: 16, y: 100, w: 200, h: 100, group: "g" }),
          node({ id: "b", x: 24, y: 108, w: 200, h: 100, group: "g" }),
        ]),
      ],
    }
    expect(lintDoc(doc).length).toBe(0)
    expect(autoPass(doc).rounds).toBe(0)
    expect(autoPass(doc).applied).toBe(0)
  })

  it("会连 info 级布局问题（网格/对齐）一起修掉", () => {
    // x=13 → 既偏离 4dp 网格（spacing）又落在 16dp 安全边距内（alignment），两条都是 info 级
    const doc: LintDoc = { screens: [screen([node({ id: "a", x: 13, y: 19, w: 33, h: 33, kind: "card" })])] }
    const before = summarize(lintDoc(doc))
    expect(before.infos).toBe(2)
    const result = autoPass(doc)
    expect(result.byRule.spacing).toBeGreaterThan(0)
    expect(result.byRule.alignment).toBeGreaterThan(0)
    expect(result.after.infos).toBe(0)
    expect(result.doc.screens[0].nodes[0].x).toBe(16)
  })

  it("修复只会让代价下降，不会越修越糟", () => {
    const doc: LintDoc = {
      screens: [
        screen([
          node({ id: "a", x: 400, y: 0, w: 200, h: 60 }),
          node({ id: "b", x: 380, y: 20, w: 200, h: 60, kind: "button" }),
          node({ id: "c", x: 17, y: 19, w: 33, h: 33, kind: "card" }),
        ]),
      ],
    }
    const result = autoPass(doc)
    expect(lintCost(result.after)).toBeLessThan(lintCost(result.before))
    expect(lintScore(result.after)).toBeGreaterThanOrEqual(lintScore(result.before))
  })

  it("报告每条规则修了多少处，并对同一节点去重", () => {
    const doc: LintDoc = { screens: [screen([node({ id: "a", x: 17, y: 19, w: 33, h: 33, kind: "card" })])] }
    const result = autoPass(doc)
    const sum = Object.values(result.byRule).reduce((a, b) => a + b, 0)
    expect(sum).toBe(result.applied)
  })

  it("remaining 统计自动修不了、需要人工判断的项", () => {
    const doc: LintDoc = {
      screens: [
        screen([node({ id: "a", x: 0, y: 0, w: 200, h: 200 }), node({ id: "b", x: 0, y: 100, w: 200, h: 200 })], {
          w: 200,
          h: 200,
        }),
      ],
    }
    const result = autoPass(doc)
    expect(result.remaining).toBeGreaterThan(0)
    expect(result.remainingFixable).toBe(0)
  })
})

describe("lint · applyFixes", () => {
  it("无修复项时原样返回", () => {
    const doc: LintDoc = { screens: [screen([node()])] }
    expect(applyFixes(doc, [])).toBe(doc)
  })

  it("同一节点的多个补丁被合并", () => {
    const doc: LintDoc = { screens: [screen([node({ id: "a", x: 8, y: 8, w: 33, h: 33 })])] }
    const fixed = applyFixes(doc, lintDoc(doc))
    const n = fixed.screens[0].nodes[0]
    expect(n.x).toBeGreaterThanOrEqual(16)
    expect(n.w % 4).toBe(0)
  })

  it("不修改其余节点与屏幕字段", () => {
    const doc: LintDoc = { screens: [screen([node({ id: "a", x: 8 }), node({ id: "b", x: 200, y: 400 })])] }
    const fixed = applyFixes(doc, lintDoc(doc))
    expect(fixed.screens[0].name).toBe("首页")
    expect(fixed.screens[0].nodes[1].x).toBe(200)
  })
})
