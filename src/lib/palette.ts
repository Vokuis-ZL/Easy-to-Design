import { DEFAULT_PRESET, PRESETS, darkPresetOf } from "../material"
import type { M3Theme } from "../types"
import { contrastRatio, fixOnColor, hexToLch, mix, tone, type Palette } from "./color"
import { fontStack } from "./fonts"
import { skinTokens } from "./skins"

export function lum(hex: string): number {
  const h = String(hex).replace("#", "")
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h
  const r = Number.parseInt(v.slice(0, 2), 16) / 255
  const g = Number.parseInt(v.slice(2, 4), 16) / 255
  const b = Number.parseInt(v.slice(4, 6), 16) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** 品牌推导所需的最小结构（`src/brands.ts` 的 `Brand` 天然满足） */
export interface BrandSeed {
  primary: string
  bg: string
  ink: string
  dark: boolean
}

/** `Palette` 之上再补 secondary / tertiary / background，供导出器与自检复用 */
export interface BrandPalette extends Palette {
  secondary: string
  tertiary: string
  background: string
}

// 绝对通用族：栈必须以其中一个收尾才真正有兜底（system-ui / ui-* 不是绝对兜底）
const TERMINAL_GENERICS = ["sans-serif", "serif", "monospace", "cursive", "fantasy"]

const isHex6 = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v)

/** 归一到 6 位大写十六进制；非 hex 一律回落到 fallback（绝不把脏值写进产物） */
function normHex(v: string | undefined | null, fallback: string): string {
  const s = String(v ?? "").trim()
  if (isHex6(s)) return s.toUpperCase()
  const m = /^#?([0-9a-f]{3})$/i.exec(s)
  if (m) return ("#" + m[1].split("").map((c) => c + c).join("")).toUpperCase()
  return fallback
}

/** 在给定底色上取一个够对比的文字色（≥4.5:1），不够就往黑/白推 */
function onFor(bg: string, h: number, c: number, dark: boolean): string {
  const light = tone(dark ? 97 : 12, Math.min(c, 6), h)
  const deep = tone(dark ? 14 : 96, Math.min(c, 6), h)
  if (contrastRatio(bg, light) >= 4.5 && contrastRatio(bg, deep) >= 4.5) {
    return contrastRatio(bg, light) >= contrastRatio(bg, deep) ? light : deep
  }
  return fixOnColor(bg, light, "#FFFFFF", "#111111")
}

export interface BrandPaletteOptions {
  contrast?: "standard" | "medium" | "high"
}

/**
 * 品牌 → 完整语义色板。纯函数、确定性（同品牌同输出），只用 OKLCH 层面的
 * 明度 / 彩度 / 色相运算，不含任何品牌专属硬编码表。
 *
 * 规则一句话：`dark` 决定一切往哪边走 —— 深色品牌容器逐级 +L 变亮、文字压到高亮度、
 * outline 用低对比描边；浅色品牌容器逐级 −L 变暗、文字压深。primaryContainer /
 * secondary(+30°) / tertiary(+60°) / error(固定 25° 红色相) 都与 primary 同源。
 */
export function brandPalette(brand: BrandSeed, opts: BrandPaletteOptions = {}): BrandPalette {
  const dark = !!brand.dark
  const boost = opts.contrast === "high" ? 1 : opts.contrast === "medium" ? 0.6 : 0
  const primary = normHex(brand.primary, dark ? "#D0BCFF" : "#6750A4")
  const surface = normHex(brand.bg, dark ? "#141218" : "#FFFBFE")
  const ink = normHex(brand.ink, dark ? "#E6E0E9" : "#1C1B1F")

  const pLch = hexToLch(primary) || { L: 50, C: 40, h: 300 }
  const sLch = hexToLch(surface) || { L: dark ? 15 : 98, C: 4, h: pLch.h }
  const iLch = hexToLch(ink) || { L: dark ? 93 : 18, C: 4, h: pLch.h }
  const h = pLch.h
  const c = Math.min(pLch.C, 0.32)
  const cn = Math.min(sLch.C, 0.05)
  const cyc = (dh: number) => ((h + dh) % 360 + 360) % 360

  // 容器阶梯（Lab L 为 0..100）：深色品牌从 surface 起 +L 往上走，浅色品牌 −L 往下走
  const steps = dark ? [2.5, 5, 7.5, 10.5] : [1.8, 4, 6.5, 9.5]
  const container = (i: number) => {
    const l = Math.max(0, Math.min(100, sLch.L + (dark ? steps[i] : -steps[i])))
    return tone(l, Math.max(cn, 0.006), sLch.h)
  }
  const surfaceContainerLow = container(0)
  const surfaceContainer = container(1)
  const surfaceContainerHigh = container(2)
  const surfaceContainerHighest = container(3)

  // 文字：onSurface 用品牌 ink，容差不达标就推到极端明度
  let onSurface = tone(iLch.L, iLch.C, iLch.h)
  if (contrastRatio(surface, onSurface) < 4.5 + boost * 2) onSurface = onFor(surface, iLch.h, iLch.C, dark)
  let onSurfaceVariant = tone(dark ? 82 - boost * 6 : 40 + boost * 10, Math.min(iLch.C, 0.03), iLch.h)
  if (contrastRatio(surface, onSurfaceVariant) < 4.5) onSurfaceVariant = onFor(surface, iLch.h, 0, dark)

  const primaryContainer = tone(dark ? 34 : 90, c * 0.42, h)
  const onPrimaryContainer = onFor(primaryContainer, h, c, dark)
  const secondary = tone(dark ? 84 : 44, c * 0.5, cyc(30))
  const secondaryContainer = tone(dark ? 33 : 90, c * 0.18, cyc(30))
  const onSecondaryContainer = onFor(secondaryContainer, cyc(30), c, dark)
  const tertiary = tone(dark ? 84 : 44, c * 0.58, cyc(60))
  const tertiaryContainer = tone(dark ? 32 : 90, c * 0.2, cyc(60))
  const onTertiaryContainer = onFor(tertiaryContainer, cyc(60), c, dark)

  const error = tone(dark ? 70 : 48, 0.16, 25)
  const onError = onFor(error, 25, 0.1, dark)

  return {
    primary,
    onPrimary: onFor(primary, h, c, dark),
    primaryContainer,
    onPrimaryContainer,
    secondary,
    secondaryContainer,
    onSecondaryContainer,
    tertiary,
    tertiaryContainer,
    onTertiaryContainer,
    surface,
    background: surface,
    surfaceContainerLow,
    surfaceContainer,
    surfaceContainerHigh,
    surfaceContainerHighest,
    onSurface,
    onSurfaceVariant,
    outline: tone(dark ? 62 : 52, cn, sLch.h),
    outlineVariant: tone(dark ? 34 : 84, cn, sLch.h),
    inverseSurface: tone(dark ? 92 : 22, cn, sLch.h),
    inverseOnSurface: tone(dark ? 20 : 94, cn, sLch.h),
    error,
    onError,
  }
}

/** 该品牌色板上，surfaceContainer 相对 surface 是更亮（dark）还是更暗（浅色） */
export interface PaletteInput {  preset: string
  dark: boolean
  contrast?: string
  brand?: M3Theme["brand"]
}

/** 预设 key 找不着时的回落项（不写死 PRESETS[0]，避免调整顺序就静默换默认） */
function presetEntryOf(key: string): { key: string; p: Palette } {
  return PRESETS.find((x) => x.key === key) || PRESETS.find((x) => x.key === DEFAULT_PRESET) || PRESETS[0]
}

/** 预设 key → 浅色调色板 */
function presetOf(key: string): Palette {
  return presetEntryOf(key).p
}

/**
 * 皮肤对**配色层**的影响。阴影只是皮肤的一小部分 —— 皮肤真正的手感来自
 * 「容器有多跳」「表面有多冷」，不调这一层，用户切皮肤看起来还是几乎没变。
 *
 * 幅度刻意做得很小（都在 10~35% 混色区间内），且**只在 skin 是合法 key 时生效**：
 * `paletteFor(m)` 不传 skin 时逐字节等于改动前的结果（回归基线，见 palette.test.ts）。
 *
 * - `wild` 狂野霓虹：容器往主色推一档，高对比厚涂。
 * - `clay` 新拟态：容器往 surface 拉一点、降饱和，软塌塌的塑料感。
 * - `glass` 液态玻璃：`surface*` 叠一点冷调，配合 backdrop-filter 的通透感。
 * - `mui` / 未知 / 未传：原样返回，不做任何混色。
 */
function applySkin(p: Palette, skin: string | undefined): Palette {
  if (skin !== "wild" && skin !== "clay" && skin !== "glass") return p
  const out: Palette = { ...p }
  if (skin === "wild") {
    out.primaryContainer = mix(p.primaryContainer, p.primary, 0.22)
    out.secondaryContainer = mix(p.secondaryContainer, p.primary, 0.16)
    out.tertiaryContainer = mix(p.tertiaryContainer, p.primary, 0.16)
  } else if (skin === "clay") {
    out.primaryContainer = mix(p.primaryContainer, p.surface, 0.28)
    out.secondaryContainer = mix(p.secondaryContainer, p.surface, 0.3)
    out.tertiaryContainer = mix(p.tertiaryContainer, p.surface, 0.3)
  } else {
    const COOL = "#E6EEFA"
    out.surface = mix(p.surface, COOL, 0.3)
    out.surfaceContainerLow = mix(p.surfaceContainerLow, COOL, 0.34)
    out.surfaceContainer = mix(p.surfaceContainer, COOL, 0.38)
    out.surfaceContainerHigh = mix(p.surfaceContainerHigh, COOL, 0.42)
    out.surfaceContainerHighest = mix(p.surfaceContainerHighest, COOL, 0.46)
  }
  return out
}

/**
 * 主题 → 语义色板。
 * @param skin 可选皮肤 key（`glass` / `clay` / `mui` / `wild`）。缺省或非法时
 *             **与加这个参数之前逐字节一致**，向后兼容所有既有调用点。
 */
export function paletteFor(m: PaletteInput, skin?: string): Palette {
  const contrast = (m.contrast === "medium" || m.contrast === "high" ? m.contrast : "standard") as
    | "standard"
    | "medium"
    | "high"

  if (m.brand) {
    const b = m.brand
    // 品牌自带 dark：语义色往亮处还是暗处走由品牌决定（老数据没有 dark 时回落到主题开关）
    const brandDark = typeof (b as { dark?: boolean }).dark === "boolean" ? !!(b as { dark?: boolean }).dark : m.dark
    const derived = brandPalette({ primary: b.primary, bg: b.bg, ink: b.ink, dark: brandDark }, { contrast })
    // 主色原样保留（品牌给什么就是什么），只让前景自动挑一个够对比的颜色
    const primary = derived.primary
    return applySkin(
      {
        ...derived,
        primary,
        onPrimary: fixOnColor(primary, "#FFFFFF", "#FFFFFF", "#111111"),
      },
      skin,
    )
  }

  const found = presetEntryOf(m.preset)
  // `dark` 只认布尔真值：脏数据（"true" / 1 / {}）一律回落到浅色，绝不产出半深半浅的板子。
  // 深色版走 `darkPresetOf()`：按 M3 dark tone 表**逐角色**推导，不是亮度反转，
  // 也不再是过去那种「只换 surface 家族、primary 家族留着浅色」的半吊子。
  const base = m.dark === true ? darkPresetOf(found.key) : found.p
  return applySkin(base, skin)
}

/** 保证 font-family 以通用族收尾（未来有人塞回不可加载的名字也不会静默失效） */
export function normalizeFontStack(stack: string, fallback: "sans-serif" | "serif" = "sans-serif"): string {
  const parts = String(stack)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
  if (!parts.length) return fallback
  const last = parts[parts.length - 1].toLowerCase().replace(/^["']|["']$/g, "")
  if (!TERMINAL_GENERICS.includes(last)) {
    // 出现 Georgia / Times / Didot 这类衬线名却没收尾时，按内容猜一个收尾族
    const serify = /georgia|times|didot|garamond|palatino|baskerville|book|serif/i.test(stack)
    parts.push(serify ? "serif" : fallback)
  }
  return parts.join(", ")
}

export function fontFor(m: M3Theme): string {
  // Brand fonts win: a brand carries its own typeface and that outranks the theme picker.
  if (m.brand && m.brand.font) {
    const wantsSerif = /serif|georgia|times|didot|garamond|palatino/i.test(m.brand.font)
    return normalizeFontStack(m.brand.font, wantsSerif ? "serif" : "sans-serif")
  }
  // Every id below is a row in `fonts.ts`. Unknown ids (hand-edited docs, older saves)
  // resolve to Roboto there rather than to `undefined`, so a bad value restyles nothing
  // instead of collapsing the design onto the inherited UI font.
  return fontStack(m.font)
}

/**
 * Font stack for a **single component**, falling back to the document theme.
 *
 * Per-component override is why this is separate from `fontFor()`: `fontFor` is the
 * document-level answer and is called once per render pass in `node.tsx`, while this is
 * consulted per node. Keeping them apart means a component with no override costs one
 * `undefined` check, not a registry walk.
 */
export function compFontStack(compFont: string | undefined, m: M3Theme): string {
  return compFont ? fontStack(compFont) : fontFor(m)
}

/**
 * 表面阴影。**转发到 `src/lib/skins.ts` 的令牌表**，不再在 palette 里另写一份。
 * 导出名与签名保持不变（`src/m3node.tsx` 有 4 处 import 它）。
 */
export function skinShadow(skin: string): string {
  return skinTokens(skin).shadow
}

export const SKINS = ["glass", "clay", "mui", "wild"] as const

export const SKIN_LABELS: Record<string, string> = {
  glass: "液态玻璃",
  clay: "新拟态",
  mui: "简洁方形",
  wild: "狂野霓虹",
}

export function seedOf(m: M3Theme): string {
  if (m.brand && m.brand.primary) return m.brand.primary
  return presetOf(m.preset).primary
}
