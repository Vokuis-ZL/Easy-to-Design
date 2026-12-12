import type { Ir, IrNode, IrScreen } from "../ir"
import { bundleOf, argbOfCssColor } from "../ir"
import { colorRoleName, textScaleOf, toKotlinColorScheme, type TextRole } from "../tokens"
import {
  brandHeaderComment,
  escapeKotlin,
  exportWarnings,
  indent,
  readmeFor,
  roleOf,
  screenName,
  type ExportedFile,
  type ExportResult,
} from "./common"
import { actionOf, actionUrl, actionValue, gotoTarget, nodesUse } from "./action"

const IMPORTS = [
  "import androidx.compose.foundation.background",
  "import androidx.compose.foundation.layout.Arrangement",
  "import androidx.compose.foundation.layout.Box",
  "import androidx.compose.foundation.layout.Column",
  "import androidx.compose.foundation.layout.Row",
  "import androidx.compose.foundation.layout.fillMaxSize",
  "import androidx.compose.foundation.layout.offset",
  "import androidx.compose.foundation.layout.padding",
  "import androidx.compose.foundation.layout.size",
  "import androidx.compose.foundation.shape.RoundedCornerShape",
  "import androidx.compose.material.icons.Icons",
  "import androidx.compose.material.icons.filled.Add",
  "import androidx.compose.material.icons.filled.Menu",
  "import androidx.compose.material.icons.filled.MoreVert",
  "import androidx.compose.material.icons.filled.Search",
  "import androidx.compose.material.icons.filled.Star",
  "import androidx.compose.material3.AssistChip",
  "import androidx.compose.material3.Badge",
  "import androidx.compose.material3.Button",
  "import androidx.compose.material3.Card",
  "import androidx.compose.material3.Checkbox",
  "import androidx.compose.material3.ExtendedFloatingActionButton",
  "import androidx.compose.material3.FloatingActionButton",
  "import androidx.compose.material3.HorizontalDivider",
  "import androidx.compose.material3.Icon",
  "import androidx.compose.material3.IconButton",
  "import androidx.compose.material3.ListItem",
  "import androidx.compose.material3.MaterialTheme",
  "import androidx.compose.material3.NavigationBar",
  "import androidx.compose.material3.NavigationBarItem",
  "import androidx.compose.material3.NavigationRail",
  "import androidx.compose.material3.NavigationRailItem",
  "import androidx.compose.material3.OutlinedButton",
  "import androidx.compose.material3.OutlinedTextField",
  "import androidx.compose.material3.RadioButton",
  "import androidx.compose.material3.Slider",
  "import androidx.compose.material3.Surface",
  "import androidx.compose.material3.Switch",
  "import androidx.compose.material3.Tab",
  "import androidx.compose.material3.TabRow",
  "import androidx.compose.material3.Text",
  "import androidx.compose.material3.TopAppBar",
  "import androidx.compose.runtime.Composable",
  "import androidx.compose.ui.Alignment",
  "import androidx.compose.ui.Modifier",
  "import androidx.compose.ui.graphics.Color",
  "import androidx.compose.ui.text.font.FontWeight",
  "import androidx.compose.ui.text.style.TextAlign",
  "import androidx.compose.ui.unit.dp",
  "import androidx.compose.ui.unit.sp",
]

const TEXT_STYLE: Record<TextRole, string> = {
  display: "displaySmall",
  headline: "headlineMedium",
  title: "titleLarge",
  body: "bodyMedium",
  label: "labelLarge",
}

const RADIUS_BY_SHAPE: Record<string, { xs: number; sm: number; md: number; lg: number; xl: number }> = {
  square: { xs: 4, sm: 6, md: 8, lg: 10, xl: 14 },
  rounded: { xs: 4, sm: 8, md: 12, lg: 16, xl: 28 },
  full: { xs: 8, sm: 14, md: 20, lg: 24, xl: 40 },
}

function colorSchemeExpr(value: string | null, _ir: Ir): string {
  const role = roleOf(value)
  if (role) return "MaterialTheme.colorScheme." + role
  return "Color(0xFF" + (value || "#000000").replace("#", "").toUpperCase() + ")"
}

function bgExpr(bg: string): string {
  return bg.startsWith("#") ? "Color(0xFF" + bg.replace("#", "").toUpperCase() + ")" : bg
}

/**
 * 节点的底色表达式：`fillOverride`（作者显式纯色）优先于 `style.fill`（令牌推导）。
 * 返回 null 表示回落令牌 —— 调用方据此保持原样，保证「无 style 逐字节不变」。
 * 6 位 hex 补 alpha，8 位 hex 已是 ARGB，交给 ir.ts 的单一解析器。
 */
function fillOverrideExpr(n: IrNode): string | null {
  const argb = argbOfCssColor(n.fillOverride)
  return argb ? "Color(0x" + argb + ")" : null
}

/**
 * 动作 → Compose 的 onClick 表达式。
 * `goto` 用屏幕组件既有的 `onNavigate(target)` 参数（老 `link` 与新 `action:goto` 推导出同一个 target，
 * 所以无动作/老文档逐字节不变）；其余动作落成 Material 惯用 API。
 */
function clickExpr(n: IrNode): string | null {
  const a = actionOf(n)
  switch (a.kind) {
    case "none":
      return null
    case "goto":
      return "onNavigate(" + JSON.stringify(gotoTarget(a, n)) + ")"
    case "back":
      return "onBack()"
    case "url": {
      const u = actionUrl(a)
      return u ? "LocalContext.current.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(" + JSON.stringify(u) + ")))" : null
    }
    case "toggle":
      return "onToggle(" + JSON.stringify(actionValue(a, n.id)) + ")"
    case "sheet":
      return "etdSheet = " + JSON.stringify(actionValue(a, "面板"))
    case "toast":
      return 'Toast.makeText(LocalContext.current, ' + JSON.stringify(actionValue(a, "已保存")) + ', Toast.LENGTH_SHORT).show()'
    case "scroll":
      return "onScroll(" + JSON.stringify(actionValue(a, "top")) + ")"
  }
}

/** onClick 槽位：有动作就用动作，否则保持改动前的 `onNavigate("")` 字面量 */
function onClickOf(n: IrNode): string {
  return clickExpr(n) || "onNavigate(" + JSON.stringify(n.interaction ? n.interaction.to : "") + ")"
}

/** 这些 kind 自身没有 onClick 参数，动作要靠外层 clickable 承载 */
const CLICKABLE_KINDS = new Set([
  "button",
  "primary",
  "ghost",
  "iconbtn",
  "fab",
  "extfab",
  "chip",
  "dialog",
  "snack",
])

function nodeBody(n: IrNode, ir: Ir): string {
  const text = escapeKotlin(n.content.text || "")
  const scheme = (v: string | null) => colorSchemeExpr(v, ir)
  if (n.kind === "button" || n.kind === "primary") {
    return "Button(onClick = { " + onClickOf(n) + " }, modifier = Modifier.fillMaxSize()) { Text(" + JSON.stringify(text) + ") }"
  }
  if (n.kind === "ghost") {
    return "OutlinedButton(onClick = { " + onClickOf(n) + " }, modifier = Modifier.fillMaxSize()) { Text(" + JSON.stringify(text) + ") }"
  }
  if (n.kind === "iconbtn") {
    return "IconButton(onClick = {}, modifier = Modifier.fillMaxSize()) { Icon(Icons.Filled.Star, contentDescription = " + JSON.stringify(text) + ") }"
  }
  if (n.kind === "fab") {
    return "FloatingActionButton(onClick = {}, modifier = Modifier.fillMaxSize()) { Icon(Icons.Filled.Add, contentDescription = " + JSON.stringify(text) + ") }"
  }
  if (n.kind === "extfab") {
    return "ExtendedFloatingActionButton(onClick = {}, modifier = Modifier.fillMaxSize(), text = { Text(" + JSON.stringify(text) + ") }, icon = { Icon(Icons.Filled.Add, contentDescription = null) })"
  }
  if (n.kind === "splitbtn") {
    return "Button(onClick = {}, modifier = Modifier.fillMaxSize()) { Text(" + JSON.stringify(text) + "); Icon(Icons.Filled.MoreVert, contentDescription = null) }"
  }
  if (n.kind === "fabmenu") {
    return "Card(modifier = Modifier.fillMaxSize()) { Column(modifier = Modifier.padding(8.dp)) { Text(" + JSON.stringify(text) + "); Icon(Icons.Filled.Add, contentDescription = null) } }"
  }
  if (n.kind === "chip") {
    return "AssistChip(onClick = {}, modifier = Modifier.fillMaxSize(), label = { Text(" + JSON.stringify(text) + ") })"
  }
  if (n.kind === "card") {
    const ov = fillOverrideExpr(n)
    const colors = ov ? ", colors = CardDefaults.cardColors(containerColor = " + ov + ")" : ""
    return "Card(modifier = Modifier.fillMaxSize()" + colors + ") { Column(modifier = Modifier.padding(16.dp)) { Text(" + JSON.stringify(text) + ", style = MaterialTheme.typography.titleMedium); Text(\"\", style = MaterialTheme.typography.bodySmall) } }"
  }
  if (n.kind === "list") {
    return "ListItem(modifier = Modifier.fillMaxSize(), headlineContent = { Text(" + JSON.stringify(text) + ") }, supportingContent = { Text(\"\") })"
  }
  if (n.kind === "appbar") {
    return "TopAppBar(modifier = Modifier.fillMaxSize(), title = { Text(" + JSON.stringify(text) + ") }, navigationIcon = { Icon(Icons.Filled.Menu, contentDescription = null) }, actions = { Icon(Icons.Filled.MoreVert, contentDescription = null) })"
  }
  if (n.kind === "navbar" || n.kind === "navrail") {
    const items = (n.composite ? n.composite.items : []).map((it, i) => ({ it, i }))
    const rows = items
      .map(
        ({ it, i }) =>
          (n.kind === "navbar" ? "NavigationBarItem(" : "NavigationRailItem(") +
          "selected = " + (i === (n.composite ? n.composite.selected : 0)) + ", " +
          "onClick = {}, " +
          "icon = { Icon(Icons.Filled.Star, contentDescription = null) }, " +
          "label = { Text(" + JSON.stringify(escapeKotlin(it.label)) + ") })",
      )
      .join(", ")
    const container = n.kind === "navbar" ? "NavigationBar(" : "NavigationRail("
    return container + "modifier = Modifier.fillMaxSize()) { " + rows + " }"
  }
  if (n.kind === "tabs") {
    const items = (n.composite ? n.composite.items : []).map((it, i) => ({ it, i }))
    const tabs = items
      .map(
        ({ it, i }) =>
          "Tab(selected = " + (i === (n.composite ? n.composite.selected : 0)) + ", onClick = {}, text = { Text(" + JSON.stringify(escapeKotlin(it.label)) + ") })",
      )
      .join(", ")
    return "TabRow(selectedTabIndex = " + (n.composite ? n.composite.selected : 0) + ", modifier = Modifier.fillMaxSize()) { " + tabs + " }"
  }
  if (n.kind === "ftoolbar") {
    return "Surface(modifier = Modifier.fillMaxSize(), shape = MaterialTheme.shapes.large, color = MaterialTheme.colorScheme.primaryContainer) { Row(modifier = Modifier.fillMaxSize(), horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.CenterVertically) { IconButton(onClick = {}) { Icon(Icons.Filled.Star, contentDescription = null) }; IconButton(onClick = {}) { Icon(Icons.Filled.MoreVert, contentDescription = null) } } }"
  }
  if (n.kind === "search" || n.kind === "input") {
    return "OutlinedTextField(value = \"\", onValueChange = {}, modifier = Modifier.fillMaxSize(), placeholder = { Text(" + JSON.stringify(text) + ") }, leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) })"
  }
  if (n.kind === "switch") {
    return "Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { Switch(checked = " + String(!n.toggle) + ", onCheckedChange = {}) }"
  }
  if (n.kind === "check" || n.kind === "radio") {
    return "Row(modifier = Modifier.fillMaxSize(), verticalAlignment = Alignment.CenterVertically) { " +
      (n.kind === "radio"
        ? "RadioButton(selected = " + String(!n.toggle) + ", onClick = null)"
        : "Checkbox(checked = " + String(!n.toggle) + ", onCheckedChange = null)") +
      "; Text(" + JSON.stringify(text) + ") }"
  }
  if (n.kind === "slider") {
    return "Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { Slider(value = 0.4f, onValueChange = {}) }"
  }
  if (n.kind === "divider") return "HorizontalDivider(modifier = Modifier.fillMaxSize())"
  if (n.kind === "badge") {
    return "Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { Badge { Text(" + JSON.stringify(text) + ") } }"
  }
  if (n.kind === "dialog") {
    return "Card(modifier = Modifier.fillMaxSize()) { Column(modifier = Modifier.padding(22.dp)) { Text(" + JSON.stringify(text) + ", style = MaterialTheme.typography.titleLarge); Row(horizontalArrangement = Arrangement.End) { Text(\"取消\"); Text(\"确认\") } } }"
  }
  if (n.kind === "snack") {
    return "Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.inverseSurface, shape = MaterialTheme.shapes.small) { Text(" + JSON.stringify(text) + ", color = MaterialTheme.colorScheme.inverseOnSurface, modifier = Modifier.padding(16.dp)) }"
  }
  if (n.kind === "box") {
    const ov = fillOverrideExpr(n)
    return "Surface(modifier = Modifier.fillMaxSize(), tonalElevation = " + n.style.elevation + ".dp" + (ov ? ", color = " + ov : "") + ") { }"
  }
  if (n.kind === "avatar" || n.kind === "cover" || n.kind === "bg") {
    const ov = fillOverrideExpr(n)
    return "Box(modifier = Modifier.fillMaxSize().background(" + (ov || scheme(n.style.fill || "color.surface-container-high")) + "))"
  }
  if (n.kind === "licon") {
    return "Icon(Icons.Filled.Star, contentDescription = " + JSON.stringify(text) + ", modifier = Modifier.fillMaxSize())"
  }
  if (n.kind === "html") {
    return "Box(modifier = Modifier.fillMaxSize().background(" + scheme("color.surface-container") + "))"
  }
  const style = n.style.font ? "MaterialTheme.typography." + TEXT_STYLE[n.style.font.role] : "MaterialTheme.typography.bodyMedium"
  return "Text(" + JSON.stringify(text) + ", style = " + style + ")"
}

function nodeKt(n: IrNode, ir: Ir): string {
  const radius = n.style.radius === 999 ? 999 : Math.max(0, Math.round(n.style.radius || 16))
  const fill = n.style.fill ? ".background(" + colorSchemeExpr(n.style.fill, ir) + ", shape = RoundedCornerShape(" + radius + ".dp))" : ""
  // 自身没有 onClick 槽位的 kind（有 card/text/icon…）用 clickable 承载动作
  const click = !CLICKABLE_KINDS.has(n.kind) ? clickExpr(n) : null
  const onClick = click ? ".clickable { " + click + " }" : ""
  const box =
    "Box(modifier = Modifier.offset(x = " +
    n.frame.x +
    ".dp, y = " +
    n.frame.y +
    ".dp).size(" +
    n.frame.w +
    ".dp, " +
    n.frame.h +
    ".dp)" +
    onClick +
    fill +
    ")"
  return box + " {\n" + indent(2, nodeBody(n, ir)) + "\n}"
}

function screenKt(ir: Ir, s: IrScreen, index: number): ExportedFile {
  const name = screenName(s, index)
  const body = s.nodes
    .slice()
    .sort((a, b) => a.z - b.z)
    .map((n) => nodeKt(n, ir))
    .join("\n")
  // CardDefaults 只在真有 card 被显式覆写底色时才需要 —— 条件插入到字母序正确的位置，
  // 无 style 时 import 列表与改动前逐字节相同。动作需要的 import 同理。
  const extraImports: string[] = []
  if (s.nodes.some((n) => needsClickable(n)))
    extraImports.push("import androidx.compose.foundation.clickable")
  if (nodesUse(s.nodes, "sheet"))
    extraImports.push(
      "import androidx.compose.material3.TextButton",
      "import androidx.compose.runtime.getValue",
      "import androidx.compose.runtime.mutableStateOf",
      "import androidx.compose.runtime.remember",
      "import androidx.compose.runtime.setValue",
    )
  if (s.nodes.some((n) => actionOf(n).kind === "url"))
    extraImports.push("import android.content.Intent", "import android.net.Uri", "import androidx.compose.ui.platform.LocalContext")
  if (s.nodes.some((n) => actionOf(n).kind === "toast"))
    extraImports.push("import android.widget.Toast", "import androidx.compose.ui.platform.LocalContext")
  const needsCardDefaults = s.nodes.some((n) => n.kind === "card" && fillOverrideExpr(n) !== null)
  if (needsCardDefaults) extraImports.push("import androidx.compose.material3.CardDefaults")
  const imports = extraImports.length ? mergeImports(IMPORTS, extraImports) : IMPORTS
  // 动作需要的屏幕级状态与回调：无动作时一个都不生成，函数签名与改动前逐字节相同
  const st = composeState(s)
  const lines = [
    "package ui.screen",
    "",
    ...imports,
    "",
    "@Composable",
    "fun " + name + "Screen(" + (["onNavigate: (String) -> Unit = {}"] as string[]).concat(st.params).join(", ") + ") {",
    ...st.decls.map((d) => "    " + d),
    "    Box(",
    "        modifier = Modifier",
    "            .size(" + s.w + ".dp, " + s.h + ".dp)",
    "            .background(" + bgExpr(s.bg) + ")",
    "    ) {",
    indent(8, body),
    "    }",
    ...st.layers,
    "}",
    "",
  ]
  return { path: "ui/screen/" + name + "Screen.kt", content: lines.join("\n"), lang: "kotlin" }
}

/** 该 kind 自身没有 onClick 槽位、动作要靠 Modifier.clickable 承载 */
const needsClickable = (n: IrNode): boolean => !CLICKABLE_KINDS.has(n.kind) && !!clickExpr(n)

/** 按字母序把额外 import 插进已有列表，保证产物确定（不 append 到末尾） */
function mergeImports(base: string[], extra: string[]): string[] {
  const all = [...new Set([...base, ...extra])].sort()
  return all
}

/** 屏幕级状态/回调：只为真正用到的动作生成 */
function composeState(s: IrScreen): { params: string[]; decls: string[]; layers: string[] } {
  const params: string[] = []
  const decls: string[] = []
  const layers: string[] = []
  if (nodesUse(s.nodes, "back")) params.push("onBack: () -> Unit = {}")
  if (nodesUse(s.nodes, "toggle"))
    params.push("onToggle: (String) -> Unit = {}")
  if (nodesUse(s.nodes, "scroll")) params.push("onScroll: (String) -> Unit = {}")
  if (nodesUse(s.nodes, "sheet")) {
    decls.push("var etdSheet by remember { mutableStateOf<String?>(null) }")
    layers.push(
      indent(
        4,
        [
          "etdSheet?.let { title ->",
          "    Surface(shape = MaterialTheme.shapes.extraLarge, color = MaterialTheme.colorScheme.surfaceContainerHigh) {",
          "        Column(modifier = Modifier.padding(22.dp)) {",
          "            Text(title, style = MaterialTheme.typography.titleMedium)",
          "            TextButton(onClick = { etdSheet = null }) { Text(\"关闭\") }",
          "        }",
          "    }",
          "}",
        ].join("\n"),
      ),
    )
  }
  return { params, decls, layers }
}

export function exportCompose(ir: Ir): ExportResult {
  const light = toKotlinColorScheme(bundleOf(ir, "light"))
  const dark = toKotlinColorScheme(bundleOf(ir, "dark"))
  const radius = RADIUS_BY_SHAPE[ir.theme.shape] || RADIUS_BY_SHAPE.rounded
  const head = brandHeaderComment(ir)
  const files: ExportedFile[] = []
  files.push({
    path: "ui/theme/Color.kt",
    content: [
      "package ui.theme",
      "",
      "import androidx.compose.material3.darkColorScheme",
      "import androidx.compose.material3.lightColorScheme",
      "import androidx.compose.ui.graphics.Color",
      "",
      dark,
      "",
      light,
      "",
    ].join("\n"),
    lang: "kotlin",
  })
  files.push({
    path: "ui/theme/Shape.kt",
    content: [
      "package ui.theme",
      "",
      "import androidx.compose.foundation.shape.RoundedCornerShape",
      "import androidx.compose.material3.Shapes",
      "import androidx.compose.ui.unit.dp",
      "",
      "val AppShapes = Shapes(",
      "    extraSmall = RoundedCornerShape(" + radius.xs + ".dp),",
      "    small = RoundedCornerShape(" + radius.sm + ".dp),",
      "    medium = RoundedCornerShape(" + radius.md + ".dp),",
      "    large = RoundedCornerShape(" + radius.lg + ".dp),",
      "    extraLarge = RoundedCornerShape(" + radius.xl + ".dp),",
      ")",
      "",
    ].join("\n"),
    lang: "kotlin",
  })
  files.push({
    path: "ui/theme/Type.kt",
    content: [
      "package ui.theme",
      "",
      "import androidx.compose.material3.Typography",
      "import androidx.compose.ui.text.TextStyle",
      "import androidx.compose.ui.text.font.FontWeight",
      "import androidx.compose.ui.unit.sp",
      "",
      "val AppTypography = Typography(",
      ...[
        ["displaySmall", "display"],
        ["headlineMedium", "headline"],
        ["titleLarge", "title"],
        ["bodyMedium", "body"],
        ["labelLarge", "label"],
      ].map(([kt, role]) => {
        const t = textScaleOf(role as TextRole)
        return (
          "    " + kt + " = TextStyle(fontSize = " + t.size + ".sp, lineHeight = " + t.line + ".sp, fontWeight = FontWeight(" + t.weight + "), letterSpacing = " + t.tracking + ".sp),"
        )
      }),
      ")",
      "",
    ].join("\n"),
    lang: "kotlin",
  })
  files.push({
    path: "ui/theme/Theme.kt",
    content: [
      ...(head ? [head] : []),
      "package ui.theme",
      "",
      "import androidx.compose.foundation.isSystemInDarkTheme",
      "import androidx.compose.material3.MaterialTheme",
      "import androidx.compose.material3.darkColorScheme",
      "import androidx.compose.material3.lightColorScheme",
      "import androidx.compose.runtime.Composable",
      "import androidx.compose.ui.graphics.Color",
      "",
      "private val LightColors = " + light.replace(/^val LightColorScheme = /, ""),
      "private val DarkColors = " + dark.replace(/^val DarkColorScheme = /, ""),
      "",
      "@Composable",
      "fun AppTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {",
      "    MaterialTheme(",
      "        colorScheme = if (darkTheme) DarkColors else LightColors,",
      "        shapes = AppShapes,",
      "        typography = AppTypography,",
      "        content = content,",
      "    )",
      "}",
      "",
    ].join("\n"),
    lang: "kotlin",
  })
  ir.screens.forEach((s, i) => files.push(screenKt(ir, s, i)))
  // 只有真的用到 back 才引入导航栈；否则 Router 与改动前逐字节相同
  const wantBack = ir.screens.some((s) => nodesUse(s.nodes, "back"))
  files.push({
    path: "ui/screen/Router.kt",
    content: [
      "package ui.screen",
      "",
      "import androidx.compose.runtime.Composable",
      "import androidx.compose.runtime.getValue",
      "import androidx.compose.runtime.mutableStateOf",
      "import androidx.compose.runtime.remember",
      "import androidx.compose.runtime.setValue",
      ...(wantBack ? ["import androidx.compose.runtime.mutableStateListOf"] : []),
      "",
      "@Composable",
      "fun AppRouter(start: String = " + JSON.stringify(ir.activeScreenId) + ") {",
      "    var screen by remember { mutableStateOf(start) }",
      ...(wantBack
        ? [
            "    val stack = remember { mutableStateListOf(start) }",
            "    val navigate: (String) -> Unit = { to ->",
            "        stack.add(screen)",
            "        screen = to",
            "    }",
            "    val back: () -> Unit = { screen = if (stack.size > 1) stack.removeAt(stack.lastIndex) else start }",
          ]
        : []),
      "    when (screen) {",
      ...ir.screens.map((s, i) =>
        "        " +
        JSON.stringify(s.id) +
        " -> " +
        screenName(s, i) +
        "Screen(onNavigate = " +
        (nodesUse(s.nodes, "back") ? "navigate" : "{ screen = it }") +
        (nodesUse(s.nodes, "back") ? ", onBack = back" : "") +
        ")",
      ),
      "    }",
      "}",
      "",
    ].join("\n"),
    lang: "kotlin",
  })
  const warnings = exportWarnings(ir)
  files.push(readmeFor(ir, "android", files))
  return { target: "android", files, warnings }
}

export const composeRoleOf = colorRoleName
