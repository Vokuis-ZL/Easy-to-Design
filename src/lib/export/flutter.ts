import type { Ir, IrNode, IrScreen } from "../ir"
import { bundleOf, argbOfCssColor } from "../ir"
import { colorRoleName } from "../tokens"
import { brandHeaderComment, exportWarnings, indent, readmeFor, roleOf, screenName, type ExportedFile, type ExportResult } from "./common"
import { actionOf, actionUrl, actionValue, gotoTarget, nodesUse } from "./action"

const DART_ICON: Record<string, string> = {
  home: "home",
  home2: "home_work",
  menu: "menu",
  search: "search",
  star: "star",
  add: "add",
  close: "close",
  check: "check",
  edit: "edit",
  delete: "delete",
  person: "person",
  people: "group",
  info: "info_outline",
  warn: "warning_amber",
  error: "error_outline",
  more_vert: "more_vert",
  back: "arrow_back",
  arrow_back: "arrow_back",
  next: "chevron_right",
  chevron_right: "chevron_right",
  arrow_drop_down: "arrow_drop_down",
  send: "send",
  share: "share",
  refresh: "refresh",
  favorite: "favorite",
  settings: "settings",
  play_arrow: "play_arrow",
  pause: "pause",
  lock: "lock",
  notifications: "notifications",
}

const dartIcon = (name: string): string => "Icons." + (DART_ICON[name] || "circle")
const str = (s: string): string => "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\$/g, "\\$").replace(/\n/g, "\\n") + "'"

function colorExpr(value: string | null): string {
  const role = roleOf(value)
  if (role) return "AppColors." + role
  return "AppColors.surfaceContainer"
}

/**
 * 作者显式纯色 → Flutter 惯用写法 `Color(0xFFRRGGBB)`，与本文件导出主题色时
 * 用的 hex 写法一致。解析不了（transparent / currentColor）返回 null，调用方回落 AppColors。
 */
function fillOverrideExpr(n: IrNode): string | null {
  const argb = argbOfCssColor(n.fillOverride)
  return argb ? "const Color(0x" + argb + ")" : null
}

function textRole(n: IrNode): string {
  const role = n.style.font ? n.style.font.role : "body"
  const map: Record<string, string> = {
    display: "displaySmall",
    headline: "headlineSmall",
    title: "titleMedium",
    body: "bodyMedium",
    label: "labelLarge",
  }
  return map[role] || "bodyMedium"
}

/**
 * 动作 → Flutter 的回调体（`onPressed:` 槽位）。
 * `goto` 沿用既有的 `onNavigate(target)`（老 `link` 与新 `action:goto` 同 target，逐字节不变）；
 * 其余动作落成 Material 惯用 API（Navigator / showModalBottomSheet / SnackBar / url_launcher）。
 */
function flutterAction(n: IrNode): string | null {
  const a = actionOf(n)
  switch (a.kind) {
    case "none":
      return null
    case "goto":
      return "() => onNavigate(" + str(gotoTarget(a, n)) + ")"
    case "back":
      return "() => Navigator.of(context).maybePop()"
    case "url": {
      const u = actionUrl(a)
      return u ? "() => onOpenUrl(" + str(u) + ")" : null
    }
    case "toggle":
      return "() => onToggle(" + str(actionValue(a, n.id)) + ")"
    case "sheet":
      return "() => showModalBottomSheet(context: context, builder: (_) => Padding(padding: const EdgeInsets.all(22), child: Text(" + str(actionValue(a, "面板")) + ")))"
    case "toast":
      return "() => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(" + str(actionValue(a, "已保存")) + ")))"
    case "scroll":
      return "() => onScroll(" + str(actionValue(a, "top")) + ")"
  }
}

function nodeWidget(n: IrNode): string {
  const label = str(n.content.text || "")
  const act = flutterAction(n)
  const nav = act || (n.interaction ? "() => onNavigate(" + str(n.interaction.to) + ")" : "() {}")
  switch (n.kind) {
    case "button":
    case "primary":
      return "ElevatedButton(onPressed: " + nav + ", child: Text(" + label + "))"
    case "ghost":
      return "OutlinedButton(onPressed: " + nav + ", child: Text(" + label + "))"
    case "iconbtn":
      return "IconButton(onPressed: () {}, icon: const Icon(" + dartIcon(n.content.icon || "star") + "))"
    case "fab":
      return "FloatingActionButton(onPressed: () {}, child: const Icon(" + dartIcon(n.content.icon || "add") + "))"
    case "extfab":
      return "FloatingActionButton.extended(onPressed: () {}, icon: const Icon(" + dartIcon(n.content.icon || "add") + "), label: Text(" + label + "))"
    case "splitbtn":
      return (
        "Row(children: [Expanded(child: ElevatedButton(onPressed: () {}, child: Text(" +
        label +
        "))), IconButton(onPressed: () {}, icon: const Icon(Icons.arrow_drop_down))])"
      )
    case "chip":
      return "Chip(label: Text(" + label + "))"
    case "badge":
      return "Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2), decoration: BoxDecoration(color: AppColors.error, borderRadius: BorderRadius.circular(8)), child: Text(" + label + ", style: Theme.of(context).textTheme.labelSmall?.copyWith(color: AppColors.onError)))"
    case "card": {
      const ov = fillOverrideExpr(n)
      return (
        "Card(" +
        (ov ? "color: " + ov + ", " : "") +
        "child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Expanded(child: Container(width: double.infinity, decoration: BoxDecoration(color: AppColors.primaryContainer, borderRadius: BorderRadius.circular(14)))), const SizedBox(height: 8), Text(" +
        label +
        ", style: Theme.of(context).textTheme.titleMedium)])))"
      )
    }
    case "list":
      return "ListTile(leading: const CircleAvatar(child: Icon(" + dartIcon(n.content.icon || "person") + ")), title: Text(" + label + "), trailing: const Icon(Icons.chevron_right))"
    case "appbar":
      return (
        "Container(color: AppColors.surfaceContainer, padding: const EdgeInsets.symmetric(horizontal: 12), child: Row(children: [const Icon(Icons.menu), const SizedBox(width: 10), Expanded(child: Text(" +
        label +
        ", style: Theme.of(context).textTheme.titleLarge)), const Icon(Icons.more_vert)]))"
      )
    case "navbar":
    case "navrail": {
      const items = n.composite ? n.composite.items : []
      const dests = items
        .map((it) => (n.kind === "navbar" ? "NavigationDestination(icon: const Icon(" + dartIcon(n.content.icon || "star") + "), label: " + str(it.label) + ")" : "NavigationRailDestination(icon: const Icon(" + dartIcon(n.content.icon || "star") + "), label: Text(" + str(it.label) + "))"))
        .join(", ")
      if (n.kind === "navrail") return "NavigationRail(selectedIndex: 0, onDestinationSelected: (_) {}, destinations: const [], labelType: NavigationRailLabelType.all, leading: const Icon(Icons.menu))"
      return "NavigationBar(selectedIndex: 0, onDestinationSelected: (_) {}, destinations: [" + (dests || "NavigationDestination(icon: const Icon(Icons.home), label: " + str(items[0]?.label || "Home") + ")") + "])"
    }
    case "tabs": {
      const items = n.composite ? n.composite.items : []
      const cells = items.map((it, i) => (i === (n.composite ? n.composite.selected : 0) ? "Tab(text: " + str(it.label) + ")" : "Tab(text: " + str(it.label) + ")")).join(", ")
      return "TabBar(isScrollable: true, tabs: [" + (cells || "Tab(text: " + label + ")") + "])"
    }
    case "search":
    case "input":
      return "TextField(decoration: InputDecoration(hintText: " + label + ", filled: true, border: OutlineInputBorder(borderRadius: BorderRadius.circular(28), borderSide: BorderSide.none)))"
    case "switch":
      return "Switch(value: " + String(!n.toggle) + ", onChanged: (_) {})"
    case "check":
      return "CheckboxListTile(value: " + String(!n.toggle) + ", onChanged: (_) {}, title: Text(" + label + "), controlAffinity: ListTileControlAffinity.leading, contentPadding: EdgeInsets.zero)"
    case "radio":
      return "RadioListTile<int>(value: 0, groupValue: 0, onChanged: (_) {}, title: Text(" + label + "), contentPadding: EdgeInsets.zero)"
    case "slider":
      return "Slider(value: 0.4, onChanged: (_) {})"
    case "divider":
      return "const Divider()"
    case "avatar":
      return "const CircleAvatar(radius: 28, child: Icon(Icons.person))"
    case "cover":
    case "bg": {
      const ov = fillOverrideExpr(n)
      return "Container(decoration: BoxDecoration(color: " + (ov || "AppColors.primaryContainer") + ", borderRadius: BorderRadius.circular(16)))"
    }
    case "dialog":
      return (
        "Card(child: Padding(padding: const EdgeInsets.all(22), child: Column(mainAxisSize: MainAxisSize.min, children: [const Icon(Icons.info_outline, color: AppColors.primary), const SizedBox(height: 8), Text(" +
        label +
        "), const SizedBox(height: 12), Row(mainAxisAlignment: MainAxisAlignment.end, children: [TextButton(onPressed: () {}, child: const Text('取消')), TextButton(onPressed: () {}, child: const Text('确认'))])])))"
      )
    case "snack":
      return "Container(padding: const EdgeInsets.symmetric(horizontal: 16), decoration: BoxDecoration(color: AppColors.inverseSurface, borderRadius: BorderRadius.circular(8)), child: Row(children: [Expanded(child: Text(" + label + ", style: TextStyle(color: AppColors.inverseOnSurface))), TextButton(onPressed: () {}, child: const Text('操作'))]))"
    case "box": {
      const ov = fillOverrideExpr(n) || "AppColors.surfaceContainerHigh"
      return n.content.text
        ? "Container(decoration: BoxDecoration(color: " + ov + ", borderRadius: BorderRadius.circular(16), border: Border.all(color: AppColors.outline, style: BorderStyle.solid)), alignment: Alignment.center, child: Text(" + label + "))"
        : "Container(decoration: BoxDecoration(color: " + ov + ", borderRadius: BorderRadius.circular(16)))"
    }
    case "html":
    case "licon":
      return "const Icon(" + dartIcon(n.content.icon || "star") + ")"
    case "title":
      return "Align(alignment: Alignment.centerLeft, child: Text(" + label + ", style: Theme.of(context).textTheme." + textRole(n) + "))"
    default:
      return "Align(alignment: Alignment.centerLeft, child: Text(" + label + ", style: Theme.of(context).textTheme." + textRole(n) + "?.copyWith(color: " + colorExpr(n.style.ink) + ")))"
  }
}

function screenDart(s: IrScreen, index: number): ExportedFile {
  const name = screenName(s, index)
  // url 需要 url_launcher，注释里点明依赖与调用方式（不引入运行时依赖，只在产物里提示）
  const wantUrl = nodesUse(s.nodes, "url")
  const ctor = ["super.key", "required this.onNavigate"]
  const fields = ["  final void Function(String) onNavigate;"]
  if (wantUrl) {
    ctor.push("this.onOpenUrl = _noopUrl")
    fields.push("  final void Function(String) onOpenUrl;")
  }
  if (nodesUse(s.nodes, "toggle")) {
    ctor.push("this.onToggle = _noopFlag")
    fields.push("  final void Function(String) onToggle;")
  }
  if (nodesUse(s.nodes, "scroll")) {
    ctor.push("this.onScroll = _noopFlag")
    fields.push("  final void Function(String) onScroll;")
  }
  const children = s.nodes
    .slice()
    .sort((a, b) => a.z - b.z)
    .map((n) => "Positioned(left: " + n.frame.x + ", top: " + n.frame.y + ", width: " + n.frame.w + ", height: " + n.frame.h + ", child: " + nodeWidget(n) + "),")
    .join("\n")
  const content = [
    "import 'package:flutter/material.dart';",
    "import '../theme.dart';",
    ...(wantUrl
      ? [
          "// 外部链接：在 pubspec.yaml 加 url_launcher，然后把 onOpenUrl 接到",
          "// launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication)",
          "import 'package:url_launcher/url_launcher.dart';",
          "void _noopUrl(String url) { launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication); }",
        ]
      : []),
    ...(ctor.length > 2 ? ["void _noopFlag(String key) {}"] : [""]),
    "class " + name + "Screen extends StatelessWidget {",
    "  const " + name + "Screen({" + ctor.join(", ") + "});",
    "",
    ...fields,
    "",
    "  @override",
    "  Widget build(BuildContext context) {",
    "    return SizedBox(",
    "      width: " + s.w + ",",
    "      height: " + s.h + ",",
    "      child: ColoredBox(",
    "        color: " + (s.bg.startsWith("#") ? "const Color(0xFF" + s.bg.replace("#", "").toUpperCase() + ")" : "AppColors.surface") + ",",
    "        child: Stack(children: [",
    indent(10, children),
    "        ]),",
    "      ),",
    "    );",
    "  }",
    "}",
    "",
  ].join("\n")
  return { path: "lib/screens/" + name + "Screen.dart", content, lang: "dart" }
}

export function exportFlutter(ir: Ir): ExportResult {
  const light = bundleOf(ir, "light").scheme
  const dark = bundleOf(ir, "dark").scheme
  const roles = Object.keys(light) as (keyof typeof light)[]
  const hex = (h: string) => "Color(0xFF" + h.replace("#", "").toUpperCase() + ")"
  const head = brandHeaderComment(ir)
  const theme = [
    ...(head ? [head] : []),
    "import 'package:flutter/material.dart';",
    "",
    "class AppColors {",
    "  AppColors._();",
    ...roles.map((r) => "  static const " + colorRoleName(r) + " = " + hex(light[r]) + ";"),
    "}",
    "",
    "class AppTheme {",
    "  AppTheme._();",
    "",
    "  static ThemeData light() => ThemeData(",
    "        useMaterial3: true,",
    "        colorScheme: const ColorScheme.light(",
    ...roles.slice(0, 12).map((r) => "          " + colorRoleName(r) + ": AppColors." + colorRoleName(r) + ","),
    "        ),",
    "      );",
    "",
    "  static ThemeData dark() => ThemeData(",
    "        useMaterial3: true,",
    "        colorScheme: const ColorScheme.dark(",
    ...roles.slice(0, 12).map((r) => "          " + colorRoleName(r) + ": AppColors." + colorRoleName(r) + ","),
    "        ),",
    "      );",
    "}",
    "",
    "// 深色模式建议值（light 为默认）：" + roles.map((r) => colorRoleName(r) + "=" + dark[r]).join(", "),
    "",
  ].join("\n")

  const main = [
    "import 'package:flutter/material.dart';",
    "import 'theme.dart';",
    ...ir.screens.map((s, i) => "import 'screens/" + screenName(s, i) + "Screen.dart';"),
    "",
    "void main() => runApp(const App());",
    "",
    "class App extends StatefulWidget {",
    "  const App({super.key});",
    "",
    "  @override",
    "  State<App> createState() => _AppState();",
    "}",
    "",
    "class _AppState extends State<App> {",
    "  String _screen = " + str(ir.activeScreenId) + ";",
    "",
    "  @override",
    "  Widget build(BuildContext context) {",
    "    return MaterialApp(",
    "      debugShowCheckedModeBanner: false,",
    "      theme: AppTheme.light(),",
    "      darkTheme: AppTheme.dark(),",
    "      home: Scaffold(",
    "        backgroundColor: AppColors.surfaceContainerLow,",
    "        body: Center(child: _screenFor(_screen)),",
    "      ),",
    "    );",
    "  }",
    "",
    "  Widget _screenFor(String id) {",
    "    switch (id) {",
    ...ir.screens.map((s, i) => "      case " + str(s.id) + ": return " + screenName(s, i) + "Screen(onNavigate: (next) => setState(() => _screen = next));"),
    ...(ir.screens.length ? ["      default: return " + screenName(ir.screens[0], 0) + "Screen(onNavigate: (next) => setState(() => _screen = next));"] : []),
    "    }",
    "  }",
    "}",
    "",
  ].join("\n")

  const files: ExportedFile[] = [
    { path: "lib/theme.dart", content: theme, lang: "dart" },
    { path: "lib/main.dart", content: main, lang: "dart" },
    ...ir.screens.map((s, i) => screenDart(s, i)),
    {
      path: "pubspec.yaml",
      content: [
        "name: etd_export",
        "description: Exported from easy to design",
        "publish_to: none",
        "version: 1.0.0",
        "",
        "environment:",
        "  sdk: '>=3.3.0 <4.0.0'",
        "",
        "dependencies:",
        "  flutter:",
        "    sdk: flutter",
        "",
        "flutter:",
        "  uses-material-design: true",
        "",
      ].join("\n"),
      lang: "yaml",
    },
  ]
  const warnings = exportWarnings(ir)
  files.push(readmeFor(ir, "flutter", files))
  return { target: "flutter", files, warnings }
}
