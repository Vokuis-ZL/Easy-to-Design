import type { Doc } from "../../types"
import { PALETTE_SPECS } from "../spec"
import { docToIr } from "../ir"
import { irToPromptInput } from "../ir"
import { buildPrompt } from "../prompt"
import type { Locale } from "../g11n"

/** 每屏的布局硬约束：与 lint.ts 的规则同源，避免生成即违规 */
export const LAYOUT_RULES = [
  "画布尺寸默认 412x892（手机）；所有坐标与尺寸为整数且对齐 4dp 网格",
  "页面安全边距 16dp，正文内容 x 从 16 开始，宽度 380",
  "顶栏 appbar 固定 x=0,y=0,w=屏宽,h=88；底部 navbar 固定 x=0,y=屏高-104,w=屏宽,h=104",
  "可点击组件的最小触控区域为 48x48",
  "同一列组件使用 8 或 16 的垂直间距，不要互相重叠（容器类除外）",
  "跳转 link 使用屏幕索引（从 0 开始）表示",
]

const SCHEMA_EXAMPLE = `{
  "title": "音乐 App",
  "brief": "首页 + 播放页",
  "screens": [
    {
      "name": "首页",
      "w": 412, "h": 892, "bg": "#FEF7FF",
      "nodes": [
        { "kind": "appbar", "x": 0, "y": 0, "w": 412, "h": 88, "text": "发现" },
        { "kind": "search", "x": 16, "y": 104, "w": 380, "h": 52, "text": "搜索歌曲" },
        { "kind": "title", "x": 16, "y": 176, "w": 280, "h": 44, "text": "为你推荐" },
        { "kind": "card", "x": 16, "y": 236, "w": 380, "h": 180, "text": "深夜电台", "link": 1 },
        { "kind": "navbar", "x": 0, "y": 788, "w": 412, "h": 104, "text": "首页 发现 我的" }
      ]
    }
  ]
}`

/** 组件白名单：模型只能使用这些 kind */
export function componentCatalog(): string {
  return PALETTE_SPECS.map((s) => {
    const t = s.text ? "，默认文案「" + s.text + "」" : ""
    return "- " + s.kind + "（" + s.label + "）默认 " + s.w + "x" + s.h + t
  }).join("\n")
}

export function designSystemBrief(_locale: Locale = "zh"): string {
  return [
    "# 设计系统（硬约束）",
    "",
    "## 可用组件白名单（只能使用下列 kind，禁止发明新组件）",
    componentCatalog(),
    "",
    "## 布局规则",
    ...LAYOUT_RULES.map((r) => "- " + r),
    "",
    "## 输出格式（严格 JSON，不要 Markdown 代码块以外的解释）",
    SCHEMA_EXAMPLE,
    "",
    "字段说明：仅 kind 必填；x/y 缺省 0，w/h 缺省取该 kind 的默认尺寸；坐标与尺寸都会吸附 4dp 网格并夹取到画布内；",
    "text 为可见文案（≤80 字，超出截断）；variant ∈ filled|tonal|elevated|outlined|text（不在此列则忽略）；",
    "anim 可选（fadeIn/slideUp/pop/pulse 等）；link 为屏幕索引或屏幕名称；note 为交互说明（≤160 字）；",
    "toggle 仅对 switch/check/radio/chip 有意义：true 表示关闭/未选中状态（缺省为开），其余组件忽略该字段。",
  ].join("\n")
}

/** 输入框里挂上的附件。文本内联进消息，图片作为多模态 part 发出去。 */
export interface ChatAttachment {
  name: string
  mime: string
  /** 图片：data URL */
  dataUrl?: string
  /** 文本文件：内容（已截断） */
  text?: string
}

export interface BuildOptions {
  screens?: number
  screenW?: number
  screenH?: number
  designSystem?: boolean
  locale?: Locale
  extra?: string
  attachments?: ChatAttachment[]
}

export function buildGenerateMessages(brief: string, opts: BuildOptions = {}): { role: "system" | "user"; content: string }[] {
  const screens = opts.screens ?? 1
  const W = opts.screenW ?? 412
  const H = opts.screenH ?? 892
  const sys = [
    "你是一名资深移动端 UI 设计师，输出可直接落地的界面结构。",
    "你必须只输出一个 JSON 对象，符合给定 schema，不要包含任何解释文字。",
    opts.designSystem === false ? "" : designSystemBrief(opts.locale),
    opts.extra || "",
  ]
    .filter(Boolean)
    .join("\n\n")
  const user = [
    "需求：" + (brief.trim() || "一个现代简洁的移动端界面"),
    "画布：" + W + "x" + H + "，生成 " + screens + " 个互相可跳转的屏幕。",
    "请输出 JSON。",
  ].join("\n")
  return [
    { role: "system", content: sys },
    { role: "user", content: user },
  ]
}

export function buildImageMessages(dataUrl: string, mime: string, opts: BuildOptions = {}): import("./provider").ChatMessage[] {
  const W = opts.screenW ?? 412
  const H = opts.screenH ?? 892
  const sys = [
    "你是一名 UI 还原专家，把用户提供的界面截图 / 线框图 / 需求文档图片还原为结构化设计 JSON。",
    "忠实还原布局层级、组件类型、文案与配色氛围；无法辨认的文字用合理占位。",
    "你必须只输出一个 JSON 对象，符合给定 schema。",
    opts.designSystem === false ? "" : designSystemBrief(opts.locale),
    opts.extra || "",
  ]
    .filter(Boolean)
    .join("\n\n")
  return [
    { role: "system", content: sys },
    {
      role: "user",
      content: [
        { type: "image", mime, dataUrl },
        { type: "text", text: "请把这张图还原为 " + W + "x" + H + " 的设计 JSON（屏幕数按图中内容判断，通常 1 屏）。" },
      ],
    },
  ]
}

export function docContext(doc: Doc, locale: Locale = "zh"): string {
  const ir = docToIr(doc, { title: "当前工程", platform: "web" })
  const input = irToPromptInput(ir)
  const text = buildPrompt(input, locale === "zh" ? "zh" : "en")
  return text.slice(0, 6000)
}

export function buildRefineMessages(instruction: string, doc: Doc, opts: BuildOptions = {}): { role: "system" | "user"; content: string }[] {
  const sys = [
    "你是一名 UI 设计助手。基于用户当前设计，输出修改后的完整设计 JSON（整屏重排，而不是补丁）。",
    "只输出 JSON 对象，符合 schema。",
    opts.designSystem === false ? "" : designSystemBrief(opts.locale),
  ]
    .filter(Boolean)
    .join("\n\n")
  const user = ["当前设计：", docContext(doc, opts.locale), "", "修改要求：" + instruction, "请输出修改后的 JSON。"].join("\n")
  return [
    { role: "system", content: sys },
    { role: "user", content: user },
  ]
}

export function buildNoteMessages(component: { kind: string; label: string }, locale: Locale = "zh"): { role: "system" | "user"; content: string }[] {
  const dict: Record<Locale, string> = {
    zh: "为组件写一句中文交互说明，20 字以内，直接返回文字，不要标点引号。",
    en: "Write one short interaction note (max 12 words) for this component. Return plain text only.",
    ja: "コンポーネントのインタラクションを短く（20 文字以内）説明し、本文のみを返してください。",
    ko: "컴포넌트의 인터랙션을 20자 이내로 설명하고 텍스트만 반환하세요.",
  }
  return [
    { role: "system", content: dict[locale] },
    { role: "user", content: component.kind + "： " + component.label },
  ]
}

export function buildPageDescMessages(page: { name: string; w: number; h: number; comps: number }, locale: Locale = "zh"): { role: "system" | "user"; content: string }[] {
  const dict: Record<Locale, string> = {
    zh: "为移动端页面写一句 30 字以内的中文描述，直接返回文字。",
    en: "Write one sentence (max 20 words) describing this mobile screen. Return plain text only.",
    ja: "モバイル画面を 30 文字以内で説明し、本文のみを返してください。",
    ko: "모바일 화면을 30자 이내로 설명하고 텍스트만 반환하세요.",
  }
  return [
    { role: "system", content: dict[locale] },
    { role: "user", content: "页面「" + page.name + "」" + page.w + "x" + page.h + "，含 " + page.comps + " 个组件" },
  ]
}

/**
 * 「页面复刻」的消息。
 *
 * 与 `buildGenerateMessages` 的差别：那边从一句需求**发明**一个界面，这边从一份
 * 真实站点的结构简报**还原**一个界面。所以这里多三条硬约束：
 * 区块顺序不许重排、文案优先用原站的、原站没有的区块不许补。
 * 最后一条是为了防「模型觉得应该有个 testimonials」——那是编造，不是复刻。
 */
export function buildCloneMessages(brief: string, opts: BuildOptions = {}): { role: "system" | "user"; content: string }[] {
  const W = opts.screenW ?? 1440
  const H = opts.screenH ?? 900
  const sys = [
    "你是一名网页结构还原专家。用户会给你一份目标站点的结构简报，你要把它映射成画布上的设计 JSON。",
    "你必须只输出一个 JSON 对象，符合给定 schema，不要包含任何解释文字。",
    opts.designSystem === false ? "" : designSystemBrief(opts.locale),
    [
      "## 复刻规则（硬约束）",
      "- 区块顺序按简报里的顺序，不许重排、不许合并；",
      "- 文案优先用简报里出现的原文；原文被截断时用合理占位，不要编造具体数字与承诺；",
      "- 简报里没有的区块（评价、价格表、FAQ）不许补；",
      "- 配色从简报的主色板里取，取不到就用中性灰阶；",
      "- 图片位置用 cover 组件占位，不要写图片 URL。",
    ].join("\n"),
  ]
    .filter(Boolean)
    .join("\n\n")
  const user = [
    "站点简报：",
    brief,
    "",
    `画布：${W}x${H}。按简报里的区块顺序生成 1 屏（结构很长时最多 3 屏，按区块边界切分）。`,
    "请输出 JSON。",
  ].join("\n")
  return [
    { role: "system", content: sys },
    { role: "user", content: user },
  ]
}

export function buildChatMessages(history: { role: "user" | "assistant"; content: string }[], instruction: string, doc: Doc, opts: BuildOptions = {}): import("./provider").ChatMessage[] {
  const sys = [
    "你是嵌入在 UI 设计工具里的 AI 助手。回答简洁专业，必要时给出 JSON 设计。",
    opts.designSystem === false ? "" : designSystemBrief(opts.locale),
    // 用户勾选的约束（skills）。放在设计系统之后、画布之前 ——
    // 顺序即优先级：硬规范在前，用户偏好在中，具体上下文在后。
    opts.extra || "",
    "当前设计上下文：",
    docContext(doc, opts.locale),
  ]
    .filter(Boolean)
    .join("\n\n")
  return [
    { role: "system", content: sys },
    ...history.slice(-8),
    { role: "user", content: userContent(instruction, opts.attachments) },
  ]
}

/**
 * 用户消息的内容：有图片就变成多模态 part 数组，纯文本保持字符串。
 *
 * 文本附件用 `<file name>` 包起来内联，而不是拼成一段无标记的正文 ——
 * 模型需要知道「这段是文件内容」，否则它会把文件里的句子当成用户的要求。
 */
function userContent(instruction: string, attachments?: ChatAttachment[]): string | import("./provider").Part[] {
  const list = attachments || []
  if (!list.length) return instruction
  const texts = list.filter((a) => a.text)
  const images = list.filter((a) => a.dataUrl)
  const withFiles = texts.length
    ? instruction +
      "\n\n" +
      texts.map((a) => '<file name="' + a.name + '">\n' + a.text + "\n</file>").join("\n")
    : instruction
  if (!images.length) return withFiles
  return [
    { type: "text", text: withFiles },
    ...images.map((a) => ({ type: "image" as const, mime: a.mime, dataUrl: a.dataUrl || "" })),
  ]
}
