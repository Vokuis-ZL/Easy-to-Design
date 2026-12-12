/**
 * 队列条 —— 只在「AI 正在干活 + 用户已经排了东西」时出现。
 *
 * 三条交互，与 opencode 一致：
 * - 点正文 = 把它取回输入框（等于「我不想排队了，我要改一下再发」）；
 * - 点 × = 直接丢掉；
 * - 顶部那行说明「本轮结束后自动发出」—— 不写这句，用户会以为点了没反应。
 *
 * 为什么不做拖拽重排：这个面板最窄只有 192px，拖拽目标比手指还小。
 * 需要调顺序时「取回输入框再发」比拖拽快。
 */
import type { QueuedMsg } from "../../lib/ai/queue"
import type { Translator } from "./ConfigCard"

export default function QueueChips({
  items,
  t,
  onEdit,
  onRemove,
}: {
  items: QueuedMsg[]
  t: Translator
  onEdit: (id: string) => void
  onRemove: (id: string) => void
}) {
  if (!items.length) return null
  return (
    <div className="etd-q" data-testid="ai2-queue">
      <div className="etd-q-head">
        <span className="etd-q-dot" aria-hidden="true" />
        {t("ai2.q.head", { n: items.length })}
      </div>
      <div className="etd-q-list">
        {items.map((m, i) => (
          <div className="etd-q-chip" key={m.id}>
            <span className="etd-q-n" aria-hidden="true">
              {i + 1}
            </span>
            <button type="button" className="etd-q-text" onClick={() => onEdit(m.id)} title={t("ai2.q.edit")}>
              {m.text}
            </button>
            <button type="button" className="etd-q-x" onClick={() => onRemove(m.id)} aria-label={t("ai2.q.remove")} title={t("ai2.q.remove")}>
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
