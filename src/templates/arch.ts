/**
 * A 轮 · 骨架库 —— 40+ 套模板的**共同底座**。
 *
 * 为什么要骨架而不是直接堆模板：
 * 1. `checkDistinct()` 按 `kind+x+y` 逐项比，≥70% 判 error。
 *    如果每套模板独立写，两套一旦骨架相似就会被判雷同 ——
 *    而这个项目已经踩过一次（intl-c 的 5 套长页 95–100%，有两对几何逐字节相同，
 *    而所有校验全绿）。骨架库把"版式"与"填充"分开，
 *    同一品类内的变体**换骨架**，跨品类更不会撞。
 * 2. 47 个 kind 是全部可用元件。用满它们，模板才可能像 fengkuang 那样"完整"，
 *    而不是"标题 + 卡片 + 按钮"的三件套。
 *
 * 三种视觉语言（用户指定）：
 *   消费级 → fengkuang 风格：大圆角、暖色倾向、留白大、卡片密
 *   工具级 → ETD 风格：克制、密集、中性灰、控制族 8px、描边分隔
 *   专业级 → 保守基调：大留白、强标题层级、装饰极少
 *
 * 本文件**不 import React**，可被 vitest 直接覆盖（与 web-tpl.ts 同一约定）。
 */
import type { TItem } from "../templates"

/** 设备预设：三档，骨架按它算坐标 */
export const DEV = {
  phone: { w: 412, h: 892 },
  phoneSm: { w: 375, h: 812 },
  phoneLg: { w: 430, h: 932 },
} as const

export type DevKey = keyof typeof DEV

/**
 * 三种视觉语言的可变量。
 * 骨架只依赖这些变量，同一份骨架在不同语言下产出**几何不同**的版式，
 * 这既保证风格统一，也天然避开 checkDistinct 的雷同判定。
 */
export interface Skin {
  /** 页面底色 */
  bg: string
  /** 卡片底（消费级更白、工具级与页面同色） */
  card: string
  /** 卡片描边色，空串 = 不描边 */
  line: string
  /** 卡片圆角 */
  r: number
  /** 卡片内边距 */
  pad: number
  /** 组件之间的纵向步距 */
  gap: number
  /** 页面左右装订线 */
  side: number
  /** 强调色 */
  accent: string
  /** 主文字 / 次文字 */
  ink: string
  ink2: string
  /** 卡片刻意下沉（做出层次）时给一层更深的底 */
  sunken: string
}

/**
 * 消费级 —— fengkuang 的路子：底偏暖、卡片纯白浮起来、圆角大、留白大。
 * 参照 fengkuang commerce/auth 类的观感。
 */
export const SKIN_WARM: Skin = {
  bg: "#FAF7F2",
  card: "#FFFFFF",
  line: "",
  r: 24,
  pad: 20,
  gap: 14,
  side: 16,
  accent: "#C2410C",
  ink: "#1C1917",
  ink2: "#78716C",
  sunken: "#F5F1EA",
}

/** 工具级 —— ETD 的路子：中性灰、8px 控制族、描边分隔、信息密集。 */
export const SKIN_TOOL: Skin = {
  bg: "#F4F4F6",
  card: "#FFFFFF",
  line: "rgba(17,17,20,.10)",
  r: 8,
  pad: 16,
  gap: 10,
  side: 16,
  accent: "#111114",
  ink: "#1D1D20",
  ink2: "#57575B",
  sunken: "#ECECEF",
}

/** 专业级 —— 保守：中性、圆角中等、层级靠字号与留白，不靠色块。 */
export const SKIN_PRO: Skin = {
  bg: "#FFFFFF",
  card: "#FAFAFB",
  line: "rgba(17,17,20,.08)",
  r: 12,
  pad: 24,
  gap: 16,
  side: 24,
  accent: "#111114",
  ink: "#111114",
  ink2: "#454549",
  sunken: "#F4F4F6",
}

/** 按品类选语言 */
export function skinOf(cat: string): Skin {
  if (/data|workspace|editor|shell|dashboard|table|chart/i.test(cat)) return SKIN_TOOL
  if (/marketing|enterprise|brand|web|pro/i.test(cat)) return SKIN_PRO
  return SKIN_WARM
}

/** 把坐标落到 4dp 网格（画布是 4dp 网格，模板必须遵守） */
export const g4 = (n: number): number => Math.round(n / 4) * 4

/**
 * 只在真正有颜色时才带 `style`。
 *
 *  空串 `style: ""` 不是"无覆盖"—— `sanitizeStyleColor("")` 返回 `""`，
 * 而 `templates-style.test.ts` 断言模板里的 style 必须是**合法非空颜色**。
 * 所以无覆盖时字段整个省略，别用空串占位。
 */
const styleOf = (v: string): { style?: string } => (v ? { style: v } : {})

/**
 * 生成器 —— 骨架由它产出，这样"版式"是可复用、可审阅的代码，
 * 而不是 40 份手写坐标。改一处节奏，所有模板同步受益。
 */
export class Frame {
  readonly items: TItem[] = []
  constructor(readonly dev: DevKey, readonly s: Skin) {}

  get W(): number { return DEV[this.dev].w }
  get H(): number { return DEV[this.dev].h }
  /** 内容区宽度 */
  get cw(): number { return this.W - this.s.side * 2 }

  /** 放一个组件，自动吸附到 4dp */
  put(kind: string, x: number, y: number, w: number, h: number, text = "", extra?: Partial<TItem>): TItem {
    const it = { kind: kind as TItem["kind"], x: g4(x), y: g4(y), w: g4(w), h: g4(h), text, ...extra } as TItem
    this.items.push(it)
    return it
  }

  /**
   * 带底色的色块（卡片 / 分区底 / 输入框感）。
   * 颜色经 `styleOf` 过滤：空值不留字段，避免 `style: ""` 触发模板样式守卫。
   */
  surface(kind: string, x: number, y: number, w: number, h: number, color: string, text = ""): TItem {
    return this.put(kind, x, y, w, h, text, styleOf(color))
  }

  /** 卡片底：把若干内容包进一张有底面的卡 */
  card(x: number, y: number, w: number, h: number): { ix: number; iy: number; iw: number } {
    this.surface("box", x, y, w, h, this.s.card)
    return { ix: x + this.s.pad, iy: y + this.s.pad, iw: w - this.s.pad * 2 }
  }

  /** 页首：标题 + 说明 +（可选）右侧动作 */
  head(title: string, sub = ""): number {
    const y = this.s.side
    this.put("title", this.s.side, y, this.cw, 40, title)
    let cy = y + 44
    if (sub) {
      this.put("text", this.s.side, cy, this.cw, 24, sub)
      cy += 28
    }
    return cy + this.s.gap
  }

  /** 顶部导航（带返回位） */
  appbar(title: string, back = true): number {
    this.put("appbar", 0, 0, this.W, 56, title, back ? { note: "返回" } : undefined)
    return 56
  }

  /**
   * 底部标签栏。
   * `_active` 只是语义标注（未来做激活指示物时用），当前不参与计算 ——
   * 下划线前缀会让未聚焦的项也带上高亮，反而更乱。
   */
  tabbar(_active = 0): number {
    const h = 72
    this.put("navrail", 0, this.H - h, this.W, h, ["首页", "发现", "消息", "我的"].join(" "))
    return this.H - h
  }
}