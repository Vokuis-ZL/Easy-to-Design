import type { CanvasComp, Doc, Page } from "../types"

export interface PageDiff {
  pageId: string
  pageName: string
  status: "added" | "removed" | "changed" | "same"
  added: string[]
  removed: string[]
  changed: string[]
}

export interface DocDiff {
  pagesAdded: number
  pagesRemoved: number
  pagesChanged: number
  compsAdded: number
  compsRemoved: number
  compsChanged: number
  details: PageDiff[]
}

const label = (c: CanvasComp) => (c.text ? c.kind + "「" + c.text + "」" : c.kind)

function compChanged(a: CanvasComp, b: CanvasComp): boolean {
  return (
    a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h ||
    a.text !== b.text || a.variant !== b.variant || a.anim !== b.anim ||
    a.link !== b.link || a.radius !== b.radius || a.note !== b.note ||
    a.icon !== b.icon || a.src !== b.src || !!a.hidden !== !!b.hidden || a.locked !== b.locked
  )
}

function pageChanged(a: Page, b: Page): boolean {
  return a.name !== b.name || a.bg !== b.bg || a.w !== b.w || a.h !== b.h || a.x !== b.x || a.y !== b.y
}

/** 结构化 diff：以组件 id 为身份，报告新增 / 删除 / 修改 */
export function diffDocs(a: Doc, b: Doc): DocDiff {
  const out: DocDiff = { pagesAdded: 0, pagesRemoved: 0, pagesChanged: 0, compsAdded: 0, compsRemoved: 0, compsChanged: 0, details: [] }
  const aPages = new Map(a.pages.map((p) => [p.id, p]))
  const bPages = new Map(b.pages.map((p) => [p.id, p]))

  for (const p of b.pages) {
    const prev = aPages.get(p.id)
    if (!prev) {
      out.pagesAdded++
      out.details.push({ pageId: p.id, pageName: p.name, status: "added", added: p.comps.map(label), removed: [], changed: [] })
      out.compsAdded += p.comps.length
      continue
    }
    const prevComps = new Map(prev.comps.map((c) => [c.id, c]))
    const nextComps = new Map(p.comps.map((c) => [c.id, c]))
    const added: string[] = []
    const removed: string[] = []
    const changed: string[] = []
    for (const c of p.comps) {
      const was = prevComps.get(c.id)
      if (!was) added.push(label(c))
      else if (compChanged(was, c)) changed.push(label(c))
    }
    for (const c of prev.comps) if (!nextComps.has(c.id)) removed.push(label(c))
    const pc = pageChanged(prev, p)
    if (added.length || removed.length || changed.length || pc) {
      out.pagesChanged++
      out.details.push({ pageId: p.id, pageName: p.name, status: "changed", added, removed, changed })
      out.compsAdded += added.length
      out.compsRemoved += removed.length
      out.compsChanged += changed.length
    }
  }
  for (const p of a.pages) {
    if (!bPages.has(p.id)) {
      out.pagesRemoved++
      out.details.push({ pageId: p.id, pageName: p.name, status: "removed", added: [], removed: p.comps.map(label), changed: [] })
      out.compsRemoved += p.comps.length
    }
  }
  return out
}

export function diffSummary(d: DocDiff): string {
  const parts: string[] = []
  if (d.pagesAdded) parts.push("+" + d.pagesAdded + " 页")
  if (d.pagesRemoved) parts.push("-" + d.pagesRemoved + " 页")
  if (d.compsAdded) parts.push("+" + d.compsAdded + " 组件")
  if (d.compsRemoved) parts.push("-" + d.compsRemoved + " 组件")
  if (d.compsChanged) parts.push("~" + d.compsChanged + " 组件")
  return parts.length ? parts.join(" · ") : "无差异"
}
