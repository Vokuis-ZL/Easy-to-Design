/**
 * 设置面板分区的**共享契约与纯逻辑**（无 React 依赖）。
 *
 * 为什么要单独一个文件：
 * - AGENTS.md 铁律「组件文件只导出组件」——`SectionProps` / `ShortcutLike` 这些类型
 *   与分段元数据表若写在 `.tsx` 里，`react-refresh/only-export-components` 会报警。
 * - 拖动阈值的夹取是纯计算，放 `src/lib` 之外但仍可被 vitest 直接覆盖。
 *
 * 本文件**不 import 任何组件**，也不 import g11n —— 文案一律由调用方通过
 * props.t 注入，所以这套分区组件可以脱离 `G11nProvider` 独立测试。
 */

import type { MotionPref, Settings, ShellScheme, SnapMode } from "../../lib/settings"
//  **只引类型**：`Conflict` 在编译期就消失，所以本文件对 `lib/shortcuts` 仍然是**零运行时依赖**
// （与文件头注释一致）。形状只写一份，改契约层时这里跟着走。
import type { Conflict } from "../../lib/shortcuts"

/** 改绑 UI 用的冲突条目 = `lib/shortcuts` 的 `findConflicts()` 输出 */
export type ShortcutConflict = Conflict

/** 调用方注入的翻译函数（与 `useG11n().t` 同签名） */
export type TFn = (key: string, vars?: Record<string, string | number>) => string

/** 6 个分区（+ 快捷键表）统一的受控 props：`onChange` 回传**部分 patch** */
export interface SectionProps {
  value: Settings
  onChange: (patch: Partial<Settings>) => void
  t: TFn
}

/* ────────────────────────── 拖动阈值 ────────────────────────── */

/** 拖动判定阈值下限（px）。低于 2 会让"按住就想拖"，单击几乎点不中 */
export const SLOP_MIN = 2
/** 上限 24：再大就要"甩"才拖得动，落点会明显失准 */
export const SLOP_MAX = 24
/** 默认值取自 `DEFAULT_SETTINGS`，不重抄一份 */
export const SLOP_DEFAULT = 6

/**
 * 把任意输入夹成合法的 `dragSlop`。
 * 与 `normalizeSettings()` 里的 `clampInt` 同一套语义（2..24、四舍五入、
 * 非有限数回落默认），单独暴露是为了让输入框在**提交前**就能拿到夹好的值。
 */
export function clampSlop(v: unknown): number {
  const n = Math.round(Number(v))
  if (!Number.isFinite(n)) return SLOP_DEFAULT
  return Math.max(SLOP_MIN, Math.min(SLOP_MAX, n))
}

/** 空串 / 纯空白不算"用户想改成 0"，交给调用方跳过提交 */
export function isBlankDraft(raw: string): boolean {
  return raw.trim() === ""
}

/* ────────────────────────── 语言选项 ────────────────────────── */

/** 空串 = 跟随浏览器（与 `Settings.lang` 的约定一致） */
export const LANG_AUTO = ""
/** 其余四种用**语言自称**（endonym），不跟随界面语言切换 */
export const LANGS: readonly { value: string; label: string }[] = [
  { value: LANG_AUTO, label: "" },
  { value: "zh", label: "中文" },
  { value: "en", label: "English" },
  { value: "ja", label: "日本語" },
  { value: "ko", label: "한국어" },
]

/** 圆角档位：`Settings.shape` 是 `string`，这里只认这三个，别的值一律回落到 rounded */
export const SHAPES = ["square", "rounded", "full"] as const
export type ShapeOpt = (typeof SHAPES)[number]
export function normalizeShape(v: string): ShapeOpt {
  return (SHAPES as readonly string[]).includes(v) ? (v as ShapeOpt) : "rounded"
}

export const SHELLS: readonly ShellScheme[] = ["light", "dark", "system"]
export const MOTIONS: readonly MotionPref[] = ["system", "full", "reduced"]
export const SNAPS: readonly SnapMode[] = ["off", "light", "full"]
export const UNITS = ["px", "rem"] as const
export const DATES = ["iso", "local"] as const

/* ────────────────────────── 快捷键（可选注入）────────────────────────── */

/**
 * 快捷键表的一条。**刻意不 import `lib/shortcuts`**：
 * 那张表还在别的分支上施工，这里保持零依赖，由调用方把 `SHORTCUTS` 传进来。
 * 结构化后的 `ShortcutLike` 与 `lib/shortcuts` 的 `Shortcut` 字段一一对应，
 * 调用方可以直接 `shortcuts={SHORTCUTS}` 传（结构兼容即可）。
 */
export interface ShortcutLike {
  /** actionId，同时是 `Settings.keys` 的键 */
  id: string
  /** 默认组合键的**显示**串，如 "Ctrl+Z"（由调用方格式化好） */
  combo: string
  /** 分组的 g11n 键，如 "set.grp.edit" */
  group: string
  /** 行文案 g11n 键；留空则只显示 combo */
  labelKey?: string
  /** 组内排序，小的在前；留空按传入顺序 */
  order?: number
}

/** 冲突的 actionId 集合（由调用方的 `findConflicts()` 得出） */
export type ShortcutConflicts = ReadonlySet<string> | readonly string[]

export function hasConflict(conflicts: ShortcutConflicts | undefined, id: string): boolean {
  if (!conflicts) return false
  // 不能用 `Array.isArray` 收窄：`readonly string[]` 不是它认的数组类型，会两边都不收窄
  if (conflicts instanceof Set) return conflicts.has(id)
  for (const c of conflicts) if (c === id) return true
  return false
}

/** 有效组合键 = 用户改绑覆盖 > 默认值 */
export function comboOf(s: ShortcutLike, keys: Record<string, string> | undefined): string {
  const over = keys ? keys[s.id] : undefined
  return over && over.trim() ? over.trim() : s.combo
}

/* ────────────────────────── 快捷键：改绑交互的纯逻辑 ────────────────────────── */

/**
 * `ShortcutConflicts`（Set | 数组 | undefined）→ `Set<string>`。
 *
 * 调用方常要把它和「自己算出来的冲突」并起来用（注入的那份只有 id、没有详情），
 * 逐个调用方写一遍 `instanceof Set` 收窄只会写出第二种真相，所以收在这里。
 */
export function conflictIdsOf(conflicts: ShortcutConflicts | undefined): Set<string> {
  const out = new Set<string>()
  if (!conflicts) return out
  // Set 与 readonly 数组都可迭代，不需要 `Array.isArray` 收窄
  for (const id of conflicts) out.add(id)
  return out
}

/** 某一行参与的**全部**冲突（`findConflicts` 的每条冲突本身就含双方，所以查一次就够） */
export function conflictsOf(list: readonly ShortcutConflict[] | undefined, id: string): ShortcutConflict[] {
  if (!list || !id) return []
  return list.filter((c) => c.actionIds.indexOf(id) >= 0)
}

/**
 * 与 `id` 撞键的**其它** actionId（不含自己），去重 + 排序。
 *
 * 为什么要「排序」：`Conflict.actionIds` 已排序，但一个 action 可能同时撞两条不同组合键，
 * 不排序的话渲染出的说明文字顺序会跟着输入顺序漂，测试也断不稳。
 */
export function conflictPeersOf(list: readonly ShortcutConflict[] | undefined, id: string): string[] {
  const out = new Set<string>()
  for (const c of conflictsOf(list, id)) {
    for (const other of c.actionIds) if (other !== id) out.add(other)
  }
  return [...out].sort()
}

/** 这一行有没有被用户改绑 —— 决定「恢复」入口是启用还是 `disabled`（位置稳定优先于省一个像素） */
export function isRebound(keys: Record<string, string> | undefined, id: string): boolean {
  const v = keys ? keys[id] : undefined
  return typeof v === "string" && v.trim() !== ""
}

/** 改绑条数：驱动「全部恢复默认」的禁用态与汇总提示 */
export function countRebound(keys: Record<string, string> | undefined): number {
  if (!keys || typeof keys !== "object") return 0
  let n = 0
  for (const k of Object.keys(keys)) if (isRebound(keys, k)) n++
  return n
}

/**
 * 两份覆盖表内容是否相同（**与键的插入顺序无关**）。
 *
 * 存在的理由：`applyBinding` / `resetBinding` 永远返回**新对象**（浅拷贝），
 * 所以「用户把 undo 又改成它已经是的那个键」也会产出一个 patch。
 * 不挡掉的话偏好会白写一次、`settingsEqual` 还会误报「有改动」，
 * 「快捷键」分区顶部的「有改动的分区」药丸也会跟着冒出来。
 */
export function sameKeys(a: Record<string, string> | undefined, b: Record<string, string> | undefined): boolean {
  const left = a ?? {}
  const right = b ?? {}
  const ka = Object.keys(left).sort()
  const kb = Object.keys(right).sort()
  if (ka.length !== kb.length) return false
  for (let i = 0; i < ka.length; i++) {
    if (ka[i] !== kb[i]) return false
    if (left[ka[i]] !== right[kb[i]]) return false
  }
  return true
}

/** 把 `ShortcutLike[]` 按 group 聚成有序的 `Map`，保持首次出现顺序 */
export function groupShortcuts(list: readonly ShortcutLike[]): Map<string, ShortcutLike[]> {
  const out = new Map<string, ShortcutLike[]>()
  for (const s of list) {
    const arr = out.get(s.group)
    if (arr) arr.push(s)
    else out.set(s.group, [s])
  }
  for (const arr of out.values()) {
    if (arr.some((x) => typeof x.order === "number")) {
      arr.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    }
  }
  return out
}

/* ────────────────────────── 数据区 ────────────────────────── */

/** 危险动作。`cache` 与 `reset` 都要二次确认，`export` / `import` 不要 */
export type DataAction = "cache" | "reset" | "export" | "import"

/** 存储占用（可选 —— 调用方不传就不显示这一行） */
export interface DataStats {
  entries: number
  bytes?: number
}

export interface DataSectionProps extends SectionProps {
  /** 危险动作回调。**不传就退化成纯展示**（按钮仍然渲染，只是点了没有副作用） */
  onDanger?: (action: DataAction) => void
  /** 当前存储占用条目数；不传 = 不显示 */
  stats?: DataStats
  /** 导出回调：给了就把当前设置序列化交给它（不传则按钮 disabled） */
  onExport?: (json: string) => void
  /** 导入回调：收到 textarea 里的原始 JSON 文本 */
  onImport?: (json: string) => boolean | void
}

export interface AiSectionProps extends SectionProps {
  /** 「去 AI 面板」跳转；不传就只显示一句提示文字 */
  onOpenAi?: () => void
}

export interface ShortcutsSectionProps extends SectionProps {
  /** 由调用方注入的快捷键表（通常是 `lib/shortcuts` 的 `SHORTCUTS`）。不传 = 空态 */
  shortcuts?: readonly ShortcutLike[]
  /**
   * 外部算好的冲突 **id 集合**（可选）。分区**自己也会**用 `findConflicts(value.keys)` 算一遍，
   * 两份取并集：注入的那份只有 id、没有「与谁冲突」的详情，自算的那份才有。
   * 不注入也不影响标红 —— 生产路径里 `SettingsPanel` 传的就是同一份注册表算出来的。
   */
  conflicts?: ShortcutConflicts
}

/* ────────────────────────── 分区元数据（供主 agent 做 tab 条）────────────────────────── */

export interface SettingsSectionMeta {
  id: string
  /** 必须在仓库的 `LUCIDE_NAMES`（467 个裁剪子集）里，否则静默渲染成空白 */
  icon: string
  labelKey: string
}

export const SETTINGS_SECTIONS: readonly SettingsSectionMeta[] = [
  { id: "appearance", icon: "sun", labelKey: "set.sec.appearance" },
  { id: "editor", icon: "gauge", labelKey: "set.sec.editor" },
  { id: "canvas", icon: "frame", labelKey: "set.sec.canvas" },
  { id: "data", icon: "database-backup", labelKey: "set.sec.data" },
  { id: "ai", icon: "bot", labelKey: "set.sec.ai" },
  { id: "locale", icon: "chevrons-left-right", labelKey: "set.sec.locale" },
  { id: "shortcuts", icon: "keyboard", labelKey: "set.sec.shortcuts" },
]
