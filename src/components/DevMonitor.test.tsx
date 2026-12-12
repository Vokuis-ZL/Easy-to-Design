/**
 * `DevMonitor` 的渲染契约。
 *
 * jsdom 读不到外部样式表，所以只断言结构与语义，不断言计算样式。
 */
import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import DevMonitor, { type ProbeState } from "./DevMonitor"
import { DICTS } from "../lib/g11n"
import { AI_LIVE_IDLE, type AiLive } from "../lib/ai/live"
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"

/**
 * 从**渲染出的 DOM** 读 command 清单，而不是 import 那个常量。
 * 断言的是界面真的显示了���么 —— 常量对得上但界面没画，是同一类 bug 的另一半。
 */
function renderedCommands(): { name: string; state: string }[] {
  const { container } = render(<DevMonitor t={t} />)
  return Array.from(container.querySelectorAll<HTMLElement>(".etd-dm-row")).map((row) => ({
    name: row.querySelector(".etd-dm-name")?.textContent ?? "",
    state: row.getAttribute("data-state") ?? "",
  }))
}

/** lib.rs 的 `generate_handler![…]` 清单 */
function rustCommands(): string[] {
  const rust = readFileSync("src-tauri/src/lib.rs", "utf8")
  const block = /generate_handler!\[([\s\S]*?)\]/.exec(rust)?.[1] ?? ""
  return block
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith("//"))
}

const dict: Record<string, string> = {
  "app.close": "关闭",
  "dm.title": "后端监测",
  "dm.commands": "Rust 命令",
  "dm.storage": "存储",
  "dm.workspace": "工作区",
  "dm.entries": "条目",
  "dm.bytes": "体积",
  "dm.unknown": "—",
  "dm.ai": "AI 请求",
  "dm.aiState": "状态",
  "dm.aiRunning": "生成中",
  "dm.aiIdle": "空闲",
  "dm.aiTarget": "目标",
  "dm.aiProgress": "进度",
  "dm.prompt": "注入后的提示词",
  "dm.promptEmpty": "尚未发起请求",
  "dm.state.ok": "可达",
  "dm.state.fail": "失败",
  "dm.state.skipped": "有副作用，跳过",
  "dm.state.unknown": "未探测",
}
const t = (k: string, vars?: Record<string, string | number>) => {
  const s = dict[k]
  if (s === undefined) return k
  return s.replace(/\{(\w+)\}/g, (_, n: string) => String(vars?.[n] ?? ""))
}

const live = (p: Partial<AiLive> = {}): AiLive => ({ ...AI_LIVE_IDLE, ...p })

describe("DevMonitor", () => {
  it("无任何 props 也渲染出全部四个分区", () => {
    render(<DevMonitor t={t} />)
    expect(screen.getByTestId("dev-monitor")).toBeTruthy()
    for (const label of ["Rust 命令", "存储", "AI 请求", "注入后的提示词"]) {
      expect(screen.getByText(label)).toBeTruthy()
    }
  })

  it("列出全部 Rust command（每个都真的出现在界面上）", () => {
    for (const c of renderedCommands()) {
      expect(c.name.length, "命令名不该为空").toBeGreaterThan(0)
    }
    expect(renderedCommands().length).toBe(rustCommands().length)
  })

  it("★ 清单与 lib.rs 的 generate_handler! 同步（镜像漂了就补上）", () => {
    const inRust = new Set(rustCommands())
    const shown = renderedCommands().map((c) => c.name)
    for (const n of inRust) expect(shown, `lib.rs 有 ${n}，界面没显示`).toContain(n)
    for (const n of shown) expect(inRust.has(n), `界面显示了 ${n}，lib.rs 没有`).toBe(true)
  })

  it("★ 不会探测有副作用的命令（点一下刷新就丢数据是事故）", () => {
    const byName = new Map(renderedCommands().map((c) => [c.name, c.state]))
    for (const name of ["write_text_file", "write_binary_file", "store_set", "store_remove", "workspace_create", "workspace_write", "workspace_update_meta", "workspace_backup", "reload", "bootstrap"]) {
      expect(byName.get(name), `${name} 没显示`).toBeDefined()
      expect(byName.get(name), `${name} 不该被探测`).toBe("skipped")
    }
    for (const name of ["collab_host", "collab_join", "collab_send", "collab_leave"]) {
      expect(byName.get(name), `${name} 不该被探测`).toBe("skipped")
    }
  })

  it("只读的 command 才允许探测", () => {
    const probeable = renderedCommands().filter((c) => c.state !== "skipped").map((c) => c.name)
    for (const n of probeable) expect(["window_is_maximized", "store_all", "store_load", "workspace_ensure", "workspace_list"], n).toContain(n)
  })

  it("探测结果映射到状态文案", () => {
    render(<DevMonitor t={t} probes={{ store_all: "ok", workspace_list: "fail" }} />)
    const all = screen.getByText("store_all").parentElement
    const list = screen.getByText("workspace_list").parentElement
    expect(all?.textContent).toContain("可达")
    expect(list?.textContent).toContain("失败")
  })

  it("未探测的可读 command 显示「未探测」，有副作用的显示跳过理由", () => {
    render(<DevMonitor t={t} />)
    expect(screen.getByText("store_all").parentElement?.textContent).toContain("未探测")
    expect(screen.getByText("write_text_file").parentElement?.textContent).toContain("有副作用")
  })

  it("存储：目录与字节数（单位按量级换）", () => {
    render(<DevMonitor t={t} workspaceRoot="/Users/me/Desktop/ETD-user" storage={{ entries: 7, bytes: 2048 }} />)
    expect(screen.getByText("/Users/me/Desktop/ETD-user")).toBeTruthy()
    expect(screen.getByTestId("dm-entries").textContent).toBe("7")
    expect(screen.getByTestId("dm-bytes").textContent).toBe("2.0 KB")
  })

  it("字节数 < 1KB / >= 1MB 的换档", () => {
    const { unmount } = render(<DevMonitor t={t} storage={{ entries: 1, bytes: 512 }} />)
    expect(screen.getByTestId("dm-bytes").textContent).toBe("512 B")
    unmount()
    render(<DevMonitor t={t} storage={{ entries: 1, bytes: 5 * 1024 * 1024 }} />)
    expect(screen.getByTestId("dm-bytes").textContent).toBe("5.00 MB")
  })

  it("没有存储信息时显示「—」，不是 0（0 是在说「确实什么都没存」）", () => {
    render(<DevMonitor t={t} />)
    expect(screen.getByTestId("dm-entries").textContent).toBe("—")
  })

  it("AI 空闲", () => {
    render(<DevMonitor t={t} live={live()} />)
    expect(screen.getByTestId("dm-ai-state").textContent).toBe("空闲")
  })

  it("AI 生成中：目标与进度都出现，进度夹在 0–100%", () => {
    render(<DevMonitor t={t} live={live({ active: true, pendingName: "详情页", progress: 0.42 })} />)
    expect(screen.getByTestId("dm-ai-state").textContent).toBe("生成中")
    expect(screen.getByText("详情页")).toBeTruthy()
    expect(screen.getByText("42%")).toBeTruthy()
  })

  it("t 返回空串时回落到 key", () => {
    render(<DevMonitor t={() => ""} />)
    expect(screen.getByText("dm.title")).toBeTruthy()
  })

  it("★ 显示注入后的完整提示词（AI 出错时第一个该看的东西）", () => {
    const prompt = "你是一名资深移动端 UI 设计师\n\n## 可用组件白名单\n- appbar\n"
    render(<DevMonitor t={t} prompt={prompt} />)
    const el = screen.getByTestId("dm-prompt")
    expect(el.textContent).toBe(prompt)
  })

  it("提示词空白时显示「尚未发起请求」，不留一个空框", () => {
    for (const p of [null, undefined, "", "   \n  "]) {
      const { unmount } = render(<DevMonitor t={t} prompt={p} />)
      expect(screen.queryByTestId("dm-prompt")).toBeNull()
      expect(screen.getByText("尚未发起请求")).toBeTruthy()
      unmount()
    }
  })

  it("提示词逐字渲染（不改写首尾空白）—— 这个页面的意义就是原样展示", () => {
    render(<DevMonitor t={t} prompt={"  前后空白\n换行\n"} />)
    expect(screen.getByTestId("dm-prompt").textContent).toBe("  前后空白\n换行\n")
  })

  it("⚠️ 不用 window.open 假装能开新窗口（webview 里不可靠，且没有对应 Rust command）", () => {
    // 先剥注释：本文件的说明文字里就写着 window.open，不剥会命中自己的禁令
    const src = readFileSync("src/components/DevMonitor.tsx", "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
    expect(src).not.toMatch(/window\.open/)
  })

  /**
   * 真词典里必须真的有这几个键。
   *
   * 上面那个手写桩 `dict` 里 `dm.state.skipped` / `dm.state.unknown` 一直都在，
   * 于是本文件十几条断言全绿 —— 而真词典里两个都**没有**，监测页上明明白白印着
   * 「dm.state.skipped」「dm.state.unknown」。`check-g11n-keys.mjs` 同样漏：它只查
   * 「整族有没有键」，而 `dm.state.ok` 在，于是这一族看起来是齐的。
   *
   * 拼出来的键只能这样守：把 `ProbeState` 的四个取值与**真词典**对一遍。
   */
  it("★ dm.state.* 四个取值在真词典里都有（否则页面印出的是键名）", () => {
    const real = DICTS.zh as Record<string, string>
    const states: ProbeState[] = ["unknown", "ok", "fail", "skipped"]
    expect(states.filter((s) => real["dm.state." + s] === undefined)).toEqual([])
  })

  it("★ 组件里所有字面量 dm.* 键都能在真词典里找到", () => {
    const real = DICTS.zh as Record<string, string>
    const src = readFileSync("src/components/DevMonitor.tsx", "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
    const literal = new Set<string>()
    // 跳过以 `.` 结尾的：那是 `txt(t, "dm.state." + r.state)` 的**前缀**，不是完整键
    for (const m of src.matchAll(/txt\(\s*t,\s*"(dm\.[^"]+)"/g)) {
      if (!m[1].endsWith(".")) literal.add(m[1])
    }
    // 拼接出来的那一族由上一条断言单独守；这里确认拼接点没被改名（否则上一条会跟着失效）
    expect(src).toContain('"dm.state." + r.state')
    expect([...literal].filter((k) => real[k] === undefined)).toEqual([])
  })
})