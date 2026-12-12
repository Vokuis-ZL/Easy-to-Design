import { useMemo, useState } from "react"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { diffDocs, diffSummary } from "../lib/diff"
import { downloadProject } from "../lib/project"

export default function VersionsPanel({ close }: { close: () => void }) {
  const { doc, snaps, snapshot, restoreSnap, delSnap } = useStore()
  const { t } = useG11n()
  const [name, setName] = useState("")
  const [selected, setSelected] = useState("")

  const details = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of snaps) map.set(s.id, diffSummary(diffDocs(s.doc, doc)))
    return map
  }, [snaps, doc])

  const sel = snaps.find((s) => s.id === selected)

  return (
    <div className="etd-modal" onClick={close}>
      <div className="etd-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="etd-modal-head">
          <h3>{t("project.title")}</h3>
          <span style={{ fontSize: 11, opacity: 0.7 }}>{snaps.length}</span>
          <button className="etd-close" onClick={close}>{t("app.close")}</button>
        </div>
        <div className="etd-modal-body">
          <div className="etd-row" style={{ marginBottom: 12 }}>
            <label style={{ flex: 1 }}>
              {t("history.title")}
              <input value={name} placeholder={new Date().toLocaleString()} onChange={(e) => setName(e.target.value)} />
            </label>
            <label style={{ flex: "0 0 auto", justifyContent: "flex-end" }}>
              <button
                onClick={() => {
                  // 第二参 auto 不传：手动存档 auto=false → 显示 ◆ 且不会被 pushSnap 淘汰
                  snapshot(name.trim() || t("versions.manual") + " " + new Date().toLocaleTimeString())
                  setName("")
                }}
                style={{ fontWeight: 800, background: "#111", color: "#fff", border: "none" }}
              >
                {t("project.snapshot")}
              </button>
            </label>
            <label style={{ flex: "0 0 auto", justifyContent: "flex-end" }}>
              <button onClick={() => downloadProject(doc, { name: doc.pages[0] ? doc.pages[0].name : "design" })}>{t("toolbar.saveProject")}</button>
            </label>
          </div>
          {!snaps.length && <div style={{ fontSize: 12, opacity: 0.6 }}>{t("project.empty")}</div>}
          <div className="etd-col-list">
            {snaps.slice().reverse().map((s) => (
              <div key={s.id} className={"etd-issue " + (selected === s.id ? "warn" : "info")} style={{ cursor: "pointer" }} onClick={() => setSelected(s.id)}>
                <div className="msg">
                  <div style={{ fontWeight: 700 }}>{s.auto ? "◇ " : "◆ "}{s.label}</div>
                  <div style={{ opacity: 0.6, fontSize: 11 }}>
                    {new Date(s.time).toLocaleString()} · {t("versions.pageVs", { n: s.doc.pages.length, d: details.get(s.id) ?? "" })}
                  </div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); restoreSnap(s.id) }}>{t("project.restore")}</button>
                <button onClick={(e) => { e.stopPropagation(); delSnap(s.id) }}>{t("app.delete")}</button>
              </div>
            ))}
          </div>
          {sel && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>{sel.label}</div>
              <pre className="etd-preview-code" style={{ maxHeight: 220 }}>{JSON.stringify(diffDocs(sel.doc, doc).details, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
