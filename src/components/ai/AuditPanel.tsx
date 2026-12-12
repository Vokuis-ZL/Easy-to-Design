/**
 * 界面优化面板 —— 规则引擎的结果清单。
 *
 * 默认只勾「错误 + 警告」：info 级（圆角归族、间距对齐）是打磨项，
 * 全部默认勾上会让用户点一次「应用」就改动几十处，而他还没看懂改了什么。
 */
import { useMemo, useState } from "react"
import type { Doc } from "../../types"
import { applyAudit, auditDoc, auditSummary, type AuditIssue } from "../../lib/ai/audit"
import type { Translator } from "./ConfigCard"

export default function AuditPanel({
  doc,
  t,
  onApply,
}: {
  doc: Doc
  t: Translator
  onApply: (doc: Doc, changed: number) => void
}) {
  const issues = useMemo(() => auditDoc(doc), [doc])
  const summary = useMemo(() => auditSummary(issues), [issues])
  const [selected, setSelected] = useState<string[]>(() =>
    issues.filter((i) => i.level !== "info").map((i) => i.id),
  )

  const allSelected = selected.length === issues.length && issues.length > 0

  const toggle = (id: string) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  const run = () => {
    const out = applyAudit(doc, issues, selected)
    onApply(out.doc, out.changed)
  }

  if (!issues.length) {
    return <div className="etd-au-empty">{t("audit.clean")}</div>
  }

  return (
    <div className="etd-au">
      <div className="etd-au-sum">
        <span className="etd-au-pill is-error">{summary.error}</span>
        <span className="etd-au-pill is-warn">{summary.warn}</span>
        <span className="etd-au-pill is-info">{summary.info}</span>
        <button
          type="button"
          className="etd-au-all"
          onClick={() => setSelected(allSelected ? [] : issues.map((i) => i.id))}
        >
          {allSelected ? t("audit.none") : t("audit.all")}
        </button>
      </div>

      <div className="etd-au-list" role="list">
        {issues.map((it) => (
          <Row key={it.id} issue={it} on={selected.includes(it.id)} onToggle={() => toggle(it.id)} t={t} />
        ))}
      </div>

      <div className="etd-au-foot">
        <span>{t("audit.picked", { n: selected.length })}</span>
        <button type="button" className="etd-ai2-apply" disabled={!selected.length} onClick={run}>
          {t("audit.apply")}
        </button>
      </div>
    </div>
  )
}

function Row({
  issue,
  on,
  onToggle,
  t,
}: {
  issue: AuditIssue
  on: boolean
  onToggle: () => void
  t: Translator
}) {
  return (
    <label className={"etd-au-row" + (on ? " on" : "")} role="listitem">
      <input type="checkbox" checked={on} onChange={onToggle} aria-label={t("audit.msg." + issue.rule, issue.vars)} />
      <span className={"etd-au-dot is-" + issue.level} aria-hidden="true" />
      <span className="etd-au-text">
        <b>{t("audit.msg." + issue.rule, issue.vars)}</b>
        <span className="etd-au-meta">
          {issue.pageName} · {issue.compLabel}
        </span>
      </span>
    </label>
  )
}
