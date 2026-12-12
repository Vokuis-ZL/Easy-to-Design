/**
 * 当前偏好的**模块级真相**（订阅式）。
 *
 * 为什么要模块级而不是纯 React state：偏好要同时被两个地方读到 ——
 * 左侧 dock 的 rail（蓝点 + tooltip 摘要）与设置面板本身。两者是**兄弟节点**
 * （都在 `Palette` 下面，但一个常驻、一个按 tab 挂载），把 state 放在任何一方的
 * `useState` 里，另一方就拿不到；放 context 又得多一层 Provider + 一个文件。
 *
 * 这与 `lib/libview.ts`（灵感库浏览位置）是同一个理由：状态必须活得比组件久。
 *
 * 但**只有偏好**进这里，`Doc` 一律不进 —— 偏好是工作台级的，不跟着工程文件走。
 */

import { DEFAULT_SETTINGS, loadSettings, normalizeSettings, saveSettings, type Settings } from "./settings"

const storageOrNull = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage
  } catch {
    // Safari 隐私模式等场景访问 localStorage 直接抛
    return null
  }
}

const DEFAULTS: Settings = { ...DEFAULT_SETTINGS, keys: {} }

let current: Settings | null = null
const listeners = new Set<() => void>()

/** 当前偏好。首次调用时才读存储（读一次就缓存，之后以内存为准）。 */
export function getPrefs(): Settings {
  if (!current) current = loadSettings(storageOrNull())
  return current
}

function emit(): void {
  for (const fn of [...listeners]) {
    try {
      fn()
    } catch {
      // 一个订阅者抛错不该让其它订阅者收不到通知
    }
  }
}

/** 订阅偏好变化，返回退订函数。 */
export function subscribePrefs(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** 只改内存 + 通知订阅者（**不**写存储、**不**碰 DOM）。 */
export function setPrefs(next: Settings): Settings {
  current = next
  emit()
  return next
}

/** 清洗 → **写盘** → 通知。返回清洗后的完整偏好。 */
function commit(next: Settings): Settings {
  saveSettings(next, storageOrNull())
  return setPrefs(next)
}

/** 改一块。任何用户可见的改动都必须走这里，否则刷新后偏好会丢。 */
export function patchPrefs(patch: Partial<Settings>): Settings {
  return commit(normalizeSettings({ ...getPrefs(), ...patch }))
}

/**
 * 整份替换（导入偏好 / 恢复默认）。
 * 非法输入**不抛错**，交给 `normalizeSettings` 逐字段回落默认值。
 */
export function replacePrefs(raw: unknown): Settings {
  return commit(normalizeSettings(raw))
}

/** 回到出厂默认并写盘（清空 `keys` 覆盖表 = 快捷键一并恢复默认）。 */
export function resetPrefs(): Settings {
  return commit({ ...DEFAULTS, keys: {} })
}

/**
 * 让 `getPrefs()` 下次重新从存储读。
 * 只有「清空本地缓存」这种**从外部把存储删掉**的场景才需要 —— 那之后内存里的
 * 副本已经是假的了，不重读就会出现「界面显示有偏好、磁盘上已经没了」。
 */
export function invalidatePrefs(): void {
  current = null
  emit()
}

/** 强制下一次 `getPrefs()` 立刻读存储（启动时用，避免首帧闪一下出厂值）。 */
export function primePrefs(): Settings {
  current = loadSettings(storageOrNull())
  return current
}

/** 测试与「清缓存」后复位用：丢掉内存副本与全部订阅者。 */
export function resetPrefsModule(): void {
  current = null
  listeners.clear()
}
