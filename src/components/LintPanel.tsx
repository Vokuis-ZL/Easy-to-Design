import { useMemo, useState } from "react"
import { applyFixes, autoPass, lintDoc, lintScore, summarize, type LintIssue } from "../lib/lint"
import { docToLint, lintDocToDoc } from "../lib/lint-doc"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { LUCIDE } from "../lucide/icons"
import { useToast } from "./toast-context"

const SEVERITY_ORDER: Record<string, number> = { error: 0, warn: 1, info: 2 }
const RULES = ["bounds", "contrast", "touch", "spacing", "alignment", "interaction", "overlap"] as const
type Sev = "all" | "error" | "warn" | "info"

/**
 * 把画布滚到指定组件：Canvas 每个组件都带 `data-comp-id`（Canvas.tsx 的硬契约），
 * 所以「定位」不需要 Canvas 暴露任何滚动 API —— DOM 查询 + scrollIntoView 就够，
 * 也就不会去动 `src/components/Canvas.tsx`（那是别人的地盘）。
 * 组件不存在（同页被删 / 尚未挂载）时静默返回，定位本身不该炸面板。
 */
function revealComp(id: string) {
  const el = document.querySelector('[data-comp-id="' + id + '"]')
  if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "center", behavior: "smooth" })
}

const Zap = LUCIDE["zap"]

export default function LintPanel() {
  const { doc, setDoc, switchPage, select, begin, snapshot } = useStore()
  const { t } = useG11n()
  const toast = useToast()
  const [sev, setSev] = useState<Sev>("all")
  const [rule, setRule] = useState<string>("all")

  const { issues, stats, checked } = useMemo(() => {
    const list = lintDoc(docToLint(doc))
    list.sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3))
    const ld = docToLint(doc)
    return {
      issues: list,
      stats: summarize(list),
      checked: { screens: ld.screens.length, nodes: ld.screens.reduce((n, s) => n + s.nodes.length, 0) },
    }
  }, [doc])

  const score = Math.round(lintScore(stats))
  /**
   * 评分色：**中调**，两个外壳下都读得出来。
   *
   * 改前是 `#146c43 / #8a5a00 / #a11b1b` —— 全是深色，落在深色外壳的面板上（`--surf` #1A1A1D）
   * 几乎看不见。既然「深色为一等公民」，颜色就得先满足"两个壳都过"。
   *
   * 判据（不是挑好看的）：相对亮度 L 落在 **[0.118, 0.272]** 区间时，
   * 对浅色面板 `#F4F4F6`（L≈0.917）与深色面板 `#141417`（L≈0.006）**双向**都 ≥3.0:1。
   * 下面三个值的实测 L：绿 0.260 / 琥珀 0.246 / 红 0.161，都在区间内。
   */
  const scoreColor = score >= 90 ? "#2E9E68" : score >= 70 ? "#B07F28" : "#C2453F"
  const maxRule = Math.max(1, ...Object.values(stats.byRule))

  const shown = issues.filter((x) => (sev === "all" || x.severity === sev) && (rule === "all" || x.rule === rule))
  // 含 info 级（4dp 网格 / 对齐）——这些正是「布局问题」，所以全部计入可一键修复
  const fixableCount = stats.fixable
  // 自动修不了的（重叠类有时无解）需要人工判断，先给用户一个预期
  const manualCount = stats.total - fixableCount

  /**
  * 定位：切到出问题的屏 → 选中组件 → 把画布滚过去（滚不过去也不能阻断）。
  *
   * 注意 `switchPage` / `select` 各自 `setDoc({ ...doc })`，读的是同一次渲染的 doc 闭包，
   * 同一个 tick 里连着调会被后者覆盖（切屏被吃掉）。所以要跨一帧分两步走。
   */
  const locate = (issue: LintIssue) => {
    const id = issue.nodeIds[0]
    if (!id) return
    const page = doc.pages.find((p) => p.comps.some((c) => c.id === id))
    if (!page) return
    const later = (fn: () => void) => (typeof requestAnimationFrame === "function" ? requestAnimationFrame(fn) : fn())
    if (page.id === doc.activePage) {
      select(id)
      later(() => revealComp(id))
    } else {
      switchPage(page.id)
      later(() => {
        select(id)
        later(() => revealComp(id))
      })
    }
  }

  const fixOne = (issue: LintIssue) => {
    if (!issue.fix) return
    begin()
    setDoc(lintDocToDoc(doc, applyFixes(docToLint(doc), [issue])))
  }

  /** 一键修复所有布局问题：整批只落一次撤销点，Ctrl+Z 一次即可整体回退 */
  const fixAll = () => {
    const res = autoPass(docToLint(doc))
    if (!res.applied) {
      toast.show(t("lint.noIssues"), "info")
      return
    }
    begin()
    snapshot(t("lint.fixAllLayout"), true)
    setDoc(lintDocToDoc(doc, res.doc))
    const detail = Object.keys(res.byRule)
      .map((r) => t("lint.rule." + r) + " " + res.byRule[r])
      .join(" · ")
    toast.show(t("ui.fixed", { n: res.applied }) + (detail ? " — " + detail : ""), "ok")
  }

  return (
    <div className="etd-sheet">
      <section className="etd-sec">
        <div className="etd-sec-head">{t("lint.title")}</div>

        {/*  评分区压成一行：分数 / 标签 / 进度条同行，进度条 flex 吃掉剩余宽度。
            问题列表才是用户要读的东西，评分块不许多占竖向预算。 */}
        <div className="etd-lint-score">
          <b className="etd-lint-score-n" style={{ color: scoreColor }}>{Math.round(score)}</b>
          <span className="etd-lint-score-lbl">{t("lint.score")}</span>
          <span className="etd-scorebar"><i style={{ width: Math.round(score) + "%", background: scoreColor }} /></span>
        </div>

        <div className="etd-lint-sevs">
          <button className={sev === "all" ? "on" : ""} onClick={() => setSev("all")}>
            {t("ui.all")} {stats.total}
          </button>
          <button className={sev === "error" ? " on" : ""} onClick={() => setSev("error")}>
            {t("lint.errors")} {stats.errors}
          </button>
          <button className={sev === "warn" ? " on" : ""} onClick={() => setSev("warn")}>
            {t("lint.warns")} {stats.warns}
          </button>
          <button className={sev === "info" ? " on" : ""} onClick={() => setSev("info")}>
            {t("lint.infos")} {stats.infos}
          </button>
        </div>

        {stats.total > 0 && (
          <div className="etd-rulebar">
            {RULES.filter((r) => stats.byRule[r]).map((r) => (
              <button
                key={r}
                className="etd-rulerow"
                onClick={() => setRule((v) => (v === r ? "all" : r))}
                style={{ opacity: rule === "all" || rule === r ? 1 : 0.45 }}
              >
                <span>{t("lint.rule." + r)}</span>
                <span className="bar"><i style={{ width: Math.round(((stats.byRule[r] || 0) / maxRule) * 100) + "%" }} /></span>
                <span className="n">{stats.byRule[r]}</span>
              </button>
            ))}
          </div>
        )}

        <button className="etd-fixall" onClick={fixAll} disabled={!fixableCount}>
          <span className="bolt" aria-hidden="true">{Zap ? <Zap size={13} /> : null}</span>
          <span className="lbl">{t("lint.fixAllLayout")}</span>
          {fixableCount > 0 && <span className="cnt">{fixableCount}</span>}
        </button>
        {manualCount > 0 && <div className="etd-fixall-hint">{t("lint.fixManual", { n: manualCount })}</div>}
        {rule !== "all" && (
          <div className="etd-row" style={{ marginTop: 8 }}>
            <button onClick={() => setRule("all")}>{t("ui.all")}</button>
          </div>
        )}

        {/* 价值说明从**顶部**挪到分区**底部**：它解释的是"这些问题为什么要修"，
            而用户真正的第一动作是看分数与问题列表 —— 说明放在它们前面，
            每次进这个 tab 都要先读两行解释才能看到数字。 */}
        <p className="etd-lint-lede">{t("lint.why")}</p>
      </section>

      <section className="etd-sec" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div className="etd-sec-head">{t("ui.bySeverity")}</div>

        {/* 空状态也要有信息量：说清「查了什么」，而不是只丢一句「无问题」 */}
        {stats.total === 0 && (
          <div
            className="etd-lint-clear"
            data-screens={checked.screens}
            data-nodes={checked.nodes}
            data-rules={RULES.length}
          >
            <div className="etd-lint-clear-h">✓ {t("lint.noIssues")}</div>
            <div className="etd-lint-clear-m">
              {t("lint.checked", { screens: checked.screens, nodes: checked.nodes })}
            </div>
            <div className="etd-lint-clear-r">
              {RULES.map((r) => t("lint.rule." + r)).join(" · ")}
            </div>
          </div>
        )}
        {stats.total > 0 && !shown.length && <div className="etd-lint-nofilter">{t("ui.filterEmpty")}</div>}
        {shown.map((x, i) => (
          <div key={i} className={"etd-issue " + x.severity} onClick={() => locate(x)} role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); locate(x) } }}>
            <div className="msg">
              <div className="etd-issue-t">
                <span className="etd-issue-rule">{t("lint.rule." + x.rule)}</span>
                {x.message}
              </div>
              <div className="etd-issue-ids">{x.nodeIds.slice(0, 3).join(" · ")}</div>
            </div>
            <button onClick={(e) => { e.stopPropagation(); locate(x) }}>{t("lint.locate")}</button>
            {x.fix && <button onClick={(e) => { e.stopPropagation(); fixOne(x) }}>{t("lint.fix")}</button>}
          </div>
        ))}
      </section>
    </div>
  )
}