/**
 * 局域网协作的**在场层**（谁在房间里 / 光标在哪 / 选了谁 / 跟随谁）。
 *
 * ## 为什么在场状态走自己的消息，而不是复用 `members`
 *
 * `members` 是房主那份成员表（`collab.rs` 的 `Room::members()`），它回答的是
 * 「房间里有几个房客、各自的权限」。它有三个限制：只在成员变化时发、**不含房主**、
 * 也不含任何位置信息。在线光标要的是每 80ms 一条、包含所有人（含房主）的位置广播。
 *
 * 所以 `presence` 是**中继消息**：Rust 只盖章 `from` 再转发（它不认识内容），
 * 每个 webview 自己维护「远端都有谁」。这与画布同步同一条哲学 —— Rust 是协议真相，
 * 内容真相在前端。
 *
 * ## 房主也要发
 *
 * `collab-send` 在房主那边走 `dispatch_local`，房客那边写 socket。两条路都到
 * `broadcast`，所以「谁在房间里」只用一个判断：`hosting || joined`。
 * （`collab-sync.ts` 的 `isCollabSender` 刻意排除房主，那是**文档**的规则，
 * 不要拿来判断在场。）
 *
 * ## 本地自己不在 `peers` 里
 *
 * `relay` 广播时会跳过发送者，自己永远收不到自己的 presence。这是对的：
 * 「我的光标」由我自己画（我不需要看见一个跟着鼠标跑的别人）。
 */
import { collabSend, type CollabPresence } from "../components/collab/protocol"

/** 一个远端成员。`at` 是最后一次收到的时刻，用来淘汰掉线的人。 */
export interface PeerPresence {
  id: string
  name: string
  role: string
  page: string
  x: number
  y: number
  sel: string
  at: number
}

/**
 * 多久没消息就当这个人走了。
 *
 * 心跳 2s，这里给 7 个心跳的余量：局域网偶尔丢一两包不该让头像闪一下。
 * 不能用「你一走我就删」—— `presence` 没有可靠投递。
 */
const TTL = 15000
/** 心跳：静止的人也要证明自己还在。 */
const BEAT_MS = 2000
/** 光标节流：60fps 全发会把 invoke + socket 打满，12fps 已经够顺。 */
const CURSOR_MS = 80

type Listener = () => void
const listeners = new Set<Listener>()

let peers: PeerPresence[] = []
let followId: string | null = null
let timer: ReturnType<typeof setTimeout> | null = null

/** 我自己的那份，最后一次要发出去的值。 */
let self = { name: "", role: "", page: "", x: 0, y: 0, sel: "" }
let inRoom = false
let lastSend = 0
let pending: ReturnType<typeof setTimeout> | null = null

function emit(): void {
  for (const l of Array.from(listeners)) l()
}

export function subscribePresence(fn: Listener): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function getPeers(): PeerPresence[] {
  return peers
}

export function getFollowing(): string | null {
  return followId
}

/** 跟随某人（`null` = 停止）。跟随时视图会被拽到他的光标上，见 `Canvas`。 */
export function setFollowing(id: string | null): void {
  if (followId === id) return
  followId = id
  emit()
}

export function getFollowingPeer(): PeerPresence | null {
  return peers.find((p) => p.id === followId) ?? null
}

/**
 * 头像颜色：由 id 稳定散列到色相。
 *
 * 不做「颜色分配表」——那需要房主维护一份 id→颜色 的映射并同步，多一份会分叉的真相。
 * 散列的代价是理论上两个人可能撞色（32 个色相桶，房间里最多 32 人），
 * 但名字就在头像旁边，撞色只影响扫一眼的速度。
 */
export function peerHue(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360
  return h
}

/** 收到的 presence 落到本地表。`from` 由 Rust 盖章，比消息里自报的 id 可信。 */
export function applyPresence(from: string, m: CollabPresence, now = Date.now()): void {
  if (!from) return
  const next: PeerPresence = {
    id: from,
    // 房主的 `fromName` 是空串（"host" 不在 peers 表里），所以名字优先取消息自带的。
    name: m.name || m.fromName || from,
    role: m.role || "viewer",
    page: typeof m.page === "string" ? m.page : "",
    x: Number.isFinite(m.x) ? m.x : 0,
    y: Number.isFinite(m.y) ? m.y : 0,
    sel: typeof m.sel === "string" ? m.sel : "",
    at: now,
  }
  const i = peers.findIndex((p) => p.id === from)
  if (i < 0) peers = [...peers, next]
  else {
    const old = peers[i]
    // 没必要为「光标挪了 1px」重建数组的场景其实不存在（那正是要重绘的），
    // 但名字/角色/选中没变时保留旧引用能少两次 React 重渲染。
    if (
      old.name === next.name &&
      old.role === next.role &&
      old.page === next.page &&
      old.sel === next.sel &&
      old.x === next.x &&
      old.y === next.y
    ) {
      peers = peers.map((p) => (p.id === from ? { ...old, at: now } : p))
    } else {
      peers = peers.map((p) => (p.id === from ? next : p))
    }
  }
  emit()
}

/** 淘汰长时间没心跳的人。返回是否真的删了（决定要不要通知订阅者）。 */
export function prunePresence(now = Date.now()): boolean {
  const kept = peers.filter((p) => now - p.at < TTL)
  if (kept.length === peers.length) return false
  peers = kept
  if (followId && !kept.some((p) => p.id === followId)) followId = null
  emit()
  return true
}

// ---------------------------------------------------------------- 发送

function send(now: number): void {
  lastSend = now
  if (pending) {
    clearTimeout(pending)
    pending = null
  }
  void collabSend({ t: "presence", name: self.name, role: self.role, page: self.page, x: Math.round(self.x), y: Math.round(self.y), sel: self.sel }).catch(
    () => undefined,
  )
}

/**
 * 报一次自己的状态（节流 80ms，尾沿补发）。
 *
 * 尾沿补发是必须的：鼠标停下时最后那一次位置才是用户看到的位置，
 * 纯节流会让光标停在「上一帧」。
 */
export function publishPresence(patch: Partial<typeof self>): void {
  self = { ...self, ...patch }
  if (!inRoom) return
  const wait = CURSOR_MS - (Date.now() - lastSend)
  if (wait <= 0) {
    send(Date.now())
    return
  }
  if (pending) return
  pending = setTimeout(() => send(Date.now()), wait)
}

/** 「我进/出房间了」。房主与房客都算在房间里 —— 见文件头。 */
export function setPresenceRoom(on: boolean, me?: { name?: string; role?: string }): void {
  const nextName = me?.name ?? self.name
  const nextRole = me?.role ?? self.role
  const changed = nextName !== self.name || nextRole !== self.role
  self = { ...self, name: nextName, role: nextRole }
  if (on === inRoom) {
    // 已经在房间里：只有「我是谁」变了才值得再发一次，否则每次 members 更新
    // 都会多打一包（status 对象是每次消息都换的）。
    if (on && changed) publishPresence({})
    return
  }
  inRoom = on
  if (inRoom) {
    // 立刻报一次，不然新人要等 2s 才出现。
    publishPresence({})
    if (!timer) {
      // 心跳用**自调度的 `setTimeout`** 而不是 `setInterval`：后者在测试里
      // （`vi.useFakeTimers({toFake:["setTimeout"]})`）静默变成真实定时器，
      // 于是测试之间会残留一个还在发消息的循环。setTimeout 链没有这个坑，
      // 而且能被同一个 fake timer 推进。
      const beat = () => {
        prunePresence()
        // 心跳也走节流通道：静止的人位置不变，但 `at` 必须续上。
        publishPresence({})
        timer = setTimeout(beat, BEAT_MS)
      }
      timer = setTimeout(beat, BEAT_MS)
    }
    return
  }
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  if (pending) {
    clearTimeout(pending)
    pending = null
  }
  peers = []
  followId = null
  emit()
}

/** 测试复位。 */
export function resetPresence(): void {
  setPresenceRoom(false)
  self = { name: "", role: "", page: "", x: 0, y: 0, sel: "" }
  peers = []
  followId = null
  lastSend = 0
  emit()
}
