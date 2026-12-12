import { describe, expect, it } from "vitest"
import { actionOfNode, argbOfCssColor, docToIr, hexOfCssColor, irStats, irToPromptInput, roleNameOf, semanticsOf, validateIr, SEMANTICS } from "./ir"
import { buildPrompt, sectionTitles } from "./prompt"
import { PARTS } from "../data"
import { comp, doc, page } from "../test/factory"

const rich = () =>
  doc({
    pages: [
      page({
        id: "page1",
        name: "首页",
        bg: "#FEF7FF",
        swipeLeft: "page2",
        comps: [
          comp("appbar", { id: "a", text: "发现", x: 0, y: 0, w: 412, h: 88 }),
          comp("primary", { id: "b", text: "登录", x: 16, y: 200, link: "page2", note: "进入详情", gid: "g1" }),
          comp("ghost", { id: "c", text: "注册", x: 180, y: 200, gid: "g1" }),
          comp("card", { id: "d", text: "今日精选", x: 16, y: 300, w: 380, h: 200, variant: "elevated" }),
          comp("switch", { id: "e", x: 300, y: 520, on: false }),
          comp("navbar", { id: "f", text: "首页 发现 我的", x: 0, y: 788, w: 412, h: 104 }),
          comp("html", { id: "g", htmlId: "clip-1", htmlCode: "<b>x</b>", x: 16, y: 560, w: 200, h: 120 }),
        ],
      }),
      page({ id: "page2", name: "详情页", comps: [comp("title", { id: "h", text: "标题" })] }),
    ],
  })

/* ---------- CanvasComp.action → IrNode.action ---------- */

/** 只有老字段 `link` 的组件 */
const legacyNode = () => docToIr(doc({ pages: [page({ comps: [comp("primary", { id: "n", link: "page2" })] })] })).screens[0].nodes[0]

/** 新字段 `action: { kind: "goto", target: "page2" }` 的组件（link 为空） */
const newNode = () =>
  docToIr(doc({ pages: [page({ comps: [comp("primary", { id: "n", action: { kind: "goto", target: "page2" } as never })] })] })).screens[0].nodes[0]

describe("ir · 动作贯通（向后兼容是硬要求）", () => {
  it("★ 老组件（只有 link）与新组件（action:goto）产出的 IR 完全等价", () => {
    const a = legacyNode()
    const b = newNode()
    expect(a.action).toEqual({ kind: "goto", target: "page2" })
    expect(b.action).toEqual({ kind: "goto", target: "page2" })
    // 不只是 action 字段相同 —— 整份节点逐字节相同
    expect(JSON.stringify(b)).toBe(JSON.stringify(a))
  })

  it("goto 同时落进 interaction（跳转图谱与既有流程导出不变）", () => {
    const b = newNode()
    expect(b.interaction).toEqual({ to: "page2", transition: "slide", back: false })
    const ir = docToIr(doc({ pages: [page({ id: "p1", comps: [comp("button", { action: { kind: "goto", target: "p2" } as never })] }), page({ id: "p2", name: "第二屏" })] }))
    expect(ir.flow.some((f) => f.from === "p1" && f.to === "p2" && f.trigger === "tap")).toBe(true)
  })

  it("none 不写 action 键（无动作文档的 IR 快照与改动前逐字节相同）", () => {
    const plain = docToIr(doc({ pages: [page({ comps: [comp("button", { id: "x" })] })] })).screens[0].nodes[0]
    expect(plain.action).toBeUndefined()
    expect("action" in plain).toBe(false)
    // 有 link 的文档当然会有 action:goto（这正是「无动作」与「有动作」的分界）
    expect(JSON.stringify(docToIr(rich()))).toContain('"action":{"kind":"goto","target":"page2"}')
    const noLink = doc({ pages: [page({ comps: [comp("button"), comp("card")] })] })
    expect(JSON.stringify(docToIr(noLink))).not.toContain('"action"')
  })

  it("back 从老字段 back:true 推导，且 interaction 保持 null（原本就没有跳转目标）", () => {
    const n = docToIr(doc({ pages: [page({ comps: [comp("button", { id: "x", back: true })] })] })).screens[0].nodes[0]
    expect(n.action).toEqual({ kind: "back" })
    expect(n.interaction).toBeNull()
  })

  it("八种动作都能进 IR；未知 kind 落 none", () => {
    const one = (a: unknown) =>
      docToIr(doc({ pages: [page({ comps: [comp("button", { id: "x", action: a as never })] })] })).screens[0].nodes[0]
    expect(one({ kind: "url", url: "https://dji.com" }).action).toEqual({ kind: "url", url: "https://dji.com" })
    expect(one({ kind: "toggle", value: "dark" }).action).toEqual({ kind: "toggle", value: "dark" })
    expect(one({ kind: "sheet", value: "详情" }).action).toEqual({ kind: "sheet", value: "详情" })
    expect(one({ kind: "toast", value: "已保存" }).action).toEqual({ kind: "toast", value: "已保存" })
    expect(one({ kind: "scroll", value: "bottom" }).action).toEqual({ kind: "scroll", value: "bottom" })
    // 未知 kind → none，且键不写
    const bad = one({ kind: "wat" })
    expect(bad.action).toBeUndefined()
  })

  it("url 动作在 IR 层就已被 sanitizeUrl 过（javascript: 落空）", () => {
    const n = docToIr(doc({ pages: [page({ comps: [comp("button", { id: "x", action: { kind: "url", url: "javascript:alert(1)" } as never })] })] })).screens[0].nodes[0]
    expect(n.action).toEqual({ kind: "url", url: undefined })
  })

  it("新字段优先于老字段：action:url + link:page2 导出 url 而不是跳转", () => {
    const n = docToIr(doc({ pages: [page({ comps: [comp("button", { id: "x", link: "page2", action: { kind: "url", url: "https://a.com" } as never })] })] })).screens[0].nodes[0]
    expect(actionOfNode(n)).toEqual({ kind: "url", url: "https://a.com" })
  })

  it("actionOfNode 对纯手工 IR 也能回落旧 interaction（导入的工程文件没有 action 键）", () => {
    const bare = { ...legacyNode() }
    delete bare.action
    expect(actionOfNode(bare)).toEqual({ kind: "goto", target: "page2" })
    const withBack = { ...bare, interaction: { to: "page2", transition: "slide", back: true } }
    expect(actionOfNode(withBack)).toEqual({ kind: "back" })
    expect(actionOfNode({ ...bare, interaction: null, action: undefined })).toEqual({ kind: "none" })
  })

  it("irToPromptInput：非 goto 动作进 action 字段，goto 仍走 linkTo 不重复", () => {
    const ir = docToIr(
      doc({
        pages: [
          page({
            id: "p1",
            comps: [
              comp("primary", { id: "a", action: { kind: "goto", target: "p2" } as never }),
              comp("button", { id: "b", text: "官网", action: { kind: "url", url: "https://a.com" } as never }),
              comp("button", { id: "c", text: "返回", action: { kind: "back" } as never }),
              comp("button", { id: "d", action: { kind: "toast", value: "已保存" } as never }),
            ],
          }),
          page({ id: "p2", name: "第二屏" }),
        ],
      }),
    )
    const nodes = irToPromptInput(ir).screens[0].nodes
    expect(nodes.find((n) => n.id === "a")!.linkTo).toBe("p2")
    expect(nodes.find((n) => n.id === "a")!.action).toBeUndefined()
    expect(nodes.find((n) => n.id === "b")!.action).toEqual({ kind: "url", value: "https://a.com" })
    expect(nodes.find((n) => n.id === "c")!.action).toEqual({ kind: "back", value: "" })
    expect(nodes.find((n) => n.id === "d")!.action).toEqual({ kind: "toast", value: "已保存" })
  })

  it("irToPromptInput：非法外链不会进提示词文本", () => {
    const ir = docToIr(doc({ pages: [page({ comps: [comp("button", { id: "x", action: { kind: "url", url: "javascript:alert(1)" } as never })] })] }))
    expect(JSON.stringify(irToPromptInput(ir))).not.toContain("javascript:")
  })

  it("同一份带动作的文档两次转换逐字节相同（确定性）", () => {
    const d = () => doc({ pages: [page({ comps: [comp("button", { id: "x", action: { kind: "sheet", value: "详情" } as never })] })] })
    expect(JSON.stringify(docToIr(d()))).toBe(JSON.stringify(docToIr(d())))
  })
})

/* ---------- CanvasComp.style → IrNode.fillOverride ---------- */

const oneNode = (kind: "bg" | "box" | "card" | "button" | "cover", style?: string) =>
  docToIr(doc({ pages: [page({ id: "p", name: "页", comps: [comp(kind, { id: "n", style })] })] }))
const nodeOf = (kind: "bg" | "box" | "card" | "button" | "cover", style?: string) => oneNode(kind, style).screens[0].nodes[0]

describe("ir · fillOverride（作者显式纯色）", () => {
  it("DJI 案例：bg + #000000 原样进 IR", () => {
    expect(nodeOf("bg", "#000000").fillOverride).toBe("#000000")
  })

  it("STYLE_KINDS 的三个 kind 都吃 style", () => {
    for (const k of ["bg", "box", "card"] as const) {
      expect(nodeOf(k, "#123456").fillOverride, k).toBe("#123456")
    }
  })

  it("rgb() / rgba() / 短 hex 都原样保留（清洗只做安全判定，不改写作者的值）", () => {
    expect(nodeOf("bg", "rgb(1, 2, 3)").fillOverride).toBe("rgb(1, 2, 3)")
    expect(nodeOf("bg", "rgba(1,2,3,0.5)").fillOverride).toBe("rgba(1,2,3,0.5)")
    expect(nodeOf("bg", "#abc").fillOverride).toBe("#abc")
    expect(nodeOf("bg", "transparent").fillOverride).toBe("transparent")
  })

  it("非白名单 kind 一律忽略（button / cover）", () => {
    expect(nodeOf("button", "#000000").fillOverride).toBeUndefined()
    expect(nodeOf("cover", "#000000").fillOverride).toBeUndefined()
  })

  it("非法值被过滤且不抛异常", () => {
    for (const bad of [
      "url(javascript:alert(1))",
      "expression(alert(1))",
      "red; position:fixed",
      "var(--evil)",
      "#000000 } body { display:none",
      "javascript:alert(1)",
    ]) {
      expect(() => oneNode("bg", bad), bad).not.toThrow()
      expect(nodeOf("bg", bad).fillOverride, bad).toBeUndefined()
    }
  })

  it("无 style / 空串：键根本不写，JSON 快照与旧版一致", () => {
    expect(nodeOf("bg").fillOverride).toBeUndefined()
    expect(nodeOf("bg", "").fillOverride).toBeUndefined()
    expect(JSON.stringify(oneNode("bg"))).not.toContain("fillOverride")
    expect(JSON.stringify(docToIr(rich()))).not.toContain("fillOverride")
  })

  it("fillOverride 与 style.fill 并存，互不覆盖（AGENTS 硬性不变量 11）", () => {
    const n = nodeOf("bg", "#000000")
    // fill 仍是令牌推导出来的值，fillOverride 是作者的显式指定
    expect(n.style.fill).toBe("color.primary")
    expect(n.fillOverride).toBe("#000000")
  })
})

describe("ir · 颜色归一化工具（原生平台共用）", () => {
  it("hexOfCssColor：短 hex 补全、8 位保留", () => {
    expect(hexOfCssColor("#abc")).toBe("#AABBCC")
    expect(hexOfCssColor("#abcd")).toBe("#AABBCCDD")
    expect(hexOfCssColor("#000000")).toBe("#000000")
    expect(hexOfCssColor("#00000080")).toBe("#00000080")
  })

  it("hexOfCssColor：rgb() / rgba() 解析成 hex，百分号也认", () => {
    expect(hexOfCssColor("rgb(10, 20, 30)")).toBe("#0A141E")
    expect(hexOfCssColor("rgb(10 20 30)")).toBe("#0A141E")
    expect(hexOfCssColor("rgb(100%, 0%, 0%)")).toBe("#FF0000")
    expect(hexOfCssColor("rgba(0,0,0,0.5)")).toBe("#00000080")
  })

  it("hexOfCssColor：transparent / currentColor / 垃圾输入返回 null", () => {
    for (const bad of ["transparent", "currentColor", "url(x)", "", null, undefined, "#12", "#00000"]) {
      expect(hexOfCssColor(bad), String(bad)).toBeNull()
    }
  })

  it("argbOfCssColor：6 位补 FF alpha，8 位按 ARGB 重排（补错就是黑底变全透明）", () => {
    expect(argbOfCssColor("#000000")).toBe("FF000000")
    expect(argbOfCssColor("#abc")).toBe("FFAABBCC")
    // CSS 的 RRGGBBAA → 原生的 AARRGGBB
    expect(argbOfCssColor("#00000080")).toBe("80000000")
    expect(argbOfCssColor("rgba(0,0,0,0.5)")).toBe("80000000")
    expect(argbOfCssColor("transparent")).toBeNull()
  })
})

describe("ir · 语义映射", () => {
  it("覆盖全部组件类型，无缺口", () => {
    for (const p of PARTS) expect(SEMANTICS[p.kind], p.kind).toBeTruthy()
  })
  it("未知类型回退为通用容器", () => {
    const s = semanticsOf("nope")
    expect(s.tag).toBe("div")
    expect(s.interactive).toBe(false)
  })
  it("可交互判定正确", () => {
    for (const k of ["button", "primary", "ghost", "input", "switch", "check", "radio", "slider", "chip", "list", "search", "tabs"] as const) {
      expect(semanticsOf(k).interactive, k).toBe(true)
    }
    for (const k of ["card", "text", "title", "divider", "box", "cover", "bg", "avatar"] as const) {
      expect(semanticsOf(k).interactive, k).toBe(false)
    }
  })
})

describe("ir · doc 转 IR", () => {
  const ir = docToIr(rich(), { title: "设计助手", brief: "快速出界面", platform: "android" })

  it("屏幕与节点完整搬运", () => {
    expect(ir.screens).toHaveLength(2)
    expect(ir.screens[0].nodes).toHaveLength(7)
    expect(ir.screens[0].name).toBe("首页")
    expect(ir.screens[0].w).toBe(412)
  })

  it("节点保留几何与语义", () => {
    const n = ir.screens[0].nodes.find((x) => x.id === "a")!
    expect(n.tag).toBe("header")
    expect(n.role).toBe("banner")
    expect(n.frame).toEqual({ x: 0, y: 0, w: 412, h: 88 })
    expect(n.z).toBe(0)
  })

  it("颜色尽量落成令牌引用而非字面色值", () => {
    const n = ir.screens[0].nodes.find((x) => x.id === "b")!
    expect(n.style.fill).toBe("color.primary")
    expect(n.style.ink).toBe("color.on-primary")
  })

  it("无法匹配令牌的颜色保留字面量", () => {
    const custom = docToIr(doc({ m3: { ...rich().m3, brand: { primary: "#123456", bg: "#FFFFFF", ink: "#000000", radius: 8, font: "" } } }))
    expect(custom.tokens.length).toBeGreaterThan(0)
    expect(custom.theme.seed).toBe("#123456")
  })

  it("变体映射到阴影高度", () => {
    const n = ir.screens[0].nodes.find((x) => x.id === "d")!
    expect(n.style.elevation).toBe(2)
    const bar = ir.screens[0].nodes.find((x) => x.id === "a")!
    expect(bar.style.elevation).toBe(1)
  })

  it("文字类组件带字体档位", () => {
    const bar = ir.screens[0].nodes.find((x) => x.id === "a")!
    expect(bar.style.font!.role).toBe("title")
    const btn = ir.screens[0].nodes.find((x) => x.id === "b")!
    expect(btn.style.font!.role).toBe("label")
    expect(btn.style.font!.size).toBeGreaterThan(0)
  })

  it("导航类组件合成条目", () => {
    const nav = ir.screens[0].nodes.find((x) => x.id === "f")!
    expect(nav.composite!.items.map((i) => i.label)).toEqual(["首页", "发现", "我的"])
    expect(nav.composite!.selected).toBe(0)
  })

  it("关闭态被记为 toggle", () => {
    expect(ir.screens[0].nodes.find((x) => x.id === "e")!.toggle).toBe(true)
  })

  it("动效与备注被保留", () => {
    const withMotion = docToIr(
      doc({ pages: [page({ comps: [comp("button", { anim: "pop", duration: 500, delay: 100, loop: true, note: "点击保存" })] })] }),
    )
    const n = withMotion.screens[0].nodes[0]
    expect(n.motion).toEqual({ name: "pop", duration: 500, delay: 100, loop: true })
    expect(n.note).toBe("点击保存")
  })

  it("交互关系被抽成流程", () => {
    expect(ir.flow.some((f) => f.from === "page1" && f.to === "page2" && f.trigger === "tap")).toBe(true)
    expect(ir.flow.some((f) => f.trigger === "swipe" && f.transition === "slide")).toBe(true)
  })

  it("分组被抽出且带轴向", () => {
    const g = ir.groups.find((x) => x.id === "g1")
    expect(g).toBeTruthy()
    expect(["x", "y"]).toContain(g!.axis)
  })

  it("主题与种子色进 IR", () => {
    expect(ir.theme.skin).toBe("glass")
    expect(ir.theme.shape).toBe("rounded")
    expect(ir.theme.dark).toBe(false)
    expect(ir.theme.seed).toMatch(/^#[0-9A-F]{6}$/)
    expect(ir.theme.fontFamily).toContain("Roboto")
  })

  it("令牌表被展开为字面量", () => {
    expect(ir.tokens.length).toBeGreaterThan(50)
    const primary = ir.tokens.find((t) => t.path === "color.primary")!
    expect(primary.value).toMatch(/^#[0-9A-F]{6}$/)
  })

  it("平台与描述进入 meta", () => {
    expect(ir.meta.platform).toBe("android")
    expect(ir.meta.title).toBe("设计助手")
  })

  it("结果确定", () => {
    expect(JSON.stringify(docToIr(rich()))).toBe(JSON.stringify(docToIr(rich())))
  })
})

describe("ir · 校验", () => {
  it("正常 IR 无错误", () => {
    const issues = validateIr(docToIr(rich()))
    expect(issues.filter((i) => i.level === "error")).toEqual([])
  })

  it("捕获悬空的流程目标", () => {
    const ir = docToIr(doc({ pages: [page({ comps: [comp("button", { link: "ghost-page" })] })] }))
    expect(validateIr(ir).some((i) => i.level === "error" && i.message.includes("流程终点"))).toBe(true)
  })

  it("捕获重复节点 id", () => {
    const d = doc({ pages: [page({ comps: [comp("button", { id: "same" }), comp("card", { id: "same" })] })] })
    expect(validateIr(docToIr(d)).some((i) => i.message.includes("重复"))).toBe(true)
  })

  it("捕获非法尺寸", () => {
    const d = doc({ pages: [page({ comps: [comp("button", { w: 0 })] })] })
    expect(validateIr(docToIr(d)).some((i) => i.message.includes("尺寸非法"))).toBe(true)
  })

  it("空文档被报错", () => {
    const ir = docToIr(doc({ pages: [] as never }))
    expect(validateIr(ir).some((i) => i.level === "error")).toBe(true)
  })

  it("未知组件类型只是警告", () => {
    const d = doc({ pages: [page({ comps: [comp("weird" as never)] })] })
    const issues = validateIr(docToIr(d))
    expect(issues.some((i) => i.level === "warn" && i.message.includes("未知组件"))).toBe(true)
    expect(issues.some((i) => i.level === "error")).toBe(false)
  })
})

describe("ir · 统计", () => {
  it("统计屏幕、节点、交互、动效、连线、分组与令牌", () => {
    const s = irStats(docToIr(rich()))
    expect(s.screens).toBe(2)
    expect(s.nodes).toBe(8)
    expect(s.interactive).toBeGreaterThanOrEqual(3)
    expect(s.links).toBe(2)
    expect(s.groups).toBe(1)
    expect(s.tokens).toBeGreaterThan(50)
  })
})

describe("ir · 桥接提示词", () => {
  const ir = docToIr(rich(), { title: "设计助手", brief: "快速出界面", platform: "web" })
  const input = irToPromptInput(ir)

  it("屏幕、主题与令牌被转换", () => {
    expect(input.screens).toHaveLength(2)
    expect(input.platform).toBe("web")
    expect(input.theme.skin).toBe("glass")
    expect(input.theme.tokens!.length).toBeGreaterThan(10)
    expect(input.theme.tokens!.every((t) => t.path.startsWith("color."))).toBe(true)
  })

  it("节点属性完整传递", () => {
    const n = input.screens[0].nodes.find((x) => x.id === "b")!
    expect(n.kind).toBe("primary")
    expect(n.label).toBe("登录")
    expect(n.linkTo).toBe("page2")
    expect(n.note).toBe("进入详情")
    expect(n.variant).toBe("filled")
  })

  it("滑动手势被传递", () => {
    expect(input.screens[0].swipe!.left).toBe("page2")
  })

  it("可以直接生成完整提示词（IR 与提示词同源）", () => {
    const text = buildPrompt(input, "zh")
    for (const t of sectionTitles("zh")) expect(text).toContain(t)
    expect(text).toContain("登录")
    expect(text).toContain("跳转到「详情页」")
  })

  it("角色名映射可用于 Kotlin / Swift", () => {
    expect(roleNameOf("color.primary")).toBe("primary")
    expect(roleNameOf("color.on-primary")).toBe("onPrimary")
    expect(roleNameOf("color.surface-container-low")).toBe("surfaceContainerLow")
    expect(roleNameOf("color.inverse-on-surface")).toBe("inverseOnSurface")
  })
})

describe("ir · 品牌贯通", () => {
  const branded = () =>
    docToIr(
      doc({
        m3: {
          ...rich().m3,
          brand: {
            id: "acme",
            name: "Acme",
            primary: "#E4572E",
            bg: "#FFF8F2",
            ink: "#1B1B1B",
            radius: 20,
            font: "Poppins",
            dark: false,
            category: "commerce",
          } as never,
        },
      }),
    )

  it("Ir.brand 存在且字段齐全", () => {
    const ir = branded()
    expect(ir.brand).toBeTruthy()
    expect(ir.brand!.id).toBe("acme")
    expect(ir.brand!.name).toBe("Acme")
    expect(ir.brand!.primary.toLowerCase()).toBe("#e4572e")
    expect(ir.brand!.radius).toBe(20)
    expect(ir.brand!.font).toBe("Poppins")
    expect(ir.brand!.category).toBe("commerce")
  })

  it("无品牌时 Ir.brand 为 undefined 且不抛异常", () => {
    const ir = docToIr(doc())
    expect(ir.brand).toBeUndefined()
    expect(() => validateIr(ir)).not.toThrow()
    expect(() => irToPromptInput(ir)).not.toThrow()
    expect(irStats(ir).tokens).toBeGreaterThan(0)
  })

  it("品牌缺字段时回落到安全默认而非 NaN/undefined", () => {
    const ir = docToIr(doc({ m3: { ...rich().m3, brand: { primary: "#112233" } as never } }))
    expect(ir.brand!.primary).toBe("#112233")
    expect(ir.brand!.radius).toBe(0)
    expect(ir.brand!.name).toBe("")
  })

  it("同一份 Doc 两次转换逐字节相同（确定性）", () => {
    expect(JSON.stringify(branded())).toBe(JSON.stringify(branded()))
  })
})
