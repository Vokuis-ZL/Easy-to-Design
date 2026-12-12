/**
 * `TokenStats` 的渲染契约。
 *
 *  这些断言只锁**结构与语义**，不锁样式 —— jsdom 读不到外部样式表，
 * 写依赖计算样式的断言必然恒绿（恒绿的断言等于没测）。CSS 规则本身由
 * `scripts/check-css-*.mjs` 与 `src/depth.test.ts` 守。
 */
import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
// @ts-expect-error node:fs 没有类型声明（仓库惯例，见 devmonitor 的同类测试）
import { readFileSync } from "node:fs"
import TokenStats from "./TokenStats"
import { ZERO_USAGE, type TokenUsage } from "../lib/ai/token-stats"

/** 全量词典：断言真实文案而不是 key 本身 */
const dict: Record<string, string> = {
  "ai.tk.input": "输入",
  "ai.tk.output": "输出",
  "ai.tk.cache": "缓存 {pct}%",
  "ai.tk.cost": "费用",
  "ai.tk.total": "合计 {n}",
  "ai.tk.asOf": "价格截至 {date}",
}
const t = (k: string, vars?: Record<string, string | number>) => {
  const s = dict[k]
  if (s === undefined) return k
  return s.replace(/\{(\w+)\}/g, (_, n: string) => String(vars?.[n] ?? ""))
}

const U = (p: Partial<TokenUsage> = {}): TokenUsage => ({ ...ZERO_USAGE, ...p })

describe("TokenStats", () => {
  it("始终渲染统计条 —— 零用量也显示，不因为「没有数据」就整条消失", () => {
    render(<TokenStats usage={ZERO_USAGE} model="deepseek-chat" t={t} />)
    expect(screen.getByTestId("token-stats")).toBeTruthy()
  })

  it("显示输入 / 输出", () => {
    render(<TokenStats usage={U({ input: 1234, output: 567 })} model="deepseek-chat" t={t} />)
    expect(screen.getByTestId("tk-in").textContent).toContain("1.2k")
    expect(screen.getByTestId("tk-in").textContent).toContain("输入")
    expect(screen.getByTestId("tk-out").textContent).toContain("567")
  })

  it("有缓存命中时才显示缓存项，且带上命中率", () => {
    const { rerender } = render(<TokenStats usage={U({ input: 250, cacheRead: 750, output: 10 })} model="deepseek-chat" t={t} />)
    const el = screen.getByTestId("tk-cache")
    expect(el.textContent).toContain("缓存 75%")
    expect(el.textContent).toContain("750")

    // 一次都没命中 → 不占位（空位上写「缓存 0%」是噪声）
    rerender(<TokenStats usage={U({ input: 1000, output: 10 })} model="deepseek-chat" t={t} />)
    expect(screen.queryByTestId("tk-cache")).toBeNull()
  })

  it("价格未知 → 费用显示「—」，不是 $0.00（后者是在说「免费」）", () => {
    render(<TokenStats usage={U({ input: 1000, output: 100 })} model="my-self-hosted-llm" t={t} />)
    expect(screen.getByTestId("tk-cost").textContent).toContain("—")
    expect(screen.getByTestId("tk-cost").textContent).not.toContain("$0")
  })

  it("价格已知 → 显示真实金额", () => {
    render(<TokenStats usage={U({ input: 1_000_000, output: 0 })} model="deepseek-chat" t={t} />)
    expect(screen.getByTestId("tk-cost").textContent).toContain("$0.30")
  })

  it("合计 = 提示词 + 输出（三条输入桶都算进去）", () => {
    render(<TokenStats usage={U({ input: 100, cacheRead: 200, cacheWrite: 300, output: 400 })} model="deepseek-chat" t={t} />)
    expect(screen.getByTestId("tk-total").textContent).toContain("1.0k") // 600 + 400
  })

  it("★ 价格日期常驻显示（内置价格会过期，不标日期的估算是在骗人）", () => {
    render(<TokenStats usage={U({ input: 10, output: 10 })} model="deepseek-chat" t={t} />)
    const asof = screen.getByTestId("tk-asof")
    expect(asof.textContent).toMatch(/\d{4}-\d{2}-\d{2}/)
    expect(asof.textContent).toContain("价格截至")
  })

  it("模型为空串也不崩，费用仍是「—」", () => {
    render(<TokenStats usage={U({ input: 5, output: 5 })} model="" t={t} />)
    expect(screen.getByTestId("tk-cost").textContent).toContain("—")
  })

  it("t 返回空串时回落到 key，不出现「只有数字没有标签」的空洞", () => {
    const empty = () => ""
    render(<TokenStats usage={U({ input: 10, output: 10 })} model="deepseek-chat" t={empty} />)
    expect(screen.getByTestId("tk-in").textContent).toContain("ai.tk.input")
  })

  it("负数用量渲染成 0，不是负号（脏数据不该让界面说谎）", () => {
    render(<TokenStats usage={{ input: -100, cacheRead: -1, cacheWrite: 0, output: -5 }} model="deepseek-chat" t={t} />)
    expect(screen.getByTestId("tk-in").textContent).toContain("0")
    expect(screen.getByTestId("tk-in").textContent).not.toContain("-100")
    expect(screen.getByTestId("tk-out").textContent).not.toContain("-5")
  })

  it("组件里没有任何算术（费用全部来自 token-stats）", () => {
    //  先剥注释：本文件的说明文字里就写着这些常数，不剥会命中自己的禁令
    const src = readFileSync("src/components/TokenStats.tsx", "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
    // 每百万 / 一千 这类归一化常数一旦出现在 UI 里，
    // 费用就和 costOf() 的结果漂移，而且没人会发现
    expect(src).not.toMatch(/1_000_000|1e6/)
  })
})