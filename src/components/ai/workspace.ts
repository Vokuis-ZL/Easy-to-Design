/**
 * AI 工作区绑定 —— **模块级状态**（AGENTS.md「组件会卸载的状态」）。
 *
 * ## 要解决的
 *
 * 「进入对话时默认工作区 = 当前开发页面所在项目；开发页切项目，AI 界面跟着切。」
 *
 * 这条需求横跨两个面板（开发屏 / AI 屏），两边都会卸载重建。放进组件 `useState`
 * 的话，AI 面板一关就把「我在哪个项目里」忘了 —— 而这个答案是**用户当前正在
 * 编辑的那个项目**，不是某个面板的局部状态。
 *
 * ## 为什么不直接读 store
 *
 * `useStore()` 里只有 `doc`，**没有项目身份**：这个仓库当前是「一个 doc = 一个工程」，
 * 而多工程（`lib/workspace.ts` 的 project 列表）还没接进 store。所以这里定义一个
 * 极小的绑定：**谁来打开 AI 面板，谁负责报上项目 id**。报告里那条「需要宿主接线」
 * 指的就是 `bindWorkspace(currentProjectId)` 这一行。
 *
 * 没有绑定时 `workspaceId()` 返回 `""`，AI 界面显示「未绑定」而不是假装自己
 * 知道自己在哪 —— 猜一个项目比说不知道危险得多。
 */

export interface AiWorkspace {
  /** 项目 id。空串 = 未绑定 */
  id: string
  /** 展示名 */
  name: string
  /** 该项目的导出目标（`Platform`），AI 生成时按它出码 */
  language: string
}

const UNBOUND: AiWorkspace = { id: "", name: "", language: "" }

import { useSyncExternalStore } from "react"

let current: AiWorkspace = UNBOUND
const listeners = new Set<() => void>()

function emit(): void {
  for (const l of Array.from(listeners)) l()
}

function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** 当前绑定的项目快照。返回**同一个引用**，没变就不该触发重渲染。 */
export function getWorkspace(): AiWorkspace {
  return current
}

/**
 * 绑定 / 换项目。**幂等**：传同一个 id 且名字没变时不 emit，
 * 否则开发屏每保存一次文档就会把 AI 面板重渲一遍。
 */
export function bindWorkspace(next: Partial<AiWorkspace> | null | undefined): void {
  const id = String(next?.id ?? "").trim()
  const name = String(next?.name ?? "").trim()
  const language = String(next?.language ?? "").trim()
  if (current.id === id && current.name === name && current.language === language) return
  current = { id, name, language }
  emit()
}

/** 解绑（用户没在任何项目里）。测试与「退出项目」用。 */
export function clearWorkspace(): void {
  bindWorkspace(UNBOUND)
}

/**
 * 订阅（组件侧入口）。
 *
 *  `getSnapshot` **必须**返回稳定引用，否则 React 会无限重渲 ——
 * 这也是 `getWorkspace` 直接返回模块变量而不是新建对象、且 `bindWorkspace`
 * 在值没变时提前 return 的原因。
 */
export function useWorkspace(): AiWorkspace {
  return useSyncExternalStore(subscribe, getWorkspace, getWorkspace)
}

/** `bindWorkspace` 的幂等性依赖它，单独导出给测试用。 */
export function __subscribeForTest(l: () => void): () => void {
  return subscribe(l)
}