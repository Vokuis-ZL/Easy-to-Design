import type { CanvasComp, Doc, Page, PartKind } from "../types"
import { PARTS, uid } from "../data"
import { DEF_M3, mkPage, seed } from "../store/persist"
import { PHONE_H, PHONE_W } from "../material"

export function comp(kind: PartKind, patch: Partial<CanvasComp> = {}): CanvasComp {
  const preset = PARTS.find((p) => p.kind === kind)
  return {
    id: "c" + uid(),
    kind,
    x: 16,
    y: 16,
    w: preset ? preset.w : 160,
    h: preset ? preset.h : 52,
    text: preset ? preset.text : kind,
    icon: "",
    src: "",
    variant: "filled",
    anim: "none",
    duration: 600,
    delay: 0,
    loop: false,
    radius: 16,
    link: "",
    back: false,
    gid: "",
    locked: false,
    note: "",
    on: true,
    htmlId: "",
    htmlCode: "",
    ...patch,
  }
}

export function page(patch: Partial<Page> = {}): Page {
  return { ...mkPage("p1", "首页", 0), ...patch }
}

export function doc(patch: Partial<Doc> = {}): Doc {
  return { ...seed(), m3: { ...DEF_M3 }, ...patch }
}

export function fullPage(): Page {
  const comps: CanvasComp[] = []
  let y = 0
  PARTS.forEach((p, i) => {
    comps.push(
      comp(p.kind, {
        id: "c" + i,
        x: (i % 2) * (PHONE_W / 2),
        y,
        w: Math.min(p.w, PHONE_W / 2 - 8),
        h: p.h,
      }),
    )
    if (i % 2 === 1) y += p.h + 8
  })
  return page({ comps, w: PHONE_W, h: Math.max(PHONE_H, y + 40) })
}
