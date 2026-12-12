import type { CanvasComp, Doc } from "../types"

/**
 * 画布动效的信号总线（M8 插入 / M9 删除 / M10 撤销高亮）。
 *
 * 为什么要有它：这三件事都发生在 **store**（`undo` / `redo` / `removeComp` / `addComp`），
 * 而动画必须由 **Canvas** 施加在具体元素上 —— 两者之间隔着若干层组件。
 * 走 React 状态往上抬会把 signal 塞进 `Doc`（那会污染工程文件、分享链接与导出），
 * 所以这里用一个**模块级**总线：store 喊一声，Canvas 订阅。
 * 与 `libview.ts` 的模块级浏览状态是同一类做法，理由也相同（纯 UI 瞬态，不该进 Doc）。
 *
 *  这里广播的是**瞬态 UI 信号**，不承载任何文档真相。
 *    丢一次信号最多是少播一次动画，绝不能让画布状态出错。
 */

export interface Ghost {
  /** 被删元素所在的屏；Canvas 要把它渲染到**那一屏**里，否则幽灵会跑到别的屏上 */
  pageId: string
  x: number
  y: number
  w: number
  h: number
}

interface Payload {
  /** 新出现的元素 → 播入场（M8） */
  enter: string[]
  /** 内容变了的元素 → 闪一次（M10） */
  flash: string[]
  /** 刚被删掉的元素（带最后的位置）→ 播退场幽灵（M9） */
  ghosts: Ghost[]
}

const EMPTY: Payload = { enter: [], flash: [], ghosts: [] }

/** 单次广播的元素上限：一次撤销改了 40 个元素时全屏乱闪比不闪更糟 */
const MAX = 12

const subs = new Set<(p: Payload) => void>()

function emit(p: Payload) {
  const capped: Payload = {
    enter: p.enter.slice(0, MAX),
    flash: p.flash.slice(0, MAX),
    ghosts: p.ghosts.slice(0, MAX),
  }
  if (!capped.enter.length && !capped.flash.length && !capped.ghosts.length) return
  for (const fn of subs) fn(capped)
}

export function onMotionFx(fn: (p: Payload) => void): () => void {
  subs.add(fn)
  return () => {
    subs.delete(fn)
  }
}

export const fxEnter = (ids: string[]) => emit({ ...EMPTY, enter: ids })
export const fxFlash = (ids: string[]) => emit({ ...EMPTY, flash: ids })
export const fxGhost = (ghosts: Ghost[]) => emit({ ...EMPTY, ghosts })
/** 一次广播三类信号（撤销/重做同时可能有新增、改动、消失）—— 合成一次，少一轮重渲染 */
export const fxEmit = (p: Payload) => emit(p)

/**
 * 撤销 / 重做后的差异：哪些元素是新出现的、哪些是内容变了的、哪些消失了。
 *
 * 判据用 `JSON.stringify` 逐元素比 —— 元素数量在单屏量级（几十个），
 * 一次字符串化完全可以接受，而且**不会漏字段**：新增任何 `CanvasComp` 字段都自动被覆盖。
 * 比手写"比较 x/y/w/h/text/…"的白名单安全得多（那种写法漏一个字段就是"改了但不闪"）。
 */
export function diffDoc(prev: Doc, next: Doc): Payload {
  const before = new Map<string, { c: CanvasComp; pageId: string }>()
  for (const p of prev.pages) for (const c of p.comps) before.set(c.id, { c, pageId: p.id })

  const enter: string[] = []
  const flash: string[] = []
  const seen = new Set<string>()
  for (const p of next.pages) {
    for (const c of p.comps) {
      seen.add(c.id)
      const b = before.get(c.id)
      if (!b) enter.push(c.id)
      else if (JSON.stringify(b.c) !== JSON.stringify(c)) flash.push(c.id)
    }
  }
  const ghosts: Ghost[] = []
  for (const [id, b] of before) {
    if (seen.has(id)) continue
    ghosts.push({ pageId: b.pageId, x: b.c.x, y: b.c.y, w: b.c.w, h: b.c.h })
  }
  return { enter, flash, ghosts }
}
