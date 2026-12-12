/**
 * 会话（session）—— 对齐 opencode 的「一次对话 = 一个 session」。
 *
 * ## 为什么需要它
 *
 * 改前每个工程只有一个「当前对话」，点「新对话」就把旧的那轮**藏起来**了：
 * 文件还在磁盘上（`ai/<conv>.json`），但没有任何入口能回去。opencode 里
 * 会话是**可以列出来、可以切回去、可以改名、可以回滚**的东西，这里补齐这一层。
 *
 * ## 存储形状
 *
 * 消息仍然按会话分文件存（`ai/<id>.json`，与改前一致 —— 老存档不用迁移），
 * 另加一个**索引** `ai/sessions.json`：只存 id / 标题 / 时间，几百字节。
 * 索引丢了不至于丢对话（最坏是列表空、当前这轮照常读写）。
 *
 * 这个文件只放**纯函数**：建索引、改标题、删条目、回滚截断。读写盘在组件里。
 */
import type { ChatMsg } from "./parts"

export interface SessionMeta {
  id: string
  /** 列表里显示的名字。空 = 还没起名（界面回落成「新对话」） */
  title: string
  createdAt: number
  updatedAt: number
}

export interface SessionIndex {
  v: 1
  sessions: SessionMeta[]
}

export const EMPTY_INDEX: SessionIndex = { v: 1, sessions: [] }

/** 标题长度上限：列表一行放得下，也够认出是哪一轮。 */
const TITLE_MAX = 32

/**
 * 从消息里取标题 = **第一句用户输入**。
 *
 * opencode 会让模型给会话起名；这里用原话，理由和头部标题一样：
 * 用户自己写的句子永远比摘要更好认，而且不花钱、不改写。
 */
export function titleOf(messages: ChatMsg[]): string {
  for (const m of messages) {
    if (m.role !== "user") continue
    const text = m.parts
      .filter((p): p is Extract<typeof p, { type: "text" }> => p.type === "text")
      .map((p) => p.text)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim()
    if (text) return text.length > TITLE_MAX ? text.slice(0, TITLE_MAX) + "…" : text
  }
  return ""
}

/** 解析索引。任何形状不对都退回空索引 —— 列表坏了不该连累对话本身。 */
export function parseIndex(raw: unknown): SessionIndex {
  const v = raw as { v?: unknown; sessions?: unknown } | null
  if (!v || !Array.isArray(v.sessions)) return EMPTY_INDEX
  const sessions: SessionMeta[] = []
  for (const s of v.sessions) {
    const o = s as Record<string, unknown> | null
    if (!o || typeof o.id !== "string" || !o.id) continue
    sessions.push({
      id: o.id,
      title: typeof o.title === "string" ? o.title : "",
      createdAt: typeof o.createdAt === "number" ? o.createdAt : 0,
      updatedAt: typeof o.updatedAt === "number" ? o.updatedAt : 0,
    })
  }
  // 最近更新的排前面（opencode 的会话列表也是这个顺序）
  sessions.sort((a, b) => b.updatedAt - a.updatedAt)
  return { v: 1, sessions }
}

/** 插入或更新一条。返回新数组（不就地改，方便 React 判等）。 */
export function upsertSession(index: SessionIndex, meta: SessionMeta): SessionIndex {
  const rest = index.sessions.filter((s) => s.id !== meta.id)
  const prev = index.sessions.find((s) => s.id === meta.id)
  const next: SessionMeta = {
    ...meta,
    // 标题只增不减：起过名的会话不该因为「当前消息里没有用户输入」被清空
    title: meta.title || prev?.title || "",
    createdAt: prev?.createdAt || meta.createdAt || meta.updatedAt,
  }
  return { v: 1, sessions: [next, ...rest].sort((a, b) => b.updatedAt - a.updatedAt) }
}

export function removeSession(index: SessionIndex, id: string): SessionIndex {
  if (!index.sessions.some((s) => s.id === id)) return index
  return { v: 1, sessions: index.sessions.filter((s) => s.id !== id) }
}

export function renameSession(index: SessionIndex, id: string, title: string): SessionIndex {
  const t = title.trim().slice(0, TITLE_MAX)
  if (!t) return index
  return { v: 1, sessions: index.sessions.map((s) => (s.id === id ? { ...s, title: t } : s)) }
}

/**
 * 回滚：把消息截到第 `at` 条**之后**（含第 at 条）。
 *
 * opencode 的 revert 是「回到那条消息之前的状态」，语义上等于删掉它之后的一切 ——
 * 这里的 `at` 是**保留到**的下标，调用方传用户消息的下标即可。
 * 越界一律夹到合法范围：UI 上不该因为算错下标把整段对话清空。
 */
export function rollbackTo(messages: ChatMsg[], at: number): ChatMsg[] {
  if (!messages.length) return messages
  // 先夹下标再 +1：先 +1 再夹的话 `at = -5` 会得到 0（整段被清空），
  // 而「回到第一条之前」的合理结果是保留第一条。
  const i = Math.min(Math.max(0, Math.trunc(at)), messages.length - 1)
  return messages.slice(0, i + 1)
}

/** 搜索：标题不含关键词（大小写不敏感）的丢掉。空关键词 = 不过滤。 */
export function filterSessions(sessions: SessionMeta[], q: string): SessionMeta[] {
  const needle = q.trim().toLowerCase()
  if (!needle) return sessions
  return sessions.filter((s) => (s.title || "").toLowerCase().includes(needle))
}

export type SessionGroup = { id: "today" | "week" | "month" | "older"; items: SessionMeta[] }

/**
 * 按更新时间分组（opencode 的 Today / Yesterday…，这里四档够了）：
 * today = 24h 内；week = 7 天；month = 30 天；其余 older。
 * `now` 由调用方传，可测。
 */
export function groupSessions(sessions: SessionMeta[], now: number): SessionGroup[] {
  const DAY = 86_400_000
  const buckets: Record<SessionGroup["id"], SessionMeta[]> = { today: [], week: [], month: [], older: [] }
  for (const s of sessions) {
    const age = now - s.updatedAt
    const b = age <= DAY ? "today" : age <= 7 * DAY ? "week" : age <= 30 * DAY ? "month" : "older"
    buckets[b].push(s)
  }
  return (["today", "week", "month", "older"] as const)
    .map((id) => ({ id, items: buckets[id] }))
    .filter((g) => g.items.length)
}
