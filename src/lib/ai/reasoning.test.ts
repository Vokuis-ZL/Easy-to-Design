import { describe, expect, it } from "vitest"
import { parseReasoning, parseSseLines, parseSseParts } from "./provider"

const openaiChunk = (delta: Record<string, unknown>) =>
  "data: " + JSON.stringify({ choices: [{ delta }] }) + "\n"

describe("parseSseParts · 思考与正文分流", () => {
  it("OpenAI 兼容：reasoning_content 进思考，content 进正文", () => {
    expect(parseSseParts("openai", openaiChunk({ reasoning_content: "想" }))).toEqual([{ reasoning: "想" }])
    expect(parseSseParts("openai", openaiChunk({ content: "答" }))).toEqual([{ text: "答" }])
  })

  it("OpenRouter 风格 reasoning 也认", () => {
    expect(parseSseParts("openai", openaiChunk({ reasoning: "想" }))).toEqual([{ reasoning: "想" }])
  })

  it("Anthropic：thinking_delta 进思考，text_delta 进正文", () => {
    const think =
      "data: " + JSON.stringify({ type: "content_block_delta", delta: { type: "thinking_delta", thinking: "嗯" } }) + "\n"
    const text =
      "data: " + JSON.stringify({ type: "content_block_delta", delta: { type: "text_delta", text: "好" } }) + "\n"
    expect(parseSseParts("anthropic", think)).toEqual([{ reasoning: "嗯" }])
    expect(parseSseParts("anthropic", text)).toEqual([{ text: "好" }])
  })

  it("Gemini：thought 标记的 part 进思考", () => {
    const chunk =
      "data: " +
      JSON.stringify({ candidates: [{ content: { parts: [{ text: "想", thought: true }, { text: "答" }] } }] }) +
      "\n"
    expect(parseSseParts("gemini", chunk)).toEqual([{ reasoning: "想" }, { text: "答" }])
  })

  it("★ 兼容入口 parseSseLines 只返回正文（不会把思考混进去）", () => {
    expect(parseSseLines("openai", openaiChunk({ reasoning_content: "想", content: "答" }))).toEqual(["答"])
  })

  it("坏行与 [DONE] 都被忽略", () => {
    expect(parseSseParts("openai", "data: [DONE]\ndata: {oops}\n")).toEqual([])
  })
})

describe("parseReasoning · 非流式", () => {
  it("OpenAI 兼容读 message.reasoning_content", () => {
    expect(parseReasoning("openai", { choices: [{ message: { reasoning_content: "想" } }] })).toBe("想")
  })

  it("Anthropic 读 type=thinking 的块", () => {
    expect(parseReasoning("anthropic", { content: [{ type: "thinking", thinking: "想" }, { type: "text", text: "答" }] })).toBe("想")
  })

  it("没有思考就是空串（不是 undefined）", () => {
    expect(parseReasoning("openai", { choices: [{ message: { content: "答" } }] })).toBe("")
  })
})
