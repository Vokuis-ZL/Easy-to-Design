import type { Locale } from "./g11n"

/**
 * 「关于」页里的外部组件清单。
 *
 * ── 清单的成员来自哪里 ──
 * 成员**不是**手写的：runtime 那一组必须与 `package.json` 的 `dependencies` **逐个相等**，
 * 由 `dependencies.test.ts` 守住。所以「加了包忘了写说明」会在 `pnpm test` 里红，
 * 而不是等到用户看到一份过期的清单。
 *  刻意**不含** `devDependencies`：那是构建工具链（vite / tsc / eslint / vitest），
 * 不进产物，列出来只会把「这个产品用了什么」稀释掉。
 *  刻意**不含** `vendor/fonts/`（15 款可变字体，不是组件）与
 * `vendor/awesome-design-md-main/`（来源未确认的参考资料集，见 vendor/README.md）。
 *
 * ── 为什么 `note` 不进 g11n 词典 ──
 * 58 个包的用途说明 × 4 种语言 = 232 条文案，而内容全是技术专名
 * （"Radix 无样式组件原语"、"ECharts 图表库"），翻译不会让它更好懂。
 * 这里保留单语，界面其余部分照旧走 `t()`。要本地化再说 —— 那是词典所有者的事。
 */
export type DepGroup = "runtime" | "reference"

export interface Dependency {
  /** npm 包名 / 仓库名。与 `package.json` 里的键逐字相同（runtime 组）。 */
  id: string
  /** 一句话用途 */
  note: string
  /** 官方链接；缺省表示没有可确认的官方地址（不渲染成可点的） */
  url?: string
  group: DepGroup
}

const R = "runtime" as const
const F = "reference" as const

/**
 * 顺序即界面顺序，按「用户最可能认得的」排：框架 → 桌面壳 → UI 原语 → 动效 → 图表 →
 * 编辑器 → 图标 → 工具。组内按名字排，扫读时不跳。
 *
 *  运行时那一组是**被 `dependencies.test.ts` 锁死**的：增删任何一个包都必须在这里
 * 增删一行（连带用途与链接），否则测试红。这是本文件存在的全部理由。
 */
export const DEPENDENCIES: Dependency[] = [
  // ── 框架 ──
  { id: "react", note: "UI 运行时。整个应用与导出产物的组件模型。", url: "https://react.dev/", group: R },
  { id: "react-dom", note: "React 的 DOM 宿主，负责挂载与事件。", url: "https://react.dev/", group: R },
  { id: "clsx", note: "条件类名拼接。", url: "https://github.com/lukeed/clsx", group: R },
  { id: "class-variance-authority", note: "把组件变体写成可复用的类名表。", url: "https://cva.style/", group: R },
  { id: "tailwind-merge", note: "合并 Tailwind 类名时消掉互相覆盖的旧值。", url: "https://github.com/dcastil/tailwind-merge", group: R },

  // ── 桌面壳（不变量 6：原生能力一律走 Rust，这里是它唯一的桥）──
  { id: "@tauri-apps/api", note: "与 Rust 侧通信：存储、窗口、文件系统。", url: "https://v2.tauri.app/reference/javascript/api/", group: R },
  { id: "@tauri-apps/plugin-clipboard-manager", note: "读写系统剪贴板。webview 的 clipboard API 不可靠，必须走插件。", url: "https://v2.tauri.app/plugin/clipboard-manager/", group: R },
  { id: "@tauri-apps/plugin-dialog", note: "系统文件/目录选择框。", url: "https://v2.tauri.app/plugin/dialog/", group: R },
  { id: "@tauri-apps/plugin-opener", note: "用系统默认程序打开外链与文件。", url: "https://v2.tauri.app/plugin/opener/", group: R },

  // ── UI 原语（Radix：只管行为与可访问性，样式全归 ETD 自己）──
  { id: "@radix-ui/react-dialog", note: "模态：焦点陷阱、Esc、滚动锁、Portal。灵感库的放大预览用它。", url: "https://www.radix-ui.com/primitives/docs/components/dialog", group: R },
  { id: "@radix-ui/react-tooltip", note: "提示气泡。灵感库里 18 个 demo 直接依赖它。", url: "https://www.radix-ui.com/primitives/docs/components/tooltip", group: R },
  { id: "@radix-ui/react-popover", note: "浮出面板。", url: "https://www.radix-ui.com/primitives/docs/components/popover", group: R },
  { id: "@radix-ui/react-dropdown-menu", note: "下拉菜单。", url: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu", group: R },
  { id: "@radix-ui/react-context-menu", note: "右键菜单。", url: "https://www.radix-ui.com/primitives/docs/components/context-menu", group: R },
  { id: "@radix-ui/react-hover-card", note: "悬停浮卡。", url: "https://www.radix-ui.com/primitives/docs/components/hover-card", group: R },
  { id: "@radix-ui/react-select", note: "下拉选择器。", url: "https://www.radix-ui.com/primitives/docs/components/select", group: R },
  { id: "@radix-ui/react-slider", note: "滑块。", url: "https://www.radix-ui.com/primitives/docs/components/slider", group: R },
  { id: "@radix-ui/react-switch", note: "开关。", url: "https://www.radix-ui.com/primitives/docs/components/switch", group: R },
  { id: "@radix-ui/react-checkbox", note: "勾选框。", url: "https://www.radix-ui.com/primitives/docs/components/checkbox", group: R },
  { id: "@radix-ui/react-radio-group", note: "单选组。", url: "https://www.radix-ui.com/primitives/docs/components/radio-group", group: R },
  { id: "@radix-ui/react-tabs", note: "页签。", url: "https://www.radix-ui.com/primitives/docs/components/tabs", group: R },
  { id: "@radix-ui/react-toggle", note: "双态按钮。", url: "https://www.radix-ui.com/primitives/docs/components/toggle", group: R },
  { id: "@radix-ui/react-toggle-group", note: "成组的双态按钮。", url: "https://www.radix-ui.com/primitives/docs/components/toggle-group", group: R },
  { id: "@radix-ui/react-accordion", note: "手风琴。", url: "https://www.radix-ui.com/primitives/docs/components/accordion", group: R },
  { id: "@radix-ui/react-collapsible", note: "可折叠区块。", url: "https://www.radix-ui.com/primitives/docs/components/collapsible", group: R },
  { id: "@radix-ui/react-alert-dialog", note: "需要二次确认的危险操作弹窗。", url: "https://www.radix-ui.com/primitives/docs/components/alert-dialog", group: R },
  { id: "@radix-ui/react-avatar", note: "头像。", url: "https://www.radix-ui.com/primitives/docs/components/avatar", group: R },
  { id: "@radix-ui/react-label", note: "表单标签。", url: "https://www.radix-ui.com/primitives/docs/components/label", group: R },
  { id: "@radix-ui/react-progress", note: "进度条。", url: "https://www.radix-ui.com/primitives/docs/components/progress", group: R },
  { id: "@radix-ui/react-scroll-area", note: "自定义滚动条。", url: "https://www.radix-ui.com/primitives/docs/components/scroll-area", group: R },
  { id: "@radix-ui/react-separator", note: "分隔线。", url: "https://www.radix-ui.com/primitives/docs/components/separator", group: R },
  { id: "@radix-ui/react-slot", note: "把 props 合并到子元素上，AsChild 的底座。", url: "https://www.radix-ui.com/primitives/docs/components/slot", group: R },

  // ── 动效 ──
  { id: "motion", note: "浮层出入场、弹簧位移、减弱动效开关。", url: "https://motion.dev/", group: R },
  { id: "gsap", note: "时间轴动效引擎。灵感库 demo 与导出产物里的复杂动画用它。", url: "https://gsap.com/", group: R },
  { id: "@gsap/react", note: "GSAP 的 React 绑定。", url: "https://gsap.com/docs/react/", group: R },

  // ── 图表 ──
  { id: "echarts", note: "画布里的数据图表。", url: "https://echarts.apache.org/", group: R },
  { id: "recharts", note: "轻量 React 图表，配色跟随设计令牌。", url: "https://recharts.org/", group: R },

  // ── 编辑器 ──
  { id: "@codemirror/view", note: "代码视图的编辑器内核。", url: "https://codemirror.net/", group: R },
  { id: "@codemirror/state", note: "CodeMirror 的文档状态机。", url: "https://codemirror.net/", group: R },
  { id: "@codemirror/lang-css", note: "CSS 语法高亮。", url: "https://codemirror.net/", group: R },
  { id: "@codemirror/lang-html", note: "HTML 语法高亮。", url: "https://codemirror.net/", group: R },
  { id: "@codemirror/lang-javascript", note: "JS/TS 语法高亮。", url: "https://codemirror.net/", group: R },
  { id: "@codemirror/theme-one-dark", note: "代码视图配色。", url: "https://codemirror.net/", group: R },
  { id: "@tiptap/react", note: "富文本编辑器（提示词面板）。", url: "https://tiptap.dev/", group: R },
  { id: "@tiptap/starter-kit", note: "Tiptap 的基础节点与快捷键集合。", url: "https://tiptap.dev/", group: R },
  { id: "@tiptap/extension-link", note: "富文本里的链接节点。", url: "https://tiptap.dev/", group: R },
  { id: "@tiptap/extension-underline", note: "富文本下划线。", url: "https://tiptap.dev/", group: R },
  { id: "@tiptap/extension-placeholder", note: "富文本占位提示。", url: "https://tiptap.dev/", group: R },

  // ── 图标 ──
  { id: "lucide-react", note: "467 个线性图标，与官网同源。", url: "https://lucide.dev/", group: R },
  { id: "react-icons", note: "补齐 Lucide 之外的图标（品牌与第三方图标集）。", url: "https://react-icons.github.io/react-icons/", group: R },
  { id: "@hugeicons/react", note: "补充的大号图标集。", url: "https://hugeicons.com/", group: R },
  { id: "@hugeicons/core-free-icons", note: "HugeIcons 的免费图标数据。", url: "https://hugeicons.com/", group: R },

  // ── 拖拽 / 归档 / 出图 ──
  { id: "@dnd-kit/core", note: "拖拽内核：图层排序与跨面板拖放。", url: "https://dndkit.com/", group: R },
  { id: "@dnd-kit/sortable", note: "可排序列表。", url: "https://dndkit.com/", group: R },
  { id: "@dnd-kit/modifiers", note: "拖拽修饰器（限制轴、吸附）。", url: "https://dndkit.com/", group: R },
  { id: "@dnd-kit/utilities", note: "拖拽变换工具函数。", url: "https://dndkit.com/", group: R },
  { id: "jszip", note: "导出工程打包成 zip。", url: "https://stuk.github.io/jszip/", group: R },
  { id: "html-to-image", note: "画布节点导出成 PNG。", url: "https://github.com/bubkoo/html-to-image", group: R },

  // ── 参考资源（vendor/，不参与构建；来源与许可见 vendor/README.md）──
  { id: "magicui", note: "Tailwind 动效组件库。", url: "https://magicui.design/", group: F },
  { id: "motion-primitives", note: "动画原语（hover / reveal / morph / marquee）。", url: "https://motion-primitives.com/", group: F },
  { id: "morphicons", note: "任意描边图标互相 morph 的动效图标集。", url: "https://github.com/guillermolg00/morphicons", group: F },
  { id: "aceternity-ui", note: "组件拉取 CLI，用于对齐设计手法。", url: "https://ui.aceternity.com/", group: F },
  { id: "originkit", note: "组件拉取 CLI。", url: "https://www.npmjs.com/package/originkit", group: F },
  { id: "impeccable", note: "AI 生成界面的反 slop 规则集，写进了设计守具。", url: "https://github.com/pbakaus/impeccable", group: F },
  { id: "vanta", note: "WebGL 3D 动态背景。", url: "https://www.npmjs.com/package/vanta", group: F },
  { id: "uiverse", note: "3802 条 UI 素材的上游仓库（vendor/galaxy-main）。", url: "https://uiverse.io/", group: F },
]

/**
 *  这一个键**刻意还没进 `src/locales/*`**（本轮词典归别的 agent 改，同时写必然互相覆盖）。
 * 读法与 `lib/libview.ts` 的 `webText` 同一套：先问词典，词典没有才回落本表，
 * 所以界面永远不会印出裸键名。等键真的进了词典，本表可以直接删掉。
 */
const DEPS_TITLE: Record<Locale, string> = {
  zh: "外部组件与素材来源",
  en: "External components & sources",
  ja: "外部コンポーネントと素材の出所",
  ko: "외부 컴포넌트와 소스",
}

export const DEPS_TITLE_KEY = "about.depsTitle"

/** 词典优先、缺键回落本表（与 `translate` 的回落链同思路） */
export function depsTitle(t: (key: string) => string, locale: Locale): string {
  const v = t(DEPS_TITLE_KEY)
  return v === DEPS_TITLE_KEY ? DEPS_TITLE[locale] : v
}