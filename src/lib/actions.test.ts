import { describe, expect, it } from "vitest"
import { ACTION_KINDS, DEFAULT_ACTION, actionOf, actionSpec, applyAction, isActionKind, normalizeAction, sameAction, sanitizeUrl } from "./actions"

describe("actions · 组件动作模型", () => {
  it("八种动作齐全且字段声明完整", () => {
    expect(ACTION_KINDS.map((a) => a.kind)).toEqual(["none", "goto", "back", "url", "toggle", "sheet", "toast", "scroll"])
    for (const a of ACTION_KINDS) {
      expect(a.labelKey.startsWith("action.")).toBe(true)
      expect(a.descKey.startsWith("action.")).toBe(true)
    }
    expect(actionSpec("goto").input).toBe("page")
    expect(actionSpec("url").input).toBe("url")
    expect(actionSpec("nope").kind).toBe("none")
  })

  it("URL 消毒：javascript:/data:/伪域名必须落空", () => {
    expect(sanitizeUrl("https://dji.com")).toBe("https://dji.com")
    expect(sanitizeUrl("mailto:a@b.com")).toBe("mailto:a@b.com")
    expect(sanitizeUrl("/settings")).toBe("/settings")
    expect(sanitizeUrl("dji.com")).toBe("https://dji.com")
    expect(sanitizeUrl("javascript:alert(1)")).toBe("")
    expect(sanitizeUrl("JavaScript:alert(1)")).toBe("")
    expect(sanitizeUrl("data:text/html,<script>")).toBe("")
    expect(sanitizeUrl("java\nscript:alert(1)")).toBe("")
    expect(sanitizeUrl("  ")).toBe("")
    expect(sanitizeUrl("x".repeat(3000))).toBe("")
  })

  it("normalize 清理该 kind 不需要的残留字段", () => {
    expect(normalizeAction({ kind: "back", target: "p2", url: "https://x.com" })).toEqual({ kind: "back" })
    expect(normalizeAction({ kind: "goto", target: "  p2  " })).toEqual({ kind: "goto", target: "p2" })
    expect(normalizeAction({ kind: "url", url: "javascript:x" }).url).toBeUndefined()
    expect(normalizeAction({ kind: "nope" as never })).toEqual({ kind: "none" })
    expect(normalizeAction(null)).toEqual({ kind: "none" })
    expect(normalizeAction(undefined)).toEqual(DEFAULT_ACTION)
  })

  it("向后兼容：没有 action 字段的老组件从 link/back 推导", () => {
    expect(actionOf({ link: "page2" })).toEqual({ kind: "goto", target: "page2" })
    expect(actionOf({ back: true })).toEqual({ kind: "back" })
    expect(actionOf({ link: "", back: false })).toEqual({ kind: "none" })
    expect(actionOf({})).toEqual({ kind: "none" })
  })

  it("新字段优先于旧字段", () => {
    expect(actionOf({ action: { kind: "url", url: "https://a.com" }, link: "page2" })).toEqual({ kind: "url", url: "https://a.com" })
    expect(actionOf({ action: { kind: "none" }, link: "page2" })).toEqual({ kind: "none" })
  })

  it("非法 kind 的 action 字段回落到旧字段而不是变成无动作", () => {
    expect(actionOf({ action: { kind: "wat" as never }, link: "page9" })).toEqual({ kind: "goto", target: "page9" })
  })

  it("applyAction 同步旧字段，旧导出器不会失效", () => {
    const r = applyAction({ link: "old", back: true }, { kind: "goto", target: "new" })
    expect(r).toEqual({ action: { kind: "goto", target: "new" }, link: "new", back: false })
    const b = applyAction({}, { kind: "back" })
    expect(b).toEqual({ action: { kind: "back" }, link: "", back: true })
    const n = applyAction({ link: "x" }, { kind: "none" })
    expect(n.link).toBe("")
  })

  it("sameAction 忽略字段顺序与空值差异", () => {
    expect(sameAction({ kind: "goto", target: "a" }, { target: "a", kind: "goto" })).toBe(true)
    expect(sameAction({ kind: "goto" }, { kind: "goto", target: "" })).toBe(true)
    expect(sameAction({ kind: "goto", target: "a" }, { kind: "goto", target: "b" })).toBe(false)
    expect(sameAction({ kind: "url", url: "javascript:x" }, { kind: "none" })).toBe(false)
  })

  it("isActionKind 白名单", () => {
    expect(isActionKind("sheet")).toBe(true)
    expect(isActionKind("exec")).toBe(false)
    expect(isActionKind(1)).toBe(false)
  })
})