/**
 * 斜杠命令 —— 照 opencode 的 `/` 那一套，只保留这个软件真正需要的几条。
 *
 * 为什么要有：AI 面板的输入框同时承担「说话」和「操作」。没有命令时，
 * 「清空这段」「换模型」「压缩上下文」只能靠别处的按钮，而用户的注意力已经在输入框里了。
 *
 * 解析是纯函数（`parseCommand`），执行在组件里 —— 命令要动状态，纯函数只负责认。
 */

export type CommandName = "new" | "clear" | "model" | "plan" | "build" | "agent" | "compact" | "help"

export interface Command {
  name: CommandName
  /** 参数（`/model claude-sonnet-4-5` 里那一串） */
  arg: string
}

export const COMMANDS: CommandName[] = ["new", "clear", "model", "plan", "build", "agent", "compact", "help"]

/**
 * 认一行输入是不是命令。
 *
 * 规则要保守：**只认行首的 `/` + 已知命令名 + 词边界**。
 * 否则「/api/v1 是什么」这种正常提问会被当成命令吞掉 —— 那是最难受的一类误伤。
 */
export function parseCommand(text: string): Command | null {
  const m = /^\/([a-z]+)(?:\s+([\s\S]*))?$/i.exec(text.trim())
  if (!m) return null
  const name = m[1].toLowerCase() as CommandName
  if (!COMMANDS.includes(name)) return null
  return { name, arg: (m[2] || "").trim() }
}

/** 输入框的提示文案（`/` 开头时显示）。 */
export const COMMAND_HINTS: { name: CommandName; label: string }[] = [
  { name: "new", label: "/new" },
  { name: "clear", label: "/clear" },
  { name: "model", label: "/model <id>" },
  { name: "plan", label: "/plan" },
  { name: "build", label: "/build" },
  { name: "agent", label: "/agent" },
  { name: "compact", label: "/compact" },
  { name: "help", label: "/help" },
]

/** Plan 模式的系统约束：只出方案，不动画布。 */
export const PLAN_BRIEF =
  "当前处于 Plan 模式：只输出实现方案与步骤（做什么、改哪里、为什么），不要输出 JSON 设计，也不要修改画布。用户切换到 Build 模式后才会动手。"

/** 压缩上下文时给模型的指令。 */
export function compactPrompt(transcript: string): string {
  return [
    "把下面这段对话压缩成要点，供之后继续对话时当上下文使用。",
    "保留：用户的真实意图、已经确定的选择、还没解决的问题、涉及的具体组件/页面名。",
    "丢掉：寒暄、重复、已经被推翻的方案。",
    "输出 6 行以内的纯文本，不要 Markdown 标题。",
    "",
    transcript,
  ].join("\n")
}
