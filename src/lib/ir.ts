import type { CanvasComp, Doc, M3Theme, Page } from "../types"
import { PARTS } from "../data"
import { famOf, variantStyle } from "../material"
import {
  buildTokens,
  colorPathOf,
  colorRoleName,
  textScaleOf,
  type TextRole,
  type TokenBundle,
  type TokenLayer,
  type TokenType,
} from "./tokens"
import { fontFor, paletteFor, seedOf, type PaletteInput } from "./palette"
import type { CompAction } from "./actions"
import { actionOf, sanitizeUrl } from "./actions"
import type { Palette } from "./color"
import type { PromptInput, PromptNode, PromptScreen } from "./prompt"
import { KIND_SPECS, ovColorOf } from "./spec"

/**
 * Export targets.
 *
 * `web` and `react` are deliberately **two** targets rather than one. They used to be a
 * single `web` (which secretly meant React) plus a separate `html`, which made "is this a
 * React project?" unanswerable — and that question is load-bearing: the inspiration library
 * only offers the React demos when the project targets React, because those demos *are*
 * React components and only a React build can host them. Folding React into `web` made that
 * gate ambiguous, so the split is explicit now and `html` is gone (its exporter is `web`).
 */
export type Platform = "android" | "ios" | "miniprogram" | "web" | "react" | "flutter"

export const ALL_PLATFORMS: Platform[] = ["android", "ios", "web", "react", "miniprogram", "flutter"]

export const PLATFORM_ORDER: Platform[] = ["android", "ios", "miniprogram", "web", "react", "flutter"]

export interface IrSemantics {
  tag: string
  role: string
  interactive: boolean
  text?: TextRole
}

/** 由 spec.ts 单一真相派生，禁止在此重复声明组件语义 */
export const SEMANTICS: Record<string, IrSemantics> = Object.fromEntries(
  KIND_SPECS.map((s) => [s.kind, s.semantics as IrSemantics]),
)

export const FALLBACK_SEMANTICS: IrSemantics = { tag: "div", role: "group", interactive: false }

export const semanticsOf = (kind: string): IrSemantics => SEMANTICS[kind] || FALLBACK_SEMANTICS

export interface IrFrame {
  x: number
  y: number
  w: number
  h: number
}

export interface IrFont {
  role: TextRole
  size: number
  weight: number
  line: number
  tracking: number
}

export interface IrBorder {
  width: number
  color: string
}

export interface IrStyle {
  fill: string | null
  ink: string | null
  radius: number
  border: IrBorder | null
  elevation: number
  opacity: number
  font: IrFont | null
}

export interface IrMotion {
  name: string
  duration: number
  delay: number
  loop: boolean
}

export interface IrInteraction {
  to: string
  transition: string
  back: boolean
}

export interface IrComposite {
  items: { id: string; label: string }[]
  selected: number
}

export interface IrContent {
  text: string
  supporting: string
  icon: string
  image: string
  htmlCode: string
  assetId: string
}

export interface IrNode {
  id: string
  kind: string
  tag: string
  role: string
  interactive: boolean
  frame: IrFrame
  style: IrStyle
  content: IrContent
  composite: IrComposite | null
  a11y: { role: string; label: string; state: string }
  motion: IrMotion | null
  interaction: IrInteraction | null
  variant: string
  toggle: boolean
  note: string
  group: string
  locked: boolean
  z: number
  /** 作者显式指定的整块纯色（来自 `CanvasComp.style`，经 `ovColorOf` 过滤）。
   *  与 `style.fill` 并存：`fill` 是令牌推导出来的，这个是作者手写的，
   *  导出器在 `fillOverride` 存在时优先用它。刻意不合并进 `fill` ——
   *  两者语义不同，混在一起令牌 diff 与 DTCG 导出会开始说谎。
   *  只有 `style` 合法且 kind 在 `STYLE_KINDS` 里时才有值，否则键不写。 */
  fillOverride?: string
  /** 组件动作（点击/切换后发生什么），由 `actionOf()` 从 `action` 或旧 `link`/`back` 推导。
   *  **kind === "none" 时不写这个键** —— 避免无动作的文档在产物里多出噪声行。
   *  `goto` 与旧的 `interaction` 等价（同一份输入产出同一段平台代码），
   *  其余 kind（url/toggle/sheet/toast/scroll/back）是 `interaction` 表达不了的新能力。 */
  action?: CompAction
}

export interface IrScreen {
  id: string
  name: string
  w: number
  h: number
  bg: string
  bgSize: string
  bgCls: string
  swipe: { left: string; right: string; up: string; down: string }
  nodes: IrNode[]
}

export interface IrFlow {
  from: string
  to: string
  trigger: "tap" | "swipe"
  transition: string
}

export interface IrGroup {
  id: string
  axis: "x" | "y"
  nodeIds: string[]
}

export interface IrTheme {
  skin: string
  shape: string
  font: string
  fontFamily: string
  dark: boolean
  contrast: string
  motion: string
  emphasized: boolean
  seed: string
}

export interface IrToken {
  path: string
  value: string
  type: TokenType
  layer: TokenLayer
  ref?: string
}

/** 品牌语义快照：可选，导出器/令牌层据此消费品牌而不是文档 preset */
export interface IrBrand {
  id: string
  name: string
  primary: string
  bg: string
  ink: string
  radius: number
  font: string
  dark: boolean
  category: string
}

export interface Ir {
  meta: {
    title: string
    brief: string
    platform: Platform
  }
  /** 缺品牌时为 undefined，保持向后兼容 */
  brand?: IrBrand
  theme: IrTheme
  palettes: { light: Palette; dark: Palette }
  tokens: IrToken[]
  screens: IrScreen[]
  flow: IrFlow[]
  groups: IrGroup[]
  activeScreenId: string
}

export function bundleOf(ir: Ir, mode?: "light" | "dark"): TokenBundle {
  const active: "light" | "dark" = mode || (ir.theme.dark ? "dark" : "light")
  return {
    tokens: ir.tokens.map((t) => ({
      path: t.path,
      value: t.value,
      type: t.type,
      layer: t.layer,
      ...(t.ref ? { ref: t.ref } : {}),
    })),
    scheme: active === "dark" ? ir.palettes.dark : ir.palettes.light,
    dark: active === "dark",
    shape: ir.theme.shape === "square" || ir.theme.shape === "full" ? ir.theme.shape : "rounded",
  }
}

export interface DocToIrOptions {
  platform?: Platform
  title?: string
  brief?: string
  activeScreenId?: string
}

const ELEVATED_KINDS = new Set(["card", "dialog", "fabmenu", "snack", "fab", "extfab", "ftoolbar"])
const BAR_KINDS = new Set(["appbar", "navbar", "navrail", "tabs"])

function elevationOf(kind: string, variant: string): number {
  if (variant === "elevated") return 2
  if (ELEVATED_KINDS.has(kind)) return 2
  if (BAR_KINDS.has(kind)) return 1
  return 0
}

function parseBorder(border: string): IrBorder | null {
  if (!border || border === "none") return null
  const m = /(\d+(?:\.\d+)?)px\s+solid\s+(.+)/.exec(border)
  if (!m) return null
  return { width: Number(m[1]), color: m[2].trim() }
}

/** 导出层统一入口：读 IR 的动作，没有 `action` 键时回落旧的 `interaction`（goto/back）。 */
export function actionOfNode(n: IrNode): CompAction {
  if (n.action && n.action.kind !== "none") return n.action
  if (n.interaction) return n.interaction.back ? { kind: "back" } : { kind: "goto", target: n.interaction.to }
  return { kind: "none" }
}

/** 该节点是否真的有动作（none 视为没有）；导出器据此决定要不要多写代码 */
export const hasAction = (n: IrNode): boolean => actionOfNode(n).kind !== "none"

function compositeOf(c: CanvasComp): IrComposite | null {
  if (c.kind !== "navbar" && c.kind !== "navrail" && c.kind !== "tabs" && c.kind !== "fabmenu") return null
  const labels = String(c.text || "").split(/\s+/).filter(Boolean)
  if (!labels.length) return null
  return {
    items: labels.slice(0, 6).map((label, i) => ({ id: c.id + "-item-" + i, label })),
    selected: 0,
  }
}

function a11yOf(c: CanvasComp, sem: IrSemantics): { role: string; label: string; state: string } {
  const label = c.text || c.note || c.kind
  let state = ""
  if (c.kind === "switch" || c.kind === "check" || c.kind === "radio") state = c.on === false ? "off" : "on"
  if (c.kind === "chip") state = c.on === false ? "unselected" : "selected"
  return { role: sem.role, label, state }
}

/** goto 的目标：旧字段 `link` 优先，其次新动作自带的 target。两者同义，取其一即可。 */
function gotoTargetOf(c: CanvasComp, act: CompAction): string {
  if (c.link) return c.link
  return act.kind === "goto" ? act.target || "" : ""
}

function toIrNode(c: CanvasComp, palette: ReturnType<typeof paletteFor>, bundle: TokenBundle, z: number): IrNode {
  const sem = semanticsOf(c.kind)
  const vs = variantStyle(c.variant === "filled" ? "filled" : c.variant, palette)
  const fillRaw = vs.background === "transparent" ? "" : vs.background
  const inkRaw = vs.color
  const scale = sem.text ? textScaleOf(sem.text) : null
  const ov = ovColorOf(c.kind, c.style)
  // 动作单一入口：优先新 `action`，回落旧 `link`/`back`（老存档没有 action 字段）
  const act = actionOf(c)
  return {
    id: c.id,
    kind: c.kind,
    tag: sem.tag,
    role: sem.role,
    interactive: sem.interactive,
    frame: { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.w), h: Math.round(c.h) },
    style: {
      fill: colorPathOf(fillRaw, bundle) || fillRaw || null,
      ink: colorPathOf(inkRaw, bundle) || inkRaw || null,
      radius: c.radius,
      border: parseBorder(vs.border),
      elevation: elevationOf(c.kind, c.variant),
      opacity: 1,
      font: scale ? { role: scale.key, size: scale.size, weight: scale.weight, line: scale.line, tracking: scale.tracking } : null,
    },
    content: {
      text: c.text,
      supporting: "",
      icon: c.icon,
      image: c.src,
      htmlCode: c.htmlCode,
      assetId: c.htmlId,
    },
    composite: compositeOf(c),
    a11y: a11yOf(c, sem),
    motion: c.anim && c.anim !== "none" ? { name: c.anim, duration: c.duration, delay: c.delay, loop: !!c.loop } : null,
    // link 与新 action:goto 同义：两者任一非空都产出同一份 interaction，
    // 这样「老组件只有 link」与「新组件 action:goto」在 IR 层完全等价
    interaction: gotoTargetOf(c, act) ? { to: gotoTargetOf(c, act), transition: "slide", back: !!c.back } : null,
    variant: c.variant,
    toggle: c.on === false,
    note: c.note || "",
    group: c.gid,
    locked: !!c.locked,
    z,
    // 条件展开：非法值 / 非白名单 kind 时不写这个键，保证 JSON.stringify 快照与旧版一致
    ...(ov ? { fillOverride: ov } : {}),
    // 同理：none 不写键，无动作文档的 IR 快照与改动前逐字节相同
    ...(act.kind !== "none" ? { action: act } : {}),
  }
}

function toIrScreen(
  p: Page,
  palette: ReturnType<typeof paletteFor>,
  bundle: TokenBundle,
): IrScreen {
  const ordered = [...p.comps].sort((a, b) => a.y - b.y || a.x - b.x)
  return {
    id: p.id,
    name: p.name,
    w: p.w,
    h: p.h,
    bg: p.bg,
    bgSize: p.bgSize,
    bgCls: p.bgCls,
    swipe: { left: p.swipeLeft, right: p.swipeRight, up: p.swipeUp, down: p.swipeDown },
    nodes: p.comps.map((c) => toIrNode(c, palette, bundle, ordered.indexOf(c))),
  }
}

export function docToIr(doc: Doc, opts: DocToIrOptions = {}): Ir {
  const m3: M3Theme = doc.m3
  const paletteInput: PaletteInput = { preset: m3.preset, dark: m3.dark, contrast: m3.contrast, brand: m3.brand }
  const seed = seedOf(m3)
  const contrast: "standard" | "medium" | "high" =
    m3.contrast === "medium" || m3.contrast === "high" ? m3.contrast : "standard"
  const shape: "square" | "rounded" | "full" = m3.shape === "square" || m3.shape === "full" ? m3.shape : "rounded"
  const palette = paletteFor(paletteInput)
  const light = paletteFor({ ...paletteInput, dark: false })
  const dark = paletteFor({ ...paletteInput, dark: true })
  const bundle = buildTokens({
    seed,
    dark: m3.dark,
    contrast,
    shape,
    palette,
    brand: m3.brand || undefined,
    preset: m3.preset,
  })
  const screens = doc.pages.map((p) => toIrScreen(p, palette, bundle))

  const flow: IrFlow[] = []
  for (const s of screens) {
    for (const n of s.nodes) {
      if (n.interaction) flow.push({ from: s.id, to: n.interaction.to, trigger: "tap", transition: n.interaction.transition })
    }
    const sw = s.swipe
    if (sw.left) flow.push({ from: s.id, to: sw.left, trigger: "swipe", transition: "slide" })
    if (sw.right) flow.push({ from: s.id, to: sw.right, trigger: "swipe", transition: "slideLeft" })
    if (sw.up) flow.push({ from: s.id, to: sw.up, trigger: "swipe", transition: "slideUp" })
    if (sw.down) flow.push({ from: s.id, to: sw.down, trigger: "swipe", transition: "slideDown" })
  }

  const groupMap = new Map<string, IrNode[]>()
  for (const s of screens) {
    for (const n of s.nodes) {
      if (!n.group) continue
      const list = groupMap.get(n.group) || []
      list.push(n)
      groupMap.set(n.group, list)
    }
  }
  const groups: IrGroup[] = []
  for (const [id, nodes] of groupMap) {
    if (nodes.length < 2) continue
    const dx = Math.max(...nodes.map((n) => n.frame.x)) - Math.min(...nodes.map((n) => n.frame.x))
    const dy = Math.max(...nodes.map((n) => n.frame.y)) - Math.min(...nodes.map((n) => n.frame.y))
    groups.push({ id, axis: dy > dx ? "y" : "x", nodeIds: nodes.map((n) => n.id) })
  }

  const raw = (m3.brand || null) as (M3Theme["brand"] & Partial<IrBrand>) | null
  const brand: IrBrand | undefined = raw
    ? {
        id: raw.id || "",
        name: raw.name || "",
        primary: raw.primary || "",
        bg: raw.bg || "",
        ink: raw.ink || "",
        radius: typeof raw.radius === "number" ? raw.radius : 0,
        font: raw.font || "",
        dark: !!raw.dark,
        category: raw.category || "",
      }
    : undefined

  return {
    meta: {
      title: opts.title || "",
      brief: opts.brief || "",
      platform: opts.platform || "web",
    },
    ...(brand ? { brand } : {}),
    theme: {
      skin: doc.theme,
      shape: m3.shape,
      font: m3.font,
      fontFamily: fontFor(m3),
      dark: !!m3.dark,
      contrast: m3.contrast,
      motion: m3.motion,
      emphasized: !!m3.emphasized,
      seed,
    },
    palettes: { light, dark },
    tokens: bundle.tokens.map((t) => ({
      path: t.path,
      value: t.value,
      type: t.type,
      layer: t.layer,
      ...(t.ref ? { ref: t.ref } : {}),
    })),
    screens,
    flow,
    groups,
    activeScreenId: opts.activeScreenId || doc.activePage,
  }
}

/**
 * 把 `style` 白名单里的 CSS 颜色归一化成 `#rrggbb` 或 `#rrggbbaa`。
 *
 * 原生平台（Compose / SwiftUI / Flutter）没有 CSS 字符串，只能吃数值，
 * 所以三个导出器共用这一个解析器 —— 不各自写一份正则。
 * 支持：`#rgb` / `#rgba` / `#rrggbb` / `#rrggbbaa`（一律补全到 6/8 位）、
 * `rgb()` / `rgba()`（整数或百分号，alpha 为 0–1 数值或百分号）。
 * `transparent` 与 `currentColor` 返回 null —— 它们没有等价的十六进制，
 * 调用方应用平台自己的透明常量或直接回落 `style.fill`。
 * 任何解析不了的输入返回 null，**调用方必须回落**。
 */
export function hexOfCssColor(v: string | null | undefined): string | null {
  const s = String(v || "").trim()
  if (!s) return null
  if (s.charAt(0) === "#") {
    const h = s.slice(1)
    if (!/^[0-9a-fA-F]+$/.test(h)) return null
    const full = h.length <= 4 ? h.split("").map((c) => c + c).join("") : h
    if (full.length !== 6 && full.length !== 8) return null
    return "#" + full.toUpperCase()
  }
  const m = /^rgba?\(([^()]*)\)$/i.exec(s)
  if (!m) return null
  const parts = m[1].split(/[\s,/]+/).filter(Boolean)
  if (parts.length < 3 || parts.length > 4) return null
  const ch = (raw: string): number | null => {
    if (raw.charAt(raw.length - 1) === "%") {
      const p = Number(raw.slice(0, -1))
      return Number.isFinite(p) ? Math.max(0, Math.min(255, Math.round((p / 100) * 255))) : null
    }
    const n = Number(raw)
    return Number.isFinite(n) ? Math.max(0, Math.min(255, Math.round(n))) : null
  }
  const rgb = [ch(parts[0]), ch(parts[1]), ch(parts[2])]
  if (rgb.some((x) => x === null)) return null
  const hex = (rgb as number[]).map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase()
  if (parts.length === 3) return "#" + hex
  const aRaw = parts[3]
  const alpha = aRaw.charAt(aRaw.length - 1) === "%" ? Number(aRaw.slice(0, -1)) / 100 : Number(aRaw)
  if (!Number.isFinite(alpha)) return null
  const a = Math.max(0, Math.min(255, Math.round(alpha * 255)))
  return "#" + hex + a.toString(16).padStart(2, "0").toUpperCase()
}

/**
 * CSS 颜色 → 原生平台的 `0xAARRGGBB` 数字字面量内容（不含 `0x` 前缀）。
 * Compose 的 `Color(0xFF...)` 与 Flutter 的 `Color(0xFF...)` 共用这一份，
 * 免得两边各写一遍 6 位补 alpha 的规则 —— 补错就是「黑底变全透明」。
 * 6 位 hex 视为不透明（补 `FF`）；8 位 hex 是 CSS 的 `RRGGBBAA`，需重排成 ARGB。
 * 解析不了返回 null，调用方回落令牌。
 */
export function argbOfCssColor(v: string | null | undefined): string | null {
  const hex = hexOfCssColor(v)
  if (!hex) return null
  if (hex.length === 9) return hex.slice(7) + hex.slice(1, 7)
  return "FF" + hex.slice(1)
}

export interface IrIssue {
  level: "error" | "warn"
  message: string
}

export function validateIr(ir: Ir): IrIssue[] {
  const issues: IrIssue[] = []
  const screenIds = new Set(ir.screens.map((s) => s.id))
  if (!ir.screens.length) issues.push({ level: "error", message: "IR 中没有屏幕" })
  const nodeIds = new Set<string>()
  for (const s of ir.screens) {
    if (s.w <= 0 || s.h <= 0) issues.push({ level: "error", message: "屏幕尺寸非法：" + s.name })
    for (const n of s.nodes) {
      if (nodeIds.has(n.id)) issues.push({ level: "error", message: "节点 id 重复：" + n.id })
      nodeIds.add(n.id)
      if (n.frame.w <= 0 || n.frame.h <= 0) issues.push({ level: "error", message: "节点尺寸非法：" + n.id })
      if (!SEMANTICS[n.kind]) issues.push({ level: "warn", message: "未知组件类型：" + n.kind })
    }
  }
  for (const f of ir.flow) {
    if (!screenIds.has(f.from)) issues.push({ level: "error", message: "流程起点不存在：" + f.from })
    if (!screenIds.has(f.to)) issues.push({ level: "error", message: "流程终点不存在：" + f.to })
  }
  for (const g of ir.groups) {
    if (g.nodeIds.length < 2) issues.push({ level: "warn", message: "分组元素不足：" + g.id })
    for (const id of g.nodeIds) {
      if (!nodeIds.has(id)) issues.push({ level: "error", message: "分组成员不存在：" + id })
    }
  }
  for (const t of ir.tokens) {
    if (!t.path || !t.value) issues.push({ level: "error", message: "令牌不完整：" + t.path })
  }
  return issues
}

export function irStats(ir: Ir) {
  const nodes = ir.screens.reduce((n, s) => n + s.nodes.length, 0)
  const interactive = ir.screens.reduce((n, s) => n + s.nodes.filter((x) => x.interactive).length, 0)
  const animated = ir.screens.reduce((n, s) => n + s.nodes.filter((x) => x.motion).length, 0)
  return {
    screens: ir.screens.length,
    nodes,
    interactive,
    animated,
    links: ir.flow.length,
    groups: ir.groups.length,
    tokens: ir.tokens.length,
  }
}

/** 非 goto 的动作 → 提示词输入的 `action`（goto 由既有的 `linkTo` 表达，不重复） */
function promptActionOf(n: IrNode): PromptNode["action"] {
  const a = actionOfNode(n)
  switch (a.kind) {
    case "back":
      return { kind: "back", value: "" }
    case "url":
      // 外链只放通过 sanitizeUrl 的值：提示词本身也是会被模型读到的文本
      return { kind: "url", value: sanitizeUrl(a.url || "") }
    case "toggle":
    case "sheet":
    case "toast":
    case "scroll":
      return { kind: a.kind, value: a.value || "" }
    default:
      return undefined
  }
}

export function irToPromptInput(ir: Ir): PromptInput {
  const screens: PromptScreen[] = ir.screens.map((s) => ({
    id: s.id,
    name: s.name,
    w: s.w,
    h: s.h,
    bg: s.bg,
    swipe: { left: s.swipe.left, right: s.swipe.right, up: s.swipe.up, down: s.swipe.down },
    nodes: s.nodes.map(
      (n): PromptNode => ({
        id: n.id,
        kind: n.kind,
        label: n.content.text,
        supporting: n.content.supporting,
        x: n.frame.x,
        y: n.frame.y,
        w: n.frame.w,
        h: n.frame.h,
        variant: n.variant,
        note: n.note || undefined,
        linkTo: n.interaction ? n.interaction.to : undefined,
        anim: n.motion ? n.motion.name : undefined,
        duration: n.motion ? n.motion.duration : undefined,
        delay: n.motion ? n.motion.delay : undefined,
        loop: n.motion ? n.motion.loop : undefined,
        locked: n.locked,
        group: n.group,
        toggle: n.toggle,
        ...(promptActionOf(n) ? { action: promptActionOf(n) } : {}),
      }),
    ),
  }))
  return {
    title: ir.meta.title,
    brief: ir.meta.brief,
    platform: ir.meta.platform,
    theme: {
      skin: ir.theme.skin,
      shape: ir.theme.shape,
      font: ir.theme.font,
      dark: ir.theme.dark,
      motion: ir.theme.motion,
      contrast: ir.theme.contrast,
      tokens: ir.tokens.filter((t) => t.layer === "primitive" && t.type === "color").map((t) => ({ path: t.path, value: t.value })),
    },
    screens,
    activeScreenId: ir.activeScreenId,
  }
}

export const PART_KINDS = PARTS.map((p) => p.kind)

export const familyOf = (kind: string) => famOf(kind).fam

export const roleNameOf = colorRoleName
