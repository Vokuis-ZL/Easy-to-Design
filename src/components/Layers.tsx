import { useState } from "react"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { specOf } from "../lib/spec"
import { kindIcon } from "../lib/kindicon"
import { LUCIDE } from "../lucide/icons"

/** 行首组件图标：与调色板共用 `kindIcon` 映射表（`src/lib/kindicon.ts`），名字缺失就留空，绝不渲染成白块 */
function KindIco({ kind }: { kind: string }) {
  const C = LUCIDE[kindIcon(kind)]
  return <span className="etd-row-ico">{C ? <C size={13} /> : null}</span>
}

export default function Layers() {
  const { active, doc, select, multi, updateComp, removeComp, toggleHidden, moveLayer, reorderZ, renameComp, setDoc, begin } = useStore()
  const { t } = useG11n()
  const [editing, setEditing] = useState("")
  const [draft, setDraft] = useState("")
  const [dragId, setDragId] = useState("")
  const [overIndex, setOverIndex] = useState(-1)
  const rows = [...active.comps].reverse()

  /**
   * 本屏概览（2026-10 新增）。
   *
   * 为什么加它：`.etd-sheet` 的高度是**恒定满高**（AGENTS.md 硬规矩：`flex:1 1 auto`
   * + `min-height:0` + `overflow-y:auto` 三者必须一起写，否则切 tab 时侧栏会跳），
   * 但图层少的时候内容只占三分之一 —— 实测一屏 9 行之后还剩 **691px 空白（69%）**。
   * 空白本身不是错，错在它下面**什么都没有**：用户会以为内容没加载完。
   *
   * 所以补位的是**信息 + 一个真正缺失的动作**，不是又一个入口：
   * 对齐/分布已经在检查器里（多选时出现），再放一份就是第二入口；
   * 而「显示全部隐藏」目前只能一个行一个行地点 ◌ —— 这个是真缺的。
   *
   *  批量改文档前必须 `begin()`（AGENTS.md 不变量 5）：整批只落一个撤销点。
   */
  const hiddenN = active.comps.filter((c) => c.hidden).length
  const lockedN = active.comps.filter((c) => c.locked).length
  const groupN = new Set(active.comps.map((c) => c.gid).filter(Boolean)).size
  const showAll = () => {
    begin()
    setDoc({ ...doc, pages: doc.pages.map((p) => (p.id === active.id ? { ...p, comps: p.comps.map((c) => (c.hidden ? { ...c, hidden: false } : c)) } : p)) })
  }

  const commit = (id: string) => {
    if (draft.trim()) renameComp(id, draft.trim())
    setEditing("")
  }

  return (
    <div className="etd-sheet">
      <div className="etd-sec">
        <div className="etd-sec-head">
          {t("layers.title")} · {active.name} · {rows.length}
        </div>
        <div className="etd-rows">
          {rows.map((c, i) => {
            const on = doc.selected === c.id || multi.includes(c.id)
            const spec = specOf(c.kind)
            return (
              <div
                key={c.id}
                /* `is-grouped` 给分组成员加缩进与引导线（见 shell.css 的 .etd-row-item.is-grouped）。
                   不引入真实树形数据结构 —— `gid` 是既有字段，直接用它表达"这一行属于某个组"。 */
                className={
                  "etd-row-item" +
                  (on ? " on" : "") +
                  (overIndex === i ? " over" : "") +
                  (c.gid ? " is-grouped" : "") +
                  (c.hidden ? " is-hidden" : "") +
                  (c.locked ? " is-locked" : "")
                }
                title={t("layers.dragHint")}
                draggable={editing !== c.id}
                onDragStart={(e) => {
                  setDragId(c.id)
                  try {
                    e.dataTransfer.setData("text/plain", c.id)
                    e.dataTransfer.effectAllowed = "move"
                  } catch {
                    void 0
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOverIndex(i)
                }}
                onDragLeave={() => setOverIndex((v) => (v === i ? -1 : v))}
                onDrop={(e) => {
                  e.preventDefault()
                  setOverIndex(-1)
                  const id = dragId || e.dataTransfer.getData("text/plain")
                  if (id && id !== c.id) moveLayer(id, i)
                  setDragId("")
                }}
                onDragEnd={() => {
                  setDragId("")
                  setOverIndex(-1)
                }}
                onClick={(e) => select(c.id, e.shiftKey)}
              >
                <KindIco kind={c.kind} />
                {editing === c.id ? (
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={() => commit(c.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commit(c.id)
                      if (e.key === "Escape") setEditing("")
                    }}
                    style={{ flex: 1, minWidth: 0 }}
                  />
                ) : (
                  <span
                    className="etd-row-label"
                    style={c.hidden ? { textDecoration: "line-through" } : undefined}
                    onDoubleClick={(e) => {
                      e.stopPropagation()
                      setEditing(c.id)
                      setDraft(c.text || "")
                    }}
                  >
                    {c.gid ? "▣ " : ""}
                    {c.text || t(spec.labelKey)}
                  </span>
                )}
                <span className="etd-row-sub">{c.kind}</span>
                <div className="etd-layer-actions">
                  <button title={c.hidden ? t("layers.show") : t("layers.hide")} onClick={(e) => { e.stopPropagation(); toggleHidden(c.id) }}>
                    {c.hidden ? "◌" : "●"}
                  </button>
                  <button title={c.locked ? t("inspector.unlock") : t("inspector.lock")} onClick={(e) => { e.stopPropagation(); updateComp(c.id, { locked: !c.locked }) }}>
                    {c.locked ? "🔒" : "🔓"}
                  </button>
                  <button title={t("layers.front")} onClick={(e) => { e.stopPropagation(); reorderZ(c.id, "front") }}>
                    ⇈
                  </button>
                  <button title={t("layers.back")} onClick={(e) => { e.stopPropagation(); reorderZ(c.id, "back") }}>
                    ⇊
                  </button>
                  <button title={t("app.delete")} onClick={(e) => { e.stopPropagation(); removeComp(c.id) }}>
                    ✕
                  </button>
                </div>
              </div>
            )
          })}
          {!rows.length && (
            <div className="etd-row-item">
              <span className="etd-row-sub">{t("layers.empty")}</span>
            </div>
          )}
        </div>
      </div>

      {/* 本屏概览：填掉短列表下方的空白（见组件顶部注释），并补上唯一真正缺失的动作。
          `etd-layover` 的 `margin-top:auto` 把它**压到卡片底部** ——
          这样"上方列表 + 底部概览"读作一种刻意的构图，而不是"内容没写完"。
          列表长到溢出时 auto 外边距自动归零，不会把概览顶出可视区。 */}
      <div className="etd-sec etd-layover">
        <div className="etd-sec-head">{t("layers.overview")}</div>
        <div className="etd-laystats">
          <span><b>{rows.length}</b>{t("layers.components")}</span>
          <span><b>{hiddenN}</b>{t("layers.hiddenN")}</span>
          <span><b>{lockedN}</b>{t("layers.lockedN")}</span>
          <span><b>{groupN}</b>{t("layers.groupN")}</span>
        </div>
        {hiddenN > 0 && (
          <button className="etd-layshow" onClick={showAll}>
            {t("layers.showAll", { n: hiddenN })}
          </button>
        )}
      </div>
    </div>
  )
}
