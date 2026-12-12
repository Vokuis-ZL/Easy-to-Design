export type Lang = "zh" | "en" | "ja" | "ko"

/**
 * The platform union lives in `ir.ts` — it used to be duplicated here, which is how
 * `html` survived after the type was renamed to `web`+`react`: two truths, one stale.
 *
 * `import type` is erased at runtime, so this does not create a cycle even though `ir.ts`
 * imports from this file.
 */
import type { Platform } from "./ir"

export type { Platform }

export interface PromptSlot {
  id: string
  label?: string
  to?: string
  transition?: string
}

export interface PromptNode {
  id: string
  kind: string
  label?: string
  supporting?: string
  x: number
  y: number
  w: number
  h: number
  variant?: string
  note?: string
  linkTo?: string
  anim?: string
  duration?: number
  delay?: number
  loop?: boolean
  locked?: boolean
  group?: string
  slots?: PromptSlot[]
  toggle?: boolean
  /** 非 goto 的组件动作（打开外链 / 切开关 / 弹层 / 提示 / 滚动 / 返回）。
   *  `linkTo` 已经能表达跳转，所以这里只带其余六类，避免同一件事写两遍。 */
  action?: PromptAction
}

export interface PromptAction {
  kind: "back" | "url" | "toggle" | "sheet" | "toast" | "scroll"
  /** url：外部地址；其余：参数值 */
  value: string
}

export interface PromptSwipe {
  left?: string
  right?: string
  up?: string
  down?: string
}

export interface PromptScreen {
  id: string
  name: string
  w: number
  h: number
  bg: string
  swipe?: PromptSwipe
  nodes: PromptNode[]
}

export interface PromptToken {
  path: string
  value: string
}

export interface PromptTheme {
  skin: string
  shape: string
  font: string
  dark: boolean
  motion: string
  contrast?: string
  tokens?: PromptToken[]
}

export interface PromptInput {
  title?: string
  brief?: string
  platform: Platform
  theme: PromptTheme
  screens: PromptScreen[]
  activeScreenId?: string
  assets?: { name: string; tags: string[] }[]
}

export const LANGS: Lang[] = ["zh", "en", "ja", "ko"]

const JOIN_GAP = 24
const OVERLAP_MIN = 0.35

/** 只有这些组件有「开/关」状态，toggle 提示对它们才有意义（Inspector 的状态编辑器同一集合） */
const TOGGLE_KINDS = new Set(["switch", "check", "radio", "chip"])

const KIND_TEXT: Record<Lang, Record<string, string>> = {
  zh: {
    button: "按钮",
    primary: "主按钮",
    ghost: "幽灵按钮",
    iconbtn: "图标按钮",
    fab: "悬浮按钮",
    extfab: "扩展悬浮按钮",
    splitbtn: "拆分按钮",
    fabmenu: "悬浮菜单",
    chip: "标签片",
    card: "卡片",
    navbar: "底部导航栏",
    navrail: "侧边导轨",
    appbar: "顶栏",
    tabs: "标签页",
    ftoolbar: "浮动工具栏",
    search: "搜索条",
    input: "输入框",
    switch: "开关",
    check: "复选框",
    radio: "单选框",
    slider: "滑块",
    text: "正文",
    title: "大标题",
    avatar: "头像",
    cover: "展示图",
    bg: "背景图",
    badge: "徽标",
    dialog: "弹窗",
    snack: "消息条",
    divider: "分割线",
    box: "容器",
    list: "列表项",
    html: "动效片段",
    licon: "动态图标",
  },
  en: {
    button: "button",
    primary: "primary button",
    ghost: "ghost button",
    iconbtn: "icon button",
    fab: "FAB",
    extfab: "extended FAB",
    splitbtn: "split button",
    fabmenu: "FAB menu",
    chip: "chip",
    card: "card",
    navbar: "navigation bar",
    navrail: "navigation rail",
    appbar: "top app bar",
    tabs: "tab row",
    ftoolbar: "floating toolbar",
    search: "search bar",
    input: "text field",
    switch: "switch",
    check: "checkbox",
    radio: "radio button",
    slider: "slider",
    text: "body text",
    title: "headline",
    avatar: "avatar",
    cover: "hero image",
    bg: "background image",
    badge: "badge",
    dialog: "dialog",
    snack: "snackbar",
    divider: "divider",
    box: "box",
    list: "list item",
    html: "motion clip",
    licon: "animated icon",
  },
  ja: {
    button: "ボタン",
    primary: "主要ボタン",
    ghost: "ゴーストボタン",
    iconbtn: "アイコンボタン",
    fab: "FAB",
    extfab: "拡張FAB",
    splitbtn: "分割ボタン",
    fabmenu: "FABメニュー",
    chip: "チップ",
    card: "カード",
    navbar: "ナビゲーションバー",
    navrail: "ナビゲーションレール",
    appbar: "トップアプリバー",
    tabs: "タブ",
    ftoolbar: "フローティングツールバー",
    search: "検索バー",
    input: "テキストフィールド",
    switch: "スイッチ",
    check: "チェックボックス",
    radio: "ラジオボタン",
    slider: "スライダー",
    text: "本文",
    title: "見出し",
    avatar: "アバター",
    cover: "ヒーロー画像",
    bg: "背景画像",
    badge: "バッジ",
    dialog: "ダイアログ",
    snack: "スナックバー",
    divider: "区切り線",
    box: "コンテナ",
    list: "リスト項目",
    html: "モーションクリップ",
    licon: "アニメーションアイコン",
  },
  ko: {
    button: "버튼",
    primary: "기본 버튼",
    ghost: "고스트 버튼",
    iconbtn: "아이콘 버튼",
    fab: "FAB",
    extfab: "확장 FAB",
    splitbtn: "분할 버튼",
    fabmenu: "FAB 메뉴",
    chip: "칩",
    card: "카드",
    navbar: "내비게이션 바",
    navrail: "내비게이션 레일",
    appbar: "상단 앱 바",
    tabs: "탭",
    ftoolbar: "플로팅 툴바",
    search: "검색 바",
    input: "텍스트 필드",
    switch: "스위치",
    check: "체크박스",
    radio: "라디오 버튼",
    slider: "슬라이더",
    text: "본문",
    title: "제목",
    avatar: "아바타",
    cover: "히어로 이미지",
    bg: "배경 이미지",
    badge: "배지",
    dialog: "다이얼로그",
    snack: "스낵바",
    divider: "구분선",
    box: "컨테이너",
    list: "목록 항목",
    html: "모션 클립",
    licon: "애니메이션 아이콘",
  },
}

const VARIANT_TEXT: Record<Lang, Record<string, string>> = {
  zh: { filled: "填充", tonal: "色调", elevated: "浮起", outlined: "描边", text: "文字" },
  en: { filled: "filled", tonal: "tonal", elevated: "elevated", outlined: "outlined", text: "text" },
  ja: { filled: "塗りつぶし", tonal: "トーナル", elevated: "エレベーテッド", outlined: "アウトライン", text: "テキスト" },
  ko: { filled: "채움", tonal: "토널", elevated: "돌출", outlined: "윤곽선", text: "텍스트" },
}

const SHAPE_TEXT: Record<Lang, Record<string, string>> = {
  zh: { square: "方形", rounded: "圆角", full: "全圆" },
  en: { square: "square", rounded: "rounded", full: "full" },
  ja: { square: "スクエア", rounded: "ラウンド", full: "フル" },
  ko: { square: "각진", rounded: "둥근", full: "완전 둥근" },
}

const SKIN_TEXT: Record<Lang, Record<string, string>> = {
  zh: { glass: "液态玻璃", clay: "新拟态", mui: "简洁方形", wild: "狂野霓虹" },
  en: { glass: "liquid glass", clay: "soft clay", mui: "flat square", wild: "neon wild" },
  ja: { glass: "リキッドグラス", clay: "ソフトクレイ", mui: "フラットスクエア", wild: "ネオン" },
  ko: { glass: "리퀴드 글래스", clay: "소프트 클레이", mui: "플랫 스퀘어", wild: "네온" },
}

const MOTION_TEXT: Record<Lang, Record<string, string>> = {
  zh: { standard: "标准缓动", expressive: "表现力弹簧" },
  en: { standard: "standard easing", expressive: "expressive spring" },
  ja: { standard: "標準イージング", expressive: "エクスプレッシブスプリング" },
  ko: { standard: "표준 이징", expressive: "익스프레시브 스프링" },
}

const TRANSITION_TEXT: Record<Lang, Record<string, string>> = {
  zh: { slideLeft: "右侧滑入", slideRight: "左侧滑入", slideUp: "底部上滑", slideDown: "顶部下滑", fade: "淡入", expand: "放大", none: "无动画" },
  en: { slideLeft: "slide in from the right", slideRight: "slide in from the left", slideUp: "slide up from the bottom", slideDown: "slide down from the top", fade: "fade", expand: "expand", none: "no transition" },
  ja: { slideLeft: "右からスライド", slideRight: "左からスライド", slideUp: "下からスライド", slideDown: "上からスライド", fade: "フェード", expand: "拡大", none: "なし" },
  ko: { slideLeft: "오른쪽에서 슬라이드", slideRight: "왼쪽에서 슬라이드", slideUp: "아래에서 슬라이드", slideDown: "위에서 슬라이드", fade: "페이드", expand: "확대", none: "없음" },
}

const STACK: Record<Lang, Record<Platform, string>> = {
  zh: {
    android: "Android 原生，Kotlin + Jetpack Compose + Material 3 Expressive",
    ios: "iOS 原生，Swift + SwiftUI",
    miniprogram: "微信小程序，WXML + WXSS + 自定义组件（同一份结构也可输出为 Taro / uni-app）",
    web: "纯 HTML + CSS（零框架、零构建、可离线双击打开，任何环境都能运行）",
    react: "Web，React + TypeScript + 原生 CSS（用 CSS 变量承载设计令牌，不使用 Tailwind）",
    flutter: "Flutter，Dart + Material 3（Widget 组合，便于跨端复用）",
  },
  en: {
    android: "Android native: Kotlin + Jetpack Compose + Material 3 Expressive",
    ios: "iOS native: Swift + SwiftUI",
    miniprogram: "WeChat Mini Program: WXML + WXSS + custom components (the same structure also exports to Taro / uni-app)",
    web: "Plain HTML + CSS (zero framework, zero build, opens offline by double-click)",
    react: "Web: React + TypeScript + plain CSS (design tokens as CSS variables, no Tailwind)",
    flutter: "Flutter: Dart + Material 3 (composable widgets, easy to reuse across platforms)",
  },
  ja: {
    android: "Android ネイティブ：Kotlin + Jetpack Compose + Material 3 Expressive",
    ios: "iOS ネイティブ：Swift + SwiftUI",
    miniprogram: "WeChat ミニプログラム：WXML + WXSS + カスタムコンポーネント（同じ構造を Taro / uni-app にも出力可）",
    web: "素の HTML + CSS（フレームワーク不要・ビルド不要・オフラインで開ける）",
    react: "Web：React + TypeScript + 素のCSS（デザイントークンをCSS変数で表現し、Tailwindは使わない）",
    flutter: "Flutter：Dart + Material 3（Widget 構成でクロスプラットフォームに再利用しやすい）",
  },
  ko: {
    android: "Android 네이티브: Kotlin + Jetpack Compose + Material 3 Expressive",
    ios: "iOS 네이티브: Swift + SwiftUI",
    miniprogram: "WeChat 미니프로그램: WXML + WXSS + 사용자 정의 컴포넌트 (동일 구조를 Taro / uni-app 으로도 출력)",
    web: "순수 HTML + CSS (프레임워크·빌드 불필요, 오프라인에서 바로 열림)",
    react: "Web: React + TypeScript + 순수 CSS (디자인 토큰을 CSS 변수로 사용, Tailwind 미사용)",
    flutter: "Flutter: Dart + Material 3 (위젯 조합으로 크로스 플랫폼 재사용에 유리)",
  },
}

const SECTION_TITLES: Record<Lang, string[]> = {
  zh: [
    "## 目标平台与技术栈",
    "## 配色与设计令牌",
    "## 形状、字体与动效",
    "## 屏幕结构",
    "## 重叠与并排关系",
    "## 行为与屏幕跳转",
    "## 各组件的样式与说明",
    "## 整体原则",
  ],
  en: [
    "## Target platform and stack",
    "## Color and design tokens",
    "## Shape, typography and motion",
    "## Screen structure",
    "## Overlap and side-by-side relations",
    "## Behavior and navigation",
    "## Per-component styles and notes",
    "## Global principles",
  ],
  ja: [
    "## 対象プラットフォームと技術スタック",
    "## カラーとデザイントークン",
    "## シェイプ・タイポグラフィ・モーション",
    "## 画面構造",
    "## 重なりと横並びの関係",
    "## 挙動と画面遷移",
    "## 各部品のスタイルと説明",
    "## 全体原則",
  ],
  ko: [
    "## 대상 플랫폼과 기술 스택",
    "## 색상과 디자인 토큰",
    "## 형태·타이포그래피·모션",
    "## 화면 구조",
    "## 겹침과 나란히 배치 관계",
    "## 동작과 화면 이동",
    "## 컴포넌트별 스타일과 설명",
    "## 전체 원칙",
  ],
}

interface Words {
  qo: string
  qc: string
  sep: string
  pos: string
  size: string
  variant: string
  supporting: string
  anim: string
  loop: string
  toggle: string
  noteLabel: string
  product: (h: string) => string
  count: (n: number) => string
  tokenNote: string
  defaultTokens: string
  themeLine: (skin: string, shape: string, font: string, dark: boolean, motion: string, contrast?: string) => string
  screenHead: (name: string, w: number, h: number, bg: string) => string
  overlap: (a: string, b: string, pct: number) => string
  sideBySide: (a: string, b: string, gap: number) => string
  runX: (names: string) => string
  runY: (names: string) => string
  noRelations: string
  relationHead: string
  tap: (screen: string, node: string, target: string) => string
  slot: (node: string, slot: string, target: string, transition: string) => string
  swipe: (screen: string, list: string) => string
  noNav: string
  transitionNote: string
  /** 非 goto 的组件动作 → 一句话行为描述（四语） */
  act: (node: string, kind: PromptAction["kind"], value: string) => string
  noted: (screen: string, node: string, note: string) => string
  noNotes: string
  assetsHead: string
  principles: string[]
}

const WORDS: Record<Lang, Words> = {
  zh: {
    qo: "「",
    qc: "」",
    sep: "，",
    pos: "位置",
    size: "尺寸",
    variant: "样式",
    supporting: "副文案",
    anim: "进入动效",
    loop: "循环",
    toggle: "点击可切换状态",
    noteLabel: "行为说明",
    product: (h) => `产品：${h}。`,
    count: (n) => `共 ${n} 个屏幕，请忠实还原下面描述的布局、间距、层级与动效。`,
    tokenNote: "界面中的颜色必须引用上述令牌，不要硬编码色值。",
    defaultTokens: "使用设计系统默认的颜色角色。",
    themeLine: (skin, shape, font, dark, motion, contrast) =>
      `视觉皮肤：${skin}；圆角：${shape}；字体：${font}；模式：${dark ? "深色" : "浅色"}；动效：${motion}${contrast ? "（对比度 " + contrast + "）" : ""}。`,
    screenHead: (name, w, h, bg) => `屏幕「${name}」（${w}x${h}，背景 ${bg}）：`,
    overlap: (a, b, pct) => `- ${a} 与 ${b} 重叠约 ${pct}%，请保持该层叠顺序。`,
    sideBySide: (a, b, gap) => `- ${a} 与 ${b} 横向并排、间距 ${gap}dp，请保持同一行。`,
    runX: (names) => `- ${names} 组成一条横向相连的组合，外侧圆角大、接缝处圆角小。`,
    runY: (names) => `- ${names} 组成一条纵向相连的组合，外侧圆角大、接缝处圆角小。`,
    noRelations: "- 没有重叠或并排关系，所有组件按 16dp 边距纵向堆叠。",
    relationHead: "",
    tap: (screen, node, target) => `- 在${screen}点击 ${node}，跳转到${target}。`,
    slot: (node, slot, target, transition) => `- ${node} 中的${slot}项跳转到${target}${transition ? "，" + transition : ""}。`,
    swipe: (screen, list) => `- ${screen}：${list}。`,
    noNav: "- 没有跳转关系，各屏幕独立。",
    transitionNote: "过渡效果：支持四向滑入、淡入、放大或无动画；返回时反向播放同一过渡。",
    act: (node, kind, v) => {
      if (kind === "back") return `- 点击 ${node} 返回上一页。`
      if (kind === "url") return `- 点击 ${node} 在浏览器新标签打开 ${v}。`
      if (!v) {
        if (kind === "toggle") return `- 点击 ${node} 切换开关状态。`
        if (kind === "sheet") return `- 点击 ${node} 弹出底部面板。`
        if (kind === "toast") return `- 点击 ${node} 显示轻提示。`
        return `- 点击 ${node} 滚动到目标位置。`
      }
      if (kind === "toggle") return `- 点击 ${node} 切换开关「${v}」。`
      if (kind === "sheet") return `- 点击 ${node} 弹出底部面板，内容为「${v}」。`
      if (kind === "toast") return `- 点击 ${node} 显示轻提示「${v}」。`
      return `- 点击 ${node} 滚动到「${v}」。`
    },
    noted: (screen, node, note) => `- 「${screen}」／${node}：${note}`,
    noNotes: "- 无额外行为说明。",
    assetsHead: "可用的现成动效片段：",
    principles: [
      "- 所有间距遵循 4dp 网格，页面边距 16dp。",
      "- 可点击元素的触控区域不小于 48dp。",
      "- 顶栏与底部导航栏铺满屏幕宽度；悬浮按钮距右下角 16dp；弹窗居中。",
      "- 颜色使用设计系统的语义角色，不要写字面色值。",
      "- 尊重 prefers-reduced-motion：保留布局，移除非必要动效。",
    ],
  },
  en: {
    qo: '"',
    qc: '"',
    sep: "; ",
    pos: "at",
    size: "size",
    variant: "variant",
    supporting: "supporting text",
    anim: "entrance animation",
    loop: "looping",
    toggle: "toggles state on tap",
    noteLabel: "behavior note",
    product: (h) => `Product: ${h}.`,
    count: (n) => `Implement ${n} screen${n > 1 ? "s" : ""} faithfully: keep the layout, spacing, hierarchy and motion described below.`,
    tokenNote: "All colors in the UI must reference these tokens; do not hardcode raw values.",
    defaultTokens: "Use the design system's default color roles.",
    themeLine: (skin, shape, font, dark, motion, contrast) =>
      `Visual skin: ${skin}; corners: ${shape}; type: ${font}; mode: ${dark ? "dark" : "light"}; motion: ${motion}${contrast ? " (contrast " + contrast + ")" : ""}.`,
    screenHead: (name, w, h, bg) => `Screen "${name}" (${w}x${h}dp, background ${bg}):`,
    overlap: (a, b, pct) => `- ${a} overlaps ${b} by about ${pct}%; keep them stacked in that order.`,
    sideBySide: (a, b, gap) => `- ${a} and ${b} sit side by side with a ${gap}dp gap; keep them on one row.`,
    runX: (names) => `- ${names} form one horizontally connected run; keep the outer corners large and the joints small.`,
    runY: (names) => `- ${names} form one vertically connected run; keep the outer corners large and the joints small.`,
    noRelations: "- No overlaps or side-by-side rows; stack everything on the 16dp margin grid.",
    relationHead: "",
    tap: (screen, node, target) => `- Tapping ${node} on ${screen} opens ${target}.`,
    slot: (node, slot, target, transition) => `- In ${node}, the ${slot} destination opens ${target}${transition ? " with " + transition : ""}.`,
    swipe: (screen, list) => `- On ${screen}: ${list}.`,
    noNav: "- No navigation; each screen stands alone.",
    transitionNote:
      "Transitions: slide in from any of the four sides, fade, expand or none. Playing back must reverse the transition.",
    act: (node, kind, v) => {
      if (kind === "back") return `- Tapping ${node} goes back to the previous screen.`
      if (kind === "url") return `- Tapping ${node} opens ${v} in a new browser tab.`
      if (!v) {
        if (kind === "toggle") return `- Tapping ${node} toggles it on or off.`
        if (kind === "sheet") return `- Tapping ${node} opens a bottom sheet.`
        if (kind === "toast") return `- Tapping ${node} shows a snackbar.`
        return `- Tapping ${node} scrolls to the target.`
      }
      if (kind === "toggle") return `- Tapping ${node} toggles "${v}".`
      if (kind === "sheet") return `- Tapping ${node} opens a bottom sheet reading "${v}".`
      if (kind === "toast") return `- Tapping ${node} shows a snackbar reading "${v}".`
      return `- Tapping ${node} scrolls to "${v}".`
    },
    noted: (screen, node, note) => `- ${screen} / ${node}: ${note}`,
    noNotes: "- No extra behavior notes.",
    assetsHead: "Available ready-made motion clips:",
    principles: [
      "- Keep all spacing on a 4dp grid and page margins at 16dp.",
      "- Touch targets are at least 48dp in both directions.",
      "- Bars span the full screen width; FABs sit 16dp from the bottom-right corner; dialogs are centered.",
      "- Use semantic roles from the design system instead of literal colors.",
      "- Respect prefers-reduced-motion: keep the layout and drop non-essential animation.",
    ],
  },
  ja: {
    qo: "「",
    qc: "」",
    sep: "、",
    pos: "位置",
    size: "サイズ",
    variant: "スタイル",
    supporting: "補助テキスト",
    anim: "登場アニメーション",
    loop: "ループ",
    toggle: "タップで状態を切り替え",
    noteLabel: "挙動の説明",
    product: (h) => `プロダクト：${h}。`,
    count: (n) => `全 ${n} 画面。以下に示すレイアウト・余白・階層・モーションを忠実に再現してください。`,
    tokenNote: "UI の色は必ず上記のトークンを参照し、生の値は書かないでください。",
    defaultTokens: "デザインシステムの既定のカラーロールを使用してください。",
    themeLine: (skin, shape, font, dark, motion, contrast) =>
      `ビジュアルスキン：${skin}、角丸：${shape}、書体：${font}、モード：${dark ? "ダーク" : "ライト"}、モーション：${motion}${contrast ? "（コントラスト " + contrast + "）" : ""}。`,
    screenHead: (name, w, h, bg) => `画面「${name}」（${w}x${h}、背景 ${bg}）：`,
    overlap: (a, b, pct) => `- ${a} と ${b} は約 ${pct}% 重なっています。この重なり順を保ってください。`,
    sideBySide: (a, b, gap) => `- ${a} と ${b} は ${gap}dp の間隔で横並びです。同じ行に保ってください。`,
    runX: (names) => `- ${names} は横につながる 1 つのグループです。外側の角は大きく、接合部の角は小さく。`,
    runY: (names) => `- ${names} は縦につながる 1 つのグループです。外側の角は大きく、接合部の角は小さく。`,
    noRelations: "- 重なりや横並びはありません。すべて 16dp の余白で縦に積んでください。",
    relationHead: "",
    tap: (screen, node, target) => `- 「${screen}」で ${node} をタップすると${target}へ遷移します。`,
    slot: (node, slot, target, transition) => `- ${node} の${slot}は${target}へ遷移します${transition ? "（" + transition + "）" : ""}。`,
    swipe: (screen, list) => `- ${screen}：${list}。`,
    noNav: "- 画面遷移はありません。各画面は独立しています。",
    transitionNote: "トランジション：4 方向からのスライド、フェード、拡大、なし。戻る時は同じトランジションを逆再生してください。",
    act: (node, kind, v) => {
      if (kind === "back") return `- ${node} をタップすると前の画面に戻ります。`
      if (kind === "url") return `- ${node} をタップすると新しいタブで ${v} を開きます。`
      if (!v) {
        if (kind === "toggle") return `- ${node} をタップするとスイッチを切り替えます。`
        if (kind === "sheet") return `- ${node} をタップするとボトムシートを表示します。`
        if (kind === "toast") return `- ${node} をタップするとスナックバーを表示します。`
        return `- ${node} をタップすると対象までスクロールします。`
      }
      if (kind === "toggle") return `- ${node} をタップすると「${v}」のスイッチを切り替えます。`
      if (kind === "sheet") return `- ${node} をタップすると「${v}」のボトムシートを表示します。`
      if (kind === "toast") return `- ${node} をタップすると「${v}」のスナックバーを表示します。`
      return `- ${node} をタップすると「${v}」までスクロールします。`
    },
    noted: (screen, node, note) => `- 「${screen}」／${node}：${note}`,
    noNotes: "- 追加の挙動説明はありません。",
    assetsHead: "利用可能な既製モーションクリップ：",
    principles: [
      "- 余白はすべて 4dp グリッド、ページ余白は 16dp。",
      "- タップ領域は縦横とも 48dp 以上。",
      "- バーは画面幅いっぱい、FAB は右下から 16dp、ダイアログは中央。",
      "- 色はデザインシステムのセマンティックロールを使い、生の値は書かない。",
      "- prefers-reduced-motion を尊重し、レイアウトは保ったまま不要なアニメーションを止める。",
    ],
  },
  ko: {
    qo: "「",
    qc: "」",
    sep: ", ",
    pos: "위치",
    size: "크기",
    variant: "스타일",
    supporting: "보조 텍스트",
    anim: "등장 애니메이션",
    loop: "반복",
    toggle: "탭하면 상태 전환",
    noteLabel: "동작 설명",
    product: (h) => `제품: ${h}.`,
    count: (n) => `총 ${n}개 화면입니다. 아래에 설명한 레이아웃, 간격, 계층, 모션을 충실히 재현하세요.`,
    tokenNote: "UI의 색상은 반드시 위 토큰을 참조하고 원시 값을 하드코딩하지 마세요.",
    defaultTokens: "디자인 시스템의 기본 색상 역할을 사용하세요.",
    themeLine: (skin, shape, font, dark, motion, contrast) =>
      `비주얼 스킨: ${skin}, 모서리: ${shape}, 서체: ${font}, 모드: ${dark ? "다크" : "라이트"}, 모션: ${motion}${contrast ? " (대비 " + contrast + ")" : ""}.`,
    screenHead: (name, w, h, bg) => `화면 「${name}」 (${w}x${h}, 배경 ${bg}):`,
    overlap: (a, b, pct) => `- ${a} 이(가) ${b} 와(과) 약 ${pct}% 겹칩니다. 이 순서를 유지하세요.`,
    sideBySide: (a, b, gap) => `- ${a} 와(과) ${b} 는 ${gap}dp 간격으로 나란히 있습니다. 같은 행에 유지하세요.`,
    runX: (names) => `- ${names} 는 가로로 연결된 하나의 그룹입니다. 바깥 모서리는 크게, 이음새 모서리는 작게.`,
    runY: (names) => `- ${names} 는 세로로 연결된 하나의 그룹입니다. 바깥 모서리는 크게, 이음새 모서리는 작게.`,
    noRelations: "- 겹침이나 나란히 배치가 없습니다. 모두 16dp 여백으로 세로로 쌓으세요.",
    relationHead: "",
    tap: (screen, node, target) => `- ${screen}에서 ${node} 을(를) 탭하면 ${target} 로 이동합니다.`,
    slot: (node, slot, target, transition) => `- ${node} 의 ${slot} 는 ${target} 로 이동합니다${transition ? " (" + transition + ")" : ""}.`,
    swipe: (screen, list) => `- ${screen}: ${list}.`,
    noNav: "- 화면 이동이 없습니다. 각 화면은 독립적입니다.",
    transitionNote: "전환 효과: 네 방향 슬라이드, 페이드, 확대, 없음. 뒤로 갈 때는 같은 전환을 역재생하세요.",
    act: (node, kind, v) => {
      if (kind === "back") return `- ${node} 을(를) 탭하면 이전 화면으로 돌아갑니다.`
      if (kind === "url") return `- ${node} 을(를) 탭하면 새 탭에서 ${v} 을(를) 엽니다.`
      if (!v) {
        if (kind === "toggle") return `- ${node} 을(를) 탭하면 스위치를 전환합니다.`
        if (kind === "sheet") return `- ${node} 을(를) 탭하면 bottomsheet 을(를) 표시합니다.`
        if (kind === "toast") return `- ${node} 을(를) 탭하면 스낵바를 표시합니다.`
        return `- ${node} 을(를) 탭하면 대상까지 스크롤합니다.`
      }
      if (kind === "toggle") return `- ${node} 을(를) 탭하면 「${v}」 스위치를 전환합니다.`
      if (kind === "sheet") return `- ${node} 을(를) 탭하면 「${v}」 bottomsheet 을(를) 표시합니다.`
      if (kind === "toast") return `- ${node} 을(를) 탭하면 「${v}」 스낵바를 표시합니다.`
      return `- ${node} 을(를) 탭하면 「${v}」 까지 스크롤합니다.`
    },
    noted: (screen, node, note) => `- 「${screen}」／${node}: ${note}`,
    noNotes: "- 추가 동작 설명이 없습니다.",
    assetsHead: "사용 가능한 기성 모션 클립:",
    principles: [
      "- 모든 간격은 4dp 그리드, 페이지 여백은 16dp.",
      "- 터치 영역은 가로세로 모두 48dp 이상.",
      "- 바는 화면 너비 전체, FAB는 오른쪽 아래에서 16dp, 다이얼로그는 중앙.",
      "- 색상은 디자인 시스템의 시맨틱 역할을 사용하고 원시 값을 쓰지 않습니다.",
      "- prefers-reduced-motion 을 존중해 레이아웃은 유지하고 불필요한 애니메이션은 제거합니다.",
    ],
  },
}

export function sectionTitles(lang: Lang): string[] {
  return SECTION_TITLES[lang]
}

export function kindText(kind: string, lang: Lang): string {
  return KIND_TEXT[lang][kind] || kind
}

export function variantText(variant: string, lang: Lang): string {
  return VARIANT_TEXT[lang][variant] || variant
}

export function transitionText(t: string, lang: Lang): string {
  return TRANSITION_TEXT[lang][t] || t
}

const q = (s: string, lang: Lang) => WORDS[lang].qo + s + WORDS[lang].qc

function nodeName(n: PromptNode, lang: Lang): string {
  return kindText(n.kind, lang) + (n.label ? q(n.label, lang) : "")
}

function nodeLine(n: PromptNode, lang: Lang, idx: number): string {
  const W = WORDS[lang]
  const parts: string[] = [
    `${idx + 1}. ${nodeName(n, lang)} ${W.pos}(${Math.round(n.x)},${Math.round(n.y)}) ${W.size}${Math.round(n.w)}x${Math.round(n.h)}`,
  ]
  if (n.variant) parts.push(`${W.variant}:${variantText(n.variant, lang)}`)
  if (n.supporting) parts.push(`${W.supporting}:${q(n.supporting, lang)}`)
  if (n.anim && n.anim !== "none") {
    parts.push(`${W.anim} ${n.anim} ${n.duration || 600}ms${n.loop ? " " + W.loop : ""}`)
  }
  if (n.toggle && TOGGLE_KINDS.has(n.kind)) parts.push(W.toggle)
  if (n.note) parts.push(`${W.noteLabel}:${n.note}`)
  return "- " + parts.join(W.sep)
}

function overlaps(nodes: PromptNode[]): [PromptNode, PromptNode, number][] {
  const out: [PromptNode, PromptNode, number][] = []
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i]
      const b = nodes[j]
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
      if (ox <= 0 || oy <= 0) continue
      const share = (ox * oy) / Math.min(a.w * a.h, b.w * b.h)
      if (share >= OVERLAP_MIN) out.push([a, b, share])
    }
  }
  return out
}

function rows(nodes: PromptNode[]): [PromptNode, PromptNode, number][] {
  const out: [PromptNode, PromptNode, number][] = []
  for (const a of nodes) {
    for (const b of nodes) {
      if (a === b) continue
      if (a.x >= b.x) continue
      const v = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
      if (v / Math.min(a.h, b.h) < 0.6) continue
      const gap = b.x - (a.x + a.w)
      if (gap >= -1 && gap <= JOIN_GAP) out.push([a, b, Math.round(gap)])
    }
  }
  return out
}

function runs(nodes: PromptNode[]): { axis: "x" | "y"; items: PromptNode[] }[] {
  const byGroup = new Map<string, PromptNode[]>()
  for (const n of nodes) {
    if (!n.group) continue
    const list = byGroup.get(n.group) || []
    list.push(n)
    byGroup.set(n.group, list)
  }
  const out: { axis: "x" | "y"; items: PromptNode[] }[] = []
  for (const items of byGroup.values()) {
    if (items.length < 2) continue
    const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x)
    const dx = Math.max(...sorted.map((n) => n.x)) - Math.min(...sorted.map((n) => n.x))
    const dy = Math.max(...sorted.map((n) => n.y)) - Math.min(...sorted.map((n) => n.y))
    out.push({ axis: dy > dx ? "y" : "x", items: sorted })
  }
  return out
}

export function buildPrompt(input: PromptInput, lang: Lang = "zh", singleScreenId = ""): string {
  const W = WORDS[lang]
  const T = SECTION_TITLES[lang]
  const screens = singleScreenId ? input.screens.filter((s) => s.id === singleScreenId) : input.screens
  const nameOf = (id: string) => input.screens.find((s) => s.id === id)?.name || id
  const out: string[] = []

  out.push(T[0])
  const head = [input.title, input.brief].filter(Boolean).join(" —— ")
  if (head) out.push(W.product(head))
  out.push(STACK[lang][input.platform] + (lang === "zh" ? "。" : lang === "ja" ? "。" : lang === "ko" ? "." : "."))
  out.push(W.count(screens.length))

  out.push("")
  out.push(T[1])
  const tokens = input.theme.tokens || []
  if (tokens.length) {
    for (const t of tokens) out.push(`- ${t.path}: ${t.value}`)
    out.push(W.tokenNote)
  } else {
    out.push(W.defaultTokens)
  }

  out.push("")
  out.push(T[2])
  out.push(
    W.themeLine(
      SKIN_TEXT[lang][input.theme.skin] || input.theme.skin,
      SHAPE_TEXT[lang][input.theme.shape] || input.theme.shape,
      input.theme.font,
      input.theme.dark,
      MOTION_TEXT[lang][input.theme.motion] || input.theme.motion,
      input.theme.contrast,
    ),
  )

  out.push("")
  out.push(T[3])
  for (const s of screens) {
    out.push(W.screenHead(s.name, s.w, s.h, s.bg))
    const sorted = [...s.nodes].sort((a, b) => a.y - b.y || a.x - b.x)
    sorted.forEach((n, i) => out.push(nodeLine(n, lang, i)))
  }

  out.push("")
  out.push(T[4])
  let relations = 0
  for (const s of screens) {
    for (const [a, b, share] of overlaps(s.nodes)) {
      out.push(W.overlap(nodeName(a, lang), nodeName(b, lang), Math.round(share * 100)))
      relations++
    }
    for (const [a, b, gap] of rows(s.nodes)) {
      out.push(W.sideBySide(nodeName(a, lang), nodeName(b, lang), gap))
      relations++
    }
    for (const run of runs(s.nodes)) {
      const names = run.items.map((n) => nodeName(n, lang)).join(W.sep)
      out.push(run.axis === "x" ? W.runX(names) : W.runY(names))
      relations++
    }
  }
  if (!relations) out.push(W.noRelations)

  out.push("")
  out.push(T[5])
  let nav = 0
  for (const s of screens) {
    const screenName = q(s.name, lang)
    for (const n of s.nodes) {
      if (n.linkTo) {
        out.push(W.tap(screenName, nodeName(n, lang), q(nameOf(n.linkTo), lang)))
        nav++
      }
      for (const slot of n.slots || []) {
        if (!slot.to) continue
        out.push(
          W.slot(
            nodeName(n, lang),
            q(slot.label || slot.id, lang),
            q(nameOf(slot.to), lang),
            slot.transition ? transitionText(slot.transition, lang) : "",
          ),
        )
        nav++
      }
      // 非 goto 的组件动作：打开外链 / 切开关 / 弹层 / 提示 / 滚动 / 返回
      // 参数值原样传入（不加引号）—— 加不加引号由各语言的 `act` 自己决定
      if (n.action) {
        out.push(W.act(nodeName(n, lang), n.action.kind, n.action.value))
        nav++
      }
    }
    const sw = s.swipe || {}
    const entries: [string, string | undefined][] = [
      [lang === "en" ? "swipe left" : lang === "ja" ? "左スワイプ" : lang === "ko" ? "왼쪽 스와이프" : "左滑", sw.left],
      [lang === "en" ? "swipe right" : lang === "ja" ? "右スワイプ" : lang === "ko" ? "오른쪽 스와이프" : "右滑", sw.right],
      [lang === "en" ? "swipe up" : lang === "ja" ? "上スワイプ" : lang === "ko" ? "위로 스와이프" : "上滑", sw.up],
      [lang === "en" ? "swipe down" : lang === "ja" ? "下スワイプ" : lang === "ko" ? "아래로 스와이프" : "下滑", sw.down],
    ]
    const active = entries.filter((e) => e[1])
    if (active.length) {
      out.push(W.swipe(screenName, active.map(([d, v]) => `${d} → ${q(nameOf(v!), lang)}`).join(W.sep)))
      nav++
    }
  }
  if (!nav) out.push(W.noNav)
  out.push(W.transitionNote)

  out.push("")
  out.push(T[6])
  const noted = screens.flatMap((s) => s.nodes.filter((n) => n.note).map((n) => ({ s, n })))
  if (noted.length) {
    for (const { s, n } of noted) out.push(W.noted(s.name, nodeName(n, lang), n.note!))
  } else {
    out.push(W.noNotes)
  }

  out.push("")
  out.push(T[7])
  out.push(...W.principles)

  if (input.assets?.length) {
    out.push("")
    out.push(W.assetsHead)
    for (const a of input.assets.slice(0, 40)) {
      out.push(`- ${a.name}${a.tags.length ? " (" + a.tags.join(", ") + ")" : ""}`)
    }
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n"
}
