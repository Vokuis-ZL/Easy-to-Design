/**
 * `useAiLive` 的纯状态机测试（不牵 React）。
 *
 * 覆盖门槛盯的是 `src/lib/**`，而这里测的是三条「接线之前必须先对」的语义：
 * 1. **按屏推进** —— 未闭合的屏绝不进 `pages`（半个组件会渲染出坏元素）
 * 2. **渐近进度** —— 永远不到 1
 * 3. **cancel/clear 一定回到 idle** —— 不留残状态
 */
import { describe, expect, it, beforeEach } from "vitest"
import {
  beginAiLive,
  cancelAiLive,
  clearAiLive,
  flushAiLive,
  getAiLive,
  pushAiLive,
  resetAiLive,
  settleAiLive,
  toggleAiLiveRaw,
} from "./useAiLive"
import { doc, page } from "../../test/factory"

const S1 = '{"name":"首页","w":412,"h":892,"bg":"#FFFFFF","nodes":[{"kind":"appbar","x":0,"y":0,"w":412,"h":88}]}'
const S2 = '{"name":"详情","w":412,"h":892,"bg":"#FFFFFF","nodes":[{"kind":"card","x":16,"y":120,"w":380,"h":200}]}'
const FULL = '{"title":"t","brief":"b","screens":[' + S1 + "," + S2 + "]}"

const baseDoc = () => doc({ pages: [page({ id: "p1", name: "我的" })], activePage: "p1" })

beforeEach(() => {
  resetAiLive()
})

describe("ai/useAiLive · 起始状态", () => {
  it("初始是 idle 且没有临时 doc", () => {
    const s = getAiLive()
    expect(s.phase).toBe("idle")
    expect(s.live.active).toBe(false)
    expect(s.doc).toBeNull()
    expect(s.pages).toHaveLength(0)
  })

  it("begin 之后进入 streaming，pendingName 是模型名", () => {
    beginAiLive("gpt-4o-mini")
    const s = getAiLive()
    expect(s.phase).toBe("streaming")
    expect(s.live.active).toBe(true)
    expect(s.live.pendingName).toBe("gpt-4o-mini")
    expect(s.live.progress).toBe(0)
  })

  it("begin 会中止上一次未收尾的请求", () => {
    const a = beginAiLive("a")
    const b = beginAiLive("b")
    expect(a.aborted).toBe(true)
    expect(b.aborted).toBe(false)
  })
})

describe("ai/useAiLive · 按屏推进", () => {
  it("一屏完整闭合才进 pages", () => {
    beginAiLive("m")
    pushAiLive('{"title":"t","brief":"b","screens":[' + S1, baseDoc())
    expect(getAiLive().pages).toHaveLength(1)
    expect(getAiLive().live.screensDone).toBe(1)
  })

  it("★ 半个屏绝不进 pages（尾部截断）", () => {
    beginAiLive("m")
    pushAiLive('{"title":"t","brief":"b","screens":[' + S1 + ',{"name":"半屏","w":412,"h":892,"nodes":[{"kind":"card","x":0,"', baseDoc())
    const s = getAiLive()
    expect(s.pages).toHaveLength(1)
    expect(s.live.screensDone).toBe(1)
    // 正在写的那一屏的名字被记下来了（用户看得见「下一步在做什么」）
    expect(s.live.pendingName).toBe("半屏")
  })

  it("字符串里的花括号不参与深度计数", () => {
    beginAiLive("m")
    pushAiLive('{"title":"t","brief":"b","screens":[{"name":"带}的屏","w":412,"h":892,"nodes":[]}]}', baseDoc())
    expect(getAiLive().pages).toHaveLength(1)
    expect(getAiLive().pages[0].name).toBe("带}的屏")
  })

  it("畸形输入不抛、不崩", () => {
    beginAiLive("m")
    expect(() => pushAiLive("}}}{{{ ???", baseDoc())).not.toThrow()
    expect(() => pushAiLive("", baseDoc())).not.toThrow()
    expect(getAiLive().phase).toBe("streaming")
  })

  it("idle 状态下 push 无效", () => {
    pushAiLive(FULL, baseDoc())
    expect(getAiLive().phase).toBe("idle")
    expect(getAiLive().pages).toHaveLength(0)
  })

  it("进度是渐近的：永远不到 1", () => {
    const a = baseDoc()
    beginAiLive("m")
    pushAiLive('{"title":"t","brief":"b","screens":[', a)
    for (let i = 0; i < 40; i++) {
      pushAiLive((i ? "," : "") + S1.replace("首页", "屏" + i), a)
    }
    const s = getAiLive()
    expect(s.pages).toHaveLength(40)
    const p = s.live.progress
    expect(p).toBeGreaterThan(0)
    expect(p).toBeLessThan(1)
    expect(p).toBeLessThanOrEqual(0.97)
  })
})

describe("ai/useAiLive · flush（非流式补刀）", () => {
  it("flush 用完整 raw 重建，与逐段 push 结果一致", () => {
    const a = doc({ pages: [page({ id: "p1", name: "我的" })], activePage: "p1" })
    beginAiLive("m")
    pushAiLive('{"title":"t","brief":"b","screens":[' + S1, a)
    pushAiLive("," + S2 + "]}", a)
    const streamed = getAiLive()

    resetAiLive()
    beginAiLive("m")
    flushAiLive(FULL, a)
    const flushed = getAiLive()

    expect(flushed.pages).toHaveLength(streamed.pages.length)
    expect(flushed.live.screensDone).toBe(streamed.live.screensDone)
    expect(flushed.pages.map((p) => p.id)).toEqual(streamed.pages.map((p) => p.id))
  })

  it("flush 幂等：调两次结果不变（不会把文本喂两遍）", () => {
    const a = baseDoc()
    beginAiLive("m")
    flushAiLive(FULL, a)
    const one = getAiLive().pages.length
    flushAiLive(FULL, a)
    expect(getAiLive().pages).toHaveLength(one)
  })

  it("非 streaming 时 flush 无效", () => {
    flushAiLive(FULL, baseDoc())
    expect(getAiLive().phase).toBe("idle")
  })
})

describe("ai/useAiLive · 临时 doc 隔离", () => {
  it("★ 临时 doc 不改用户的 doc（引用与内容都不动）", () => {
    const a = baseDoc()
    const snapshot = JSON.stringify(a)
    beginAiLive("m")
    pushAiLive(FULL, a)
    expect(getAiLive().doc).not.toBeNull()
    expect(JSON.stringify(a)).toBe(snapshot)
    // 临时 doc 是新对象（含用户未触及的页面 + AI 的新屏）
    expect(getAiLive().doc).not.toBe(a)
  })

  it("用户原有的页面在临时 doc 里保留", () => {
    const a = baseDoc()
    beginAiLive("m")
    pushAiLive(FULL, a)
    expect(getAiLive().doc?.pages.some((p) => p.name === "我的")).toBe(true)
  })
})

describe("ai/useAiLive · 收敛口", () => {
  it("settle 停在 confirm 且进度仍不到 100%", () => {
    beginAiLive("m")
    pushAiLive(FULL, baseDoc())
    settleAiLive()
    const s = getAiLive()
    expect(s.phase).toBe("confirm")
    expect(s.live.active).toBe(true)
    expect(s.live.progress).toBeLessThan(1)
    expect(s.pages).toHaveLength(2)
  })

  it("settle 在非 streaming 时是 no-op", () => {
    settleAiLive()
    expect(getAiLive().phase).toBe("idle")
  })

  it("★ cancel 中止请求 + 丢弃临时副本 + 回到 idle", () => {
    const sig = beginAiLive("m")
    pushAiLive(FULL, baseDoc())
    expect(getAiLive().doc).not.toBeNull()
    cancelAiLive()
    expect(sig.aborted).toBe(true)
    const s = getAiLive()
    expect(s.phase).toBe("idle")
    expect(s.doc).toBeNull()
    expect(s.pages).toHaveLength(0)
    expect(s.live.active).toBe(false)
  })

  it("clear 回到 idle 但不中止（请求已经结束了）", () => {
    const sig = beginAiLive("m")
    pushAiLive(FULL, baseDoc())
    clearAiLive()
    expect(sig.aborted).toBe(false)
    expect(getAiLive().phase).toBe("idle")
  })

  it("cancel 之后 push 不再有任何效果", () => {
    beginAiLive("m")
    cancelAiLive()
    pushAiLive(FULL, baseDoc())
    expect(getAiLive().pages).toHaveLength(0)
  })

  it("reset 是 cancel 的超集（连信号一起清）", () => {
    const sig = beginAiLive("m")
    pushAiLive(FULL, baseDoc())
    resetAiLive()
    expect(sig.aborted).toBe(false)
    expect(getAiLive().phase).toBe("idle")
    expect(getAiLive().doc).toBeNull()
  })
})

describe("ai/useAiLive · 原始 JSON 折叠区", () => {
  it("默认收起，raw 为空", () => {
    beginAiLive("m")
    expect(getAiLive().rawOpen).toBe(false)
    expect(getAiLive().raw).toBe("")
  })

  it("toggle 后带上累积的 raw，再 toggle 收回", () => {
    beginAiLive("m")
    pushAiLive('{"title":"t","brief":"b","screens":[' + S1, baseDoc())
    toggleAiLiveRaw()
    expect(getAiLive().rawOpen).toBe(true)
    expect(getAiLive().raw).toContain("首页")
    toggleAiLiveRaw()
    expect(getAiLive().rawOpen).toBe(false)
  })

  it("展开状态下每个 delta 都刷新 raw（不然展开就白展开）", () => {
    const a = baseDoc()
    beginAiLive("m")
    pushAiLive('{"title":"t","brief":"b","screens":[' + S1, a)
    toggleAiLiveRaw()
    pushAiLive("," + S2, a)
    expect(getAiLive().raw).toContain("详情")
  })
})
