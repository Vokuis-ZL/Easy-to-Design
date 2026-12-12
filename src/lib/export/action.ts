/**
 * 导出层的动作读取入口。
 *
 * 为什么不直接 import `actions.ts` 的 `actionOf`：`actionOf` 吃的是 `CanvasComp`，
 * 而导出器按硬性不变量 3 **只消费 IR**。这里把动作从 `IrNode` 取出来，
 * 并在**最后一刻**再过一次 `sanitizeUrl()` —— IR 可能来自导入的工程文件或 Agent 协议，
 * 不能假设上游已经清洗过（`javascript:` 一旦进产物就是真实的注入面）。
 */

import { sanitizeUrl, type CompAction } from "../actions"
import { actionOfNode } from "../ir"
import type { IrNode } from "../ir"

export type { CompAction }

/**
 * 读 IR 上的动作（无 `action` 键时回落旧 `interaction`），见 ir.ts 的 actionOfNode。
 *
 * **外链额外过一道闸**：`url` 动作 sanitizeUrl 之后为空（非法地址）时整体落成 `none`，
 * 这样导出器不会为了一个打不开的链接写出绑定、处理函数与运行时分支 ——
 * 非法输入的产物与「压根没配动作」逐字节相同。
 */
export const actionOf = (n: IrNode): CompAction => {
  const a = actionOfNode(n)
  return a.kind === "url" && !sanitizeUrl(a.url || "") ? { kind: "none" } : a
}

/** 真正的跳转目标；`goto` 且目标为空时按「无动作」处理，避免导出空导航 */
export function gotoTarget(a: CompAction, n: IrNode): string {
  if (a.kind !== "goto") return ""
  return a.target || (n.interaction ? n.interaction.to : "") || ""
}

/** 参数型动作的值（toggle/sheet/toast/scroll），空值给一个可读的兜底 */
export function actionValue(a: CompAction, fallback = ""): string {
  return (a.value || "").trim() || fallback
}

/** 外部地址：**必须过 sanitizeUrl**，非法值返回空串（安全要求，不允许导出 javascript:） */
export function actionUrl(a: CompAction): string {
  return a.kind === "url" ? sanitizeUrl(a.url || "") : ""
}

/** 这一批节点是否用到某类动作（非法外链已被 actionOf 落成 none，不算） */
export const nodesUse = (nodes: IrNode[], ...kinds: string[]): boolean =>
  nodes.some((n) => kinds.includes(actionOf(n).kind))
