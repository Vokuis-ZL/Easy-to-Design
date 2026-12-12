/**
 * 偏好 store 的**只读订阅**。
 *
 * 为什么要单独一个 hook 而不是让每个组件都调 `usePrefsRuntime()`：
 * `usePrefsRuntime` 带着副作用（把外壳深浅 / 动效 / 语言落成 DOM 属性与
 * g11n Provider 的状态），它设计上只在**一个**常驻组件上跑一次（`Palette`）。
 * 让多个组件各跑一遍，等于同一个副作用有多个执行者 —— 谁先跑完说了算，
 * 改偏好时可能顺序不同。这类「第二个人替第一个人做决定」的坑本项目已经踩过
 * （见 `use-prefs-runtime.ts` 里关于 `lang` 的长注释）。
 *
 * 所以这里只给**读 + 写**，不落任何运行时副作用。
 * 用 `useSyncExternalStore` 而不是 useState + subscribe（自己实现订阅很容易漏
 * 掉 `getSnapshot` 的缓存要求，表现为撕裂或无限重渲染）。
 */

import { useCallback, useSyncExternalStore } from "react"
import type { Settings } from "../lib/settings"
import { getPrefs, patchPrefs, subscribePrefs } from "../lib/prefs-store"

export interface PrefsReadApi {
  /** 当前偏好（已 normalizeSettings 清洗过） */
  settings: Settings
  /** 改一块：清洗 → 存 → 通知订阅者 */
  update: (patch: Partial<Settings>) => void
}

export function usePrefs(): PrefsReadApi {
  const settings = useSyncExternalStore(subscribePrefs, getPrefs, getPrefs)
  const update = useCallback((patch: Partial<Settings>) => void patchPrefs(patch), [])
  return { settings, update }
}