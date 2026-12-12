import { describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import { Node } from "./node"
import { fontFor, paletteFor } from "./lib/palette"
import type { CanvasComp, M3Theme, PartKind } from "./types"
import { PARTS, THEMES } from "./data"
import { PRESETS } from "./material"
import { comp } from "./test/factory"

const baseM3: M3Theme = {
  preset: "ink",
  dark: false,
  contrast: "standard",
  shape: "rounded",
  font: "roboto",
  emphasized: false,
  motion: "standard",
}

const renderTo = (kind: (typeof PARTS)[number]["kind"], patch = {}, m3: Partial<M3Theme> = {}, skin = "glass") => {
  const { container } = render(<Node c={comp(kind, patch)} skin={skin} m3={{ ...baseM3, ...m3 }} />)
  return container.innerHTML
}

describe("m3node · 全组件 × 全皮肤渲染快照", () => {
  it.each(PARTS.map((p) => p.kind))("kind=%s", (kind) => {
    const out = THEMES.map((t) => `<!-- skin:${t.key} -->\n` + renderTo(kind, {}, {}, t.key)).join("\n")
    expect(out).toMatchSnapshot()
  })

  it("全部组件都能渲染出非空内容", () => {
    for (const p of PARTS) {
      const html = renderTo(p.kind)
      expect(html.length, `${p.kind} 渲染为空`).toBeGreaterThan(0)
    }
  })
})

describe("m3node · 变体", () => {
  it.each(["filled", "tonal", "elevated", "outlined", "text"])("button variant=%s", (variant) => {
    expect(renderTo("button", { variant })).toMatchSnapshot()
  })
})

describe("m3node · 主题轴", () => {
  it("深色模式快照", () => {
    expect(renderTo("card", {}, { dark: true })).toMatchSnapshot()
  })
  it("square / full 形状改变圆角（独立组件也要生效）", () => {
    const sq = renderTo("button", {}, { shape: "square" })
    const ro = renderTo("button", {}, { shape: "rounded" })
    const fu = renderTo("button", {}, { shape: "full" })
    expect(sq).not.toBe(ro)
    expect(ro).not.toBe(fu)
    expect(fu).not.toBe(sq)
  })
  it("形状对多种独立组件都生效，而非只对少数分支生效", () => {
    for (const kind of ["button", "primary", "card", "list", "input", "chip", "dialog"] as const) {
      expect(renderTo(kind, {}, { shape: "square" }), kind).not.toBe(renderTo(kind, {}, { shape: "full" }))
    }
  })
  it("emphasized 影响字重", () => {
    const off = renderTo("title", {}, { emphasized: false })
    const on = renderTo("title", {}, { emphasized: true })
    expect(off).not.toBe(on)
  })
  it("on=false 时 switch / check / chip 呈现关闭态", () => {
    for (const k of ["switch", "check", "chip"] as const) {
      expect(renderTo(k, { on: false })).not.toBe(renderTo(k, { on: true }))
    }
  })
  it("loop 决定 animation-iteration-count", () => {
    expect(renderTo("button", { anim: "pulse", loop: true })).toContain("infinite")
  })
})

describe("paletteFor / fontFor", () => {
  it("品牌色被保留，前景自动选到达标的对比色", () => {
    const p = paletteFor({
      ...baseM3,
      brand: { primary: "#FFFFFF", bg: "#FFFFFF", ink: "#111111", radius: 12, font: "Inter" },
    })
    expect(p.primary).toBe("#FFFFFF")
    expect(p.onPrimary).toBe("#111111")
    expect(p.surface).toBe("#FFFFFF")
    expect(p.onSurface).toBe("#111111")
  })

  it("深色主色下 onPrimary 取白色，浅色主色下取墨色", () => {
    const dark = paletteFor({
      ...baseM3,
      brand: { primary: "#1A1A1A", bg: "#FFFFFF", ink: "#111111", radius: 8, font: "" },
    })
    expect(dark.onPrimary).toBe("#FFFFFF")
    const lightish = paletteFor({
      ...baseM3,
      brand: { primary: "#FCD34D", bg: "#FFFFFF", ink: "#1F2937", radius: 8, font: "" },
    })
    expect(lightish.onPrimary).toBe("#111111")
  })

  it("深色模式替换表面色", () => {
    const light = paletteFor({ ...baseM3, dark: false })
    const dark = paletteFor({ ...baseM3, dark: true })
    expect(dark.surface).not.toBe(light.surface)
    expect(dark.onSurface).not.toBe(light.onSurface)
  })

  it("未知预设回退到第一套", () => {
    expect(paletteFor({ ...baseM3, preset: "nope" })).toEqual(PRESETS[0].p)
  })

  it("字体族按配置切换", () => {
    expect(fontFor({ ...baseM3, font: "serif" })).toContain("serif")
    expect(fontFor({ ...baseM3, font: "flex" })).toContain("Roboto Flex")
    expect(fontFor({ ...baseM3, font: "system" })).toContain("system-ui")
    expect(fontFor({ ...baseM3, font: "roboto" })).toContain("Roboto")
  })

  it("品牌字体优先于预设字体", () => {
    const f = fontFor({ ...baseM3, brand: { primary: "#000", bg: "#fff", ink: "#000", radius: 8, font: "Inter" } })
    expect(f.startsWith("Inter")).toBe(true)
  })
})

/* ------------------------------------------------------------------ *
 * 皮肤：四套皮肤必须有**完整**的视觉语言，而不是只差一层阴影。
 * 下面这些断言锁的是「切皮肤用户真的看得到」，不是令牌细节。
 * ------------------------------------------------------------------ */
const SKINS = ["glass", "clay", "mui", "wild"] as const
/** 所有 kind（快照那个 describe 已经覆盖了「都能渲染」，这里要覆盖「都吃皮肤」） */
const ALL = PARTS.map((p) => p.kind)
const renderSkin = (kind: (typeof PARTS)[number]["kind"], skin: string, patch = {}, m3: Partial<M3Theme> = {}) => {
  const { container } = render(<Node c={comp(kind, patch)} skin={skin} m3={{ ...baseM3, ...m3 }} />)
  return container.innerHTML
}
/** 取根节点 style 上的某个声明（React 序列化成 `prop: value;`，jsdom 把颜色归一化成 rgb()） */
const cssOf = (html: string, prop: string) => {
  const m = html.match(new RegExp("(?:^|;\\s*)" + prop + ":\\s*([^;]*)"))
  return m ? m[1].trim() : ""
}
/** style 字符串里所有 font-weight 声明 */
const weightsOf = (html: string) => (html.match(/font-weight:\s*\d+/g) || []).map((s) => Number(s.replace(/\D/g, "")))

describe("m3node · 皮肤 · 阴影", () => {
  it("每个 kind 在四套皮肤下的 boxShadow 互不相同（抽样式型 kind）", () => {
    for (const k of ["button", "primary", "ghost", "card", "list", "dialog", "box", "chip", "input", "search", "fab", "extfab", "iconbtn", "snack", "badge", "ftoolbar"] as const) {
      const seen = new Set(SKINS.map((s) => cssOf(renderSkin(k, s), "box-shadow")))
      expect(seen.size, `${k} 的四套皮肤只有 ${seen.size} 种阴影`).toBe(SKINS.length)
    }
  })

  it("开关轨道 / 滑块手柄这类「内层控件」的阴影也按皮肤变", () => {
    for (const k of ["switch", "slider"] as const) {
      const seen = new Set(SKINS.map((s) => (renderSkin(k, s).match(/box-shadow:\s*([^;"]+)/g) || []).join("|")))
      expect(seen.size, `${k} 的四套皮肤只有 ${seen.size} 种阴影`).toBe(SKINS.length)
    }
  })

  it("描边绝不混进 box-shadow（solid 不是 box-shadow 的合法关键字，会让整条声明失效）", () => {
    for (const k of ALL)
      for (const s of SKINS) {
        // 只查真正被浏览器接受的声明：jsdom 会丢弃非法 box-shadow，
        // 所以「渲染出来的 box-shadow 里含 solid」等价于「这条声明是坏的」
        const decls = renderSkin(k, s).match(/box-shadow:\s*([^;]+)/g) || []
        for (const d of decls) expect(d, `${k}@${s}`).not.toMatch(/\bsolid\b/)
      }
  })

  it("拟态玻璃是单向投影 + 顶部内高光，狂野是硬边撞色阴影", () => {
    const clay = cssOf(renderSkin("card", "clay"), "box-shadow")
    // 2026-10：clay 从新拟态改成拟态玻璃 —— 单向投影 + inset 高光，
    // 双向硬阴影是新拟态的标志，出现就说明改回去了
    expect(clay).toContain("inset 0 1px 0")
    expect(clay).not.toMatch(/-\d+px -\d+px \d+px rgba\(255,255,255/)
    expect(clay.split(/,(?![^(]*\))/).length).toBeGreaterThanOrEqual(2)
    expect(cssOf(renderSkin("card", "wild"), "box-shadow")).toContain("6px 6px 0")
  })
})

describe("m3node · 皮肤 · 圆角", () => {
  it("每个 kind 在四套皮肤下的 borderRadius 互不相同", () => {
    for (const k of ["button", "card", "dialog", "chip", "iconbtn", "fab", "ftoolbar", "list", "input", "cover"] as const) {
      const seen = new Set(SKINS.map((s) => cssOf(renderSkin(k, s), "border-radius")))
      expect(seen.size, `${k} 的四套皮肤只有 ${seen.size} 种圆角`).toBe(SKINS.length)
    }
  })

  it("圆角倍率递增：wild 最方 < mui < glass < clay", () => {
    const r = (s: string) => Number(cssOf(renderSkin("button", s), "border-radius").replace("px", ""))
    expect(r("wild")).toBeLessThan(r("mui"))
    expect(r("mui")).toBeLessThan(r("glass"))
    expect(r("glass")).toBeLessThan(r("clay"))
  })

  it("radius=999 的胶囊在四套皮肤下都仍是 999（不被倍率吃掉）", () => {
    // 只覆盖「圆角由 c.radius 决定」的 kind：card/list/chip/badge/input/avatar 等用的是
    // 各自写死的造型值，从来不读 c.radius，拿它们来测胶囊是无意义的
    for (const k of ["button", "primary", "ghost", "box", "divider"] as const)
      for (const s of SKINS)
        expect(cssOf(renderSkin(k, s, { radius: 999 }), "border-radius"), `${k}@${s}`).toContain("999px")
    // 胶囊原样保留：skinRadius 对 999 不缩放
    expect(cssOf(renderSkin("button", "wild", { radius: 999 }), "border-radius")).toBe("999px")
    expect(cssOf(renderSkin("button", "clay", { radius: 999 }), "border-radius")).toBe("999px")
  })

  it("狂野也不把胶囊压成直角（pill 是作者的语义，不是皮肤的）", () => {
    expect(cssOf(renderSkin("button", "wild", { radius: 999 }), "border-radius")).toBe("999px")
    expect(cssOf(renderSkin("button", "mui", { radius: 999 }), "border-radius")).toBe("999px")
    // skinRadius 本身对 999 不缩放（令牌层已锁），这里再确认渲染层没绕过它
    for (const s of SKINS) expect(cssOf(renderSkin("box", s, { radius: 999 }), "border-radius"), s).toContain("999px")
  })
})

describe("m3node · 皮肤 · 字重", () => {
  it("狂野的字重确实比 M3 高（+200 偏移）", () => {
    const wild = weightsOf(renderSkin("title", "wild"))
    const mui = weightsOf(renderSkin("title", "mui"))
    expect(wild.length).toBeGreaterThan(0)
    expect(mui.length).toBeGreaterThan(0)
    expect(Math.min(...wild)).toBeGreaterThan(Math.min(...mui))
  })

  it("狂野偏移不叠加两次，且封顶 900", () => {
    // emphasized + skin 只应各加一次：强调 700+100=800，狂野再加 200 → 900（封顶）
    const w = weightsOf(renderSkin("title", "wild", {}, { emphasized: true }))
    expect(Math.max(...w)).toBeLessThanOrEqual(900)
    expect(Math.max(...w)).toBe(900)
  })

  it("强调偏移与皮肤偏移可叠加且不溢出 CSS 合法区间", () => {
    for (const s of SKINS) {
      for (const em of [false, true]) {
        const ws = weightsOf(renderSkin("button", s, {}, { emphasized: em }))
        expect(ws.length, `${s} em=${em}`).toBeGreaterThan(0)
        for (const w of ws) {
          expect(w, `${s} em=${em}`).toBeGreaterThanOrEqual(100)
          expect(w, `${s} em=${em}`).toBeLessThanOrEqual(900)
        }
      }
    }
  })

  it("强调开关在每一套皮肤下都真的改变字重", () => {
    for (const s of SKINS)
      expect(weightsOf(renderSkin("button", s, {}, { emphasized: true })), s).not.toEqual(
        weightsOf(renderSkin("button", s, {}, { emphasized: false })),
      )
  })
})

describe("m3node · 皮肤 · 玻璃模糊", () => {
  it("glass 的 backdropFilter 真的出现在 style 里", () => {
    for (const k of ["button", "card", "list", "dialog", "chip", "input", "search"] as const) {
      const h = renderSkin(k, "glass")
      expect(h, k).toContain("backdrop-filter")
      expect(h, k).toContain("blur(14px)")
    }
  })

  it("glass 的背景是半透明的 —— 没有半透明就没有模糊效果", () => {
    for (const k of ["card", "list", "dialog", "chip", "input", "search"] as const) {
      const bg = cssOf(renderSkin(k, "glass"), "background")
      expect(bg, k).toMatch(/rgba\([^)]*0?\.\d+\)/) // 带 alpha
    }
  })

  it("mui / wild 不产生 backdrop-filter（glass 与 clay 都是玻璃，都要有）", () => {
    expect(renderSkin("card", "glass")).toContain("backdrop-filter")
    expect(renderSkin("card", "clay")).toContain("backdrop-filter")
    for (const s of ["mui", "wild"] as const) expect(renderSkin("card", s)).not.toContain("backdrop-filter")
  })
})

describe("m3node · 皮肤 · 外部内容零污染（硬约束）", () => {
  const RAW = ["html", "licon", "bg"] as const
  it("html / licon / bg 在四套皮肤下 boxShadow 恒为 none、且完全没有 backdrop-filter", () => {
    for (const k of RAW)
      for (const s of SKINS) {
        const h = renderSkin(k, s, k === "html" ? { htmlCode: "<b>hi</b>" } : {})
        expect(cssOf(h, "box-shadow"), `${k}@${s}`).toBe("none")
        expect(h, `${k}@${s}`).not.toContain("backdrop-filter")
        expect(h, `${k}@${s}`).not.toContain("blur(")
        expect(cssOf(h, "border"), `${k}@${s}`).not.toMatch(/solid/)
      }
  })

  it("html / licon / bg 的四套皮肤渲染结果完全一致（皮肤对它们零影响）", () => {
    for (const k of RAW) {
      const patch = k === "html" ? { htmlCode: "<b>hi</b>" } : {}
      const base = renderSkin(k, "glass", patch)
      for (const s of SKINS) expect(renderSkin(k, s, patch), `${k}@${s}`).toBe(base)
    }
  })

  it("bg 带 style 的纯色 hero 不受皮肤材质影响（DJI 纯黑 hero 回归）", () => {
    for (const s of SKINS) {
      const bg = cssOf(renderSkin("bg", s, { style: "#000000" }), "background")
      expect(bg, s).toContain("rgb(0, 0, 0)")
    }
  })
})

describe("m3node · 皮肤 · 绝不产出 transform", () => {
  it("四套皮肤 × 全部 kind 的 style 里没有 transform（4dp 网格要对得上 snapBox）", () => {
    for (const k of ALL)
      for (const s of SKINS) {
        const h = renderSkin(k, s)
        expect(h, `${k}@${s}`).not.toContain("transform")
        expect(h, `${k}@${s}`).not.toContain("rotate")
        expect(h, `${k}@${s}`).not.toContain("skew")
      }
  })
})

describe("m3node · 皮肤 · 控件形态差异", () => {
  it("狂野的按钮/卡片是方角 + 蓝硬边", () => {
    // rad(12) 经 wild 的 ×0.55 倍率 → 7px；比 mui 的 16px 明显更方
    expect(cssOf(renderSkin("button", "wild"), "border-radius")).toBe("7px")
    expect(Number(cssOf(renderSkin("button", "wild"), "border-radius").replace("px", ""))).toBeLessThan(
      Number(cssOf(renderSkin("button", "mui"), "border-radius").replace("px", "")),
    )
    expect(cssOf(renderSkin("card", "wild"), "border-radius")).toBe("0px")
    expect(cssOf(renderSkin("button", "wild"), "box-shadow")).toContain("3px 3px 0")
  })
  it("狂野的 chip / badge 是直角，M3 是小圆角", () => {
    expect(cssOf(renderSkin("chip", "wild"), "border-radius")).toBe("0px")
    expect(cssOf(renderSkin("badge", "wild"), "border-radius")).toBe("0px")
    expect(cssOf(renderSkin("chip", "mui"), "border-radius")).toBe("8px")
  })
  it("新拟态的开关轨道更圆、狂野的开关轨道变方", () => {
    const r = (s: string) => Number(cssOf(renderSkin("switch", s), "border-radius").replace("px", ""))
    expect(r("wild")).toBeLessThan(r("mui"))
    expect(r("clay")).toBeGreaterThan(r("mui"))
  })
  it("滑块手柄形状按皮肤变：狂野方杆、玻璃/新拟态圆头", () => {
    // 手柄宽度：狂野 8px 方杆，其余 4px；圆角：狂野 rad(2)=1px、玻璃 rad(12)=14px
    expect(renderSkin("slider", "wild")).toContain("width: 8px")
    expect(renderSkin("slider", "wild")).toContain("border-radius: 1px")
    expect(renderSkin("slider", "glass")).toContain("width: 4px")
    expect(renderSkin("slider", "glass")).toContain("border-radius: 14px")
    // clay 的圆角倍率 2026-10 从 1.3 改 1.25（拟态玻璃），rad(12) 跟着变
    expect(renderSkin("slider", "clay")).toContain("border-radius: 15px")
  })
  it("tabs 的选中指示物按皮肤换形态", () => {
    expect(renderSkin("tabs", "wild")).toContain("5px solid")
    expect(renderSkin("tabs", "clay")).toContain("999px")
    expect(renderSkin("tabs", "mui")).toContain("3px solid")
  })
  it("文本类（text/title/divider/avatar）不吃材质，只吃字重与圆角", () => {
    for (const k of ["text", "title", "divider", "avatar"] as const)
      for (const s of SKINS) {
        const h = renderSkin(k, s)
        expect(cssOf(h, "background"), `${k}@${s}`).toBe("transparent")
        expect(cssOf(h, "box-shadow"), `${k}@${s}`).toBe("none")
      }
  })
  it("surface 型 kind 在四套皮肤下背景互不相同", () => {
    for (const k of ["card", "list", "dialog", "box", "chip", "input", "search"] as const) {
      const seen = new Set(SKINS.map((s) => cssOf(renderSkin(k, s), "background")))
      expect(seen.size, `${k} 只有 ${seen.size} 种背景`).toBeGreaterThan(2)
    }
  })
  it("未知皮肤 key 回落默认皮肤，不抛错", () => {
    expect(renderSkin("card", "no-such-skin")).toBe(renderSkin("card", "glass"))
  })
})

/* ------------------------------------------------------------------ *
 * 新增的 12 个 kind 的渲染契约。
 *
 * 为什么单独开一块而不是并进上面的快照：快照只能证明「没变」，
 * 证明不了「**没落进 `Node` 末尾的通用兜底分支**」——
 * 兜底分支照样渲染出非空 DOM、照样吃皮肤（它就 spread 了 `base`），
 * 所以必须断言 kind 专属的结构标记。
 * ------------------------------------------------------------------ */
const NEW_PARTS: { kind: string; w: number; h: number; text: string }[] = [
  { kind: "dropdown", w: 200, h: 48, text: "请选择" },
  { kind: "image", w: 200, h: 140, text: "" },
  { kind: "camera", w: 200, h: 140, text: "" },
  { kind: "map", w: 200, h: 160, text: "" },
  { kind: "linearbar", w: 240, h: 24, text: "上传中" },
  { kind: "circularbar", w: 72, h: 72, text: "" },
  { kind: "loader", w: 48, h: 48, text: "" },
  { kind: "tabbar", w: 320, h: 56, text: "首页 发现 我的" },
  { kind: "avatargroup", w: 180, h: 48, text: "" },
  { kind: "dividertext", w: 240, h: 24, text: "更多" },
  { kind: "skeleton", w: 200, h: 120, text: "" },
  { kind: "chipgroup", w: 220, h: 36, text: "全部 进行中 已完成" },
]
/** 尺寸/文案就地写死，不依赖 `data.ts` 的 PARTS（那张表正在被另一个 agent 扩） */
const mk = (kind: string, patch: Partial<CanvasComp> = {}, skin = "glass", m3p: Partial<M3Theme> = {}, live = false) => {
  const spec = NEW_PARTS.find((p) => p.kind === kind)!
  const { container } = render(
    <Node
      c={comp(kind as PartKind, { w: spec.w, h: spec.h, text: spec.text, ...patch })}
      skin={skin}
      m3={{ ...baseM3, ...m3p }}
      live={live ? { live: true } : undefined}
    />,
  )
  return container.innerHTML
}
/** 皮肤级差异必须在这 6 个「表面类」上看得见（其余只走统一令牌） */
const NEW_SURFACES = ["image", "camera", "map", "skeleton", "chipgroup", "dropdown"] as const
/** 数量统计：`.cls` 在 HTML 里出现几次 */
const countOf = (html: string, cls: string) => html.split(cls).length - 1

describe("m3node · 新增 12 个 kind · 专属分支", () => {
  it.each(NEW_PARTS.map((p) => p.kind))("kind=%s 不落末尾兜底分支", (kind) => {
    const html = mk(kind)
    expect(html.length, kind).toBeGreaterThan(0)
    // 专属标记：根节点带 `etd-<kind>` 类
    expect(html, kind).toContain("etd-" + kind)
    // 兜底分支的形态是「裸 etd-node + 一个 span 装 c.text」
    expect(html, kind).not.toMatch(/class="etd-node anim-[A-Za-z]+"[^>]*><span>/)
  })

  it("dropdown 收起态只有输入框，运行态才展开真实浮层", () => {
    const closed = mk("dropdown")
    expect(closed).toContain("etd-dropdown")
    expect(closed).not.toContain("etd-dropdown-menu")
    const open = mk("dropdown", { text: "按时间 按热度" }, "glass", {}, true)
    expect(open).toContain("etd-dropdown-menu")
    expect(open).toContain('role="listbox"')
    expect(open).toContain('role="option"')
    expect(open).toContain("按时间")
    expect(open).toContain("按热度")
  })

  it("image 是缩略图容器（c.src 或占位图）", () => {
    expect(mk("image")).toContain("<img")
    expect(mk("image", { src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" })).toContain("data:image/gif")
  })

  it("camera 与 image 区分：取景框四角 + 相机角标", () => {
    const cam = mk("camera")
    expect(cam).toContain("<img")
    expect(countOf(cam, "etd-camera-corner")).toBe(4)
    expect(cam).toContain("etd-camera-grid")
    expect(cam).toContain("etd-camera-badge")
    expect(cam).toContain("📷")
  })

  it("map 是纯 CSS 网格 + 定位针，不引任何地图库", () => {
    const map = mk("map")
    expect(map).toContain("etd-map-grid")
    expect(map).toContain("repeating-linear-gradient")
    expect(map).toContain("etd-map-pin")
    expect(map).not.toContain("<iframe")
    expect(map).not.toContain("http")
    // 定位针靠负 margin 居中，不靠 transform
    expect(map).toContain("margin-left: -9px")
  })

  it("linearbar / circularbar 的填充比例来自 c.text", () => {
    expect(mk("linearbar", { text: "60" })).toContain("width: 60%")
    expect(mk("circularbar", { text: "60" })).toContain("stroke-dasharray")
  })

  it("circularbar 用 SVG 圆环（stroke-dasharray），不是 transform 旋转", () => {
    const c = mk("circularbar", { text: "60%" })
    expect(c).toContain("<svg")
    expect(c).toContain('class="etd-circularbar-arc"')
    expect(c).toMatch(/stroke-dasharray="\d+(\.\d+)? \d+(\.\d+)?"/)
    expect(c).not.toContain("rotate")
  })

  it("loader 是带动画的环：默认 spin，c.anim 可覆盖", () => {
    expect(mk("loader")).toContain("anim-spin")
    expect(mk("loader")).toContain("etd-loader-ring")
    expect(mk("loader", { anim: "pulse" })).toContain("anim-pulse")
  })

  it("tabbar 是 3–4 个 tab，首个为激活态", () => {
    const html = mk("tabbar")
    expect(countOf(html, "etd-tabbar-item")).toBe(3)
    expect(html).toContain("etd-tabbar-item is-active")
    expect(html).toContain("首页")
    expect(countOf(mk("tabbar", { text: "a b c d" }), "etd-tabbar-item")).toBe(4)
  })

  it("avatargroup 负 margin 叠压，末位折进 +N", () => {
    const html = mk("avatargroup")
    expect(countOf(html, "etd-avatargroup-item")).toBe(4)
    expect(html).toContain("etd-avatargroup-more")
    expect(html).toContain("+2")
    expect(html).toContain("margin-left: -13px")
    expect(html).not.toContain("transform")
    // 总数 <= 4 时不出现 +N
    const few = mk("avatargroup", { text: "3" })
    expect(countOf(few, "etd-avatargroup-item")).toBe(3)
    expect(few).not.toContain("etd-avatargroup-more")
  })

  it("dividertext 是居中文字 + 左右横线", () => {
    const html = mk("dividertext")
    expect(countOf(html, "etd-dividertext-line")).toBe(2)
    expect(html).toContain("etd-dividertext-label")
    expect(html).toContain("更多")
  })

  it("skeleton 是 2–3 行不同宽度的占位块 + 微光扫过", () => {
    const html = mk("skeleton")
    expect(countOf(html, "etd-skeleton-bar")).toBe(3)
    expect(html).toContain("etd-skeleton-sheen")
    expect(html).toContain("fxshift")
  })

  it("chipgroup 是 2–4 个筛选标签，首个为激活态", () => {
    const html = mk("chipgroup")
    expect(countOf(html, "etd-chipgroup-item")).toBe(3)
    expect(html).toContain("etd-chipgroup-item is-active")
    expect(html).toContain("全部")
    expect(countOf(mk("chipgroup", { text: "a b c d e" }), "etd-chipgroup-item")).toBe(4)
  })
})

describe("m3node · 新增 12 个 kind · 皮肤", () => {
  it("表面类的圆角与阴影在四套皮肤下互不相同", () => {
    for (const k of NEW_SURFACES) {
      const radii = new Set(SKINS.map((s) => cssOf(mk(k, {}, s), "border-radius")))
      const shadows = new Set(SKINS.map((s) => cssOf(mk(k, {}, s), "box-shadow")))
      expect(radii.size, `${k} 只有 ${radii.size} 种圆角`).toBe(SKINS.length)
      expect(shadows.size, `${k} 只有 ${shadows.size} 种阴影`).toBe(SKINS.length)
    }
  })

  it("12 个新 kind 的圆角全部走皮肤倍率（没有写死值）", () => {
    for (const p of NEW_PARTS) {
      const radii = new Set(SKINS.map((s) => cssOf(mk(p.kind, {}, s), "border-radius")))
      expect(radii.size, `${p.kind} 只有 ${radii.size} 种圆角`).toBe(SKINS.length)
    }
  })

  it("glass 与 clay 的表面类都带模糊，mui/wild 不带", () => {
    for (const k of NEW_SURFACES) {
      expect(mk(k, {}, "glass"), k).toContain("blur(14px)")
      expect(mk(k, {}, "clay"), k).toContain("blur(22px)")
      for (const s of ["mui", "wild"] as const) expect(mk(k, {}, s), k + "@" + s).not.toContain("backdrop-filter")
    }
  })

  it("狂野是方角 + 蓝硬边阴影，clay 胶囊", () => {
    expect(cssOf(mk("image", {}, "wild"), "border-radius")).toBe("0px")
    expect(cssOf(mk("image", {}, "wild"), "box-shadow")).toContain("3px 3px 0")
    expect(cssOf(mk("skeleton", {}, "wild"), "border-radius")).toBe("0px")
    expect(cssOf(mk("chipgroup", {}, "clay"), "border-radius")).toContain("999px")
  })

  it("狂野的进度环是方头、无药丸", () => {
    expect(mk("circularbar", { text: "60" }, "wild")).toContain('stroke-linecap="butt"')
    expect(mk("circularbar", { text: "60" }, "clay")).toContain('stroke-linecap="round"')
  })

  it("12 个新 kind × 四套皮肤的 style 里没有 transform / rotate / skew", () => {
    for (const p of NEW_PARTS)
      for (const s of SKINS) {
        const h = mk(p.kind, {}, s)
        expect(h, `${p.kind}@${s}`).not.toContain("transform")
        expect(h, `${p.kind}@${s}`).not.toContain("rotate")
        expect(h, `${p.kind}@${s}`).not.toContain("skew")
      }
  })

  it("描边绝不混进 box-shadow（solid 不是 box-shadow 的合法关键字）", () => {
    for (const p of NEW_PARTS)
      for (const s of SKINS)
        for (const d of mk(p.kind, {}, s).match(/box-shadow:\s*([^;]+)/g) || [])
          expect(d, `${p.kind}@${s}`).not.toMatch(/\bsolid\b/)
  })
})

describe("m3node · 新增 12 个 kind · 动画属性", () => {
  it("loader 的 duration / delay / loop 真的进 style", () => {
    const html = mk("loader", { duration: 900, delay: 120, loop: true })
    expect(html).toContain("animation-duration: 900ms")
    expect(html).toContain("animation-delay: 120ms")
    expect(html).toContain("animation-iteration-count: infinite")
    expect(mk("loader", { duration: 300, delay: 0, loop: false })).toContain("animation-iteration-count: 1")
  })

  it("skeleton 的微光扫过走 CSS 关键帧（fxshift），时长/延迟进 style", () => {
    const html = mk("skeleton", { duration: 1400, delay: 80 })
    expect(html).toContain("fxshift")
    expect(html).toContain("animation-duration: 1400ms")
    expect(html).toContain("animation-delay: 80ms")
    expect(html).toContain("animation-iteration-count: infinite")
    // 微光在关键帧里动 background-position，本体 style 里不该有 transform
    expect(html).not.toContain("transform")
  })

  it("12 个新 kind 都保留 c.anim 的 class 入口", () => {
    for (const p of NEW_PARTS) expect(mk(p.kind, { anim: "fadeIn" }), p.kind).toContain("anim-fadeIn")
  })
})

describe("m3node · 新增 12 个 kind · 进度解析", () => {
  it("带不带百分号，渲染结果逐字节一致", () => {
    for (const k of ["linearbar", "circularbar"] as const) {
      expect(mk(k, { text: "60" })).toBe(mk(k, { text: "60%" }))
      expect(mk(k, { text: "60" }), k).toBe(mk(k, { text: " 60 % " }))
    }
  })

  it("非法值回落到默认 64% 且不抛错", () => {
    const arc = (text: string) => (mk("circularbar", { text }).match(/stroke-dasharray="([^"]*)"/) || [])[1] || ""
    const fallback = arc("")
    expect(mk("circularbar", { text: "" })).toContain("64%")
    expect(fallback).toMatch(/^12\d/)
    for (const bad of ["", "   ", "上传中", "??", "-", "NaN"]) {
      expect(() => mk("linearbar", { text: bad }), bad).not.toThrow()
      expect(() => mk("circularbar", { text: bad }), bad).not.toThrow()
      expect(mk("linearbar", { text: bad }), bad).toContain("width: 64%")
      expect(arc(bad), bad).toBe(fallback)
    }
  })

  it("越界值被夹取，不会画出负宽度或超长弧", () => {
    expect(mk("linearbar", { text: "-20" })).toContain("width: 0%")
    expect(mk("linearbar", { text: "180%" })).toContain("width: 100%")
    expect(mk("circularbar", { text: "180%" })).not.toContain("stroke-dasharray=\"0 ")
  })

  it("c.text 是纯标签时，标签照常显示（不被百分比吃掉）", () => {
    expect(mk("linearbar", { text: "上传中" })).toContain("上传中")
  })
})

describe("m3node · 新增 12 个 kind · 未污染外部内容", () => {
  it("html / licon / bg 仍是四套皮肤逐字节一致且零材质", () => {
    for (const k of ["html", "licon", "bg"] as const) {
      const patch = k === "html" ? { htmlCode: "<b>hi</b>" } : {}
      const base = renderSkin(k, "glass", patch)
      for (const s of SKINS) {
        expect(renderSkin(k, s, patch), `${k}@${s}`).toBe(base)
        expect(cssOf(renderSkin(k, s, patch), "box-shadow"), `${k}@${s}`).toBe("none")
      }
    }
  })

  it("外部内容不带上新 kind 的 `etd-` 专属类", () => {
    for (const k of ["html", "licon", "bg"] as const) {
      const html = renderSkin(k, "wild")
      expect(html, k).not.toContain("etd-" + k)
      expect(html).toContain('class="etd-node')
    }
  })
})

describe("m3node · 资源型组件", () => {
  it("html 组件用 sandbox iframe 渲染，且不执行脚本", () => {
    const html = renderTo("html", { htmlCode: "<b>hi</b><script>alert(1)</script>" })
    expect(html).toContain("iframe")
    expect(html).toContain('sandbox=""')
  })

  it("licon 未知图标名降级为首字母", () => {
    const html = renderTo("licon", { htmlId: "not-a-real-icon", text: "Zebra" })
    expect(html).toContain("Z")
  })
})
