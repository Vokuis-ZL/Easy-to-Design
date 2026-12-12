export type ThemeKey = "glass" | "clay" | "mui" | "wild"
/**
 * 组件 kind 联合类型。
 *
 * 第二批新增的 12 个按用途分段追加在尾部（媒体 / 状态反馈 / 导航聚合），
 * 全部在 `src/lib/spec.ts` 的 `KIND_SPECS` 里登记元数据 —— 本文件只管标识符集合。
 * 注意：`badge` / `divider` / `avatar` / `navbar` 早已存在，不要重复添加。
 */
export type PartKind =
  // 操作
  | "button" | "primary" | "ghost" | "iconbtn" | "fab" | "extfab" | "splitbtn" | "fabmenu" | "chip" | "badge"
  // 导航
  | "card" | "navbar" | "navrail" | "appbar" | "tabs" | "ftoolbar" | "tabbar"
  // 表单
  | "search" | "input" | "switch" | "check" | "radio" | "slider" | "dropdown"
  // 内容
  | "text" | "title" | "dialog" | "snack" | "divider" | "box" | "list"
  | "linearbar" | "circularbar" | "loader" | "avatargroup" | "dividertext" | "skeleton" | "chipgroup"
  // 图片与媒体
  | "avatar" | "cover" | "bg" | "image" | "camera" | "map"
  // 外部素材
  | "html" | "licon" | "fxbg"
export type Transition = "none" | "slideLeft" | "slideRight" | "slideUp" | "slideDown" | "fade" | "expand"
export interface AnimDef { id: string; label: string }
export interface CanvasComp { id: string; kind: PartKind; x: number; y: number; w: number; h: number; text: string; icon: string; src: string; variant: string; anim: string; duration: number; delay: number; loop: boolean; radius: number; link: string; back: boolean; gid: string; locked: boolean; note: string; on: boolean; htmlId: string; htmlCode: string; hidden?: boolean; /** 自定义视觉出口：一个 CSS 颜色值（#hex / rgb() / rgba() / transparent / currentColor）。只对 src/lib/spec.ts 的 STYLE_KINDS 生效，非法值一律忽略并回落调色板 */ style?: string; /** 点击/切换后的动作。缺省时由 actionOf() 从旧的 link / back 推导，保持老存档可用（见 src/lib/actions.ts） */ action?: import("./lib/actions").CompAction; /** 单组件字体覆盖：`src/lib/fonts.ts` 里的 id。缺省 = 跟随文档主题 `m3.font`。存的是 id 不是字体栈 —— 栈会变（换 CJK 回退、加平台等价），id 不会 */
font?: string }
export interface Page { id: string; name: string; bg: string; bgSize: string; bgCls: string; w: number; h: number; x: number; y: number; comps: CanvasComp[]; swipeLeft: string; swipeRight: string; swipeUp: string; swipeDown: string }
export interface BrandTheme { primary: string; bg: string; ink: string; radius: number; font: string }
export interface M3Theme { preset: string; dark: boolean; contrast: string; shape: string; font: string; emphasized: boolean; motion: string; brand?: BrandTheme | null }
export interface Doc {
  pages: Page[]
  activePage: string
  theme: ThemeKey
  device: string
  selected: string
  m3: M3Theme
  /**
   * 工程名（可空）。**可选字段** —— 老存档里没有它，`migrate()` 补成 `""`，
   * 界面上回落到 `project.untitled` 的 placeholder。
   *
   * 为什么放进 `Doc` 而不是 `Settings`：它是**作品的一部分**（会跟着 .json 工程文件、
   * 分享链接走），和「左 dock 收不收起」那种工作台级偏好是两类东西。
   * 判据与回收站 / 设置面板同源，见 AGENTS.md「用户偏好（设置面板）」。
   */
  name?: string
}
/**
 * 灵感库拖出来的实体素材。kind 决定落屏后是 html 片段还是 Lucide 图标；
 * w/h 是插入画布的默认尺寸，与「单击加入」完全一致。
 */
export interface LibDrag { kind: "html" | "licon"; htmlId: string; name: string; w: number; h: number; code?: string }
export interface DragPayload { type: string; kind?: PartKind; anim?: string; img?: string; lib?: LibDrag }
export interface DevicePreset { id: string; label: string; labelKey: string; w: number; h: number }