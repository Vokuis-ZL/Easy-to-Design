import { useState } from "react"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { useToast } from "./toast-context"
import { agentSpecMarkdown, designSchemaJson, parseAgentDesign } from "../lib/agent"
import { readFileAsText } from "../lib/project"

const SAMPLE = JSON.stringify(
  {
    title: "登录",
    screens: [
      {
        name: "登录页",
        nodes: [
          { kind: "title", x: 32, y: 120, w: 280, h: 56, text: "Welcome back" },
          { kind: "input", x: 16, y: 240, w: 380, h: 56, text: "Phone" },
          { kind: "primary", x: 16, y: 330, w: 380, h: 56, text: "Sign in" },
        ],
      },
    ],
  },
  null,
  2,
)

/** Agent 设计导入：显式面板（无隐藏 input + ref），同时展示协议与校验结果 */
export default function AgentImportPanel({ close }: { close: () => void }) {
  const { doc, begin, commit, snapshot } = useStore()
  const { t } = useG11n()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [issues, setIssues] = useState<string>("")

  const load = async (file: File) => {
    setBusy(true)
    setIssues("")
    try {
      const r = parseAgentDesign(await readFileAsText(file), doc)
      if (!r.ok) {
        const list = r.issues.map((x) => "[" + x.level + "] " + x.path + " " + x.message)
        setIssues(list.join("\n") || r.error || t("app.failed"))
        toast.show(r.error || t("app.failed"), "error")
        return
      }
      begin()
      snapshot("导入 Agent 设计前", true)
      commit(r.doc)
      toast.show(t("project.agentImport") + " · " + r.screens + " × " + r.nodes, "ok")
      close()
    } catch {
      toast.show(t("app.failed"), "error")
    } finally {
      setBusy(false)
    }
  }

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.show(t("app.copied"), "ok")
    } catch {
      toast.show(t("app.failed"), "error")
    }
  }

  return (
    <div className="etd-modal" onClick={close}>
      <div className="etd-modal-card" style={{ width: "min(720px,94vw)" }} onClick={(e) => e.stopPropagation()}>
        <div className="etd-modal-head">
          <h3>{t("project.agentImport")}</h3>
          <span style={{ fontSize: 11, opacity: 0.7 }}>{t("export.agent")}</span>
          <button className="etd-close" onClick={close}>{t("app.close")}</button>
        </div>
        <div className="etd-modal-body">
          <div
            className="etd-drop"
            onDragOver={(e) => {
              e.preventDefault()
              e.currentTarget.classList.add("over")
            }}
            onDragLeave={(e) => e.currentTarget.classList.remove("over")}
            onDrop={(e) => {
              e.preventDefault()
              e.currentTarget.classList.remove("over")
              const f = e.dataTransfer.files?.[0]
              if (f) void load(f)
            }}
          >
            <div>{busy ? t("app.loading") : t("project.agentImport")}</div>
            <label style={{ display: "inline-block", marginTop: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}>{t("app.open")}</span>
              <input
                type="file"
                accept=".json,application/json"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ""
                  if (f) void load(f)
                }}
              />
            </label>
          </div>

          {issues && <pre className="etd-preview-code" style={{ maxHeight: 220, marginTop: 12 }}>{issues}</pre>}

          <div className="etd-row" style={{ marginTop: 12 }}>
            <button onClick={() => copy(agentSpecMarkdown())}>{t("app.copy")} agent.md</button>
            <button onClick={() => copy(designSchemaJson())}>{t("app.copy")} design.schema.json</button>
            <button onClick={() => copy(SAMPLE)}>{t("app.copy")} sample.json</button>
          </div>
          <pre className="etd-preview-code" style={{ maxHeight: 250, marginTop: 10 }}>{`{
  "title": "登录",
  "screens": [
    {
      "name": "登录页",
      "nodes": [
        { "kind": "title",   "x": 32, "y": 120, "w": 280, "h": 56, "text": "Welcome back" },
        { "kind": "input",   "x": 16, "y": 240, "w": 380, "h": 56, "text": "Phone" },
        { "kind": "primary", "x": 16, "y": 330, "w": 380, "h": 56, "text": "Sign in" }
      ]
    }
  ]
}`}</pre>
        </div>
      </div>
    </div>
  )
}
