/**
 * 组件动作（点击/切换后发生什么）的单一模型。
 *
 * 为什么独立成文件：以前 `CanvasComp` 只有 `link: string` + `back: boolean`，
 * 表达不了"打开链接 / 切开关 / 弹层 / 提示"，检查器里只能手填一个页面 id，
 * 用户要跳到别的功能就没法做。这里把动作收成**带类型的结构**，
 * 检查器（选什么）、IR（导出什么）、提示词（告诉 AI 什么）三处共用一份定义。
 *
 * 向后兼容（重要）：`CanvasComp.link` / `back` **保留不动**，本模块不修改它们。
 * 老存档与 1,000+ 条既有测试里没有 `action` 字段，所以 `actionOf()` 必须能从
 * `link` / `back` **推导**出旧语义，而不是让旧文档的动作变成"无动作"。
 */

export type ActionKind =
  | "none"
  | "goto"
  | "back"
  | "url"
  | "toggle"
  | "sheet"
  | "toast"
  | "scroll"

export interface CompAction {
  kind: ActionKind
  /** kind=goto：目标页面 id（CanvasComp 层）或屏幕索引（AI/Agent 层） */
  target?: string
  /** kind=url：外部地址，会过 sanitizeUrl() */
  url?: string
  /** kind=toggle/sheet/toast/scroll：参数（开关目标 id / 弹层标题 / 提示文案 / 目标滚动位置） */
  value?: string
}

export interface ActionKindSpec {
  kind: ActionKind
  /** g11n 键（四语词典必须有，否则 parity 测试会拦） */
  labelKey: string
  descKey: string
  /** 需要哪个附加字段，Inspector 据此决定要不要显示输入框 */
  field: "none" | "target" | "url" | "value"
  /** 目标字段的输入框类型，"target" 时按页面列表渲染成下拉 */
  input: "none" | "page" | "url" | "text"
}

export const ACTION_KINDS: readonly ActionKindSpec[] = [
  { kind: "none", labelKey: "action.none", descKey: "action.noneDesc", field: "none", input: "none" },
  { kind: "goto", labelKey: "action.goto", descKey: "action.gotoDesc", field: "target", input: "page" },
  { kind: "back", labelKey: "action.back", descKey: "action.backDesc", field: "none", input: "none" },
  { kind: "url", labelKey: "action.url", descKey: "action.urlDesc", field: "url", input: "url" },
  { kind: "toggle", labelKey: "action.toggle", descKey: "action.toggleDesc", field: "value", input: "text" },
  { kind: "sheet", labelKey: "action.sheet", descKey: "action.sheetDesc", field: "value", input: "text" },
  { kind: "toast", labelKey: "action.toast", descKey: "action.toastDesc", field: "value", input: "text" },
  { kind: "scroll", labelKey: "action.scroll", descKey: "action.scrollDesc", field: "value", input: "text" },
]

export const DEFAULT_ACTION: CompAction = { kind: "none" }

export function isActionKind(v: unknown): v is ActionKind {
  return typeof v === "string" && ACTION_KINDS.some((a) => a.kind === v)
}

export function actionSpec(kind: string): ActionKindSpec {
  return ACTION_KINDS.find((a) => a.kind === kind) || ACTION_KINDS[0]
}

/** 只允许 http/https/mailto/tel 与站内相对路径；`javascript:` / `data:` 一律落空 */
export function sanitizeUrl(raw: string): string {
  const s = (raw || "").trim()
  if (!s || s.length > 2048) return ""
  if (/[\s<>"'`\\]/.test(s)) return ""
  if (/^(javascript|data|vbscript|file|blob):/i.test(s)) return ""
  if (/^https?:\/\//i.test(s)) return s
  if (/^(mailto|tel):/i.test(s)) return s
  if (s.startsWith("/") || s.startsWith("./") || s.startsWith("../") || s.startsWith("#")) return s
  // 裸域名补协议，但拒绝 "javascript:alert(1)" 这类被冒号伪装成域名的串
  if (/^[\w-]+(\.[\w-]+)+(\/|$|\?|#)/.test(s)) return "https://" + s
  return ""
}

/** 规整：未知 kind 落 none；该 kind 不需要的字段一律清掉，避免残留脏值 */
export function normalizeAction(a: Partial<CompAction> | null | undefined): CompAction {
  const kind = isActionKind(a?.kind) ? (a!.kind as ActionKind) : "none"
  const spec = actionSpec(kind)
  const out: CompAction = { kind }
  if (spec.field === "target") out.target = (a?.target || "").trim() || undefined
  if (spec.field === "url") out.url = sanitizeUrl(a?.url || "") || undefined
  if (spec.field === "value") out.value = (a?.value || "").trim().slice(0, 240) || undefined
  return out
}

/**
 * 从 CanvasComp 取动作，**优先新字段，回落旧字段**。
 * 旧语义：`back === true` → back；否则 `link` 非空 → goto(link)。
 */
export function actionOf(c: { action?: Partial<CompAction> | null; link?: string; back?: boolean }): CompAction {
  if (c.action && isActionKind(c.action.kind)) return normalizeAction(c.action)
  if (c.back) return { kind: "back" }
  if (c.link) return { kind: "goto", target: c.link }
  return { kind: "none" }
}

/** 写回 CanvasComp：新字段为主，同时把 goto 同步进旧 `link`，让旧导出器继续正确工作 */
export function applyAction(c: { action?: Partial<CompAction> | null; link?: string; back?: boolean }, a: Partial<CompAction>): { action: CompAction; link: string; back: boolean } {
  const n = normalizeAction(a)
  return {
    action: n,
    link: n.kind === "goto" ? n.target || "" : "",
    back: n.kind === "back",
  }
}

export function sameAction(a: Partial<CompAction> | null | undefined, b: Partial<CompAction> | null | undefined): boolean {
  const x = normalizeAction(a)
  const y = normalizeAction(b)
  return x.kind === y.kind && (x.target || "") === (y.target || "") && (x.url || "") === (y.url || "") && (x.value || "") === (y.value || "")
}