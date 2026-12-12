import type { CanvasComp, Doc, Page, PartKind } from "../../types"
import { uid } from "../../data"
import { mkPage } from "../../store/persist"
import { PALETTE_SPECS, specOf } from "../spec"

/** 模型可以使用的组件集合：调色板内的真实组件（不含需要外部代码的 html/fxbg） */
export const AI_KINDS: PartKind[] = PALETTE_SPECS.map((s) => s.kind)

export const VARIANTS = ["filled", "tonal", "elevated", "outlined", "text"] as const

export interface AiNode {
  kind: PartKind
  x: number
  y: number
  w: number
  h: number
  text?: string
  note?: string
  variant?: string
  toggle?: boolean
  anim?: string
  /** 目标屏幕：索引（从 0 开始）或屏幕名称 */
  link?: number | string
}

export interface AiScreen {
  name: string
  w: number
  h: number
  bg: string
  nodes: AiNode[]
}

export interface AiDesign {
  title: string
  brief: string
  screens: AiScreen[]
}

export interface DesignIssue {
  level: "error" | "warn"
  path: string
  message: string
}

export interface ValidateOptions {
  screenW?: number
  screenH?: number
  maxScreens?: number
  maxNodesPerScreen?: number
  allowedKinds?: string[]
  /** 严格模式：出现未知组件即判为失败 */
  strict?: boolean
}

export interface ValidateResult {
  ok: boolean
  design: AiDesign
  issues: DesignIssue[]
  dropped: number
}

const GRID = 4
const DEF_W = 412
const DEF_H = 892
const DEF_BG = "#FEF7FF"
const TEXT_MAX = 80

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null)

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const snap = (v: number) => Math.round(v / GRID) * GRID

function normalizeNode(raw: unknown, path: string, allowed: Set<string>, W: number, H: number, issues: DesignIssue[]): AiNode | null {
  if (!raw || typeof raw !== "object") {
    issues.push({ level: "warn", path, message: "节点不是对象，已丢弃" })
    return null
  }
  const r = raw as Record<string, unknown>
  const kind = typeof r.kind === "string" ? r.kind : ""
  if (!kind || !allowed.has(kind)) {
    issues.push({ level: "warn", path, message: "未知组件类型 " + JSON.stringify(kind) + "，已丢弃" })
    return null
  }
  const spec = specOf(kind)
  let w = num(r.w) ?? spec.w
  let h = num(r.h) ?? spec.h
  w = clamp(snap(w), 8, W)
  h = clamp(snap(h), 8, H)
  let x = snap(num(r.x) ?? 0)
  let y = snap(num(r.y) ?? 0)
  x = clamp(x, 0, Math.max(0, W - w))
  y = clamp(y, 0, Math.max(0, H - h))

  const text = typeof r.text === "string" ? r.text.slice(0, TEXT_MAX) : undefined
  const note = typeof r.note === "string" ? r.note.slice(0, 160) : undefined
  const variant = typeof r.variant === "string" && (VARIANTS as readonly string[]).includes(r.variant) ? r.variant : undefined
  const anim = typeof r.anim === "string" && r.anim !== "none" ? r.anim.slice(0, 32) : undefined
  const toggle = typeof r.toggle === "boolean" ? r.toggle : undefined
  const link =
    typeof r.link === "number" && Number.isInteger(r.link) && r.link >= 0
      ? r.link
      : typeof r.link === "string" && r.link.trim()
        ? r.link.trim().slice(0, 40)
        : undefined

  const node: AiNode = { kind: kind as PartKind, x, y, w, h }
  if (text !== undefined) node.text = text
  if (note !== undefined) node.note = note
  if (variant !== undefined) node.variant = variant
  if (anim !== undefined) node.anim = anim
  if (toggle !== undefined) node.toggle = toggle
  if (link !== undefined) node.link = link
  return node
}

export function validateDesign(value: unknown, opts: ValidateOptions = {}): ValidateResult {
  const issues: DesignIssue[] = []
  const allowed = new Set(opts.allowedKinds || AI_KINDS)
  const maxScreens = opts.maxScreens ?? 8
  const maxNodes = opts.maxNodesPerScreen ?? 60
  const DEF_W2 = opts.screenW ?? DEF_W
  const DEF_H2 = opts.screenH ?? DEF_H

  const empty: AiDesign = { title: "", brief: "", screens: [] }

  let raw: unknown = value
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw)
    } catch {
      return { ok: false, design: empty, issues: [{ level: "error", path: "$", message: "不是合法 JSON" }], dropped: 0 }
    }
  }
  if (!raw || typeof raw !== "object") {
    return { ok: false, design: empty, issues: [{ level: "error", path: "$", message: "顶层不是对象" }], dropped: 0 }
  }
  let r = raw as Record<string, unknown>
  // 宽容：允许 {design:{...}} 或 {screens:[...]} 作为根
  if (!Array.isArray(r.screens) && r.design && typeof r.design === "object") r = r.design as Record<string, unknown>
  if (!Array.isArray(r.screens)) {
    return { ok: false, design: empty, issues: [{ level: "error", path: "$.screens", message: "缺少 screens 数组" }], dropped: 0 }
  }

  const screensRaw = (r.screens as unknown[]).slice(0, maxScreens)
  if ((r.screens as unknown[]).length > maxScreens) {
    issues.push({ level: "warn", path: "$.screens", message: "屏幕数超过上限 " + maxScreens + "，已截断" })
  }
  if (!screensRaw.length) {
    return { ok: false, design: empty, issues: [{ level: "error", path: "$.screens", message: "没有屏幕" }], dropped: 0 }
  }

  let dropped = 0
  const screens: AiScreen[] = screensRaw.map((s, i) => {
    const path = "$.screens[" + i + "]"
    const sp = (s && typeof s === "object" ? s : {}) as Record<string, unknown>
    const W = clamp(num(sp.w) ?? DEF_W2, 120, 4096)
    const H = clamp(num(sp.h) ?? DEF_H2, 120, 4096)
    const name = typeof sp.name === "string" && sp.name.trim() ? sp.name.trim().slice(0, 24) : "页面 " + (i + 1)
    const bg = typeof sp.bg === "string" && /^#?[0-9a-fA-F]{3,8}$/.test(sp.bg.trim()) ? sp.bg.trim() : DEF_BG
    const nodesRaw = Array.isArray(sp.nodes) ? (sp.nodes as unknown[]).slice(0, maxNodes) : []
    if (Array.isArray(sp.nodes) && sp.nodes.length > maxNodes) {
      issues.push({ level: "warn", path: path + ".nodes", message: "节点数超过上限 " + maxNodes + "，已截断" })
    }
    const nodes: AiNode[] = []
    nodesRaw.forEach((n, j) => {
      const node = normalizeNode(n, path + ".nodes[" + j + "]", allowed, W, H, issues)
      if (node) nodes.push(node)
      else dropped++
    })
    return { name, w: W, h: H, bg, nodes }
  })

  const design: AiDesign = {
    title: typeof r.title === "string" ? r.title.slice(0, 80) : "",
    brief: typeof r.brief === "string" ? r.brief.slice(0, 400) : "",
    screens,
  }

  const hasContent = screens.some((s) => s.nodes.length > 0)
  if (!hasContent) issues.push({ level: "error", path: "$", message: "所有屏幕都没有有效节点" })

  const errors = issues.filter((x) => x.level === "error").length
  const ok = (opts.strict ? issues.length === 0 : errors === 0) && hasContent
  return { ok, design, issues, dropped }
}

function compFromAi(n: AiNode, id: string): CanvasComp {
  const spec = specOf(n.kind)
  return {
    id,
    kind: n.kind,
    x: n.x,
    y: n.y,
    w: n.w,
    h: n.h,
    text: n.text !== undefined ? n.text : spec.text,
    icon: "",
    src: "",
    variant: n.variant || "filled",
    anim: n.anim || "none",
    duration: 600,
    delay: 0,
    loop: false,
    radius: n.kind === "avatar" || n.kind === "fab" || n.kind === "iconbtn" ? 999 : 16,
    link: "",
    back: false,
    gid: "",
    locked: false,
    note: n.note || "",
    on: n.toggle === undefined ? true : !n.toggle,
    htmlId: "",
    htmlCode: "",
  }
}

export interface DesignToPagesOptions {
  startX?: number
  gap?: number
}

/** 把校验后的设计转成页面数组；link 在页面 id 建立后回填 */
export function designToPages(design: AiDesign, opts: DesignToPagesOptions = {}): Page[] {
  const gap = opts.gap ?? 160
  let x = opts.startX ?? 0
  const pages: Page[] = []
  const idByIndex: string[] = []
  const idByName = new Map<string, string>()

  design.screens.forEach((s) => {
    const id = "page" + uid()
    idByIndex.push(id)
    if (!idByName.has(s.name)) idByName.set(s.name, id)
    const comps = s.nodes.map((n) => compFromAi(n, "c" + uid()))
    const page: Page = { ...mkPage(id, s.name, x), w: s.w, h: s.h, bg: s.bg, comps }
    x += s.w + gap
    pages.push(page)
  })

  design.screens.forEach((s, i) => {
    const page = pages[i]
    s.nodes.forEach((n, j) => {
      if (n.link === undefined) return
      let target = ""
      if (typeof n.link === "number") target = idByIndex[n.link] || ""
      else target = idByName.get(n.link) || (idByIndex.includes(n.link) ? n.link : "")
      if (target && target !== page.id) page.comps[j].link = target
    })
  })

  return pages
}

export interface DesignToDocResult {
  doc: Doc
  addedPages: number
  warnings: string[]
}

export function designToDoc(design: AiDesign, base: Doc, mode: "append" | "replace-active" = "append"): DesignToDocResult {
  const warnings: string[] = []
  if (mode === "replace-active") {
    const generated = designToPages(design, { startX: 0 })
    const target = generated[0]
    if (!target) return { doc: base, addedPages: 0, warnings: ["设计为空"] }
    const nameToId = new Map(base.pages.map((p) => [p.name, p.id]))
    const genIdToIndex = new Map(generated.map((p, i) => [p.id, i]))
    const comps = target.comps.map((c) => {
      if (!c.link) return c
      const idx = genIdToIndex.get(c.link)
      if (idx === undefined || idx === 0) return { ...c, link: "" }
      const name = design.screens[idx] ? design.screens[idx].name : ""
      return { ...c, link: nameToId.get(name) || "" }
    })
    const pages = base.pages.map((p) =>
      p.id === base.activePage ? { ...p, comps, w: target.w, h: target.h, bg: target.bg } : p,
    )
    return { doc: { ...base, pages, selected: "" }, addedPages: 0, warnings }
  }

  const maxR = base.pages.length ? Math.max(...base.pages.map((p) => p.x + p.w)) : 0
  const pages = designToPages(design, { startX: maxR + 160 })
  const first = pages[0]
  const doc: Doc = { ...base, pages: [...base.pages, ...pages], activePage: first ? first.id : base.activePage, selected: "" }
  return { doc, addedPages: pages.length, warnings }
}

export function designStats(design: AiDesign): { screens: number; nodes: number; links: number } {
  let nodes = 0
  let links = 0
  for (const s of design.screens) {
    nodes += s.nodes.length
    links += s.nodes.filter((n) => n.link !== undefined).length
  }
  return { screens: design.screens.length, nodes, links }
}
