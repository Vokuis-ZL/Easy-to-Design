import type { Ir, IrNode, IrScreen } from "../ir"
import { colorRoleName } from "../tokens"

export interface ExportedFile {
  path: string
  content: string
  lang: string
}

export interface ExportResult {
  target: string
  files: ExportedFile[]
  warnings: string[]
}

export const pascal = (s: string): string => {
  const parts = String(s)
    .replace(/[^0-9a-zA-Z\u4e00-\u9fff]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return "Screen"
  const joined = parts.map((p) => (isAscii(p) ? p.charAt(0).toUpperCase() + p.slice(1) : p)).join("")
  const cleaned = joined.replace(/[^0-9a-zA-Z\u4e00-\u9fff]/g, "")
  if (!cleaned) return "Screen"
  return /^[0-9]/.test(cleaned) ? "S" + cleaned : cleaned
}

export const camel = (s: string): string => {
  const p = pascal(s)
  return p.charAt(0).toLowerCase() + p.slice(1)
}

export const kebab = (s: string): string =>
  String(s)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^0-9a-zA-Z]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase() || "node"

export const screenName = (s: IrScreen, index: number): string => {
  const base = pascal(s.name)
  if (/^[\x20-\x7e]*$/.test(base) && base && base !== "Screen" && !/^\d+$/.test(base)) return base
  return "Screen" + (index + 1)
}

export const screenDir = (s: IrScreen, index: number): string => {
  const k = kebab(s.name)
  return k !== "node" ? k : "screen-" + (index + 1)
}

export const isAscii = (s: string): boolean => /^[\x20-\x7e]*$/.test(s)

export const indent = (n: number, s: string): string =>
  s
    .split("\n")
    .map((line) => (line.length ? " ".repeat(n) + line : line))
    .join("\n")

export const nodeVar = (n: IrNode): string => kebab(n.id)

export const tokenVar = (path: string): string => "var(--" + path.replace(/\./g, "-") + ")"

export const colorRef = (value: string | null): string => {
  if (!value) return "transparent"
  return value.includes(".") && !value.startsWith("#") ? tokenVar(value) : value
}

export const roleOf = (value: string | null): string | null => {
  if (!value) return null
  return value.startsWith("color.") ? colorRoleName(value) : null
}

export const escapeXml = (s: string): string =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

export const escapeJs = (s: string): string =>
  JSON.stringify(String(s)).slice(1, -1).replace(/'/g, "\\'")

export const escapeKotlin = (s: string): string => String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\$/g, "\\$")

export const escapeSwift = (s: string): string => String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"')

export const htmlTagOf = (n: IrNode): string => {
  if (n.tag === "li") return "div"
  if (n.tag === "search") return "div"
  if (n.tag === "dialog") return "div"
  if (n.tag === "input" && n.kind === "check") return "input"
  return n.tag
}

export const ariaRoleOf = (n: IrNode): string => {
  if (n.tag === "li") return "listitem"
  if (n.tag === "search") return "search"
  if (n.tag === "dialog") return "dialog"
  if (n.kind === "divider") return "separator"
  return n.role
}

export const GLOBAL_PRINCIPLES = [
  "所有间距遵循 4dp 网格，页面边距 16dp",
  "可点击元素触控区域不小于 48dp",
  "顶栏与底部导航栏铺满屏幕宽度，悬浮按钮距右下角 16dp，弹窗居中",
  "颜色引用设计令牌，不写字面色值",
  "尊重 prefers-reduced-motion",
]

/** 十六进制底色的 WCAG 相对亮度（0–1）；解析不了时按亮色（1）处理 */
export function relativeLuminance(hex: string): number {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim())
  if (!m) return 1
  const raw = m[1]
  const v = raw.length === 3 ? raw[0] + raw[0] + raw[1] + raw[1] + raw[2] + raw[2] : raw
  const ch = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255)
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}

/**
 * 产物头部的品牌溯源信息 —— 导出层消费 `ir.brand` 的单一真相。
 * 无品牌时返回空数组，调用方展开即可保证「无品牌逐字节不变」。
 */
export function brandHeaderLines(ir: Ir): string[] {
  const b = ir.brand
  if (!b) return []
  const lines: string[] = []
  const name = (b.name || b.id || "").replace(/\s+/g, " ").trim()
  const kind = [b.category, b.dark ? "dark 底" : "light 底"].filter(Boolean).join(" · ")
  if (name) lines.push("品牌：" + name + (kind ? "（" + kind + "）" : ""))
  const spec: string[] = []
  if (b.primary) spec.push("主色 " + b.primary)
  if (b.bg) spec.push("画布 " + b.bg)
  if (typeof b.radius === "number" && b.radius > 0) spec.push("圆角 " + b.radius + "px")
  if (b.font) spec.push(b.font.replace(/\s+/g, " ").trim())
  if (spec.length) lines.push(spec.join(" · "))
  return lines.filter((l) => l.length > 0)
}

/** 平台文件头注释里的品牌行（单行、已折叠换行）；无品牌返回空串 */
export function brandHeaderComment(ir: Ir, marker = "// "): string {
  const b = ir.brand
  if (!b) return ""
  const name = (b.name || b.id || "").replace(/\s+/g, " ").trim()
  const bits: string[] = []
  if (name) bits.push("品牌 " + name)
  if (b.primary) bits.push("主色 " + b.primary)
  if (!bits.length) return ""
  return marker + "easy to design · " + bits.join(" · ")
}

export function exportWarnings(ir: Ir): string[] {
  const w: string[] = []
  for (const s of ir.screens) {
    for (const n of s.nodes) {
      if (n.kind === "html") w.push(`${s.name} 的「${n.content.text || n.id}」是动效片段，导出为占位容器，需要在目标工程中补回动画实现`)
      if (n.interaction && n.interaction.transition === "slide") w.push(`${s.name} 的「${n.content.text || n.id}」使用默认滑入过渡，若需特定方向请在画布上重设`)
      if (n.motion) w.push(`${s.name} 的「${n.content.text || n.id}」动效 ${n.motion.name} 已导出为注释与参数，平台实现方式可能不同`)
    }
  }
  return w
}

export function readmeFor(ir: Ir, target: string, files: ExportedFile[]): ExportedFile {
  const lines = [
    "# " + (ir.meta.title || "导出结果"),
    "",
    ...brandHeaderLines(ir),
    "目标平台：" + target,
    "屏幕数量：" + ir.screens.length,
    "",
    "## 文件清单",
    "",
    ...files.map((f) => "- `" + f.path + "`"),
    "",
    "## 使用说明",
    "",
  ]
  if (target === "web") {
    lines.push("1. 把 `src/screens` 与 `src/tokens.css` 拷进你的 React 工程")
    lines.push("2. 在入口引入 `src/tokens.css`")
    lines.push("3. 页面组件为纯函数组件，样式使用 CSS Modules + CSS 变量，无需 Tailwind")
  } else if (target === "android") {
    lines.push("1. 把 `ui/theme` 与 `ui/screen` 拷进 `app/src/main/java/...`")
    lines.push("2. 用 `AppTheme { ScreenXxxScreen() }` 包裹入口")
    lines.push("3. 颜色全部走 `MaterialTheme.colorScheme`，形状与文字走 `MaterialTheme.shapes` / `MaterialTheme.typography`")
  } else if (target === "ios") {
    lines.push("1. 把 `Theme.swift` 与 `ScreenXxxView.swift` 加入 Xcode 工程")
    lines.push("2. 用 `AppTheme { ScreenXxxView() }` 包裹根视图")
    lines.push("3. 颜色走 `Color.<role>`，字号字重来自 IR 的文字档位")
  } else {
    lines.push("1. 用微信开发者工具打开导出目录")
    lines.push("2. `app.wxss` 由设计令牌生成，页面样式引用 `var(--token)`")
    lines.push("3. 跳转使用 `wx.navigateTo`，已按画布上的连线生成")
  }
  lines.push("", "## 全局原则", "", ...GLOBAL_PRINCIPLES.map((p) => "- " + p))
  // 素材来源与许可告知随导出产物走：用户把这些代码再分发出去时，链路上的
  // 告知义务由这行发起。全文与出处清单随 ETD 应用分发（THIRD-PARTY-NOTICES.txt）。
  lines.push(
    "",
    "## 素材与来源",
    "",
    "本工程的素材可能包含来自 uiverse.io（MIT）与 SmoothUI（MIT）的开源组件，",
    "原出处与许可清单见 ETD 应用目录下的 `THIRD-PARTY-NOTICES.txt`。",
    "若将本工程再分发给他人，请一并保留上述来源与许可声明。",
  )
  return { path: "README.md", content: lines.join("\n") + "\n", lang: "markdown" }
}

export function screenFileName(s: IrScreen, index: number, ext: string): string {
  return screenName(s, index) + ext
}
