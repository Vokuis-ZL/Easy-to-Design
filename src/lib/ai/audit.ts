/**
 * 界面优化 —— 对**当前画布**跑一遍确定性规则，产出「可勾选的修复清单」。
 *
 * ## 为什么不是「让 AI 看一眼」
 *
 * 同一个文档问两次 AI 会得到两份不同的建议，而用户要的是「这些地方不对，改完就好了」。
 * 所以这里是一个**规则引擎**：每条规则有确定的判据、确定的修复值、可复现的结果。
 * AI 只在用户主动要求时补「文案类」建议（那部分规则引擎做不了）。
 *
 * ## 规则的取舍
 *
 * 只收**能给出确定修复值**的规则。像「这个配色不够高级」这种判断没有正确答案，
 * 放进来只会让清单变成一堆无法执行的建议。所以规则表里没有主观项。
 *
 * 每条规则都能单独关掉：`rules` 参数是一个集合，默认全开。
 */
import type { CanvasComp, Doc, Page } from "../../types"
import { specOf } from "../spec"

export type AuditRule = "grid" | "bounds" | "overlap" | "touch" | "spacing" | "radius" | "text" | "textLong"

export const AUDIT_RULES: AuditRule[] = ["bounds", "grid", "overlap", "touch", "spacing", "radius", "text"]

export interface AuditIssue {
  /** 稳定 id：`page:comp:rule`。勾选状态靠它，重跑后同一个问题还是同一个 id */
  id: string
  rule: AuditRule
  level: "error" | "warn" | "info"
  pageId: string
  pageName: string
  compId: string
  compLabel: string
  /** g11n 键（`audit.msg.<rule>`），变量在 `vars` 里 */
  msgKey: string
  vars: Record<string, string | number>
  /** 应用这条时写进组件的字段。没有 patch 的条目是「只报告不自动改」 */
  patch?: Partial<CanvasComp>
}

const GRID = 4
const snap = (v: number) => Math.round(v / GRID) * GRID

/** 控件族 8px，表面族 20–36，圆形 999。与 `DESIGN_RULES` 的圆角两族一致。 */
function radiusOk(r: number): boolean {
  if (!Number.isFinite(r)) return false
  if (r === 999) return true
  if (r === 8) return true
  return r >= 20 && r <= 36
}

function nearestRadius(r: number): number {
  if (!Number.isFinite(r)) return 8
  if (r <= 8) return 8
  if (r < 20) return 8
  if (r <= 36) return r
  return 999
}

/** 容器类组件允许互相重叠（它们就是背景）。`specOf().container` 是唯一真相。 */
function isContainer(kind: string): boolean {
  try {
    return !!specOf(kind).container
  } catch {
    return false
  }
}

function isInteractive(kind: string): boolean {
  try {
    return !!specOf(kind).semantics?.interactive
  } catch {
    return false
  }
}

function overlaps(a: CanvasComp, b: CanvasComp): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

/** 同一列里，按 y 排序后相邻两个的间距。用来判「间距是否成体系」。 */
const SPACING_OK = new Set([0, 4, 8, 12, 16, 24, 32])

function auditPage(page: Page, rules: Set<AuditRule>, out: AuditIssue[]): void {
  const push = (
    rule: AuditRule,
    level: AuditIssue["level"],
    comp: CanvasComp,
    vars: Record<string, string | number>,
    patch?: Partial<CanvasComp>,
  ) => {
    out.push({
      id: page.id + ":" + comp.id + ":" + rule,
      rule,
      level,
      pageId: page.id,
      pageName: page.name,
      compId: comp.id,
      compLabel: comp.kind,
      msgKey: "audit.msg." + rule,
      vars,
      patch,
    })
  }

  for (const c of page.comps) {
    // ── 越界：这一条最严重，因为越界的内容在导出产物里会被裁掉
    if (rules.has("bounds")) {
      const overX = c.x + c.w - page.w
      const overY = c.y + c.h - page.h
      const under = c.x < 0 || c.y < 0
      if (overX > 0 || overY > 0 || under) {
        const x = Math.max(0, Math.min(c.x, page.w - Math.min(c.w, page.w)))
        const y = Math.max(0, Math.min(c.y, page.h - Math.min(c.h, page.h)))
        const w = Math.min(c.w, page.w)
        const h = Math.min(c.h, page.h)
        push("bounds", "error", c, { over: Math.max(0, Math.round(Math.max(overX, overY))) }, { x, y, w, h })
      }
    }

    // ── 4dp 网格：画布坐标必须落在网格上，否则导出到 Compose/SwiftUI 时会有半像素
    if (rules.has("grid")) {
      const gx = snap(c.x)
      const gy = snap(c.y)
      const gw = Math.max(4, snap(c.w))
      const gh = Math.max(4, snap(c.h))
      if (gx !== c.x || gy !== c.y || gw !== c.w || gh !== c.h) {
        push("grid", "warn", c, { x: gx, y: gy, w: gw, h: gh }, { x: gx, y: gy, w: gw, h: gh })
      }
    }

    // ── 触控区：可点元素小于 48×48 在手机上很难点中
    if (rules.has("touch") && isInteractive(c.kind)) {
      if (c.w < 48 || c.h < 48) {
        push("touch", "warn", c, { w: c.w, h: c.h }, { w: Math.max(48, c.w), h: Math.max(48, c.h) })
      }
    }

    // ── 圆角族：只允许 8 / 20–36 / 999，中间值一律归族
    if (rules.has("radius") && !radiusOk(c.radius)) {
      push("radius", "info", c, { from: c.radius, to: nearestRadius(c.radius) }, { radius: nearestRadius(c.radius) })
    }

    // ── 文案：空文案的 text 类组件在导出的原生代码里是一个空白块
    if (rules.has("text")) {
      const eats = c.kind === "text" || c.kind === "title" || c.kind === "button" || c.kind === "primary" || c.kind === "ghost"
      if (eats && !String(c.text || "").trim()) {
        push("text", "warn", c, { kind: c.kind })
      }
      if (String(c.text || "").length > 80) {
        push("textLong", "info", c, { n: String(c.text).length }, { text: String(c.text).slice(0, 80) })
      }
    }
  }

  // ── 重叠：只报「两个都不是容器」的情况。容器重叠是版式的正常写法
  if (rules.has("overlap")) {
    for (let i = 0; i < page.comps.length; i++) {
      for (let j = i + 1; j < page.comps.length; j++) {
        const a = page.comps[i]
        const b = page.comps[j]
        if (isContainer(a.kind) || isContainer(b.kind)) continue
        if (!overlaps(a, b)) continue
        // 只报一次（用 id 较小的那个作为锚点），否则同一个碰撞会出现两条
        const [first, second] = a.id < b.id ? [a, b] : [b, a]
        push("overlap", "error", first, { other: second.kind })
      }
    }
  }

  // ── 间距：同一列（x 相同）相邻组件的垂直间隙必须在体系内
  if (rules.has("spacing")) {
    const cols = new Map<number, CanvasComp[]>()
    for (const c of page.comps) {
      if (isContainer(c.kind)) continue
      const arr = cols.get(c.x) || []
      arr.push(c)
      cols.set(c.x, arr)
    }
    for (const arr of cols.values()) {
      arr.sort((a, b) => a.y - b.y)
      for (let i = 1; i < arr.length; i++) {
        const gap = arr[i].y - (arr[i - 1].y + arr[i - 1].h)
        if (gap <= 0 || SPACING_OK.has(gap)) continue
        const target = [8, 12, 16, 24].reduce((best, v) => (Math.abs(v - gap) < Math.abs(best - gap) ? v : best), 16)
        const y = arr[i - 1].y + arr[i - 1].h + target
        push("spacing", "info", arr[i], { gap, to: target }, { y })
      }
    }
  }
}

/** 跑一遍全部规则。`rules` 缺省 = 全开。 */
export function auditDoc(doc: Doc, rules: AuditRule[] = AUDIT_RULES): AuditIssue[] {
  const set = new Set(rules)
  const out: AuditIssue[] = []
  for (const page of doc.pages) auditPage(page, set, out)
  // 严重度优先：错误在前，同级按页面顺序
  const rank = { error: 0, warn: 1, info: 2 }
  return out.sort((a, b) => rank[a.level] - rank[b.level])
}

export interface AuditApplyResult {
  doc: Doc
  /** 实际改了多少个组件（同一个组件多条 patch 会合并，只算一次） */
  changed: number
  /** 被跳过的条目（没有 patch 的「只报告」项） */
  skipped: number
}

/**
 * 把勾选的条目写回文档。
 *
 * 合并策略：同一个组件多条 patch 按**规则顺序**叠加（先越界、后网格），
 * 后写的字段覆盖先写的 —— 这与用户「先修严重的、再修细节」的直觉一致。
 * 不改 `activePage` / `selected`：优化不该顺手改变用户当前看的那一屏。
 */
export function applyAudit(doc: Doc, issues: AuditIssue[], selected: string[]): AuditApplyResult {
  const ids = new Set(selected)
  const byComp = new Map<string, Partial<CanvasComp>>()
  let skipped = 0
  for (const it of issues) {
    if (!ids.has(it.id)) continue
    if (!it.patch) {
      skipped++
      continue
    }
    byComp.set(it.compId, { ...(byComp.get(it.compId) || {}), ...it.patch })
  }
  if (!byComp.size) return { doc, changed: 0, skipped }

  const pages = doc.pages.map((p) => ({
    ...p,
    comps: p.comps.map((c) => {
      const patch = byComp.get(c.id)
      return patch ? finalize({ ...c, ...patch }, p) : c
    }),
  }))
  return { doc: { ...doc, pages }, changed: byComp.size, skipped }
}

/**
 * 合并后的最后一道闸：**再夹一次边界、再吸一次网格**。
 *
 * 为什么必须有：两条 patch 是分别按**原始**坐标算出来的。越界修复会把
 * `x` 改成 `page.w - w`，而网格修复算的是原始 `x` 的吸附值 —— 后者覆盖前者，
 * 于是 `x + w` 又越界了（实测：410 → 越界改成 312，再被网格改回 412，得 512）。
 * 只按规则顺序合并是修不掉的，必须在合并之后再收敛一次。
 */
function finalize(c: CanvasComp, p: Page): CanvasComp {
  const w = Math.max(4, Math.min(snap(c.w), p.w))
  const h = Math.max(4, Math.min(snap(c.h), p.h))
  const x = Math.max(0, Math.min(snap(c.x), p.w - w))
  const y = Math.max(0, Math.min(snap(c.y), p.h - h))
  return { ...c, x, y, w, h }
}

/** 清单摘要：`{ error, warn, info }`，给面板顶部那行计数用。 */
export function auditSummary(issues: AuditIssue[]): { error: number; warn: number; info: number } {
  return {
    error: issues.filter((i) => i.level === "error").length,
    warn: issues.filter((i) => i.level === "warn").length,
    info: issues.filter((i) => i.level === "info").length,
  }
}
