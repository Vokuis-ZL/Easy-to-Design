/**
 * 检查器分组的**状态与订阅** —— 与 `InspectorSections.tsx` 分文件。
 *
 * AGENTS.md 铁律：组件文件只导出组件，常量 / 纯函数 / 测试用重置入口另起 `.ts`。
 * 理由是 `react-refresh/only-export-components` 要保持零警告 ——
 * 组件文件里混着常量导出时，HMR 会退化成整页刷新。
 *
 * 折叠状态是**模块级**：面板关掉再打开要回到原位。
 * 这与灵感库的 `libview.ts` 是同一条纪律 ——
 * 任何"关掉浮层再打开要回到原位"的需求，状态都不能放组件 `useState`。
 *
 * 订阅用「版本号 + 缓存快照」模式（React 18 的 `useSyncExternalStore`）：
 * 模块级可变状态不能直接当快照返回（每次 getSnapshot 返回新对象会无限循环），
 * 所以只在状态真正变化时才换一次快照对象。
 */

/** 检查器的固定分组 id。加新组必须同时加进 `GROUPS`，否则折叠状态无处安放。 */
export type InsGroup = "content" | "layout" | "look" | "motion" | "action" | "layer"

export const GROUPS: InsGroup[] = ["content", "layout", "look", "motion", "action", "layer"]

/**
 * 默认展开哪些组。
 *
 * `content` / `layout` / `action` 常显 —— 这三组是产品的主能力，不是配置项：
 *   - content  文案与图标，改稿时 90% 的操作
 *   - layout   几何，精修时每秒都碰
 *   - action   点击后动作。**不能折叠** —— 它是 ETD 的核心差异点
 *            （一个组件点了之后去哪，是"网页设计器"和"画图工具"的分水岭），
 *            藏进折叠区等于把这个差异藏起来了。
 *            AGENTS.md 硬性不变量里，动作模型与 link/back 必须同步，
 *            它的可达性就不是个人偏好问题。
 *
 * `look` / `motion` 默认收起：变体、页面底色、动画时长都是锦上添花。
 */
const DEFAULT_OPEN: Record<InsGroup, boolean> = {
  content: true,
  layout: true,
  look: false,
  motion: false,
  action: true,
  layer: false,
}

/**
 * 默认展开表的只读副本。
 *
 * 导出它是为了让测试能直接断言"哪些组该展开"，而**不必在测试里重抄一份** ——
 * 重抄就是第二份真相，spec 加组时测试不会跟着变，于是断言恒绿。
 * 名字带 `_FOR_TEST` 是为了让人一眼看出它只服务于断言。
 */
export const DEFAULT_OPEN_FOR_TEST: Readonly<Record<InsGroup, boolean>> = DEFAULT_OPEN

let open: Record<InsGroup, boolean> = { ...DEFAULT_OPEN }

/** 订阅者集合。每个 `useSyncExternalStore` 的 subscribe 占一个。 */
const listeners = new Set<() => void>()

/** 缓存快照 —— 只在状态变化时换成新对象，避免 getSnapshot 每次返回新引用导致无限循环 */
let snap: Record<InsGroup, boolean> = { ...open }

function publish(): void {
  snap = { ...open }
  for (const fn of listeners) fn()
}

export function subscribeInsGroups(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** 返回**稳定的**快照引用，供 useSyncExternalStore 使用 */
export function getInsGroups(): Record<InsGroup, boolean> {
  return snap
}

/** 服务端渲染用（getServerSnapshot 要求返回值稳定） */
export function getInsGroupsServer(): Record<InsGroup, boolean> {
  return DEFAULT_OPEN
}

export function isGroupOpen(g: InsGroup): boolean {
  return snap[g]
}

/** 切换某一组的开合 */
export function toggleInsGroup(g: InsGroup): void {
  open = { ...open, [g]: !open[g] }
  publish()
}

/** 展开一组（用于"选中组件时保证几何可见"这类硬需求） */
export function openInsGroup(g: InsGroup): void {
  if (open[g]) return
  open = { ...open, [g]: true }
  publish()
}

/** 测试复位用。生产代码不要调 —— 模块级状态跨用例不重置会互相污染。 */
export function resetInsGroups(): void {
  open = { ...DEFAULT_OPEN }
  publish()
}