/**
 * 后端状态监测页。
 *
 * ── 显示什么 ────────────────────────────────────────────────────────────
 * 1. Rust command 清单 + 每个的可达状态（**只探测无副作用的那些**）
 * 2. 存储目录与字节数
 * 3. AI 请求状态（`useAiLive` 的只读快照）
 * 4. **注入后的完整提示词** —— AI 面板真正发出去的那段文本
 *
 * 为什么第 4 项是这里最值钱的东西：AI 出问题时，第一件该看的就是
 * 「我到底给它发了什么」。它不在任何现有界面上，所以出问题时只能猜。
 *
 * ── 新窗口 ──────────────────────────────────────────────────────────────
 * 打开监测页走 Rust 的 `window_open`（`src-tauri/src/windowopen.rs`），
 * TS 侧封装是 `platform.openMonitorWindow()`。**不**用 `window.open`：webview
 * 里那套不可靠（AGENTS.md「拖拽与落点」：WebView2 更严格，合成的点击完全不响应），
 * 失败时是「点了一下什么都没发生」，比明说「尚未支持」更糟。
 *
 * 文案一律走 `props.t(key)`，不 import g11n —— 组件因此可独立测试。
 */
import { useMemo } from "react"
import type { ReactElement } from "react"
import type { AiLive } from "../lib/ai/live"
import { AI_LIVE_IDLE } from "../lib/ai/live"

/**
 * Rust command 清单 + 可否安全探测。
 *
 *  这是一份**手工同步的镜像**，真相在 `src-tauri/src/lib.rs` 的
 * `generate_handler!`。刻意不 import 任何东西去生成：Rust 侧的清单在
 * 编译期，前端拿不到。漏一条的代价是「少显示一行」；写成自动生成却去解析
 * `.rs` 源文件的代价是构建期耦合 + 解析器。**镜像 + 一条测试守它是更小的解法**。
 *
 * `probe` 只对**无副作用**的 command 为 true —— 探测一个会写文件的
 * command（`write_text_file`）等于让用户点一下「刷新」就丢一次数据。
 * 真正去 invoke 的是宿主（`platform.probeNativeCommands()`），它那边也有一份
 * 同名单；两份由 `DevMonitor.window.test.tsx` 守住不许漂移 —— 与本文件和 `lib.rs`
 * 之间那份镜像是同一个理由：Rust 侧的清单在编译期，前端拿不到。
 *
 * 刻意**不导出**：同目录的测试从渲染出的 DOM 里读它（断言的是界面真的显示了
 * 什么，而不是某个常量长什么样），顺带避开 `react-refresh/only-export-components`。
 */
const RUST_COMMANDS: { name: string; probe: boolean }[] = [
  { name: "bootstrap", probe: false },
  { name: "window_action", probe: false },
  { name: "window_is_maximized", probe: true },
  { name: "window_open", probe: false },
  { name: "store_get", probe: false },
  { name: "store_set", probe: false },
  { name: "store_remove", probe: false },
  { name: "store_all", probe: true },
  { name: "store_load", probe: true },
  { name: "read_text_file", probe: false },
  { name: "write_text_file", probe: false },
  { name: "write_binary_file", probe: false },
  { name: "read_data_url", probe: false },
  { name: "reload", probe: false },
  { name: "http_fetch", probe: false },
  { name: "workspace_ensure", probe: true },
  { name: "workspace_list", probe: true },
  { name: "workspace_create", probe: false },
  { name: "workspace_read", probe: false },
  { name: "workspace_write", probe: false },
  { name: "workspace_ls", probe: false },
  { name: "workspace_update_meta", probe: false },
  { name: "workspace_backup", probe: false },
  { name: "workspace_reveal", probe: false },
  // 协作（另一条线加的）。全部会改状态或发包，一个都不探测
  { name: "collab_host", probe: false },
  { name: "collab_stop_host", probe: false },
  { name: "collab_discover", probe: false },
  { name: "collab_join", probe: false },
  { name: "collab_send", probe: false },
  { name: "collab_leave", probe: false },
  { name: "collab_state", probe: false },
  { name: "collab_ping", probe: false },
]

export type ProbeState = "unknown" | "ok" | "fail" | "skipped"

/** 命令名 → 探测结果。由宿主提供，本组件不自己发请求（也就没有可测的副作用）。 */
export type ProbeMap = Record<string, ProbeState>

export interface DevMonitorProps {
  t: (k: string, vars?: Record<string, string | number>) => string
  /** `useAiLive()` 的只读快照。没传就显示「无进行中的请求」 */
  live?: AiLive
  /** 存储统计（`prefs.storageStats()` 的结果）。没传就显示「—」 */
  storage?: { entries: number; bytes: number } | null
  /** 工作区根目录（`platform.workspaceList().root`）。没传就是「—」 */
  workspaceRoot?: string | null
  /** **注入后的完整提示词**。没有就是「尚未发起请求」 */
  prompt?: string | null
  /**
   * 最近一次 AI **返回**文本。
   *
   * 与 prompt 成对给：只有发出去的那一半时，监测页上就无法判断「是提示词的问题"
   * 还是模型的问题」——而这两种误判的修法方向是相反的。
   */
  response?: string | null
  /** 探测结果。没传则全部 unknown */
  probes?: ProbeMap
  onClose?: () => void
}

function txt(t: DevMonitorProps["t"], key: string, vars?: Record<string, string | number>): string {
  const s = t(key, vars)
  return typeof s === "string" && s.trim() ? s : key
}

function bytesLabel(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0 B"
  if (n < 1024) return `${Math.round(n)} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}

export default function DevMonitor(props: DevMonitorProps): ReactElement {
  const { t, live = AI_LIVE_IDLE, storage, workspaceRoot, prompt, probes, onClose } = props

  const rows = useMemo(
    () =>
      RUST_COMMANDS.map((c) => ({
        name: c.name,
        state: !c.probe ? ("skipped" as ProbeState) : (probes?.[c.name] ?? ("unknown" as ProbeState)),
      })),
    [probes],
  )

  // 只用 trim 判断「有没有」，渲染时用原文 —— 这个页面的意义就是逐字展示
  // 真正发出去的那段文本，改一个空格它就不再是「注入后的提示词」了
  const promptText = prompt ?? ""
  const responseText = props.response ?? ""

  return (
    <div className="etd-dm" data-testid="dev-monitor">
      <header className="etd-dm-head">
        <h3>{txt(t, "dm.title")}</h3>
        {onClose && (
          <button className="etd-dm-x" type="button" onClick={onClose} aria-label={txt(t, "app.close")}>
            {txt(t, "app.close")}
          </button>
        )}
      </header>

      <div className="etd-dm-body">
        {/* ── Rust command ── */}
        <section className="etd-dm-sec">
          <h4 className="etd-dm-h">{txt(t, "dm.commands")}</h4>
          <ul className="etd-dm-list">
            {rows.map((r) => (
              <li key={r.name} className="etd-dm-row" data-state={r.state}>
                <code className="etd-dm-name">{r.name}</code>
                <span className="etd-dm-state">{txt(t, "dm.state." + r.state)}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── 存储 ── */}
        <section className="etd-dm-sec">
          <h4 className="etd-dm-h">{txt(t, "dm.storage")}</h4>
          <dl className="etd-dm-kv">
            <dt>{txt(t, "dm.workspace")}</dt>
            <dd>{workspaceRoot || txt(t, "dm.unknown")}</dd>
            <dt>{txt(t, "dm.entries")}</dt>
            <dd data-testid="dm-entries">{storage ? storage.entries : txt(t, "dm.unknown")}</dd>
            <dt>{txt(t, "dm.bytes")}</dt>
            <dd data-testid="dm-bytes">{storage ? bytesLabel(storage.bytes) : txt(t, "dm.unknown")}</dd>
          </dl>
        </section>

        {/* ── AI 请求 ── */}
        <section className="etd-dm-sec">
          <h4 className="etd-dm-h">{txt(t, "dm.ai")}</h4>
          <dl className="etd-dm-kv">
            <dt>{txt(t, "dm.aiState")}</dt>
            <dd data-testid="dm-ai-state">{live.active ? txt(t, "dm.aiRunning") : txt(t, "dm.aiIdle")}</dd>
            {live.active && (
              <>
                <dt>{txt(t, "dm.aiTarget")}</dt>
                <dd>{live.pendingName || txt(t, "dm.unknown")}</dd>
                <dt>{txt(t, "dm.aiProgress")}</dt>
                <dd>{Math.round(Math.max(0, Math.min(1, live.progress || 0)) * 100)}%</dd>
              </>
            )}
          </dl>
        </section>

        {/* ── AI 交换：发出去的完整提示词 + 模型的返回 ── */}
        <section className="etd-dm-sec">
          <h4 className="etd-dm-h">{txt(t, "dm.prompt")}</h4>
          {promptText.trim() ? (
            <pre className="etd-dm-pre" data-testid="dm-prompt">
              {promptText}
            </pre>
          ) : (
            <p className="etd-dm-empty">{txt(t, "dm.promptEmpty")}</p>
          )}
          <h4 className="etd-dm-h etd-dm-h2">{txt(t, "dm.response")}</h4>
          {responseText.trim() ? (
            <pre className="etd-dm-pre etd-dm-pre-resp" data-testid="dm-response">
              {responseText}
            </pre>
          ) : (
            <p className="etd-dm-empty">{txt(t, "dm.responseEmpty")}</p>
          )}
        </section>
      </div>
    </div>
  )
}