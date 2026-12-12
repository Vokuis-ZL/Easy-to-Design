import { describe, expect, it } from "vitest"
import { act, render } from "@testing-library/react"
import { Node } from "./node"
import type { CanvasComp, M3Theme, PartKind } from "./types"
import { comp, doc, page } from "./test/factory"
import { TPLS } from "./templates"
import { BRAND_TPLS } from "./brand-templates"
import { canStyleKind, ovColorOf, sanitizeStyleColor, STYLE_KINDS } from "./lib/spec"
import { StoreProvider } from "./store"
import { useStore } from "./store/context"
import type { Store } from "./store/types"
import { G11nProvider } from "./components/G11n"
import { ToastProvider } from "./components/Toast"
import { KEY } from "./store/persist"

const baseM3: M3Theme = {
  preset: "ink",
  dark: false,
  contrast: "standard",
  shape: "rounded",
  font: "roboto",
  emphasized: false,
  motion: "standard",
}

const renderTo = (kind: "bg" | "box" | "card" | "button", patch: Partial<CanvasComp> = {}, m3: Partial<M3Theme> = {}) => {
  const { container } = render(<Node c={comp(kind, patch)} skin="glass" m3={{ ...baseM3, ...m3 }} />)
  return container.innerHTML
}

/** jsdom 把 `#000000` 归一化成 `rgb(0, 0, 0)`，且序列化时冒号后带空格 —— 断言前先归一化 */
const cssBg = (v: string) => {
  const el = document.createElement("div")
  el.style.background = v
  return `background: ${el.style.background}`
}

/* ------------------------------------------------------------------ *
 * store 测试脚手架：挂 Provider，拿到 api，在 act 里调动作后回读 doc
 * ------------------------------------------------------------------ */
/**
 * 挂一个空 store，把 api 交给 fn 跑动作。
 * 返回的 `latest()` 读的是**最近一次渲染**的 doc —— api 是渲染产物，
 * 直接在 act 回调里读 api.doc 拿到的是动作前的旧快照。
 */
function withStore(fn: (api: Store) => void): () => { comps: CanvasComp[]; canUndo: boolean } {
  let api: Store | null = null
  let latest: { comps: CanvasComp[]; canUndo: boolean } = { comps: [], canUndo: false }
  function Grab() {
    const s = useStore()
    api = s
    latest = { comps: s.doc.pages.flatMap((p) => p.comps), canUndo: s.canUndo }
    return null
  }
  localStorage.setItem(
    KEY,
    JSON.stringify(
      doc({ pages: [page({ id: "p1", name: "Home", w: 412, h: 892, comps: [] })], activePage: "p1" }),
    ),
  )
  render(
    <StoreProvider>
      <G11nProvider initial="en">
        <ToastProvider>
          <Grab />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
  act(() => {
    if (!api) throw new Error("store 未挂上")
    fn(api as Store)
  })
  return () => latest
}

/* ------------------------------------------------------------------ */

describe("style · 颜色白名单 sanitizeStyleColor", () => {
  it("接受合法颜色", () => {
    for (const v of [
      "#000",
      "#000000",
      "#FFFFFF",
      "#ffffffff",
      "rgb(0,0,0)",
      "rgba(0, 0, 0, .5)",
      "rgb(10% 20% 30%)",
      "transparent",
      "currentColor",
      "  #000000  ",
    ])
      expect(sanitizeStyleColor(v), v).not.toBe("")
  })

  it("拒绝注入与非法值（安全回归）", () => {
    for (const v of [
      "url(javascript:alert(1))",
      "expression(alert(1))",
      "red; position:fixed",
      "#000; background-image:url(x)",
      "rgb(0,0,0)) ; } body{display:none",
      "var(--x)",
      "red",
      "0",
      "#00",
      "#0000000",
      "rgb(0,0,0",
      "javascript:alert(1)",
      "a".repeat(41),
    ])
      expect(sanitizeStyleColor(v), v).toBe("")
  })

  it("空值 / 非字符串回落", () => {
    expect(sanitizeStyleColor(undefined)).toBe("")
    expect(sanitizeStyleColor(null)).toBe("")
    expect(sanitizeStyleColor("")).toBe("")
  })
})

describe("style · kind 白名单", () => {
  it("STYLE_KINDS 只含整块纯色的 kind", () => {
    expect([...STYLE_KINDS].sort()).toEqual(["bg", "box", "card"])
    for (const k of ["button", "primary", "ghost", "text", "title", "cover", "badge"]) expect(canStyleKind(k), k).toBe(false)
  })

  it("ovColorOf 对非白名单 kind 一律返回空", () => {
    expect(ovColorOf("button", "#000")).toBe("")
    expect(ovColorOf("cover", "#000")).toBe("")
    expect(ovColorOf("bg", "#000")).toBe("#000")
    expect(ovColorOf("bg", "expression(x)")).toBe("")
  })
})

describe("style · m3node 渲染", () => {
  it("style 存在时 bg 的 background 就是该值，且不铺占位图", () => {
    const html = renderTo("bg", { style: "#000000" })
    expect(html).toContain(cssBg("#000000"))
    expect(html).not.toContain("<img")
  })

  it("style 为 undefined 时渲染与改动前逐字节一致", () => {
    expect(renderTo("bg", {})).toBe(renderTo("bg", { style: undefined }))
    expect(renderTo("bg", {})).toContain("<img")
    for (const k of ["box", "card", "button"] as const) expect(renderTo(k, {})).toBe(renderTo(k, { style: undefined }))
  })

  it("非法颜色值一律不改变渲染结果（安全回归）", () => {
    const base = renderTo("bg", {})
    for (const v of ["url(javascript:alert(1))", "expression(alert(1))", "red; position:fixed", "var(--x)", "#000;z-index:9999"]) {
      expect(renderTo("bg", { style: v }), v).toBe(base)
    }
    const boxBase = renderTo("box", {})
    expect(renderTo("box", { style: "red; position:fixed" })).toBe(boxBase)
    const cardBase = renderTo("card", {})
    expect(renderTo("card", { style: "expression(x)" })).toBe(cardBase)
  })

  it("非白名单 kind 的 style 被忽略", () => {
    const base = renderTo("button", {})
    expect(renderTo("button", { style: "#000000" })).toBe(base)
  })

  it("边界：transparent 与 3 位 hex 都能应用", () => {
    expect(renderTo("bg", { style: "transparent" })).toContain(cssBg("transparent"))
    expect(renderTo("bg", { style: "#000" })).toContain(cssBg("#000"))
  })

  it("box / card 也接受 style 覆写", () => {
    expect(renderTo("box", { style: "rgb(1, 2, 3)" })).toContain(cssBg("rgb(1, 2, 3)"))
    expect(renderTo("card", { style: "#101010" })).toContain(cssBg("#101010"))
  })

  it("bg 带 src 时仍然渲染图片（style 只是底色）", () => {
    const html = renderTo("bg", { style: "#000000", src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" })
    expect(html).toContain("<img")
    expect(html).toContain(cssBg("#000000"))
  })

  it("既有 bg 渲染仍然正常（回归）", () => {
    expect(renderTo("bg", {}, { dark: true })).toContain("<img")
    expect(renderTo("bg", {}, { shape: "square" })).toContain("<img")
  })
})

describe("style · 新增 12 个 kind 不开 style 后门", () => {
  const NEW = [
    "dropdown", "image", "camera", "map", "linearbar", "circularbar",
    "loader", "tabbar", "avatargroup", "dividertext", "skeleton", "chipgroup",
  ]
  const mkNew = (kind: string, patch: Partial<CanvasComp> = {}) => {
    const { container } = render(<Node c={comp(kind as PartKind, { w: 200, h: 140, ...patch })} skin="glass" m3={baseM3} />)
    return container.innerHTML
  }
  it("STYLE_KINDS 仍然只有 bg / box / card（新增 kind 不许私开后门）", () => {
    for (const k of NEW) {
      expect(canStyleKind(k), k).toBe(false)
      expect(ovColorOf(k, "#000000"), k).toBe("")
    }
  })
  it("style 无论合法非法都不改变新 kind 的渲染", () => {
    for (const k of NEW) {
      for (const v of ["#000000", "url(javascript:alert(1))", "red; position:fixed", ""]) {
        expect(mkNew(k, { style: v }), `${k}@${v}`).toBe(mkNew(k))
      }
    }
  })
})

describe("style · 模板与品牌模板数据", () => {
  it("DJI 模板里存在纯黑 bg hero", () => {
    const dji = BRAND_TPLS.find((t) => t.brandId === "dji")!
    const heroes = dji.items.filter((i) => i.kind === "bg" && sanitizeStyleColor(i.style).toLowerCase() === "#000000")
    expect(heroes.length).toBeGreaterThanOrEqual(1)
  })

  it("除 DJI 黑 hero 外，其余品牌模板都不引入 style", () => {
    for (const t of BRAND_TPLS.filter((x) => x.brandId !== "dji"))
      for (const i of t.items) expect(i.style, `${t.id}:${i.kind}`).toBeUndefined()
  })

  it("A 轮模板的 style 全部落在 bg/box/card 上（其余 kind 一律不许出现）", () => {
    // A 轮模板的卡片底色合法地用上了 `box` + `style`（STYLE_KINDS 白名单内，
    // 取值过 sanitizeStyleColor 三道闸）。
    //
    //  为什么不把断言整个删掉：`style` 是模板层唯一的自定义视觉出口
    // （AGENTS.md 不变量 10），一旦没有守卫，它会悄悄蔓延到
    // title / button / input 这些有既有视觉语义的 kind 上，
    // 覆盖掉令牌推导 —— 那才是真正的事故。
    // 所以守卫从「有无」升级为「**用在哪**」：
    // 允许 bg/box/card（纯容器类），禁止其余 44 个 kind。
    for (const t of TPLS)
      for (const i of t.items)
        if (i.style !== undefined)
          expect(
            canStyleKind(i.kind),
            `${t.id}:${i.kind} 用了 style，但 ${i.kind} 不在 STYLE_KINDS 白名单内`,
          ).toBe(true)
  })

  it("模板里出现的 style 全部合法且 kind 在白名单内", () => {
    for (const t of [...TPLS, ...BRAND_TPLS])
      for (const i of t.items)
        if (i.style !== undefined) {
          expect(sanitizeStyleColor(i.style), `${t.id}:${i.kind}`).not.toBe("")
          expect(canStyleKind(i.kind), `${t.id}:${i.kind}`).toBe(true)
        }
  })
})

describe("style · store 透传", () => {
  it("applyTemplate 把 style 写进 comp", () => {
    const comps = withStore((api) => {
      api.applyTemplate("纯黑 hero", "#FFFFFF", [
        { kind: "bg", x: 0, y: 0, w: 412, h: 300, style: "#000000" },
        { kind: "title", x: 16, y: 320, w: 300, h: 48, text: "hi" },
      ])
    })
    const list = comps().comps
    expect(list.find((c) => c.kind === "bg")?.style).toBe("#000000")
    expect(list.find((c) => c.kind === "title")?.style).toBeUndefined()
  })

  it("applyBrandTemplate 把 style 写进 comp", () => {
    const comps = withStore((api) => {
      const dji = BRAND_TPLS.find((t) => t.brandId === "dji")!
      api.applyBrandTemplate({ brandId: dji.brandId, name: dji.name, w: dji.w, h: dji.h, bg: dji.bg, items: dji.items })
    })
    const heroes = comps().comps.filter((c) => c.kind === "bg" && c.style)
    expect(heroes.length).toBeGreaterThanOrEqual(1)
    expect(heroes[0].style).toBe("#000000")
  })

  it("style 被截断到 40 字符，超长不落库", () => {
    const comps = withStore((api) => {
      api.applyTemplate("x", "#FFFFFF", [{ kind: "bg", x: 0, y: 0, w: 412, h: 300, style: "a".repeat(80) }])
    })
    expect(comps().comps[0].style).toBe("a".repeat(40))
  })

  it("模板层不传 style 时 comp 上没有该键（不改变既有工程形状）", () => {
    const comps = withStore((api) => {
      api.applyTemplate("y", "#FFFFFF", [{ kind: "title", x: 16, y: 16, w: 200, h: 40, text: "t" }])
    })
    expect("style" in comps().comps[0]).toBe(false)
  })

  it("撤销语义不变：applyTemplate 仍进撤销栈，且 undo 能把 style 一起退掉", () => {
    const st = withStore((api) => {
      api.applyTemplate("z", "#FFFFFF", [{ kind: "bg", x: 0, y: 0, w: 412, h: 300, style: "#000000" }])
    })
    expect(st().comps.length).toBeGreaterThan(0)
    // 第二次挂载里跑 apply → undo，确认 style 不破坏撤销栈
    const st2 = withStore((api) => {
      api.applyTemplate("z2", "#FFFFFF", [{ kind: "bg", x: 0, y: 0, w: 412, h: 300, style: "#000000" }])
      api.undo()
    })
    expect(st2().comps.filter((c) => c.style)).toHaveLength(0)
  })
})
