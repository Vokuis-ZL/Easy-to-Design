/**
 * AI 生成过程的可视化浮层（纯展示 + 受控）。
 *
 * 旧行为：生成时用户盯一大坨滚动的原始 JSON，然后一次性 `applyDesign` 落库 ——
 * 全程看不到任何东西在发生，也不知道什么时候能停。新行为是边流边把屏画到画布上，
 * 这个浮层就是那条「看得见、随时能停」的状态通道。
 *
 * 契约（**只读**）：`src/lib/ai/live.ts` 的 `AiLive`。
 * 本组件**不自己管状态、不自己发请求**：`live` 进来什么样就画什么样，
 * 退出由外层把 `live.active` 切成 false 来表达（进度永远不到 100%，
 * 所以本组件里绝不出现「100%」「完成」这类文案 —— 完成态不属于"生成中"）。
 *
 * 为什么语义上必须强调"临时的、随时能撤"：
 * 此刻画布上显示的是 AI 正在生成的东西，既不是最终结果，也不是用户原来的设计。
 * 用户如果误以为那是自己保存好的界面，就会基于一个**还没写完、随时可能被丢掉**的
 * 状态继续操作。所以这里用虚线描边 + 「预览」字样 + 高对比取消按钮三件事把
 * 这个语义顶到脸上。
 *
 * 文案一律走 `props.t(key)`，不 import g11n —— 组件因此可独立测试。
 */
import type { ReactElement } from "react"
import type { AiLive } from "../lib/ai/live"
import { FxSpark } from "./FxBits"

interface AiLiveOverlayProps {
  live: AiLive
  t: (k: string, vars?: Record<string, string | number>) => string
  onCancel: () => void
  /** 传了才渲染「原始 JSON」折叠区；默认收起，主视觉应该是"看界面" */
  raw?: string
  onToggleRaw?: () => void
  rawOpen?: boolean
}

/** 进度百分比：`liveProgress()` 已压在 0.97，这里只做防御性夹取，绝不出现 100。 */
function pct(n: number): number {
  const v = Math.round(Math.max(0, Math.min(0.97, Number(n) || 0)) * 100)
  return v > 0 ? v : 0
}

/**
 * 阶段键。未开始 / 正在解析 / 已完成 N 屏 三态，
 * 让用户知道进度条**卡在哪一段**，而不是"百分比是多少"这种没有语义的信息。
 */
function stageKey(live: AiLive): string {
  if (live.screensDone <= 0) return "ai.live.stageStart"
  if (live.progress >= 0.9) return "ai.live.stageFinishing"
  return "ai.live.stageParse"
}

/** `t` 可能是半成品词典或返回空串；空串会让界面出现"只有图标没有字"的空洞。 */
function txt(t: AiLiveOverlayProps["t"], key: string, vars?: Record<string, string | number>): string {
  const s = t(key, vars)
  return typeof s === "string" && s.trim() ? s : key
}

export default function AiLiveOverlay(props: AiLiveOverlayProps): ReactElement | null {
  const { live, t, onCancel, raw, onToggleRaw, rawOpen = false } = props
  if (!live || !live.active) return null

  const p = pct(live.progress)
  const pending = live.pendingName || live.label

  return (
    <div className="etd-live" role="status" aria-live="polite" data-testid="ai-live">

      <div className="etd-live-top">
        <span className="etd-live-dot" aria-hidden="true" />
        <span className="etd-live-label">{txt(t, stageKey(live))}</span>
        <span className="pill etd-live-badge">{txt(t, "ai.live.previewBadge")}</span>
      </div>

      {pending ? <div className="etd-live-pending" data-testid="ai-live-pending">{txt(t, "ai.live.creating", { name: pending })}</div> : null}
      {/*  M17 骨架屏：
          进度条说的是"**多少**"（百分比），骨架屏说的是"**在产出什么**"（正在成形的一块块）。
          两者不是重复：模型在流式吐 JSON 的那几十秒里，光有百分比会让人怀疑是不是卡死了。
          三条不等宽，暗示"内容长短不一"，比三条等宽的灰条更像在排版。 */}
      <div className="etd-live-skel" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <div
        className="etd-live-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={p}
        aria-valuetext={p + "%"}
        aria-label={txt(t, "ai.live.progressLabel")}
      >
        <div className="etd-live-bar-fill" style={{ width: p + "%" }} />
      </div>

      <div className="etd-live-meta" data-testid="ai-live-meta">
        <span>{txt(t, "ai.live.counts", { screens: live.screensDone, comps: live.compsDone })}</span>
        <span className="etd-live-pct">{p}%</span>
      </div>

      <div className="etd-live-acts">
        {/* 中断是一次有后果的动作（丢掉正在生成的工程），所以给一次按压爆发反馈。
            与顶栏 Export 同一套：火花挂在**已存在**的按钮上，不新增交互面。 */}
        <button type="button" className="etd-btn etd-btn-live-cancel" onClick={onCancel} aria-label={txt(t, "ai.live.cancel")}>
          <FxSpark />
          {txt(t, "ai.live.cancel")}
        </button>
        {raw !== undefined ? (
          <button type="button" className="etd-btn etd-btn-quiet" onClick={onToggleRaw} aria-expanded={rawOpen} data-testid="ai-live-raw-toggle">
            {txt(t, rawOpen ? "ai.live.rawHide" : "ai.live.rawShow")}
          </button>
        ) : null}
      </div>

      {raw !== undefined && rawOpen ? (
        <pre className="etd-live-raw" data-testid="ai-live-raw">{raw}</pre>
      ) : null}
    </div>
  )
}