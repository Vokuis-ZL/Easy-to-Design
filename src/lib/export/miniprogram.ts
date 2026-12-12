import type { Ir, IrNode, IrScreen } from "../ir"
import { bundleOf } from "../ir"
import { toMiniProgramVars } from "../tokens"
import { escapeXml, exportWarnings, indent, kebab, readmeFor, relativeLuminance, screenDir, type ExportedFile, type ExportResult } from "./common"
import { actionOf, actionUrl, actionValue, gotoTarget, nodesUse } from "./action"

const RADIUS: Record<string, number> = { square: 8, rounded: 16, full: 24 }

/** 非 goto 动作 → 页面 JS 里的处理方法名（小程序惯用 API） */
const MP_HANDLERS: Record<string, string> = {
  back: "onBack",
  url: "onOpenUrl",
  toggle: "onToggle",
  sheet: "onSheet",
  toast: "onToast",
  scroll: "onScrollTo",
}

/** 参数型动作缺值时的可读兜底 */
const MP_VALUE_FALLBACK: Record<string, string> = {
  toggle: "switch",
  sheet: "面板",
  toast: "已保存",
  scroll: "top",
}

function styleOf(n: IrNode, ir: Ir): string {
  const parts = [
    "left:" + n.frame.x + "px",
    "top:" + n.frame.y + "px",
    "width:" + n.frame.w + "px",
    "height:" + n.frame.h + "px",
  ]
  const radius = n.kind === "avatar" || n.kind === "iconbtn" || n.kind === "fab" ? 999 : n.kind === "appbar" || n.kind === "navbar" || n.kind === "navrail" || n.kind === "tabs" || n.kind === "bg" ? 0 : RADIUS[ir.theme.shape] || 16
  parts.push("border-radius:" + radius + "px")
  const ov = fillOverrideCss(n)
  if (ov) parts.push("background:" + ov)
  else if (n.style.fill) parts.push("background:" + cssRef(n.style.fill))
  if (n.style.ink) parts.push("color:" + cssRef(n.style.ink))
  if (n.style.border) parts.push("border:" + n.style.border.width + "px solid " + cssRef(n.style.border.color))
  if (n.style.elevation > 0) parts.push("box-shadow:var(--elevation-" + n.style.elevation + ")")
  if (n.style.font) {
    parts.push("font-size:var(--text-" + n.style.font.role + "-size)")
    parts.push("font-weight:var(--text-" + n.style.font.role + "-weight)")
    parts.push("line-height:var(--text-" + n.style.font.role + "-line)")
  }
  return parts.join(";")
}

const cssRef = (v: string): string => (v.startsWith("#") ? v : "var(--" + v.replace(/\./g, "-") + ")")

/** 作者显式纯色：值已过 spec.ts 白名单，是合法 CSS，直接原样写进 style 即可 */
const fillOverrideCss = (n: IrNode): string => n.fillOverride || ""

function innerOf(n: IrNode): string[] {
  if (n.kind === "avatar" || n.kind === "cover" || n.kind === "bg") {
    // 显式纯色优先：别再塞占位图把作者的底色盖掉
    if (n.fillOverride) return []
    const src = n.content.image || "https://placehold.co/600x400"
    return ["<image src=\"" + src + "\" mode=\"aspectFill\" style=\"width:100%;height:100%;display:block\" />"]
  }
  if (n.kind === "html") return ["<text class=\"etd-clip\">" + escapeXml(n.content.text || "motion clip") + "</text>"]
  if (n.kind === "licon") return ["<text aria-hidden=\"true\">" + escapeXml(n.content.text || "★") + "</text>"]
  if (n.kind === "divider") return []
  if (n.kind === "input" || n.kind === "search") {
    return ["<input placeholder=\"" + escapeXml(n.content.text) + "\" placeholder-class=\"ph\" style=\"width:100%;height:100%\" />"]
  }
  if (n.kind === "switch") {
    return ["<switch checked=\"" + String(!n.toggle) + "\" />"]
  }
  if (n.kind === "check") {
    return ["<checkbox checked=\"" + String(!n.toggle) + "\" /><text>" + escapeXml(n.content.text || "") + "</text>"]
  }
  if (n.kind === "radio") {
    return ["<radio checked=\"" + String(!n.toggle) + "\" /><text>" + escapeXml(n.content.text || "") + "</text>"]
  }
  if (n.kind === "slider") {
    return ["<slider value=\"40\" block-size=\"20\" activeColor=\"var(--color-primary)\" backgroundColor=\"var(--color-secondary-container)\" />"]
  }
  if (n.composite) {
    return n.composite.items.map(
      (it, i) =>
        "<view class=\"item" + (i === n.composite!.selected ? " on" : "") + "\"><text>" + escapeXml(it.label) + "</text></view>",
    )
  }
  return ["<text>" + escapeXml(n.content.text || n.kind) + "</text>"]
}

function nodeWxml(n: IrNode, ir: Ir): string {
  const cls = "node n-" + kebab(n.kind) + (n.interactive ? " is-interactive" : "")
  const attrs = [
    'class="' + cls + '"',
    'style="' + styleOf(n, ir) + '"',
    'data-node="' + n.id + '"',
  ]
  // goto 沿用原有的 bindtap/data-to（老组件的 link 与新 action:goto 完全等价）
  const a = actionOf(n)
  if (a.kind === "goto") {
    const to = gotoTarget(a, n)
    if (to) attrs.push('bindtap="onTap"', 'data-to="' + to + '"')
  } else if (a.kind !== "none") {
    // 其余动作各自绑定页面 JS 里的小程序惯用 API（navigateBack / showToast / pageScrollTo…）
    const handler = MP_HANDLERS[a.kind]
    const url = actionUrl(a)
    // 非法 URL 落空后不产出任何绑定 —— 绝不导出 javascript:
    if (handler && (a.kind !== "url" || url)) {
      const param =
        a.kind === "url"
          ? ' data-url="' + escapeXml(url) + '"'
          : a.kind === "back"
            ? ""
            : ' data-value="' + escapeXml(actionValue(a, MP_VALUE_FALLBACK[a.kind] || "")) + '"'
      attrs.push('bindtap="' + handler + '"', 'data-action="' + a.kind + '"' + param)
    }
  }

  const inner = innerOf(n)
  const tag = n.kind === "divider" ? "view" : "view"
  if (!inner.length) return "<" + tag + " " + attrs.join(" ") + " />"
  if (inner.length === 1) return "<" + tag + " " + attrs.join(" ") + ">" + inner[0] + "</" + tag + ">"
  return "<" + tag + " " + attrs.join(" ") + ">\n" + indent(2, inner.join("\n")) + "\n</" + tag + ">"
}

function screenWxml(ir: Ir, s: IrScreen): string {
  const body = s.nodes
    .slice()
    .sort((a, b) => a.z - b.z)
    .map((n) => nodeWxml(n, ir))
    .join("\n")
  return (
    '<view class="screen' +
    (s.bgCls ? " " + s.bgCls : "") +
    '" style="position:relative;width:' +
    s.w +
    "px;height:" +
    s.h +
    "px;overflow:hidden;background:" +
    (s.bg.startsWith("#") ? s.bg : cssRef(s.bg)) +
    (s.bgSize ? ";background-size:" + s.bgSize : "") +
    '">\n' +
    indent(2, body) +
    "\n</view>\n"
  )
}

/**
 * 页面 JS 的动作处理方法。**没有非 goto 动作时返回空串** ——
 * 那样 Page({...}) 与改动前逐字节相同。
 */
function actionHandlers(s: IrScreen): string {
  const out: string[] = []
  if (nodesUse(s.nodes, "back")) out.push("  onBack() {\n    wx.navigateBack({ delta: 1 })\n  },\n")
  if (nodesUse(s.nodes, "url"))
    out.push("  onOpenUrl(e) {\n    const url = e.currentTarget.dataset.url\n    if (url) wx.setClipboardData({ data: url })\n  },\n")
  if (nodesUse(s.nodes, "toggle"))
    out.push("  onToggle(e) {\n    const key = e.currentTarget.dataset.value\n    const on = this.data.toggles && this.data.toggles[key]\n    this.setData({ ['toggles.' + key]: !on })\n  },\n")
  if (nodesUse(s.nodes, "sheet"))
    out.push("  onSheet(e) {\n    this.setData({ sheet: e.currentTarget.dataset.value })\n  },\n")
  if (nodesUse(s.nodes, "toast"))
    out.push("  onToast(e) {\n    wx.showToast({ title: e.currentTarget.dataset.value || '已保存', icon: 'none' })\n  },\n")
  if (nodesUse(s.nodes, "scroll"))
    out.push("  onScrollTo(e) {\n    wx.pageScrollTo({ selector: e.currentTarget.dataset.value || 'top', duration: 300 })\n  },\n")
  return out.join("")
}

export function exportMiniProgram(ir: Ir): ExportResult {
  const files: ExportedFile[] = []
  const pageIds = ir.screens.map((s, i) => "pages/" + screenDir(s, i) + "/index")
  const brand = ir.brand
  // 有品牌：导航栏跟随品牌画布底色与明度；无品牌：保持既有亮色白 + 黑字
  const navBg = brand && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(brand.bg) ? brand.bg : "#FFFFFF"
  const navTextStyle = brand ? (relativeLuminance(navBg) < 0.35 ? "white" : "black") : "black"
  files.push({
    path: "app.json",
    content: JSON.stringify(
      {
        pages: pageIds,
        window: { navigationBarTitleText: ir.meta.title || "easy to design", navigationBarBackgroundColor: navBg, navigationBarTextStyle: navTextStyle },
        style: "v2",
        sitemapLocation: "sitemap.json",
        lazyCodeLoading: "requiredComponents",
        ...(brand && brand.name ? { projectname: brand.name } : {}),
      },
      null,
      2,
    ) + "\n",
    lang: "json",
  })
  files.push({
    path: "sitemap.json",
    content: JSON.stringify({ rules: [{ action: "allow", page: "*" }] }, null, 2) + "\n",
    lang: "json",
  })
  files.push({
    path: "app.wxss",
    content:
      toMiniProgramVars(bundleOf(ir, "light")) +
      "\n" +
      [
        "view { box-sizing: border-box; }",
        ".screen { position: relative; overflow: hidden; }",
        ".node { position: absolute; display: flex; align-items: center; justify-content: center; overflow: hidden; }",
        ".node image { width: 100%; height: 100%; display: block; }",
        ".item { flex: 1; display: flex; align-items: center; justify-content: center; }",
        ".item.on { color: var(--color-primary); }",
        ".ph { color: var(--color-on-surface-variant); }",
        ".etd-clip { opacity: .6; font-size: 12px; }",
      ].join("\n") +
      "\n",
    lang: "css",
  })
  ir.screens.forEach((s, i) => {
    const dir = pageIds[i]
    files.push({ path: dir + ".wxml", content: screenWxml(ir, s), lang: "wxml" })
    files.push({ path: dir + ".wxss", content: "", lang: "css" })
    files.push({
      path: dir + ".json",
      content: JSON.stringify({ navigationBarTitleText: s.name }, null, 2) + "\n",
      lang: "json",
    })
    const routeMap = ir.screens
      .map((t, j) => "  " + JSON.stringify(t.id) + ": \"/" + pageIds[j] + "\"")
      .join(",\n")
    files.push({
      path: dir + ".js",
      content:
        "const ROUTES = {\n" +
        routeMap +
        "\n}\n\nPage({\n  data: {},\n  onTap(e) {\n    const to = e.currentTarget.dataset.to\n    if (to && ROUTES[to]) wx.navigateTo({ url: ROUTES[to] })\n  },\n" +
        actionHandlers(s) +
        "})\n",
      lang: "js",
    })
  })
  const warnings = exportWarnings(ir)
  files.push(readmeFor(ir, "miniprogram", files))
  return { target: "miniprogram", files, warnings }
}
