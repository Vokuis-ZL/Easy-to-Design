import type { Ir, IrNode, IrScreen } from "../ir"
import { bundleOf } from "../ir"
import { toCssVars } from "../tokens"
import {
  brandHeaderComment,
  camel,
  colorRef,
  escapeJs,
  exportWarnings,
  htmlTagOf,
  ariaRoleOf,
  indent,
  nodeVar,
  readmeFor,
  screenName,
  type ExportedFile,
  type ExportResult,
} from "./common"
import { actionOf, actionUrl, actionValue, gotoTarget, nodesUse } from "./action"

const RADIUS: Record<string, string> = { square: "radius-sm", rounded: "radius-lg", full: "radius-xl" }

/** 需要本地状态的交互（切开关 / 弹层 / 提示）：React 屏幕组件自己持有 useState */
const STATEFUL_ACTIONS = ["toggle", "sheet", "toast"] as const

function styleOf(n: IrNode, ir: Ir): string {
  const parts: string[] = [
    "left: " + n.frame.x,
    "top: " + n.frame.y,
    "width: " + n.frame.w,
    "height: " + n.frame.h,
  ]
  // fillOverride（作者显式纯色，已过 spec.ts 白名单）优先于令牌推导的 fill
  if (n.fillOverride) parts.push("background: " + JSON.stringify(n.fillOverride))
  else if (n.style.fill) parts.push("background: " + colorRef(n.style.fill))
  if (n.style.ink) parts.push("color: " + colorRef(n.style.ink))
  const radiusToken = RADIUS[ir.theme.shape] || "radius-lg"
  if (n.kind === "avatar" || n.kind === "iconbtn" || n.kind === "fab") parts.push("borderRadius: '999px'")
  else if (n.kind === "appbar" || n.kind === "navbar" || n.kind === "navrail" || n.kind === "tabs" || n.kind === "bg")
    parts.push("borderRadius: 0")
  else parts.push("borderRadius: var(--" + radiusToken + ")")
  if (n.style.border) parts.push("border: " + n.style.border.width + "px solid " + colorRef(n.style.border.color))
  if (n.style.elevation > 0) parts.push("boxShadow: var(--elevation-" + n.style.elevation + ")")
  if (n.style.font) {
    parts.push("fontSize: var(--text-" + n.style.font.role + "-size)")
    parts.push("fontWeight: var(--text-" + n.style.font.role + "-weight)")
    parts.push("lineHeight: var(--text-" + n.style.font.role + "-line)")
  }
  return "{ " + parts.join(", ") + " }"
}

function innerOf(n: IrNode): string[] {
  if (n.kind === "avatar" || n.kind === "cover" || n.kind === "bg") {
    // 显式纯色优先：别再塞占位图把作者的底色盖掉
    if (n.fillOverride) return []
    const src = n.content.image || "https://placehold.co/600x400"
    return ["<img src={" + JSON.stringify(src) + "} alt={" + JSON.stringify(n.a11y.label) + "} />"]
  }
  if (n.kind === "html") {
    return ["<span className=\"etd-clip\">" + escapeJs(n.content.text || "motion clip") + "</span>"]
  }
  if (n.kind === "licon") {
    return ["<span aria-hidden=\"true\">" + escapeJs(n.content.text || "★") + "</span>"]
  }
  if (n.kind === "divider") return []
  if (n.kind === "input" || n.kind === "search") {
    return ["<input placeholder={" + JSON.stringify(n.content.text) + "} aria-label={" + JSON.stringify(n.a11y.label) + "} />"]
  }
  if (n.kind === "switch") {
    return ["<span>" + escapeJs(n.content.text || "") + "</span>"]
  }
  if (n.kind === "check" || n.kind === "radio") {
    return [
      "<input type={" + JSON.stringify(n.kind === "radio" ? "radio" : "checkbox") + "} defaultChecked={" + String(!n.toggle) + "} aria-label={" + JSON.stringify(n.a11y.label) + "} />",
      "<span>" + escapeJs(n.content.text || "") + "</span>",
    ]
  }
  if (n.kind === "slider") {
    return ["<input type=\"range\" aria-label={" + JSON.stringify(n.a11y.label) + "} />"]
  }
  if (n.composite) {
    return n.composite.items.map(
      (it, i) =>
        "<button type=\"button\" className={" + JSON.stringify("item" + (i === n.composite!.selected ? " on" : "")) + "}>" +
        escapeJs(it.label) +
        "</button>",
    )
  }
  const text = n.content.text || n.kind
  return ["<span>" + escapeJs(text) + "</span>"]
}

function nodeTag(n: IrNode): string {
  if (n.kind === "switch") return "button"
  if (n.kind === "check" || n.kind === "radio" || n.kind === "slider") return "label"
  if (n.kind === "input" || n.kind === "search") return "div"
  return htmlTagOf(n)
}

/**
 * 点击处理表达式。`goto` 复用原有的 `onNavigate?.(target)` 写法 ——
 * `actionOf` 对旧组件的 `link` 也推导出同一个 target，所以老文档逐字节不变。
 * 其余动作各自落成 React 惯用写法（`window.open` / `useState` / `scrollIntoView`）。
 */
function onClickExpr(n: IrNode): string | null {
  const a = actionOf(n)
  switch (a.kind) {
    case "none":
      return null
    case "goto":
      return "() => onNavigate?.(" + JSON.stringify(gotoTarget(a, n)) + ")"
    case "back":
      return "() => onBack?.()"
    case "url": {
      const u = actionUrl(a)
      return u ? "() => window.open(" + JSON.stringify(u) + ', "_blank", "noopener")' : "() => {}"
    }
    case "toggle":
      return "() => setToggles((t) => ({ ...t, " + JSON.stringify(n.id) + ": !t[" + JSON.stringify(n.id) + "] }))"
    case "sheet":
      return "() => setSheet(" + JSON.stringify(actionValue(a, "面板")) + ")"
    case "toast":
      return "() => setToast(" + JSON.stringify(actionValue(a, "已保存")) + ")"
    case "scroll":
      return "() => document.getElementById(" + JSON.stringify(actionValue(a, "top")) + ')?.scrollIntoView({ behavior: "smooth", block: "start" })'
  }
}

function nodeJsx(n: IrNode, ir: Ir): string {
  const tag = nodeTag(n)
  const cls = "node n-" + nodeVar(n).split("-").slice(-1)[0] + (n.interactive ? " is-interactive" : "")
  const attrs: string[] = ['className="' + cls + '"', "style=" + styleOf(n, ir)]
  const role = ariaRoleOf(n)
  if (role && tag !== "button" && tag !== "input" && tag !== "hr") attrs.push('role="' + role + '"')
  if (n.kind === "switch") {
    attrs.push('type="button"')
    attrs.push('role="switch"')
    attrs.push("aria-checked={" + String(!n.toggle) + "}")
  }
  if (n.interactive) attrs.push("aria-label={" + JSON.stringify(n.a11y.label) + "}")
  if (n.id) attrs.push('data-node="' + n.id + '"')
  const click = onClickExpr(n)
  if (click) attrs.push("onClick={" + click + "}")
  const inner = innerOf(n)
  if (!inner.length) return "<" + tag + " " + attrs.join(" ") + " />"
  if (inner.length === 1) return "<" + tag + " " + attrs.join(" ") + ">" + inner[0] + "</" + tag + ">"
  return "<" + tag + " " + attrs.join(" ") + ">\n" + indent(2, inner.join("\n")) + "\n</" + tag + ">"
}

function screenTsx(ir: Ir, s: IrScreen, index: number): ExportedFile {
  const name = screenName(s, index)
  const body = s.nodes
    .slice()
    .sort((a, b) => a.z - b.z)
    .map((n) => nodeJsx(n, ir))
    .join("\n")
  // 状态型动作才补 useState / 额外 prop —— 无动作时逐字节等于改动前
  const wantState = STATEFUL_ACTIONS.some((k) => nodesUse(s.nodes, k))
  const wantBack = nodesUse(s.nodes, "back")
  const lines = [
    "export interface " + name + "Props {",
    "  onNavigate?: (screenId: string) => void",
    ...(wantBack ? ["  onBack?: () => void"] : []),
    "}",
    "",
    ...(wantState ? ['import { useState } from "react"', ""] : []),
    "export function " + name + "({ onNavigate" + (wantBack ? ", onBack" : "") + " }: " + name + "Props) {",
    ...(wantState
      ? [
          "  const [toggles, setToggles] = useState<Record<string, boolean>>({})",
          "  const [sheet, setSheet] = useState<string | null>(null)",
          "  const [toast, setToast] = useState<string | null>(null)",
        ]
      : []),
    "  return (",
    "    <div",
    '      className="screen' + (s.bgCls ? " " + s.bgCls : "") + '"',
    "      data-screen=\"" + s.id + "\"",
    "      style={{",
    "        position: 'relative',",
    "        width: " + s.w + ",",
    "        height: " + s.h + ",",
    "        overflow: 'hidden',",
    "        background: " + JSON.stringify(s.bg) + (s.bgSize ? "," : ""),
    s.bgSize ? "        backgroundSize: " + JSON.stringify(s.bgSize) + "," : null,
    "      }}",
    "    >",
    indent(6, body),
    ...(wantState ? actionLayer() : []),
    "    </div>",
    "  )",
    "}",
    "",
  ].filter((x): x is string => x !== null)
  return { path: "src/screens/" + name + ".tsx", content: lines.join("\n"), lang: "tsx" }
}

/** 弹层 / 提示 / 开关状态的渲染层；只在真的用到这三类动作时插进屏幕 */
function actionLayer(): string[] {
  return [
    "{sheet ? (",
    '  <div role="dialog" style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.4)", display: "flex", alignItems: "flex-end" }} onClick={() => setSheet(null)}>{sheet}</div>',
    ") : null}",
    '{toast ? <div role="status" style={{ position: "absolute", left: "50%", bottom: 24, transform: "translateX(-50%)", padding: "8px 16px", borderRadius: 8, background: "var(--color-inverse-surface)", color: "var(--color-inverse-on-surface)" }}>{toast}</div> : null}',
    "{Object.entries(toggles).map(([id, on]) => (",
    '  <span key={id} data-state={on ? "on" : "off"} />',
    "))}",
  ].map((l) => "      " + l)
}

function tokensCss(ir: Ir): ExportedFile {
  const light = toCssVars(bundleOf(ir, "light"), ":root")
  const dark = toCssVars(bundleOf(ir, "dark"), '[data-theme="dark"]')
  const base = [
    "* { box-sizing: border-box; }",
    "body { margin: 0; background: var(--color-surface); color: var(--color-on-surface); }",
    ".screen { position: relative; overflow: hidden; }",
    ".node { position: absolute; display: flex; align-items: center; justify-content: center; overflow: hidden; }",
    ".node img { width: 100%; height: 100%; object-fit: cover; display: block; }",
    ".node input { width: 100%; height: 100%; border: none; background: transparent; color: inherit; font: inherit; }",
    ".node .item { flex: 1; border: none; background: transparent; color: inherit; font: inherit; }",
    ".node .item.on { color: var(--color-primary); }",
    ".etd-clip { opacity: .6; font-size: 12px; }",
    ".transition { animation: etd-in 420ms cubic-bezier(.2,0,0,1) both; }",
    "@keyframes etd-in { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: none; } }",
    "@media (prefers-reduced-motion: reduce) { .transition { animation: none; } }",
  ]
  return {
    path: "src/tokens.css",
    content: light + "\n\n" + dark + "\n\n" + base.join("\n") + "\n",
    lang: "css",
  }
}

function appTsx(ir: Ir): ExportedFile {
  const names = ir.screens.map((s, i) => screenName(s, i))
  const head = brandHeaderComment(ir)
  // 有 back 动作时才引入历史栈，否则与改动前逐字节相同
  const wantBack = ir.screens.some((s) => nodesUse(s.nodes, "back"))
  const lines = [
    ...(head ? [head] : []),
    "import { useState } from 'react'",
    "import './tokens.css'",
    "import { " + names.join(", ") + " } from './screens'",
    "",
    "const SCREENS: Record<string, (p: { onNavigate?: (id: string) => void" + (wantBack ? "; onBack?: () => void" : "") + " }) => JSX.Element> = {",
    ...ir.screens.map((s, i) => "  " + JSON.stringify(s.id) + ": " + names[i] + ","),
    "}",
    "",
    "export default function App() {",
    "  const [screen, setScreen] = useState(" + JSON.stringify(ir.activeScreenId) + ")",
    ...(wantBack
      ? [
          "  const [history, setHistory] = useState<string[]>([])",
          "  const navigate = (next: string) => {",
          "    setHistory((h) => [...h, screen])",
          "    setScreen(next)",
          "  }",
          "  const back = () => {",
          "    setHistory((h) => {",
          "      const last = h[h.length - 1]",
          "      setScreen(last || " + JSON.stringify(ir.activeScreenId) + ")",
          "      return h.slice(0, -1)",
          "    })",
          "  }",
        ]
      : []),
    "  const Current = SCREENS[screen] || " + names[0],
    "  return (",
    "    <div className=\"transition\">",
    "      <Current onNavigate={" + (wantBack ? "navigate" : "setScreen") + "}" + (wantBack ? " onBack={back}" : "") + " />",
    "    </div>",
    "  )",
    "}",
    "",
  ]
  return { path: "src/App.tsx", content: lines.join("\n"), lang: "tsx" }
}

export function exportReact(ir: Ir): ExportResult {
  const files: ExportedFile[] = [tokensCss(ir)]
  ir.screens.forEach((s, i) => files.push(screenTsx(ir, s, i)))
  files.push({
    path: "src/screens/index.ts",
    content: ir.screens.map((s, i) => "export { " + screenName(s, i) + " } from './" + screenName(s, i) + "'").join("\n") + "\n",
    lang: "ts",
  })
  files.push(appTsx(ir))
  files.push({
    path: "src/main.tsx",
    content: [
      "import { StrictMode } from 'react'",
      "import { createRoot } from 'react-dom/client'",
      "import App from './App'",
      "createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)",
      "",
    ].join("\n"),
    lang: "tsx",
  })
  const warnings = exportWarnings(ir)
  files.push(readmeFor(ir, "react", files))
  return { target: "web", files, warnings }
}

export const reactScreenComponentName = (s: IrScreen, i: number) => screenName(s, i)
export const reactNavHandler = (to: string) => camel("onNavigate") + "(" + JSON.stringify(to) + ")"
