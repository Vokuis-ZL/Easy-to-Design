/**
 * AI 生成过程的「可视化」共享契约。
 *
 * 要解决的问题：以前 AI 生成时，用户只能盯着一个 `<pre>` 里滚动的原始 JSON，
 * 然后 `applyDesign` 一次性 commit —— 全程看不到任何东西在发生。
 * 现在改成：边流边解析，**每解析完一屏就把它临时画到画布上**，
 * 用户能看着界面一块块长出来，并且随时可以取消回退到自己的原设计。
 *
 * 为什么只按「屏」而不是按「组件」推进：
 * 流式 JSON 的尾部随时是**截断的**（半个对象）。半个组件落进画布会渲染出坏元素。
 * 而一屏 JSON 是完整闭合的对象，解析出来一定能安全渲染。
 * 代价是进度粒度粗一点（按屏跳），换来的是**任何时刻画布上的东西都是可用的**。
 *
 * 关键安全约束（AGENTS.md 精神：批量改文档必须可撤销）：
 * `doc` 是**临时副本**，绝不直接改用户的设计。取消 = 丢弃这个副本，原封不动。
 * 只有用户确认后才走 `begin() → applyDesign → commit`。
 */
import type { Doc, Page } from "../../types"

export interface AiLive {
  /** 是否正在生成（false 时所有渲染层都要回到真实 doc） */
  active: boolean
  /** 状态文案，如「正在创建：首页」；解析不出就用兜底文案 */
  label: string
  /** 0..1 的进度。总数未知时用渐近策略逼近 1，永远不能到 1（到 1 才有"完成"语义） */
  progress: number
  /** 已完整解析出的屏数 */
  screensDone: number
  /** 已解析出的组件总数（用于给用户一个"在长大"的量感） */
  compsDone: number
  /** 正在解析的屏名（AI 通常会先写 name），空串表示还不知道 */
  pendingName: string
}

export const AI_LIVE_IDLE: AiLive = {
  active: false,
  label: "",
  progress: 0,
  screensDone: 0,
  compsDone: 0,
  pendingName: "",
}

/**
 * 渐近进度：第 n 屏完成后的进度。
 *
 * 总屏数事先不知道（提示词没规定），所以不能用 `n/total`。
 * 用 `1 - 1/(n+1)`：n=0→0、1→0.5、2→0.67、3→0.75… 单调递增且渐近 1，
 * 给用户"还在推进、但快到头了"的正确心理预期（进度条永远不到 100%，到 100% 才真的完成）。
 */
export function liveProgress(screensDone: number): number {
  const n = Math.max(0, Math.floor(screensDone))
  if (n === 0) return 0
  return Math.max(0, Math.min(0.97, 1 - 1 / (n + 1)))
}

export function beginLive(): AiLive {
  return { ...AI_LIVE_IDLE, active: true, label: "", progress: 0 }
}

/** 收到一批新屏后的推进。`pages` 是已完整解析出的屏（按顺序）。 */
export function advanceLive(prev: AiLive, pages: Page[], pendingName: string): AiLive {
  const done = pages.length
  const comps = pages.reduce((n, p) => n + (p.comps?.length || 0), 0)
  return {
    active: true,
    label: pendingName ? pendingName : done > 0 ? pages[done - 1].name : "",
    progress: liveProgress(done),
    screensDone: done,
    compsDone: comps,
    pendingName,
  }
}

/**
 * 把「已解析出的屏」拼成一个可渲染的临时 Doc。
 * **不要**用它去改用户的 doc —— 返回的是新对象，画布层用它做临时渲染。
 * 用户的原设计通过 `onCancel` 原封不动地保留。
 */
export function liveDocFrom(userDoc: Doc, pages: Page[]): Doc {
  if (!pages.length) return userDoc
  const ids = new Set(pages.map((p) => p.id))
  // 保留用户原有页面里**没被 AI 触及**的那些（AI 只追加/替换同 id 的屏）
  const keep = userDoc.pages.filter((p) => !ids.has(p.id))
  const merged = [...keep, ...pages]
  return { ...userDoc, pages: merged, activePage: pages[0] ? pages[0].id : userDoc.activePage }
}
