import { useEffect, useState } from "react"
import { compCode } from "../codegen"
import { ensureGalaxy, galaxyReady } from "../inspire"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { useToast } from "./toast-context"

export default function CodePanel() {
  const { doc, active } = useStore()
  const { t } = useG11n()
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const c = active.comps.find((x) => x.id === doc.selected)
  /** 素材库已从首屏剥离：选中旧工程的 html 组件时按分类补拉，到位后重算一次代码。 */
  const htmlId = c?.kind === "html" && !c.htmlCode ? c.htmlId || "" : ""
  const ready = galaxyReady(htmlId)
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!htmlId || ready) return
    let alive = true
    ensureGalaxy([htmlId]).then(() => {
      if (alive) setTick((n) => n + 1)
    })
    return () => {
      alive = false
    }
  }, [htmlId, ready])
  const code = c
    ? compCode(c, doc.theme, t)
    : "// " + t("inspector.empty") + "\n// " + t("inspector.emptyHint")
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      toast.show(t("app.copied"), "ok")
      setTimeout(() => setCopied(false), 1200)
    } catch {
      toast.show(t("app.failed"), "error")
    }
  }
  return (
    /* 去 `glass`：右栏三个 tab（属性 / 代码 / 提示词）是同一个层级的区 0 面板，
       之前只有属性面板被去模糊、这两个还挂着 14px 模糊 + 两层重投影，
       切 tab 时整张卡会「变脸」。模糊在纯色背景上更是纯装饰，还白吃一层合成层。 */
    <div className="etd-panel" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
        <h3 style={{ margin: 0, flex: 1 }}>{t("export.code") || "Code"}</h3>
        <button onClick={copy} style={{ background: "var(--surf-2)", border: "1px solid var(--line-2)", borderRadius: "var(--r-sm)", padding: "6px 12px", cursor: "pointer", fontWeight: 700, color: "var(--ink-2)" }}>
          {copied ? t("app.copied") : t("app.copy")}
        </button>
      </div>
      <div className="etd-code">{code}</div>
    </div>
  )
}
