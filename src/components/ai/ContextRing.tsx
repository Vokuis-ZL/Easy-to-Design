/**
 * 上下文用量圆环 —— 发送键左边那个小圈。
 *
 * ## 形状为什么是圆环而不是进度条
 *
 * 输入区那一行已经有四个控件（权限 / 优化 / 发送 / 停止），再放一条 200px 的进度条
 * 会把「发送」挤到第二行。24px 的环只占一个图标的位置，而且「剩余多少」这件事
 * 用角度表达比用长度更省地方。
 *
 * ## 三档颜色，不做渐变
 *
 * 渐变在 24px 的环上读不出「快满了」。所以只有三档：<70% 中性、70–90% 琥珀、
 * ≥90% 红。颜色之外还有**弧长**这个通道，色盲用户也读得出来。
 *
 * ## 点开必须给数字，不能只给百分比
 *
 * 用户点它是因为「我要知道还能聊多久」。所以浮层里给的是 token 数、窗口大小、
 * 五个分项各占多少，以及一句「这是估算」——不写这句，用户会拿它当账单。
 */
import { useState } from "react"
import { createPortal } from "react-dom"
import { contextLevel, type ContextUsage } from "../../lib/ai/context"
import type { Translator } from "./ConfigCard"

const SIZE = 24
const R = 9.5
const C = 2 * Math.PI * R

export default function ContextRing({
  usage,
  t,
  onInspect,
}: {
  usage: ContextUsage
  t: Translator
  /** 可选：把「实际发出去的文本」展示出来（监测页已有这个能力，这里只做入口） */
  onInspect?: () => void
}) {
  const [open, setOpen] = useState(false)
  /**
   * 浮层 portal 到 body 再 `position:fixed`（与 SessionMenu 同一做法）：
   * 祖先链上有 transform，光 fixed 不 portal 会被裁在面板里 ——
   * 面板最窄只有 192px，浮层需要 240px。打开时量一次按钮位置，
   * 换算成视口坐标钉住。
   */
  const [pos, setPos] = useState({ left: 0, bottom: 0 })
  const level = contextLevel(usage.ratio)
  const pct = Math.round(usage.ratio * 100)
  const dash = C * (1 - usage.ratio)

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!open) {
      const r = e.currentTarget.getBoundingClientRect()
      const W = 240
      const left = Math.max(8, Math.min(r.right - W, (window.innerWidth || 1024) - W - 8))
      setPos({ left, bottom: Math.max(8, (window.innerHeight || 768) - r.top + 8) })
    }
    setOpen((v) => !v)
  }

  return (
    <div className="etd-ctx">
      <button
        type="button"
        className={"etd-ctx-ring is-" + level}
        aria-label={t("ai2.ctx.open", { pct })}
        aria-expanded={open}
        title={t("ai2.ctx.title", { pct })}
        onClick={toggle}
        data-testid="ai2-ctx"
      >
        <svg width={SIZE} height={SIZE} viewBox={"0 0 " + SIZE + " " + SIZE} aria-hidden="true">
          <circle className="etd-ctx-track" cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" strokeWidth="2.5" />
          <circle
            className="etd-ctx-fill"
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={dash}
            transform={"rotate(-90 " + SIZE / 2 + " " + SIZE / 2 + ")"}
          />
        </svg>
        <span className="etd-ctx-pct">{pct}</span>
      </button>

      {open &&
        createPortal(
          <>
            {/* 点外面关闭。透明层而不是全局监听：面板会被拖拽/重排，监听容易漏移除 */}
            <div className="etd-ctx-scrim" onClick={() => setOpen(false)} aria-hidden="true" />
            <div
              className="etd-ctx-pop"
              role="dialog"
              aria-label={t("ai2.ctx.title", { pct })}
              style={{ left: pos.left, bottom: pos.bottom }}
            >
              <div className="etd-ctx-head">
                <b>{t("ai2.ctx.used", { used: fmt(usage.used), win: fmt(usage.window) })}</b>
                <span className={"etd-ctx-level is-" + level}>{t("ai2.ctx.level." + level)}</span>
              </div>
              <div className="etd-ctx-bar" aria-hidden="true">
                {usage.parts.map((p) => (
                  <span
                    key={p.key}
                    className={"etd-ctx-seg s-" + p.key}
                    style={{ flexGrow: Math.max(0.0001, p.tokens / Math.max(1, usage.used)) }}
                    title={t("ctx.part." + p.key)}
                  />
                ))}
              </div>
              <ul className="etd-ctx-list">
                {usage.parts.map((p) => (
                  <li key={p.key}>
                    <span className={"etd-ctx-dot s-" + p.key} aria-hidden="true" />
                    <span className="etd-ctx-name">{t("ctx.part." + p.key)}</span>
                    <span className="etd-ctx-num">{fmt(p.tokens)}</span>
                  </li>
                ))}
              </ul>
              <div className="etd-ctx-foot">
                <span>{t("ai2.ctx.remaining", { n: fmt(usage.remaining) })}</span>
                <span className="etd-ctx-note">
                  {usage.guessedWindow ? t("ai2.ctx.guessed") : t("ai2.ctx.estimate")}
                </span>
              </div>
              {onInspect && (
                <button type="button" className="etd-ctx-more" onClick={onInspect}>
                  {t("ai2.ctx.inspect")}
                </button>
              )}
            </div>
          </>,
          document.body,
        )}
    </div>
  )
}

/** 12.4k / 1.2M —— 比原数字好读，也不至于丢精度 */
function fmt(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "0"
  if (n < 1000) return String(Math.round(n))
  if (n < 1_000_000) return (n / 1000).toFixed(n < 10_000 ? 1 : 0) + "k"
  return (n / 1_000_000).toFixed(1) + "M"
}
