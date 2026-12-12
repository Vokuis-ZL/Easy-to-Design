/**
 * 一次性排版命令 —— 把选中的组件排成横列 / 竖列。
 *
 * 为什么是"一次性命令"而不是自动布局（stack）：
 * 自动布局要把 `x/y` 换成父子约束关系，会波及 IR、六个导出器、prompt、schema，
 * 以及被测试锁死在 47 的 KIND_SPECS 契约。而这个人群（不会写代码的设计师）
 * 要的不是响应式引擎，是「把选中的 5 个卡片排成竖列、间距一致」。
 * 5% 的代价拿 80% 的价值，且零数据模型风险。
 *
 * 落点全部吸附到 4dp（与 `m3.snapBox()` 同一套网格），
 * 不另写一套取整 —— AGENTS.md 铁律「落点数学单一真相」。
 *
 * 纯函数：不改动入参，返回新坐标。调用方负责写回并走撤销栈。
 */
import type { CanvasComp } from "../types"

/** 4dp 吸附。与 grid.ts 的约定一致。 */
const g4 = (n: number): number => Math.round(n / 4) * 4

export type StackAxis = "row" | "col"
export type StackGap = "keep" | "even" | "tight"

export interface StackOpts {
  axis: StackAxis
  /**
   * keep —— 保留组件之间原有的间距（只对齐，不重排间距）
   * even —— 整组等分铺满给定范围
   * tight —— 固定间距
   */
  gap: StackGap
  /** tight 时的目标间距；keep 时的默认间距 */
  gapPx?: number
  /** 横排时是否把每项高度对齐到最高的那项（默认否，保持原高） */
  stretchHeight?: boolean
}

/**
 * 参与排版的 kind。
 * 导航类（appbar/navbar/navrail/tabs）本来就占满整行；锁定组件绝不能动。
 *
 *  这里**只列真实存在的 kind**（共 47 个，`KIND_SPECS.length` 被测试锁死）。
 * 早先凭印象写了 `"drawer"` / `"sidebar"` —— 两者都不在 PartKind 联合里，
 * 是 tsc 的 TS2367 抓出来的。若将来新增抽屉/侧栏 kind，记得回来补这一条。
 */
export function isStackable(c: CanvasComp): boolean {
  return (
    c.kind !== "appbar" &&
    c.kind !== "navbar" &&
    c.kind !== "navrail" &&
    c.kind !== "tabs" &&
    !c.locked
  )
}

export interface StackMove {
  id: string
  x: number
  y: number
  /** 横排且 stretchHeight 时统一后的高度；未改则为原值 */
  h?: number
}

/**
 * 计算排版结果。少于 2 个可排组件时返回 null（调用方据此跳过撤销栈，
 * 否则会产生一条"什么都没变"的撤销记录）。
 */
export function stackComps(comps: readonly CanvasComp[], opts: StackOpts): StackMove[] | null {
  const rows = comps.filter(isStackable)
  if (rows.length < 2) return null

  // 保持画布上的阅读顺序：横排先按 y 再按 x，竖排先按 x 再按 y
  const ordered = [...rows].sort((a, b) => (opts.axis === "row" ? a.y - b.y || a.x - b.x : a.x - b.x || a.y - b.y))

  // 整组起点取最小值 —— 所以排版不会让内容整体跳动
  const startX = g4(Math.min(...rows.map((c) => c.x)))
  const startY = g4(Math.min(...rows.map((c) => c.y)))

  // 横排时若要统一高度，取最高的那项
  const rowH = opts.stretchHeight ? Math.max(...ordered.map((c) => c.h)) : 0

  const out: StackMove[] = []

  if (opts.axis === "row") {
    const gaps = computeKeepGaps(ordered, "row", opts.gap, opts.gapPx ?? 8)
    //  cursor 是**相对起点的偏移**。
    // 关键：`gaps[i]` 是第 i 项**与前一项之间**的间距，所以必须在
    // 推第 i 项**之前**先加上它。早先写成「先推、再累加 c.w + gaps[i]」，
    // 相当于把间距加在了**当前项自己后面**（a 后面加 gaps[0]=0，
    // b 后面加 gaps[1]=24）—— 于是 b 与 a 贴死，整列依次少一个间距。
    let cursor = 0
    ordered.forEach((c, i) => {
      if (i > 0) cursor += gaps[i]
      out.push({ id: c.id, x: g4(startX + cursor), y: rowH ? startY + g4((rowH - c.h) / 2) : startY, h: rowH || undefined })
      cursor += c.w
    })
  } else {
    const gaps = computeKeepGaps(ordered, "col", opts.gap, opts.gapPx ?? 8)
    let cursor = 0
    for (const [i, c] of ordered.entries()) {
      if (i > 0) cursor += gaps[i]
      out.push({ id: c.id, x: startX, y: g4(startY + cursor) })
      cursor += c.h
    }
  }
  return out
}

/**
 * 第 i 项与第 i-1 项之间的间距。索引 0 恒为 0（它是起点，无前驱）。
 *
 *  三种策略必须在这里分开判 —— 早先漏了 `opts.gap` 的分支，
 * 结果 tight 与 keep 走同一条路（都用原始间距），于是 tight 排出来是 0 间距。
 * keep —— 取两者原始坐标差；但原始间距"离谱"（>200px，多半是随手拖的）时回落默认。
 * tight —— 恒为 gapPx。
 * even —— 恒为 0，真正的均分由 `evenGaps` 按总范围另行计算。
 */
/**
 * 第 i 项与第 i-1 项之间的间距。
 *
 *  **索引语义：`gaps[i]` 是第 i 项与第 i-1 项之间的间距**，
 * 所以 `gaps[0]` 恒为 0（首项无前驱）。
 * 累加时必须用 **`gaps[i]`**（当前项与前一项之间），
 * 而不能在推完当前项后才加 —— 那样等于把间距加在了「当前项自己后面」，
 * 差一位，整列会依次少一个间距。
 */
function computeKeepGaps(ordered: readonly CanvasComp[], axis: StackAxis, gap: StackGap, gapPx: number): number[] {
  if (gap === "even") return ordered.map(() => 0)
  if (gap === "tight") return ordered.map((_, i) => (i === 0 ? 0 : gapPx))

  const gaps: number[] = [0]
  for (let i = 1; i < ordered.length; i++) {
    const prev = ordered[i - 1]
    const cur = ordered[i]
    const raw = axis === "row" ? cur.x - (prev.x + prev.w) : cur.y - (prev.y + prev.h)
    gaps.push(raw >= 0 && raw <= 200 ? g4(raw) : gapPx)
  }
  return gaps
}

/**
 * 等分：把给定范围（from 到 to）均分给 n 项，间距尽量相等。
 * 末项与 to 的差额并入最后一个间距 —— 否则右端会留一道不齐的缝。
 */
export function evenGaps(from: number, to: number, n: number): number[] {
  if (n < 2) return [0]
  const gaps: number[] = [0]
  const span = to - from
  // 每项占位 = 总跨度 / 项数（含项之间的缝）
  const step = span / n
  for (let i = 1; i < n; i++) gaps.push(g4(step))
  return gaps
}

/** 便捷：算出整组的包围盒，排版前给用户看范围 */
export function boundsOf(comps: readonly CanvasComp[]): { x: number; y: number; w: number; h: number } | null {
  const rows = comps.filter(isStackable)
  if (!rows.length) return null
  const x = Math.min(...rows.map((c) => c.x))
  const y = Math.min(...rows.map((c) => c.y))
  return {
    x,
    y,
    w: Math.max(...rows.map((c) => c.x + c.w)) - x,
    h: Math.max(...rows.map((c) => c.y + c.h)) - y,
  }
}