import type { Doc } from "../types"
import { AI_KINDS, designToDoc, validateDesign, type DesignIssue } from "./ai/schema"
import { COMPONENT_CATALOG_EN } from "./ai/catalog"

/**
 * Agent 生态协议：让 Claude Code / Codex / 任意编码 Agent 直接产出设计 JSON，
 * 人类把它粘回编辑器即可得到可编辑画布。
 */

export const AGENT_DESIGN_VERSION = 1

export function designSchemaJson(): string {
  return JSON.stringify(
    {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      title: "EasyToDesignDesign",
      description:
        "与 src/lib/ai/schema.ts 的 validateDesign 同源：除 kind 外的字段缺省时补默认值或丢弃，不会硬拒绝。",
      type: "object",
      required: ["screens"],
      properties: {
        title: { type: "string", description: "工程标题，缺省空串，≤80 字" },
        brief: { type: "string", description: "一句话需求，缺省空串，≤400 字" },
        screens: {
          type: "array",
          minItems: 1,
          maxItems: 8,
          description: "超过 8 屏会被截断并告警",
          items: {
            type: "object",
            properties: {
              name: { type: "string", description: "缺省「页面 N」，≤24 字；同名屏幕共享 link 目标" },
              w: { type: "integer", minimum: 120, maximum: 4096, default: 412 },
              h: { type: "integer", minimum: 120, maximum: 4096, default: 892 },
              bg: { type: "string", default: "#FEF7FF" },
              nodes: {
                type: "array",
                maxItems: 60,
                description: "超过 60 个会被截断并告警",
                items: {
                  type: "object",
                  required: ["kind"],
                  properties: {
                    kind: { type: "string", enum: AI_KINDS, description: "唯一必填字段；未知 kind 会被丢弃并告警" },
                    x: { type: "integer", description: "缺省 0，吸附 4dp 网格并夹取到画布内" },
                    y: { type: "integer", description: "缺省 0，吸附 4dp 网格并夹取到画布内" },
                    w: { type: "integer", description: "缺省取该 kind 的默认宽度，下限 8" },
                    h: { type: "integer", description: "缺省取该 kind 的默认高度，下限 8" },
                    text: { type: "string", description: "可见文案，缺省取 kind 默认文案，≤80 字（超出截断）" },
                    note: { type: "string", description: "交互说明，≤160 字（超出截断）" },
                    variant: {
                      type: "string",
                      enum: ["filled", "tonal", "elevated", "outlined", "text"],
                      description: "不在枚举内的值会被忽略",
                    },
                    anim: { type: "string", description: "动效 id，≤32 字；'none' 表示无动效" },
                    toggle: {
                      type: "boolean",
                      description: "仅对 switch/check/radio/chip 有效：true=关闭/未选中态，缺省为开；其余组件忽略",
                    },
                    link: { type: ["integer", "string"], description: "跳转目标：≥0 的屏幕索引，或 ≤40 字的屏幕名" },
                  },
                },
              },
            },
          },
        },
      },
    },
    null,
    2,
  )
}

export function agentSpecMarkdown(): string {
  return `# easy to design · Agent 协议

版本：${AGENT_DESIGN_VERSION} · 格式：JSON

你是编码/设计 Agent。本协议让你把「界面需求」直接转成可编辑设计画布，
人类无需手动拖拽即可获得结构化稿。

## 工作流

1. 阅读用户需求，输出一个符合 \`design.schema.json\` 的 JSON 对象。
2. 只使用下列组件 kind（白名单），坐标对齐 4dp 网格。
3. 把 JSON 文本交给人类，或写入文件；在编辑器中粘贴/导入即可成稿。

## 组件白名单

${COMPONENT_CATALOG_EN}

## 布局规则

- 画布默认 412x892（手机）；安全边距 16；内容宽度 380
- 顶栏 \`appbar\`：x=0,y=0,w=屏宽,h=88
- 底部导航 \`navbar\`：x=0,y=屏高-104,w=屏宽,h=104
- 可点击组件最小触控区 48x48；同列垂直间距 8 或 16
- \`link\` 用屏幕索引（0 起）或屏幕名称

## 最小示例

\`\`\`json
{
  "title": "登录",
  "screens": [
    {
      "name": "登录页",
      "nodes": [
        { "kind": "title", "x": 32, "y": 120, "w": 280, "h": 56, "text": "欢迎回来" },
        { "kind": "input", "x": 16, "y": 240, "w": 380, "h": 56, "text": "手机号" },
        { "kind": "primary", "x": 16, "y": 330, "w": 380, "h": 56, "text": "登录" }
      ]
    }
  ]
}
\`\`\`

## 字段与默认值

- 顶层只有 \`screens\` 必填；\`title\`（≤80 字）与 \`brief\`（≤400 字）可选。
- 屏幕：\`name\` 缺省为「页面 N」（≤24 字，同名屏幕共享 link 目标）；\`w/h\` 缺省 412x892、取值 120..4096；\`bg\` 缺省 \`#FEF7FF\`；\`nodes\` 缺省空数组。
- 节点：**仅 \`kind\` 必填**。\`x/y\` 缺省 0，\`w/h\` 缺省取白名单中的默认尺寸；全部吸附 4dp 网格并夹取到画布内。
- \`text\` ≤80 字、\`note\` ≤160 字、\`anim\` ≤32 字（\`none\` 视为无动效）、\`link\` 为 ≥0 的索引或 ≤40 字的屏幕名；超出长度会被截断而不是报错。
- \`variant\` 只认 filled / tonal / elevated / outlined / text，其余值被忽略。
- \`toggle\` 仅对 \`switch\` / \`check\` / \`radio\` / \`chip\` 有效：\`true\` 表示**关闭/未选中状态**（缺省为开），其他组件忽略该字段。

## 校验

- 未知 kind 会被丢弃并给出告警；坐标会被夹取到画布内并吸附网格。
- 屏幕数上限 8，单屏节点上限 60（超出截断并告警）。
- 只有「不是合法 JSON / 顶层缺 screens / 所有屏幕都没有有效节点」才是 error；默认只看 error，strict 模式下任何告警也判失败（见 \`src/lib/ai/schema.ts\`）。
`
}

export interface AgentParseResult {
  ok: boolean
  doc: Doc
  issues: DesignIssue[]
  error?: string
  screens: number
  nodes: number
}

export function parseAgentDesign(raw: string, base: Doc): AgentParseResult {
  const v = validateDesign(raw, {})
  if (!v.ok) {
    return { ok: false, doc: base, issues: v.issues, error: "Agent 设计未通过校验", screens: 0, nodes: 0 }
  }
  const out = designToDoc(v.design, base, "append")
  let nodes = 0
  for (const s of v.design.screens) nodes += s.nodes.length
  return { ok: true, doc: out.doc, issues: v.issues, screens: v.design.screens.length, nodes }
}
