/**
 * 设置 → **运行时行为**的接线层（纯逻辑，无 React）。
 *
 * 为什么需要这个文件：`src/lib/settings.ts` 只管「偏好是什么、存到哪」，
 * 它**故意不碰 DOM**（偏好是数据，测试要能脱离浏览器跑）。但用户改完设置必须
 * 立刻看到东西变 —— 于是「把偏好翻译成对世界的操作」这一层单独放这里：
 *
 * - 主界面深浅 → `<html data-shell>` + `color-scheme`
 * - 动效强度   → `<html data-motion>`（供 `styles.css` 里**逐项精确**的降级规则读，
 *                绝不用 blanket 通配，见该文件末尾的说明）
 * - 界面语言   → `setLocale`（调用方注入，避免这里 import React）
 *
 * 三条铁律：
 * 1. **不新增运行时依赖**（只用 `matchMedia` / `dataset` / `localStorage`）。
 * 2. **绝不抛错**：没有 `document` / `matchMedia` / `localStorage`（SSR、测试、老浏览器）
 *    一律静默降级，函数照常返回该返回的值。
 * 3. **纯 DOM，不含 React**：`src/lib/**` 是覆盖率统计范围，纯函数才好被 vitest 直接覆盖。
 */

import { isLocale, detectLocale, type Locale } from "./g11n"
import { resolveMotion, resolveShellScheme, SETTINGS_KEY, type MotionPref, type ShellScheme } from "./settings"

/* ────────────────────────── 常量 ────────────────────────── */

/** 主界面深浅写到根元素的这个属性上，`styles.css` 末尾的 `[data-shell="dark"]` 读它 */
export const SHELL_ATTR = "data-shell"
/** 动效强度写到根元素的这个属性上，`styles.css` 末尾的 `[data-motion="reduced"]` 读它 */
export const MOTION_ATTR = "data-motion"

/** 所有本站 localStorage 键的公共前缀（清缓存时按它扫） */
export const STORAGE_PREFIX = "easy-to-design-"

const DARK_QUERY = "(prefers-color-scheme: dark)"
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)"

/* ────────────────────────── 系统媒体查询 ────────────────────────── */

type MediaLike = {
  matches: boolean
  addEventListener?: (t: "change", cb: () => void) => void
  removeEventListener?: (t: "change", cb: () => void) => void
  addListener?: (cb: () => void) => void
  removeListener?: (cb: () => void) => void
}

const mql = (query: string): MediaLike | null => {
  try {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return null
    return window.matchMedia(query) as unknown as MediaLike
  } catch {
    return null
  }
}

/** 系统是不是深色。`system` 之外的两个取值不查这里（见 `applyShellPref`）。 */
export function systemPrefersDark(): boolean {
  return mql(DARK_QUERY)?.matches === true
}

/** 系统是不是要求减弱动效。 */
export function systemPrefersReduced(): boolean {
  return mql(REDUCE_QUERY)?.matches === true
}

/**
 * 订阅「系统深浅 / 系统减弱动效」的变化。返回退订函数。
 *
 * 存在的意义：`shell: "system"` 与 `motion: "system"` 必须**跟着系统实时变**，
 * 否则用户从系统设置里切了深色，编辑器还停在浅色。
 * 监听器缺失（老浏览器 / jsdom）时返回**同一个**退订函数而不是新建一个，
 * 调用方 cleanup 里无条件调用即可，不会炸。
 */
export function watchSystemPrefs(onChange: () => void): () => void {
  const subs: Array<() => void> = []
  for (const q of [DARK_QUERY, REDUCE_QUERY]) {
    const m = mql(q)
    if (!m) continue
    if (typeof m.addEventListener === "function") {
      m.addEventListener("change", onChange)
      subs.push(() => m.removeEventListener?.("change", onChange))
    } else if (typeof m.addListener === "function") {
      // Safari < 14 只有旧的 addListener 接口
      m.addListener(onChange)
      subs.push(() => m.removeListener?.(onChange))
    }
  }
  if (!subs.length) return () => void 0
  return () => {
    for (const off of subs) off()
  }
}

/* ────────────────────────── 主界面深浅 ────────────────────────── */

/**
 * 把已保存的深浅偏好**在首帧之前**落到根元素上，供比 `Palette` 的
 * `usePrefsRuntime` 更早运行的调用方使用（即启动画面）。
 *
 *  两件必须做对、错了都不会报错的事：
 *
 * 1. **属性要写在 `<html>` 上，不是写在被绘制的元素上。** 深色令牌在 `styles.css`
 *    里声明为 `html[data-shell="dark"]{...}`，把 `data-shell` 挂到 `<div>` 上匹配不到
 *    任何规则，所有令牌静默回落到浅色 `:root` 值 —— 启动画面就是这样变成浅灰的，
 *    而应用本身是深色。
 * 2. **兜底是设置项的默认值，不是系统偏好。** `Settings` 的默认 `shell` 是 `"dark"`，
 *    与 `prefers-color-scheme` 无关；这里若去问 `matchMedia`，在浅色系统上就会与
 *    应用本体 disagree。
 *
 * 刻意不复用 `normalizeSettings()`：那会把整个设置 schema 拉进来，而这里只需要一个字段。
 * 显式的 `"system"` 仍交给 `resolveShellScheme` 处理。
 */
export function primeShellTheme(): "light" | "dark" {
  let pref: ShellScheme = "dark"
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) {
      const shell = (JSON.parse(raw) as { shell?: unknown }).shell
      if (shell === "light" || shell === "dark" || shell === "system") pref = shell
    }
  } catch {
    // 读不到就回落默认值，与 normalizeSettings 的处理一致。
  }
  return applyShellPref(pref)
}

/**
 * 把「主界面深浅」偏好落到根元素上。
 *
 *  与「画布内容深色」是**两个独立开关**：这里只写 `<html>` 的属性，
 *   画布那一侧走 `Doc.m3.dark`（M3 令牌，属于作品的一部分），两者互不影响。
 *
 * @returns 实际生效的深浅（`system` 会被解析成 light / dark）
 */
export function applyShellPref(
  pref: ShellScheme,
  root?: HTMLElement | null,
  prefersDark: boolean = systemPrefersDark(),
): "light" | "dark" {
  const scheme = resolveShellScheme(pref, prefersDark)
  const el = root ?? (typeof document === "undefined" ? null : document.documentElement)
  if (el) {
    try {
      el.setAttribute(SHELL_ATTR, scheme)
      // 交给 CSS 兜住滚动条 / 原生表单控件 / 画布外的 UA 底色
      el.style.setProperty("color-scheme", scheme)
    } catch {
      void 0
    }
  }
  return scheme
}

/* ────────────────────────── 动效强度 ────────────────────────── */

/**
 * 把「动效强度」偏好落成根元素上的 `data-motion`。
 *
 *  **只写属性，不写通配规则**。降级规则住在 `styles.css` 末尾的
 *   `[data-motion="reduced"]` 块里，逐个类名精确列举（AGENTS.md 明令禁止
 *   `@media (prefers-reduced-motion: reduce){ *{animation:none!important} }`）。
 *   `full` 不去覆盖系统级的 `@media` 规则 —— 那是操作系统的可访问性选择，
 *   页面强行反着来是错的（见 SettingsPanel 的注释）。
 *
 * @returns 是否应当按「减弱」渲染
 */
export function applyMotionPref(
  pref: MotionPref,
  root?: HTMLElement | null,
  prefersReduced: boolean = systemPrefersReduced(),
): boolean {
  const reduced = resolveMotion(pref, prefersReduced)
  const el = root ?? (typeof document === "undefined" ? null : document.documentElement)
  if (el) {
    try {
      el.setAttribute(MOTION_ATTR, reduced ? "reduced" : "full")
    } catch {
      void 0
    }
  }
  return reduced
}

/* ────────────────────────── 界面语言 ────────────────────────── */

/**
 * 偏好里的 `lang`：空串 = 跟随浏览器，其余四种用语言自称（见 `settings-shared.LANGS`）。
 * 这里只负责**算出要切到哪个 Locale**，真正的 `setLocale` 由调用方注入
 * （本文件不 import React，g11n 的状态在 Provider 里）。
 */
export function resolveLocalePref(lang: string, nav?: { language?: string; languages?: readonly string[] }): Locale {
  if (isLocale(lang)) return lang
  const n = nav ?? (typeof navigator === "undefined" ? undefined : navigator)
  return detectLocale(n)
}

/* ────────────────────────── 本地存储 ────────────────────────── */

export interface StorageStats {
  entries: number
  bytes: number
}

const safeStorage = (): Storage | null => {
  try {
    if (typeof localStorage === "undefined") return null
    return localStorage
  } catch {
    // Safari 隐私模式等场景访问 localStorage 直接抛
    return null
  }
}

/**
 * 统计本站在 localStorage 里占了多少（只数 `easy-to-design-` 前缀的键）。
 *
 *  显式传 `null` 表示「没有存储」（测试 / 隐私模式），所以判的是 `undefined`
 *   而不是 `??` —— 理由同 `lib/settings.ts` 的 `resolveStorage()`。
 */
export function storageStats(storage?: Pick<Storage, "length" | "key" | "getItem"> | null): StorageStats {
  const st = storage !== undefined ? storage : safeStorage()
  if (!st) return { entries: 0, bytes: 0 }
  try {
    let entries = 0
    let bytes = 0
    for (let i = 0; i < st.length; i++) {
      const k = st.key(i)
      if (!k || !k.startsWith(STORAGE_PREFIX)) continue
      entries++
      const v = st.getItem(k)
      if (typeof v === "string") bytes += k.length + v.length
    }
    return { entries, bytes }
  } catch {
    return { entries: 0, bytes: 0 }
  }
}

/**
 * 清空本站在 localStorage 里的全部数据（按前缀扫，不碰同域下别人的键）。
 * @returns 实际删掉的条数
 */
export function clearLocalData(storage?: Pick<Storage, "length" | "key" | "removeItem"> | null): number {
  const st = storage !== undefined ? storage : safeStorage()
  if (!st) return 0
  try {
    const doomed: string[] = []
    for (let i = 0; i < st.length; i++) {
      const k = st.key(i)
      if (k && k.startsWith(STORAGE_PREFIX)) doomed.push(k)
    }
    for (const k of doomed) st.removeItem(k)
    return doomed.length
  } catch {
    return 0
  }
}

/**
 * 触发一次文件下载（导出偏好走它）。
 *
 *  刻意用 `data:` URL 而不是 `Blob` + `createObjectURL`。两个理由：
 *   1. `URL.revokeObjectURL` 的时机极难断言 —— 立刻 revoke 会被部分浏览器取消下载，
 *      不 revoke 又会漏一个对象 URL；`data:` 根本没有这个生命周期。
 *   2. `createObjectURL(new Blob(...))` 在 jsdom 里会抛（Blob 内部依赖未实现的
 *      canvas 路径），于是「导出」这条链路在测试里根本跑不到。
 *   导出的内容是几 KB 的偏好 JSON，`data:` 的长度上限绰绰有余。
 *
 *  `doc` 判的是 `undefined` 而不是 `?? null` —— 与 `lib/settings.ts` 的
 *   `resolveStorage()` 同一个坑：显式传 `null` 表示「没有 DOM，别碰全局」，
 *   用 `??` 会把显式的 null 又回退到真实 `document`，于是测试里的 null 变成摆设。
 *
 * @returns 是否真的触发了下载（拿不到 DOM 时返回 false，不抛错）
 */
export function downloadTextFile(name: string, text: string, doc?: Document | null): boolean {
  const d = doc !== undefined ? doc : typeof document === "undefined" ? null : document
  if (!d) return false
  try {
    const a = d.createElement("a")
    a.href = "data:application/json;charset=utf-8," + encodeURIComponent(text)
    a.download = name
    a.rel = "noopener"
    a.click()
    return true
  } catch {
    return false
  }
}

/** 导出偏好的文件名（带日期，便于换设备时对版本） */
export function settingsFileName(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0")
  return `etd-settings-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}.json`
}

/* ────────────────────────── 快捷键：g11n 映射 ────────────────────────── */

/**
 * `lib/shortcuts.ts` 的 `group` 是中文字面量（`文件`/`编辑`/…）、
 * `labelKey` 是 `key.<actionId>` 建议名 —— 两者在四语词典里**都不存在**，
 * 直接透传会让英文界面里显示 `key.undo` 和「文件」。
 *
 * 这里把它们映射到**已经存在的**词典键，一个新键都不加：
 * 分组用 `command.catFile/Edit/View`、`set.sec.canvas`、`app.more`；
 * 行文案优先用 `shortcut.*`，其次 `toolbar.*` / `app.*` / `ai.*` / `theme.*`。
 * 映射不到的（switch-page / zoom-in / history-back 这类）
 * 交回 `ShortcutsSection` 回落成 actionId —— 显示成 kebab-case 好过显示一个不存在的键。
 */
export const SHORTCUT_GROUP_I18N: Readonly<Record<string, string>> = {
  文件: "command.catFile",
  编辑: "command.catEdit",
  视图: "command.catView",
  画布: "set.sec.canvas",
  其他: "app.more",
}

const SHORTCUT_LABEL_I18N: Readonly<Record<string, string>> = {
  save: "shortcut.save",
  open: "toolbar.openProject",
  export: "shortcut.export",
  "share-link": "toolbar.share",
  "new-page": "app.new",
  "delete-page": "app.delete",
  versions: "project.title",
  "import-agent": "project.agentImport",
  undo: "shortcut.undo",
  redo: "shortcut.redo",
  copy: "app.copy",
  cut: "shortcut.cut",
  paste: "shortcut.paste",
  duplicate: "shortcut.duplicate",
  "select-all": "shortcut.selectAll",
  group: "shortcut.group",
  ungroup: "shortcut.ungroup",
  delete: "app.delete",
  tidy: "toolbar.tidy",
  "lint-fix": "lint.title",
  "cmd-palette": "shortcut.command",
  help: "toolbar.help",
  preview: "shortcut.preview",
  "exit-run": "toolbar.exitRun",
  fit: "shortcut.fit",
  "nudge-left": "shortcut.nudge",
  "nudge-right": "shortcut.nudge",
  "nudge-up": "shortcut.nudge",
  "nudge-down": "shortcut.nudge",
  pan: "shortcut.pan",
  "ai-send": "ai.send",
  "save-png": "toolbar.png",
  "theme-dark": "theme.dark",
  "theme-light": "theme.light",
}

/** 一个 actionId 在设置面板里该显示的分组 g11n 键；未知分组回落 `app.more`。 */
export function shortcutGroupKey(group: string): string {
  return SHORTCUT_GROUP_I18N[group] ?? "app.more"
}

/** 一个 actionId 在设置面板里该显示的文案 g11n 键；映射不到返回 `undefined`（由调用方回落成 id）。 */
export function shortcutLabelKey(actionId: string): string | undefined {
  return SHORTCUT_LABEL_I18N[actionId]
}
