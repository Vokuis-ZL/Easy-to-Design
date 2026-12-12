/**
 * 四套皮肤的视觉语言令牌（glass 液态玻璃 / clay 新拟态 / mui M3 素净 / wild 狂野）。
 *
 * 为什么独立成文件：`skin` 以前只喂给 `skinShadow()`，画布里 35 个 kind 里
 * 只有 4 处用到，所以「液态玻璃 / 新拟态 / 狂野」切了等于没切 —— 用户能看到的
 * 只有阴影轻微变化。这里把一套皮肤该有的**全部**属性收成一份纯数据：
 * 圆角倍率、字重偏移、阴影、模糊、玻璃高光、描边、表面填充。
 * 渲染层（`src/m3node.tsx`）只读这份令牌，不再各写各的。
 *
 * 硬约束（AGENTS.md 不变量 4）：**绝不产出 transform**。
 * 画布坐标是 4dp 网格，组件自带 3D 倾斜会让 `snapBox()` 的落点与预览对不上。
 * 倾斜只允许出现在编辑器外壳的卡片上（`src/components/TiltCard.tsx`），不进画布。
 *
 * 纯逻辑模块：不 import React、不 import palette（避免循环依赖），
 * 因此可以被 vitest 直接断言。
 */

export type SkinKey = "glass" | "clay" | "mui" | "wild"

/** 皮肤令牌里唯一需要的调色板字段（结构化声明，避免 import palette 造成循环） */
export interface SkinPaletteLike {
  primary: string
  outline: string
  outlineVariant: string
  surface: string
}

export interface SkinTokens {
  key: SkinKey
  /** 圆角倍率：最终圆角 = round(px * radiusScale)，clay 更圆、wild 更方 */
  radiusScale: number
  /** 字重整体偏移：狂野要超粗，玻璃不动 */
  weightBias: number
  /** 表面（卡片/面板/大按钮）阴影 */
  shadow: string
  /** 小控件（图标按钮/输入框/开关）阴影 */
  shadowSm: string
  /** backdrop-filter 值，空串表示不模糊 */
  blur: string
  /** 玻璃/新拟态的 inset 高光，"none" 表示不加 */
  gloss: string
  /** 描边宽度与线型，不含颜色（颜色由 skinBorderColor 按调色板决定） */
  border: string
  /** 叠加在调色板底色之上的表面填充层 */
  surfaceFill: string
  /** 描边色取调色板的哪个角色 */
  borderRole: "none" | "outline" | "outlineVariant"
}

const T: Record<SkinKey, SkinTokens> = {
  glass: {
    key: "glass",
    radiusScale: 1.15,
    weightBias: 0,
    shadow: "0 8px 24px rgba(11,42,91,.16)",
    shadowSm: "0 2px 8px rgba(11,42,91,.12)",
    blur: "blur(14px) saturate(180%)",
    gloss: "inset 0 1px 0 rgba(255,255,255,.85)",
    border: "1px solid",
    surfaceFill: "rgba(255,255,255,.55)",
    borderRole: "outlineVariant",
  },
  /**
   * clay = **拟态玻璃**（2026-10 重做，参照 skyline-launcher 的 `.glass-soft`）。
   *
   * 改前是新拟态：双向硬阴影 + 不透明白渐变 + 无模糊无描边。问题是「表面是实心的」——
   * 叠在画布上像贴纸而不是一层玻璃。现在取 skyline 的值：
   * 模糊 22px/饱和 1.55、表面 rgba(255,255,255,.55)、1px 描边、阴影只往下 +
   * 顶部内高光。双向硬阴影是新拟态的标志，留着就还是新拟态。
   */
  clay: {
    key: "clay",
    // 1.25 而不是 1.15：1.15 与 glass 完全相同，四套皮肤就只剩 3 种圆角了
    // （node.test.tsx 的「四套皮肤圆角互不相同」正是守这条）。
    radiusScale: 1.25,
    weightBias: 0,
    // 投影只写下投那一半：内高光由 `gloss` 统一加（两处都写会叠出两条相同的 inset）
    shadow: "0 12px 32px -12px rgba(0,0,0,.30)",
    shadowSm: "0 8px 24px -12px rgba(0,0,0,.22)",
    blur: "blur(22px) saturate(1.55)",
    gloss: "inset 0 1px 0 rgba(255,255,255,.28),inset 0 -1px 0 rgba(255,255,255,.06)",
    border: "1px solid",
    surfaceFill: "rgba(255,255,255,.55)",
    borderRole: "outlineVariant",
  },
  mui: {
    key: "mui",
    radiusScale: 1,
    weightBias: 0,
    shadow: "0 1px 2px rgba(0,0,0,.16),0 2px 6px rgba(0,0,0,.1)",
    shadowSm: "0 1px 2px rgba(0,0,0,.18)",
    blur: "",
    gloss: "none",
    border: "1px solid",
    surfaceFill: "none",
    borderRole: "outlineVariant",
  },
  wild: {
    key: "wild",
    radiusScale: 0.55,
    weightBias: 200,
    shadow: "6px 6px 0 #0B57D0",
    shadowSm: "3px 3px 0 #0B57D0",
    blur: "",
    gloss: "none",
    border: "2px solid",
    surfaceFill: "#FFFFFF",
    borderRole: "none",
  },
}

export const SKIN_KEYS: readonly SkinKey[] = ["glass", "clay", "mui", "wild"]

/** 默认皮肤。未知 key 一律回落到它，绝不抛错 —— 存档里的旧 ThemeKey 也可能是野值。 */
export const DEFAULT_SKIN: SkinKey = "glass"

export function isSkinKey(v: unknown): v is SkinKey {
  return typeof v === "string" && (SKIN_KEYS as readonly string[]).includes(v)
}

export function skinTokens(key: string): SkinTokens {
  return isSkinKey(key) ? T[key] : T[DEFAULT_SKIN]
}

/** 圆角：正数按倍率缩放，999（胶囊）原样保留，负数/NaN 归零 */
export function skinRadius(key: string, px: number): number {
  if (!Number.isFinite(px)) return 0
  if (px >= 999) return 999
  return Math.max(0, Math.round(px * skinTokens(key).radiusScale))
}

/** 字重：上限 900，超粗也不会溢出 CSS 合法区间 */
export function skinWeight(key: string, base: number): number {
  const n = base + skinTokens(key).weightBias
  if (!Number.isFinite(n)) return 400
  return Math.min(900, Math.max(100, Math.round(n)))
}

export function skinBorderColor(key: string, p: SkinPaletteLike): string {
  const role = skinTokens(key).borderRole
  if (role === "none") return ""
  if (role === "outline") return p.outline
  return p.outlineVariant
}

/** 完整描边声明，例如 `"1px solid #CFCFCF"`；不需要描边时返回 "none" */
export function skinBorder(key: string, p: SkinPaletteLike): string {
  const tk = skinTokens(key)
  if (tk.borderRole === "none" || tk.border === "none") return "none"
  return tk.border + " " + skinBorderColor(key, p)
}

/** 表面底色 = 调色板底色 + 皮肤填充层；clay/wild 需要拼 gradient 或纯色覆盖 */
export function skinSurface(key: string, base: string): string {
  const fill = skinTokens(key).surfaceFill
  if (fill === "none" || !fill) return base
  if (fill.startsWith("linear-gradient")) return fill + "," + base
  return fill
}

/** backdrop-filter + box-shadow 合成，供需要同时上模糊与阴影的表面使用 */
export function skinSurfaceEffect(key: string, p: SkinPaletteLike): { backdropFilter?: string; boxShadow: string } {
  const tk = skinTokens(key)
  const shadows = [tk.shadow, tk.gloss !== "none" ? tk.gloss : ""].filter(Boolean).join(",")
  const border = skinBorder(key, p)
  const withBorder = border === "none" ? shadows : shadows + "," + border
  return { backdropFilter: tk.blur || undefined, boxShadow: withBorder }
}