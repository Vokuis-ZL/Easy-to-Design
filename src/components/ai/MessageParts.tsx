/**
 * 一条助手回复的渲染 —— 对齐 WorkBuddy 的 message parts。
 *
 * 渲染单元由 `lib/ai/parts.ts` 的 `unitize()` 决定：隐藏工具（ask_user 有替身）、
 * 步标记不渲染，相邻的「上下文读取」工具合并成**一个可折叠组**（spec 一.4）。
 * 四种读法：
 * - **思考**：默认折叠；`showThinking=false` 时整个隐藏（输入行有个眼睛开关）。
 * - **工具**：一张四态卡 —— pending / running / completed / error 由图标形状承载。
 * - **工具组**：连续读取型（list/read/grep）折一行「读取了 N 个文件」，正进行的组
 *   自动展开（用户要看见它在干嘛），全部完成才收起 —— WorkBuddy 的 toolGroup。
 * - **正文 / 提问记录 / ui 卡**：question 是 Q&A 记录卡，ui 是通用插件卡（artifact
 *   在画布上打开的那张）。
 *
 * 为什么工具行用 `<details>`：原生可访问折叠控件，键盘 / 屏幕阅读器 / Ctrl+F 免费。
 */
import type { ChatMsg, ChatPart, ToolPart } from "../../lib/ai/parts"
import { groupHasError, unitize } from "../../lib/ai/parts"
import { emitBuildApplied } from "../../lib/ai/focus-canvas"
import type { Translator } from "./ConfigCard"
import { LUCIDE } from "../../lucide/icons"

const LoaderIcon = LUCIDE["loader-circle"]
const CheckIcon = LUCIDE["check"]
const XIcon = LUCIDE["x"]
const ChevronIcon = LUCIDE["chevron-down"]
const EyeIcon = LUCIDE["eye"]
const FileTextIcon = LUCIDE["file-text"]
const LayersIcon = LUCIDE["layers"]
const SearchIcon = LUCIDE["search"]
const TelescopeIcon = LUCIDE["telescope"]
const LinkIcon = LUCIDE["link-2"]
const PaletteIcon = LUCIDE["palette"]
const HelpIcon = LUCIDE["circle-help"]
const PillowIcon = LUCIDE["external-link"]

/** 每个工具自己的语义图标（无关状态 —— 状态由状态图标那枚承载）。 */
const TOOL_ICONS: Record<string, React.ReactNode> = {
  list_files: EyeIcon ? <EyeIcon size={11} /> : null,
  read_file: FileTextIcon ? <FileTextIcon size={11} /> : null,
  write_file: LayersIcon ? <LayersIcon size={11} /> : null,
  grep_files: SearchIcon ? <SearchIcon size={11} /> : null,
  websearch: TelescopeIcon ? <TelescopeIcon size={11} /> : null,
  webfetch: LinkIcon ? <LinkIcon size={11} /> : null,
  apply_design: PaletteIcon ? <PaletteIcon size={11} /> : null,
  ask_user: HelpIcon ? <HelpIcon size={11} /> : null,
}

export default function MessageParts({
  msg,
  t,
  streaming,
  showThinking = true,
}: {
  msg: ChatMsg
  t: Translator
  /** 正在流式输出：思考块默认展开，让用户看见它在想什么 */
  streaming?: boolean
  /** 思考开关（输入行的眼睛）。关掉=整个不渲染，而不是折叠。 */
  showThinking?: boolean
}) {
  const units = unitize(msg.parts.filter((p) => showThinking || p.type !== "reasoning"))
  /**
   * 自动展开只给「**正在流入**」的那块思考：流式期间最后一个单元是 reasoning
   * 时展开它，正文 delta 一到它就不再是最后一单元，自动收起 —— 不用 hasText
   * 当条件，「边想边说」的第二段思考（正文之前那块已归档）一样能被看见。
   */
  const last = units[units.length - 1]
  const autoOpenThinking = units.length > 0 && last.kind === "part" && last.part.type === "reasoning"
  return (
    <div className="etd-ai2-parts">
      {units.map((u, i) =>
        u.kind === "toolGroup" ? (
          <ToolGroup key={i} parts={u.parts} t={t} />
        ) : (
          <PartView
            key={i}
            part={u.part}
            t={t}
            open={!!streaming && autoOpenThinking && i === units.length - 1}
          />
        ),
      )}
    </div>
  )
}

function PartView({ part, t, open }: { part: ChatPart; t: Translator; open: boolean }) {
  if (part.type === "text") return <div className="etd-ai2-text">{part.text}</div>

  if (part.type === "reasoning") {
    return (
      <details className="etd-ai2-think" data-testid="ai2-reasoning" open={open}>
        <summary>
          <span className="etd-ai2-think-i" aria-hidden="true">
            ✳
          </span>
          {/* 流式期间标题用流光渐变（WorkBuddy 的 `cb-shining-text`）：
              这句话还在变 —— 结束后回到静态灰字。 */}
          <span className={"etd-ai2-think-t" + (open ? " etd-ai2-shining" : "")}>{t("ai2.think")}</span>
          {part.ms ? <span className="etd-ai2-think-ms">{fmtMs(part.ms)}</span> : null}
        </summary>
        <div className="etd-ai2-think-body">{part.text}</div>
      </details>
    )
  }

  if (part.type === "question") return <QuestionRecord part={part} t={t} />

  if (part.type === "ui") return <UiCard part={part} t={t} />

  if (part.type !== "tool") return null // step 标记只分组不渲染

  return <ToolCard part={part} t={t} />
}

/** 单张工具卡：一行 `状态图标 · 工具名 · 摘要 · 展开箭头`，展开看输入输出。 */
function ToolCard({ part, t }: { part: ToolPart; t: Translator }) {
  const status = part.status
  return (
    <details className="etd-ai2-tcall" data-status={status} data-testid={"ai2-tool-" + part.tool}>
      <summary>
        <span className="etd-ai2-tcall-i" aria-hidden="true">
          {(status === "running" || status === "pending") && LoaderIcon ? (
            <LoaderIcon size={11} />
          ) : status === "error" && XIcon ? (
            <XIcon size={11} />
          ) : CheckIcon ? (
            <CheckIcon size={11} />
          ) : null}
        </span>
        <span className="etd-ai2-tcall-tool" aria-hidden="true">
          {TOOL_ICONS[part.tool] ?? null}
        </span>
        {/* WorkBuddy 的 `.title-wrapper` 是两行：工具名 + 摘要（文件路径 / 行数）。 */}
        <span className="etd-ai2-tcall-titles">
          <b className="etd-ai2-tcall-name">{label(t, part.tool)}</b>
          {part.title ? <span className="etd-ai2-tcall-title">{part.title}</span> : null}
        </span>
        <span className="etd-ai2-tcall-chev" aria-hidden="true">
          {ChevronIcon ? <ChevronIcon size={11} /> : null}
        </span>
      </summary>
      {part.input || part.output || part.error ? (
        <div className="etd-ai2-tcall-body">
          {part.input ? (
            <>
              <span className="etd-ai2-tcall-lab">{t("ai2.toolInput")}</span>
              <pre>{part.input}</pre>
            </>
          ) : null}
          {part.output ? (
            <>
              <span className="etd-ai2-tcall-lab">{t("ai2.toolOutput")}</span>
              <pre>{part.output}</pre>
            </>
          ) : null}
          {part.error ? (
            <>
              <span className="etd-ai2-tcall-lab">{t("ai2.toolStatus.error")}</span>
              <pre data-testid="ai2-tool-error">{part.error}</pre>
            </>
          ) : null}
        </div>
      ) : null}
    </details>
  )
}

/**
 * 连续「上下文读取」工具的折叠组（opencode/WorkBuddy 的 toolGroup）。
 * 组里有成员在跑（pending/running）就**默认展开** —— 用户要看见它在读什么；
 * 全部落定后收起成一行「读取了 N 个文件」。有失败的成员时摘要带出错误。
 */
function ToolGroup({ parts, t }: { parts: ToolPart[]; t: Translator }) {
  const openAuto = parts.some((p) => p.status === "pending" || p.status === "running")
  const err = groupHasError(parts)
  return (
    <details className="etd-ai2-tgroup" data-testid="ai2-tool-group" data-open={openAuto || undefined} open={openAuto}>
      <summary>
        <span className="etd-ai2-tgroup-i" aria-hidden="true">
          {openAuto && LoaderIcon ? <LoaderIcon size={11} /> : CheckIcon ? <CheckIcon size={11} /> : null}
        </span>
        <span className="etd-ai2-tgroup-t">
          {t("ai2.group.ctx", { n: parts.length })}
          {err ? " · " + t("ai2.toolStatus.error") : ""}
        </span>
        <span className="etd-ai2-tcall-chev" aria-hidden="true">
          {ChevronIcon ? <ChevronIcon size={11} /> : null}
        </span>
      </summary>
      <div className="etd-ai2-tgroup-body">
        {parts.map((p, i) => (
          <ToolCard key={p.id + i} part={p} t={t} />
        ))}
      </div>
    </details>
  )
}

/** 问与答的**记录**卡（ask_user 完成后落 part，切会话回来仍可读）。 */
function QuestionRecord({ part, t }: { part: Extract<ChatPart, { type: "question" }>; t: Translator }) {
  return (
    <div className="etd-ai2-qrec" data-testid="ai2-qrec">
      <div className="etd-ai2-qrec-q">
        <span className="etd-ai2-qrec-i" aria-hidden="true">
          ?
        </span>
        <span>{part.question}</span>
      </div>
      <div className="etd-ai2-qrec-a">
        {part.answer}
        {part.options.length > 1 ? (
          <span className="etd-ai2-qrec-opts">{t("ai2.qrec.opts", { n: part.options.length })}</span>
        ) : null}
      </div>
    </div>
  )
}

/**
 * ui part 的通用卡（opencode 的 ui_render 兜底）。已知 hook：`artifact`
 * —— 落库成功后的成果卡，可以点回画布；未知的 hook 只显示标题 + payload 折叠。
 */
function UiCard({ part, t }: { part: Extract<ChatPart, { type: "ui" }>; t: Translator }) {
  const rows = safeJson(part.payload)
  const isArt = part.hook === "artifact"
  const names: string[] = isArt && rows.ok && Array.isArray(rows.value) ? rows.value.map((v: { name: unknown }) => String(v?.name ?? "")) : []
  return (
    <div className={"etd-ai2-art" + (isArt ? " art" : "")} data-testid="ai2-artifact">
      <div className="etd-ai2-art-h">
        <span className="etd-ai2-art-i" aria-hidden="true">
          {PillowIcon ? <PillowIcon size={11} /> : null}
        </span>
        <b>{part.title || t("ai2.artifact")}</b>
        {names.length ? <span className="etd-ai2-art-n">{t("ai2.art.n", { n: names.length })}</span> : null}
      </div>
      {isArt && names.length ? (
        <div className="etd-ai2-art-list">
          {names.map((n, i) => (
            <button key={n + i} type="button" onClick={emitBuildAppliedAgain} data-testid={"ai2-art-" + i}>
              {n}
            </button>
          ))}
        </div>
      ) : null}
      {!isArt && part.payload ? (
        <details className="etd-ai2-art-payload">
          <summary>{t("ai2.toolInput")}</summary>
          <pre>{part.payload}</pre>
        </details>
      ) : null}
    </div>
  )
}

/** 「在画布打开」同样走 focus-canvas 的一次性信号 —— AI 面板切回画布。 */
function emitBuildAppliedAgain() {
  emitBuildApplied()
}

function safeJson(s: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(s) }
  } catch {
    return { ok: false }
  }
}

/**
 * 本轮总结（WorkBuddy 的回复末尾统计条）—— 渲染在助手气泡**外面**的下面，
 * 与气泡平级：它总结的是「用户消息 + 回复」这一整轮，不属于气泡里的内容。
 *
 * 一行灰字：「✓ 已完成 · 用时 3.2s · 2 次工具调用 · 1.2k tokens」，
 * 点开看输入 / 输出 token 明细。耗时取自本轮请求首尾，工具数从 parts 现数，
 * token 用量来自本轮响应 —— 三样都只在结束时算一次，渲染期零开销。
 */
export function TurnSummary({
  stats,
  t,
}: {
  stats: NonNullable<ChatMsg["stats"]>
  t: Translator
}) {
  const bits: string[] = [t("ai2.sum.done")]
  if (stats.ms > 0) bits.push(t("ai2.sum.time", { s: fmtMs(stats.ms) }))
  if (stats.tools > 0) bits.push(t("ai2.sum.tools", { n: stats.tools }))
  const tok = stats.tokensIn + stats.tokensOut
  if (tok > 0) bits.push(t("ai2.sum.tokens", { n: fmtTok(tok) }))
  return (
    <details className="etd-ai2-sum" data-testid="ai2-turn-summary">
      <summary>
        <span className="etd-ai2-sum-i" aria-hidden="true">
          {CheckIcon ? <CheckIcon size={11} /> : null}
        </span>
        <span className="etd-ai2-sum-t">{bits.join(" · ")}</span>
        <span className="etd-ai2-tcall-chev" aria-hidden="true">
          {ChevronIcon ? <ChevronIcon size={11} /> : null}
        </span>
      </summary>
      {stats.tokensIn > 0 || stats.tokensOut > 0 ? (
        <div className="etd-ai2-sum-body">
          <div className="etd-ai2-sum-row">
            <span>{t("ai2.sum.tokensIn")}</span>
            <b className="etd-ai2-sum-n">{stats.tokensIn.toLocaleString("en-US")}</b>
          </div>
          <div className="etd-ai2-sum-row">
            <span>{t("ai2.sum.tokensOut")}</span>
            <b className="etd-ai2-sum-n">{stats.tokensOut.toLocaleString("en-US")}</b>
          </div>
        </div>
      ) : null}
    </details>
  )
}

/** 工具名走词典；词典里没有就原样显示（新工具不该因为漏翻而消失）。 */
function label(t: Translator, tool: string): string {
  const k = "ai2.tool." + tool
  const v = t(k)
  return v === k ? tool : v
}

function fmtMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return ""
  if (ms < 1000) return Math.round(ms) + "ms"
  return (ms / 1000).toFixed(1) + "s"
}

/** token 数的紧凑读法：WorkBuddy 的「1.2k」风格，不是一长串数字。 */
function fmtTok(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0"
  if (n < 1000) return String(Math.round(n))
  return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k"
}