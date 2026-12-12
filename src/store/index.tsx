import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { ReactNode } from "react"
import type { CanvasComp, Doc, DragPayload, M3Theme, Page, PartKind, ThemeKey } from "../types"
import { StoreContext } from "./context"
import type { Store, TrashFly } from "./types"
import { TRASH_MAX, loadTrashFrom, pushTrash, restoreInto, saveTrashTo, type TrashEntry } from "./trash"
import { PARTS, uid } from "../data"
import { DESKTOP_H, DESKTOP_W, GAP, JOIN_GAP_X, JOIN_GAP_Y, PHONE_H, PHONE_W, famOf, snapBox } from "../material"
import { diffDoc, fxEmit, fxEnter, fxGhost } from "../lib/motion-fx"
import { useG11n } from "../components/g11n-context"
import {
  DEFAULT_VIEW,
  KEY,
  SNAPK,
  UIK,
  carryPage,
  resizePageH,
  clone,
  loadFrom,
  loadSnapsFrom,
  loadViewFrom,
  mkComp,
  mkPage,
  pushSnap,  routed,  safeSet,
  trimPast,
  type Snap,
  type StorageLike,
  type View,
} from "./persist"
import { BRANDS } from "../brands"
import { deviceSize, resizePages, type FitMode } from "../lib/device"

export type { Store } from "./types"

const SNAP_MAX = 20

const rawLs: StorageLike = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  setItem: (k, v) => localStorage.setItem(k, v),
}

/**
 *  每一次调用都重新包一层是**刻意的**，不是每次渲染都新建对象那种无意义的开销。
 * `routed` 内部读的是 `persist.ts` 的模块级 `scope`，只有它变了路由才变；
 * 包在模块级反而会把作用域**冻在第一次求值的那一刻**（那时还没打开任何项目）。
 */
function ls(): StorageLike {
  return routed(rawLs)
}


export function StoreProvider({ children }: { children: ReactNode }) {
  const { t: tr } = useG11n()
  const dflt = useCallback(
    (kind: PartKind): string | undefined => {
      const key = "sample." + kind
      const v = tr(key)
      return v === key ? undefined : v
    },
    [tr],
  )
  const [doc, setDoc] = useState<Doc>(() => loadFrom(ls()))
  const [snaps, setSnaps] = useState<Snap[]>(() => loadSnapsFrom(ls()))
  const [, bump] = useState(0)
  const [depth, setDepth] = useState({ past: 0, future: 0 })
  const [drag, setDragState] = useState<DragPayload | null>(null)
  const [dragPos, setDragPosState] = useState({ x: 0, y: 0 })
  const [lib, setLibState] = useState(false)
  const [multi, setMulti] = useState<string[]>([])
  const [view, setViewState] = useState<View>(() => loadViewFrom(ls(), DEFAULT_VIEW))
  const [clipboardCount, setClipboardCount] = useState(0)
  const [saveErr, setSaveErr] = useState(false)
  const [trash, setTrash] = useState<TrashEntry[]>(() => loadTrashFrom(ls()))
  const [trashOpen, setTrashOpen] = useState(false)
  const [trashHot, setTrashHot] = useState(false)
  const [flyTrash, setFlyTrash] = useState<TrashFly | null>(null)
  const past = useRef<Doc[]>([])
  const future = useRef<Doc[]>([])
  const lastKey = useRef("")
  const lastTime = useRef(0)
  const lastSnapKey = useRef("")
  const lastSnapTime = useRef(0)
  const clip = useRef<CanvasComp[]>([])
  const pasteSeq = useRef(0)
  const writeErr = useRef({ doc: false, view: false, snaps: false })

  /** 只有失败态翻转时才 setState，连续失败不会反复触发渲染 */
  const reportWrite = useCallback((part: "doc" | "view" | "snaps", ok: boolean) => {
    writeErr.current[part] = !ok
    const err = writeErr.current.doc || writeErr.current.view || writeErr.current.snaps
    setSaveErr((prev) => (prev === err ? prev : err))
  }, [])

  useEffect(() => {
    const ok = safeSet(ls(), KEY, JSON.stringify(doc))
    // 微任务里上报：避开 react-hooks/set-state-in-effect（同步 setState 会级联渲染）
    queueMicrotask(() => reportWrite("doc", ok))
  }, [doc, reportWrite])
  useEffect(() => {
    const ok = safeSet(ls(), UIK, JSON.stringify(view))
    queueMicrotask(() => reportWrite("view", ok))
  }, [view, reportWrite])
  useEffect(() => {
    const ok = safeSet(ls(), SNAPK, JSON.stringify(snaps))
    queueMicrotask(() => reportWrite("snaps", ok))
  }, [snaps, reportWrite])
  useEffect(() => {
    saveTrashTo(ls(), trash)
  }, [trash])

  const active = doc.pages.find((p) => p.id === doc.activePage) || doc.pages[0]

  /**
   * 换工程：**整份载入**，而不是 `commit`。
   *
   *  为什么不能用 `commit` / `setDoc`：那两条都往撤销栈里塞一份当前文档。
   * 于是「切到 B 项目」之后按 Ctrl+Z 会把**上一个工程的画面**撤销出来 ——
   * 用户看到的是「我没开过 A 项目，为什么它在撤销栈里」。
   * 工程之间是**换文档**不是**改文档**，撤销栈必须一起清空。
   *
   * 其余状态（多选、剪贴板、拖拽、回收站浮层）同样清：它们全都指向旧文档的
   * 组件 id，留着就是悬空引用 —— 点一下就报「找不到组件」。
   */
  const loadProject = useCallback((next: { doc: Doc; view?: Partial<View>; snaps?: Snap[]; trash?: TrashEntry[] }) => {
    past.current = []
    future.current = []
    lastKey.current = ""
    lastSnapKey.current = ""
    clip.current = []
    pasteSeq.current = 0
    setDepth({ past: 0, future: 0 })
    setDoc(next.doc)
    if (next.view) setViewState({ ...DEFAULT_VIEW, ...next.view })
    if (next.snaps) setSnaps(next.snaps)
    if (next.trash) setTrash(next.trash)
    setMulti([])
    setDoc((d) => (d.selected ? { ...d, selected: "" } : d))
    setDragState(null)
    setClipboardCount(0)
    bump((v) => v + 1)
  }, [])

  const value = useMemo<Store>(() => {
    const syncDepth = () => setDepth({ past: past.current.length, future: future.current.length })
    const snap = (key?: string) => {
      const now = Date.now()
      if (key && key === lastKey.current && now - lastTime.current < 800) return
      past.current.push(clone(doc))
      trimPast(past.current)
      future.current = []
      lastKey.current = key || ""
      lastTime.current = now
      syncDepth()
      bump((v) => v + 1)
    }
    const addAutoSnap = (label: string, list: Snap[]) => {
      // 与 snap() 同款 800ms 同 key 合并节流，但用独立计时器互不干扰：
      // 宽/高输入框逐键触发时只落一条「改屏前」自动检查点
      const now = Date.now()
      if (label === lastSnapKey.current && now - lastSnapTime.current < 800) return list
      lastSnapKey.current = label
      lastSnapTime.current = now
      return pushSnap(list, { id: "s" + uid(), time: now, label, auto: true, doc: clone(doc) }, SNAP_MAX)
    }
    /** 单元素入场（M8）。diff 那条路径走 fxEmit，这条走单发。 */
    const fxEnterOne = (id: string) => fxEnter([id])
    const patchActive = (fn: (p: Page) => Page) =>
      setDoc({ ...doc, pages: doc.pages.map((p) => (p.id === doc.activePage ? fn(p) : p)) })
    return {
      doc,
      view,
      active,
      multi,
      snaps,
      loadProject,
      drag,
      dragPos,
      lib,
      clipboardCount,
      saveErr,
      canUndo: depth.past > 0,
      canRedo: depth.future > 0,
      setView: (v: Partial<View>) => setViewState((s) => ({ ...s, ...v })),
      undo: () => {
        const p = past.current.pop()
        if (!p) return
        /* M10/M8/M9：撤销之后**必须告诉用户"退到哪了"** —— 这是这套动效里价值最高的一条。
           差异在 store 里算（这里同时握着 before 与 after 两份文档），
           由 Canvas 订阅后施加到具体元素上（信号总线见 lib/motion-fx.ts）。 */
        fxEmit(diffDoc(doc, p))
        future.current.push(clone(doc))
        lastKey.current = ""
        setMulti([])
        setDoc({ ...p, selected: "" })
        syncDepth()
        bump((v) => v + 1)
      },
      redo: () => {
        const f = future.current.pop()
        if (!f) return
        fxEmit(diffDoc(doc, f))
        past.current.push(clone(doc))
        lastKey.current = ""
        setMulti([])
        setDoc({ ...f, selected: "" })
        syncDepth()
        bump((v) => v + 1)
      },
      begin: (key?: string) => snap(key),
      commit: (next: Doc) => setDoc(next),
      setDoc: (next: Doc) => setDoc(next),
      addPage: () => {
        snap()
        const id = "page" + uid()
        const maxR = Math.max(...doc.pages.map((p) => p.x + p.w))
        const np = { ...mkPage(id, "页面" + (doc.pages.length + 1), maxR + 160) }
        setMulti([])
        setDoc({ ...doc, pages: [...doc.pages, np], activePage: id, selected: "" })
      },
      removePage: (id: string) => {
        if (doc.pages.length <= 1) return
        snap()
        const pages = doc.pages.filter((p) => p.id !== id)
        setMulti([])
        // 删的是当前页才回落首页，删其它页保持在当前页
        const activePage = pages.some((p) => p.id === doc.activePage) ? doc.activePage : pages[0].id
        setDoc({ ...doc, pages, activePage, selected: "" })
      },
      switchPage: (id: string) => {
        setMulti([])
        setDoc({ ...doc, activePage: id, selected: "" })
      },
      setFramePreset: (desktop: boolean) => {
        snap("frame")
        setSnaps((list) => addAutoSnap("改屏前", list))
        const w = desktop ? DESKTOP_W : PHONE_W
        const h = desktop ? DESKTOP_H : PHONE_H
        const pages = doc.pages.map((p) => (p.id === doc.activePage ? carryPage(p, w, h) : p))
        setDoc({ ...doc, pages })
      },
      /**
       * 用户拉伸页高。
       *
       * 只改 `h`、组件原地不动 —— 纯逻辑与地板规则见 `persist.ts` 的 `resizePageH`。
       * 刻意**不走** `carryPage`：那个是「换屏迁移」，会把 navbar 变侧栏、
       * FAB 贴右下、dialog 重新居中，与「下面多一块空间」的语义正好相反。
       */
      setPageH: (h: number) => {
        const t = doc.pages.find((p) => p.id === doc.activePage)
        if (!t) return
        const next = resizePageH(t, h)
        if (next.h === t.h) return
        snap("page-h")
        setSnaps((list) => addAutoSnap("改页高前", list))
        setDoc({ ...doc, pages: doc.pages.map((p) => (p.id === t.id ? next : p)) })
      },
      setFrameSize: (w: number, h: number) => {
        snap("frame")
        setSnaps((list) => addAutoSnap("改屏前", list))
        const pages = doc.pages.map((p) => (p.id === doc.activePage ? carryPage(p, w, h) : p))
        setDoc({ ...doc, pages })
      },
      addComp: (kind: PartKind, x: number, y: number, img?: string) => {
        snap()
        const nc = mkComp(kind, x, y, img || "", dflt(kind))
        fxEnterOne(nc.id)
        setMulti([])
        setDoc({
          ...doc,
          pages: doc.pages.map((p) => (p.id === doc.activePage ? { ...p, comps: [...p.comps, nc] } : p)),
          selected: nc.id,
        })
      },
      addHtml: (kind: "html" | "licon", htmlId: string, name: string, x: number, y: number, w: number, h: number, code?: string) => {
        snap()
        const nc = mkComp(kind, Math.max(0, Math.round(x)), Math.max(0, Math.round(y)), "")
        nc.w = Math.max(24, Math.round(w))
        nc.h = Math.max(16, Math.round(h))
        nc.htmlId = htmlId
        nc.text = name.slice(0, 40)
        if (code) nc.htmlCode = code
        fxEnterOne(nc.id)
        setMulti([])
        setDoc({
          ...doc,
          pages: doc.pages.map((p) => (p.id === doc.activePage ? { ...p, comps: [...p.comps, nc] } : p)),
          selected: nc.id,
        })
      },
      addMany: (items: { kind: PartKind; x: number; y: number; w?: number; h?: number; text?: string; note?: string }[]) => {
        snap("ai")
        const p = active
        const valid = new Set(PARTS.map((q) => q.kind))
        const ncs = items
          .filter((it) => valid.has(it.kind))
          .slice(0, 30)
          .map((it) => {
            const nc = mkComp(
              it.kind,
              Math.max(0, Math.min(Math.round(it.x), Math.max(0, p.w - 40))),
              Math.max(0, Math.min(Math.round(it.y), Math.max(0, p.h - 40))),
              "",
              dflt(it.kind),
            )
            if (it.w) nc.w = Math.max(24, Math.min(Math.round(it.w), p.w))
            if (it.h) nc.h = Math.max(16, Math.min(Math.round(it.h), p.h))
            if (it.text) nc.text = String(it.text).slice(0, 40)
            if (it.note) nc.note = String(it.note).slice(0, 120)
            return nc
          })
        if (!ncs.length) return
        setMulti([])
        setDoc({
          ...doc,
          pages: doc.pages.map((q) => (q.id === doc.activePage ? { ...q, comps: [...q.comps, ...ncs] } : q)),
          selected: ncs[0].id,
        })
      },
      applyTemplate: (name: string, bg: string, items: { kind: PartKind; x: number; y: number; w?: number; h?: number; text?: string; note?: string; style?: string }[]) => {
        snap()
        const id = "page" + uid()
        const maxR = doc.pages.length ? Math.max(...doc.pages.map((p) => p.x + p.w)) : 0
        const valid = new Set(PARTS.map((q) => q.kind))
        const comps = items
          .filter((it) => valid.has(it.kind))
          .map((it) => {
            const nc = mkComp(it.kind, it.x, it.y, "", dflt(it.kind))
            if (it.w) nc.w = Math.round(it.w)
            if (it.h) nc.h = Math.round(it.h)
            if (it.text !== undefined) nc.text = String(it.text).slice(0, 60)
            if (it.note) nc.note = String(it.note).slice(0, 120)
            if (it.style) nc.style = String(it.style).slice(0, 40)
            return nc
          })
        const np: Page = { ...mkPage(id, name, maxR + 160), bg, comps }
        setMulti([])
        setDoc({ ...doc, pages: [...doc.pages, np], activePage: id, selected: "" })
      },
      applyBrand: (b: { primary: string; bg: string; ink: string; radius: number; font: string }) => {
        snap("brand")
        setDoc({ ...doc, m3: { ...doc.m3, brand: { ...b } } })
      },
      /** 品牌页面模板：一次动作里既写令牌又铺版式。语义 = 新增一块新屏并切过去，不清空当前屏。 */
      applyBrandTemplate: (tpl: {
        brandId: string;
        name: string;
        w: number;
        h: number;
        bg: string;
        items: { kind: PartKind; x: number; y: number; w?: number; h?: number; text?: string; note?: string; style?: string }[];
      }) => {
        snap("brandtpl")
        const id = "page" + uid()
        const maxR = doc.pages.length ? Math.max(...doc.pages.map((p) => p.x + p.w)) : 0
        const valid = new Set(PARTS.map((q) => q.kind))
        const comps = tpl.items
          .filter((it) => valid.has(it.kind))
          .map((it) => {
            const nc = mkComp(it.kind, it.x, it.y, "", dflt(it.kind))
            if (it.w) nc.w = Math.round(it.w)
            if (it.h) nc.h = Math.round(it.h)
            if (it.text !== undefined) nc.text = String(it.text).slice(0, 60)
            if (it.note) nc.note = String(it.note).slice(0, 120)
            if (it.style) nc.style = String(it.style).slice(0, 40)
            return nc
          })
        const np: Page = { ...mkPage(id, tpl.name, maxR + 160), w: tpl.w, h: tpl.h, bg: tpl.bg, comps }
        const brand = BRANDS.find((b) => b.id === tpl.brandId)
        setMulti([])
        setDoc({
          ...doc,
          m3: brand ? { ...doc.m3, brand: { ...brand } } : doc.m3,
          pages: [...doc.pages, np],
          activePage: id,
          selected: "",
        })
      },
      applyBgFx: (bg: string, size: string, cls: string) => {
        snap("bgfx")
        patchActive((p) => ({ ...p, bg, bgSize: size, bgCls: cls }))
      },
      updateComp: (id: string, patch: Partial<CanvasComp>, key?: string) => {
        snap(key)
        setDoc({
          ...doc,
          pages: doc.pages.map((p) => ({ ...p, comps: p.comps.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
        })
      },
      removeComp: (id: string) => {
        snap()
        /* M9：把"被删掉的那一块"的最后位置报出去，交给 Canvas 播退场。
           元素的 DOM 已经没了，CSS 本身无法给它做动画 —— 必须由这一层记住几何。 */
        const host = doc.pages.find((pg) => pg.comps.some((c) => c.id === id))
        const gone = host?.comps.find((c) => c.id === id)
        if (host && gone) fxGhost([{ pageId: host.id, x: gone.x, y: gone.y, w: gone.w, h: gone.h }])
        setMulti([])
        setDoc({
          ...doc,
          pages: doc.pages.map((p) => ({ ...p, comps: p.comps.filter((c) => c.id !== id) })),
          selected: "",
        })
      },
      select: (id: string, add?: boolean) => {
        if (add && id) {
          setMulti((m) => (m.includes(id) ? m : [...m, id]))
          setDoc({ ...doc, selected: id })
          return
        }
        setMulti([])
        //  跨页选中：画布把所有页面**横向并排**展示，很容易点到非活动页上的组件。
        // 若这里只写 `selected` 而不切页，检查器会在活动页里 `find(id)` 落空
        // → 面板永久显示「点击画布中组件进行设置」，而画布上那个组件仍是选中态。
        // 用户看到的是「我明明点中了，右边却说什么也没选」。
        // 修法：定位组件在哪一页，顺带把活动页切过去 —— 点哪个就编辑哪个。
        if (id) {
          const home = doc.pages.find((p) => p.comps.some((c) => c.id === id))
          if (home && home.id !== doc.activePage) {
            setDoc({ ...doc, selected: id, activePage: home.id })
            return
          }
        }
        setDoc({ ...doc, selected: id })
      },
      setTheme: (t: ThemeKey) => {
        snap()
        setDoc({ ...doc, theme: t })
      },
      /**
       * 切设备 = 改 doc.device + 把每页的 w/h 真正改成目标尺寸（屏幕尺寸真相在每页自己身上）。
       * 组件按 mode 适配：scale（默认）等比缩放 / keep 组件不动 / clamp 只把越界组件拉回屏内。
       * begin() 先落一次撤销点，Ctrl+Z 一次回退整批；snap("device") 只是版本面板的命名快照。
       */
      setDevice: (id: string, mode: FitMode = "scale") => {
        const size = deviceSize(id)
        // 未知设备 id 不碰文档
        if (!size) return
        // 已经是这个设备、且每页都已是目标尺寸 → 什么都不做，不产生空撤销记录
        if (doc.device === id && doc.pages.every((p) => p.w === size.w && p.h === size.h)) return
        snap("device")
        setSnaps((list) => addAutoSnap("改屏前", list))
        setDoc({ ...doc, device: id, pages: resizePages(doc.pages, id, mode) })
      },
      setM3: (patch: Partial<M3Theme>) => {
        snap("m3")
        setDoc({ ...doc, m3: { ...doc.m3, ...patch } })
      },
      duplicate: (id: string) => {
        const src = active.comps.find((c) => c.id === id)
        if (!src) return
        snap()
        const nc = { ...src, id: "c" + uid(), x: src.x + 24, y: src.y + 24 }
        setDoc({
          ...doc,
          pages: doc.pages.map((p) => (p.id === doc.activePage ? { ...p, comps: [...p.comps, nc] } : p)),
          selected: nc.id,
        })
      },
      dropComp: (kind: PartKind, x: number, y: number, img?: string, pid?: string) => {
        snap()
        const p = (pid ? doc.pages.find((q) => q.id === pid) : undefined) || active
        const preset = PARTS.find((q) => q.kind === kind)
        const w0 = preset ? preset.w : 160
        const h0 = preset ? preset.h : 52
        let nx = Math.round(x)
        let ny = Math.round(y)
        let w = w0
        if (kind === "appbar" || (kind === "tabs" && ny < 200)) {
          nx = 0
          ny = kind === "tabs" && p.comps.some((c) => c.kind === "appbar") ? 88 : 0
          w = p.w
        } else if (kind === "navbar" && ny + h0 > p.h - 200) {
          nx = 0
          ny = p.h - h0
          w = p.w
        } else if (kind === "fab") {
          nx = nx + w0 / 2 < p.w / 2 ? 16 : p.w - 16 - w0
          ny = ny + h0 / 2 < p.h / 2 ? 16 : p.h - 16 - h0
        } else if (kind === "dialog" || kind === "fabmenu") {
          nx = Math.round((p.w - w0) / 2)
          ny = Math.round((p.h - h0) / 2)
        } else if (kind === "snack" || kind === "ftoolbar") {
          nx = Math.round((p.w - w0) / 2)
          ny = p.h - 16 - h0
        } else if (kind === "navrail" && nx < 160) {
          nx = 0
          ny = 0
        } else {
          const f = famOf(kind)
          if (f.fam) {
            for (const o of p.comps) {
              if (famOf(o.kind).fam !== f.fam || o.locked) continue
              if (f.axis === "x") {
                const overlap = Math.min(ny + h0, o.y + o.h) - Math.max(ny, o.y)
                const share = overlap / Math.min(h0, o.h)
                if (share >= 0.5) {
                  if (Math.abs(o.x - (nx + w)) <= JOIN_GAP_X + 4 && nx + w <= o.x + 4) {
                    nx = o.x - w - GAP
                    ny = o.y
                    break
                  }
                  if (Math.abs(nx - (o.x + o.w)) <= JOIN_GAP_X + 4 && nx >= o.x + o.w - 4) {
                    nx = o.x + o.w + GAP
                    ny = o.y
                    break
                  }
                }
              } else {
                const overlap = Math.min(nx + w, o.x + o.w) - Math.max(nx, o.x)
                const share = overlap / Math.min(w, o.w)
                if (share >= 0.5) {
                  if (Math.abs(o.y - (ny + h0)) <= JOIN_GAP_Y + 4 && ny + h0 <= o.y + 4) {
                    ny = o.y - h0 - GAP
                    nx = o.x
                    break
                  }
                  if (Math.abs(ny - (o.y + o.h)) <= JOIN_GAP_Y + 4 && ny >= o.y + o.h - 4) {
                    ny = o.y + o.h + GAP
                    nx = o.x
                    break
                  }
                }
              }
            }
          }
        }
        nx = Math.max(0, Math.min(nx, Math.max(0, p.w - w)))
        ny = Math.max(0, Math.min(ny, Math.max(0, p.h - h0)))
        const nc = mkComp(kind, nx, ny, img || "", dflt(kind))
        nc.w = w
        nc.x = nx
        nc.y = ny
        if (kind === "navrail" && nx === 0 && ny === 0) nc.h = p.h
        setMulti([])
        setDoc({
          ...doc,
          pages: doc.pages.map((q) => (q.id === p.id ? { ...q, comps: [...q.comps, nc] } : q)),
          activePage: p.id,
          selected: nc.id,
        })
      },
      fixLayout: () => {
        snap("fix")
        let n = 0
        const p = active
        const fixed = p.comps.map((c) => ({ ...c }))
        for (const c of fixed) {
          const ox = c.x
          const oy = c.y
          c.x = Math.max(0, Math.min(c.x, Math.max(0, p.w - c.w)))
          c.y = Math.max(0, Math.min(c.y, Math.max(0, p.h - c.h)))
          if (Math.abs(c.x) <= 6 && c.x !== 0) {
            c.x = 0
          }
          if (
            Math.abs(c.x + c.w - p.w) <= 6 &&
            c.x + c.w !== p.w &&
            (c.kind === "appbar" || c.kind === "navbar" || c.kind === "tabs")
          ) {
            c.x = p.w - c.w
          }
          // 每个组件最多计一次（上面两处吸附也由这里计入，避免双重累加）
          if (c.x !== ox || c.y !== oy) n++
        }
        for (const c of fixed) {
          for (const o of fixed) {
            if (o.id === c.id) continue
            if (Math.abs(o.x - c.x) <= 6 && o.x !== c.x) {
              o.x = c.x
              n++
            }
          }
        }
        const flow = [...fixed]
          .filter(
            (c) =>
              c.kind !== "appbar" &&
              c.kind !== "navbar" &&
              c.kind !== "navrail" &&
              c.kind !== "tabs" &&
              c.kind !== "ftoolbar" &&
              c.kind !== "fab" &&
              c.kind !== "extfab" &&
              c.kind !== "dialog" &&
              c.kind !== "fabmenu" &&
              c.kind !== "snack",
          )
          .sort((a, b) => a.y - b.y)
        for (let i = 0; i < flow.length; i++) {
          for (let j = i + 1; j < flow.length; j++) {
            const a = flow[i]
            const b = flow[j]
            const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
            const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
            if (ox > 8 && oy > 8) {
              b.y = a.y + a.h + 8
              if (b.y + b.h > p.h - 16) b.y = Math.max(16, p.h - 16 - b.h)
              n++
            }
          }
        }
        setDoc({ ...doc, pages: doc.pages.map((q) => (q.id === p.id ? { ...q, comps: fixed } : q)) })
        return n
      },
      snapshot: (label: string, auto?: boolean) => {
        setSnaps((list) => pushSnap(list, { id: "s" + uid(), time: Date.now(), label, auto: !!auto, doc: clone(doc) }, SNAP_MAX))
      },
      restoreSnap: (id: string) => {
        const s = snaps.find((x) => x.id === id)
        if (!s || !s.doc || typeof s.doc !== "object" || !Array.isArray(s.doc.pages)) return
        snap()
        setMulti([])
        setDoc({ ...s.doc, selected: "" })
      },
      delSnap: (id: string) => setSnaps((list) => list.filter((x) => x.id !== id)),
      setDrag: (d: DragPayload | null, x?: number, y?: number) => {
        setDragState(d)
        if (x !== undefined && y !== undefined) setDragPosState({ x, y })
      },
      setDragPos: (x: number, y: number) => setDragPosState({ x, y }),
      setLib: (v: boolean) => setLibState(v),
      nudge: (dx: number, dy: number) => {
        snap("nudge")
        const ids = new Set([doc.selected, ...multi].filter(Boolean))
        patchActive((p) => ({
          ...p,
          comps: p.comps.map((c) => (ids.has(c.id) ? { ...c, x: Math.round(c.x + dx), y: Math.round(c.y + dy) } : c)),
        }))
      },
      tidy: () => {
        snap("tidy")
        setSnaps((list) => addAutoSnap("整理前", list))
        const p = active
        const W = p.w
        const bars = p.comps.filter((c) => c.kind === "appbar" || c.kind === "navbar" || c.kind === "tabs")
        const rails = p.comps.filter((c) => c.kind === "navrail")
        const fabs = p.comps.filter((c) => c.kind === "fab" || c.kind === "extfab")
        const dialogs = p.comps.filter((c) => c.kind === "dialog" || c.kind === "fabmenu")
        const snacks = p.comps.filter((c) => c.kind === "snack" || c.kind === "ftoolbar")
        const rest = p.comps.filter(
          (c) => !bars.includes(c) && !rails.includes(c) && !fabs.includes(c) && !dialogs.includes(c) && !snacks.includes(c),
        )
        let top = 16
        let bottom = p.h - 16
        const next = new Map<string, CanvasComp>()
        for (const c of bars) {
          if (c.kind === "appbar" || c.kind === "tabs") {
            next.set(c.id, { ...c, x: 0, y: top, w: W })
            top += c.h + 16
          } else {
            next.set(c.id, { ...c, x: 0, y: bottom - c.h, w: W })
            bottom -= c.h + 16
          }
        }
        for (const c of fabs) next.set(c.id, { ...c, x: W - 16 - c.w, y: bottom - 16 - c.h })
        for (const c of rails) next.set(c.id, { ...c, x: 0, y: 0, h: p.h })
        for (const c of dialogs) next.set(c.id, { ...c, x: Math.round((W - c.w) / 2), y: Math.round((p.h - c.h) / 2) })
        for (const c of snacks) {
          next.set(c.id, { ...c, x: Math.round((W - c.w) / 2), y: bottom - 16 - c.h })
          bottom -= c.h + 16
        }
        const sorted = [...rest].sort((a, b) => a.y - b.y || a.x - b.x)
        let y = top
        let prevKind = ""
        for (const c of sorted) {
          const full = c.w >= W - 40
          const gap = prevKind === "text" || prevKind === "divider" || prevKind === "list" || c.kind === "list" ? 8 : 16
          y += gap
          let x = c.x
          let w = c.w
          if (full) {
            x = 16
            w = W - 32
          } else {
            x = Math.min(Math.max(16, x), W - 16 - c.w)
          }
          if (y + c.h > bottom - 16) {
            next.set(c.id, { ...c })
            continue
          }
          next.set(c.id, { ...c, x: Math.round(x), y: Math.round(y), w: Math.round(w) })
          y += c.h
          prevKind = c.kind
        }
        const comps = p.comps.map((c) => next.get(c.id) || c)
        setDoc({ ...doc, pages: doc.pages.map((q) => (q.id === p.id ? { ...q, comps } : q)) })
      },
      groupSel: () => {
        const ids = new Set([doc.selected, ...multi].filter(Boolean))
        if (ids.size < 2) return
        snap()
        const gid = "g" + uid()
        patchActive((p) => ({ ...p, comps: p.comps.map((c) => (ids.has(c.id) ? { ...c, gid } : c)) }))
      },
      ungroupSel: () => {
        snap()
        patchActive((p) => ({ ...p, comps: p.comps.map((c) => (c.id === doc.selected ? { ...c, gid: "" } : c)) }))
      },
      alignSel: (dir: string) => {
        const ids = [doc.selected, ...multi].filter(Boolean)
        if (!ids.length) return
        snap("align")
        const targets = active.comps.filter((c) => ids.includes(c.id))
        if (!targets.length) return
        const patch = new Map<string, Partial<CanvasComp>>()
        if (dir === "left") {
          const v = Math.min(...targets.map((c) => c.x))
          targets.forEach((c) => patch.set(c.id, { x: v }))
        }
        if (dir === "centerH") {
          const v = Math.round(targets.reduce((s, c) => s + c.x + c.w / 2, 0) / targets.length)
          targets.forEach((c) => patch.set(c.id, { x: Math.round(v - c.w / 2) }))
        }
        if (dir === "right") {
          const v = Math.max(...targets.map((c) => c.x + c.w))
          targets.forEach((c) => patch.set(c.id, { x: Math.round(v - c.w) }))
        }
        if (dir === "top") {
          const v = Math.min(...targets.map((c) => c.y))
          targets.forEach((c) => patch.set(c.id, { y: v }))
        }
        if (dir === "centerV") {
          const v = Math.round(targets.reduce((s, c) => s + c.y + c.h / 2, 0) / targets.length)
          targets.forEach((c) => patch.set(c.id, { y: Math.round(v - c.h / 2) }))
        }
        if (dir === "bottom") {
          const v = Math.max(...targets.map((c) => c.y + c.h))
          targets.forEach((c) => patch.set(c.id, { y: Math.round(v - c.h) }))
        }
        setDoc({
          ...doc,
          pages: doc.pages.map((p) =>
            p.id === doc.activePage ? { ...p, comps: p.comps.map((c) => (patch.has(c.id) ? { ...c, ...patch.get(c.id)! } : c)) } : p,
          ),
        })
      },
      lockSel: () => {
        if (!doc.selected) return
        snap()
        patchActive((p) => ({ ...p, comps: p.comps.map((c) => (c.id === doc.selected ? { ...c, locked: !c.locked } : c)) }))
      },
      copySel: () => {
        const ids = new Set([doc.selected, ...multi].filter(Boolean))
        const picked = active.comps.filter((c) => ids.has(c.id))
        if (!picked.length) return 0
        clip.current = clone(picked)
        setClipboardCount(picked.length)
        return picked.length
      },
      cutSel: () => {
        const ids = new Set([doc.selected, ...multi].filter(Boolean))
        const picked = active.comps.filter((c) => ids.has(c.id))
        if (!picked.length) return 0
        clip.current = clone(picked)
        setClipboardCount(picked.length)
        snap()
        setMulti([])
        setDoc({
          ...doc,
          pages: doc.pages.map((p) => (p.id === doc.activePage ? { ...p, comps: p.comps.filter((c) => !ids.has(c.id)) } : p)),
          selected: "",
        })
        return picked.length
      },
      pasteClip: (dx?: number, dy?: number) => {
        if (!clip.current.length) return
        snap()
        const p = active
        pasteSeq.current += 1
        const off = 16 + ((pasteSeq.current - 1) % 6) * 8
        const stepX = dx === undefined ? off : dx
        const stepY = dy === undefined ? off : dy
        const idMap = new Map<string, string>()
        const gidMap = new Map<string, string>()
        const ncs = clip.current.map((c) => {
          const id = "c" + uid()
          idMap.set(c.id, id)
          let gid = c.gid
          if (gid) {
            if (!gidMap.has(gid)) gidMap.set(gid, "g" + uid())
            gid = gidMap.get(gid)!
          }
          return {
            ...clone(c),
            id,
            gid,
            x: Math.max(0, Math.min(c.x + stepX, Math.max(0, p.w - c.w))),
            y: Math.max(0, Math.min(c.y + stepY, Math.max(0, p.h - c.h))),
          }
        })
        for (const n of ncs) if (n.link && idMap.has(n.link)) n.link = idMap.get(n.link)!
        setMulti(ncs.map((n) => n.id))
        setDoc({
          ...doc,
          pages: doc.pages.map((q) => (q.id === doc.activePage ? { ...q, comps: [...q.comps, ...ncs] } : q)),
          selected: ncs[0].id,
        })
      },
      selectAll: () => {
        const ids = active.comps.map((c) => c.id)
        if (!ids.length) return
        setMulti(ids)
        setDoc({ ...doc, selected: ids[0] })
      },
      distributeSel: (dir: "h" | "v") => {
        const ids = [doc.selected, ...multi].filter(Boolean)
        if (ids.length < 3) return
        const key: "x" | "y" = dir === "h" ? "x" : "y"
        const size: "w" | "h" = dir === "h" ? "w" : "h"
        const targets = active.comps.filter((c) => ids.includes(c.id))
        const sorted = [...targets].sort((a, b) => a[key] - b[key])
        if (sorted.length < 3) return
        const first = sorted[0]
        const last = sorted[sorted.length - 1]
        const span = last[key] + last[size] - first[key]
        const used = sorted.reduce((s, c) => s + c[size], 0)
        const gap = (span - used) / (sorted.length - 1)
        // 选中项互相重叠导致间距为负时，分布会把它们压到同一位置——静默不动文档
        // TODO: 明确提示用户（复用词典键前需四语文案，暂不新增键）
        if (gap < 0) return
        snap("distribute")
        const patch = new Map<string, number>()
        let cursor = first[key]
        for (const c of sorted) {
          patch.set(c.id, Math.round(cursor))
          cursor += c[size] + gap
        }
        patchActive((p) => ({
          ...p,
          comps: p.comps.map((c) => (patch.has(c.id) ? { ...c, [key]: patch.get(c.id)! } : c)),
        }))
      },
      reorderZ: (id: string, dir: "front" | "back" | "up" | "down") => {
        const comps = [...active.comps]
        const i = comps.findIndex((c) => c.id === id)
        if (i < 0) return
        snap("z")
        if (dir === "front") {
          const [c] = comps.splice(i, 1)
          comps.push(c)
        } else if (dir === "back") {
          const [c] = comps.splice(i, 1)
          comps.unshift(c)
        } else if (dir === "up") {
          if (i < comps.length - 1) {
            ;[comps[i], comps[i + 1]] = [comps[i + 1], comps[i]]
          }
        } else if (i > 0) {
          ;[comps[i], comps[i - 1]] = [comps[i - 1], comps[i]]
        }
        patchActive((p) => ({ ...p, comps }))
      },
      moveLayer: (id: string, toIndex: number) => {
        const display = [...active.comps].reverse()
        const from = display.findIndex((c) => c.id === id)
        if (from < 0) return
        const to = Math.max(0, Math.min(display.length - 1, Math.round(toIndex)))
        if (from === to) return
        snap("layer")
        const [item] = display.splice(from, 1)
        display.splice(to, 0, item)
        const comps = display.reverse()
        patchActive((p) => ({ ...p, comps }))
      },
      toggleHidden: (id?: string) => {
        const ids = id ? [id] : [...new Set([doc.selected, ...multi].filter(Boolean))]
        if (!ids.length) return
        snap("hidden")
        const first = active.comps.find((c) => c.id === ids[0])
        const nextHidden = !(first && first.hidden)
        patchActive((p) => ({
          ...p,
          comps: p.comps.map((c) => (ids.includes(c.id) ? { ...c, hidden: nextHidden } : c)),
        }))
      },
      renameComp: (id: string, text: string) => {
        snap("rename")
        setDoc({
          ...doc,
          pages: doc.pages.map((p) => ({ ...p, comps: p.comps.map((c) => (c.id === id ? { ...c, text: text.slice(0, 80) } : c)) })),
        })
      },
      setSelection: (ids: string[]) => {
        const clean = ids.filter(Boolean)
        setMulti(clean)
        setDoc({ ...doc, selected: clean[0] || "" })
      },
      removeMany: (ids: string[]) => {
        const set = new Set(ids.filter(Boolean))
        if (!set.size) return
        snap()
        setMulti([])
        setDoc({
          ...doc,
          pages: doc.pages.map((p) => (p.id === doc.activePage ? { ...p, comps: p.comps.filter((c) => !set.has(c.id)) } : p)),
          selected: "",
        })
      },
      duplicateMany: (ids: string[]) => {
        const set = new Set(ids.filter(Boolean))
        const picked = active.comps.filter((c) => set.has(c.id))
        if (!picked.length) return
        snap()
        const idMap = new Map<string, string>()
        const gidMap = new Map<string, string>()
        const ncs = picked.map((c) => {
          const id = "c" + uid()
          idMap.set(c.id, id)
          let gid = c.gid
          if (gid) {
            if (!gidMap.has(gid)) gidMap.set(gid, "g" + uid())
            gid = gidMap.get(gid)!
          }
          return { ...clone(c), id, gid, x: c.x + 24, y: c.y + 24 }
        })
        for (const n of ncs) if (n.link && idMap.has(n.link)) n.link = idMap.get(n.link)!
        setMulti(ncs.map((n) => n.id))
        setDoc({
          ...doc,
          pages: doc.pages.map((q) => (q.id === doc.activePage ? { ...q, comps: [...q.comps, ...ncs] } : q)),
          selected: ncs[0].id,
        })
      },
      trash,
      trashOpen,
      setTrashOpen: (v: boolean) => setTrashOpen(v),
      trashHot,
      setTrashHot: (v: boolean) => setTrashHot((p) => (p === v ? p : v)),
      flyTrash,
      setFlyTrash: (f: TrashFly | null) => setFlyTrash(f),
      throwComps: (ids: string[]) => {
        const set = new Set(ids.filter(Boolean))
        if (!set.size) return 0
        // 跨屏收集：按页面分组，每组一条回收站记录（整页被删也不影响组件恢复）
        const groups: { pageId: string; pageName: string; comps: CanvasComp[] }[] = []
        for (const p of doc.pages) {
          const hit = p.comps.filter((c) => set.has(c.id))
          if (hit.length) groups.push({ pageId: p.id, pageName: p.name, comps: hit })
        }
        if (!groups.length) return 0
        snap()
        const now = Date.now()
        const entries: TrashEntry[] = groups.map((g, i) => ({
          type: "comp",
          id: "t" + uid() + "-" + i,
          at: now + i,
          pageId: g.pageId,
          pageName: g.pageName,
          comps: g.comps.map((c) => clone(c)),
          label: g.comps.length > 1 ? tr("trash.count", { n: g.comps.length }) : g.comps[0].text || tr("trash.comp"),
        }))
        setTrash((list) => entries.reduce((acc, e) => pushTrash(acc, e, TRASH_MAX), list))
        setMulti([])
        setDoc({
          ...doc,
          pages: doc.pages.map((p) => ({ ...p, comps: p.comps.filter((c) => !set.has(c.id)) })),
          selected: "",
        })
        return groups.reduce((n, g) => n + g.comps.length, 0)
      },
      throwPage: (id: string) => {
        if (doc.pages.length <= 1) return false
        const i = doc.pages.findIndex((p) => p.id === id)
        if (i < 0) return false
        const page = doc.pages[i]
        snap()
        setTrash((list) =>
          pushTrash(list, { type: "page", id: "t" + uid(), at: Date.now(), page: clone(page), index: i, label: page.name }, TRASH_MAX),
        )
        const pages = doc.pages.filter((p) => p.id !== id)
        setMulti([])
        setDoc({ ...doc, pages, activePage: pages.some((p) => p.id === doc.activePage) ? doc.activePage : pages[0].id, selected: "" })
        return true
      },
      restoreTrash: (id: string) => {
        const e = trash.find((x) => x.id === id)
        if (!e) return false
        const r = restoreInto(doc, e, uid)
        if (!r) return false
        snap()
        setDoc(r.doc)
        setTrash((list) => list.filter((x) => x.id !== id))
        return true
      },
      purgeTrash: (id: string) => setTrash((list) => list.filter((x) => x.id !== id)),
      clearTrash: () => setTrash([]),
      dropLib: (lib, x, y, pid) => {
        snap()
        const p = doc.pages.find((q) => q.id === pid) || active
        const w = Math.max(24, Math.min(Math.round(lib.w), p.w))
        const h = Math.max(16, Math.min(Math.round(lib.h), p.h))
        // 与画布幽灵预览同一份吸附数学，预览落在哪就真的落在哪
        const at = snapBox(w, h, x, y, p.w, p.h)
        const nc = mkComp(lib.kind, at.x, at.y, "")
        nc.w = w
        nc.h = h
        nc.htmlId = lib.htmlId
        nc.text = lib.name.slice(0, 40)
        if (lib.code) nc.htmlCode = lib.code
        setMulti([])
        // 落到哪块屏就切到哪块屏：跨屏拖放的落点必须可见
        setDoc({
          ...doc,
          activePage: p.id,
          pages: doc.pages.map((q) => (q.id === p.id ? { ...q, comps: [...q.comps, nc] } : q)),
          selected: nc.id,
        })
      },
    }
  }, [doc, active, multi, view, snaps, drag, dragPos, lib, depth, clipboardCount, dflt, saveErr, trash, trashOpen, trashHot, flyTrash, tr, loadProject])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
