/**
 * 工作区绑定的状态机。
 *
 *  断言的是两件**静默会坏**的事：
 * 1. `bindWorkspace` 必须幂等 —— 开发屏每保存一次文档就会调它一次，
 *    不幂等等于 AI 面板被无意义地重渲（而 AI 面板里有一次流式请求在跑）。
 * 2. `getWorkspace` 必须返回**同一个引用** —— `useSyncExternalStore` 的
 *    getSnapshot 返回新对象会造成无限重渲，而且症状是「整个应用卡死」，
 *    报错只会指向 React 内部，看不出是哪一行造成的。
 */
import { afterEach, describe, expect, it } from "vitest"
import { render, act } from "@testing-library/react"
import { bindWorkspace, clearWorkspace, getWorkspace, __subscribeForTest, useWorkspace, type AiWorkspace } from "./workspace"

afterEach(() => clearWorkspace())

describe("bindWorkspace", () => {
  it("绑定后能读回", () => {
    bindWorkspace({ id: "p1", name: "落地页", language: "react" })
    expect(getWorkspace()).toEqual({ id: "p1", name: "落地页", language: "react" })
  })

  it("★ 值没变时不换引用（无限重渲的根因）", () => {
    bindWorkspace({ id: "p1", name: "A", language: "react" })
    const first = getWorkspace()
    bindWorkspace({ id: "p1", name: "A", language: "react" })
    expect(getWorkspace()).toBe(first)
  })

  it("名字变了就换引用（AI 界面必须跟着变）", () => {
    bindWorkspace({ id: "p1", name: "A", language: "react" })
    const first = getWorkspace()
    bindWorkspace({ id: "p1", name: "B", language: "react" })
    expect(getWorkspace()).not.toBe(first)
    expect(getWorkspace().name).toBe("B")
  })

  it("切项目 = 换 id", () => {
    bindWorkspace({ id: "p1", name: "A" })
    bindWorkspace({ id: "p2", name: "B" })
    expect(getWorkspace().id).toBe("p2")
  })

  it("未绑定时是空串而不是猜一个项目", () => {
    expect(getWorkspace()).toEqual({ id: "", name: "", language: "" })
  })

  it("null / undefined 解绑", () => {
    bindWorkspace({ id: "p1", name: "A" })
    bindWorkspace(null)
    expect(getWorkspace().id).toBe("")
  })

  it("订阅者在变化时被叫到，值没变时不被叫", () => {
    let n = 0
    const off = __subscribeForTest(() => {
      n++
    })
    bindWorkspace({ id: "p1", name: "A" })
    expect(n).toBe(1)
    bindWorkspace({ id: "p1", name: "A" })
    expect(n).toBe(1)
    bindWorkspace({ id: "p2", name: "B" })
    expect(n).toBe(2)
    off()
    bindWorkspace({ id: "p3", name: "C" })
    expect(n).toBe(2)
  })
})

describe("useWorkspace（渲染期契约）", () => {
  it("★ 同一次渲染内多次调用返回同一引用", () => {
    // useSyncExternalStore 在渲染期反复调 getSnapshot。返回新对象 = 无限循环，
    // 而 React 报出来的错只会指向 useSyncExternalStore，看不出是谁坏了。
    // 这条只能在真实的 render 里测：hook 不能裸调。
    const seen: AiWorkspace[] = []
    function Probe() {
      seen.push(useWorkspace())
      seen.push(useWorkspace())
      return null
    }
    render(<Probe />)
    expect(seen.length).toBeGreaterThanOrEqual(2)
    for (const s of seen) expect(s).toBe(seen[0])
  })

  it("★ 绑定变化后订阅方拿到新值", () => {
    function Probe() {
      const ws = useWorkspace()
      return <span data-testid="ws">{ws.name}</span>
    }
    const { getByTestId } = render(<Probe />)
    expect(getByTestId("ws").textContent).toBe("")
    act(() => bindWorkspace({ id: "p9", name: "Z" }))
    expect(getByTestId("ws").textContent).toBe("Z")
  })
})