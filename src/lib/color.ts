export interface Lab {
  L: number
  a: number
  b: number
}

export interface Lch {
  L: number
  C: number
  h: number
}

export interface Palette {
  primary: string
  onPrimary: string
  primaryContainer: string
  onPrimaryContainer: string
  secondaryContainer: string
  onSecondaryContainer: string
  tertiaryContainer: string
  onTertiaryContainer: string
  surface: string
  surfaceContainerLow: string
  surfaceContainer: string
  surfaceContainerHigh: string
  surfaceContainerHighest: string
  onSurface: string
  onSurfaceVariant: string
  outline: string
  outlineVariant: string
  inverseSurface: string
  inverseOnSurface: string
  error: string
  onError: string
}

export type ContrastLevel = "standard" | "medium" | "high"

export interface SchemeOptions {
  dark?: boolean
  contrast?: ContrastLevel
  keepChroma?: boolean
}

const WHITE: [number, number, number] = [0.95047, 1, 1.08883]
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

const toLinear = (c: number) => {
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
}

const toGamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)

const fwd = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
const inv = (t: number) => (t > 0.2069 ? t * t * t : (t - 16 / 116) / 7.787)

export function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim())
  if (!m) return null
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1]
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const rgbToHex = (r: number, g: number, b: number) =>
  "#" +
  [r, g, b]
    .map((v) => Math.round(clamp01(v / 255) * 255).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()

export function rgbToLab(r: number, g: number, b: number): Lab {
  const R = toLinear(r)
  const G = toLinear(g)
  const B = toLinear(b)
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / WHITE[0]
  const y = (R * 0.2126 + G * 0.7152 + B * 0.0722) / WHITE[1]
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / WHITE[2]
  const fx = fwd(x)
  const fy = fwd(y)
  const fz = fwd(z)
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) }
}

export function labToRgb(lab: Lab): [number, number, number] | null {
  const fy = (lab.L + 16) / 116
  const fx = lab.a / 500 + fy
  const fz = fy - lab.b / 200
  const x = inv(fx) * WHITE[0]
  const y = inv(fy) * WHITE[1]
  const z = inv(fz) * WHITE[2]
  const R = x * 3.2406 + y * -1.5372 + z * -0.4986
  const G = x * -0.9689 + y * 1.8758 + z * 0.0415
  const B = x * 0.0557 + y * -0.204 + z * 1.057
  const out = [R, G, B].map(toGamma)
  if (out.some((v) => v < -0.002 || v > 1.002)) return null
  return out.map((v) => clamp01(v) * 255) as [number, number, number]
}

export function labToLch(lab: Lab): Lch {
  const C = Math.hypot(lab.a, lab.b)
  let h = (Math.atan2(lab.b, lab.a) * 180) / Math.PI
  if (h < 0) h += 360
  return { L: lab.L, C, h }
}

export function lchToLab({ L, C, h }: Lch): Lab {
  const rad = (h * Math.PI) / 180
  return { L, a: C * Math.cos(rad), b: C * Math.sin(rad) }
}

export function hexToLch(hex: string): Lch | null {
  const rgb = hexToRgb(hex)
  if (!rgb) return null
  return labToLch(rgbToLab(rgb[0], rgb[1], rgb[2]))
}

export function tone(L: number, C: number, h: number): string {
  let c = C
  for (let i = 0; i < 48; i++) {
    const rgb = labToRgb(lchToLab({ L, C: c, h }))
    if (rgb) return rgbToHex(rgb[0], rgb[1], rgb[2])
    c *= 0.88
  }
  const gray = labToRgb({ L, a: 0, b: 0 }) || [0, 0, 0]
  return rgbToHex(gray[0], gray[1], gray[2])
}

export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex)
  if (!rgb) return 0
  const [r, g, b] = rgb.map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

export function mix(a: string, b: string, t: number): string {
  const ra = hexToRgb(a)
  const rb = hexToRgb(b)
  if (!ra || !rb) return a
  const k = clamp01(t)
  return rgbToHex(
    ra[0] + (rb[0] - ra[0]) * k,
    ra[1] + (rb[1] - ra[1]) * k,
    ra[2] + (rb[2] - ra[2]) * k,
  )
}

export const isLight = (hex: string) => relativeLuminance(hex) > 0.5

const HUES = { primary: 0, secondary: 0, tertiary: 60, neutral: 0, error: 0 }
const CHROMA = { primary: 42, secondary: 16, tertiary: 26, neutral: 4, neutralVariant: 8, error: 72 }

type Level = 0 | 1 | 2

const idx = (c: ContrastLevel): Level => (c === "high" ? 2 : c === "medium" ? 1 : 0)

const LIGHT = {
  primary: [40, 32, 24],
  primaryContainer: [90, 92, 95],
  onPrimaryContainer: [10, 8, 4],
  container2: [90, 92, 95],
  onContainer2: [10, 8, 4],
  surface: [98, 98, 99],
  surfaceLow: [96, 96, 98],
  surfaceMid: [94, 95, 97],
  surfaceHigh: [92, 93, 96],
  surfaceHighest: [90, 92, 95],
  onSurface: [10, 8, 4],
  onSurfaceVariant: [30, 26, 20],
  outline: [50, 44, 38],
  outlineVariant: [80, 78, 74],
  inverseSurface: [20, 20, 18],
  inverseOnSurface: [95, 96, 97],
} as const

const DARK = {
  primary: [80, 86, 92],
  primaryContainer: [30, 36, 42],
  onPrimaryContainer: [90, 92, 96],
  container2: [30, 36, 42],
  onContainer2: [90, 92, 96],
  surface: [6, 6, 5],
  surfaceLow: [10, 10, 9],
  surfaceMid: [12, 12, 12],
  surfaceHigh: [17, 17, 17],
  surfaceHighest: [22, 22, 22],
  onSurface: [90, 92, 96],
  onSurfaceVariant: [80, 82, 86],
  outline: [60, 64, 70],
  outlineVariant: [30, 32, 36],
  inverseSurface: [90, 92, 96],
  inverseOnSurface: [20, 20, 18],
} as const

export function schemeFromSeed(seed: string, opts: SchemeOptions = {}): Palette {
  const dark = !!opts.dark
  const level = idx(opts.contrast || "standard")
  const seedLch = hexToLch(seed) || { L: 40, C: 20, h: 0 }
  const h = seedLch.h
  const scale = opts.keepChroma ? 1 : Math.min(1, seedLch.C / 48 + 0.35)
  const t = dark ? DARK : LIGHT
  const cp = CHROMA.primary * scale
  const cs = CHROMA.secondary * scale
  const ct = CHROMA.tertiary * scale
  const cn = CHROMA.neutral
  const cnv = CHROMA.neutralVariant

  const P = tone(t.primary[level], cp, h)
  const Pc = tone(t.primaryContainer[level], cp * 0.55, h)
  const Sc = tone(t.container2[level], cs * 0.6, h + HUES.secondary)
  const Tc = tone(t.container2[level], ct * 0.55, h + HUES.tertiary)

  return {
    primary: P,
    onPrimary: dark ? tone(20, cp * 0.4, h) : tone(100, 0, h),
    primaryContainer: Pc,
    onPrimaryContainer: tone(t.onPrimaryContainer[level], cp * 0.35, h),
    secondaryContainer: Sc,
    onSecondaryContainer: tone(t.onContainer2[level], cs * 0.4, h + HUES.secondary),
    tertiaryContainer: Tc,
    onTertiaryContainer: tone(t.onContainer2[level], ct * 0.4, h + HUES.tertiary),
    surface: tone(t.surface[level], cn, h + HUES.neutral),
    surfaceContainerLow: tone(t.surfaceLow[level], cn, h + HUES.neutral),
    surfaceContainer: tone(t.surfaceMid[level], cn, h + HUES.neutral),
    surfaceContainerHigh: tone(t.surfaceHigh[level], cn, h + HUES.neutral),
    surfaceContainerHighest: tone(t.surfaceHighest[level], cn, h + HUES.neutral),
    onSurface: tone(t.onSurface[level], cnv * 0.6, h + HUES.neutral),
    onSurfaceVariant: tone(t.onSurfaceVariant[level], cnv, h + HUES.neutral),
    outline: tone(t.outline[level], cnv, h + HUES.neutral),
    outlineVariant: tone(t.outlineVariant[level], cnv * 0.8, h + HUES.neutral),
    inverseSurface: tone(t.inverseSurface[level], cnv * 0.6, h + HUES.neutral),
    inverseOnSurface: tone(t.inverseOnSurface[level], cn, h + HUES.neutral),
    error: tone(dark ? 80 : 40, CHROMA.error, 25),
    onError: dark ? tone(20, CHROMA.error * 0.4, 25) : tone(100, 0, 25),
  }
}

export function fixOnColor(bg: string, candidate: string, light = "#FFFFFF", dark = "#111111"): string {
  if (contrastRatio(bg, candidate) >= 4.5) return candidate
  return contrastRatio(bg, light) >= contrastRatio(bg, dark) ? light : dark
}
