import { contrastRatio, hexToLch, tone, type Palette } from "./color"

/**
 * 浅色预设 → 深色预设的**逐角色色调推导**。
 *
 * 为什么不做「亮度反转」：反转只搬 L，不搬角色语义。浅色里 `primaryContainer` 是
 * tone 90 的浅蓝、`onPrimaryContainer` 是 tone 10 的深蓝；反转后容器变深、前景变亮，
 * 关系恰好对 —— 但 `surface`（tone 100）与 `surfaceContainerLow`（tone 96）反转后
 * 变成 tone 0 与 tone 4，阶梯方向整个倒过来，卡片会比画布底**更暗**，
 * 「抬升面」在深色下反而看着像凹陷。所以这里给每个角色一张**独立的深色 tone 表**。
 *
 * tone 取值对齐 Material Design 3 baseline 的 dark scheme（standard contrast）：
 * surface 6 → 10/12/17/22 四级抬升；primary 80（浅色下是 40）；容器 30；
 * 容器上的前景 90；outline 60、outlineVariant 30；inverseSurface 90。
 *
 * 色相 / 色度**逐角色从浅色版继承**（primary 取 primary 的 h，surface 取 surface 的 h，
 * container2 / container3 各取自己的 h），所以「森林绿」的深色版仍是绿的、
 * 「砖红」仍是红的，不会 6 套深色全长成一个样。只有中性角色（surface / outline）
 * 强制带上一点主色相 —— 深色下纯灰会显得脏，这是唯一一处刻意偏离继承的地方。
 */

export type Role = keyof Palette

/** 角色 → 深色 tone（Material Design 3 baseline dark，standard contrast） */
export const DARK_TONES: Record<Role, number> = {
  primary: 80,
  onPrimary: 20,
  primaryContainer: 30,
  onPrimaryContainer: 90,
  secondaryContainer: 30,
  onSecondaryContainer: 90,
  tertiaryContainer: 30,
  onTertiaryContainer: 90,
  surface: 6,
  surfaceContainerLow: 10,
  surfaceContainer: 12,
  surfaceContainerHigh: 17,
  surfaceContainerHighest: 22,
  onSurface: 90,
  onSurfaceVariant: 80,
  outline: 60,
  outlineVariant: 30,
  inverseSurface: 90,
  inverseOnSurface: 20,
  error: 80,
  onError: 20,
}

/**
 * 角色 → 该角色在**浅色版**里的常规 tone（M3 baseline light）。
 * 只用作无彩色角色的偏移基准，见 `ACHROMATIC_SPREAD`。
 */
const LIGHT_TONES: Record<Role, number> = {
  primary: 40,
  onPrimary: 100,
  primaryContainer: 90,
  onPrimaryContainer: 10,
  secondaryContainer: 90,
  onSecondaryContainer: 10,
  tertiaryContainer: 90,
  onTertiaryContainer: 10,
  surface: 98,
  surfaceContainerLow: 96,
  surfaceContainer: 94,
  surfaceContainerHigh: 92,
  surfaceContainerHighest: 90,
  onSurface: 10,
  onSurfaceVariant: 30,
  outline: 50,
  outlineVariant: 80,
  inverseSurface: 20,
  inverseOnSurface: 95,
  error: 40,
  onError: 100,
}

/**
 * 无彩色**身份色**的 tone 偏移系数。
 *
 * 纯按 tone 表铺的话，`ink`（浅色 primary L9）和 `graphite`（浅色 primary L24）
 * 会双双落到 tone 80，深色下变成**一模一样的两块灰**——切预设「不管用」，
 * 正是 `m3.test.ts` 里那条守卫测试要防的现象。
 *
 * 规则：身份色本身无彩色时，保留它在浅色版里**偏离常规 tone 的那一点**：
 * `深色tone = 深色tone表 + (浅色常规tone − 浅色实际L) × 0.4`，夹到 [4, 96]。
 * 于是 ink → 92（最亮 =「墨黑」的极高对比身份）、graphite → 86。
 *
 * **只作用于 IDENTITY 色**，不作用于中性色：中性色（surface 一族 / onSurface 一族 /
 * outline 一族）的色相已经恒为强调蓝，再叠 tone 偏移只会让 6 套深色画布底色各不相同 ——
 * 那正是「切预设整块画布在闪」要防的现象。彩色预设的 4 个身份色都有彩度，
 * 根本进不来这段，所以它们的输出不受影响。
 */
const ACHROMATIC_SPREAD = 0.4
const TONE_MIN = 4
const TONE_MAX = 96

/** 承载「预设身份」的 4 个角色：primary 与三个 container */
const IDENTITY: Role[] = ["primary", "primaryContainer", "secondaryContainer", "tertiaryContainer"]

/**
 * 角色 → 彩度规则。**注意 C 的量纲是 Lab 的 0~130，不是 0~1**
 * （`hexToLch()` 返回的就是 Lab 尺度）—— 这条踩过坑：按 0~1 写会让 6 套深色塌成同一个灰。
 *
 * 三个字段：
 * - `k`：乘该角色**浅色版自身**的 C（深色下同样的 C 看着更艳，所以前景类往下压）。
 * - `floorFromPrimary`：乘**主色**的 C 之下限。浅色版的容器本来就接近无彩
 *   （signal 的 primaryContainer 只有 C14），照抄会让深色容器灰扑扑；
 *   容器在深色下要自己扛起色相，所以给它一条主色相的地板。
 *   `ink` / `graphite` 主色 C=0 → 地板自动为 0，黑白派不会被染上颜色。
 * - `min`：绝对下限，专治深灰发脏。
 *
 * 数值对齐 M3 baseline dark 实测：primary L80/C36、primaryContainer L30/C53、
 * onPrimaryContainer L90/C18、surface L6/C4、outline L60/C6、onSurface L90/C5。
 */
export const DARK_CHROMA: Record<Role, { k: number; max: number; min?: number; floorFromPrimary?: number }> = {
  primary: { k: 0.62, max: 62 },
  onPrimary: { k: 0.2, max: 10, floorFromPrimary: 6 },
  primaryContainer: { k: 0.7, max: 52, floorFromPrimary: 0.5 },
  onPrimaryContainer: { k: 0.28, max: 18, floorFromPrimary: 0.18 },
  secondaryContainer: { k: 0.6, max: 42, floorFromPrimary: 0.42 },
  onSecondaryContainer: { k: 0.24, max: 14, floorFromPrimary: 0.14 },
  tertiaryContainer: { k: 0.7, max: 44, floorFromPrimary: 0.46 },
  onTertiaryContainer: { k: 0.28, max: 16, floorFromPrimary: 0.16 },
  // 中性角色：chroma 给上下限，色相**恒为强调蓝**（见 NEUTRAL 常量）
  surface: { k: 1, max: 5, min: 4.2 },
  surfaceContainerLow: { k: 1, max: 5, min: 4.2 },
  surfaceContainer: { k: 1, max: 5, min: 4.2 },
  surfaceContainerHigh: { k: 1, max: 5, min: 4.5 },
  surfaceContainerHighest: { k: 1, max: 5, min: 4.5 },
  onSurface: { k: 1, max: 6, min: 4.8 },
  onSurfaceVariant: { k: 1, max: 8, min: 6.5 },
  outline: { k: 1, max: 8, min: 5.5 },
  outlineVariant: { k: 1, max: 8, min: 6.5 },
  inverseSurface: { k: 1, max: 6, min: 4.8 },
  inverseOnSurface: { k: 1, max: 6, min: 4.8 },
  error: { k: 0.85, max: 66 },
  onError: { k: 0.2, max: 12, floorFromPrimary: 0 },
}

/**
 * 中性角色（surface 一族 / onSurface 一族 / outline 一族 / inverse 一族）的色相**恒为强调蓝**。
 *
 * 这是一处刻意偏离「逐角色继承」的决定，理由三条：
 * 1. 需求明确要求深色 surface 是「与 `--accent: #0B57D0` 同族的带蓝相深灰」；
 * 2. 逐角色继承的话 `brick` 的深色画布会变成暗红、`forest` 变成暗绿 ——
 *    6 套预设的画布底色各不相同，用户切预设时**整块画布在闪**，这正是
 *    `m3.test.ts` 里「切换预设不管用」那条守卫测试想防的现象；
 * 3. 画布底色属于「壳」，主色才是「身份」——身份由 primary / 三个 container 承担。
 *
 * 彩度角色（primary / 三个 container / error）仍然逐角色继承各自浅色版的色相，
 * 所以森林绿仍是绿的、砖红仍是红的。
 */
const NEUTRAL: Role[] = [
  "surface",
  "surfaceContainerLow",
  "surfaceContainer",
  "surfaceContainerHigh",
  "surfaceContainerHighest",
  "onSurface",
  "onSurfaceVariant",
  "outline",
  "outlineVariant",
  "inverseSurface",
  "inverseOnSurface",
]

/**
 * `--accent #0B57D0` 的 OKLCH 色相（深灰必须带蓝相，否则纯黑灰看着脏）。
 * 兜底值 291.7 是这个 hex 的实测色相 —— 写死是为了让 `hexToLch` 万一返回 null
 * （常量被改坏）时行为仍然确定，不抛错。
 */
const ACCENT_HUE = (hexToLch("#0B57D0") || { h: 291.7 }).h

/** 无彩色的 LCH：色相在数学上无定义（atan2(0,0)=0），必须显式给一个中性色相 */
function lchOf(hex: string, fallbackHue: number): { L: number; C: number; h: number } {
  const c = hexToLch(hex)
  if (!c) return { L: 50, C: 0, h: fallbackHue }
  // C < 1（Lab 尺度）视为无彩色，色相不可信 → 落到调用方给的中性色相
  return c.C < 1 ? { L: c.L, C: 0, h: fallbackHue } : c
}

/**
 * 一个色值在给定底色上够不够对比；不够就把 L 往远离底色的方向推（最多 48 步）。
 * tone 表本身已经保证达标，这层是**兜底**：万一某个预设的色相在 sRGB 外被夹了彩度，
 * 亮度关系仍要成立，不能靠运气。
 *
 * @param dark 深色底往上推、浅色底下推。当前只有深色路径调用它，
 *             但保留 `dark` 参数是为了这个函数在浅色方向上语义完整、不至于被误用。
 */
function ensureTone(L: number, C: number, h: number, bg: string, dark: boolean): string {
  const ratio = (l: number) => contrastRatio(bg, tone(l, C, h))
  let out = tone(L, C, h)
  if (ratio(L) >= 4.5) return out
  // 深色底 → 往上（更亮）；浅色底 → 往下（更暗）
  const step = dark ? 1 : -1
  for (let i = 1; i <= 48; i++) {
    const l = Math.max(0, Math.min(100, L + step * i))
    out = tone(l, C, h)
    if (ratio(l) >= 4.5) return out
    if (l === 0 || l === 100) break
  }
  return out
}

/**
 * 浅色调色板 → 深色调色板。**纯函数、确定性**（同输入永远同输出，无随机、无 Date）。
 *
 * 字段集与输入**完全一致**（一个不多一个不少），所以下游 `variantStyle()` /
 * 导出器 / DTCG 令牌表不需要任何分支。
 *
 * @param light 浅色版完整 `Palette`
 * @param key   可选，用于在 hex 完全相同时给错误信息定位
 */
export function darkSchemeOf(light: Palette, key = ""): Palette {
  const tag = key ? `${key}: ` : ""
  const src = light as Record<Role, string>

  // 主色的彩度是容器彩度的地板来源（黑白派主色 C=0 → 地板为 0，不会被染色）
  const primaryC = lchOf(src.primary, ACCENT_HUE).C

  /** 角色 → (色相, 彩度, tone)。色相规则见 NEUTRAL 的注释。 */
  const spec = (role: Role): { h: number; C: number; L: number } => {
    const rule = DARK_CHROMA[role]
    const own = lchOf(src[role], ACCENT_HUE)
    const h = NEUTRAL.includes(role) ? ACCENT_HUE : own.h
    let C = own.C * rule.k
    if (rule.floorFromPrimary !== undefined) C = Math.max(C, primaryC * rule.floorFromPrimary)
    if (rule.min !== undefined) C = Math.max(C, rule.min)
    C = Math.min(C, rule.max)
    // 无彩色身份色保留它在浅色版里偏离常规 tone 的那一点（否则 ink / graphite 深色下同色）
    let L = DARK_TONES[role]
    if (own.C < 1 && IDENTITY.includes(role)) {
      L = Math.max(TONE_MIN, Math.min(TONE_MAX, L + (LIGHT_TONES[role] - own.L) * ACHROMATIC_SPREAD))
    }
    return { h, C, L }
  }

  // 第一遍：21 个角色全按 tone 表铺一遍。顺序无关 —— tone(L, C, h) 是纯函数。
  const out = {} as Record<Role, string>
  for (const role of Object.keys(DARK_TONES) as Role[]) {
    const s = spec(role)
    out[role] = tone(s.L, s.C, s.h)
  }

  // 第二遍：正文类前景对着自己的底色复核，不足 4.5:1 就推明度。
  // WCAG AA 正文是硬指标，不能靠 tone 表「应该没问题」。
  const PAIR: [Role, Role][] = [
    ["onSurface", "surface"],
    ["onSurfaceVariant", "surface"],
    ["onPrimary", "primary"],
    ["onPrimaryContainer", "primaryContainer"],
    ["onSecondaryContainer", "secondaryContainer"],
    ["onTertiaryContainer", "tertiaryContainer"],
    ["onError", "error"],
    ["inverseOnSurface", "inverseSurface"],
  ]
  for (const [fg, bg] of PAIR) {
    const s = spec(fg)
    out[fg] = ensureTone(s.L, s.C, s.h, out[bg], true)
    if (contrastRatio(out[bg], out[fg]) < 4.5) {
      // 理论上到不了这里；真到了说明 tone 表被改坏了，抛出来比静默降级好
      throw new Error(`scheme: ${tag}${fg}/${bg} 对比度 ${contrastRatio(out[bg], out[fg]).toFixed(2)} < 4.5`)
    }
  }

  return out as Palette
}

/** 正文类组合：必须 ≥ 4.5:1（WCAG AA normal text）。返回 [前景, 底色, 比值] */
export function bodyPairs(p: Palette): [string, string, number][] {
  return [
    ["onSurface", "surface", contrastRatio(p.onSurface, p.surface)],
    ["onSurfaceVariant", "surface", contrastRatio(p.onSurfaceVariant, p.surface)],
    ["onPrimary", "primary", contrastRatio(p.onPrimary, p.primary)],
    ["onPrimaryContainer", "primaryContainer", contrastRatio(p.onPrimaryContainer, p.primaryContainer)],
    ["onSecondaryContainer", "secondaryContainer", contrastRatio(p.onSecondaryContainer, p.secondaryContainer)],
    ["onTertiaryContainer", "tertiaryContainer", contrastRatio(p.onTertiaryContainer, p.tertiaryContainer)],
    ["onError", "error", contrastRatio(p.onError, p.error)],
    ["inverseOnSurface", "inverseSurface", contrastRatio(p.inverseOnSurface, p.inverseSurface)],
  ]
}

/**
 * 关键组合 / 大字类：≥ 3:1。
 *
 * **刻意不含 `outlineVariant`**：它是「弱分隔线」（M3 tone 30），只用来在两个
 * 抬升面之间划一条淡缝，WCAG 1.4.11 对装饰性分隔线也没有 3:1 的要求。
 * 把它塞进这个列表会让任何合规的深色板都被判失败 —— 这是把规范读错而不是实现有问题。
 * 需要强分隔的场合用 `outline`（tone 60），它在表里。
 */
export function keyPairs(p: Palette): [string, string, number][] {
  return [
    ["outline", "surface", contrastRatio(p.outline, p.surface)],
    ["outline", "surfaceContainerHighest", contrastRatio(p.outline, p.surfaceContainerHighest)],
    ["primary", "surface", contrastRatio(p.primary, p.surface)],
    ["onSurface", "surfaceContainer", contrastRatio(p.onSurface, p.surfaceContainer)],
    ["onSurface", "surfaceContainerHighest", contrastRatio(p.onSurface, p.surfaceContainerHighest)],
  ]
}
