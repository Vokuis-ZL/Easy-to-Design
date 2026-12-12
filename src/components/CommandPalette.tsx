import { useEffect, useMemo, useRef, useState } from "react"
import { useG11n } from "./g11n-context"

export interface Command {
  id: string
  label: string
  hint?: string
  cat: string
  run: () => void
}

/** 渲染行：分组标题 或 一个命令项（`i` 是**扁平序号**，键盘走位用它） */
type Row = { kind: "head"; label: string } | { kind: "item"; cmd: Command; i: number }

/**
 * 命令面板。
 *
 * 2026-10 两处升级（审计报告 S5：实测卡片 680×756，列表内容 2396px 装进 702px 盒子，
 * 一坨没有结构的命令流 —— 用户只能靠打字找东西）：
 *
 * 1. **分组标题**：空查询时按 `command.cat*` 分组，并给每个组一个标题行。
 *    带查询时**不分组** —— 关键词命中的结果被分组切成碎片反而更难读。
 * 2. **最近使用**：置顶一组，最多 `RECENT_MAX` 条，由调用方从 `Settings.recent` 喂进来。
 *    已出现在"最近使用"里的命令**不再重复出现在它所属的分组里**（同一屏出现两遍
 *    会让键盘走位看起来在跳）。
 *
 *  键盘走位走的是**扁平序号**（`Row` 里的 `i`），不是渲染顺序的下标 ——
 * 引入了标题行之后这两者不再相等，用错会导致 ↑↓ 跳过或卡住。
 */
export default function CommandPalette({
  commands,
  recent = [],
  onRun,
  onClose,
}: {
  commands: Command[]
  recent?: string[]
  onRun?: (id: string) => void
  onClose: () => void
}) {
  const { t } = useG11n()
  const [q, setQ] = useState("")
  const [idx, setIdx] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  const query = q.trim().toLowerCase()

  const rows = useMemo<Row[]>(() => {
    if (query) {
      const hit = commands.filter((c) => (c.label + " " + (c.hint || "") + " " + c.cat).toLowerCase().includes(query))
      return hit.map((cmd, i) => ({ kind: "item", cmd, i }) as Row)
    }
    const out: Row[] = []
    let i = 0
    const recentCmds = recent.map((id) => commands.find((c) => c.id === id)).filter((c): c is Command => !!c)
    if (recentCmds.length) {
      out.push({ kind: "head", label: t("command.recent") })
      for (const cmd of recentCmds) out.push({ kind: "item", cmd, i: i++ })
    }
    const seen = new Set(recentCmds.map((c) => c.id))
    const cats: { cat: string; items: Command[] }[] = []
    for (const c of commands) {
      if (seen.has(c.id)) continue
      const g = cats.find((x) => x.cat === c.cat)
      if (g) g.items.push(c)
      else cats.push({ cat: c.cat, items: [c] })
    }
    for (const g of cats) {
      out.push({ kind: "head", label: g.cat })
      for (const cmd of g.items) out.push({ kind: "item", cmd, i: i++ })
    }
    return out
  }, [commands, recent, query, t])

  const total = rows.reduce((n, r) => n + (r.kind === "item" ? 1 : 0), 0)
  // 不用 effect 重置下标：过滤结果变化时在渲染期夹取即可（避免级联渲染）
  const active = Math.min(idx, Math.max(0, total - 1))

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(".etd-cmdk-item.on")
    el?.scrollIntoView({ block: "nearest" })
  }, [active])

  const pick = (cmd: Command | undefined) => {
    if (!cmd) return
    onRun?.(cmd.id)
    onClose()
    cmd.run()
  }

  return (
    <div className="etd-cmdk" onClick={onClose}>
      <div className="etd-cmdk-card" onClick={(e) => e.stopPropagation()}>
        <input
          autoFocus
          value={q}
          placeholder={t("command.placeholder")}
          onChange={(e) => { setQ(e.target.value); setIdx(0) }}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose()
            if (e.key === "ArrowDown") {
              e.preventDefault()
              setIdx((i) => Math.min(total - 1, i + 1))
            }
            if (e.key === "ArrowUp") {
              e.preventDefault()
              setIdx((i) => Math.max(0, i - 1))
            }
            if (e.key === "Enter") {
              e.preventDefault()
              const hit = rows.find((r) => r.kind === "item" && r.i === active)
              pick(hit && hit.kind === "item" ? hit.cmd : undefined)
            }
          }}
        />
        <div className="etd-cmdk-list" ref={listRef}>
          {rows.map((r, n) =>
            r.kind === "head" ? (
              <div key={"h" + n} className="etd-cmdk-head">{r.label}</div>
            ) : (
              <div
                key={r.cmd.id + "-" + r.i}
                className={"etd-cmdk-item" + (r.i === active ? " on" : "")}
                onMouseEnter={() => setIdx(r.i)}
                onClick={() => pick(r.cmd)}
              >
                <span>{r.cmd.label}</span>
                {r.cmd.hint && <span className="hint">{r.cmd.hint}</span>}
                <span className="cat">{r.cmd.cat}</span>
              </div>
            ),
          )}
          {!total && <div className="etd-cmdk-none">{t("command.empty")}</div>}
        </div>
      </div>
    </div>
  )
}
