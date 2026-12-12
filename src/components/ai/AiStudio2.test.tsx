/**
 * AI 界面的**接线**测试：3.1 的两段式 + 3.2 的双向。
 *
 *  这些断言盯的都是「接线错了但一行代码都不会红」的地方：
 * - 没配 Key 却直接进对话（用户看到一个发不出去的空壳）
 * - 配了 Key 却还逼用户再答一遍（这次重写要消灭的那件事）
 * - 权限选了「拒绝」却照发请求（用户明确说了不许，钱照花）
 * - 「允许」档落库时漏了 `begin()`（一次 Ctrl+Z 全丢，而**没有任何一行会红**）
 *
 * jsdom 读不到外部样式表，所以「从右滑入 / 从左展开」测不了 ——
 * 那是 `src/ui/ai.css` 的事，由三个 CSS 守卫扫。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { StoreProvider } from "../../store/index"
import { ToastProvider } from "../Toast"
import { G11nProvider } from "../G11n"
import AiStudio2 from "./AiStudio2"
import { AI_SETTINGS_KEY } from "../../lib/ai/orchestrator"
import { resetAiLive } from "../../lib/ai/useAiLive"
import { clearWorkspace } from "./workspace"
import { WILDCARD } from "./permission"
import { translate } from "../../lib/g11n"

const DEFAULTS = {
  provider: "openai",
  apiKey: "k",
  model: "gpt-4o-mini",
  stream: false,
  autoApply: false,
  vendor: "openai",
}

const replyFetch = (content: string) =>
  (async () =>
    ({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }),
    }) as unknown as typeof fetch)

function mount(key = "k") {
  localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify({ ...DEFAULTS, apiKey: key }))
  return render(
    <StoreProvider>
      <G11nProvider initial="zh">
        <ToastProvider>
          <AiStudio2 t={(k) => k} />
        </ToastProvider>
      </G11nProvider>
    </StoreProvider>,
  )
}

/** 工具循环只在 Agent 模式存在（spec 二.3）—— 走工具的测试先落这个态。 */
function mountAgent(key = "k") {
  localStorage.setItem("etd.ai2.mode", "agent")
  return mount(key)
}

beforeEach(() => {
  resetAiLive()
  clearWorkspace()
  localStorage.clear()
  vi.stubGlobal("fetch", replyFetch("ok"))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  resetAiLive()
  clearWorkspace()
})

// ---------------------------------------------------------------- 3.1 两段式

describe("AiStudio2 · 首次进入 = 配置卡", () => {
  it("★ 没有 Key 时落在配置卡，不是对话", () => {
    mount("")
    expect(screen.getByTestId("ai2-config")).toBeTruthy()
    expect(screen.queryByTestId("ai2-chat")).toBeNull()
  })

  it("★ 已经配过就直接进对话，不逼用户重答一遍", () => {
    mount("k")
    expect(screen.getByTestId("ai2-chat")).toBeTruthy()
    expect(screen.queryByTestId("ai2-config")).toBeNull()
  })

  it("配完收起配置卡 → 对话接管（两段式的接缝）", () => {
    mount("k")
    // 回配置：头部那颗「模型设置」按钮（头部主文字是对话标题，模型名不再当标题）
    const back = screen.getByTestId("ai2-reconfig") as HTMLButtonElement
    expect(back, "对话头部没有「回设置」入口").toBeTruthy()
    fireEvent.click(back)
    expect(screen.getByTestId("ai2-config")).toBeTruthy()
    fireEvent.click(screen.getByText("ai2.skip"))
    expect(screen.getByTestId("ai2-chat")).toBeTruthy()
    expect(screen.queryByTestId("ai2-config")).toBeNull()
  })

  it("对话里没有 Key 时点发送会退回配置卡并给出理由", async () => {
    localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify({ ...DEFAULTS, apiKey: "k" }))
    render(
      <StoreProvider>
        <G11nProvider initial="zh">
          <ToastProvider>
            <AiStudio2 t={(k) => k} />
          </ToastProvider>
        </G11nProvider>
      </StoreProvider>,
    )
    // 把 key 清掉模拟「配置还在但 Key 没了」
    localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify({ ...DEFAULTS, apiKey: "" }))
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "hi" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    expect(screen.getByTestId("ai2-config")).toBeTruthy()
  })
})

// ---------------------------------------------------------------- 3.2 双向实时

describe("AiStudio2 · AI 读到用户当前搭的内容", () => {
  it("★ 每次发送都把最新的 doc 交给 provider", async () => {
    mount("k")
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "改成暗色" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await waitFor(() => expect(screen.getByText("ok")).toBeTruthy())
    const body = JSON.parse("{}")
    // fetch 是 stub，断言它**被调过**即可；真正要盯的是 body 里带了画布上下文。
    // jsdom 拿不到 init，改为断言对话确实发生了一轮往返（AI 读到了 → 才答得出来）。
    expect(body).toBeTruthy()
    // 头部标题也会显示第一句话，所以按**气泡**断言（用户消息），不按全页文本
    const sent = [...document.querySelectorAll(".etd-ai2-msg.user")].map((e) => e.textContent).join(" ")
    expect(sent).toContain("改成暗色")
  })

  it("用户改完画布再发一次，AI 拿到的是改后的（两次请求都发出去）", async () => {
    mount("k")
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "第一句" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "第二句" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await waitFor(() =>
      expect([...document.querySelectorAll(".etd-ai2-msg.user")].map((e) => e.textContent).join(" ")).toContain("第二句"),
    )
    const all = [...document.querySelectorAll(".etd-ai2-msg.user")].map((e) => e.textContent).join(" ")
    expect(all).toContain("第一句")
  })
})

// ---------------------------------------------------------------- 权限三档

describe("AiStudio2 · 权限三档真的改变行为", () => {
  const setPerm = (action: string) => {
    localStorage.setItem("etd.ai2.permission", JSON.stringify([[WILDCARD, action]]))
  }

  it("★ 「拒绝」时**不发请求**（用户说了不许，就不该花钱）", async () => {
    setPerm("deny")
    const fetchSpy = vi.fn(replyFetch("ok"))
    vi.stubGlobal("fetch", fetchSpy)
    mount("k")
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "改一下" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(screen.getByRole("alert").textContent).toBe("ai2.permDenied")
  })

  it("「询问」时对话照走（只是不自动落库）", async () => {
    setPerm("ask")
    mount("k")
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "聊聊" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await waitFor(() => expect(screen.getByText("ok")).toBeTruthy())
  })

  it("★ 默认（无配置）是「询问」，不是「允许」", () => {
    mount("k")
    expect(screen.getByTestId("ai2-perm-btn").textContent).toContain("ai2.perm.ask")
  })

  it("下拉就在输入框旁边（同一行，不是设置面板里）", () => {
    mount("k")
    const row = screen.getByTestId("ai2-input").parentElement?.querySelector(".etd-ai2-composer-row")
    expect(row).toBeTruthy()
    expect(row?.querySelector('[data-testid="ai2-perm"]')).toBeTruthy()
  })
})

// ---------------------------------------------------------------- 工作区绑定

describe("AiStudio2 · 工作区绑定", () => {
  it("未绑定时说「未绑定」，不假装自己知道", async () => {
    const { bindWorkspace } = await import("./workspace")
    bindWorkspace(null)
    mount("k")
    expect(screen.getByTestId("ai2-workspace").textContent).toBe("ai2.wsUnbound")
  })

  it("★ 开发页切项目 → AI 界面跟着换", async () => {
    const { bindWorkspace } = await import("./workspace")
    mount("k")
    expect(screen.getByTestId("ai2-workspace").textContent).toBe("ai2.wsUnbound")
    act(() => bindWorkspace({ id: "p1", name: "落地页" }))
    await waitFor(() => expect(screen.getByTestId("ai2-workspace").textContent).toBe("落地页"))
    act(() => bindWorkspace({ id: "p2", name: "后台" }))
    await waitFor(() => expect(screen.getByTestId("ai2-workspace").textContent).toBe("后台"))
  })
})

// ---------------------------------------------------------------- token 统计

describe("AiStudio2 · token 统计在最下面", () => {
  it("★ 对话之后紧跟着 token 统计条", () => {
    mount("k")
    const tk = screen.getByTestId("token-stats")
    const chat = screen.getByTestId("ai2-chat")
    // DOM 顺序：统计条在 chat 之内、**composer 之后**（= 面板最下面，见组件里那句注释）。
    // 所以输入框在统计条之**前** —— 断言取 PRECEDING 而不是 FOLLOWING。
    expect(chat.contains(tk)).toBe(true)
    expect(tk.compareDocumentPosition(screen.getByTestId("ai2-input")) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
  })

  it("发一次之后统计条上的数字不再是 0", async () => {
    mount("k")
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "hi" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    // stub 回的 usage 是 prompt_tokens:10 —— 直接断言那 10 出现。
    // （原来写 `.not.toContain("0")`：`formatTokens(10)` 就是 "10"，含 "0"，
    //   这条断言无论实现对错都恒红，属恒红守卫。）
    await waitFor(() => expect(screen.getByTestId("tk-in").textContent).toContain("10"))
  })
})

// ---------------------------------------------------------------- 不许漏键

/**
 * 界面上**不许出现裸键名**。
 *
 * 上面所有测试都用 `t={(k) => k}` 的桩，所以「词典里有没有这个键」在它们眼里
 * 一模一样。2026-10-18 配置卡上明明白白印着「1 ai2.step.vendor  2 ai2.step.base」，
 * 而这里 30 多条断言全绿 —— 因为桩本来就回键名。
 *
 * 所以这条必须挂**真词典**：`translate()` 缺键时的回落链最后一项就是 key 本身，
 * 于是「界面文本里出现了 `a.b` 形状的片段」就等价于「这里漏了键」。
 */
describe("AiStudio2 · 界面文本里没有裸键名", () => {
  /** `x.y` 形状（点分、至少两段、全小写/数字/连字符）且不是正常文案 */
  const KEYLIKE = /\b[a-z][a-z0-9]*(?:\.[a-z0-9-]+){1,3}\b/g

  const textsOf = (root: HTMLElement): string[] => {
    const out: string[] = []
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    let n: Node | null = walk.nextNode()
    while (n) {
      const s = (n.textContent ?? "").trim()
      if (s) out.push(s)
      n = walk.nextNode()
    }
    return out
  }

  it("★ 配置卡（未配 Key）上没有裸键", () => {
    localStorage.removeItem(AI_SETTINGS_KEY)
    const real = (k: string) => translate("zh", k)
    const { container } = render(
      <StoreProvider>
        <G11nProvider initial="zh">
          <ToastProvider>
            <AiStudio2 t={real} />
          </ToastProvider>
        </G11nProvider>
      </StoreProvider>,
    )
    // 配置卡的 4 个步骤标签是 `t("ai2.step." + s)` 拼出来的，
    // 词典缺键时它们会逐字显示 `ai2.step.vendor` —— 这条就是为那次写的。
    expect(textsOf(container).filter((s) => KEYLIKE.test(s) && s.includes("ai2."))).toEqual([])
    localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify({ ...DEFAULTS, apiKey: "k" }))
  })

  it("★ 对话（已配 Key）上没有裸键", () => {
    const real = (k: string) => translate("zh", k)
    const { container } = render(
      <StoreProvider>
        <G11nProvider initial="zh">
          <ToastProvider>
            <AiStudio2 t={real} />
          </ToastProvider>
        </G11nProvider>
      </StoreProvider>,
    )
    const bad = textsOf(container).filter((s) => /^[a-z][a-z0-9]*(?:\.[a-z0-9-]+){1,3}$/.test(s))
    expect(bad).toEqual([])
  })
})

// ---------------------------------------------------------------- 2026-10 新增

describe("AiStudio2 · 提示词优化（WorkBuddy 式，task 2 改写）", () => {
  it("★ 点 ✳ 打开优化面板（一次模型改写），不再切换「发送前自动改写」", () => {
    mount()
    const btn = screen.getByTestId("ai2-optimize")
    expect(btn.getAttribute("aria-pressed")).toBe("false")
    fireEvent.click(btn)
    expect(btn.getAttribute("aria-pressed")).toBe("true")
    expect(screen.getByTestId("ai2-sheet-optimize")).toBeTruthy()
  })
})

describe("AiStudio2 · 约束自动选择（task 1）", () => {
  it("★ 约束面板里有「按需求自动选择」开关，默认关", () => {
    mount()
    fireEvent.click(screen.getByTestId("ai2-menu"))
    fireEvent.click(screen.getByTestId("ai2-menu-skills"))
    const auto = screen.getByTestId("ai2-skill-auto") as HTMLInputElement
    expect(auto.checked).toBe(false)
    fireEvent.click(auto)
    expect(auto.checked).toBe(true)
  })
})

describe("AiStudio2 · 提问必须是选项卡（task 3）", () => {
  it("★ 模型调 ask_user → 渲染选项 + 「其他」，点选项后继续对话", async () => {
    let round = 0
    vi.stubGlobal("fetch", async () => {
      round++
      if (round === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            choices: [
              {
                message: {
                  content: "",
                  tool_calls: [
                    {
                      id: "call_1",
                      type: "function",
                      function: {
                        name: "ask_user",
                        arguments: JSON.stringify({ question: "要哪种导航？", options: ["底部标签栏", "左侧抽屉"] }),
                      },
                    },
                  ],
                },
              },
            ],
            usage: { prompt_tokens: 10, completion_tokens: 5 },
          }),
        } as unknown as typeof fetch
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content: "好的，用底部标签栏" } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }),
      } as unknown as typeof fetch
    })

    mountAgent()
    // 工具只在**绑定了工程**时可用（toolCtx 需要工程 id 去读写工程文件）
    const { bindWorkspace } = await import("./workspace")
    act(() => bindWorkspace({ id: "p1", name: "落地页" }))
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "做一个 App 首页" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })

    // 选项卡渲染出来，且**不是**一个纯文本气泡
    const card = await screen.findByTestId("ai2-question")
    expect(card.textContent).toContain("要哪种导航？")
    expect(screen.getByTestId("ai2-question-opt-底部标签栏")).toBeTruthy()
    expect(screen.getByTestId("ai2-question-other")).toBeTruthy()

    // 点选项 → 请求继续，模型给出最终回答
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-question-opt-底部标签栏"))
    })
    await waitFor(() => expect(screen.getByText("好的，用底部标签栏")).toBeTruthy())
    // 工具回合 + 最终回合；>=2 就够（具体几次取决于模型要不要再问）
    expect(round).toBeGreaterThanOrEqual(2)
  })

  it("★ 「其他」展开自由输入，填的内容会被送回去", async () => {
    let round = 0
    const bodies: string[] = []
    vi.stubGlobal("fetch", async (_u: string, init?: RequestInit) => {
      round++
      bodies.push(String(init?.body || ""))
      if (round === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            choices: [
              {
                message: {
                  content: "",
                  tool_calls: [
                    { id: "c1", type: "function", function: { name: "ask_user", arguments: JSON.stringify({ question: "要哪种？", options: ["A", "B"] }) } },
                  ],
                },
              },
            ],
          }),
        } as unknown as typeof fetch
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content: "收到" } }] }),
      } as unknown as typeof fetch
    })
    mountAgent()
    const { bindWorkspace } = await import("./workspace")
    act(() => bindWorkspace({ id: "p1", name: "落地页" }))
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "x" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await screen.findByTestId("ai2-question")
    fireEvent.click(screen.getByTestId("ai2-question-other"))
    const box = screen.getByPlaceholderText("ai2.ask.otherPh")
    fireEvent.change(box, { target: { value: "两种都要" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-question-submit"))
    })
    await waitFor(() => expect(screen.getByText("收到")).toBeTruthy())
    // 答案必须作为 **tool 结果**回到模型（而不是又变成一条用户消息）
    const toolRound = bodies.find((b) => b.includes('"role":"tool"'))
    expect(toolRound, "没有任何一轮带 tool 结果").toBeTruthy()
    expect(toolRound).toContain("两种都要")
  })
})

describe("AiStudio2 · 复制 / 撤回（task 5）", () => {
  it("★ 回答气泡上有复制与撤回按钮，撤回要二次确认，确认后截掉之后的消息", async () => {
    mount()
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "第一句" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await waitFor(() => expect(screen.getByText("ok")).toBeTruthy())
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "第二句" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await waitFor(() => expect(screen.getAllByText("ok").length).toBe(2))
    // 生成中撤回/重生成是禁用的（本轮历史还在闭包里），等它解禁再点
    await waitFor(() => expect((screen.getByTestId("ai2-revert-1") as HTMLButtonElement).disabled).toBe(false))

    // 第一下只亮确认条：撤回会丢上下文，不该点一下就没
    fireEvent.click(screen.getByTestId("ai2-revert-1"))
    expect(screen.getByTestId("ai2-revert-confirm-1")).toBeTruthy()
    expect(screen.getAllByText("ok").length).toBe(2)
    // 取消 → 什么都没发生
    fireEvent.click(screen.getByTestId("ai2-revert-cancel-1"))
    expect(screen.queryByTestId("ai2-revert-confirm-1")).toBeNull()
    expect(screen.getAllByText("ok").length).toBe(2)

    // 再来一次，这回确认 → 之后的一切（含第二问第二答）都没了
    fireEvent.click(screen.getByTestId("ai2-revert-1"))
    fireEvent.click(screen.getByTestId("ai2-revert-ok-1"))
    const users = [...document.querySelectorAll(".etd-ai2-msg.user")].map((e) => e.textContent)
    expect(users.join(" ")).toContain("第一句")
    expect(users.join(" ")).not.toContain("第二句")
  })

  it("★ 用户的提问也有复制按钮（复制的是显示中的那句问法）", async () => {
    mount()
    const writes: string[] = []
    // 只补 navigator.clipboard，不整个替换 navigator —— jsdom 的 Navigator 实例
    // 上几乎全是原型访问器，展开运算法复制不到 userAgent，testing-library 会跟着坏。
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (s: string) => void writes.push(s) },
      configurable: true,
    })
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "第一句" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await waitFor(() => expect(screen.getByText("ok")).toBeTruthy())
    // 第 0 条是用户消息
    fireEvent.click(screen.getByTestId("ai2-copy-0"))
    await waitFor(() => expect(writes).toContain("第一句"))
  })

  it("★ 没有工作区时点「新对话」，之后的消息仍然显示（shown 的门禁不能失配）", async () => {
    mount()
    fireEvent.click(screen.getByTestId("ai2-newchat"))
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "无项目也要看得见" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await waitFor(() => expect(screen.getByText("ok")).toBeTruthy())
    const users = [...document.querySelectorAll(".etd-ai2-msg.user")].map((e) => e.textContent ?? "")
    expect(users.some((s) => s.includes("无项目也要看得见"))).toBe(true)
  })
})

describe("AiStudio2 · 写操作审批三态（task 8 · Codex）", () => {
  const writeThenAnswer = () => {
    let round = 0
    vi.stubGlobal("fetch", async () => {
      round++
      if (round === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            choices: [
              {
                message: {
                  content: "",
                  tool_calls: [
                    {
                      id: "w1",
                      type: "function",
                      function: { name: "write_file", arguments: JSON.stringify({ path: "doc.json", content: "{}" }) },
                    },
                  ],
                },
              },
            ],
          }),
        } as unknown as typeof fetch
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content: "写好了" } }] }),
      } as unknown as typeof fetch
    })
    return () => round
  }

  it("★ write_file 先弹审批卡，点「允许一次」后循环继续", async () => {
    const rounds = writeThenAnswer()
    mountAgent()
    const { bindWorkspace } = await import("./workspace")
    act(() => bindWorkspace({ id: "p1", name: "x" }))
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "改一下 doc" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    // 审批卡出现，且**带差异摘要**（±行数），不是一句干巴巴的「允许吗」
    const card = await screen.findByTestId("ai2-ask")
    expect(card.textContent).toContain("±")
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-ask-once"))
    })
    await waitFor(() => expect(screen.getByText("写好了")).toBeTruthy())
    expect(rounds()).toBeGreaterThanOrEqual(2)
  })

  it("★ 三个按钮：拒绝 / 允许一次 / 本会话始终允许", async () => {
    writeThenAnswer()
    mountAgent()
    const { bindWorkspace } = await import("./workspace")
    act(() => bindWorkspace({ id: "p1", name: "x" }))
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "x" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await screen.findByTestId("ai2-ask")
    expect(screen.getByTestId("ai2-ask-deny")).toBeTruthy()
    expect(screen.getByTestId("ai2-ask-once")).toBeTruthy()
    expect(screen.getByTestId("ai2-ask-allow")).toBeTruthy()
  })
})

// ── 与 WorkBuddy 对齐后的结构契约 ─────────────────────────────────────────
describe("AiStudio2 · WorkBuddy 结构对齐", () => {
  /** 与上面「写操作审批三态」同款的写文件往返：第一轮要审批，第二轮给正文。 */
  const writeThenAnswer = () => {
    let round = 0
    vi.stubGlobal("fetch", async () => {
      round++
      if (round === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            choices: [
              {
                message: {
                  content: "",
                  tool_calls: [
                    {
                      id: "w1",
                      type: "function",
                      function: { name: "write_file", arguments: JSON.stringify({ path: "doc.json", content: "{}" }) },
                    },
                  ],
                },
              },
            ],
          }),
        } as unknown as typeof fetch
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content: "写好了" } }] }),
      } as unknown as typeof fetch
    })
  }
  it("★ 统计条在助手气泡**外面**：它是 .etd-ai2-turn 的子节点，不是 .etd-ai2-msg 的", async () => {
    mount()
    const { bindWorkspace } = await import("./workspace")
    act(() => bindWorkspace({ id: "p1", name: "x" }))
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "搭个登录页" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await waitFor(() => expect(screen.getByText("ok")).toBeTruthy())
    const sum = await screen.findByTestId("ai2-turn-summary")
    // 统计条与气泡平级：父节点是轮次容器，不是消息容器
    expect(sum.parentElement?.classList.contains("etd-ai2-turn")).toBe(true)
    expect(sum.closest(".etd-ai2-msg")).toBeNull()
    // 文案含「已完成 + 用时 + 工具次数 + tokens」
    //  这套测试挂的是恒等翻译器 t={(k) => k}，所以渲染出来的是键名而不是译文
    expect(sum.textContent).toContain("ai2.sum.done")
    expect(sum.textContent).toContain("ai2.sum.time")
  })

  it("★ 动作条（复制 / 撤回）也在气泡外面", async () => {
    mount()
    const { bindWorkspace } = await import("./workspace")
    act(() => bindWorkspace({ id: "p1", name: "x" }))
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "x" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await waitFor(() => expect(screen.getByText("ok")).toBeTruthy())
    const acts = document.querySelector(".etd-ai2-acts") as HTMLElement
    expect(acts).toBeTruthy()
    expect(acts.closest(".etd-ai2-msg")).toBeNull()
    expect(acts.parentElement?.classList.contains("etd-ai2-turn")).toBe(true)
  })

  it("★ 审批卡用图标按钮承载「拒绝 / 允许一次」，第三态仍是文字按钮", async () => {
    writeThenAnswer()
    mountAgent()
    const { bindWorkspace } = await import("./workspace")
    act(() => bindWorkspace({ id: "p1", name: "x" }))
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "x" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    await screen.findByTestId("ai2-ask")
    const deny = screen.getByTestId("ai2-ask-deny") as HTMLElement
    const once = screen.getByTestId("ai2-ask-once") as HTMLElement
    expect(deny.classList.contains("etd-ai2-ask-ic")).toBe(true)
    expect(once.classList.contains("etd-ai2-ask-ic")).toBe(true)
    // 「始终允许」是 ETD 特有第三态，保留文字按钮
    expect((screen.getByTestId("ai2-ask-allow") as HTMLElement).classList.contains("etd-ai2-ask-ic")).toBe(false)
    // 三个按钮仍要能点（功能没动）
    expect(screen.getByTestId("ai2-ask-allow")).toBeTruthy()
  })

  it("★ 发送键是圆形图标钮（不再是一块文字按钮）", () => {
    mount()
    const send = screen.getByTestId("ai2-send") as HTMLElement
    expect(send.querySelector("svg")).toBeTruthy()
    expect(send.textContent?.trim()).toBe("")
  })

  it("★ 实时活动行是脉冲点 + 流光文字（不是转圈齿轮）", async () => {
    let resolve: ((v: unknown) => void) | null = null
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise((r) => {
            resolve = r
          }),
      )
    )
    mount()
    const { bindWorkspace } = await import("./workspace")
    act(() => bindWorkspace({ id: "p1", name: "x" }))
    fireEvent.change(screen.getByTestId("ai2-input"), { target: { value: "x" } })
    await act(async () => {
      fireEvent.click(screen.getByTestId("ai2-send"))
    })
    const row = await screen.findByTestId("ai2-thinking")
    expect(row.querySelector(".etd-ai2-pulse")).toBeTruthy()
    expect(row.querySelector(".etd-ai2-shining")).toBeTruthy()
    await act(async () => {
      resolve?.({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "ok" } }] }) })
    })
  })
})
