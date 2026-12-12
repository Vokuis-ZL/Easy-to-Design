/**
 * 用户偏好（设置面板）的单一模型 + 持久化。
 *
 * 为什么要独立成文件：偏好是**工作台级**的（跟这台机器的这个浏览器走），
 * 不是工程数据。所以它**刻意不进 `Doc`** —— 与回收站同一个理由（见 `store/trash.ts`）：
 * `Doc` 会进工程文件、分享链接、IR 导出与自检 lint，把偏好塞进去会一路污染那些路径。
 *
 * 与 `M3Theme` 的分工（这是最容易搞混的一点）：
 * - `M3Theme`（在 `Doc` 里）= **作品的一部分**，会跟着工程文件走、会被导出成代码令牌。
 *   例如「画布内容的深浅」改了它，因为画布就是用户的作品。
 * - 这里的 `Settings` = **工具的偏好**，只影响编辑器自己，不影响作品。
 *   例如「主界面深浅」只换 CSS 令牌；「减弱动效」只关自己的动画。
 *
 * 未知键 / 非法值一律回落默认值，**绝不抛错** —— 老存档与手改的 localStorage 都很常见。
 */

/** 主界面（编辑器外壳）深浅 */
import { ALL_PLATFORMS, type Platform } from "./ir"

export type ShellScheme = "light" | "dark" | "system"
/** 减弱动效：跟随系统 or 强制开 or 强制关 */
export type MotionPref = "system" | "full" | "reduced"
/** 落点吸附强度 */
export type SnapMode = "off" | "light" | "full"

export interface Settings {
  /** 面板版本，用于将来迁移老偏好 */
  v: number

  // ── 外观 ──
  /** 主界面深浅（只影响编辑器外壳，不影响画布内容） */
  shell: ShellScheme
  /** 画布里设计内容的深浅（走 M3 令牌，属于作品的一部分，此处只是入口） */
  canvasDark: boolean
  /** 动效强度 */
  motion: MotionPref
  /** 界面语言，空串表示跟随浏览器 */
  lang: string

  // ── 编辑 ──
  /** 落点吸附 */
  snap: SnapMode
  /**
   * 导出目标。按**项目**记，不按次打开记——
   *
   * 灰度虑：灵感库会因为它而决定是否提供 React 版的 demo
   * 那批就是 React 组件，只有 React 构建能宿主它们。目标若局部在
   * ExportPanel 里，关掉面板就丢了答案，库都问不出来。
   */
  platform: Platform
  /** 是否显示 4dp 网格 */
  showGrid: boolean
  /** 拖动判定阈值（px），低于此值按单击处理 */
  dragSlop: number
  /** 双击组件就地改文字 */
  inlineEdit: boolean

  // ── 画布 ──
  /** 画布缩放是否显示百分比 */
  showZoom: boolean
  /** 画布背景是否显示网格点 */
  canvasGrid: boolean
  /** 组件圆角默认档位 */
  shape: string

  // ── 面板 ──
  /**
   * 左侧 dock 是否收起成只剩 52px 的 rail。
   *
   * 收起**不隐藏 rail**：rail 是唯一的主导航入口，藏掉它就得靠快捷键找回来。
   * 收起的是 `.etd-dockbody`（那张大卡），画布因此多出约 280px。
   *
   *  存这里而不是 `layout.ts`：宽度是**几何**（会被 `clampPanel` 夹取、
   * 要按视口重算），收不收是**偏好**（不参与任何夹取、跨视口不变）。
   * 混进 `LayoutState` 会让 `clampPanel` / `resizePanel` 的纯逻辑被布尔值污染，
   * 也会逼 `layout.test.ts` 五处形状断言全部改。
   */
  dockCollapsed: boolean

  // ── AI ──
  /** 上次用的厂商 id，空串表示未选 */
  vendor: string
  /** 上次用的模型名 */
  model: string
  /** 是否记住 API Key（默认记住；关掉则每次会话要重填） */
  rememberKey: boolean

  // ── 地区 ──
  /** 尺寸单位：px / rem */
  unit: "px" | "rem"
  /** 数字显示：千分位 / 原样 */
  thousands: boolean
  /** 日期格式 */
  dateFormat: "iso" | "local"

  // ── 快捷键（改绑后的覆盖表，见 lib/shortcuts.ts） ──
  /** actionId → 归一化的组合键串 */
  keys: Record<string, string>

  // ── 用法状态（**不是偏好**，见 `settingsEqual` 的排除列表） ──
  /**
   * 命令面板的「最近使用」，最近的在最前，最多 `RECENT_MAX` 条。
   *
   * 放在 `Settings` 里是因为它需要跨会话持久化，**但它不是偏好** ——
   * 所以 `settingsEqual` 把它排除掉：否则「跑过一次命令」会让设置面板
   * 凭空显示"1 个改动"，而用户根本没改任何设置。
   */
  recent: string[]
  /** 首启引导是否已完成或已跳过。同上，属用法状态，不参与"恢复默认"的差异计算。 */
  onboarded: boolean
}

/** 「最近使用」最多保留几条。6 是一屏能一眼扫完的量，再多就退化成第二个列表。 */
export const RECENT_MAX = 6

export const SETTINGS_KEY = "easy-to-design-settings-v1"
export const SETTINGS_VERSION = 1

export const DEFAULT_SETTINGS: Settings = {
  v: SETTINGS_VERSION,
  /*  默认深色（2026-10）。改前是 `system`，于是"跟随系统"的用户在浅色 OS 上
     永远看不到深色外壳的成果 —— 而深色是这套界面的**一等公民**（真黑阶 + 上沿受光都在它上面）。
     浅色仍是完整可选项，设置面板里一键可切，只是不再是默认。 */
  shell: "dark",
  canvasDark: false,
  motion: "system",
  lang: "",
  snap: "full",
  platform: "react",
  showGrid: false,
  dragSlop: 6,
  inlineEdit: true,
  showZoom: true,
  canvasGrid: true,
  shape: "rounded",
  dockCollapsed: false,
  vendor: "",
  model: "",
  rememberKey: true,
  unit: "px",
  thousands: false,
  dateFormat: "iso",
  keys: {},
  recent: [],
  onboarded: false,
}

const clampInt = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Math.round(Number(v))
  if (!Number.isFinite(n)) return d
  return Math.max(lo, Math.min(hi, n))
}

const oneOf = <T extends string>(v: unknown, allowed: readonly T[], d: T): T =>
  (typeof v === "string" && (allowed as readonly string[]).includes(v) ? v : d) as T

/**
 * 把任意输入规整成完整合法的 `Settings`。
 * 逐字段清洗，缺字段补默认、非法值回落 —— 所以老版本存档与手改的值都能安全读入。
 */
export function normalizeSettings(input: unknown): Settings {
  const d = DEFAULT_SETTINGS
  if (!input || typeof input !== "object") return { ...d, keys: {} }
  const o = input as Record<string, unknown>
  const rawKeys = o.keys && typeof o.keys === "object" && !Array.isArray(o.keys) ? (o.keys as Record<string, unknown>) : {}
  const keys: Record<string, string> = {}
  for (const [k, v] of Object.entries(rawKeys)) {
    if (typeof v === "string" && v.trim() && v.length <= 64) keys[k] = v.trim()
  }
  return {
    v: SETTINGS_VERSION,
    shell: oneOf(o.shell, ["light", "dark", "system"] as const, d.shell),
    canvasDark: typeof o.canvasDark === "boolean" ? o.canvasDark : d.canvasDark,
    motion: oneOf(o.motion, ["system", "full", "reduced"] as const, d.motion),
    lang: typeof o.lang === "string" && o.lang.length <= 12 ? o.lang : d.lang,
    snap: oneOf(o.snap, ["off", "light", "full"] as const, d.snap),
    platform: oneOf(o.platform, ALL_PLATFORMS, d.platform),
    showGrid: typeof o.showGrid === "boolean" ? o.showGrid : d.showGrid,
    dragSlop: clampInt(o.dragSlop, 2, 24, d.dragSlop),
    inlineEdit: typeof o.inlineEdit === "boolean" ? o.inlineEdit : d.inlineEdit,
    showZoom: typeof o.showZoom === "boolean" ? o.showZoom : d.showZoom,
    canvasGrid: typeof o.canvasGrid === "boolean" ? o.canvasGrid : d.canvasGrid,
    shape: typeof o.shape === "string" && o.shape.length <= 24 ? o.shape : d.shape,
    // 非布尔一律回落默认：老存档没这个键，手改的值也可能写成 "true"/1
    dockCollapsed: typeof o.dockCollapsed === "boolean" ? o.dockCollapsed : d.dockCollapsed,
    vendor: typeof o.vendor === "string" ? o.vendor.slice(0, 64) : d.vendor,
    model: typeof o.model === "string" ? o.model.slice(0, 96) : d.model,
    rememberKey: typeof o.rememberKey === "boolean" ? o.rememberKey : d.rememberKey,
    unit: oneOf(o.unit, ["px", "rem"] as const, d.unit),
    thousands: typeof o.thousands === "boolean" ? o.thousands : d.thousands,
    dateFormat: oneOf(o.dateFormat, ["iso", "local"] as const, d.dateFormat),
    keys,
    // 最近使用：逐项清洗（字符串、去重、限长），并且**保留顺序**（最近在前）
    recent: Array.isArray(o.recent)
      ? Array.from(
          new Set(
            (o.recent as unknown[])
              .filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 64),
          ),
        ).slice(0, RECENT_MAX)
      : d.recent,
    onboarded: typeof o.onboarded === "boolean" ? o.onboarded : d.onboarded,
  }
}

/**
 * 两份设置是否有"用户可见的差异"（用于提示"未保存"与"恢复默认"）。
 *
 *  `recent` / `onboarded` **故意排除在外**：它们是**用法状态**，不是偏好。
 * 不排除的话，用户只是跑了一次命令、或关掉了一次新手引导，
 * 设置面板就会显示"1 个改动"并点亮「恢复默认」—— 而用户一个设置都没动过。
 */
export function settingsEqual(a: Settings, b: Settings): boolean {
  const ka = Object.keys(a.keys).sort()
  const kb = Object.keys(b.keys).sort()
  if (ka.length !== kb.length) return false
  for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i] || a.keys[ka[i]] !== b.keys[kb[i]]) return false
  const { keys: _ka, recent: _ra, onboarded: _oa, ...ra } = a
  const { keys: _kb, recent: _rb, onboarded: _ob, ...rb } = b
  return JSON.stringify(ra) === JSON.stringify(rb)
}

export function isDefaultSettings(s: Settings): boolean {
  return settingsEqual(s, { ...DEFAULT_SETTINGS, keys: {} })
}

/**
 * 取存储实现。**显式传 `null` 表示"没有存储"**（SSR / 测试要禁用时用），
 * 所以这里判的是 `undefined` 而不是 `?? null` —— 后者会把显式的 null
 * 又回退到真实 localStorage，让"禁用"失效。
 */
function resolveStorage<T extends "getItem" | "setItem" | "removeItem">(
  given: Pick<Storage, T> | null | undefined,
  method: T,
): Pick<Storage, T> | null {
  if (given !== undefined) return given
  if (typeof localStorage === "undefined") return null
  try {
    return localStorage
  } catch {
    // Safari 隐私模式等场景下访问 localStorage 会直接抛
    void method
    return null
  }
}

/** 无 localStorage 环境（SSR / 测试）下安全返回默认值，绝不抛错 */
export function loadSettings(storage?: Pick<Storage, "getItem"> | null): Settings {
  const st = resolveStorage(storage, "getItem")
  if (!st) return { ...DEFAULT_SETTINGS, keys: {} }
  try {
    const raw = st.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS, keys: {} }
    return normalizeSettings(JSON.parse(raw))
  } catch {
    return { ...DEFAULT_SETTINGS, keys: {} }
  }
}

export function saveSettings(s: Settings, storage?: Pick<Storage, "setItem"> | null): boolean {
  const st = resolveStorage(storage, "setItem")
  if (!st) return false
  try {
    st.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(s)))
    return true
  } catch {
    return false
  }
}

export function clearSettings(storage?: Pick<Storage, "removeItem"> | null): boolean {
  const st = resolveStorage(storage, "removeItem")
  if (!st) return false
  try {
    st.removeItem(SETTINGS_KEY)
    return true
  } catch {
    return false
  }
}

/** 深浅偏好合成：把 `system` 解析成实际要用的值 */
export function resolveShellScheme(pref: ShellScheme, prefersDark: boolean): "light" | "dark" {
  if (pref === "light" || pref === "dark") return pref
  return prefersDark ? "dark" : "light"
}

export function resolveMotion(pref: MotionPref, prefersReduced: boolean): boolean {
  if (pref === "full") return false
  if (pref === "reduced") return true
  return prefersReduced
}