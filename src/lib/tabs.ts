/**
 * 打开的项目标签 —— **模块级状态**（AGENTS.md「组件会卸载的状态」）。
 *
 * ## 为什么不在 Boot 里放 useState
 *
 * 标签条渲染在**标题栏**（`Toolbar.tsx`），而标签的增删由 **Boot** 驱动
 * （只有它知道什么时候打开了工程、什么时候该按上限淘汰）。如果状态放在 Boot 的
 * `useState` 里，Toolbar 就得靠 `Boot → App → Toolbar` 两级 prop drilling 拿到它；
 * 而 AI 面板、协作层也要读「当前是哪个项目」，那就要第三次。
 *
 * 更糟的是**第二条真相**：Boot 手里的数组和 Toolbar 手里的数组迟早分叉。
 *
 * 模块级 + `useSyncExternalStore` 是这里唯一自洽的形状：
 * `getSnapshot` 返回**同一个数组引用**，没变就不该触发重渲染。
 *
 * ## 上限的归属
 *
 * `MAX_OPEN_TABS` 的**淘汰动作**属于 Boot（淘汰前要把 outgoing 的工程落盘，
 * 而工程文件只有它写过）。本模块只管住「最多能记几个」。
 */
import { useSyncExternalStore } from "react"
import { listProjects, MAX_OPEN_TABS, type ProjectMeta } from "./workspace"

export interface OpenProject {
  id: string
  name: string
  icon: string
  /** 该工程的导出目标。AI 生成代码时要按它出码，所以随标签一起带着走。 */
  language: string
}

/**
 * 指针落在第几个空位 —— **排除被拖的那一张**之后的序号。
 *
 * 为什么不直接问「指针压在哪张标签上」：被拖的那张跟着指针走，它的矩形永远压着指针，
 * 于是每帧都算出同一个答案，标签再也换不了位。改成「其余标签里有几张的中心在指针左边」
 * 之后，输入的矩形只会在**别人交换位置时**变化，读数稳定，来回抖动就消失了。
 *
 * 抽成纯函数是为了能测：jsdom 里 `getBoundingClientRect()` 全是 0，从组件测不出真实几何。
 * 放在这里而不是组件文件里：组件文件只许导出组件（`react-refresh/only-export-components`），
 * 混导出一个纯函数会让整条标签栏在热更新时重挂。
 */
export function targetIndex(rects: readonly { left: number; width: number }[], x: number): number {
  return rects.filter((r) => r.left + r.width / 2 < x).length
}

const listeners = new Set<() => void>()
let tabs: OpenProject[] = []
let activeId: string | null = null

/**
 * 打开的标签**存盘**（`localStorage` = `platform.ts` 的 Storage 垫片 → Rust store）。
 *
 * 只存 id 的有序列表，不存 name/icon/language：那些是工程元信息，真相在工程目录里。
 * 存一份副本迟早与磁盘分叉（改了名、删了工程），而**顺序**恰好是只有这里知道的
 * 用户意图 —— 拖一下就没了，重启必须能回来。
 *
 * 写盘失败一律吞掉：标签顺序丢了是遗憾，把启动流程打断是事故。
 */
const TABS_KEY = "etd.tabs.v1"

function save(): void {
  try {
    localStorage.setItem(TABS_KEY, JSON.stringify(tabs.map((t) => t.id)))
  } catch {
    // 配额 / 无 storage。见上：不值得让调用方处理。
  }
}

function loadSaved(): string[] {
  try {
    const raw = localStorage.getItem(TABS_KEY)
    const v: unknown = raw ? JSON.parse(raw) : null
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []
  } catch {
    return []
  }
}

function emit(): void {
  save()
  for (const l of Array.from(listeners)) l()
}

function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** 当前标签快照。引用稳定 —— 变了才 emit。 */
export function getTabs(): OpenProject[] {
  return tabs
}

export function getActiveTab(): OpenProject | null {
  return tabs.find((t) => t.id === activeId) ?? null
}

export function getActiveId(): string | null {
  return activeId
}

/** 满了没有。Boot 用它决定「再开一个是否要先淘汰最旧的」。 */
export function tabsFull(): boolean {
  return tabs.length >= MAX_OPEN_TABS
}

/** 最旧的（最早打开的）。淘汰 FIFO，不按最近使用 —— 标签栏里顺序就是用户的预期。 */
export function oldestTab(): OpenProject | null {
  return tabs.length ? tabs[0] : null
}

/** 打开一个工程。已经开着就只切过去，**不重排**（重排会让标签左右跳）。 */
export function openTab(meta: ProjectMeta): void {
  const next: OpenProject = { id: meta.id, name: meta.name, icon: meta.icon, language: meta.language }
  const i = tabs.findIndex((t) => t.id === meta.id)
  if (i >= 0) {
    tabs = tabs.map((t) => (t.id === meta.id ? next : t))
  } else {
    tabs = [...tabs, next]
  }
  activeId = meta.id
  emit()
}

/** 切到已打开的标签。未知 id 一律拒绝 —— 猜一个标签比说不知道危险得多。 */
export function selectTab(id: string): boolean {
  if (!tabs.some((t) => t.id === id)) return false
  if (activeId === id) return true
  activeId = id
  emit()
  return true
}

/**
 * 关闭标签。关掉的**不是工程文件**，只是这个标签（用户可以再从启动页打开它）。
 * 关掉当前标签时激活下一个；关完最后一个 → `activeId` 变 null，Boot 回到启动页。
 */
export function closeTab(id: string): void {
  const i = tabs.findIndex((t) => t.id === id)
  if (i < 0) return
  tabs = tabs.filter((t) => t.id !== id)
  if (activeId === id) activeId = tabs.length ? tabs[Math.min(i, tabs.length - 1)].id : null
  emit()
}

/**
 * 拖动排序。**只动顺序，不动激活项**：用户拖的是「这个标签放在哪儿」，
 * 不是「我要切过去」——浏览器里拖完标签也不会替你切换页面。
 *
 * `to` 是**移除之后**的插入位（与 `Array.prototype.splice` 同义）：
 * 拖到最前是 0，拖到最后是 `length - 1`。
 */
export function moveTab(id: string, to: number): void {
  const from = tabs.findIndex((t) => t.id === id)
  if (from < 0) return
  const at = Math.max(0, Math.min(tabs.length - 1, Math.trunc(to)))
  if (at === from) return
  const next = [...tabs]
  const [moved] = next.splice(from, 1)
  next.splice(at, 0, moved)
  tabs = next
  emit()
}

/** 改名 / 换图标后同步标签上的那份元信息（Launcher 那边改了元数据时用）。 */
export function refreshTab(meta: ProjectMeta): void {
  const i = tabs.findIndex((t) => t.id === meta.id)
  if (i < 0) return
  tabs = tabs.map((t) =>
    t.id === meta.id ? { ...t, name: meta.name, icon: meta.icon, language: meta.language } : t,
  )
  emit()
}

/** 测试与「重新载入工程」用。 */
export function resetTabs(): void {
  tabs = []
  activeId = null
  emit()
}

/**
 * 启动时把上次开着的标签恢复出来（顺序也恢复）。
 *
 * 用**磁盘上的工程列表**过滤：工程可能已经被删掉了，留一个点不开的标签
 * 比少一个标签更糟。`activeId` 保持 null —— 启动页每次都出现（见 `Boot` 的理由），
 * 激活项由用户点开的那个工程决定。
 *
 * 必须在启动页可交互**之前**跑完，否则用户先点一个工程、恢复再覆盖上去，
 * 刚打开的那个就消失了。调用点在 `Boot` 的 boot 阶段收尾处。
 */
export async function restoreTabs(): Promise<void> {
  const saved = loadSaved()
  if (!saved.length) return
  let projects: ProjectMeta[] = []
  try {
    projects = (await listProjects()).projects
  } catch {
    return // 读不到列表就不恢复：宁可空着，也不显示不存在的工程。
  }
  const byId = new Map(projects.map((p) => [p.id, p]))
  const kept = saved
    .map((id) => byId.get(id))
    .filter((p): p is ProjectMeta => !!p)
    .slice(0, MAX_OPEN_TABS)
  if (!kept.length) return
  tabs = kept.map((p) => ({ id: p.id, name: p.name, icon: p.icon, language: p.language }))
  activeId = null
  emit()
}

/** `bindWorkspace` 的幂等性依赖同一套机制；单独导出给测试。 */
export function __onTabsChangeForTest(l: () => void): () => void {
  return subscribe(l)
}

export function useTabs(): OpenProject[] {
  return useSyncExternalStore(subscribe, getTabs, getTabs)
}

export function useActiveTab(): OpenProject | null {
  return useSyncExternalStore(subscribe, getActiveTab, getActiveTab)
}
