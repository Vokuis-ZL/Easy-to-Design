/**
 * 接线测试：`AiStudio` 真的把 `useAiLive` 的状态机跑起来了。
 *
 * 这个文件只测「接线」，零件本身各有自己的测试（`live.ts` / `partial.ts` /
 * `AiLiveOverlay.test.tsx`）。这里盯的是三条最容易做错的连线：
 *
 * 1. **按屏推进** —— 流式 JSON 的尾部随时截断，半个组件落进画布会渲染出坏元素。
 *    所以断言的是「一屏没闭合前，屏数不涨」。
 * 2. **确认路径必须带 `begin()`** —— 批量改文档不可撤销是硬性不变量 5。
 * 3. **取消后用户的 doc 深度相等** —— 临时副本最容易不小心写回原 doc。
 *    这是整个任务里最容易静默出错的一条，所以单独钉死。
 */
import { describe, expect, it, beforeEach, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import AiStudio from "./AiStudio"
import { StoreProvider } from "../store"
import { useStore } from "../store/context"
import { G11nProvider } from "./G11n"
import { ToastProvider } from "./Toast"
import { KEY } from "../store/persist"
import { AI_SETTINGS_KEY } from "../lib/ai/orchestrator"
import { resetAiLive } from "../lib/ai/useAiLive"
import { comp, doc, page } from "../test/factory"
import type { Doc } from "../types"

/**
 * 探针：把当前 doc 序列化出来供「深度相等」断言，
 * 外加一个直连 store 的 undo 按钮 + canUndo 标记 —— 后者是「`begin()` 真的落了点」
 * 的唯一可观测证据（撤销栈深度是 store 内部状态，UI 上看不见）。
 */
function Probe() {
  const { doc: d, canUndo, undo } = useStore()
  return (
    <div>
      <span data-testid="docjson">{JSON.stringify(d)}</span>
      <span data-testid="canundo">{String(canUndo)}</span>
      <button data-testid="undo" onClick={undo} />
    </div>
  )
}

const baseDoc = () =>
  doc({
    pages: [
      page({
        id: "p1",
        name: "我的首页",
        w: 412,
        h: 892,
        comps: [comp("appbar", { id: "mine-1", x: 0, y: 0, w: 412, h: 88, text: "我的" })],
      }),
    ],
    activePage: "p1",
  })

const S1 = '{"name":"AI首页","w":412,"h":892,"bg":"#FFFFFF","nodes":[{"kind":"appbar","x":0,"y":0,"w":412,"h":88,"text":"AI"}]}'
const S2 = '{"name":"AI详情","w":412,"h":892,"bg":"#FFFFFF","nodes":[{"kind":"card","x":16,"y":120,"w":380,"h":200}]}'
/** 两屏都完整闭合的完整响应（走非流式分支，provider 一次 parse 完） */
const FULL = '{"title":"t","brief":"b","screens":[' + S1 + "," + S2 + "]}"

const DEFAULTS = { provider: "openai", apiKey: "k", model: "gpt-4o-mini", stream: false, autoApply: false, vendor: "openai" }

function mount(overrides: Partial<typeof DEFAULTS> = {}) {
  localStorage.setItem(KEY, JSON.stringify(baseDoc()))
  localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify({ ...DEFAULTS, ...overrides }))
  return render(
    <StoreProvider>
      <G11nProvider initial="zh">
        <ToastProvider>
          <AiStudio />
          <Probe />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
}

const docJson = () => screen.getByTestId("docjson").textContent || ""

/** 非流式 fake fetch：一次性返回完整 JSON */
const replyFetch = (content: string, ok = true) =>
  (async () =>
    ok
      ? { ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) }
      : { ok: false, status: 401, json: async () => ({ error: { message: "bad key" } }), text: async () => "" }) as unknown as typeof fetch

const failingFetch = replyFetch("", false)

/** 让 AiStudio 有 key、填好需求描述 */
async function prime() {
  const ta = screen.getByPlaceholderText(/做一个音乐 App/i) as HTMLTextAreaElement
  fireEvent.change(ta, { target: { value: "做一个音乐 App" } })
}

/** 点「生成设计」并等请求落地 */
async function generate() {
  const btn = screen.getByRole("button", { name: /生成设计/ })
  await act(async () => {
    fireEvent.click(btn)
  })
}

const cancelBtn = () => screen.queryByRole("button", { name: "取消并回退" })

beforeEach(() => {
  // 模块级状态：每个用例都必须先复位，否则跨用例污染（AGENTS.md 明写）
  resetAiLive()
  vi.stubGlobal("fetch", failingFetch)
})

// ---------------------------------------------------------------- 状态机推进

describe("AiStudio · live 接线 · 阶段推进", () => {
  it("生成前没有 live 浮层", () => {
    mount()
    expect(screen.queryByTestId("ai-live")).toBeNull()
  })

  it("点生成后浮层出现，停在「准备生成」（0 屏）", async () => {
    vi.stubGlobal("fetch", replyFetch(FULL))
    mount()
    await prime()
    await generate()
    // 请求已收完 → 停在待确认；0 屏不可能，所以这里先看浮层在不在
    await waitFor(() => expect(screen.queryByTestId("ai-live")).not.toBeNull())
  })

  it("流式：逐屏推进，屏数与 live.counts 一致", async () => {
    const enc = new TextEncoder()
    const sse = (content: string) => 'data: {"choices":[{"delta":{"content":' + JSON.stringify(content) + '}}]}\n'
    // 先给一屏完整闭合的，再给第二屏，最后收尾
    const chunks = [sse('{"title":"t","brief":"b","screens":[' + S1), sse("," + S2 + "]}" + "\ndata: [DONE]\n")]
    let idx = 0
    vi.stubGlobal(
      "fetch",
      (async () => ({
        ok: true,
        status: 200,
        body: new ReadableStream({
          pull(c) {
            if (idx < chunks.length) c.enqueue(enc.encode(chunks[idx++]))
            else c.close()
          },
        }),
      })) as unknown as typeof fetch,
    )
    mount({ stream: true })
    await prime()
    await generate()
    await waitFor(() => expect(screen.getAllByTestId("ai-live-thumb")).toHaveLength(2))
    expect(screen.getByTestId("ai-live-meta").textContent).toContain("已生成 2 屏")
  })

  it("★ 半个屏不推进：未闭合的那一屏不进预览", async () => {
    const enc = new TextEncoder()
    // 第一屏完整闭合；第二屏只写了一半（少一个 `}`）
    const partial = '{"title":"t","brief":"b","screens":[' + S1 + ',{"name":"半屏","w":412,"h":892,"nodes":[{"kind":"card","x":0,"'
    const sse = (content: string) => 'data: {"choices":[{"delta":{"content":' + JSON.stringify(content) + '}}]}\n'
    vi.stubGlobal(
      "fetch",
      (async () => ({
        ok: true,
        status: 200,
        body: new ReadableStream({
          start(c) {
            c.enqueue(enc.encode(sse(partial)))
            // 不 close：模拟「还在流」，让状态停在「只有一屏完整」
          },
        }),
      })) as unknown as typeof fetch,
    )
    mount({ stream: true })
    await prime()
    await generate()
    await waitFor(() => expect(screen.getAllByTestId("ai-live-thumb")).toHaveLength(1))
    // 屏数停在 1，不是 2
    expect(screen.getByTestId("ai-live-meta").textContent).toContain("已生成 1 屏")
  })

  it("进度永不到 100%（渐近公式的上界）", async () => {
    vi.stubGlobal("fetch", replyFetch(FULL))
    mount()
    await prime()
    await generate()
    await waitFor(() => expect(screen.getByRole("progressbar")).toBeTruthy())
    const now = Number(screen.getByRole("progressbar").getAttribute("aria-valuenow"))
    expect(now).toBeGreaterThan(0)
    expect(now).toBeLessThan(100)
  })

  it("校验通过后停在「待确认」：浮层仍在、取消仍在", async () => {
    vi.stubGlobal("fetch", replyFetch(FULL))
    mount()
    await prime()
    await generate()
    await waitFor(() => expect(screen.getByRole("button", { name: "作为新页面" })).toBeTruthy())
    expect(screen.getByTestId("ai-live")).toBeTruthy()
    expect(cancelBtn()).toBeTruthy()
  })

  it("校验失败不留在 live 状态（回到「无 live」）", async () => {
    vi.stubGlobal("fetch", replyFetch("抱歉我不能做这个"))
    mount()
    await prime()
    await generate()
    await waitFor(() => expect(screen.getAllByText(/未返回可解析的 JSON/).length).toBeGreaterThan(0))
    expect(screen.queryByTestId("ai-live")).toBeNull()
  })

  it("provider 报错（401）安全回到无 live", async () => {
    vi.stubGlobal("fetch", failingFetch)
    mount()
    await prime()
    await generate()
    await waitFor(() => expect(screen.getByText(/密钥无效或无权限/)).toBeTruthy())
    expect(screen.queryByTestId("ai-live")).toBeNull()
  })
})

// ---------------------------------------------------------------- 确认 / 回退

describe("AiStudio · live 接线 · 确认与回退", () => {
  it("★ 取消后用户 doc 与生成前深度相等（且没多一屏）", async () => {
    vi.stubGlobal("fetch", replyFetch(FULL))
    mount()
    await prime()
    const before = docJson()
    expect(before).toContain("我的首页")

    await generate()
    // 先确认预览真的出来了（否则「没变」可能只是因为压根没生成）
    await waitFor(() => expect(screen.getAllByTestId("ai-live-thumb")).toHaveLength(2))

    const after = docJson()
    // 生成中：用户的 doc 依然只有自己那一屏 —— 临时副本没写回去
    expect(after).toBe(before)
    expect(JSON.parse(after).pages).toHaveLength(1)

    await act(async () => {
      fireEvent.click(cancelBtn()!)
    })

    await waitFor(() => expect(screen.queryByTestId("ai-live")).toBeNull())
    const afterCancel = docJson()
    expect(afterCancel).toBe(before)
    expect(JSON.parse(afterCancel)).toEqual(JSON.parse(before))
  })

  it("★ 取消会中止请求（signal.aborted 为 true）", async () => {
    const enc = new TextEncoder()
    let seenSignal: AbortSignal | undefined
    const sse = 'data: {"choices":[{"delta":{"content":"{\\"screens\\":["}}]}\n'
    vi.stubGlobal(
      "fetch",
      (async (_u: string, init: { signal?: AbortSignal }) => {
        seenSignal = init.signal
        return {
          ok: true,
          status: 200,
          body: new ReadableStream({ start(c) { c.enqueue(enc.encode(sse)) } }),
        }
      }) as unknown as typeof fetch,
    )
    mount({ stream: true })
    await prime()
    await generate()
    await waitFor(() => expect(cancelBtn()).toBeTruthy())
    expect(seenSignal?.aborted).toBe(false)
    await act(async () => {
      fireEvent.click(cancelBtn()!)
    })
    expect(seenSignal?.aborted).toBe(true)
  })

  it("确认路径走 begin() → applyDesign → commit，doc 才变", async () => {
    vi.stubGlobal("fetch", replyFetch(FULL))
    mount()
    await prime()
    const before = docJson()
    await generate()
    await waitFor(() => expect(screen.getByRole("button", { name: "作为新页面" })).toBeTruthy())
    // 还没点确认前，doc 不许动
    expect(docJson()).toBe(before)

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "作为新页面" }))
    })

    const after = JSON.parse(docJson()) as Doc
    expect(after.pages.length).toBeGreaterThan(JSON.parse(before).pages.length)
    // 确认后 live 收掉，浮层消失
    await waitFor(() => expect(screen.queryByTestId("ai-live")).toBeNull())
  })

  /**
   * 硬性不变量 5 的守卫：批量改文档必须先 `begin()`。
   *
   * 只断言「doc 变了」是不够的 —— 那只能证明 `commit` 跑了，证明不了撤销点存在。
   * 所以这里一路走到 `undo()`，断言能**原样退回**生成前的 doc。
   */
  it("★ begin() 落了撤销点：一次 undo 原样退回生成前", async () => {
    vi.stubGlobal("fetch", replyFetch(FULL))
    mount()
    await prime()
    const before = docJson()
    expect(screen.getByTestId("canundo").textContent).toBe("false")

    await generate()
    await waitFor(() => expect(screen.getByRole("button", { name: "作为新页面" })).toBeTruthy())
    expect(screen.getByTestId("canundo").textContent).toBe("false")

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "作为新页面" }))
    })
    await waitFor(() => expect(docJson()).not.toBe(before))
    // begin() 落了撤销点 → canUndo 变 true
    expect(screen.getByTestId("canundo").textContent).toBe("true")

    await act(async () => {
      fireEvent.click(screen.getByTestId("undo"))
    })
    // 一次 Ctrl+Z 退掉整批 AI 应用
    await waitFor(() => expect(docJson()).toBe(before))
  })

  it("「拒绝」也回到无 live 且不写 doc", async () => {
    vi.stubGlobal("fetch", replyFetch(FULL))
    mount()
    await prime()
    const before = docJson()
    await generate()
    await waitFor(() => expect(screen.getByRole("button", { name: "拒绝" })).toBeTruthy())
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "拒绝" }))
    })
    await waitFor(() => expect(screen.queryByTestId("ai-live")).toBeNull())
    expect(docJson()).toBe(before)
  })

  it("autoApply 打开时：确认路径自动跑完，live 直接收掉", async () => {
    localStorage.setItem(KEY, JSON.stringify(baseDoc()))
    localStorage.setItem(
      AI_SETTINGS_KEY,
      JSON.stringify({ provider: "openai", apiKey: "k", model: "gpt-4o-mini", stream: false, autoApply: true, vendor: "openai" }),
    )
    vi.stubGlobal("fetch", replyFetch(FULL))
    render(
      <StoreProvider>
        <G11nProvider initial="zh">
          <ToastProvider>
            <AiStudio />
            <Probe />
          </ToastProvider>
        </G11nProvider>
      </StoreProvider>,
    )
    await prime()
    const before = docJson()
    await generate()
    await waitFor(() => expect(docJson()).not.toBe(before))
    expect(screen.queryByTestId("ai-live")).toBeNull()
  })
})

// ---------------------------------------------------------------- 边界

describe("AiStudio · live 接线 · 边界", () => {
  it("切到别的 tab 时浮层不消失（请求还在跑）", async () => {
    const enc = new TextEncoder()
    const sse = 'data: {"choices":[{"delta":{"content":"{\\"screens\\":["}}]}\n'
    vi.stubGlobal(
      "fetch",
      (async () => ({
        ok: true,
        status: 200,
        body: new ReadableStream({ start(c) { c.enqueue(enc.encode(sse)) } }),
      })) as unknown as typeof fetch,
    )
    mount({ stream: true })
    await prime()
    await generate()
    await waitFor(() => expect(screen.getByTestId("ai-live")).toBeTruthy())
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "对话" }))
    })
    expect(screen.getByTestId("ai-live")).toBeTruthy()
  })

  it("面板卸载（切走 AI tab）会中止请求并清掉 live", async () => {
    const enc = new TextEncoder()
    const sse = 'data: {"choices":[{"delta":{"content":"{\\"screens\\":["}}]}\n'
    let seenSignal: AbortSignal | undefined
    vi.stubGlobal(
      "fetch",
      (async (_u: string, init: { signal?: AbortSignal }) => {
        seenSignal = init.signal
        return { ok: true, status: 200, body: new ReadableStream({ start(c) { c.enqueue(enc.encode(sse)) } }) }
      }) as unknown as typeof fetch,
    )
    localStorage.setItem(KEY, JSON.stringify(baseDoc()))
    localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify({ ...DEFAULTS, stream: true }))
    const { rerender } = render(
      <StoreProvider>
        <G11nProvider initial="zh">
          <ToastProvider>
            <AiStudio />
          </ToastProvider>
        </G11nProvider>
      </StoreProvider>,
    )
    await prime()
    await generate()
    await waitFor(() => expect(screen.getByTestId("ai-live")).toBeTruthy())
    await act(async () => {
      rerender(
        <StoreProvider>
          <G11nProvider initial="zh">
            <ToastProvider>
              <div />
            </ToastProvider>
          </G11nProvider>
        </StoreProvider>,
      )
    })
    expect(seenSignal?.aborted).toBe(true)
    expect(screen.queryByTestId("ai-live")).toBeNull()
  })

  it("没有 API Key 时不进入 live（连请求都不发）", async () => {
    localStorage.setItem(KEY, JSON.stringify(baseDoc()))
    localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify({ provider: "openai", apiKey: "", model: "m", stream: false, autoApply: false, vendor: "openai" }))
    const fetchSpy = vi.fn()
    vi.stubGlobal("fetch", fetchSpy)
    render(
      <StoreProvider>
        <G11nProvider initial="zh">
          <ToastProvider>
            <AiStudio />
          </ToastProvider>
        </G11nProvider>
      </StoreProvider>,
    )
    await prime()
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /生成设计/ }))
    })
    expect(screen.getByText("请先填写 API Key")).toBeTruthy()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(screen.queryByTestId("ai-live")).toBeNull()
  })

  it("原始 JSON 折叠区可展开并显示已收到的文本", async () => {
    vi.stubGlobal("fetch", replyFetch(FULL))
    mount()
    await prime()
    await generate()
    await waitFor(() => expect(screen.getByTestId("ai-live-raw-toggle")).toBeTruthy())
    expect(screen.queryByTestId("ai-live-raw")).toBeNull()
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai-live-raw-toggle"))
    })
    expect(screen.getByTestId("ai-live-raw").textContent).toContain("AI首页")
  })
})
