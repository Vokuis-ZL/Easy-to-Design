/**
 * 圆角形状（Shape）三档的**单一真相**。
 *
 * 一句话语义（对标 Material Design 3 的形状体系）：*统一改变所有组件的默认圆角。已为单个组件输入的圆角保持不变。*
 *
 * 为什么要单独成文件：
 * 1. 三档以前只活在 `m3.ts` 的 `scaleR()` 里 —— 两个 `if` 加一个比例，
 *    语义（"它对已有组件做什么"）没有任何地方能读出来，面板也就无从解释。
 * 2. `full` 过去用 `×1.6` 近似"全圆"，是**比例猜测**而不是结果承诺。
 *    胶囊（999）是唯一可预期的表达：短边的一半由浏览器自己算，多大都不溢出。
 * 3. 未知档位必须回落而不抛错 —— 老存档 / 分享链接里可能有野值。
 *
 * 铁律：
 * - 本模块**零依赖**，不 import React、不 import `./m3`（否则 `m3.ts → shape.ts → m3.ts` 成环）。
 * - 0 与 999 是**两个哨兵值**，永不被档位改写：0 = 作者显式要方角，999 = 作者显式要胶囊。
 * - 本模块只做纯计算，**不给组件加 transform**，也不碰任何 inline style。
 */

export type ShapeTier = "square" | "rounded" | "full"

/** 未知档位（老存档 / 分享链接里的野值）一律回落到这一档，绝不抛错 */
export const DEFAULT_SHAPE_TIER: ShapeTier = "rounded"

/** 胶囊哨兵值：CSS 里等价于"圆角 = 短边一半"，浏览器自行夹取，任何尺寸都不溢出 */
export const PILL_RADIUS = 999

export interface ShapeTierSpec {
  key: ShapeTier
  /** g11n 键（**只声明，不写文案**）。三档复用既有键，四语词典已齐，主 agent 无需新增 */
  labelKey: string
  /** g11n 键：一句说明"这一档对已有组件做什么"，需主 agent 在四语词典各补一条 */
  descKey: string
  /**
   * 该档对基准圆角的缩放倍率。
   *
   *  `full` 的 ratio 是**不参与计算**的占位 1 —— 它的语义是"给胶囊"而不是"放大 N 倍"。
   * 旧的 `×1.6` 近似已废弃（`shapeRadius("full", 28)` 现在返回 999，不是 45）。
   * 想读"胶囊"请用 `PILL_RADIUS`，别读这个 ratio。
   */
  ratio: number
}

export const SHAPE_TIERS: readonly ShapeTierSpec[] = [
  { key: "square", labelKey: "theme.shapeSquare", descKey: "theme.shapeDescSquare", ratio: 0.35 },
  { key: "rounded", labelKey: "theme.shapeRounded", descKey: "theme.shapeDescRounded", ratio: 1 },
  { key: "full", labelKey: "theme.shapeFull", descKey: "theme.shapeDescFull", ratio: 1 },
]

/** 档位是否合法（面板渲染 / 存档清洗用；判定本身不抛错） */
export function isShapeTier(tier: string): tier is ShapeTier {
  return tier === "square" || tier === "rounded" || tier === "full"
}

/** 把任意字符串夹到合法档位，未知值回落 `rounded` —— 老存档不许把画布搞崩 */
export function shapeTier(tier: string): ShapeTier {
  return isShapeTier(tier) ? tier : DEFAULT_SHAPE_TIER
}

/** 该档的缩放倍率；未知档位回落 `rounded`（即 1，原样返回） */
export function shapeRatio(tier: string): number {
  const found = SHAPE_TIERS.find((t) => t.key === shapeTier(tier))
  return found ? found.ratio : 1
}

/**
 * 形状档位作用到一个基准圆角上，得到最终半径。
 *
 * 契约（按顺序判定，全部有测试锁定）：
 * 1. `base` 非有限值（NaN / Infinity）→ `0`，与 `skins.ts` 的 `skinRadius()` 同一套防御。
 * 2. `base >= 999` → `999`。**胶囊永不被档位破坏**：作者显式要的胶囊形状属于他，不属于主题。
 * 3. `base <= 0` → `0`。同上，作者显式要方角就不受"全圆"支配。
 * 4. `full` 档 → `999`（胶囊）。这是本函数与旧 `scaleR()` 的唯一行为差异。
 * 5. 其余按 `shapeRatio()` 缩放并取整。
 *
 * **不对齐 4dp**：圆角是曲线参数，不是布局尺寸 —— 它不参与任何盒子的 x/y/w/h，
 * 与画布网格正交；而对齐会直接破坏倍率语义（`square` 0.35×28=9.8 → 10，吸附到 4dp 会变 8，
 * 误差 20%），并且让 `full` 的 999 成为唯一例外（本来就不在网格上），使规则不统一。
 * 旧测试锁定的 `scaleR(20, "square") === 7` 也证明半径从来不是网格值。
 */
export function shapeRadius(tier: string, base: number): number {
  if (!Number.isFinite(base)) return 0
  if (base >= PILL_RADIUS) return PILL_RADIUS
  if (base <= 0) return 0
  if (shapeTier(tier) === "full") return PILL_RADIUS
  return Math.max(0, Math.round(base * shapeRatio(tier)))
}

/**
 * 形状档位是否要套到这个组件上。
 *
 * 语义（面板上必须显示的那句话）：**已为单个组件手动输入过圆角的，形状档位不覆盖它。**
 * 形状是文档级的主题轴，作者的显式输入优先级更高 —— 否则用户切一次"全圆"，
 * 之前在检查器里敲进去的每个数字都被静默改掉，且没有任何撤销之外的提示。
 *
 * @param hasManualRadius 该组件是否被作者显式设过圆角（含显式 0 与显式 999）
 * @returns 该档位是否适用（`true` = 会改写，`false` = 保持原值）
 */
export function appliesToManualRadius(hasManualRadius: boolean): boolean {
  return !hasManualRadius
}
