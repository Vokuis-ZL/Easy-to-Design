/**
 * 局域网协作的**协议层** —— 纯类型 + 八个 command 的薄封装 + 一个事件订阅口。
 *
 * ## 为什么协议真相在 Rust 那边
 *
 * `src-tauri/src/collab.rs` 是唯一真相：它开 UDP 广播发现（47890）、跑裸 TCP 中继、
 * 自己盖章 `seq` 与 `from`。webview **永远不碰 socket**（AGENTS.md 不变量 6），
 * 全部经 `invoke` + 一个事件 `collab://msg`。所以这个文件**不解释协议**，
 * 只把两边对齐 —— 对齐错了的表现是「能连上但什么都不发生」，很难查。
 *
 * ## 字段名的形状（与 collab.rs 逐字对齐）
 *
 *  这里有**两种**命名，不是一条规则：
 *   · `RoomInfo` / `CollabState` 是 `#[derive(Serialize)]` + `rename_all = "camelCase"`
 *     的**结构体** → 线上就是 camelCase（`name`/`desc`/`host`/`port`/`locked`/`members`/
 *     `hosting`/`joined`/`info`/`role`）。
 *   · 其余全部是 `json!` 里**手写的键** → 原样（`t` / `members` / `seq` / `from` /
 *     `fromName` / `to` / `target` / `reason` / `by` / `peer` / `page`）。
 * 写成「一律 snake_case」会与线上字节不符，而那种错在 `t()` 之外静默失败。
 */
import { useEffect } from "react"
import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"

// ---------------------------------------------------------------- 角色

/**
 * 闭合集合：房主侧 `valid_role()` 只认这三个，其它一律拒。
 * 不做成 `string`：下拉框、徽标配色、权限分支都依赖它，宽松类型等于没有类型。
 */
export type CollabRole = "owner" | "editor" | "viewer"

/** 成员列表里的一条（Rust `Room::members()` 的 `json!`）。 */
export interface CollabMember {
  id: string
  name: string
  role: CollabRole | string
  /** 这个人正在编辑的页面 id，空串表示不知道/没在编辑 */
  editing: string
}

/** 发现的房间摘要（Rust `RoomInfo`）。**密码本身永远不出房主** —— 只有 `locked`。 */
export interface RoomInfo {
  name: string
  desc: string
  host: string
  port: number
  locked: boolean
  members: number
}

/** `collab_state()` 的返回。房间里没有自己 —— `members` 只有远端房客。 */
export interface CollabState {
  hosting: boolean
  joined: boolean
  info: RoomInfo | null
  role: CollabRole | string
  members: CollabMember[]
  /** 我在房间里的名字（房主是房间名，房客是加入时的昵称）。在场层用它。 */
  name: string
}

// ---------------------------------------------------------------- 消息

/** 房主 → 房客。`page` 只在 `handle_peer` 里从消息上取，缺失就是空串。 */
export interface CollabWelcome {
  t: "welcome"
  id: string
  role: CollabRole | string
  seq: number
  room: RoomInfo
}

export interface CollabMembers {
  t: "members"
  members: CollabMember[]
}

/** 新人到了。**房主前端**要回答一份 `doc{to}`。 */
export interface CollabSync {
  t: "sync"
  peer: string
}

export interface CollabDenied {
  t: "denied"
  reason: "password" | "role" | "full" | string
  role?: CollabRole | string
}

export interface CollabRoleChanged {
  t: "role"
  role: CollabRole | string
}

export interface CollabKicked {
  t: "kicked"
  by: string
}

export interface CollabClosed {
  t: "closed"
  /** `host` = 房主关掉了房间；`disconnected` = 链路断了（网线 / 进程没了）。 */
  reason: string
}

/**
 * 在线状态：光标 / 当前屏 / 选中的组件。
 *
 * Rust 只盖章 `from`（发送者的 peer id）后转发，内容它不看也不存。
 * `name` 由发送者自报 —— `fromName` 对房主是空串（"host" 不在 peers 表里），
 * 光靠它房主在别人那边会显示成一个 id。
 */
export interface CollabPresence {
  t: "presence"
  name?: string
  role?: string
  page: string
  x: number
  y: number
  /** 选中的组件 id，空串 = 没选 */
  sel: string
  seq?: number
  from?: string
  fromName?: string
}

/**
 * 中继出来的一条操作。`pages` 是**不透明**的 —— Rust 不认识 `Doc`，
 * diff/merge 归前端（见 collab.rs 顶部「What Rust does and does not know about Doc」）。
 * 这里只做 `unknown[]`，因为它确实可能是什么都行。
 */
export interface CollabRelay {
  t: "patch" | "act" | "doc"
  seq: number
  from: string
  fromName: string
  to?: string
  page?: string
  pages?: unknown[]
}

export type CollabMessage =
  | CollabWelcome
  | CollabMembers
  | CollabSync
  | CollabDenied
  | CollabRoleChanged
  | CollabKicked
  | CollabClosed
  | CollabPresence
  | CollabRelay

/** webview → 房主。`hello` 由 `collab_join` 在 Rust 侧自己拼，这里用不到。 */
export type CollabOut =
  | { t: "patch"; page?: string; pages?: unknown[] }
  | { t: "act"; page?: string; what?: string }
  | { t: "doc"; to: string; pages: unknown[] }
  | { t: "role"; target: string; role: CollabRole }
  | { t: "kick"; target: string }
  | { t: "presence"; name: string; role: string; page: string; x: number; y: number; sel: string }
  | { t: "ping" }

/** 是不是一条会进操作流的中继（房客自己的操作不会回弹给自己，所以这里只有别人的）。 */
export function isRelay(m: CollabMessage): m is CollabRelay {
  return m.t === "patch" || m.t === "act" || m.t === "doc"
}

/**
 * 一条中继说的是「哪一页」。
 *
 *  `pages` 在协议里是**不透明**的（Rust 没读过它），所以只能试探两个形状。
 * 两个都不是就返回空串 —— 界面上留空比显示 `[object Object]` 好。
 */
export function relayPage(m: CollabRelay): string {
  if (typeof m.page === "string" && m.page) return m.page
  const first = Array.isArray(m.pages) ? m.pages[0] : null
  const id = (first as { id?: unknown } | null)?.id
  return typeof id === "string" ? id : ""
}

// ---------------------------------------------------------------- commands

/** 建房。返回的房间摘要里 `port` 是临时端口，`host` 是本机局域网 IP。 */
export function collabHost(name: string, description: string, password: string): Promise<RoomInfo> {
  return invoke<RoomInfo>("collab_host", { name, description, password })
}

export function collabStopHost(): Promise<void> {
  return invoke<void>("collab_stop_host")
}

/** UDP 广播问一圈。Rust 侧 `timeout_ms` 在 v2 的 JS 侧叫 `timeoutMs`，内部收敛到 200–8000ms。 */
export function collabDiscover(timeoutMs = 1200): Promise<RoomInfo[]> {
  return invoke<RoomInfo[]>("collab_discover", { timeoutMs })
}

/** 加入。**密码错不会在这里报错** —— TCP 连上了才发 hello，判定由房主回 `denied`。 */
export function collabJoin(host: string, port: number, password: string, name: string): Promise<void> {
  return invoke<void>("collab_join", { host, port, password, name })
}

/** 发一条。房主侧走 `dispatch_local`，房客侧写自己的 socket —— 同一个口。 */
export function collabSend(payload: CollabOut): Promise<void> {
  return invoke<void>("collab_send", { payload: JSON.stringify(payload) })
}

export function collabLeave(): Promise<void> {
  return invoke<void>("collab_leave")
}

export function collabState(): Promise<CollabState> {
  return invoke<CollabState>("collab_state")
}

/** 毫秒时间戳（Rust 的 `collab_ping` 其实不 round-trip，只是给前端一个统一时钟源）。 */
export function collabPing(): Promise<number> {
  return invoke<number>("collab_ping")
}

// ---------------------------------------------------------------- 订阅

/** 唯一的入站通道。返回的函数用来退订。 */
export function onCollabMessage(handler: (m: CollabMessage) => void): Promise<() => void> {
  // 永远不让它 reject：不在 Tauri 里（浏览器构建 / 测试）时 `listen` 会直接 throw。
  // 这个 promise 往往没人接，拒绝就变成一条 unhandled rejection —— 测试全绿也会因此
  // 返回非零退出码，而它代表的是「测试有问题」。取而代之的是「这里没有联网功能」。
  return listen<CollabMessage>("collab://msg", (e) => handler(e.payload)).catch(() => () => undefined)
}

/**
 * 在组件里订阅 `collab://msg`，卸载时退订。
 *
 * 为什么值得存在：`listen` 是 async 的，裸写在 `useEffect` 里必须防住
 * 「组件已经卸载、订阅才到手」那个竞态 —— 那种泄漏不报错，只是消息被喂给死组件。
 * 接画布同步的人直接用这个，不必再抄一遍。
 *
 * `handler` 请用 `useCallback` 包好：本 hook 按引用换订阅。
 */
export function useCollabFeed(handler: (m: CollabMessage) => void): void {
  useEffect(() => {
    let off: (() => void) | undefined
    let dead = false
    void onCollabMessage(handler).then((fn) => {
      if (dead) fn()
      else off = fn
    })
    return () => {
      dead = true
      off?.()
    }
  }, [handler])
}