/**
 * AI 界面 —— 三段式：**配置卡（从右滑入）→ 收回 → 对话（从左展开）**。
 *
 * ## 双向实时（3.2）
 *
 * - AI 读到用户当前搭的内容：`send()` 每次都把**最新的** `doc` 传给
 *   `chatOnce`，而 `buildChatMessages` 会把它塞进 system 的「当前设计上下文」。
 *   用户在 AI 说完之后又改了画布，下一句话带过去的就是改后的版本。
 * - AI 的操作实时显示在开发屏：`useAiLive` 的 `push` 逐屏推进，
 *   `liveDocFrom()` 产出**临时副本**，用户确认后才 `begin()→commit()`。
 *   这条链路是既有实现（`lib/ai/useAiLive.ts`），这里只负责接上与收回。
 * - 用户可直接改 AI 搭的内容、AI 也能读到：同上 —— 落库走 `commit`，
 *   之后 `doc` 就是唯一真相，AI 下一次读到的自然是用户改过的。
 *
 * ## token 统计
 *
 * 直接用 `components/TokenStats.tsx`，本文件**不重算**。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useStore } from "../../store/context"
import { agentChat, applyDesign as applyDesignToDoc, chatOnce, loadAiSettings, nameConversation, saveAiSettings } from "../../lib/ai/orchestrator"
import { cancelAiLive, useAiLive } from "../../lib/ai/useAiLive"
import {
  addUsage as addTokenUsage,
  loadTokenTotal,
  saveTokenTotal,
  usageFromPayload,
  type TokenUsage,
} from "../../lib/ai/token-stats"
import { onLibRefusal, takePendingLibRefusal } from "../../lib/libref"
import { listProjectFiles, readProjectFile, writeProjectFile } from "../../lib/workspace"
import type { AiSettings, DesignResult } from "../../lib/ai/orchestrator"
import type { AiDesign } from "../../lib/ai/schema"
import type { Doc } from "../../types"
import { contextUsage } from "../../lib/ai/context"
import { enqueue, removeQueued, sendAction, takeFirst, type QueuedMsg } from "../../lib/ai/queue"
import { autoSkills, buildSkillBrief, isAutoSkills, loadSelected, setAutoSkills, SKILLS_KEY } from "../../lib/ai/skills"
import { emitBuildApplied } from "../../lib/ai/focus-canvas"
import type { AskSpec } from "../../lib/ai/tools"
import { parseIndex, removeSession, renameSession, rollbackTo, titleOf, upsertSession, type SessionMeta } from "../../lib/ai/session"
import { httpFetch, writeClipboard } from "../../lib/platform"
import { useToast } from "../toast-context"
import { COMMAND_HINTS, compactPrompt, parseCommand, PLAN_BRIEF, type CommandName } from "../../lib/ai/commands"
import { designSystemBrief, type ChatAttachment } from "../../lib/ai/prompt"
import TokenStats from "../TokenStats"
import ConfigCard, { type Translator } from "./ConfigCard"
import PermissionMenu from "./PermissionMenu"
import { permKeyForTool, resolvePermission, WILDCARD, WRITE_KEY, type PermissionEntries } from "./permission"
import { useWorkspace } from "./workspace"
import AiSheet from "./AiSheet"
import AuditPanel from "./AuditPanel"
import ClonePanel from "./ClonePanel"
import ContextRing from "./ContextRing"
import OptimizePanel from "./OptimizePanel"
import QueueChips from "./QueueChips"
import SkillPicker from "./SkillPicker"
import AiToolsMenu from "./AiToolsMenu"
import ModelPicker from "./ModelPicker"
import SessionMenu from "./SessionMenu"
import MessageParts, { TurnSummary } from "./MessageParts"
import { LUCIDE } from "../../lucide/icons"
import {
  drainStep,
  appendReasoning,
  appendText,
  hasVisible,
  renderable,
  stampReasoning,
  textOf,
  toChatMsg,
  upsertQuestion,
  upsertStep,
  upsertTool,
  userText,
  type ChatMsg,
  type ChatPart,
} from "../../lib/ai/parts"

/** 权限的持久化键。与旧版 AiStudio 的设置键分开 —— 那是连接配置，这是授权。 */
const PERM_KEY = "etd.ai2.permission"

/**
 * 每个项目「当前那轮对话」的 id。消息本体存在项目目录的 `ai/<convId>.json`
 * （Rust `safe_rel` 白名单里唯一的嵌套情形）。
 */
const CONV_KEY = (projectId: string) => `etd.ai2.conv.${projectId}`
/** 提示词优化 = 打开优化面板做一次模型改写；发送前不自动套模板。 */

/** 一轮对话的 id。时间戳 + 4 位随机 —— 够唯一，且天然按时间排序。 */
function newConvId(): string {
  return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

/** 共享空数组：上面的 `shown` 每帧都要有个值，新建一个会让下游 memo 永远失效。 */
const EMPTY_MSGS: ChatMsg[] = []

function storage() {
  try {
    return typeof localStorage === "undefined" ? null : localStorage
  } catch {
    return null
  }
}

function loadPerm(): PermissionEntries {
  try {
    const raw = storage()?.getItem(PERM_KEY)
    if (!raw) return [[WILDCARD, "ask"]]
    const v = JSON.parse(raw) as unknown
    if (!Array.isArray(v)) return [[WILDCARD, "ask"]]
    const out = v.filter(
      (e): e is [string, string] => Array.isArray(e) && typeof e[0] === "string" && typeof e[1] === "string",
    ) as PermissionEntries
    return out.length ? out : [[WILDCARD, "ask"]]
  } catch {
    return [[WILDCARD, "ask"]]
  }
}

type Sheet = "" | "clone" | "audit" | "skills" | "optimize"

/** 与左侧栏「动效」同一个图标（`RAIL_TABS` 里 anims 用的就是 sparkles）。 */
const Sparkles = LUCIDE["sparkles"]
/** 头部「模型设置」入口的图标（与 rail 的「设置」同款）。 */
const CfgIcon = LUCIDE["sliders-horizontal"]
const CopyIcon = LUCIDE["copy"]
/** 审批图标：WorkBuddy 的 `cb-task-icon-accept` / `cb-task-icon-reject`。 */
const AcceptIcon = LUCIDE["check"]
const RejectIcon = LUCIDE["x"]
/** 发送 / 排队：WorkBuddy 的输入区是圆形图标钮，这里同款。 */
const SendIcon = LUCIDE["send"]
const QueueIcon = LUCIDE["list-plus"]
/** 思考开关（输入行的眼睛）与「重新生成」。 */
const EyeIcon = LUCIDE["eye"]
const RefreshIcon = LUCIDE["refresh-cw"]
/** 消息动作条：撤回（截断）与编辑重发。字形的箭头 / 铅笔比 ↺ ✎ 两枚字符
    在不同语言行高下稳定 —— 那两个字符在韩文/日文行里会掉到基线下方。 */
const RevertIcon = LUCIDE["rotate-ccw"]
const EditIcon = LUCIDE["square-pen"]

export default function AiStudio2({ t }: { t: Translator }) {
  const toast = useToast()
  const { doc, active, begin, snapshot, commit } = useStore()
  const live = useAiLive()
  const ws = useWorkspace()

  const [settings, setSettings] = useState<AiSettings>(() => loadAiSettings(storage()))
  /** 第一次进 = 还没配好（没 Key）。配过就直接进对话，别逼用户再看一遍。 */
  const [phase, setPhase] = useState<"setup" | "chat">(() => (loadAiSettings(storage()).apiKey ? "chat" : "setup"))
  const [perm, setPerm] = useState<PermissionEntries>(loadPerm)
  const [msgs, setMsgs] = useState<ChatMsg[]>([])
  /** 正在流式输出的那一轮（思考 + 正文）。null = 没在流 */
  const [stream, setStream] = useState<ChatPart[] | null>(null)
  /** 输入框里挂着的附件（最多 4 个）。文本内联进消息，图片走多模态 part。 */
  const [files, setFiles] = useState<ChatAttachment[]>([])
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [input, setInput] = useState("")
  const [busy, setBusy] = useState(false)
  /**
   * Build / Plan / Agent（opencode 的三种模式）。
   * Build：一次成型的设计生成（不带工具）；Plan：只出方案（不带工具）；
   * Agent：带完整的工具循环 —— 读文件 / 写文件 / 联网，每一步可审批。
   * 工具与权限只在 Agent 模式存在，另外两轮对话不会出现「我在读你的文件」。
   */
  const [mode, setMode] = useState<"build" | "plan" | "agent">(() => {
    try {
      const v = localStorage.getItem("etd.ai2.mode")
      return v === "plan" || v === "agent" ? v : "build"
    } catch {
      return "build"
    }
  })
  /** 这一轮开始的时间，给「思考中 · 3s」用 */
  const [busySince, setBusySince] = useState(0)
  /** 消息列表的滚动容器（task 4：自动滚到底） */
  const msgsRef = useRef<HTMLDivElement | null>(null)
  /** 「约束」里的按需自动选择（task：skill 自动选择） */
  const [autoSkill, setAutoSkill] = useState(() => isAutoSkills())
  /** 会话列表（opencode 的 session list）。只在打开菜单时读盘，见 `reloadSessions`。 */
  const [sessions, setSessions] = useState<SessionMeta[]>([])
  /**
   * 待确认的写操作。`approve` 返回一个挂起的 Promise，
   * 用户在对话里点「允许 / 拒绝」才 resolve —— 工具因此能真的停下来等人。
   */
  const [pendingAsk, setPendingAsk] = useState<string | null>(null)
  const askResolve = useRef<((v: "once" | "always" | "deny") => void) | null>(null)
  /** 本会话已「始终允许」的写入目标（Codex 的 always-allow） */
  const alwaysAllow = useRef<Set<string>>(new Set())
  /** AI 的提问（opencode question tool）：渲染成选项卡，不能退化成纯文本 */
  const [question, setQuestion] = useState<AskSpec | null>(null)
  const [otherOpen, setOtherOpen] = useState(false)
  const [otherText, setOtherText] = useState("")
  const askUserResolve = useRef<((answer: string) => void) | null>(null)
  const [fileList, setFileList] = useState<{ path: string; size: number }[]>([])

  const answerAsk = (v: "once" | "always" | "deny") => {
    askResolve.current?.(v)
    askResolve.current = null
    setPendingAsk(null)
  }

  /**
   * 写操作审批（Codex 式三态）。
   * 已经「始终允许」过的目标直接放行，不再打断用户 —— 否则一个 6 轮的工具循环
   * 会让用户点 6 次「允许」，那是把安全做成了骚扰。
   */
  const approveWrite = (detail: string) => {
    const key = detail.split("\n")[0]
    if (alwaysAllow.current.has(key)) return Promise.resolve("always" as const)
    return new Promise<"once" | "always" | "deny">((resolve) => {
      askResolve.current = (v) => {
        if (v === "always") alwaysAllow.current.add(key)
        resolve(v)
      }
      setPendingAsk(detail)
    })
  }

  /** `ask_user` 的宿主实现：挂起，等用户在选项卡上点一下。 */
  const askUser = (spec: AskSpec) =>
    new Promise<string>((resolve) => {
      askUserResolve.current = resolve
      setQuestion(spec)
    })

  const answerQuestion = (answer: string) => {
    askUserResolve.current?.(answer)
    askUserResolve.current = null
    setQuestion(null)
    setOtherOpen(false)
    setOtherText("")
  }

  /** `@` 引用：读一次工程文件列表（与工具共用同一个命令）。 */
  const loadFiles = () => {
    if (!ws.id || fileList.length) return
    void listProjectFiles(ws.id).then((list) => setFileList(list))
  }
  const [err, setErr] = useState("")
  /**
   * 错误的**分类**（spec 七）：net = 可重试（网络/限流，挂一个重试按钮），
   * plain = 其余。busy/long 不进这里 —— 进行中的「思考中 · Ns」已经表达了长耗时。
   */
  const [errKind, setErrKind] = useState<"plain" | "net">("plain")
  /** 出错那一轮的原文：有它在重试按钮才有东西可重发。空 = 不可重试。 */
  const [errRetry, setErrRetry] = useState("")
  /** 思考块的显隐（输入行的眼睛）。持久化在 prefs 级 localStorage，跨对话一致。 */
  const [showThinking, setShowThinking] = useState(() => {
    try {
      return localStorage.getItem("etd.ai2.thinking") !== "0"
    } catch {
      return true
    }
  })
  /** 正在编辑的那条用户消息下标 + 草稿（编辑 = 追加一个问法，重发）。 */
  const [editIdx, setEditIdx] = useState(-1)
  const [editVal, setEditVal] = useState("")
  /**
   * token 用量。**跨会话累加**（task：统计一直存在，不随进入清零）。
   * 初始值从 localStorage 读，每次请求后写回 —— 所以「新对话 / 切走再回来 /
   * 重启应用」看到的都是历史总和。清零入口在 TokenStats 组件里（用户主动才清）。
   */
  const [usage, setUsage] = useState<TokenUsage>(() => loadTokenTotal(storage()))
  const [queue, setQueue] = useState<QueuedMsg[]>([])
  const [sheet, setSheet] = useState<Sheet>("")
  const [skills, setSkills] = useState<string[]>(() => loadSelected(storage()?.getItem(SKILLS_KEY)))
  /** 「新对话」的覆盖值。null = 用该项目存下来的那轮 id。 */
  const [convOverride, setConvOverride] = useState<{ pid: string; conv: string } | null>(null)
  /** 已读的对话属于哪个项目。渲染时用它挡住「切项目还没读到就显示上一个项目的对话」。 */
  const [loadedFor, setLoadedFor] = useState({ pid: "", conv: "" })
  const abortRef = useRef<AbortController | null>(null)
  /** 当前 `msgs` 属于哪个项目的哪轮对话。写盘前拿它挡住「切项目时把旧消息写进新项目」。 */
  const ownerRef = useRef<{ pid: string; conv: string }>({ pid: "", conv: "" })
  /**
   * 队列的镜像。`finally` 里要读「还有没有排队的」，而那时 `queue` 还是上一帧的闭包值。
   * 每次改队列都同步写这里，两边永远一致。
   */
  const queueRef = useRef<QueuedMsg[]>([])
  /**
   * 第几次请求。引导（steer）会让旧请求的 `finally` 与新的请求交错执行，
   * 用它区分「这一轮还是不是当前那一轮」—— 不区分的话，旧请求收尾时会把
   * 新一轮的 busy 置 false，界面就提前解禁了。
   */
  const runIdRef = useRef(0)
  /**
   * 本对话「用户产生了几条消息」的计数。读盘 effect 用它判断
   * 「我出发时的本地状态是否已经被新消息取代」—— 见那条 effect 的注释。
   * 与 `runIdRef` 分开：那个数的是**请求**，这个数的是**写进 msgs 的动作**。
   */
  const sendSeqRef = useRef(0)
  /**
   * 正在等「确认撤回」的那条消息下标。-1 = 没有。
   * 撤回会截掉它之后的一切，误点一次就是丢上下文 —— 所以先亮一条确认，
   * 而不是点了就执行（旧实现是 `onClick` 直接 `rollbackTo`）。
   */
  const [revertAsk, setRevertAsk] = useState(-1)

  const setQueueBoth = useCallback((next: QueuedMsg[]) => {
    queueRef.current = next
    setQueue(next)
  }, [])

  /**
   * 本项目「当前那轮对话」的 id —— **在 render 里算**，不靠 setState 同步。
   */
  const convId = useMemo(() => {
    if (!ws.id) return ""
    if (convOverride?.pid === ws.id) return convOverride.conv
    const s = storage()
    let id = ""
    try {
      id = s?.getItem(CONV_KEY(ws.id)) ?? ""
    } catch {
      id = ""
    }
    if (id) return id
    id = newConvId()
    try {
      s?.setItem(CONV_KEY(ws.id), id)
    } catch {
      /* 存不下 id 只是下次开新对话，不该让界面崩 */
    }
    return id
  }, [ws.id, convOverride])


  /**
   * 真正显示的对话：**只在本项目的对话已经读到之后**才给。
   *
   * `convId === ""` 是「还没有打开工作区」那一轮：`convId` 的生成会被
   * `if (!ws.id) return ""` 拦住，而 `newChat` / `switchSession` 仍会往
   * `loadedFor.conv` 写一个真实 id —— 两边永远不相等，于是消息明明在 `msgs` 里，
   * 界面却**永久空白**。这是「气泡不显示」最容易复现的一条路径
   * （没有项目时点「新对话」，之后整段对话都是空的，直到重新打开项目）。
   * 所以空 conv 不做相等比较：没有项目时本来就只有这一轮临时对话。
   */
  const shown = loadedFor.pid === ws.id && (convId === "" || loadedFor.conv === convId) ? msgs : EMPTY_MSGS

  useEffect(() => () => cancelAiLive(), [])

  /** task 4：回答时自动滚到对话最底部（流式过程中每一段都跟着滚）。 */
  useEffect(() => {
    const el = msgsRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [shown, stream, busy, question, pendingAsk])

  /**
   * 灵感库「引用」→ 输入框：`@名字 `。
   */
  useEffect(() => {
    const insert = (name: string) => {
      if (!name) return
      setInput((cur) => (cur.includes("@" + name) ? cur : (cur ? cur.trimEnd() + " " : "") + "@" + name + " "))
    }
    const off = onLibRefusal(insert)
    const pending = takePendingLibRefusal()
    if (pending) insert(pending)
    return off
  }, [])

  /**
   * 开发页切项目 → 换成本项目上次那轮对话。
   *
   * 读盘是异步的，而用户可以在它落地之前就发一句话。旧实现无条件
   * `setMsgs(磁盘内容)` —— 那句刚发出去的消息会被「文件里还没有它」覆盖掉：
   * 气泡闪一下然后整条消失，`busy` 还在转，看起来就是「对话气泡不显示」。
   * 所以读盘结果只用来**填充**，不用来**覆盖**：读到一半用户已经产生新消息
   * （`sendSeq` 变了）就跳过 setMsgs，只补 loadedFor/ownerRef（否则界面会一直空着）。
   */
  useEffect(() => {
    ownerRef.current = { pid: "", conv: "" }
    if (!ws.id || !convId) return
    const pid = ws.id
    const id = convId
    const seq = sendSeqRef.current
    let alive = true
    const settle = (next: ChatMsg[] | null) => {
      if (!alive) return
      if (sendSeqRef.current === seq) setMsgs(next ?? [])
      setLoadedFor({ pid, conv: id })
      ownerRef.current = { pid, conv: id }
    }
    void readProjectFile<unknown[]>(pid, `ai/${id}.json`)
      .then((h) => {
        // 旧存档是 `{role,text}`，新格式是 `{role,parts}` —— 迁移在读取处做，
        // 坏数据不会被写回去污染下一轮。
        settle(Array.isArray(h) ? h.map(toChatMsg).filter((m): m is ChatMsg => !!m) : [])
      })
      .catch(() => settle(null))
    return () => {
      alive = false
    }
  }, [ws.id, convId])

  // 落盘。守卫见上面那条 effect 的注释。
  useEffect(() => {
    const o = ownerRef.current
    if (!o.pid || o.pid !== ws.id || o.conv !== convId) return
    void writeProjectFile(o.pid, `ai/${o.conv}.json`, JSON.stringify(msgs)).catch(() => undefined)
    // 会话索引跟着消息走：标题取第一句用户输入，时间取「最后一次变动」。
    // 这里**不 setState**（effect 里改状态会被 lint 拦，也会多一次渲染）——
    // 列表要用的那份状态在打开菜单时现读。
    void touchIndex(o.pid, o.conv, msgs)
  }, [ws.id, convId, msgs])

  /** 读会话索引（事件驱动：打开菜单 / 删除后刷新）。 */
  const reloadSessions = async () => {
    const pid = ws.id
    if (!pid) return
    const raw = await readProjectFile<unknown>(pid, "ai/sessions.json").catch(() => null)
    setSessions(parseIndex(raw).sessions)
  }

  /** 切到另一个会话：与 `newChat` 同一条路，只是 id 是给定的。 */
  const switchSession = (id: string) => {
    const pid = ws.id
    if (!pid || id === convId) return
    try {
      storage()?.setItem(CONV_KEY(pid), id)
    } catch {
      /* 见 newChat */
    }
    setConvOverride({ pid, conv: id })
    ownerRef.current = { pid, conv: id }
    setLoadedFor({ pid, conv: id })
    setMsgs([])
    // 浮在旧对话上的「确认撤回 / 正在编辑」都按**下标**记着，换会话后下标没有意义
    setRevertAsk(-1)
    setEditIdx(-1)
    // 不清零：累计用量要一直可见（见 usage 的注释）
    setQueueBoth([])
  }

  /** 从列表里移除。**只删索引不删文件** —— 删工程文件要 Rust 的删除命令，
      而「看不见了」已经满足需求；文件留在盘上还能被恢复。 */
  const deleteSession = (id: string) => {
    const pid = ws.id
    if (!pid) return
    void (async () => {
      const raw = await readProjectFile<unknown>(pid, "ai/sessions.json").catch(() => null)
      const next = removeSession(parseIndex(raw), id)
      await writeProjectFile(pid, "ai/sessions.json", JSON.stringify(next)).catch(() => undefined)
      setSessions(next.sessions)
      if (id === convId) newChat()
    })()
  }

  // 约束选择落盘（不是项目级：用户对「什么算好界面」的偏好跨项目一致）
  useEffect(() => {
    try {
      storage()?.setItem(SKILLS_KEY, JSON.stringify(skills))
    } catch {
      /* 存不下只是下次要重选，不该让界面崩 */
    }
  }, [skills])

  /** 开新对话：换一个 conv id，清空气泡与统计（旧的那轮仍在磁盘上）。 */
  const newChat = () => {
    const pid = ws.id
    if (!pid) {
      /* 没有工作区时这一轮对话不落盘：`convId` 恒为 `""`（见它的 useMemo）。
         旧实现照样生成一个 id 写进 loadedFor，两边永远对不上 —— 之后所有
         消息都被 `shown` 挡住，面板一直空着，直到重新打开一个项目。
         这里让 loadedFor 与 convId 对齐，空对话状态就是「干净的空」。 */
      setConvOverride(null)
      ownerRef.current = { pid: "", conv: "" }
      setLoadedFor({ pid: "", conv: "" })
      setMsgs([])
      setRevertAsk(-1)
      setEditIdx(-1)
      setQueueBoth([])
      return
    }
    const id = newConvId()
    try {
      storage()?.setItem(CONV_KEY(pid), id)
    } catch {
      /* 见上 */
    }
    setConvOverride({ pid, conv: id })
    ownerRef.current = { pid, conv: id }
    setLoadedFor({ pid, conv: id })
    setMsgs([])
    setRevertAsk(-1)
    setEditIdx(-1)
    // 不清零：累计用量要一直可见（见 usage 的注释）
    setQueueBoth([])
  }

  /** AI 改画布的当前授权。查不到 = ask（fail safe，见 permission.ts）。 */
  const permWrite = resolvePermission(perm, WRITE_KEY)
  /** 待确认的 AI 设计。放 ref：它是「当前这一次」的产物，不该驱动无关重渲。 */
  const pendingDesign = useRef<DesignResult | null>(null)
  /**
   * 「待确认」那块 UI 要读 `pendingDesign` 的**有没有**，而 render 阶段不许读 ref。
   * 所以这里存一份镜像：ref 留给事件处理器用，这份布尔只喂给 JSX。
   */
  const [pendingOk, setPendingOk] = useState(false)

  const patch = useCallback((next: AiSettings) => {
    setSettings(next)
    saveAiSettings(storage(), next)
  }, [])

  useEffect(() => {
    try {
      storage()?.setItem(PERM_KEY, JSON.stringify(perm))
    } catch {
      /* 存不下权限只是下次要重设，不该让界面崩 */
    }
  }, [perm])

  useEffect(() => {
    try {
      storage()?.setItem("etd.ai2.thinking", showThinking ? "1" : "0")
    } catch {
      /* 同上 */
    }
  }, [showThinking])

  /**
   * 自动选择：关键词命中就并入本轮勾选（task 1）。
   * 只在「自动」打开时生效；命中结果**并进用户已勾的**，不替换 ——
   * 用户手工勾的是意图，自动命中的是补充，两者不该互相覆盖。
   */
  const effectiveSkills = useMemo(() => {
    if (!autoSkill) return skills
    const hit = autoSkills(input)
    return hit.length ? Array.from(new Set([...skills, ...hit])) : skills
  }, [autoSkill, skills, input])

  /** 勾选的约束文本。只在有勾选时才非空 —— 空串不进 system。 */
  const skillBrief = useMemo(() => buildSkillBrief(effectiveSkills), [effectiveSkills])

  /**
   * 上下文用量。分母是模型窗口，分子是五段之和。
   *
   *  `history` 传的是 `shown`，由 `contextUsage` 内部再 slice(-8) ——
   * 与 `buildChatMessages` 同一个上限。
   */
  const ctx = useMemo(
    () =>
      contextUsage({
        system: designSystemBrief("zh"),
        skills: skillBrief,
        doc,
        history: shown.map((m) => ({ role: m.role, content: textOf(m) })),
        input,
        model: settings.model,
      }),
    [doc, shown, input, settings.model, skillBrief],
  )

  /**
   * 真正发一次请求。`raw` 由调用方给，不读 state —— 队列/引导都要能直接传。
   * `base` 给定则取代 `shown` 作为起点（编辑重发 / 重新生成不读陈旧闭包）。
   */
  const runSend = async (raw: string, base?: ChatMsg[]) => {
    const text = raw.trim()
    if (!text) return
    // 每次都从存储重读配置：另一个窗口/一次清理可能已经把 Key 拿掉了。
    const cur = loadAiSettings(storage())
    if (!cur.apiKey) {
      setErr(t("ai2.noKey"))
      setPhase("setup")
      return
    }
    // Plan 模式等价于「只出方案」：即使权限是 allow 也不落库。
    // 「拒绝」时**不发请求**：用户已经说了不许动画布。
    if (permWrite === "deny" && mode !== "plan") {
      setErr(t("ai2.permDenied"))
      return
    }
    const myId = ++runIdRef.current
    sendSeqRef.current++
    const ac = new AbortController()
    abortRef.current = ac
    const attach = files
    const history: ChatMsg[] = [...(base ?? shown), { role: "user", parts: [{ type: "text", text }], at: nowMs() }]
    setMsgs(history)
    setFiles([])
    setBusy(true)
    setBusySince(nowMs())
    setErr("")
    setErrKind("plain")
    setErrRetry("")
    setStream([])
    /* 新一轮开始，旧的「确认撤回」指向的下标可能已经不存在（重生成 / 编辑重发
       都会截断历史）—— 不撤掉的话确认条会挂在一条别的消息下面。 */
    setRevertAsk(-1)
    const t0 = nowMs()
    /** 本轮正在累积的分片。放局部变量而不是 state：每帧 setState 只为渲染，不参与逻辑。 */
    let parts: ChatPart[] = []
    /** 问题记录的自增 id 前缀（同 id 覆盖） */
    let qNonce = 0
    /** Agent 模式才有工具与状态回调：build/plan 是纯对话，不产生任何工具/步标记 */
    const withTools = !!(ws.id && mode === "agent")
    /** pending → 终态映射表：挂起点记下输入与时刻，完成时回填 ms/input */
    const pendingAt = new Map<string, number>()
    const pendingIn = new Map<string, string>()
    /**
     * 正文的**平滑输出**。
     *
     * 网络分片不是匀速的：有的中转会攒 200ms 再一次性下发一大段，有的模型开头
     * 十几秒一个字都不给、然后突然吐半屏。直接把每个分片 setState 上去，
     * 观感就是「不动 → 蹦一大段 → 不动」。
     *
     * 所以分片先落进 `buf`，由一个 24ms 的定时器按**自适应步长**往外吐：
     * 积压越多一次吐越多（`drainStep`），既不会落后太多，也不会一帧刷一屏。
     * 请求结束前把缓冲排空，保证一个字都不丢。
     */
    const smooth = { buf: "", timer: 0 }
    const stopSmooth = () => {
      if (smooth.timer) {
        clearInterval(smooth.timer)
        smooth.timer = 0
      }
    }
    const startSmooth = () => {
      if (smooth.timer) return
      smooth.timer = window.setInterval(() => {
        if (myId !== runIdRef.current || !smooth.buf) {
          stopSmooth()
          return
        }
        const take = drainStep(smooth.buf.length)
        parts = appendText(parts, smooth.buf.slice(0, take))
        smooth.buf = smooth.buf.slice(take)
        setStream(parts)
      }, 24)
    }
    /**
     * `@path` 展开：把被引用的工程文件内容内联进这一条消息。
     * 最多 3 个、每个截 2 万字 —— 引用一多就等于把整个工程塞进上下文。
     */
    const expandAt = async (body: string) => {
      const paths = Array.from(new Set([...body.matchAll(/@([A-Za-z0-9_./-]+\.json)/g)].map((m) => m[1]))).slice(0, 3)
      if (!paths.length || !ws.id) return body
      const blocks: string[] = []
      for (const p of paths) {
        const file = await readProjectFile<string>(ws.id, p).catch(() => null)
        if (file) blocks.push('<file path="' + p + '">\n' + file.slice(0, 20000) + '\n</file>')
      }
      return blocks.length ? body + "\n\n" + blocks.join("\n") : body
    }

    // 提示词优化走「打开优化面板 → 一次模型改写」：发送时不自动套模板（见 state 注释）。
    const instruction = await expandAt(text)
    try {
      const r = await agentChat(shown.map((m) => ({ role: m.role, content: textOf(m) })), instruction, {
        settings: cur,
        doc,
        signal: ac.signal,
        screenW: active.w,
        screenH: active.h,
        locale: "zh",
        extra: [skillBrief, mode === "plan" ? PLAN_BRIEF : ""].filter(Boolean).join("\n\n") || undefined,
        attachments: attach.length ? attach : undefined,
        // Agent 模式才带工具与状态回调（spec 二.3）：build/plan 的对话里不该出现
        // 「我在读你的文件」这些卡，也不该有不可见的步标记把「思考中」顶掉。
        toolCtx: withTools
          ? {
              list: () => listProjectFiles(ws.id),
              read: (p) => readProjectFile<string>(ws.id, p),
              write: (p, text) => writeProjectFile(ws.id, p, text),
              approve: approveWrite,
              ask: (spec) =>
                askUser(spec).then((answer) => {
                  // ask_user 完成 → 落一条 Q&A 记录卡（切会话回来照样可读，spec 一.4）
                  parts = upsertQuestion(parts, {
                    type: "question",
                    id: "q" + qNonce++,
                    question: spec.question,
                    options: spec.options,
                    answer,
                  })
                  setStream(parts)
                  return answer
                }),
              permit: (tool) => resolvePermission(perm, permKeyForTool(tool)) !== "deny",
              // 跨域 HTTP 必须走 Rust（AGENTS.md 不变量 6）：websearch / webfetch 的路
              http: (u, mb) => httpFetch(u, mb),
              t,
            }
          : undefined,
        // 模刚要跑一个工具：先挂一张 pending 卡（四态状态机的起点）
        onPending: (call) => {
          if (!withTools) return
          const key = call.id || call.name
          pendingAt.set(key, nowMs())
          pendingIn.set(key, jsonShort(call.args))
          parts = upsertTool(parts, { type: "tool", id: key, tool: call.name, status: "pending", input: jsonShort(call.args) })
          setStream(parts)
        },
        // agent 循环每轮一步：步标记不渲染，只把读取工具按「这一轮」分组
        onStep: (kind, round, ms) => {
          if (!withTools) return
          parts = upsertStep(parts, kind === "start" ? { type: "step-start", round } : { type: "step-finish", round, ms })
          setStream(parts)
        },
        onTool: (call, outcome) => {
          if (!withTools) return
          const key = call.id || call.name
          const started = pendingAt.get(key)
          parts = upsertTool(parts, {
            type: "tool",
            id: key,
            tool: call.name,
            status: outcome.ok ? "completed" : "error",
            title: outcome.title,
            input: pendingIn.get(key),
            output: String(outcome?.text ?? "").slice(0, 2000),
            ...(started ? { ms: nowMs() - started } : {}),
          })
          setStream(parts)
        },
        fetchImpl: fetch,
        onDelta: (d) => {
          live.push(d, doc)
          smooth.buf += d
          startSmooth()
        },
        // 思考与正文分开累积：opencode 里它们就是两种 part，混在一起会毁掉折叠。
        // startedAt 只在**新建**思考块时写入 —— 结束后由 stampReasoning 算出「这段想了几秒」
        onReasoning: (d) => {
          parts = appendReasoning(parts, d, nowMs())
          setStream(parts)
        },
      })
      if (myId !== runIdRef.current) return
      // 对话命名：这是这个会话的第一轮，就让模型把它压成一个短标题（opencode 的做法）
      if (!shown.some((m) => m.role === "user")) void titleThis(text)
      // 排空：定时器可能还压着最后几百字
      stopSmooth()
      if (smooth.buf) {
        parts = appendText(parts, smooth.buf)
        smooth.buf = ""
      }
      live.flush(r.text, doc)
      setUsage((prev) => {
        const next = addUsage(prev, r.usage)
        saveTokenTotal(storage(), next)
        return next
      })
      // 非流式（或服务端一次性返回）时流里可能什么都没有 —— 用 r.text 兜底。
      //  判据是「有没有**正文**」而不是「有没有分片」：工具调用也会往 parts 里
      // 加一条，用 parts.length 判会让「调完工具之后的最终回答」被整个丢掉。
      const hasText = parts.some((p) => p.type === "text" && p.text.trim())
      if (!hasText && r.text) parts = appendText(parts, r.text)
      if (r.design) parts = upsertTool(parts, designToolPart(r.design, t))
      setMsgs([
        ...history,
        {
          role: "assistant",
          parts: stampReasoning(parts, nowMs() - t0, nowMs()),
          at: nowMs(),
          // 本轮总结（WorkBuddy 的回复末尾统计条）：耗时 / 工具数 / token 用量，
          // 只在结束时算一次。渲染侧（MessageParts）见 `stats` 才画统计条。
          stats: {
            ms: nowMs() - t0,
            tools: parts.filter((p) => p.type === "tool").length,
            tokensIn: r.usage?.input ?? 0,
            tokensOut: r.usage?.output ?? 0,
          },
        },
      ])
      if (r.design?.ok) {
        pendingDesign.current = r.design
        setPendingOk(true)
        if (permWrite === "allow") applyDesign("append")
        else live.settle()
      } else if (r.design) setErr(r.design.error || t("ai2.noDesign"))
    } catch (e) {
      if (myId !== runIdRef.current) return
      const x = e as { hint?: { title?: string; detail?: string; retriable?: boolean }; name?: string; message?: string }
      const aborted = x?.name === "AbortError"
      const msg = aborted ? t("ai2.stopped") : x?.hint ? x.hint.title + "：" + x.hint.detail : x?.message || String(e)
      // 排空平滑缓冲：请求抛错了，**已经到达的正文不能跟着丢**（spec 七 keep-arrived）
      stopSmooth()
      if (smooth.buf) {
        parts = appendText(parts, smooth.buf)
        smooth.buf = ""
      }
      // 到达过内容就收编成正式回复（后面不再挂错误气泡消息）；真空手而归才落错误文本。
      const arrived = parts.some((p) => (p.type === "text" || p.type === "reasoning" ? p.text.trim().length > 0 : renderable(p)))
      setErrKind(aborted ? "plain" : x?.hint?.retriable ? "net" : "plain")
      // 可重试的（网络 / 限流/ 超时）：原文留着，横幅上有一颗重试按钮
      setErrRetry(aborted ? "" : text)
      setErr(msg)
      if (arrived) setMsgs([...history, { role: "assistant", parts: stampReasoning(parts, nowMs() - t0), at: nowMs() }])
      else setMsgs([...history, { role: "assistant", parts: [{ type: "text", text: "⚠ " + msg }], at: nowMs() }])
    } finally {
      // 只有「还是当前这一轮」才收尾：引导会让旧请求的 finally 落在新请求之后。
      if (myId === runIdRef.current) {
        setBusy(false)
        setStream(null)
        abortRef.current = null
        // 队列：本轮结束后自动发下一条。空队列就什么都不做。
        const pending = queueRef.current
        if (pending.length) {
          const { first, rest } = takeFirst(pending)
          setQueueBoth(rest)
          if (first) {
            setInput(first.text)
            void runSend(first.text)
          }
        }
      }
    }
  }

  /**
   * 读入选中的文件。
   *
   * 上限 4 个 / 每个 512KB / 文本截到 2 万字：这些数字不是拍脑袋 ——
   * 附件会整段进 prompt，一次塞 10 个 1MB 的文件就是直接把上下文顶满，
   * 而用户看到的只是「发送失败」。
   */
  const pickFiles = async (list: FileList | null) => {
    if (!list || !list.length) return
    const out: ChatAttachment[] = []
    for (const f of Array.from(list).slice(0, 4)) {
      if (f.size > 512 * 1024) continue
      if (f.type.startsWith("image/")) {
        out.push({ name: f.name, mime: f.type, dataUrl: await readDataUrlOf(f) })
      } else {
        const text = await f.text()
        out.push({ name: f.name, mime: f.type || "text/plain", text: text.slice(0, 20000) })
      }
    }
    if (out.length) setFiles((cur) => [...cur, ...out].slice(0, 4))
  }

  /** 发送键 / 回车。忙时不是禁用，而是入队（见 queue.ts 的决策表）。 */
  /**
   * 斜杠命令。返回 true = 已当作命令处理（不要再发请求）。
   *
   * `/api/v1 是什么` 这种正常提问不会被吞：`parseCommand` 只认白名单里的命令名。
   */
  const runCommand = (text: string): boolean => {
    const cmd = parseCommand(text)
    if (!cmd) return false
    const setModeAndStore = (m: "build" | "plan" | "agent") => {
      setMode(m)
      try {
        localStorage.setItem("etd.ai2.mode", m)
      } catch {
        /* 存不下只是下次回到 build */
      }
    }
    const handle: Record<CommandName, () => void> = {
      new: () => newChat(),
      clear: () => {
        setMsgs([])
        // 不清零：累计用量要一直可见（见 usage 的注释）
      },
      model: () => {
        if (cmd.arg) patch({ ...settings, model: cmd.arg })
        else setMsgs((cur) => [...cur, noteMsg(t("ai2.cmd.modelUsage"))])
      },
      plan: () => setModeAndStore("plan"),
      build: () => setModeAndStore("build"),
      agent: () => setModeAndStore("agent"),
      compact: () => void compactNow(),
      help: () => setMsgs((cur) => [...cur, noteMsg(t("ai2.cmd.help"))]),
    }
    handle[cmd.name]()
    return true
  }

  /**
   * 压缩上下文：让模型把这段对话压成要点，然后用一条消息替换全部历史。
   *
   * 为什么真的调一次模型而不是本地截断：本地截断会丢掉「为什么这么定」，
   * 而那恰恰是后面继续对话时最贵的部分。这条命令是用户显式要的，花一次调用值得。
   */
  const compactNow = async () => {
    if (busy || !shown.length) return
    const transcript = shown
      .map((m) => (m.role === "user" ? "用户：" : "助手：") + textOf(m))
      .join("\n\n")
      .slice(-12000)
    setBusy(true)
    setBusySince(nowMs())
    try {
      const r = await chatOnce([], compactPrompt(transcript), {
        // 与 runSend 同一条：每次从存储重读，避免拿一个过期的 Key
        settings: loadAiSettings(storage()),
        doc,
        locale: "zh",
        fetchImpl: fetch,
        extra: undefined,
      })
      setMsgs([noteMsg(t("ai2.cmd.compacted", { n: shown.length })), { role: "user", parts: [{ type: "text", text: r.text }], at: nowMs() }])
      setUsage((prev) => {
        const next = addUsage(prev, r.usage)
        saveTokenTotal(storage(), next)
        return next
      })
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const send = () => {
    const text = input.trim()
    if (!text) return
    if (text.startsWith("/") && runCommand(text)) {
      setInput("")
      return
    }
    if (busy) {
      setQueueBoth(enqueue(queueRef.current, text))
      setInput("")
      return
    }
    setInput("")
    void runSend(text)
  }

  /**
   * 给当前会话起名。模型不可用/失败就回落成「第一句截断」——
   * 命名是锦上添花，不能因为它失败就让用户看不到标题。
   */
  const titleThis = async (firstText: string) => {
    const pid = ws.id
    if (!pid) return
    const fallback = titleOf([{ role: "user", parts: [{ type: "text", text: firstText }] }])
    let title = fallback
    try {
      title = (await nameConversation(firstText, { settings: loadAiSettings(storage()), doc, locale: "zh", fetchImpl: fetch })) || fallback
    } catch {
      /* 回落 */
    }
    try {
      const raw = await readProjectFile<unknown>(pid, "ai/sessions.json")
      const next = renameSession(parseIndex(raw), convId, title)
      await writeProjectFile(pid, "ai/sessions.json", JSON.stringify(next))
    } catch {
      /* 索引写不进只是列表里显示回落标题 */
    }
  }

  /** 引导：打断当前请求，立刻用这句话重发。 */
  const steer = () => {
    const text = input.trim()
    if (!text) return
    abortRef.current?.abort()
    abortRef.current = null
    cancelAiLive()
    setInput("")
    void runSend(text)
  }

  /**
   * 把 AI 的设计落进用户的 doc。
   *
   *  `begin()` 不可省（AGENTS.md 不变量 5）。`snapshot(..., true)` 是**命名快照**，
   * 不进撤销栈 —— 两者语义不同，这里两个都要。
   */
  const commitDesign = (design: AiDesign, mode: "append" | "replace-active", label: string) => {
    const out = applyDesignToDoc(design, doc, mode)
    begin(label)
    snapshot(t("ai2.beforeApply"), true)
    commit(out.doc)
    live.clear()
    return out
  }

  const applyDesign = (mode: "append" | "replace-active") => {
    const design = pendingDesign.current
    if (!design?.ok) return
    const out = commitDesign(design.design, mode, "ai2-apply")
    pendingDesign.current = null
    setPendingOk(false)
    setMsgs((cur) => [
      ...cur,
      noteMsg(t("ai2.applied", { n: out.addedPages })),
      // 成果卡（deliverable card）：item 一枚「在画布打开」—— 从画布切回来时，
      // 它就是「这一轮做了什么」的锚点（spec 五）。
      {
        role: "assistant",
        parts: [
          {
            type: "ui",
            id: "art" + nowMs(),
            hook: "artifact",
            title: t("ai2.artifact"),
            payload: JSON.stringify(design.design.screens.map((s) => ({ name: s.name }))),
          },
        ],
        at: nowMs(),
      },
    ])
    // 构建完成 → 让 Palette 把用户带回画布。否则「AI 说建好了」而屏幕上还是聊天界面，
    // 用户完全看不到结果（这正是「没有实际构建且没有显示」的那一半）。
    emitBuildApplied()
  }

  /** 重新生成：回到**上一条用户消息**再发一次（发的是显示中的那句问法）。 */
  const regen = (i: number) => {
    if (busy) return
    let j = -1
    for (let k = i - 1; k >= 0; k--) {
      if (shown[k].role === "user") {
        j = k
        break
      }
    }
    if (j < 0) return
    const text = userText(shown[j])
    const base = rollbackTo(shown, j)
    setMsgs(base)
    void runSend(text, base)
  }

  /** 保存用户消息的编辑：追加一个问法、截掉回答，用**新问法**重发（spec 八）。 */
  const saveEdit = (i: number) => {
    const next = editVal.trim()
    if (!next || !shown[i] || shown[i].role !== "user") {
      setEditIdx(-1)
      return
    }
    const m = shown[i]
    // variants = 所有问过的句子（[0] 永远是最初原话），variant 指向当前显示的那句；
    // 编辑总是**追加**，不留分支树（spec 说过：只保留最新回答）。
    const list = m.variants && m.variants.length ? m.variants : [userText(m)]
    const curIdx = m.variant === undefined ? 0 : Math.min(m.variant, list.length - 1)
    const pushed = list[curIdx] !== next
    const variants = pushed ? [...list, next] : list
    const variant = pushed ? variants.length - 1 : curIdx
    const edited: ChatMsg = {
      ...m,
      parts: [{ type: "text", text: next }],
      variants: variants.length > 1 ? variants : undefined,
      variant: variant > 0 ? variant : undefined,
      at: m.at,
    }
    const base = [...shown.slice(0, i), edited]
    setMsgs(base)
    setEditIdx(-1)
    setEditVal("")
    void runSend(next, base)
  }

  /** 在历史问法之间切换（variants 开关器）：只换显示，不重跑。 */
  const pickVariant = (i: number, v: number) => {
    setMsgs((cur) => {
      const m = cur[i]
      if (!m?.variants || m.variants[v] === undefined) return cur
      const next: ChatMsg = { ...m, parts: [{ type: "text", text: m.variants[v] }], variant: v, at: m.at }
      return [...cur.slice(0, i), next, ...cur.slice(i + 1)]
    })
  }

  const stop = () => {
    // 让这一轮的 finally 变成「过期的」，否则它会把 busy 关掉并去发队列。
    runIdRef.current++
    abortRef.current?.abort()
    abortRef.current = null
    cancelAiLive()
    setBusy(false)
  }

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return
    // Shift+Enter = 换行（沿用 textarea 的默认行为），其余一律走决策表
    if (e.shiftKey && !e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    const action = sendAction({ busy, hasText: !!input.trim(), altKey: e.altKey || e.metaKey })
    if (action === "steer") steer()
    else if (action === "queue" || action === "send") send()
  }

  /**
   * 对话标题：opencode 会为会话自动起名，这里用**第一句用户输入**代替 ——
   * 它一定是用户自己写的，比任何自动摘要都容易认。没有消息时是「新对话」。
   */
  const chatTitle = useMemo(() => {
    const first = shown.find((m) => m.role === "user")
    const raw = first ? textOf(first).replace(/\s+/g, " ").trim() : ""
    if (!raw) return t("ai2.newChat")
    return raw.length > 28 ? raw.slice(0, 28) + "…" : raw
  }, [shown, t])

  /** 输入末尾的 `@…`（决定要不要弹文件列表）。 */
  const atQuery = useMemo(() => {
    const m = /@([^\s@]*)$/.exec(input)
    return m ? m[1] : null
  }, [input])

  const sheetTitle =
    sheet === "clone" ? t("clone.title") : sheet === "audit" ? t("audit.title") : sheet === "skills" ? t("skill.title") : t("opt.title")

  return (
    <div className="etd-ai2" data-testid="ai2">
      <div className={"etd-ai2-stage" + (phase === "setup" ? " setup" : " chat")} data-phase={phase}>
        {phase === "setup" && (
          <ConfigCard settings={settings} onChange={patch} onDone={() => setPhase("chat")} t={t} />
        )}

        {phase === "chat" && (
          <div className="etd-ai2-chat" data-testid="ai2-chat">
            <header className="etd-ai2-head">
              {/* 标题 = **这次对话的名字**（取第一句用户输入），不是模型名。
                  opencode 的头部就是这个：标题在左、工程/分享在右；模型在输入框那一行。 */}
              <span className="etd-ai2-head-title" title={chatTitle} data-testid="ai2-title">
                {chatTitle}
              </span>
              <SessionMenu
                sessions={sessions}
                currentId={convId}
                onOpen={() => void reloadSessions()}
                onPick={switchSession}
                onNew={newChat}
                onDelete={deleteSession}
                t={t}
              />
              <button
                type="button"
                className="etd-ai2-icon etd-ai2-head-cfg"
                onClick={() => setPhase("setup")}
                title={t("ai2.model")}
                aria-label={t("ai2.model")}
                data-testid="ai2-reconfig"
              >
                {CfgIcon ? <CfgIcon size={14} /> : null}
              </button>
              {/* 工作区绑定：开发页切项目，这里跟着换 */}
              <span className={"etd-ai2-ws" + (ws.id ? " on" : "")} data-testid="ai2-workspace">
                {ws.id ? ws.name : t("ai2.wsUnbound")}
              </span>
              <button type="button" className="etd-ai2-newchat" onClick={newChat} data-testid="ai2-newchat">
                {t("ai2.newChat")}
              </button>
            </header>

            {sheet ? (
              <AiSheet
                title={sheetTitle}
                hint={sheet === "clone" ? t("clone.hint") : sheet === "audit" ? t("audit.hint") : sheet === "skills" ? t("skill.hint") : t("opt.hint")}
                t={t}
                onClose={() => setSheet("")}
                testId={"ai2-sheet-" + sheet}
              >
                {sheet === "clone" && (
                  <ClonePanel
                    t={t}
                    settings={settings}
                    doc={doc}
                    screenW={active.w}
                    screenH={active.h}
                    onApply={(design, mode) => {
                      const out = commitDesign(design.design, mode, "ai2-clone")
                      setMsgs((cur) => [...cur, noteMsg(t("clone.applied", { n: out.addedPages }))])
                      setSheet("")
                    }}
                  />
                )}
                {sheet === "audit" && (
                  <AuditPanel
                    doc={doc}
                    t={t}
                    onApply={(next: Doc, changed: number) => {
                      if (!changed) return
                      begin("ai2-audit")
                      snapshot(t("audit.snapshot"), true)
                      commit(next)
                      setMsgs((cur) => [...cur, noteMsg(t("audit.applied", { n: changed }))])
                      setSheet("")
                    }}
                  />
                )}
                {sheet === "skills" && (
                  <SkillPicker
                    selected={effectiveSkills}
                    onChange={setSkills}
                    auto={autoSkill}
                    onAuto={(next) => {
                      setAutoSkill(next)
                      setAutoSkills(next)
                    }}
                    autoHit={autoSkills(input)}
                    t={t}
                  />
                )}
                {sheet === "optimize" && (
                  <OptimizePanel
                    text={input}
                    t={t}
                    settings={settings}
                    doc={doc}
                    onApply={(next) => {
                      setInput(next)
                      setSheet("")
                    }}
                  />
                )}
              </AiSheet>
            ) : (
              <>
                <div className="etd-ai2-msgs" data-testid="ai2-msgs" ref={msgsRef}>
                  {!shown.length && <div className="etd-ai2-empty">{t("ai2.empty")}</div>}
                  {shown.map((m, i) => (
                    <div key={i} className={"etd-ai2-turn " + m.role}>
                      <div className={"etd-ai2-msg " + m.role}>
                        {m.role === "assistant" ? (
                          /* 一条什么也渲染不出来的助手消息（只有步标记 / 只有被隐藏的
                             ask_user 工具 / 空文本）以前会留下一个 0 高度的气泡：
                             看起来就是「这条回答没了」，但悬停的位置还在。
                             现在显式说一句，而不是画一个空气泡。 */
                          hasVisible(m) ? (
                            <MessageParts msg={m} t={t} showThinking={showThinking} />
                          ) : (
                            <div className="etd-ai2-void" data-testid="ai2-void">
                              {t("ai2.noContent")}
                            </div>
                          )
                        ) : editIdx === i ? (
                          <div className="etd-ai2-edit">
                            <textarea
                              autoFocus
                              rows={2}
                              value={editVal}
                              onChange={(e) => setEditVal(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault()
                                  saveEdit(i)
                                }
                              }}
                              data-testid="ai2-edit-input"
                            />
                            <div className="etd-ai2-acts on">
                              <button type="button" onClick={() => saveEdit(i)} data-testid="ai2-edit-save" title={t("ai2.editMsg")}>
                                ✓
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditIdx(-1)
                                  setEditVal("")
                                }}
                                data-testid="ai2-edit-cancel"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="etd-ai2-text">{userText(m)}</div>
                        )}
                      </div>
                      {/* 动作条：消息**外面**的下面、靠右（WorkBuddy 的
                          `_userMessageToolbar` 就是 top:100%; right:0）。
                          用绝对定位是刻意的 —— 它不该给每一轮对话留 20px 空行；
                          平时 opacity:0 且 pointer-events:none，hover 这条消息
                          或者键盘 tab 进来（:focus-within）才出现。 */}
                      {editIdx === i ? null : m.role === "assistant" ? (
                        revertAsk === i ? (
                          <div
                            className="etd-ai2-revert"
                            role="group"
                            aria-label={t("ai2.revertMsg")}
                            data-testid={"ai2-revert-confirm-" + i}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") setRevertAsk(-1)
                            }}
                          >
                            <span className="etd-ai2-revert-q">{t("ai2.revertAsk")}</span>
                            <button
                              type="button"
                              className="etd-ai2-revert-btn etd-ai2-revert-ok"
                              onClick={() => {
                                setMsgs((cur) => rollbackTo(cur, i))
                                setRevertAsk(-1)
                              }}
                              data-testid={"ai2-revert-ok-" + i}
                            >
                              {t("ai2.revertOk")}
                            </button>
                            <button
                              type="button"
                              className="etd-ai2-revert-btn"
                              onClick={() => setRevertAsk(-1)}
                              data-testid={"ai2-revert-cancel-" + i}
                            >
                              {t("app.cancel")}
                            </button>
                          </div>
                        ) : (
                          <div className="etd-ai2-acts">
                            <button
                              type="button"
                              onClick={() => {
                                void writeClipboard(textOf(m))
                                toast.show(t("ai2.copied"), "ok", 1400)
                              }}
                              title={t("ai2.copyMsg")}
                              aria-label={t("ai2.copyMsg")}
                              data-testid={"ai2-copy-" + i}
                            >
                              {CopyIcon ? <CopyIcon size={14} /> : null}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRevertAsk(i)}
                              /* 正在生成时不许撤回：这一轮的 `history` 还攥在 runSend 的闭包里，
                                 截断之后它会把回答重新接回去 —— 用户会看到「撤销了又冒出来」。 */
                              disabled={busy}
                              title={t("ai2.revertMsg")}
                              aria-label={t("ai2.revertMsg")}
                              data-testid={"ai2-revert-" + i}
                            >
                              {RevertIcon ? <RevertIcon size={14} /> : "↺"}
                            </button>
                            <button
                              type="button"
                              onClick={() => regen(i)}
                              disabled={busy}
                              title={t("ai2.regen")}
                              aria-label={t("ai2.regen")}
                              data-testid={"ai2-regen-" + i}
                            >
                              {RefreshIcon ? <RefreshIcon size={14} /> : "↻"}
                            </button>
                          </div>
                        )
                      ) : (
                        /* 用户的提问也有两条：复制（把这句原话拿走）/ 编辑重发。
                           以前只有气泡内侧一枚绝对定位的 ✎，压在最后一行文字上，
                           而且和助手的动作条长得完全不一样。 */
                        <div className="etd-ai2-acts">
                          {/* 问法开关：同一条消息改过的所有问法，「‹ 2/3 ›」逐个翻。
                              放进动作条而不是浮在正文右下角 —— 那里会压住最后一行字。 */}
                          {m.variants && m.variants.length > 1 ? (
                            <span className="etd-ai2-variants">
                              <button
                                type="button"
                                onClick={() => pickVariant(i, ((m.variant ?? 0) + m.variants!.length - 1) % m.variants!.length)}
                                aria-label={t("ai2.variants")}
                                title={t("ai2.variants")}
                                data-testid="ai2-variant-prev"
                              >
                                ‹
                              </button>
                              <b>{(m.variant ?? 0) + 1}/{m.variants.length}</b>
                              <button
                                type="button"
                                onClick={() => pickVariant(i, ((m.variant ?? 0) + 1) % m.variants!.length)}
                                aria-label={t("ai2.variants")}
                                title={t("ai2.variants")}
                                data-testid="ai2-variant-next"
                              >
                                ›
                              </button>
                            </span>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => {
                              void writeClipboard(userText(m))
                              toast.show(t("ai2.copied"), "ok", 1400)
                            }}
                            title={t("ai2.copyAsk")}
                            aria-label={t("ai2.copyAsk")}
                            data-testid={"ai2-copy-" + i}
                          >
                            {CopyIcon ? <CopyIcon size={14} /> : null}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditIdx(i)
                              setEditVal(userText(m))
                            }}
                            title={t("ai2.editMsg")}
                            aria-label={t("ai2.editMsg")}
                            data-testid="ai2-edit"
                          >
                            {EditIcon ? <EditIcon size={14} /> : "✎"}
                          </button>
                        </div>
                      )}
                      {/* 本轮总结（WorkBuddy）：渲染在气泡**外面**的下面 ——
                          它总结的是「用户消息 + 回复」这一整轮，与两个气泡平级，
                          不该被关在助手气泡里。只对带 stats 的新消息出现。 */}
                      {m.role === "assistant" && m.stats ? (
                        <TurnSummary stats={m.stats} t={t} />
                      ) : null}
                    </div>
                  ))}
                  {/* 正在流的那一轮：思考与正文都按分片渲染，和最终气泡是同一套组件 ——
                      否则「流的时候一个样、结束后另一个样」，用户会以为内容被换了 */}
                  {busy && (
                    <div className="etd-ai2-msg assistant ai2-live">
                      {stream && stream.length ? (
                        <MessageParts msg={{ role: "assistant", parts: stream }} t={t} streaming showThinking={showThinking} />
                      ) : (
                        <ThinkingRow t={t} since={busySince} />
                      )}
                    </div>
                  )}
                </div>

                {err && (
                  <div className={"etd-ai2-err" + (errKind === "net" ? " net" : "")} data-kind={errKind} role="alert" data-testid="ai2-err">
                    <span className="etd-ai2-err-i" aria-hidden="true" />
                    <span>{err}</span>
                    {errRetry ? (
                      <button
                        type="button"
                        className="etd-ai2-err-retry"
                        onClick={() => {
                          const t2 = errRetry
                          setErr("")
                          setErrRetry("")
                          void runSend(t2)
                        }}
                        data-testid="ai2-err-retry"
                      >
                        {t("ai2.err.retry")}
                      </button>
                    ) : null}
                  </div>
                )}

                {/* task 3：AI 的提问。选项卡 + 「其他」自由输入，不允许退化成纯文本。 */}
                {question && (
                  <div className="etd-ai2-ask-q" role="group" aria-label={t("ai2.ask.title")} data-testid="ai2-question">
                    <div className="etd-ai2-ask-q-t">
                      <span className="etd-ai2-ask-q-i" aria-hidden="true">
                        ?
                      </span>
                      {question.question}
                    </div>
                    <div className="etd-ai2-ask-q-opts">
                      {question.options.map((o) => (
                        <button
                          key={o}
                          type="button"
                          onClick={() => answerQuestion(question.multiple ? o : o)}
                          data-testid={"ai2-question-opt-" + o}
                        >
                          {o}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="etd-ai2-ask-q-other"
                        onClick={() => setOtherOpen(true)}
                        data-testid="ai2-question-other"
                      >
                        {t("ai2.ask.other")}
                      </button>
                    </div>
                    {otherOpen && (
                      <div className="etd-ai2-ask-q-free">
                        <textarea
                          autoFocus
                          rows={2}
                          value={otherText}
                          onChange={(e) => setOtherText(e.target.value)}
                          placeholder={t("ai2.ask.otherPh")}
                        />
                        {/*  不能用底部那颗发送键：请求还在飞（busy），点它会变成「入队」。
                            提问卡要能独立提交，所以这里是它自己的按钮。 */}
                        <button
                          type="button"
                          className="etd-ai2-apply"
                          onClick={() => answerQuestion(otherText.trim() || t("ai2.ask.other"))}
                          data-testid="ai2-question-submit"
                        >
                          {t("ai2.send")}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 待确认：只在「询问」档出现。「允许」已自动落库，「拒绝」根本不发请求。 */}
                {live.phase === "confirm" && pendingOk && (
                  <div className="etd-ai2-confirm" role="group" aria-label={t("ai2.confirmLabel")} data-testid="ai2-confirm">
                    <div className="etd-ai2-confirm-q">{t("ai2.confirmAsk")}</div>
                    <div className="etd-ai2-confirm-acts">
                      <button type="button" className="etd-ai2-apply" onClick={() => applyDesign("append")} data-testid="ai2-apply">
                        {t("ai2.apply")}
                      </button>
                      <button type="button" className="etd-ai2-replace" onClick={() => applyDesign("replace-active")}>
                        {t("ai2.replace")}
                      </button>
                      <button
                        type="button"
                        className="etd-ai2-reject"
                        onClick={() => {
                          pendingDesign.current = null
                          setPendingOk(false)
                          live.cancel()
                          setMsgs((cur) => [...cur, noteMsg(t("ai2.rejected"))])
                        }}
                        data-testid="ai2-reject"
                      >
                        {t("ai2.reject")}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            <QueueChips
              items={queue}
              t={t}
              onEdit={(id) => {
                const m = queue.find((x) => x.id === id)
                if (!m) return
                setInput(m.text)
                setQueueBoth(removeQueued(queue, id))
              }}
              onRemove={(id) => setQueueBoth(removeQueued(queue, id))}
            />

            <div className="etd-ai2-composer">
              {/* 附件条：显示在输入框上方，发出去就清空（它们已经进了这一轮的消息） */}
              {files.length > 0 && (
                <div className="etd-ai2-files" data-testid="ai2-files">
                  {files.map((f, i) => (
                    <span className="etd-ai2-file" key={f.name + i} title={f.name}>
                      <b>{f.name}</b>
                      <button
                        type="button"
                        onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))}
                        aria-label={t("ai2.removeFile")}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {/* 写操作确认：工具会停在这里等一个「允许 / 拒绝」 */}
              {pendingAsk && (
                <div className="etd-ai2-ask" role="alertdialog" aria-label={t("ai2.tool.ask")} data-testid="ai2-ask">
                  {/* 审批行：WorkBuddy 的 `cb-task-tool-item-header` 是
                      「标题在左、审批图标在右」两端对齐（`cb-task-approval-buttons`
                      的 ✓ / ✕，14px、次级色、hover 变主色）。ETD 多一档「始终允许」，
                      保留成文字按钮 —— 那是 ETD 特有的第三态，不是 WorkBuddy 的形状。 */}
                  <div className="etd-ai2-ask-t">
                    <span>{t("ai2.tool.ask")}</span>
                    <div className="etd-ai2-ask-a">
                      <button
                        type="button"
                        className="etd-ai2-ask-ic"
                        onClick={() => answerAsk("deny")}
                        title={t("ai2.tool.deny")}
                        aria-label={t("ai2.tool.deny")}
                        data-testid="ai2-ask-deny"
                      >
                        {RejectIcon ? <RejectIcon size={14} /> : <span aria-hidden="true">✕</span>}
                      </button>
                      <button
                        type="button"
                        className="etd-ai2-ask-ic"
                        onClick={() => answerAsk("once")}
                        title={t("ai2.tool.allowOnce")}
                        aria-label={t("ai2.tool.allowOnce")}
                        data-testid="ai2-ask-once"
                      >
                        {AcceptIcon ? <AcceptIcon size={14} /> : <span aria-hidden="true">✓</span>}
                      </button>
                      {/* Codex 式三态：允许一次 / 本会话始终允许。
                          「始终允许」写进 `alwaysAllow`，同一目标后续不再打断。 */}
                      <button type="button" onClick={() => answerAsk("always")} data-testid="ai2-ask-allow">
                        {t("ai2.tool.allowAlways")}
                      </button>
                    </div>
                  </div>
                  <pre className="etd-ai2-ask-d">{pendingAsk}</pre>
                </div>
              )}

              {/* `@` 引用：列出工程里可读的文件（与工具同一份白名单） */}
              {atQuery !== null && fileList.length > 0 && (
                <div className="etd-ai2-cmds" role="listbox" aria-label={t("ai2.at.title")}>
                  {fileList
                    .filter((f) => f.path.toLowerCase().includes(atQuery.toLowerCase()))
                    .slice(0, 6)
                    .map((f) => (
                      <button
                        key={f.path}
                        type="button"
                        role="option"
                        className="etd-ai2-cmd"
                        onMouseDown={(e) => {
                          e.preventDefault()
                          setInput((cur) => cur.replace(/@[^\s@]*$/, "@" + f.path + " "))
                        }}
                      >
                        @{f.path}
                      </button>
                    ))}
                </div>
              )}

              {/* 输入 `/` 时列出可用命令（opencode 的斜杠提示）。点一条直接补全 */}
              {input.startsWith("/") && !input.includes(" ") && (
                <div className="etd-ai2-cmds" role="listbox" aria-label={t("ai2.cmd.title")}>
                  {COMMAND_HINTS.filter((c) => c.name.startsWith(input.slice(1).toLowerCase())).map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      role="option"
                      className="etd-ai2-cmd"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        setInput(c.label.includes("<") ? c.label.split(" ")[0] + " " : c.label)
                      }}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
              <textarea
                className="etd-ai2-input"
                rows={2}
                value={input}
                placeholder={busy ? t("ai2.placeholderBusy") : t("ai2.placeholder")}
                onChange={(e) => {
                  setInput(e.target.value)
                  if (e.target.value.includes("@")) loadFiles()
                }}
                onKeyDown={onKey}
                data-testid="ai2-input"
              />
              <input
                ref={fileRef}
                type="file"
                multiple
                hidden
                onChange={(e) => {
                  void pickFiles(e.target.files)
                  // 清空 value：同一个文件再选一次也要能触发 change
                  e.currentTarget.value = ""
                }}
                data-testid="ai2-file-input"
              />
              {/* 一行，顺序对齐 opencode：+ → 构建模式 → 模型 → …… → 润色 → 上下文 → 发送 */}
              <div className="etd-ai2-composer-row">
                <AiToolsMenu
                  t={t}
                  skillCount={skills.length}
                  onPick={(id) => setSheet(id)}
                  onUpload={() => fileRef.current?.click()}
                />
                <PermissionMenu entries={perm} onChange={setPerm} t={t} />
                {/* 思考开关：关掉=整块隐藏（不是折叠），重开应用保持上次的选择 */}
                <button
                  type="button"
                  className={"etd-ai2-icon" + (showThinking ? " on" : "")}
                  onClick={() => setShowThinking((v) => !v)}
                  title={t("ai2.showThinking")}
                  aria-label={t("ai2.showThinking")}
                  aria-pressed={showThinking}
                  data-testid="ai2-thinking-toggle"
                >
                  {EyeIcon ? <EyeIcon size={14} /> : <span aria-hidden="true">👁</span>}
                </button>
                {/* Build / Plan / Agent 三态循环（opencode）。plan 状态虚线边框 =
                    「现在不会动画布」必须看得出来；agent 图标点亮=带工具循环 */}
                <button
                  type="button"
                  className={"etd-ai2-mode" + (mode === "plan" ? " is-plan" : "") + (mode === "agent" ? " is-agent" : "")}
                  onClick={() => {
                    const next: "build" | "plan" | "agent" = mode === "build" ? "plan" : mode === "plan" ? "agent" : "build"
                    setMode(next)
                    try {
                      localStorage.setItem("etd.ai2.mode", next)
                    } catch {
                      /* 见 state 初始化 */
                    }
                  }}
                  title={t("ai2.modeHint")}
                  data-mode={mode}
                  data-testid="ai2-mode"
                >
                  {t("ai2.mode." + mode)}
                </button>
                <ModelPicker settings={settings} onPick={(next) => patch({ ...settings, ...next })} t={t} />
                <span className="etd-ai2-grow" aria-hidden="true" />
                {/* 提示词优化：图标与左侧栏「动效」同款（sparkles），贴在发送键左边。
                    点击打开优化面板（一次模型改写，WorkBuddy 逻辑），不再切换「发送前自动改写」。 */}
                <button
                  type="button"
                  className={"etd-ai2-icon" + (sheet === "optimize" ? " on" : "")}
                  onClick={() => setSheet("optimize")}
                  title={t("ai2.optimizeHint")}
                  aria-label={t("ai2.optimize")}
                  aria-pressed={sheet === "optimize"}
                  data-testid="ai2-optimize"
                >
                  {Sparkles ? <Sparkles size={15} /> : <span aria-hidden="true">✳</span>}
                </button>
                <ContextRing usage={ctx} t={t} />
                <button
                  type="button"
                  className="etd-ai2-send"
                  disabled={!input.trim() && !files.length}
                  onClick={send}
                  title={busy ? t("ai2.queue") : t("ai2.send")}
                  aria-label={busy ? t("ai2.queue") : t("ai2.send")}
                  data-testid="ai2-send"
                >
                  {busy ? (
                    QueueIcon ? (
                      <QueueIcon size={13} />
                    ) : (
                      <span aria-hidden="true">＋</span>
                    )
                  ) : SendIcon ? (
                    <SendIcon size={13} />
                  ) : (
                    <span aria-hidden="true">↑</span>
                  )}
                </button>
                {busy && (
                  <button type="button" className="etd-ai2-stop" onClick={stop}>
                    {t("ai2.stop")}
                  </button>
                )}
              </div>
            </div>

            {/* token 统计在对话最下面 */}
            <TokenStats
                  usage={usage}
                  model={settings.model}
                  t={t}
                  onReset={() => {
                    const zero = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 }
                    saveTokenTotal(storage(), zero)
                    setUsage(zero)
                  }}
                />
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * 更新会话索引（标题 / 时间）。**只写盘，不改状态** —— 见落盘 effect 的注释。
 * 任何失败都吞掉：索引坏了最多是列表少一行，对话本身不受影响。
 */
async function touchIndex(pid: string, conv: string, msgs: ChatMsg[]) {
  try {
    const raw = await readProjectFile<unknown>(pid, "ai/sessions.json")
    const now = Date.now()
    const next = upsertSession(parseIndex(raw), {
      id: conv,
      title: titleOf(msgs),
      createdAt: now,
      updatedAt: now,
    })
    await writeProjectFile(pid, "ai/sessions.json", JSON.stringify(next))
  } catch {
    /* 见上 */
  }
}

/**
 * 当前时间。
 *
 * 单独包一层而不是直接写 `Date.now()`：`runSend` 定义在组件体内，
 * React Compiler 的纯度规则会把「组件体内出现的 impure 调用」判为可能在渲染期执行。
 * 把 impure 调用挪到模块作用域，规则和阅读都更清楚。
 */
function nowMs(): number {
  return Date.now()
}

/** 折叠输入：JSON 截到 300 字 —— 卡片展开区是人读的摘要，不是日志。 */
function jsonShort(v: unknown): string {
  let s = ""
  try {
    s = JSON.stringify(v) ?? ""
  } catch {
    return ""
  }
  s = s.replace(/\n/g, " ").trim()
  return s.length > 300 ? s.slice(0, 300) + "…" : s
}

/** File → data URL。图片走这条路（`f.text()` 对二进制没有意义）。 */
function readDataUrlOf(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result || ""))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(file)
  })
}

/**
 * 「正在思考」—— WorkBuddy 的 `cb-exploration-status`：
 * 一个 6px 脉冲圆点 + 一句状态 + 已用时间。
 *
 * 为什么用脉冲点而不是转圈齿轮：WorkBuddy 这一行表达的是「这里正在发生什么」，
 * 不是「这里有个加载器」—— 脉冲像心跳，转圈像等进度条，语义不同。
 * 计时器只在这块**可见时**跑（组件随 busy 挂载/卸载），不给空闲面板留常驻 interval。
 */
function ThinkingRow({ t, since }: { t: Translator; since: number }) {
  const [now, setNow] = useState(() => nowMs())
  useEffect(() => {
    const id = window.setInterval(() => setNow(nowMs()), 500)
    return () => clearInterval(id)
  }, [])
  const secs = since ? Math.max(0, Math.round((now - since) / 1000)) : 0
  return (
    <div className="etd-ai2-think-row" data-testid="ai2-thinking" role="status">
      <span className="etd-ai2-pulse" aria-hidden="true" />
      <span className="etd-ai2-shining">{t("ai2.thinking")}</span>
      {secs > 0 ? <span className="etd-ai2-think-ms">{secs}s</span> : null}
    </div>
  )
}

/** 一条纯文本助手消息（应用结果 / 拒绝提示）。 */
function noteMsg(text: string): ChatMsg {
  return { role: "assistant", parts: [{ type: "text", text }], at: nowMs() }
}

/**
 * 把一次设计生成包成一条工具调用记录（opencode 的 tool part）。
 *
 * 为什么值得单独一条：模型说了什么（text）和它**做了什么**（tool）是两件事。
 * 把「生成 3 屏 / 24 个组件」混进正文，用户回看时无法区分「它说要改」和「它改了」。
 */
function designToolPart(r: DesignResult, t: Translator): Extract<ChatPart, { type: "tool" }> {
  const screens = r.design.screens.length
  const nodes = r.design.screens.reduce((n, s) => n + s.nodes.length, 0)
  return {
    type: "tool",
    id: "design",
    tool: "apply_design",
    status: r.ok ? "completed" : "error",
    title: r.ok ? t("ai2.tool.designSummary", { screens, nodes }) : r.error || t("ai2.noDesign"),
    output: r.issues.length ? r.issues.slice(0, 4).map((i) => i.message).join("\n") : undefined,
  }
}

/**
 * 累加一次请求的用量。
 *
 *  归一化走 `token-stats.ts` 的 `usageFromPayload` 而不是自己 `a.input + b.input`：
 * 那份实现才是「四家厂商四套字段名」的唯一真相。
 */
function addUsage(a: TokenUsage, u: { input: number; output: number }): TokenUsage {
  return addTokenUsage(a, usageFromPayload({ usage: { prompt_tokens: u.input, completion_tokens: u.output } }))
}
