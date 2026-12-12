import type { Ir, IrNode, IrScreen } from "../ir"
import { bundleOf, hexOfCssColor } from "../ir"
import { colorRoleName, type TextRole } from "../tokens"
import {
  brandHeaderComment,
  escapeSwift,
  exportWarnings,
  indent,
  readmeFor,
  roleOf,
  screenName,
  type ExportedFile,
  type ExportResult,
} from "./common"
import { actionOf, actionUrl, actionValue, gotoTarget, nodesUse } from "./action"

/**
 * 动作 → SwiftUI 的 `Button(action:)` 闭包体。
 * `goto` 复用既有的 `onNavigate(target)`（老 `link` 与新 `action:goto` 同 target，逐字节不变）；
 * 其余动作落成 SwiftUI 惯用 API（dismiss / openURL / @State toggle / .sheet / .alert / ScrollViewReader）。
 */
function actionClosure(n: IrNode): string | null {
  const a = actionOf(n)
  switch (a.kind) {
    case "none":
      return null
    case "goto":
      return "onNavigate(" + JSON.stringify(gotoTarget(a, n)) + ")"
    case "back":
      return "dismiss()"
    case "url": {
      const u = actionUrl(a)
      return u ? 'if let url = URL(string: ' + JSON.stringify(u) + ') { openURL(url) }' : null
    }
    case "toggle":
      return "etdToggle(" + JSON.stringify(actionValue(a, n.id)) + ")"
    case "sheet":
      return "etdSheet = " + JSON.stringify(actionValue(a, "面板"))
    case "toast":
      return "etdAlert = " + JSON.stringify(actionValue(a, "已保存"))
    case "scroll":
      return "etdScroll(" + JSON.stringify(actionValue(a, "top")) + ")"
  }
}

/** onClick 槽位：有动作用动作，否则保持改动前的 `onNavigate("")` 字面量 */
const actionOf_ = (n: IrNode): string => actionClosure(n) || "onNavigate(" + JSON.stringify(n.interaction ? n.interaction.to : "") + ")"

const TEXT_STYLE: Record<TextRole, string> = {
  display: "largeTitle",
  headline: "title",
  title: "title3",
  body: "body",
  label: "subheadline",
}

const RADIUS_BY_SHAPE: Record<string, number> = { square: 8, rounded: 16, full: 24 }

function colorExpr(value: string | null): string {
  const role = roleOf(value)
  if (role) return "AppColors." + role
  return "Color(red: 0, green: 0, blue: 0)"
}

/**
 * 作者显式纯色 → SwiftUI 惯用写法 `Color(red:green:blue:)`（复用 rgbExpr 算小数）。
 * 解析不了（transparent / currentColor）返回 null，调用方回落 AppColors 令牌。
 */
function fillOverrideExpr(n: IrNode): string | null {
  const hex = hexOfCssColor(n.fillOverride)
  if (!hex) return null
  if (hex.length === 9) {
    const a = Number("0x" + hex.slice(7)) / 255
    if (a < 1) return "Color(" + rgbExpr(hex) + ").opacity(" + a.toFixed(3) + ")"
  }
  return "Color(" + rgbExpr(hex) + ")"
}

function nodeView(n: IrNode, ir: Ir): string {
  const text = escapeSwift(n.content.text || "")
  const radius = RADIUS_BY_SHAPE[ir.theme.shape] || 16
  if (n.kind === "button" || n.kind === "primary") {
    return "Button(action: { " + actionOf_(n) + " }) { Text(" + JSON.stringify(text) + ").frame(maxWidth: .infinity, maxHeight: .infinity) }.buttonStyle(.borderedProminent).tint(AppColors.primary).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "ghost") {
    return "Button(action: { " + actionOf_(n) + " }) { Text(" + JSON.stringify(text) + ").frame(maxWidth: .infinity, maxHeight: .infinity) }.buttonStyle(.bordered).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "iconbtn") {
    return "Button(action: {}) { Image(systemName: " + JSON.stringify(iconFor(n.content.icon || "star")) + ") }.buttonStyle(.borderedProminent).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "fab" || n.kind === "extfab") {
    const label = n.kind === "fab" ? "Image(systemName: " + JSON.stringify(iconFor(n.content.icon || "plus")) + ")" : "Label(" + JSON.stringify(text) + ", systemImage: " + JSON.stringify(iconFor(n.content.icon || "plus")) + ")"
    return "Button(action: {}) { " + label + " }.buttonStyle(.borderedProminent).frame(width: " + n.frame.w + ", height: " + n.frame.h + ").clipShape(RoundedRectangle(cornerRadius: " + radius + "))"
  }
  if (n.kind === "splitbtn") {
    return "HStack(spacing: 0) { Button(action: {}) { Text(" + JSON.stringify(text) + ") }.frame(maxWidth: .infinity, maxHeight: .infinity).background(" + colorExpr(n.style.fill) + "); Button(action: {}) { Image(systemName: \"chevron.down\") }.frame(width: 52, maxHeight: .infinity).background(" + colorExpr(n.style.fill) + ") }.foregroundStyle(" + colorExpr(n.style.ink) + ").frame(width: " + n.frame.w + ", height: " + n.frame.h + ").clipShape(RoundedRectangle(cornerRadius: " + radius + "))"
  }
  if (n.kind === "fabmenu") {
    return "VStack(alignment: .trailing, spacing: 10) { ForEach([\"新建\", \"分享\"], id: \\.self) { item in HStack { Text(item); Image(systemName: \"plus\") } }.frame(width: 56, height: 56).background(AppColors.primary).clipShape(Circle()).foregroundStyle(AppColors.onPrimary) }.frame(width: " + n.frame.w + ", height: " + n.frame.h + ", alignment: .bottomTrailing)"
  }
  if (n.kind === "chip") {
    return "Text(" + JSON.stringify(text) + ").padding(.horizontal, 14).frame(height: " + n.frame.h + ").background(" + (n.toggle ? "Color.clear" : "AppColors.secondaryContainer") + ").foregroundStyle(" + (n.toggle ? "AppColors.onSurfaceVariant" : "AppColors.onSecondaryContainer") + ").clipShape(RoundedRectangle(cornerRadius: 8)).overlay(RoundedRectangle(cornerRadius: 8).stroke(" + (n.toggle ? "AppColors.outlineVariant" : "Color.clear") + ", lineWidth: 1))"
  }
  if (n.kind === "card") {
    const ov = fillOverrideExpr(n)
    return "VStack(alignment: .leading, spacing: 6) { RoundedRectangle(cornerRadius: 14).fill(AppColors.primaryContainer).frame(height: " + Math.round(n.frame.h * 0.46) + "); Text(" + JSON.stringify(text) + ").font(.headline); Text(\"\").font(.caption).foregroundStyle(AppColors.onSurfaceVariant) }.padding(16).background(" + (ov || "AppColors.surfaceContainerHighest") + ", in: RoundedRectangle(cornerRadius: 20)).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "list") {
    return "HStack(spacing: 14) { Circle().fill(AppColors.primaryContainer).frame(width: 40, height: 40).overlay(Image(systemName: " + JSON.stringify(iconFor(n.content.icon || "person")) + ")); VStack(alignment: .leading) { Text(" + JSON.stringify(text) + "); Text(\"\").font(.caption).foregroundStyle(AppColors.onSurfaceVariant) }; Spacer(); Image(systemName: \"chevron.right\") }.padding(.horizontal, 16).background(AppColors.surfaceContainerLow).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "appbar") {
    return "VStack(spacing: 0) { HStack { Text(\"9:41\"); Spacer(); Image(systemName: \"wifi\"); Image(systemName: \"battery.100\") }.font(.caption).padding(.horizontal, 16).frame(height: 24); HStack { Image(systemName: \"line.3.horizontal\"); Text(" + JSON.stringify(text) + ").font(.title3); Spacer(); Image(systemName: \"ellipsis.vertical\") }.padding(.horizontal, 10).frame(height: 48) }.background(AppColors.surfaceContainer).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "navbar" || n.kind === "navrail") {
    const items = n.composite ? n.composite.items : []
    const cells = items
      .map((it, i) => {
        const sel = i === (n.composite ? n.composite.selected : 0)
        return "VStack(spacing: 3) { ZStack { Capsule().fill(" + (sel ? "AppColors.secondaryContainer" : "Color.clear") + ").frame(width: 52, height: 30); Image(systemName: " + JSON.stringify(iconFor(n.content.icon || "house")) + ") }; Text(" + JSON.stringify(escapeSwift(it.label)) + ").font(.caption2).fontWeight(" + (sel ? ".bold" : ".regular") + ") }"
      })
      .join("\n")
    return "HStack { " + cells + " }.background(AppColors.surfaceContainer).frame(width: " + n.frame.w + ", height: " + n.frame.h + ", alignment: .center)"
  }
  if (n.kind === "tabs") {
    const items = n.composite ? n.composite.items : []
    const cells = items
      .map((it, i) => {
        const sel = i === (n.composite ? n.composite.selected : 0)
        return "Text(" + JSON.stringify(escapeSwift(it.label)) + ").fontWeight(" + (sel ? ".bold" : ".regular") + ").foregroundStyle(" + (sel ? "AppColors.primary" : "AppColors.onSurfaceVariant") + ").padding(.bottom, 6).overlay(alignment: .bottom) { Rectangle().frame(height: 3).foregroundStyle(" + (sel ? "AppColors.primary" : "Color.clear") + ") }"
      })
      .join("\n")
    return "HStack(spacing: 18) { " + cells + " }.background(AppColors.surface).overlay(alignment: .bottom) { Rectangle().frame(height: 1).foregroundStyle(AppColors.outlineVariant) }.frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "ftoolbar") {
    return "HStack(spacing: 4) { Image(systemName: \"arrow.uturn.backward\"); Image(systemName: \"arrow.uturn.forward\"); Image(systemName: \"square.and.arrow.up\"); Image(systemName: \"trash\") }.padding(.horizontal, 10).background(AppColors.primaryContainer, in: RoundedRectangle(cornerRadius: " + radius + ")).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "search" || n.kind === "input") {
    const icon = JSON.stringify(n.kind === "search" ? "magnifyingglass" : "square.and.pencil")
    return "HStack(spacing: 10) { Image(systemName: " + icon + "); Text(" + JSON.stringify(text) + ") }.padding(.horizontal, 16).background(AppColors.surfaceContainerHigh, in: RoundedRectangle(cornerRadius: 28)).foregroundStyle(AppColors.onSurfaceVariant).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "switch") {
    return "Toggle(isOn: .constant(" + String(!n.toggle) + ")) { EmptyView() }.labelsHidden().frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "check" || n.kind === "radio") {
    return "HStack(spacing: 8) { " + (n.kind === "radio" ? "Circle().stroke(AppColors.primary, lineWidth: 2)" + (n.toggle ? "" : ".overlay(Circle().fill(AppColors.primary).padding(5))") + ".frame(width: 20, height: 20)" : "RoundedRectangle(cornerRadius: 3).stroke(AppColors.primary, lineWidth: 2)" + (n.toggle ? "" : ".overlay(Image(systemName: \"checkmark\").font(.caption).foregroundStyle(AppColors.onPrimary)).background(AppColors.primary)") + ".frame(width: 18, height: 18)") + "; Text(" + JSON.stringify(text) + ") }.padding(.horizontal, 8).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "slider") {
    return "Slider(value: .constant(0.4)).frame(width: " + Math.round(n.frame.w * 0.78) + ", height: 16).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "divider") return "Divider().frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  if (n.kind === "badge") {
    return "Text(" + JSON.stringify(text) + ").font(.caption.bold()).padding(.horizontal, 8).padding(.vertical, 2).background(AppColors.error).foregroundStyle(AppColors.onError).clipShape(RoundedRectangle(cornerRadius: 8)).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "dialog") {
    return "VStack(spacing: 10) { Image(systemName: " + JSON.stringify(iconFor(n.content.icon || "info")) + ").foregroundStyle(AppColors.primary); Text(" + JSON.stringify(text) + ").font(.title3); HStack(spacing: 16) { Text(\"取消\"); Text(\"确认\") }.foregroundStyle(AppColors.primary).fontWeight(.bold) }.padding(22).background(AppColors.surfaceContainerHigh, in: RoundedRectangle(cornerRadius: 28)).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "snack") {
    return "HStack { Text(" + JSON.stringify(text) + "); Spacer(); Text(\"操作\").fontWeight(.bold) }.padding(.horizontal, 16).padding(.vertical, 8).background(AppColors.inverseSurface).foregroundStyle(AppColors.inverseOnSurface).clipShape(RoundedRectangle(cornerRadius: 8)).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "box") {
    const ov = fillOverrideExpr(n)
    return "RoundedRectangle(cornerRadius: " + radius + ").fill(" + (ov || "AppColors.surfaceContainerHigh") + ").frame(width: " + n.frame.w + ", height: " + n.frame.h + ")" + (text ? ".overlay(Text(" + JSON.stringify(text) + ").foregroundStyle(AppColors.onSurfaceVariant))" : "")
  }
  if (n.kind === "avatar") {
    return "Circle().fill(AppColors.primaryContainer).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "cover" || n.kind === "bg") {
    const ov = fillOverrideExpr(n)
    return "RoundedRectangle(cornerRadius: " + radius + ").fill(" + (ov || "AppColors.primaryContainer") + ").frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "licon") {
    return "Image(systemName: " + JSON.stringify(iconFor(n.content.icon || "star")) + ").font(.title).foregroundStyle(AppColors.onSurface).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  if (n.kind === "html") {
    return "RoundedRectangle(cornerRadius: " + radius + ").fill(AppColors.surfaceContainer).frame(width: " + n.frame.w + ", height: " + n.frame.h + ")"
  }
  const style = n.style.font ? TEXT_STYLE[n.style.font.role] : "body"
  return "Text(" + JSON.stringify(text) + ").font(." + style + ").foregroundStyle(AppColors.onSurface).frame(width: " + n.frame.w + ", height: " + n.frame.h + ", alignment: .leading)"
}

const ICON_MAP: Record<string, string> = {
  home: "house",
  menu: "line.3.horizontal",
  search: "magnifyingglass",
  star: "star",
  add: "plus",
  check: "checkmark",
  close: "xmark",
  person: "person",
  info: "info.circle",
  more_vert: "ellipsis.vertical",
  back: "chevron.left",
  next: "chevron.right",
  send: "paperplane",
  share: "square.and.arrow.up",
  delete: "trash",
}

function iconFor(icon: string): string {
  return ICON_MAP[icon] || "star"
}

/** 非 Button 类 kind 的动作靠 onTapGesture 承载（SwiftUI 里最轻的点击挂载） */
const SWIFT_TAPPABLE = new Set(["button", "primary", "ghost"])

function swiftNodeLine(n: IrNode, ir: Ir): string {
  const view = nodeView(n, ir) + ".offset(x: " + n.frame.x + ", y: " + n.frame.y + ")"
  const a = actionOf(n)
  if (a.kind === "none" || SWIFT_TAPPABLE.has(n.kind)) return view
  const closure = actionClosure(n)
  return closure ? view + ".onTapGesture { " + closure + " }" : view
}

function screenSwift(ir: Ir, s: IrScreen, index: number): ExportedFile {
  const name = screenName(s, index)
  const body = s.nodes
    .slice()
    .sort((a, b) => a.z - b.z)
    .map((n) => swiftNodeLine(n, ir))
    .join("\n")
  // 屏幕级状态与回调：无动作时一个都不生成，struct 头与改动前逐字节相同
  const wantBack = nodesUse(s.nodes, "back")
  const wantToggle = nodesUse(s.nodes, "toggle")
  const wantSheet = nodesUse(s.nodes, "sheet")
  const wantToast = nodesUse(s.nodes, "toast")
  const wantScroll = nodesUse(s.nodes, "scroll")
  const wantUrl = nodesUse(s.nodes, "url")

  // 主体：scroll 动作要用 ScrollViewReader 包一层，onChange 必须在它**内部**（proxy 才在作用域里）
  const inner: string[] = ["ZStack(alignment: .topLeading) {", indent(4, body), "}"]
  if (wantScroll)
    inner.push(
      indent(4, ".onChange(of: etdScrollTarget) { _, target in"),
      indent(8, "if let target { proxy.scrollTo(target, anchor: .top) }"),
      "    }",
    )
  const stack = wantScroll
    ? ["        ScrollViewReader { proxy in", indent(12, inner.join("\n")), "        }"]
    : indent(8, inner.join("\n")).split("\n")

  const modifiers: string[] = [
    "        .frame(width: " + s.w + ", height: " + s.h + ")",
    "        .background(AppColors.surface)",
  ]
  if (wantSheet)
    modifiers.push(
      indent(8, ".sheet(isPresented: Binding(get: { etdSheet != nil }, set: { if !$0 { etdSheet = nil } })) {"),
      indent(12, "VStack(alignment: .leading, spacing: 12) {"),
      indent(16, 'Text(etdSheet ?? "").font(.headline)'),
      indent(16, 'Button("关闭") { etdSheet = nil }'),
      "            }",
      "        }",
    )
  if (wantToast)
    modifiers.push(
      indent(8, '.alert("提示", isPresented: Binding(get: { etdAlert != nil }, set: { if !$0 { etdAlert = nil } })) {'),
      indent(12, 'Button("好") { etdAlert = nil }'),
      '        } message: { Text(etdAlert ?? "") }',
    )

  const lines = [
    "import SwiftUI",
    "",
    "struct " + name + "View: View {",
    "    var onNavigate: (String) -> Void = { _ in }",
    ...(wantBack ? ["    @Environment(\\.dismiss) private var dismiss"] : []),
    ...(wantUrl ? ["    @Environment(\\.openURL) private var openURL"] : []),
    ...(wantToggle
      ? [
          "    @State private var etdToggles: Set<String> = []",
          "    func etdToggle(_ key: String) { if etdToggles.contains(key) { etdToggles.remove(key) } else { etdToggles.insert(key) } }",
        ]
      : []),
    ...(wantSheet ? ["    @State private var etdSheet: String? = nil"] : []),
    ...(wantToast ? ["    @State private var etdAlert: String? = nil"] : []),
    ...(wantScroll
      ? [
          "    @State private var etdScrollTarget: String? = nil",
          "    func etdScroll(_ key: String) { etdScrollTarget = key }",
        ]
      : []),
    "",
    "    var body: some View {",
    ...stack,
    ...modifiers,
    "    }",
    "}",
    "",
  ]
  return { path: "Screens/" + name + "View.swift", content: lines.join("\n"), lang: "swift" }
}

export function exportSwiftUI(ir: Ir): ExportResult {
  const light = bundleOf(ir, "light").scheme
  const dark = bundleOf(ir, "dark").scheme
  const colorDef = (role: string, l: string, d: string) =>
    `    static let ${colorRoleName(role)} = Color(light: Color(${rgbExpr(l)}), dark: Color(${rgbExpr(d)}))`
  const roles = Object.keys(light) as (keyof typeof light)[]
  const head = brandHeaderComment(ir)
  const files: ExportedFile[] = []
  files.push({
    path: "Theme.swift",
    content: [
      ...(head ? [head] : []),
      "import SwiftUI",
      "#if canImport(UIKit)",
      "import UIKit",
      "#endif",
      "",
      "extension Color {",
      "    init(light: Color, dark: Color) {",
      "        #if canImport(UIKit)",
      "        self.init(uiColor: UIColor { traits in traits.userInterfaceStyle == .dark ? UIColor(dark) : UIColor(light) })",
      "        #else",
      "        self = light",
      "        #endif",
      "    }",
      "}",
      "",
      "enum AppColors {",
      ...roles.map((r) => colorDef("color." + colorRoleName(r), light[r], dark[r])),
      "}",
      "",
      "struct AppTheme<Content: View>: View {",
      "    let content: Content",
      "    init(@ViewBuilder content: () -> Content) { self.content = content() }",
      "    var body: some View { content }",
      "}",
      "",
      "struct AppRouter: View {",
      "    @State private var screen = " + JSON.stringify(ir.activeScreenId),
      "    var body: some View {",
      "        Group {",
      "            switch screen {",
      ...ir.screens.map((s, i) => "            case " + JSON.stringify(s.id) + ": " + screenName(s, i) + "View(onNavigate: { screen = $0 })"),
      "            default: " + screenName(ir.screens[0], 0) + "View(onNavigate: { screen = $0 })",
      "            }",
      "        }",
      "    }",
      "}",
      "",
    ].join("\n"),
    lang: "swift",
  })
  ir.screens.forEach((s, i) => files.push(screenSwift(ir, s, i)))
  const warnings = exportWarnings(ir)
  files.push(readmeFor(ir, "ios", files))
  return { target: "ios", files, warnings }
}

function rgbExpr(hex: string): string {
  const v = hex.replace("#", "")
  const c = [0, 2, 4].map((i) => (parseInt(v.slice(i, i + 2), 16) / 255).toFixed(3))
  return "red: " + c[0] + ", green: " + c[1] + ", blue: " + c[2]
}
