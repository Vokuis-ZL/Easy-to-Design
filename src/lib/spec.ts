import type { PartKind } from "../types"
import type { TextRole } from "./tokens"

/**
 * 单一真相层：所有组件的元数据只在此声明。
 * 画布默认尺寸、调色板分组、相连族、语义标签、IR 语义、提示词文案，
 * 全部由本表派生，避免 PARTS / SEMANTICS / KIND_CN / KIND_TEXT 多处漂移。
 */

export type ConnectFam = "button" | "chip" | "list" | ""

export interface KindSemantics {
  tag: string
  role: string
  interactive: boolean
  text?: TextRole
}

export interface KindSpec {
  kind: PartKind
  /** 默认（中文）名称，供无 g11n 上下文与旧测试使用 */
  label: string
  /** g11n 词典键：part.<kind> */
  labelKey: string
  /** 调色板分组键 */
  group: "btn" | "nav" | "form" | "content" | "image" | "media" | ""
  /** 是否在左侧组件调色板展示 */
  palette: boolean
  w: number
  h: number
  text: string
  family: ConnectFam
  axis: "x" | "y"
  /** 可作为其他组件的背景容器，重叠告警豁免 */
  container: boolean
  semantics: KindSemantics
}

const S = (
  kind: PartKind,
  label: string,
  group: KindSpec["group"],
  w: number,
  h: number,
  text: string,
  semantics: KindSemantics,
  opts: { family?: ConnectFam; axis?: "x" | "y"; container?: boolean; palette?: boolean } = {},
): KindSpec => ({
  kind,
  label,
  labelKey: "part." + kind,
  group,
  palette: opts.palette !== false,
  w,
  h,
  text,
  family: opts.family ?? "",
  axis: opts.axis ?? "x",
  container: !!opts.container,
  semantics,
})

export const KIND_SPECS: KindSpec[] = [
  // 按钮族（相连 run 轴 = x）
  S("button", "按钮", "btn", 160, 52, "按钮", { tag: "button", role: "button", interactive: true, text: "label" }, { family: "button" }),
  S("primary", "主按钮", "btn", 180, 54, "开始设计", { tag: "button", role: "button", interactive: true, text: "label" }, { family: "button" }),
  S("ghost", "幽灵按钮", "btn", 160, 52, "次要操作", { tag: "button", role: "button", interactive: true, text: "label" }, { family: "button" }),
  S("iconbtn", "图标按钮", "btn", 52, 52, "★", { tag: "button", role: "button", interactive: true }, { family: "button" }),
  S("fab", "悬浮按钮", "btn", 64, 64, "+", { tag: "button", role: "button", interactive: true }),
  S("extfab", "扩展FAB", "btn", 170, 56, "新建", { tag: "button", role: "button", interactive: true, text: "label" }),
  S("splitbtn", "拆分按钮", "btn", 210, 56, "发送", { tag: "button", role: "button", interactive: true, text: "label" }),
  S("fabmenu", "FAB菜单", "btn", 220, 300, "菜单", { tag: "div", role: "menu", interactive: true, text: "label" }, { container: true }),
  S("chip", "标签片", "btn", 120, 36, "标签", { tag: "button", role: "chip", interactive: true, text: "label" }, { family: "chip", container: true }),
  S("badge", "徽标", "btn", 90, 32, "NEW", { tag: "span", role: "status", interactive: false, text: "label" }),
  // chip 的「多选一」容器：family=chip 让它与单个 chip 落在同一相连族，
  // 沿 x 轴并排联动；壳内会容纳若干 chip，故 container=true
  S("chipgroup", "标签组", "btn", 220, 36, "全部 进行中 已完成", { tag: "div", role: "group", interactive: true, text: "label" }, { family: "chip", container: true }),

  // 导航族
  S("navbar", "导航栏", "nav", 340, 64, "导航", { tag: "nav", role: "navigation", interactive: false, text: "label" }, { container: true }),
  S("navrail", "侧边导轨", "nav", 96, 600, "导航", { tag: "nav", role: "navigation", interactive: false, text: "label" }, { container: true }),
  S("appbar", "顶栏", "nav", 340, 60, "标题栏", { tag: "header", role: "banner", interactive: false, text: "title" }, { container: true }),
  S("tabs", "标签页", "nav", 320, 48, "首页 发现 我的", { tag: "div", role: "tablist", interactive: true, text: "label" }, { container: true }),
  S("ftoolbar", "浮动工具栏", "nav", 240, 64, "工具", { tag: "div", role: "toolbar", interactive: false }, { container: true }),
  S("search", "搜索条", "nav", 300, 48, "搜索", { tag: "search", role: "searchbox", interactive: true, text: "body" }),
  // 与 tabs 同族的底部标签栏：每个 tab 可点（interactive），但 nav 壳本身不可点。
  // 壳内会容纳各个 tab，故 container=true
  S("tabbar", "标签栏", "nav", 320, 56, "首页 发现 我的", { tag: "nav", role: "tablist", interactive: true, text: "label" }, { container: true }),

  // 表单族
  S("input", "输入框", "form", 280, 52, "请输入", { tag: "input", role: "textbox", interactive: true, text: "body" }),
  S("switch", "开关", "form", 64, 34, "", { tag: "button", role: "switch", interactive: true }),
  S("check", "复选框", "form", 150, 36, "记住我", { tag: "input", role: "checkbox", interactive: true, text: "body" }),
  S("radio", "单选框", "form", 150, 36, "选项一", { tag: "input", role: "radio", interactive: true, text: "body" }),
  S("slider", "滑块", "form", 240, 36, "", { tag: "input", role: "slider", interactive: true }),
  // 收起态是一个 48px 触控目标的触发区，展开浮层由同一块内部渲染，故 container=true
  S("dropdown", "下拉菜单", "form", 200, 48, "请选择", { tag: "button", role: "combobox", interactive: true, text: "label" }, { container: true }),

  // 内容族
  S("card", "卡片", "content", 300, 180, "卡片标题", { tag: "article", role: "group", interactive: false, text: "title" }, { container: true }),
  S("list", "列表项", "content", 320, 64, "列表标题", { tag: "li", role: "listitem", interactive: true, text: "body" }, { family: "list", axis: "y", container: true }),
  S("text", "正文", "content", 260, 40, "这是一段示例正文", { tag: "p", role: "text", interactive: false, text: "body" }),
  S("title", "大标题", "content", 280, 56, "高级前端界面", { tag: "h2", role: "heading", interactive: false, text: "headline" }),
  S("dialog", "弹窗", "content", 300, 200, "确认操作吗", { tag: "dialog", role: "dialog", interactive: false, text: "title" }, { container: true }),
  S("snack", "消息条", "content", 300, 52, "已保存成功", { tag: "div", role: "alert", interactive: false, text: "body" }, { container: true }),
  S("divider", "分割线", "content", 280, 12, "", { tag: "hr", role: "separator", interactive: false }),
  S("box", "容器", "content", 280, 160, "", { tag: "div", role: "group", interactive: false, text: "body" }, { container: true }),

  // 状态与反馈族（纯展示，不承载交互；linearbar/dividertext 天然可以薄）
  S("linearbar", "线性进度条", "content", 240, 24, "上传中", { tag: "div", role: "progressbar", interactive: false, text: "label" }),
  S("circularbar", "圆形进度条", "content", 72, 72, "", { tag: "div", role: "progressbar", interactive: false }),
  // 加载态靠 CSS animation 表达（c.anim / c.loop 生效），本身不可点
  S("loader", "加载指示器", "content", 48, 48, "", { tag: "div", role: "progressbar", interactive: false }),
  S("avatargroup", "头像组", "content", 180, 48, "", { tag: "div", role: "group", interactive: false }),
  // 带文字的 hr 语义退化为普通 div（divider 已有 hr/separator，不要重复登记）
  S("dividertext", "文字分隔", "content", 240, 24, "更多", { tag: "div", role: "separator", interactive: false, text: "label" }),
  S("skeleton", "骨架屏", "content", 200, 120, "", { tag: "div", role: "status", interactive: false }),

  // 图片族
  S("avatar", "头像", "image", 72, 72, "", { tag: "img", role: "img", interactive: false }),
  S("cover", "展示图", "image", 300, 170, "", { tag: "img", role: "img", interactive: false }, { container: true }),
  S("bg", "背景图", "image", 340, 220, "", { tag: "img", role: "presentation", interactive: false }, { container: true }),
  S("image", "图片", "image", 200, 140, "", { tag: "img", role: "img", interactive: false }, { container: true }),
  // 与 image 的差别在「取景」语义：相机图标 + 角标，容器属性同 image
  S("camera", "相机", "image", 200, 140, "", { tag: "img", role: "img", interactive: false }, { container: true }),
  // 纯 CSS 画的网格 + 定位针，不是可交互地图（无真实地图库），故 interactive=false
  S("map", "地图", "image", 200, 160, "", { tag: "div", role: "img", interactive: false }),

  // 素材型（不进调色板，由灵感库注入）
  S("html", "动效片段", "media", 240, 150, "", { tag: "div", role: "img", interactive: false }, { palette: false, container: true }),
  S("licon", "动态图标", "media", 72, 72, "", { tag: "span", role: "img", interactive: false }, { palette: false }),
  S("fxbg", "特效背景", "media", 340, 220, "", { tag: "div", role: "presentation", interactive: false }, { palette: false, container: true }),
]

export const SPEC: Record<string, KindSpec> = Object.fromEntries(KIND_SPECS.map((s) => [s.kind, s]))

const FALLBACK: KindSpec = S(
  "box",
  "容器",
  "content",
  160,
  52,
  "",
  { tag: "div", role: "group", interactive: false },
  { container: true, palette: false },
)

export const specOf = (kind: string): KindSpec => SPEC[kind] || { ...FALLBACK, kind: kind as PartKind }

export const PALETTE_SPECS = KIND_SPECS.filter((s) => s.palette)

export const PALETTE_GROUPS: { key: KindSpec["group"]; label: string; labelKey: string; kinds: PartKind[] }[] = (
  ["btn", "nav", "form", "content", "image"] as const
).map((key) => ({
  key,
  label: { btn: "按钮", nav: "导航", form: "表单", content: "内容", image: "图片" }[key],
  labelKey: "group." + key,
  kinds: KIND_SPECS.filter((s) => s.group === key && s.palette).map((s) => s.kind),
}))

export const famOfKind = (kind: string): ConnectFam => specOf(kind).family
export const axisOfKind = (kind: string): "x" | "y" => specOf(kind).axis

export const CONTAINER_KINDS: string[] = KIND_SPECS.filter((s) => s.container).map((s) => s.kind)
export const INTERACTIVE_KINDS: string[] = KIND_SPECS.filter((s) => s.semantics.interactive).map((s) => s.kind)
export const BAR_KINDS = ["appbar", "tabs", "navbar", "navrail"]
export const FULL_BLEED_KINDS = ["appbar", "tabs", "navbar", "navrail", "bg"]

/** 调色板/图层搜索时使用的关键字集合（含中文别名与英文） */
export const KIND_ALIASES: Record<string, string[]> = {
  button: ["button", "btn", "按钮"],
  primary: ["primary", "cta", "主按钮", "主要"],
  ghost: ["ghost", "text button", "次要", "幽灵"],
  iconbtn: ["icon button", "图标按钮"],
  fab: ["fab", "悬浮", "浮动按钮"],
  extfab: ["extended fab", "扩展"],
  splitbtn: ["split", "拆分"],
  fabmenu: ["fab menu", "菜单"],
  chip: ["chip", "tag", "标签"],
  badge: ["badge", "徽标", "角标"],
  chipgroup: ["chip group", "filter chips", "tags", "标签组", "筛选", "过滤"],
  navbar: ["navbar", "bottom nav", "底部导航"],
  navrail: ["nav rail", "侧边", "导轨"],
  appbar: ["app bar", "top bar", "顶栏", "标题栏"],
  tabs: ["tabs", "标签页", "tab"],
  tabbar: ["tab bar", "bottom tabs", "标签栏", "底部标签"],
  ftoolbar: ["toolbar", "浮动工具栏"],
  search: ["search", "搜索"],
  input: ["input", "textfield", "输入框"],
  switch: ["switch", "toggle", "开关"],
  check: ["checkbox", "复选"],
  radio: ["radio", "单选"],
  slider: ["slider", "滑块"],
  dropdown: ["dropdown", "select", "combobox", "下拉", "下拉菜单", "选择器", "弹出菜单"],
  card: ["card", "卡片"],
  list: ["list", "列表"],
  text: ["text", "paragraph", "正文", "段落"],
  title: ["title", "heading", "标题"],
  dialog: ["dialog", "modal", "弹窗", "对话框"],
  snack: ["snackbar", "toast", "消息条"],
  divider: ["divider", "分割线", "分隔"],
  box: ["box", "container", "容器"],
  linearbar: ["linear progress", "progress bar", "bar", "进度条", "线性进度", "进度"],
  circularbar: ["circular progress", "ring progress", "圆形进度", "环形进度", "进度"],
  loader: ["loader", "loading", "spinner", "加载", "加载中", "加载指示器", "转圈"],
  avatargroup: ["avatar group", "avatars", "头像组", "成员", "叠压头像"],
  dividertext: ["labeled divider", "divider with text", "文字分隔", "带文字分割线", "分隔"],
  skeleton: ["skeleton", "skeleton screen", "placeholder", "骨架", "骨架屏", "占位", "加载占位"],
  avatar: ["avatar", "头像"],
  cover: ["cover", "image", "展示图", "封面"],
  bg: ["background", "背景"],
  image: ["image", "picture", "photo", "图片", "照片", "缩略图"],
  camera: ["camera", "capture", "viewfinder", "相机", "取景", "拍照"],
  map: ["map", "location", "地图", "定位"],
  html: ["snippet", "动效", "片段", "material"],
  licon: ["icon", "图标"],
  fxbg: ["effect", "特效"],
}

/** 图标分类的中文分组名 → g11n 键（ICONS 数据仍以中文分组） */
export const ICON_CAT_KEY: Record<string, string> = {
  导航: "iconCat.nav",
  操作: "iconCat.action",
  媒体: "iconCat.media",
  通讯: "iconCat.comm",
  状态: "iconCat.status",
  物品: "iconCat.object",
  自然: "iconCat.nature",
}

export const iconCatKey = (zh: string): string => ICON_CAT_KEY[zh] || zh

export function matchesKind(kind: string, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const s = specOf(kind)
  const hay = [kind, s.label, ...(KIND_ALIASES[kind] || [])].join(" ").toLowerCase()
  return hay.includes(q)
}

/**
 * 可以就地编辑文字的 kind（画布内双击进入输入）。
 *
 * 这是组件元数据，所以声明在 spec.ts 这张单一真相表里，而不是散在 Canvas / m3node。
 * 判定原则：Node 会把 `c.text` 渲染成可见文字的 kind 才可编辑；
 * 纯图形/纯容器/外部素材（bg cover divider box fxbg html licon avatar navrail …）不在内。
 */
export const TEXT_KINDS: ReadonlySet<string> = new Set([
  "title", "text", "input", "search", "button", "primary", "ghost", "chip",
  "card", "list", "badge", "snack", "dialog", "appbar", "navbar", "tabs",
  "navrail", "fabmenu", "splitbtn", "cover", "avatar", "iconbtn",
]);

/** 该 kind 的文字能否在画布内就地编辑 */
export function canEditText(kind: string): boolean {
  return TEXT_KINDS.has(kind);
}

/**
 * `CanvasComp.style` / `TItem.style` 允许覆写背景的 kind。
 *
 * `style` 是模板层唯一的自定义视觉出口，但它只能是**一个 CSS 颜色值**，
 * 且只对「整块纯色」的组件有意义 —— 其余组件的配色必须由品牌令牌推导，
 * 否则品牌一致性无从谈起。所以这张表和 TEXT_KINDS 一样声明在 spec.ts，
 * 而不是散进 m3node 的分支里。
 *
 *  - `bg`   大面积底色块（DJI 那种纯黑 hero 就靠它）
 *  - `box`  虚线占位框，模板里当纯色分隔块用
 *  - `card` 卡片底色
 */
export const STYLE_KINDS: ReadonlySet<string> = new Set(["bg", "box", "card"])

/** 该 kind 的背景能否被 `style` 覆写 */
export function canStyleKind(kind: string): boolean {
  return STYLE_KINDS.has(kind);
}

/**
 * 允许挂「点击后动作」的 kind。
 *
 * 动作（`src/lib/actions.ts` 的 CompAction）是**跨 kind 的通用能力**，不是某个 kind 独有，
 * 所以这里刻意**不**给 KIND_SPECS 加字段（那会让 35 行全变，且违反单一真相表的稳定契约），
 * 只追加这一条能力清单。判定原则：用户能主动点的、承载内容或导航语义的都可以有动作；
 * 纯装饰（bg / box / divider）与作者贴入的外部素材（html / licon / fxbg）不给动作 ——
 * 后者的交互由它自己的代码决定，编辑器不该替它编。
 */
export const ACTION_KINDS_ALLOWED: readonly PartKind[] = [
  // 操作
  "button", "primary", "ghost", "iconbtn", "fab", "extfab", "splitbtn", "fabmenu", "chip",
  // 容器与导航
  "card", "navbar", "navrail", "appbar", "tabs", "ftoolbar",
  // 表单
  "search", "input", "switch", "check", "radio", "slider",
  // 内容
  "text", "title", "avatar", "cover", "badge", "dialog", "snack", "list",
]

/** 该 kind 能否挂动作 */
export function canAct(kind: string): boolean {
  return ACTION_KINDS_ALLOWED.includes(kind as PartKind)
}

/**
 * 渲染层唯一入口：给定 kind + 候选值，返回可安全写进 `style` 的颜色串。
 * kind 不在 STYLE_KINDS 里、或值非法，都返回 ""（调用方 `x || 调色板` 回落）。
 * 渲染层只应该调这个函数，不要自己再写一遍正则 —— 否则又是一份真相表。
 */
export function ovColorOf(kind: string, raw: string | undefined | null): string {
  if (!canStyleKind(kind)) return "";
  return sanitizeStyleColor(raw);
}

/**
 * 颜色白名单：只放行「看起来就是一个颜色」的字符串。
 *
 * `style` 是用户 / 模板作者 / AI 直接写进工程文件的内容，最终会进 React 的
 * `style` 属性，所以必须防注入：分号、`url(...)`、`expression(...)`、`var(...)`
 * 一律拒绝 —— 不是因为 React 会自动转义（它不会），而是因为白名单是唯一
 * 便宜的防线。rgb() 内部只允许数字 / 百分号 / 逗号 / 空格 / 斜杠 / 点，
 * 任何字母或括号都会让整串不匹配。
 */
const CSS_COLOR_RE =
  /^(?:#[0-9a-fA-F]{3,4}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|rgba?\([0-9\s.,%/]*\)|transparent|currentColor)$/

/**
 * 校验一个候选颜色值，合法返回原串（去掉首尾空白），非法返回 ""。
 * 返回 "" 而非 null 是为了让调用方能直接写 `background: safe || p.xxx`。
 */
export function sanitizeStyleColor(v: string | undefined | null): string {
  if (!v) return "";
  const s = String(v).trim();
  // 长度上限：合法颜色表达式最多几十字符，超长的一律是噪声或注入尝试
  if (s.length > 40) return "";
  return CSS_COLOR_RE.test(s) ? s : "";
}
