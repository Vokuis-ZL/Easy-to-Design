import type { PartKind } from "../types"

/**
 * 组件图标：每个 kind 一个语义化 Lucide 图标。
 *
 * 调色板（`Palette`）与图层（`Layers`）共用这一张映射表 —— 两处都必须一眼认出
 * 「这是哪个组件」，所以只能是单一真相，不能各写一份。
 *
 * 注意仓库的 Lucide 子集只有 467 个图标，且被裁剪过（没有 `square`/`tag`/`list`/
 * `image`/`star` 这类基础名）。新增映射前请先确认名字真的存在于 `LUCIDE_NAMES`，
 * 否则会静默渲染成空白。
 */
export const KIND_ICON: Record<PartKind, string> = {
  // 操作
  button: "cursor-click",
  primary: "zap",
  ghost: "circle-dashed",
  iconbtn: "blocks",
  fab: "plus",
  extfab: "expand",
  splitbtn: "chevrons-down-up",
  fabmenu: "menu",
  chip: "bookmark",
  chipgroup: "sliders-horizontal",
  // 容器与导航
  card: "square-stack",
  navbar: "chevrons-up-down",
  navrail: "panel-left-close",
  appbar: "gallery-horizontal-end",
  tabs: "copy",
  ftoolbar: "hammer",
  tabbar: "layout-panel-top",
  // 表单
  search: "search",
  input: "keyboard",
  switch: "sliders-horizontal",
  check: "check-check",
  radio: "disc-3",
  slider: "gauge",
  dropdown: "chevron-down",
  // 内容
  text: "align-left",
  title: "bold",
  avatar: "user",
  avatargroup: "users",
  cover: "frame",
  bg: "droplet",
  image: "layers",
  camera: "switch-camera",
  map: "compass",
  badge: "badge-alert",
  dialog: "message-square",
  snack: "bell",
  divider: "grip-horizontal",
  dividertext: "grip",
  box: "box",
  list: "receipt",
  linearbar: "chart-bar-increasing",
  circularbar: "circle-gauge",
  loader: "loader-circle",
  skeleton: "layout-grid",
  // 外部素材
  html: "terminal",
  licon: "feather",
  fxbg: "sparkles",
}

/** 取某个 kind 的图标名；未知 kind 兜底为 box 图标 */
export function kindIcon(kind: string): string {
  return KIND_ICON[kind as PartKind] || "box"
}