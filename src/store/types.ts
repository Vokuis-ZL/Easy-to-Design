import type { CanvasComp, Doc, DragPayload, LibDrag, M3Theme, Page, PartKind, ThemeKey } from "../types"
import type { Snap, View } from "./persist"
import type { TrashEntry } from "./trash"
import type { FitMode } from "../lib/device"

/** 飞向回收站的动画体：屏幕坐标 + 尺寸，落到桶里后由 TrashBin 收尾 */
export interface TrashFly { x: number; y: number; w: number; h: number; label: string; type: "comp" | "page" }

export interface Store {
  doc: Doc
  view: View
  setView: (v: Partial<View>) => void
  active: Page
  canUndo: boolean
  canRedo: boolean
  undo: () => void
  redo: () => void
  begin: (key?: string) => void
  commit: (next: Doc) => void
  setDoc: (next: Doc) => void
  /**
   * 整份载入另一个工程（多标签切换用）。
   *
   *  与 `commit` 的区别是**撤销栈**：换工程会清空它。工程之间是换文档，
   * 不是改文档 —— 留着上一个工程的撤销点，用户一次 Ctrl+Z 就会看到
   * 「我从没打开过的那个工程」。其余悬空引用（多选 / 剪贴板 / 拖拽）一并清掉。
   * 缺省字段不动：只传 `doc` 就是「换文档、其余沿用」。
   */
  loadProject: (next: { doc: Doc; view?: Partial<View>; snaps?: Snap[]; trash?: TrashEntry[] }) => void
  addPage: () => void
  removePage: (id: string) => void
  switchPage: (id: string) => void
  setFramePreset: (desktop: boolean) => void
  setFrameSize: (w: number, h: number) => void
  /**
   * 用户拉伸页高（画布底边手柄）。
   *
   * 只改 `h`、组件原地不动 —— 与 `setFrameSize` 是**两件不同的事**：
   * 后者走 `carryPage`，是「换屏迁移」（navbar 变侧栏、FAB 贴底、组件夹回页内）。
   * 纯逻辑与「缩短不得低于内容」的地板规则见 `persist.ts` 的 `resizePageH`。
   */
  setPageH: (h: number) => void
  addComp: (kind: PartKind, x: number, y: number, img?: string) => void
  dropComp: (kind: PartKind, x: number, y: number, img?: string, pid?: string) => void
  addHtml: (kind: "html" | "licon", htmlId: string, name: string, x: number, y: number, w: number, h: number, code?: string) => void
  addMany: (items: { kind: PartKind; x: number; y: number; w?: number; h?: number; text?: string; note?: string }[]) => void
  applyTemplate: (name: string, bg: string, items: { kind: PartKind; x: number; y: number; w?: number; h?: number; text?: string; note?: string; style?: string }[]) => void
  applyBrand: (b: { primary: string; bg: string; ink: string; radius: number; font: string }) => void
  /** 品牌页面模板：一次动作里既写 m3.brand 令牌，又按模板版式新增一块新屏并切过去 */
  applyBrandTemplate: (tpl: {
    brandId: string
    name: string
    w: number
    h: number
    bg: string
    items: { kind: PartKind; x: number; y: number; w?: number; h?: number; text?: string; note?: string; style?: string }[]
  }) => void
  applyBgFx: (bg: string, size: string, cls: string) => void
  fixLayout: () => number
  snaps: Snap[]
  snapshot: (label: string, auto?: boolean) => void
  restoreSnap: (id: string) => void
  delSnap: (id: string) => void
  drag: DragPayload | null
  dragPos: { x: number; y: number }
  setDrag: (d: DragPayload | null, x?: number, y?: number) => void
  setDragPos: (x: number, y: number) => void
  lib: boolean
  setLib: (v: boolean) => void
  /** 回收站：全局 localStorage 一份，不进 Doc / .json 工程文件 / 分享链接 */
  trash: TrashEntry[]
  trashOpen: boolean
  setTrashOpen: (v: boolean) => void
  /** 指针正悬停在回收站上（拖拽高亮） */
  trashHot: boolean
  setTrashHot: (v: boolean) => void
  /** 扔进回收站前的飞行体；null 表示没有在飞的动画 */
  flyTrash: TrashFly | null
  setFlyTrash: (f: TrashFly | null) => void
  /** 把给定组件（可跨屏多选）移入回收站，返回实际移入的数量 */
  throwComps: (ids: string[]) => number
  /** 把整屏移入回收站；只剩一屏时拒绝 */
  throwPage: (id: string) => boolean
  restoreTrash: (id: string) => boolean
  purgeTrash: (id: string) => void
  clearTrash: () => void
  /** 灵感库实体落到指定屏幕（跨屏拖拽用），尺寸与单击加入一致 */
  dropLib: (lib: LibDrag, x: number, y: number, pid: string) => void
  updateComp: (id: string, patch: Partial<CanvasComp>, key?: string) => void
  removeComp: (id: string) => void
  select: (id: string, add?: boolean) => void
  multi: string[]
  setTheme: (t: ThemeKey) => void
  /** mode 缺省为 "scale"：切设备时组件等比缩放以适配新屏幕尺寸 */
  setDevice: (id: string, mode?: FitMode) => void
  setM3: (patch: Partial<M3Theme>) => void
  duplicate: (id: string) => void
  nudge: (dx: number, dy: number) => void
  tidy: () => void
  groupSel: () => void
  ungroupSel: () => void
  alignSel: (dir: string) => void
  lockSel: () => void
  clipboardCount: number
  /** 最近一次 localStorage 写入是否失败（配额超限/隐私模式），失败期间保持 true */
  saveErr: boolean
  copySel: () => number
  cutSel: () => number
  pasteClip: (dx?: number, dy?: number) => void
  selectAll: () => void
  distributeSel: (dir: "h" | "v") => void
  reorderZ: (id: string, dir: "front" | "back" | "up" | "down") => void
  moveLayer: (id: string, toIndex: number) => void
  toggleHidden: (id?: string) => void
  renameComp: (id: string, text: string) => void
  setSelection: (ids: string[]) => void
  removeMany: (ids: string[]) => void
  duplicateMany: (ids: string[]) => void
}
