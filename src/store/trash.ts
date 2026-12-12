import type { CanvasComp, Doc, Page } from "../types"
import type { StorageLike } from "./persist"
import { TRASHK } from "./persist"

/**
 * 回收站：全局一份，写在独立的 localStorage 键里。
 *
 * 刻意**不进 Doc** —— Doc 会进 .json 工程文件、分享链接、IR 导出与自检 lint，
 * 把「垃圾」塞进去会一路污染这些路径。回收站是工作台级暂存，不是工程数据。
 */

/** 常量的家搬去了 `persist.ts`（那边有一张「键 → 工程文件」的表要用它），这里只做转出。 */
export { TRASHK }
/** 上限：超限丢最旧。localStorage 配额有限，50 条足够覆盖误删场景 */
export const TRASH_MAX = 50

export interface TrashCompEntry {
  type: "comp"
  id: string
  at: number
  /** 原页面 id + 名称（名称只用于展示，页面被删也不影响恢复） */
  pageId: string
  pageName: string
  /** 一次删除的一组组件（可能是多选） */
  comps: CanvasComp[]
  label: string
}

export interface TrashPageEntry {
  type: "page"
  id: string
  at: number
  /** 整屏快照 */
  page: Page
  /** 原插入位置，用于恢复到大致原位 */
  index: number
  label: string
}

export type TrashEntry = TrashCompEntry | TrashPageEntry

/** 组件是否结构完整：坏数据不该进回收站占位 */
function validComp(c: unknown): c is CanvasComp {
  if (!c || typeof c !== "object") return false
  const x = c as Record<string, unknown>
  return (
    typeof x.id === "string" &&
    typeof x.kind === "string" &&
    Number.isFinite(x.x) &&
    Number.isFinite(x.y) &&
    Number.isFinite(x.w) &&
    Number.isFinite(x.h)
  )
}

function validPage(p: unknown): p is Page {
  if (!p || typeof p !== "object") return false
  const x = p as Record<string, unknown>
  return (
    typeof x.id === "string" &&
    Number.isFinite(x.w) &&
    Number.isFinite(x.h) &&
    Array.isArray(x.comps) &&
    x.comps.every(validComp)
  )
}

/** 从 localStorage 读回；坏数据整条丢弃，绝不让一条脏记录把面板打崩 */
export function parseTrash(raw: string | null): TrashEntry[] {
  if (!raw) return []
  let v: unknown
  try {
    v = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(v)) return []
  const out: TrashEntry[] = []
  for (const it of v) {
    if (!it || typeof it !== "object") continue
    const e = it as Record<string, unknown>
    const at = Number.isFinite(e.at) ? Number(e.at) : 0
    if (e.type === "comp" && typeof e.id === "string" && Array.isArray(e.comps) && e.comps.every(validComp)) {
      out.push({
        type: "comp",
        id: e.id,
        at,
        pageId: typeof e.pageId === "string" ? e.pageId : "",
        pageName: typeof e.pageName === "string" ? e.pageName : "",
        comps: e.comps as CanvasComp[],
        label: typeof e.label === "string" ? e.label : "",
      })
    } else if (e.type === "page" && typeof e.id === "string" && validPage(e.page)) {
      out.push({
        type: "page",
        id: e.id,
        at,
        page: e.page,
        index: Number.isFinite(e.index) ? Number(e.index) : 0,
        label: typeof e.label === "string" ? e.label : "",
      })
    }
  }
  return out
}

export function serializeTrash(list: TrashEntry[]): string {
  return JSON.stringify(list.slice(0, TRASH_MAX))
}

export function loadTrashFrom(st: StorageLike): TrashEntry[] {
  return parseTrash(st.getItem(TRASHK))
}

export function saveTrashTo(st: StorageLike, list: TrashEntry[]): boolean {
  try {
    st.setItem(TRASHK, serializeTrash(list))
    return true
  } catch {
    return false
  }
}

/** 新条目置顶，超出上限丢最旧 */
export function pushTrash(list: TrashEntry[], entry: TrashEntry, max = TRASH_MAX): TrashEntry[] {
  return [entry, ...list].slice(0, max)
}

/**
 * 恢复到文档：返回新 Doc 与被恢复的组件 id（供 UI 选中高亮）。
 * 组件原页面已不存在时回落到活动页 —— 垃圾里的东西比它原来的家更重要。
 */
export function restoreInto(doc: Doc, entry: TrashEntry, uid: () => string): { doc: Doc; selected: string[] } | null {
  if (entry.type === "comp") {
    if (!entry.comps.length) return null
    // 同一个 id 只可能在文档里存在一份：已经被撤销恢复回去的，跳过，
    // 否则会出现「返回成功但什么也没恢复」的假恢复
    const taken = new Set<string>()
    for (const p of doc.pages) for (const c of p.comps) taken.add(c.id)
    const comps = entry.comps.filter((c) => !taken.has(c.id))
    if (!comps.length) return null
    // 原页面已经没了就回落到活动屏 —— 垃圾里的东西比它原来的家更重要
    const target = doc.pages.some((p) => p.id === entry.pageId) ? entry.pageId : doc.activePage
    const pages = doc.pages.map((p) => (p.id === target ? { ...p, comps: [...p.comps, ...comps] } : p))
    return { doc: { ...doc, pages, selected: comps[0].id }, selected: comps.map((c) => c.id) }
  }
  if (!validPage(entry.page)) return null
  const at = Math.max(0, Math.min(entry.index, doc.pages.length))
  if (doc.pages.some((p) => p.id === entry.page.id)) {
    // 同 id 页面还在（用户撤销过了）→ 换个新 id 恢复，内容不丢
    const p = placeRestoredPage({ ...entry.page, id: "page" + uid() }, doc.pages)
    const pages = [...doc.pages.slice(0, at), p, ...doc.pages.slice(at)]
    return { doc: { ...doc, pages, selected: "" }, selected: [] }
  }
  const p = placeRestoredPage(entry.page, doc.pages)
  const pages = [...doc.pages.slice(0, at), p, ...doc.pages.slice(at)]
  return { doc: { ...doc, pages, selected: "" }, selected: [] }
}

/** 恢复整屏时与现有页之间的横向间距，与 `device.PAGE_GAP` 同一个值 */
const RESTORE_GAP = 160

/**
 * 整屏恢复的**落点**。
 *
 * 原来直接用 `entry.page` 的原始 x/y —— 那是**删除那一刻**的位置。
 * 删掉之后用户把别的屏拖来拖去，恢复的那一屏就可能**压在别人身上**：
 * 两块屏重叠、画框互相穿插，用户以为恢复坏了。
 *
 * 规则：**位置空着就尊重原落点**（用户删之前可能特意摆好了位置），
 * **撞上了才挪到最右边**。无条件重排会毁掉那些「我就是要放这儿」的意图。
 *
 * 纯函数，便于单测（`trash.test.ts`）。
 */
export function placeRestoredPage(p: Page, others: readonly Page[]): Page {
  const hit = (q: Page) =>
    p.x < q.x + q.w && p.x + p.w > q.x && p.y < q.y + q.h && p.y + p.h > q.y
  if (!others.some(hit)) return p
  const maxR = others.reduce((m, q) => Math.max(m, q.x + q.w), 0)
  return { ...p, x: maxR + RESTORE_GAP, y: others[0]?.y ?? p.y }
}