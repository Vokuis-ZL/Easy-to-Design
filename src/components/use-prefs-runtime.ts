/**
 * 设置的**运行时接线**（只导出 hook 与纯函数，不导出组件 —— `react-refresh` 铁律）。
 *
 * 为什么要 hook 而不是组件：偏好必须在**应用一启动就生效**，而不是「打开设置面板才生效」。
 * 唯一的常驻挂载点是左侧 dock（`Palette`），所以启动时由 `Palette` 调一次这个 hook；
 * 面板每次改动时再调一次 —— 两边读的是同一份 `lib/prefs-store` 模块级真相，
 * 不会出现「rail tooltip 说浅色、面板说深色」。
 *
 * 「主界面深浅」与「画布内容深色」在这里是**两个互不相干的开关**：
 *   - 前者只写 `<html data-shell>`（外壳令牌，见 `styles.css` 末尾的深色覆盖块）
 *   - 后者走 `Doc.m3.dark`（M3 令牌，属于**作品的一部分**，会跟着工程文件导出）
 *   任何一边都不许去改另一边 —— 这是整个设置面板最容易搞混、也最不该合并的一点。
 *
 * 偏好**不**进 `Doc`：它是工作台级的（与回收站同一个理由，见 AGENTS.md「用户偏好」）。
 */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { resolveMotion, resolveShellScheme, type Settings } from "../lib/settings"
import { getPrefs, patchPrefs, replacePrefs, resetPrefs, subscribePrefs } from "../lib/prefs-store"
import { applyMotionPref, applyShellPref, resolveLocalePref, systemPrefersDark, systemPrefersReduced, watchSystemPrefs } from "../lib/prefs"
import { useG11n } from "./g11n-context"

export interface PrefsApi {
  /** 当前偏好（已 `normalizeSettings` 清洗过） */
  settings: Settings
  /** 改一块：清洗 → 存 → 通知订阅者（副作用由下面的 effect 统一落） */
  update: (patch: Partial<Settings>) => void
  /** 整份替换（导入偏好） */
  replace: (next: unknown) => Settings
  /** 恢复出厂默认并清掉存储里的偏好键 */
  reset: () => Settings
  /** 「主界面深浅」当前实际生效的值（`system` 已解析成 light / dark） */
  shell: "light" | "dark"
  /** 动效是否按「减弱」渲染（`system` 已解析） */
  reduced: boolean
}

/**
 * 把一份偏好落到运行时（DOM 属性）。
 *
 *  **刻意不碰界面语言。** `lang: ""` 的语义是「跟随浏览器」，而 g11n Provider
 *   在挂载时已经用 `LOCALE_KEY` + `navigator` 解析过一次了。这里再来一遍就是
 *   「第二个人替第一个人做决定」—— 实测过：Provider 读出 `zh`，
 *   本函数按 `navigator.language`（jsdom 里是 `en-US`）又切成英文，
 *   于是「打开设置面板界面语言就变了」。
 *   语言只在**用户主动改 / 导入偏好**时切，见下面的 `appliedLang` 逻辑。
 */
export function applyPrefs(s: Settings, sys?: { dark: boolean; reduced: boolean }): void {
  applyShellPref(s.shell, undefined, sys?.dark)
  applyMotionPref(s.motion, undefined, sys?.reduced)
}

/**
 * 读偏好 + 落运行时。**必须挂在常驻组件上**（`Palette`），否则启动时不生效。
 *
 * 它自己不碰存储：`lib/prefs-store` 是唯一真相，这里只负责「把真相翻译成对世界的操作」。
 */
export function usePrefsRuntime(): PrefsApi {
  const settings = useSyncExternalStore(subscribePrefs, getPrefs, getPrefs)
  const { setLocale } = useG11n()

  /**
   * 系统的深浅 / 减弱动效，只存**系统这一侧**的值；用户偏好不存 —— 那是
   * `settings.shell` / `settings.motion`，两者在下面**纯计算**出结果。
   *
   * 为什么不把结果也塞进 state：`resolveShellScheme` / `resolveMotion` 是纯函数，
   * 塞进 state 就得在 effect 体里 setState，那会级联渲染（`react-hooks/set-state-in-effect`
   * 拦的就是这个）。存「系统值」这一个真正的外部输入就够了。
   * 它只在**监听回调**里被更新 —— 回调里 setState 是允许的（那正是 effect 的用途）。
   */
  const [sys, setSys] = useState(() => ({ dark: systemPrefersDark(), reduced: systemPrefersReduced() }))

  /** 实际生效的两个值：纯派生，不进 state（见上） */
  const shell = resolveShellScheme(settings.shell, sys.dark)
  const reduced = resolveMotion(settings.motion, sys.reduced)

  /**
   * 已经应用过的 `lang`。初值就是当前偏好里的值 → **首次 effect 不会切语言**
   * （Provider 已经定过了）；此后任何变化（用户点选 / 导入偏好 / 恢复默认）才切。
   */
  const appliedLang = useRef(settings.lang)

  /**
   * 偏好一变就重新落到运行时。挂在**订阅**上而不是挂在「用户点了某个按钮」上：
   * 导入偏好 / 恢复默认 / 清缓存这三条路径都不是「点某个控件」，
   * 挂事件必然漏掉其中至少一条 —— 而漏掉的那条恰好是「恢复默认后界面还是深色」。
   * 这个 effect 里**只写外部系统（DOM）**，不做任何 setState。
   */
  useEffect(() => {
    applyPrefs(settings, sys)
    if (appliedLang.current !== settings.lang) {
      appliedLang.current = settings.lang
      setLocale(resolveLocalePref(settings.lang))
    }
  }, [settings, sys, setLocale])

  // 跟随系统：`shell: "system"` / `motion: "system"` 必须在系统切换时实时跟着变。
  // 监听回调里 setState 是正确的用法（订阅外部系统 → 更新 React）。
  useEffect(() => {
    if (settings.shell !== "system" && settings.motion !== "system") return
    return watchSystemPrefs(() => setSys({ dark: systemPrefersDark(), reduced: systemPrefersReduced() }))
  }, [settings.shell, settings.motion])

  const update = useCallback((patch: Partial<Settings>) => void patchPrefs(patch), [])
  const replace = useCallback((next: unknown) => replacePrefs(next), [])
  const reset = useCallback(() => resetPrefs(), [])

  return { settings, update, replace, reset, shell, reduced }
}
