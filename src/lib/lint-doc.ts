import type { Doc } from "../types"
import type { LintDoc, LintNode } from "./lint"

/** Doc ⇄ LintDoc 互转：把画布文档投影成自检规则可消费的扁平结构，并可回写修复结果 */

export function docToLint(doc: Doc): LintDoc {
  return {
    screens: doc.pages.map((p) => ({
      id: p.id,
      name: p.name,
      w: p.w,
      h: p.h,
      nodes: p.comps
        .filter((c) => !c.hidden)
        .map((c) => ({
          id: c.id,
          kind: c.kind,
          label: c.text,
          x: c.x,
          y: c.y,
          w: c.w,
          h: c.h,
          linkTo: c.link || undefined,
          locked: c.locked,
          group: c.gid || undefined,
        })),
    })),
  }
}

export function lintDocToDoc(doc: Doc, ld: LintDoc): Doc {
  const byId = new Map<string, LintNode>()
  for (const s of ld.screens) for (const n of s.nodes) byId.set(n.id, n)
  return {
    ...doc,
    pages: doc.pages.map((p) => ({
      ...p,
      comps: p.comps.map((c) => {
        const n = byId.get(c.id)
        if (!n) return c
        return {
          ...c,
          x: Math.round(n.x),
          y: Math.round(n.y),
          w: Math.max(8, Math.round(n.w)),
          h: Math.max(8, Math.round(n.h)),
          link: n.linkTo !== undefined ? n.linkTo : c.link,
        }
      }),
    })),
  }
}
