export interface Rgb {
  r: number
  g: number
  b: number
}

export interface Oklch {
  l: number
  c: number
  h: number
}

const clamp01 = (value: number): number => (value < 0 ? 0 : value > 1 ? 1 : value)

function oklabToLinearSrgb(l: number, a: number, b: number): Rgb {
  const lRoot = l + 0.3963377774 * a + 0.2158037573 * b
  const mRoot = l - 0.1055613458 * a - 0.0638541728 * b
  const sRoot = l - 0.0894841775 * a - 1.291485548 * b
  const l3 = lRoot * lRoot * lRoot
  const m3 = mRoot * mRoot * mRoot
  const s3 = sRoot * sRoot * sRoot
  return {
    r: 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    g: -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    b: -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  }
}

function inGamut(rgb: Rgb): boolean {
  const epsilon = 0.0001
  return (
    rgb.r >= -epsilon &&
    rgb.r <= 1 + epsilon &&
    rgb.g >= -epsilon &&
    rgb.g <= 1 + epsilon &&
    rgb.b >= -epsilon &&
    rgb.b <= 1 + epsilon
  )
}

export function oklchToLinear({ l, c, h }: Oklch): Rgb {
  const hue = (h * Math.PI) / 180
  const base = oklabToLinearSrgb(l, c * Math.cos(hue), c * Math.sin(hue))
  if (inGamut(base)) return { r: clamp01(base.r), g: clamp01(base.g), b: clamp01(base.b) }
  let low = 0
  let high = c
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2
    const hueRad = (h * Math.PI) / 180
    const candidate = oklabToLinearSrgb(l, mid * Math.cos(hueRad), mid * Math.sin(hueRad))
    if (inGamut(candidate)) low = mid
    else high = mid
  }
  const hueRad = (h * Math.PI) / 180
  const reduced = oklabToLinearSrgb(l, low * Math.cos(hueRad), low * Math.sin(hueRad))
  return {
    r: clamp01(reduced.r),
    g: clamp01(reduced.g),
    b: clamp01(reduced.b),
  }
}

function linearToSrgb(channel: number): number {
  const value = clamp01(channel)
  if (value <= 0.0031308) return value * 12.92
  return 1.055 * Math.pow(value, 1 / 2.4) - 0.055
}

export function oklchToHex({ l, c, h }: Oklch): string {
  const linear = oklchToLinear({ l, c, h })
  const to255 = (channel: number): number => Math.round(linearToSrgb(channel) * 255)
  const hex = (channel: number): string => to255(channel).toString(16).padStart(2, '0')
  return `#${hex(linear.r)}${hex(linear.g)}${hex(linear.b)}`
}

export function hexToRgb(hex: string): Rgb {
  const value = hex.replace('#', '')
  const full =
    value.length === 3
      ? value
          .split('')
          .map((char) => char + char)
          .join('')
      : value
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  }
}

export function relativeLuminance({ r, g, b }: Rgb): number {
  const channel = (value: number): number => {
    const normalized = value / 255
    if (normalized <= 0.03928) return normalized / 12.92
    return Math.pow((normalized + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const light = Math.max(la, lb)
  const dark = Math.min(la, lb)
  return (light + 0.05) / (dark + 0.05)
}

export type ContrastFloor = 4.5 | 3

export interface ContrastGrade {
  level: 'AAA' | 'AA' | 'AA 1.4.11' | 'fail'
  pass: boolean
}

export function gradeContrast(ratio: number, floor: ContrastFloor): ContrastGrade {
  if (ratio < floor) return { level: 'fail', pass: false }
  if (ratio >= 7) return { level: 'AAA', pass: true }
  if (ratio >= 4.5) return { level: 'AA', pass: true }
  return { level: 'AA 1.4.11', pass: true }
}

export function mixHex(a: string, b: string, amount: number): string {
  const left = hexToRgb(a)
  const right = hexToRgb(b)
  const ratio = clamp01(amount)
  const to255 = (value: number): string =>
    Math.round(value).toString(16).padStart(2, '0')
  return `#${to255(left.r + (right.r - left.r) * ratio)}${to255(
    left.g + (right.g - left.g) * ratio,
  )}${to255(left.b + (right.b - left.b) * ratio)}`
}

export function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${clamp01(alpha)})`
}