/**
 * 对话底部的 token 统计条 —— **纯展示，零计算**。
 *
 * 计算全在 `lib/ai/token-stats.ts`（纯函数，可单独测）。这里一行算术都没有：
 * UI 里出现一次 `/ 1_000_000`，费用就和 `costOf` 的结果漂移一次，且没人会发现。
 *
 * 三条设计约束：
 *
 * 1. **显示价格日期**。内置价格表会过期（`PRICE_AS_OF` 是数据的一部分）。
 *    不标日期的估算等于骗人 —— 用户按三个月前的价做预算，账单对不上时
 *    第一个被怀疑的是这个应用。所以日期**常驻**，不是 tooltip。
 *
 * 2. **未知价格显示「—」而不是 `$0.00`**。模型不在表里是常态（自建代理、
 *    新模型、私有部署）。`$0.00` 说的是「免费」，而真相是「不知道」。
 *
 * 3. **一条，不喧宾夺主**。等宽数字（`--tnum`，R1.3）+ 11px 元数据字重，
 *    低于对话内容的视觉层级。用户要的是「大概花了多少」，不是财务报表。
 *
 * 文案一律走 `props.t(key)`，不 import g11n —— 组件因此可独立测试。
 */
import type { ReactElement } from "react"
import { cacheHitRate, formatTokens, formatUsd, statsFor, totalTokens, type TokenUsage } from "../lib/ai/token-stats"
import { ZERO_USAGE } from "../lib/ai/token-stats"

interface TokenStatsProps {
  /** 累计用量（多次请求已累加）。省略 → 全零，不隐藏整条 */
  usage: TokenUsage
  /** 计价用的模型 id。空串 / 不在表里 → 费用显示「—」 */
  model: string
  t: (k: string, vars?: Record<string, string | number>) => string
  /** 清零（累计用量一直存在，所以必须给一个主动清的入口）。省略则不渲染按钮 */
  onReset?: () => void
}

/** `t` 可能是半成品词典；空串会让界面出现只有数字没有标签的空洞。 */
function txt(t: TokenStatsProps["t"], key: string, vars?: Record<string, string | number>): string {
  const s = t(key, vars)
  return typeof s === "string" && s.trim() ? s : key
}

export default function TokenStats({ usage, model, t, onReset }: TokenStatsProps): ReactElement {
  const u = usage ?? ZERO_USAGE
  const view = statsFor(u, model)
  const hit = cacheHitRate(u)
  // 缓存一次都没命中时不占位：空位上写「缓存 0%」是噪声，不是信息
  const showCache = u.cacheRead > 0

  return (
    <div className="etd-tk" data-testid="token-stats">
      <span className="etd-tk-item" data-testid="tk-in">
        <b>{formatTokens(u.input)}</b>
        {txt(t, "ai.tk.input")}
      </span>
      <span className="etd-tk-item" data-testid="tk-out">
        <b>{formatTokens(u.output)}</b>
        {txt(t, "ai.tk.output")}
      </span>
      {showCache && (
        <span className="etd-tk-item etd-tk-cache" data-testid="tk-cache">
          <b>{formatTokens(u.cacheRead)}</b>
          {txt(t, "ai.tk.cache", { pct: Math.round(hit * 100) })}
        </span>
      )}
      <span className="etd-tk-dot" aria-hidden="true">
        ·
      </span>
      <span className="etd-tk-item etd-tk-cost" data-testid="tk-cost">
        <b>{formatUsd(view.cost?.total)}</b>
        {txt(t, "ai.tk.cost")}
      </span>
      {/* 合计 = 提示词 + 输出。价格未知时也要给 token 数 —— 那部分是真的 */}
      <span className="etd-tk-total" data-testid="tk-total">
        {txt(t, "ai.tk.total", { n: formatTokens(totalTokens(u)) })}
      </span>
      <span className="etd-tk-asof" data-testid="tk-asof">
        {txt(t, "ai.tk.asOf", { date: view.asOf })}
      </span>
      {/* 累计用量跨会话存在，所以必须有一个主动清零的入口 —— 否则用户永远
          无法「重新计一次」。按钮 11px、默认透明，不抢统计条的视觉层级。 */}
      {onReset && (
        <button
          type="button"
          className="etd-tk-reset"
          onClick={onReset}
          title={txt(t, "ai.tk.reset")}
          aria-label={txt(t, "ai.tk.reset")}
          data-testid="tk-reset"
        >
          ↺
        </button>
      )}
    </div>
  )
}