/**
 * AI 面板里的抽屉 —— 三个工具（页面复刻 / 界面优化 / 约束）共用。
 *
 * 为什么不是弹窗：AI 面板本身最窄只有 192px，弹窗要么被裁、要么盖住整个画布。
 * 抽屉盖住的是**对话区**，输入区仍在下方可见 —— 用户能一边看工具结果一边改输入。
 */
import type { ReactNode } from "react"
import type { Translator } from "./ConfigCard"

export default function AiSheet({
  title,
  hint,
  t,
  onClose,
  children,
  footer,
  testId,
}: {
  title: string
  hint?: string
  t: Translator
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  testId?: string
}) {
  return (
    <div className="etd-ai2-sheet" role="dialog" aria-label={title} data-testid={testId}>
      <header className="etd-ai2-sheet-head">
        <div>
          <h4>{title}</h4>
          {hint ? <p>{hint}</p> : null}
        </div>
        <button type="button" className="etd-ai2-sheet-x" onClick={onClose} aria-label={t("app.close")} title={t("app.close")}>
          ×
        </button>
      </header>
      <div className="etd-ai2-sheet-body">{children}</div>
      {footer ? <footer className="etd-ai2-sheet-foot">{footer}</footer> : null}
    </div>
  )
}
