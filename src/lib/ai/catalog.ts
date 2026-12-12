import { PALETTE_SPECS } from "../spec"
import { translate } from "../g11n"

/** 英文组件目录，供 agent.md / 面向英文模型的提示词使用 */
export const COMPONENT_CATALOG_EN: string = PALETTE_SPECS.map((s) => {
  const name = translate("en", s.labelKey)
  const label = name === s.labelKey ? s.label : name
  const text = s.text ? `, default text "${s.text}"` : ""
  return `- ${s.kind} (${label}) default ${s.w}x${s.h}${text}`
}).join("\n")
