/** 侧边栏宽度：可自由拖动、带上下限、持久化到 localStorage。纯逻辑便于单测。 */

export type PanelKind = "left" | "right" | "lib"

export interface PanelLimit {
  min: number
  max: number
  def: number
}

/**
 * 面板宽度刻度。
 *
 *  历史：`left.def` 一度从 300 **提到** 336，理由是「左 dock 里除 rail（宽度取自 CSS 的
 * `--rail-w`，这里刻意不复制那个数字 —— 复制了就成第二份真相）外还有
 * "图标 + 标签 + 尾部动作"的行项，300px 时标签区只剩约 200px，组件名会被截断，
 * 而组件名截断比面板窄更伤」。
 *
 *  2026-10 回调到 300 / 360：这条理由本身没错，但它是**单点最优、全局次优** ——
 * 左 336 + 右 420 合计吃掉 39% 屏宽，画布只剩 58%。把面板收窄一档换取
 * 画布 63%，同时用**行内信息重排**（行尾不再放收藏星标，改放规格）把
 * 被收窄的标签区补回来。截断风险靠 `.etd-row-label` 的 ellipsis + title 兜住。
 * 决策出处：`docs/UI改造需求确认单.md`（「温和收窄」）。
 *
 *  改 `def` 只影响**首次打开**（没存过布局的用户）。
 * 存过的旧值仍按原样读回，这是 `parseLayout` 的既定行为 ——
 * 不该在用户拖过面板之后把他们的宽度改回去。
 * 也就是说：**老用户看不到这次收窄**，要看到得走 `resetPanel`（双击分隔条）。
 */
export const PANEL_LIMITS: Record<PanelKind, PanelLimit> = {
  // left.max 从 560 → 720：AI 分区（过程栏）要放得下「工具卡 + 输入 + 统计」双栏布局，
  // 640 起步（AI_DOCK.min），留一点拖拽余地。其余面板不受影响 —— max 只是上限。
  left: { min: 252, max: 720, def: 320 },
  right: { min: 320, max: 900, def: 360 },
  lib: { min: 156, max: 420, def: 212 },
}

export const LAYOUT_KEY = "easy-to-design-layout-v1"

/**
 * 按视口缩放的最小宽度：宽屏（≥ 1280）完全沿用 PANEL_LIMITS，窄窗分档下调。
 * 分档锚点：1280 → (252,320)、1100 → (252,320)、900 → (252,300)，再窄取下限。
 * 左侧下限不能低于「rail + 卡片可读」的物理底线：dock 里还有一条 rail
 * （宽度取自 CSS 的 `--rail-w`，`layout.test.ts` 会真去读那个令牌来验这条），
 * 历史值 140 会让卡片只剩 88px、行内文字全部截断（等于废掉左侧面板）。
 * 2026-10 rail 从 48 增到 72（与启动页同一套语法：图标药丸 + 常驻文字），
 * 下限跟着 248 → 252：252 - 72 = 180，正好守住「卡片可读」的物理底线。
 * 为什么不是启动页那个 88：88 + 300（右栏窄屏下限）+ 56（两条分隔条）= 624，
 * 在 760px 窗口里画布只剩 136px（守卫要求 ≥150）。72 是两者之间的最大公约数。
 * min 阶梯必须随视口单调不减，否则同样宽度在不同视口下会被夹到不同结果。
 */
export const WIDE_VW = 1280
export const MID_VW = 1100
export const LOW_VW = 900
export const PANEL_MIN_FLOOR = { left: 252, right: 300 } as const
/** vw=1100 时的锚点 */
const MID_MIN = { left: 252, right: 320 }

const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t)

/** 当前视口下的面板最小宽度；不传/非法视口视为宽屏（向后兼容旧调用点） */
export function effMins(viewportWidth?: number): Record<PanelKind, number> {
  const lib = PANEL_LIMITS.lib.min
  const vw = typeof viewportWidth === "number" && Number.isFinite(viewportWidth) ? viewportWidth : WIDE_VW
  if (vw >= WIDE_VW) return { left: PANEL_LIMITS.left.min, right: PANEL_LIMITS.right.min, lib }
  if (vw >= MID_VW) {
    const t = (vw - MID_VW) / (WIDE_VW - MID_VW)
    return { left: lerp(MID_MIN.left, PANEL_LIMITS.left.min, t), right: lerp(MID_MIN.right, PANEL_LIMITS.right.min, t), lib }
  }
  if (vw >= LOW_VW) {
    const t = (vw - LOW_VW) / (MID_VW - LOW_VW)
    return { left: lerp(PANEL_MIN_FLOOR.left, MID_MIN.left, t), right: lerp(PANEL_MIN_FLOOR.right, MID_MIN.right, t), lib }
  }
  return { left: PANEL_MIN_FLOOR.left, right: PANEL_MIN_FLOOR.right, lib }
}

export interface LayoutState {
  left: number
  right: number
  lib: number
}

export const DEFAULT_LAYOUT: LayoutState = {
  left: PANEL_LIMITS.left.def,
  right: PANEL_LIMITS.right.def,
  lib: PANEL_LIMITS.lib.def,
}

export interface LayoutStorage {
  getItem: (k: string) => string | null
  setItem: (k: string, v: string) => void
}

/**
 * 夹取到 [min, max]；maxAvailable 用于在窄屏下进一步收紧上限。
 * viewportWidth 传入时按 effMins 取该视口下的 min，保证窄窗也能收紧；
 * 结果恒落在 [effMins(vw).min, hardMax] 内（hardMax ≥ min，绝无 min > max 的矛盾区间）。
 */
export function clampPanel(kind: PanelKind, value: number, maxAvailable?: number, viewportWidth?: number): number {
  const { max } = PANEL_LIMITS[kind]
  const min = effMins(viewportWidth)[kind]
  const cap = typeof maxAvailable === "number" && Number.isFinite(maxAvailable) ? Math.min(max, maxAvailable) : max
  const hardMax = Math.max(min, cap)
  const v = Number.isFinite(value) ? value : PANEL_LIMITS[kind].def
  return Math.round(Math.min(hardMax, Math.max(min, v)))
}

export function setPanel(state: LayoutState, kind: PanelKind, width: number, maxAvailable?: number, viewportWidth?: number): LayoutState {
  return { ...state, [kind]: clampPanel(kind, width, maxAvailable, viewportWidth) }
}

export function resizePanel(state: LayoutState, kind: PanelKind, delta: number, maxAvailable?: number, viewportWidth?: number): LayoutState {
  return setPanel(state, kind, state[kind] + delta, maxAvailable, viewportWidth)
}

export function resetPanel(state: LayoutState, kind: PanelKind, maxAvailable?: number, viewportWidth?: number): LayoutState {
  return { ...state, [kind]: clampPanel(kind, PANEL_LIMITS[kind].def, maxAvailable, viewportWidth) }
}

/** 宽容解析：缺失/非法字段回退默认值，并夹取到合法区间（viewportWidth 决定窄屏下的 min） */
export function parseLayout(raw: unknown, viewportWidth?: number): LayoutState {
  let obj: Record<string, unknown> = {}
  if (typeof raw === "string") {
    try {
      const v = JSON.parse(raw)
      if (v && typeof v === "object") obj = v as Record<string, unknown>
    } catch {
      obj = {}
    }
  } else if (raw && typeof raw === "object") {
    obj = raw as Record<string, unknown>
  }
  const pick = (kind: PanelKind): number => {
    const v = obj[kind]
    return clampPanel(kind, typeof v === "number" && Number.isFinite(v) ? v : PANEL_LIMITS[kind].def, undefined, viewportWidth)
  }
  return { left: pick("left"), right: pick("right"), lib: pick("lib") }
}

export function loadLayout(storage?: LayoutStorage | null, viewportWidth?: number): LayoutState {
  if (!storage) return parseLayout(DEFAULT_LAYOUT, viewportWidth)
  try {
    return parseLayout(storage.getItem(LAYOUT_KEY), viewportWidth)
  } catch {
    return parseLayout(DEFAULT_LAYOUT, viewportWidth)
  }
}

export function saveLayout(storage: LayoutStorage | null | undefined, state: LayoutState): boolean {
  try {
    storage?.setItem(LAYOUT_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

/**
 * 窄屏下给右侧面板的可用上限（扣除左侧栏与画布最小宽度）。
 * 下限是该视口下的 effMins.right——这是「收不紧」的根因，视口再小也不会低于窄屏 min，
 * 但窄屏 min 本身已按视口下调，故永不为负。
 */
export function availableForRight(viewportWidth: number, leftWidth: number): number {
  if (!Number.isFinite(viewportWidth)) return PANEL_LIMITS.right.max
  return Math.max(effMins(viewportWidth).right, viewportWidth - leftWidth - 280)
}

/** 窄屏下给左侧栏的可用上限（保证画布与右侧面板仍有空间） */
export function availableForLeft(viewportWidth: number, rightWidth: number): number {
  if (!Number.isFinite(viewportWidth)) return PANEL_LIMITS.left.max
  return Math.max(effMins(viewportWidth).left, viewportWidth - rightWidth - 280)
}

/* ────────────────────── AI 面板宽度（单独的键）──────────────────────
   刻意**不进 `LayoutState`**：
   - `LayoutState` 是 `{left,right,lib}` 三元组，`layout.test.ts` 里有十来条
     `toEqual({left, right, lib})` 把形状钉死了。加第四个字段就要改十几条断言，
     而 AI 面板与那三块面板**不是一类东西**：它可以整块关掉、有自己的默认宽度，
     还要按视口单独夹。硬塞进同一个结构只是为了让「少一个键」好看。
   - 它有自己的持久化键，于是「关掉 AI 面板再打开」不会牵动别的面板宽度。 */

export const AI_LIMITS = { min: 380, max: 900, def: 560 } as const
export const AIW_KEY = "easy-to-design-aiw-v1"

/** 夹取到 [min, max]；非法输入回落到默认值（不抛 —— 宽度是偏好不是数据） */
export function clampAiWidth(v: unknown): number {
  const n = typeof v === "number" && Number.isFinite(v) ? v : AI_LIMITS.def
  return Math.round(Math.min(AI_LIMITS.max, Math.max(AI_LIMITS.min, n)))
}

export function loadAiWidth(storage?: LayoutStorage | null): number {
  if (!storage) return AI_LIMITS.def
  try {
    return clampAiWidth(JSON.parse(storage.getItem(AIW_KEY) ?? "null"))
  } catch {
    return AI_LIMITS.def
  }
}

export function saveAiWidth(storage: LayoutStorage | null | undefined, w: number): boolean {
  try {
    storage?.setItem(AIW_KEY, JSON.stringify(clampAiWidth(w)))
    return true
  } catch {
    return false
  }
}

/**
 * 视口留给 AI 面板的上限。
 *
 * 扣掉的是左 dock + **画布最小 280px** —— 与 `availableForRight` 同一个地板值。
 * AI 面板默认 560px，1600px 窗口扣完左 300 还剩 1300，所以宽屏下永远够；
 * 真正会触发的是 900px 窄窗：那时 AI 面板会被压到 `max(380, 900-300-280)=320`→380，
 * 画布保住 280 的物理底线。
 */
export function availableForAi(viewportWidth: number, leftWidth: number): number {
  if (!Number.isFinite(viewportWidth)) return AI_LIMITS.max
  return Math.max(AI_LIMITS.min, viewportWidth - leftWidth - 280)
}
