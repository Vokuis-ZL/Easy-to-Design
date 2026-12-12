/**
 * 消息分片的渲染契约 —— 锁住「与 WorkBuddy 对齐」之后的关键结构。
 *
 * 为什么这些断言要存在：这次改造把工具卡从「一行摘要」改成 WorkBuddy 的
 * 两行标题 + 状态图标 + hover 折叠箭头，把统计条从气泡内挪到气泡外，
 * 把思考标题改成流光文字 —— 这些都是**结构**，不是样式。
 * 样式改一次不要紧，结构被改回去却没人察觉，那才是真问题。
 */
import { describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import MessageParts, { TurnSummary } from "./MessageParts"
import type { ChatMsg } from "../../lib/ai/parts"

const t = (k: string, vars?: Record<string, string | number>) => {
  const map: Record<string, string> = {
    "ai2.think": "思考过程",
    "ai2.toolInput": "输入",
    "ai2.toolOutput": "输出",
    "ai2.tool.apply_design": "生成设计",
    "ai2.sum.done": "已完成",
    "ai2.sum.time": "用时 {s}",
    "ai2.sum.tools": "{n} 次工具调用",
    "ai2.sum.tokens": "{n} tokens",
    "ai2.sum.tokensIn": "输入 tokens",
    "ai2.sum.tokensOut": "输出 tokens",
  }
  let v = map[k] ?? k
  if (vars) for (const [kk, vv] of Object.entries(vars)) v = v.replace("{" + kk + "}", String(vv))
  return v
}

function toolMsg(status: "pending" | "running" | "completed" | "error"): ChatMsg {
  return {
    role: "assistant",
    parts: [
      {
        type: "tool",
        id: "t1",
        tool: "apply_design",
        status,
        title: "3 屏 / 24 个组件",
        input: '{"a":1}',
        output: '{"b":2}',
      },
    ],
  }
}

describe("MessageParts · 工具调用卡（WorkBuddy 卡片语法）", () => {
  it("两行标题：工具名一行、摘要一行", () => {
    const { container } = render(<MessageParts msg={toolMsg("completed")} t={t} />)
    const card = container.querySelector(".etd-ai2-tcall") as HTMLElement
    expect(card).toBeTruthy()
    expect(card.querySelector(".etd-ai2-tcall-name")?.textContent).toBe("生成设计")
    expect(card.querySelector(".etd-ai2-tcall-title")?.textContent).toBe("3 屏 / 24 个组件")
    // 两行标题是 WorkBuddy 的 `.title-wrapper`（column）语义
    expect(card.querySelector(".etd-ai2-tcall-titles")).toBeTruthy()
  })

  it("状态由 data-status 承载：四态（spec 一.2）", () => {
    for (const s of ["pending", "running", "completed", "error"] as const) {
      const { container } = render(<MessageParts msg={toolMsg(s)} t={t} />)
      expect((container.querySelector(".etd-ai2-tcall") as HTMLElement).dataset.status).toBe(s)
    }
  })

  it("折叠箭头在卡片里，且输入输出各自带标签", () => {
    const { container } = render(<MessageParts msg={toolMsg("completed")} t={t} />)
    expect(container.querySelector(".etd-ai2-tcall-chev")).toBeTruthy()
    const labs = [...container.querySelectorAll(".etd-ai2-tcall-lab")].map((e) => e.textContent)
    expect(labs).toEqual(["输入", "输出"])
  })
})

describe("MessageParts · 思考过程", () => {
  it("流式期间标题走流光（shining），折叠体带正文", () => {
    const msg: ChatMsg = {
      role: "assistant",
      parts: [{ type: "reasoning", text: "先拆结构", ms: 1200 }],
    }
    const { container } = render(<MessageParts msg={msg} t={t} streaming />)
    const think = container.querySelector(".etd-ai2-think") as HTMLElement
    expect(think.classList.contains("etd-ai2-shining")).toBe(false)
    expect(think.querySelector(".etd-ai2-think-t")?.textContent).toBe("思考过程")
    expect(think.querySelector(".etd-ai2-think-ms")?.textContent).toBe("1.2s")
    expect(container.querySelector(".etd-ai2-think-body")?.textContent).toBe("先拆结构")
  })

  it("流式时（open）标题带流光 class", () => {
    const msg: ChatMsg = { role: "assistant", parts: [{ type: "reasoning", text: "在想" }] }
    const { container } = render(<MessageParts msg={msg} t={t} streaming />)
    const title = container.querySelector(".etd-ai2-think-t") as HTMLElement
    expect(title.classList.contains("etd-ai2-shining")).toBe(true)
  })

  it("★ 边想边说：流入中的那块思考自动展开，已归档的收起", () => {
    const msg: ChatMsg = {
      role: "assistant",
      parts: [{ type: "reasoning", text: "想一", ms: 100 }, { type: "text", text: "答一" }, { type: "reasoning", text: "想二" }],
    }
    const { container } = render(<MessageParts msg={msg} t={t} streaming />)
    const thinks = container.querySelectorAll(".etd-ai2-think")
    expect(thinks).toHaveLength(2)
    expect(thinks[0].hasAttribute("open")).toBe(false)
    expect(thinks[1].hasAttribute("open")).toBe(true)
  })

  it("不流式（历史消息）一律收起，点开才看", () => {
    const msg: ChatMsg = { role: "assistant", parts: [{ type: "reasoning", text: "想一" }] }
    const { container } = render(<MessageParts msg={msg} t={t} />)
    const think = container.querySelector(".etd-ai2-think") as HTMLElement
    expect(think.hasAttribute("open")).toBe(false)
  })
})

describe("TurnSummary · 本轮总结（回复末尾统计条）", () => {
  it("一行灰字：已完成 · 用时 · 工具次数 · tokens", () => {
    const { container } = render(
      <TurnSummary stats={{ ms: 3200, tools: 2, tokensIn: 1840, tokensOut: 620 }} t={t} />
    )
    const text = (container.querySelector(".etd-ai2-sum-t") as HTMLElement).textContent ?? ""
    expect(text).toContain("已完成")
    expect(text).toContain("用时 3.2s")
    expect(text).toContain("2 次工具调用")
    expect(text).toContain("2.5k tokens")
  })

  it("展开后给出输入 / 输出 token 明细", () => {
    const { container } = render(
      <TurnSummary stats={{ ms: 1000, tools: 1, tokensIn: 1840, tokensOut: 620 }} t={t} />
    )
    const rows = [...container.querySelectorAll(".etd-ai2-sum-row")].map((e) => e.textContent)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toContain("输入 tokens")
    expect(rows[0]).toContain("1,840")
    expect(rows[1]).toContain("输出 tokens")
    expect(rows[1]).toContain("620")
  })

  it("没有 token 用量时不画明细区（不出现空的行）", () => {
    const { container } = render(<TurnSummary stats={{ ms: 1000, tools: 0, tokensIn: 0, tokensOut: 0 }} t={t} />)
    expect(container.querySelector(".etd-ai2-sum-body")).toBeNull()
  })
})
