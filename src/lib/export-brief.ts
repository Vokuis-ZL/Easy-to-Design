/**
 * 导出面板的「可发现性」纯逻辑：平台分组 / 产物概览 / 导出前体检。
 *
 * 抽成 .ts 的原因（AGENTS.md 硬规矩）：
 * - 组件文件只导出组件；
 * - 分组 / 行数统计 / 体检裁剪都是纯计算，能被 vitest 直接断言（覆盖率只统计 src/lib）。
 *
 * 与自检面板的分工：这里只做「只读体检 + 计数」，**不实现任何修复**。
 * 阻断与一键修复的唯一实现是 `src/lib/lint.ts` 的 `autoPass()`，不要在这里复制。
 */
import type { Doc } from "../types"
import type { Ir, Platform } from "./ir"
import { exportIr, exportTokens, PLATFORMS } from "./export"
import { docToLint } from "./lint-doc"
import { lintDoc, type LintRule } from "./lint"

export type PlatformGroupId = "mobile" | "desktop" | "cn"

export interface PlatformGroup {
  id: PlatformGroupId
  /** g11n 键：组名 */
  labelKey: string
  /** g11n 键：这组适合什么（一句话） */
  descKey: string
  platforms: Platform[]
}

/**
 * 6 个平台按「用户心智」分组，而不是按导出器实现顺序。
 * 平台清单的唯一真相仍是 `export/index.ts` 的 `PLATFORMS`，这里只做分组与排序，
 * `PLATFORMS.every(p => grouped)` 是一条守卫测试（见 export-brief.test.ts）。
 */
export const PLATFORM_GROUPS: PlatformGroup[] = [
  {
    id: "mobile",
    labelKey: "export.group.mobile",
    descKey: "export.group.mobileDesc",
    platforms: ["android", "ios", "flutter"],
  },
  {
    id: "desktop",
    labelKey: "export.group.desktop",
    descKey: "export.group.desktopDesc",
    platforms: ["web", "react"],
  },
  {
    id: "cn",
    labelKey: "export.group.cn",
    descKey: "export.group.cnDesc",
    platforms: ["miniprogram"],
  },
]

/** 分组展开后的平台顺序（= 面板里从上到下看到的顺序） */
export const GROUPED_PLATFORMS: Platform[] = PLATFORM_GROUPS.flatMap((g) => g.platforms)

/** 分组里没被 PLATFORMS 覆盖到的平台（正常恒为空，是防漏的守卫） */
export function ungroupedPlatforms(): Platform[] {
  return PLATFORMS.filter((p) => !GROUPED_PLATFORMS.includes(p))
}

/** 某个平台落在哪一组（找不到返回 null） */
export function groupOfPlatform(p: Platform): PlatformGroup | null {
  return PLATFORM_GROUPS.find((g) => g.platforms.includes(p)) || null
}

export interface PlatformBrief {
  /** 该平台的代码文件数（不含令牌包） */
  files: number
  /** 代码总行数（粗略，让用户对产物体量有预期） */
  lines: number
  /** 随包附带的令牌文件数（6 个平台共用同一份 DTCG 导出） */
  tokens: number
}

/** 文件列表 → 行数统计。空行也计入，纯计数不做任何内容解析。 */
export function countLines(files: { content: string }[]): number {
  let n = 0
  for (const f of files) n += f.content.split("\n").length
  return n
}

/** 单个平台的产物概览 */
export function briefOf(files: { content: string }[], tokenFiles: number): PlatformBrief {
  return { files: files.length, lines: countLines(files), tokens: tokenFiles }
}

/**
 * 6 个平台的产物概览。
 * 传入的 `ir` 应该与 `platform` 无关（见 ExportPanel：概览用一个固定 platform 的 IR 算一次），
 * 因为导出器不读 `ir.meta.platform`，所以一次算 6 份不会互相污染。
 */
export function platformBriefs(ir: Ir): Record<Platform, PlatformBrief> {
  const tokenFiles = exportTokens(ir).length
  const out = {} as Record<Platform, PlatformBrief>
  for (const p of PLATFORMS) out[p] = briefOf(exportIr(ir, p).files, tokenFiles)
  return out
}

/** 体检只看这三条「会直接让导出的代码不好用」的规则 */
export const PREFLIGHT_RULES: LintRule[] = ["bounds", "contrast", "touch"]

export interface PreflightRow {
  rule: LintRule
  n: number
}

export interface Preflight {
  rows: PreflightRow[]
  total: number
}

/**
 * 导出前体检：越界 / 对比度不足 / 触控目标过小。
 *
 * 只读、只计数，**绝不阻断导出**（阻断与一键修复是自检面板 `autoPass` 的职责）。
 * 全部通过时 rows 为空 —— 面板据此显示「体检通过」而不是空白。
 */
export function preflightOf(doc: Doc): Preflight {
  const issues = lintDoc(docToLint(doc))
  const rows = PREFLIGHT_RULES.map((rule) => ({ rule, n: issues.filter((x) => x.rule === rule).length })).filter(
    (r) => r.n > 0,
  )
  return { rows, total: rows.reduce((s, r) => s + r.n, 0) }
}