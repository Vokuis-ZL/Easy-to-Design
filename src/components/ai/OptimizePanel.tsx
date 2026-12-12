/**
 * 提示词优化面板 —— 与 WorkBuddy 同一套逻辑：**一次模型改写**，不套模板。
 *
 * 只有一个动作：把当前输入交给模型，让它在不改原意的前提下补全可执行细节，
 * 然后把结果「应用」回输入框（用户仍可再改）。
 *
 * 面板里**始终并排显示原文与结果**（窄面板里是上下叠），因为「优化」这件事
 * 只有在用户能对比时才可信 —— 只给一个「已优化」的勾，用户没法判断它是不是
 * 把自己的话改坏了。
 */
import { useState } from "react"
import type { Doc } from "../../types"
import { optimizeDelta } from "../../lib/ai/optimize"
import { optimizePrompt, type AiSettings } from "../../lib/ai/orchestrator"
import type { Translator } from "./ConfigCard"

export default function OptimizePanel({
  text,
  t,
  settings,
  doc,
  onApply,
}: {
  text: string
  t: Translator
  settings: AiSettings
  doc: Doc
  onApply: (optimized: string) => void
}) {
  const [out, setOut] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")

  const run = async () => {
    setBusy(true)
    setErr("")
    try {
      const r = await optimizePrompt(text, { settings, doc, locale: "zh", fetchImpl: fetch })
      setOut(r.text)
    } catch (e) {
      setErr((e as Error)?.message || String(e))
    } finally {
      setBusy(false)
    }
  }

  if (!text.trim()) {
    return <div className="etd-op-empty">{t("opt.empty")}</div>
  }

  const delta = optimizeDelta(text, out)

  return (
    <div className="etd-op">
      <div className="etd-op-cols">
        <section>
          <h5>{t("opt.before")}</h5>
          <pre className="etd-op-pre">{text}</pre>
        </section>
        <section>
          <h5>
            {t("opt.after")}
            {out ? (
              <span className={"etd-op-delta" + (delta.chars > 0 ? " up" : "")}>
                {delta.chars >= 0 ? "+" : ""}
                {delta.chars}
              </span>
            ) : null}
          </h5>
          <pre className="etd-op-pre is-out">{out || t("opt.needRun")}</pre>
        </section>
      </div>

      {err && (
        <div className="etd-ai2-err" role="alert">
          {err}
        </div>
      )}

      <div className="etd-op-acts">
        <button type="button" className="etd-ai2-replace" disabled={busy} onClick={() => void run()}>
          {busy ? t("opt.running") : t("opt.run")}
        </button>
        <button type="button" className="etd-ai2-apply" disabled={!out.trim()} onClick={() => onApply(out)}>
          {t("opt.apply")}
        </button>
      </div>

      <p className="etd-op-note">{t("opt.note")}</p>
    </div>
  )
}
