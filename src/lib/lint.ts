import { contrastRatio, mix } from "./color"

export interface LintNode {
  id: string
  kind: string
  label?: string
  x: number
  y: number
  w: number
  h: number
  bg?: string
  fg?: string
  linkTo?: string
  locked?: boolean
  group?: string
}

export interface LintScreen {
  id: string
  name: string
  w: number
  h: number
  nodes: LintNode[]
}

export interface LintDoc {
  screens: LintScreen[]
}

export type LintRule = "bounds" | "contrast" | "touch" | "spacing" | "alignment" | "interaction" | "overlap"

export type LintSeverity = "error" | "warn" | "info"

export interface LintFix {
  kind: "move" | "resize" | "recolor" | "unlink"
  nodeId: string
  patch: Record<string, number | string>
}

export interface LintIssue {
  rule: LintRule
  severity: LintSeverity
  screenId: string
  nodeIds: string[]
  message: string
  fix?: LintFix
}

const GRID = 4
const MARGIN = 16
const TOUCH = 48
const AA = 4.5
const OVERLAP_SHARE = 0.5
const ALIGN_TOL = GRID
const HEAVY = 300

const INTERACTIVE = new Set([
  "button",
  "primary",
  "ghost",
  "iconbtn",
  "fab",
  "extfab",
  "splitbtn",
  "fabmenu",
  "chip",
  "list",
  "switch",
  "check",
  "radio",
  "slider",
  "tabs",
  "navbar",
  "navrail",
  "appbar",
  "search",
  "input",
])

const CONTAINER = new Set(["bg", "box", "cover"])

const BARS = new Set(["appbar", "tabs", "navbar"])
const FULL_BLEED = new Set(["appbar", "tabs", "navbar", "navrail", "bg"])

const onGrid = (v: number) => Math.round(v / GRID) * GRID

/** 两个组件的重叠占比（0 = 不重叠） */
function shareOf(a: LintNode, b: LintNode): number {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  if (ox <= 0 || oy <= 0) return 0
  return (ox * oy) / Math.min(a.w * a.h, b.w * b.h)
}

/**
 * 为「重叠」求一个修复位移：只移动后出现的节点 b，按 下 → 上 → 右 → 左 依次尝试，
 * 取能让两者完全分离、且仍在屏幕内的最小位移（吸附 4dp 网格）。
 * 四种方向都无解时返回 null（保留问题交给人工判断，不硬挪）。
 */
function overlapFix(a: LintNode, b: LintNode, s: LintScreen): { x: number; y: number } | null {
  if (b.w > s.w || b.h > s.h) return null
  const dirs: Array<[number, number]> = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]
  let best: { x: number; y: number } | null = null
  let bestStep = Infinity
  for (const [dx, dy] of dirs) {
    const need = dx === 0 ? (dy > 0 ? a.y + a.h - b.y : b.y + b.h - a.y) : dx > 0 ? a.x + a.w - b.x : b.x + b.w - a.x
    if (need <= 0) continue
    const step = onGrid(Math.ceil(need / GRID) * GRID)
    if (step <= 0 || step >= bestStep) continue
    const nx = Math.max(0, Math.min(dx === 0 ? b.x : b.x + dx * step, s.w - b.w))
    const ny = Math.max(0, Math.min(dy === 0 ? b.y : b.y + dy * step, s.h - b.h))
    if (shareOf(a, { ...b, x: nx, y: ny }) > 0) continue
    best = { x: nx, y: ny }
    bestStep = step
  }
  return best
}

const LIGHT_INK = "#FFFFFF"
const DARK_INK = "#111111"

export function bestInkFor(bg: string): string {
  return contrastRatio(bg, LIGHT_INK) >= contrastRatio(bg, DARK_INK) ? LIGHT_INK : DARK_INK
}

export function fixContrast(bg: string, fg: string): { fg: string; bg?: string } | null {
  if (contrastRatio(bg, fg) >= AA) return null
  const ink = bestInkFor(bg)
  if (contrastRatio(bg, ink) >= AA) return { fg: ink }
  const away = ink === LIGHT_INK ? "#000000" : "#FFFFFF"
  for (let t = 0.1; t <= 1.0001; t += 0.1) {
    const nextBg = mix(bg, away, t)
    if (contrastRatio(nextBg, ink) >= AA) return { fg: ink, bg: nextBg }
  }
  return { fg: ink, bg: away }
}

export function lintDoc(doc: LintDoc): LintIssue[] {
  const issues: LintIssue[] = []
  const screenIds = new Set(doc.screens.map((s) => s.id))

  for (const s of doc.screens) {
    const heavy = s.nodes.length > HEAVY

    for (const n of s.nodes) {
      if (n.locked) continue

      if (n.x < 0 || n.y < 0 || n.x + n.w > s.w || n.y + n.h > s.h) {
        const x = Math.max(0, Math.min(onGrid(n.x), s.w - n.w))
        const y = Math.max(0, Math.min(onGrid(n.y), s.h - n.h))
        issues.push({
          rule: "bounds",
          severity: "error",
          screenId: s.id,
          nodeIds: [n.id],
          message: "组件超出屏幕范围",
          fix: { kind: "move", nodeId: n.id, patch: { x: Math.max(0, x), y: Math.max(0, y) } },
        })
      }

      if (n.bg && n.fg) {
        const fix = fixContrast(n.bg, n.fg)
        if (fix) {
          const ratio = contrastRatio(n.bg, n.fg)
          issues.push({
            rule: "contrast",
            severity: "error",
            screenId: s.id,
            nodeIds: [n.id],
            message: `前景与背景对比度 ${ratio.toFixed(2)}:1，低于 AA 4.5:1`,
            fix: { kind: "recolor", nodeId: n.id, patch: { fg: fix.fg, ...(fix.bg ? { bg: fix.bg } : {}) } },
          })
        }
      }

      if (INTERACTIVE.has(n.kind) && (n.w < TOUCH || n.h < TOUCH)) {
        issues.push({
          rule: "touch",
          severity: "warn",
          screenId: s.id,
          nodeIds: [n.id],
          message: `可点击区域 ${n.w}x${n.h} 小于最小触控尺寸 ${TOUCH}dp`,
          fix: { kind: "resize", nodeId: n.id, patch: { w: Math.max(n.w, TOUCH), h: Math.max(n.h, TOUCH) } },
        })
      }

      const offGrid =
        !FULL_BLEED.has(n.kind) &&
        (n.x % GRID !== 0 || n.y % GRID !== 0 || n.w % GRID !== 0 || n.h % GRID !== 0)
      if (offGrid) {
        issues.push({
          rule: "spacing",
          severity: "info",
          screenId: s.id,
          nodeIds: [n.id],
          message: "位置或尺寸不在 4dp 网格上",
          fix: {
            kind: "move",
            nodeId: n.id,
            patch: { x: onGrid(n.x), y: onGrid(n.y), w: Math.max(GRID, onGrid(n.w)), h: Math.max(GRID, onGrid(n.h)) },
          },
        })
      }

      if (!BARS.has(n.kind) && n.x > 0 && n.x < MARGIN) {
        issues.push({
          rule: "alignment",
          severity: "info",
          screenId: s.id,
          nodeIds: [n.id],
          message: `左边距 ${n.x}dp 未对齐到 ${MARGIN}dp 安全边距`,
          fix: { kind: "move", nodeId: n.id, patch: { x: MARGIN } },
        })
      }

      if (n.linkTo && !screenIds.has(n.linkTo)) {
        issues.push({
          rule: "interaction",
          severity: "error",
          screenId: s.id,
          nodeIds: [n.id],
          message: `跳转目标 ${n.linkTo} 不存在`,
          fix: { kind: "unlink", nodeId: n.id, patch: { linkTo: "" } },
        })
      }
    }

    if (heavy) continue

    for (let i = 0; i < s.nodes.length; i++) {
      for (let j = i + 1; j < s.nodes.length; j++) {
        const a = s.nodes[i]
        const b = s.nodes[j]
        if (a.locked || b.locked) continue
        if (a.group && a.group === b.group) continue

        const share = shareOf(a, b)
        if (share > 0) {
          const container = CONTAINER.has(a.kind) || CONTAINER.has(b.kind)
          if (share >= OVERLAP_SHARE && !container) {
            const mv = overlapFix(a, b, s)
            issues.push({
              rule: "overlap",
              severity: "warn",
              screenId: s.id,
              nodeIds: [a.id, b.id],
              message: `两个组件重叠约 ${Math.round(share * 100)}%，可能不是有意层叠`,
              ...(mv ? { fix: { kind: "move" as const, nodeId: b.id, patch: mv } } : {}),
            })
          }
        }

        const leftNear = Math.abs(a.x - b.x) <= ALIGN_TOL && a.x !== b.x
        if (leftNear) {
          issues.push({
            rule: "alignment",
            severity: "info",
            screenId: s.id,
            nodeIds: [a.id, b.id],
            message: `左边缘相差 ${Math.abs(a.x - b.x)}dp，接近对齐但未对齐`,
            fix: { kind: "move", nodeId: b.id, patch: { x: a.x } },
          })
        }
        const topNear = Math.abs(a.y - b.y) <= ALIGN_TOL && a.y !== b.y
        if (topNear) {
          issues.push({
            rule: "alignment",
            severity: "info",
            screenId: s.id,
            nodeIds: [a.id, b.id],
            message: `顶边缘相差 ${Math.abs(a.y - b.y)}dp，接近对齐但未对齐`,
            fix: { kind: "move", nodeId: b.id, patch: { y: a.y } },
          })
        }
      }
    }
  }

  return issues
}

export function applyFixes(doc: LintDoc, issues: LintIssue[]): LintDoc {
  const fixes = new Map<string, Record<string, number | string>>()
  for (const issue of issues) {
    if (!issue.fix) continue
    const prev = fixes.get(issue.fix.nodeId) || {}
    fixes.set(issue.fix.nodeId, { ...prev, ...issue.fix.patch })
  }
  if (!fixes.size) return doc
  return {
    screens: doc.screens.map((s) => ({
      ...s,
      nodes: s.nodes.map((n) => {
        const patch = fixes.get(n.id)
        if (!patch) return n
        return { ...n, ...patch } as LintNode
      }),
    })),
  }
}

export interface LintStats {
  total: number
  errors: number
  warns: number
  infos: number
  fixable: number
  byRule: Record<string, number>
}

export function summarize(issues: LintIssue[]): LintStats {
  const stats: LintStats = { total: issues.length, errors: 0, warns: 0, infos: 0, fixable: 0, byRule: {} }
  for (const i of issues) {
    if (i.severity === "error") stats.errors++
    else if (i.severity === "warn") stats.warns++
    else stats.infos++
    if (i.fix) stats.fixable++
    stats.byRule[i.rule] = (stats.byRule[i.rule] || 0) + 1
  }
  return stats
}

export function formatReport(issues: LintIssue[], limit = 20): string {
  const s = summarize(issues)
  const lines = [`共 ${s.total} 项：${s.errors} 个错误 / ${s.warns} 个警告 / ${s.infos} 条建议，其中 ${s.fixable} 项可自动修复`]
  for (const i of issues.slice(0, limit)) {
    const tag = i.severity === "error" ? "错误" : i.severity === "warn" ? "警告" : "建议"
    lines.push(`- [${tag}][${i.rule}] ${i.message}${i.fix ? "（可自动修复）" : ""}`)
  }
  if (issues.length > limit) lines.push(`- 其余 ${issues.length - limit} 项省略`)
  return lines.join("\n")
}

/** 加权代价：错误 > 警告 > 建议。既用于「修得更好没有」的判定，也是评分函数的唯一来源 */
export function lintCost(s: LintStats): number {
  return s.errors * 6 + s.warns * 2 + s.infos * 0.5
}

/** 0–100 规范分（界面与自动修复共用同一套权重） */
export function lintScore(s: LintStats): number {
  return Math.max(0, Math.min(100, 100 - lintCost(s)))
}

export interface AutoPassResult {
  doc: LintDoc
  before: LintStats
  after: LintStats
  rounds: number
  /** 实际被修复的（规则 × 节点）去重计数 */
  applied: number
  /** 每条规则各修了几处 */
  byRule: Record<string, number>
  /** 自动修复后仍然存在的问题数（需人工判断） */
  remaining: number
  remainingFixable: number
}

/**
 * 反复应用所有可自动修复项，直到没有可修项或「本轮没有变好」为止。
 * 覆盖全部严重级别（含 info 级的网格/对齐），所以「一键修复布局问题」名副其实。
 * 代价单调下降保证收敛；修复项互相打架时会在无改善的那一轮停下，不会越修越糟。
 */
export function autoPass(doc: LintDoc, maxRounds = 6): AutoPassResult {
  let current = doc
  const before = summarize(lintDoc(doc))
  let after = before
  let rounds = 0
  const touched = new Set<string>()
  const byRule: Record<string, number> = {}

  for (let i = 0; i < maxRounds; i++) {
    const issues = lintDoc(current)
    const fixable = issues.filter((x) => x.fix)
    if (!fixable.length) break
    const next = applyFixes(current, fixable)
    if (lintCost(summarize(lintDoc(next))) >= lintCost(summarize(issues))) break
    for (const x of fixable) {
      const key = x.rule + "|" + (x.fix as LintFix).nodeId
      if (touched.has(key)) continue
      touched.add(key)
      byRule[x.rule] = (byRule[x.rule] || 0) + 1
    }
    current = next
    after = summarize(lintDoc(next))
    rounds++
  }

  const left = lintDoc(current)
  return {
    doc: current,
    before,
    after,
    rounds,
    applied: touched.size,
    byRule,
    remaining: left.length,
    remainingFixable: left.filter((x) => x.fix).length,
  }
}
