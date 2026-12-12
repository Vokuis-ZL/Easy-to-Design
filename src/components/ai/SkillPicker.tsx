/**
 * 约束库选择器 —— 「全部可选，但不默认注入」。
 *
 * 交互契约（这条是需求的原话，别简化）：
 * 1. 全部条目都**可见、可搜索、可预览**（200 条，四个分组）；
 * 2. 只有**勾选**的才会进 system，默认一个都不选；
 * 3. 每行显示「名称 + 它管什么」，不是只给一个 id 让人猜。
 *
 * 为什么列表不做虚拟滚动：最大一组 110 行，每行是一个 checkbox + 两行文字，
 * 首屏渲染实测 < 30ms。为它引一层虚拟化，换来的是「搜索时滚动位置错乱」这类新 bug。
 */
import { useMemo, useState } from "react"
import { MAX_SKILL_CHARS, SKILLS, SKILL_GROUPS, buildSkillBrief, type SkillGroup } from "../../lib/ai/skills"
import type { Translator } from "./ConfigCard"

export default function SkillPicker({
  selected,
  onChange,
  auto,
  onAuto,
  autoHit = [],
  t,
}: {
  selected: string[]
  onChange: (next: string[]) => void
  /** 「按需求自动选择」开关 */
  auto: boolean
  onAuto: (next: boolean) => void
  /** 本轮输入命中的 skill（自动打开时高亮显示，让用户看见选中了什么） */
  autoHit?: string[]
  t: Translator
}) {
  const [group, setGroup] = useState<SkillGroup>("jakub")
  const [q, setQ] = useState("")
  const [peek, setPeek] = useState<string>("")

  const counts = useMemo(() => {
    const m = {} as Record<SkillGroup, number>
    for (const g of SKILL_GROUPS) m[g.id] = SKILLS.filter((s) => s.group === g.id).length
    return m
  }, [])

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return SKILLS.filter((x) => x.group === group && (!s || (x.name + ' ' + x.descKey).toLowerCase().includes(s)))
  }, [group, q])

  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  }

  const brief = buildSkillBrief(selected)

  return (
    <div className="etd-sk">
      {/* 自动选择：开着的时侯每轮按需求关键词自动勾选（命中项以强调色标出） */}
      <label className="etd-sk-auto">
        <input type="checkbox" checked={auto} onChange={(e) => onAuto(e.target.checked)} data-testid="ai2-skill-auto" />
        <span className="etd-sk-auto-t">{t("skill.auto")}</span>
        <span className="etd-sk-auto-d">{t("skill.autoHint")}</span>
      </label>
      <input
        className="etd-sk-search"
        type="search"
        value={q}
        placeholder={t("skill.search")}
        aria-label={t("skill.search")}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="etd-sk-groups" role="tablist" aria-label={t("skill.title")}>
        {SKILL_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={group === g.id}
            className={"etd-sk-group" + (group === g.id ? " on" : "")}
            onClick={() => setGroup(g.id)}
          >
            {t(g.labelKey)}
            <span className="n">{counts[g.id]}</span>
          </button>
        ))}
      </div>

      <div className="etd-sk-list" role="list">
        {rows.map((s) => {
          const on = selected.includes(s.id)
          return (
            <div className={"etd-sk-row" + (on ? " on" : "")} key={s.id} role="listitem">
              <label className="etd-sk-main">
                <input type="checkbox" checked={on} onChange={() => toggle(s.id)} aria-label={s.name} />
                <span className={"etd-sk-name" + (autoHit.includes(s.id) ? " is-auto" : "")}>{s.name}</span>
                <span className="etd-sk-desc">{t(s.descKey, { name: s.name })}</span>
              </label>
              <button
                type="button"
                className="etd-sk-peek"
                aria-expanded={peek === s.id}
                onClick={() => setPeek(peek === s.id ? "" : s.id)}
                title={t("skill.preview")}
              >
                {peek === s.id ? "−" : "+"}
              </button>
              {peek === s.id && (
                <div className="etd-sk-brief">
                  <p>{s.brief}</p>
                  <span className="etd-sk-src">{s.source}</span>
                </div>
              )}
            </div>
          )
        })}
        {!rows.length && <div className="etd-sk-empty">{t("ui.empty")}</div>}
      </div>

      <div className="etd-sk-foot">
        <span>
          {t("skill.picked", { n: selected.length })} · {t("skill.chars", { n: brief.length, max: MAX_SKILL_CHARS })}
        </span>
        {selected.length > 0 && (
          <button type="button" className="etd-sk-clear" onClick={() => onChange([])}>
            {t("skill.clear")}
          </button>
        )}
      </div>
    </div>
  )
}
