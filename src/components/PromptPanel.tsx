import { useMemo, useState } from "react"
import { docToIr, irToPromptInput } from "../lib/ir"
import { buildPrompt, type Lang } from "../lib/prompt"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { useToast } from "./toast-context"
import { PLATFORM_KEYS, PLATFORMS } from "../lib/export"
import type { Platform } from "../lib/ir"

export default function PromptPanel() {
  const { doc } = useStore()
  const { t, locale } = useG11n()
  const toast = useToast()
  const [page, setPage] = useState("")
  const [target, setTarget] = useState<Platform>("web")
  const [lang, setLang] = useState<Lang>(locale as Lang)
  const [edit, setEdit] = useState("")

  const auto = useMemo(() => {
    const ir = docToIr(doc, { platform: target, activeScreenId: doc.activePage })
    return buildPrompt(irToPromptInput(ir), lang, page)
  }, [doc, target, lang, page])

  const text = edit || auto

  return (
    /* 去 `glass`，并**删掉内联的 `rgba(255,255,255,.85)`**：
       那是个硬编码的亮白，深色外壳（--surf:#2A2A2C）下会变成一块刺眼的白板 ——
       与 `Canvas.tsx` 那三处 `#111`/`#ececec` 是同一类 bug，只是藏得更深：
       它不报错，只是让深色模式在一处面板上失效。 */
    <div className="etd-panel" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div style={{ display: "flex", gap: 6, marginBottom: 8, alignItems: "center" }}>
        <h3 style={{ margin: 0, flex: 1 }}>{t("export.prompt")}</h3>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text)
              toast.show(t("app.copied"), "ok")
            } catch {
              toast.show(t("app.failed"), "error")
            }
          }}
          style={{ background: "#111", color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontWeight: 700 }}
        >
          {t("app.copy")}
        </button>
      </div>
      <div className="etd-row" style={{ marginBottom: 8 }}>
        <label>
          {t("prompt.scope")}
          <select value={page} onChange={(e) => { setPage(e.target.value); setEdit("") }}>
            <option value="">{t("prompt.allPages")}</option>
            {doc.pages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label>
          {t("export.promptTarget")}
          <select value={target} onChange={(e) => { setTarget(e.target.value as Platform); setEdit("") }}>
            {PLATFORMS.map((p) => <option key={p} value={p}>{t(PLATFORM_KEYS[p])}</option>)}
          </select>
        </label>
      </div>
      <div className="etd-pillrow" style={{ marginBottom: 8 }}>
        {(["zh", "en", "ja", "ko"] as Lang[]).map((l) => (
          <button key={l} className={lang === l ? " on" : ""} onClick={() => { setLang(l); setEdit("") }}>{l.toUpperCase()}</button>
        ))}
      </div>
      <textarea value={text} onChange={(e) => setEdit(e.target.value)} style={{ minHeight: 300, fontSize: 12, lineHeight: 1.7, borderRadius: 10, border: "1px solid rgba(0,0,0,.2)", padding: 10, resize: "vertical" }} />
      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        <button onClick={() => setEdit("")} style={{ borderRadius: 8, border: "1px solid rgba(0,0,0,.2)", background: "#fff", padding: "6px 12px", cursor: "pointer" }}>{t("prompt.auto")}</button>
      </div>
    </div>
  )
}
