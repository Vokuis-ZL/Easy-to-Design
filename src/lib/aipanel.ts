/**
 * AI 面板的开合与宽度 —— **模块级状态**（AGENTS.md「组件会卸载的状态」）。
 *
 * ## 为什么不在 App 里放 useState
 *
 * 因为**开关按钮在标题栏、面板在主区**，而标题栏归 `Boot` 渲染（`Launcher.test.tsx`
 * 把 `App` 整个 mock 掉了，却要求标签条仍在 DOM 里 —— 那条测试说明标题栏的生命周期
 * 属于 Boot）。于是：
 *
 * - `aiOpen` 放 App → 标题栏读不到，只能 `Boot → App → Titlebar` 两级 prop drilling；
 * - `aiOpen` 放 Boot → App 读不到，第三级。
 *
 * 两条都还只是麻烦。真正的问题是它们会诱发**两份副本**：标题栏的按钮高亮用自己那份
 * `aiOpen`，面板用 App 那份，于是某次切换忘了同步就出现「按钮显示已打开、面板没开」。
 * 模块级 + `useSyncExternalStore` 是这里唯一自洽的形状。
 *
 * 宽度同理，而且它**必须**是全局的：它要在窗口 resize 时被夹一次、在拖动分隔条时被
 * 写一次、在面板挂载时被读一次 —— 三个动作分属三个不同的组件。
 */
import { useSyncExternalStore } from "react"
import { AI_LIMITS, availableForAi, clampAiWidth, loadAiWidth, saveAiWidth } from "./layout"

const listeners = new Set<() => void>()
let open = false
let width = loadAiWidth(typeof localStorage === "undefined" ? null : localStorage)

function emit(): void {
  for (const l of Array.from(listeners)) l()
}

function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

function persist(): void {
  if (typeof localStorage === "undefined") return
  saveAiWidth(localStorage, width)
}

export function isAiOpen(): boolean {
  return open
}

export function getAiWidth(): number {
  return width
}

export function setAiOpen(next: boolean): void {
  if (open === next) return
  open = next
  emit()
}

export function toggleAi(): void {
  setAiOpen(!open)
}

export function setAiWidth(next: number): void {
  const w = clampAiWidth(next)
  if (w === width) return
  width = w
  persist()
  emit()
}

/** 视口变了就把宽度夹回合法区间（画布的物理底线不能被挤没）。 */
export function fitAiWidth(viewportWidth: number, leftWidth: number): void {
  setAiWidth(Math.min(width, availableForAi(viewportWidth, leftWidth)))
}

export function resetAiWidth(): void {
  setAiWidth(AI_LIMITS.def)
}

export function useAiOpen(): boolean {
  return useSyncExternalStore(subscribe, isAiOpen, isAiOpen)
}

export function useAiWidth(): number {
  return useSyncExternalStore(subscribe, getAiWidth, getAiWidth)
}

/**
 * AI 分区在**左 dock** 里（`Palette` 的一个 tab），所以「AI 面板多宽」等于
 * 「左 dock 在 AI 页签下多宽」—— 不是右栏那套 `AI_LIMITS`（那是早期方案，宽度由
 * `layout.right` 接管后就没人读了）。
 *
 * 数值取旧默认宽度 × 1.5：300 → 450。既是「切到 AI 时的宽度」，也是「能拖到的最窄」——
 * 两个值分开会让用户遇到「拖了 50px 画面纹丝不动」的假死感。
 */
export const AI_DOCK = { min: 640 } as const

let aiActive = false

export function isAiActive(): boolean {
  return aiActive
}

/** 由 `Palette` 在页签切换时调用 —— 它才是 tab 的持有者。 */
export function setAiActive(next: boolean): void {
  if (aiActive === next) return
  aiActive = next
  emit()
}

export function useAiActive(): boolean {
  return useSyncExternalStore(subscribe, isAiActive, isAiActive)
}

/** 测试用。 */
export function __resetAiPanel(): void {
  open = false
  aiActive = false
  width = AI_LIMITS.def
  emit()
}
