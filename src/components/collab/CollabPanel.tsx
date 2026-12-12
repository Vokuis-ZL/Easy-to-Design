/**
 * 局域网协作浮层 —— 「建房 / 发现 / 加入 / 成员 / 操作流」一块屏幕。
 *
 * ## 为什么这里**不**碰画布与 store
 *
 * 房间在 Rust 侧（`collab.rs`），这块浮层只是它的一块屏幕：
 * 收到 `patch` 之后**谁来改画布**是另一条线的事（协议出口在 `protocol.ts` 的
 * `useCollabFeed` / `onCollabMessage`，并且面板卸载后房间照旧活着）。
 * 所以本文件只做两件事：把消息流变成看得见的成员表与操作流，以及发出
 * `role` / `kick` 这几条管理消息。**一个字都不写进 store。**
 *
 * ## 文案
 *
 * 一律走 `collab.` 前缀。词典由 `src/locales/*` 拥有，本文件**不新增也不修改**；
 * 词典里还没有的键 `t()` 会回落到键本身，所以缺一个键的表现是界面上出现
 * `collab.op.patch` 而不是空白 —— 这比静默留空好认。
 */
import { useCallback, useEffect, useRef, useState } from "react"
import { useG11n } from "../g11n-context"
import {
  collabDiscover,
  collabHost,
  collabJoin,
  collabLeave,
  collabSend,
  collabState,
  collabStopHost,
  isRelay,
  relayPage,
  useCollabFeed,
  type CollabMember,
  type CollabMessage,
  type CollabRole,
  type RoomInfo,
} from "./protocol"
import "../../ui/collab.css"

/** 操作流最多留这么多条。房间能跑很久，不封顶就是一个内存泄漏。 */
const LOG_MAX = 200

interface Entry {
  /** 用房主盖的 `seq` 当 key —— 它在房间内单调递增且唯一。 */
  key: string
  who: string
  /** 本地时钟的显示串 */
  at: string
  kind: string
  page: string
}

const ROLES: CollabRole[] = ["owner", "editor", "viewer"]

function clock(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, "0")
  return p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds())
}

/** 同一台机器可能开多个房间，IP:端口才是唯一键。 */
function keyOf(r: RoomInfo): string {
  return r.host + ":" + r.port
}

export function CollabPanel({ onClose }: { onClose: () => void }) {
  const { t } = useG11n()

  const [hosting, setHosting] = useState(false)
  const [joined, setJoined] = useState(false)
  const [role, setRole] = useState<CollabRole | string>("viewer")
  const [room, setRoom] = useState<RoomInfo | null>(null)
  const [members, setMembers] = useState<CollabMember[]>([])

  // 未连接时的表单
  const [nick, setNick] = useState("")
  const [form, setForm] = useState({ name: "", desc: "", password: "" })

  // 发现
  const [scanning, setScanning] = useState(false)
  const [found, setFound] = useState<RoomInfo[]>([])
  const [pw, setPw] = useState<Record<string, string>>({})

  // 操作流
  const [log, setLog] = useState<Entry[]>([])
  const [paused, setPaused] = useState(false)
  const [err, setErr] = useState("")

  /** 暂停期间的条目先攒着，恢复时按顺序补进去 —— 静默丢掉不是「暂停」。 */
  const parked = useRef<Entry[]>([])
  const isPaused = useRef(false)

  const push = useCallback((e: Entry) => {
    if (isPaused.current) {
      parked.current.push(e)
      return
    }
    setLog((prev) => [e, ...prev].slice(0, LOG_MAX))
  }, [])

  const onMsg = useCallback(
    (m: CollabMessage) => {
      if (m.t === "welcome") {
        setJoined(true)
        setRole(m.role)
        setRoom(m.room)
        return
      }
      if (m.t === "members") {
        setMembers(m.members)
        return
      }
      if (m.t === "role") {
        setRole(m.role)
        return
      }
      if (m.t === "sync") {
        // 新人到了。回答一份 `doc{to}` 是**画布同步那条线**的事，这里不碰。
        return
      }
      if (m.t === "denied") {
        setJoined(false)
        setErr(
          m.reason === "password"
            ? t("collab.wrongPassword")
            : m.reason === "full"
              ? t("collab.roomFull")
              : t("collab.denied"),
        )
        return
      }
      if (m.t === "kicked") {
        setJoined(false)
        setErr(t("collab.kicked"))
        return
      }
      if (m.t === "closed") {
        setJoined(false)
        // reason=`host` = 房主关掉房间，其余 = 链路断了。
        // 换房间时旧连接的 closed 不该被读成「新房间被关」。
        setErr(t(m.reason === "host" ? "collab.closedByHost" : "collab.linkLost"))
        return
      }
      if (isRelay(m)) {
        push({
          key: m.seq + ":" + m.t,
          // 房主自己发出去的消息在 Rust 里是 `fromName: ""`（"host" 不在 peers 表里）
          who: m.fromName || m.from || "—",
          at: clock(),
          kind: m.t,
          page: relayPage(m),
        })
      }
    },
    [push, t],
  )

  useCollabFeed(onMsg)

  // 面板重新打开时房间可能早就开着了 —— Rust 侧那份是唯一真相。
  useEffect(() => {
    let dead = false
    void collabState()
      .then((s) => {
        if (dead) return
        setHosting(s.hosting)
        setJoined(s.joined)
        setRole(s.role)
        setRoom(s.info)
        setMembers(s.members)
      })
      .catch(() => void 0)
    return () => {
      dead = true
    }
  }, [])

  const inRoom = hosting || joined
  const isOwner = role === "owner"

  async function search() {
    setErr("")
    setScanning(true)
    try {
      setFound(await collabDiscover())
    } catch (e) {
      setErr(String(e))
      setFound([])
    } finally {
      setScanning(false)
    }
  }

  async function start() {
    const name = form.name.trim()
    if (!name) {
      setErr(t("collab.roomNameRequired"))
      return
    }
    setErr("")
    try {
      const info = await collabHost(name, form.desc.trim(), form.password)
      setHosting(true)
      setRole("owner")
      setRoom(info)
    } catch (e) {
      setErr(String(e))
    }
  }

  async function join(r: RoomInfo) {
    setErr("")
    try {
      // 密码对不对不在这里判定：Rust 连上 socket 才发 hello，
      // 结果以 `welcome` / `denied` 事件回来。所以**不**在这里切「已连接」。
      await collabJoin(r.host, r.port, pw[keyOf(r)] ?? "", nick.trim() || "guest")
    } catch (e) {
      setErr(String(e))
    }
  }

  function togglePause() {
    const next = !paused
    isPaused.current = next
    setPaused(next)
    if (next) return
    const back = parked.current
    parked.current = []
    if (back.length) setLog((prev) => back.reverse().concat(prev).slice(0, LOG_MAX))
  }

  async function shutdown() {
    setErr("")
    try {
      if (hosting) {
        await collabStopHost()
        setHosting(false)
      } else {
        await collabLeave()
        setJoined(false)
      }
      setMembers([])
      setRoom(null)
      setLog([])
    } catch (e) {
      setErr(String(e))
    }
  }

  return (
    <div className="etd-collab" role="dialog" aria-label={t("collab.title")} data-testid="collab-panel">
      {/* ── 1 · 标题行 ── */}
      <header className="etd-collab-head">
        <span className="etd-collab-title">{room ? room.name : t(inRoom ? "collab.title" : "collab.disconnected")}</span>
        {inRoom && (
          <span className="etd-collab-role" data-role={role}>
            {t("collab." + role)}
          </span>
        )}
        <button type="button" className="etd-collab-close" aria-label={t("collab.close")} onClick={onClose}>
          {t("collab.close")}
        </button>
      </header>

      <div className="etd-collab-body">
        {err && (
          <p className="etd-collab-err" role="alert">
            {err}
          </p>
        )}

        {/* ── 2 · 未连接：创建 / 搜索 / 加入 ── */}
        {!inRoom && (
          <>
            <form
              className="etd-collab-form"
              onSubmit={(e) => {
                e.preventDefault()
                void start()
              }}
            >
              <h4 className="etd-collab-h">{t("collab.host")}</h4>
              <label className="etd-collab-field">
                <span className="etd-collab-label">{t("collab.nickname")}</span>
                <input className="etd-collab-inp" value={nick} maxLength={40} onChange={(e) => setNick(e.target.value)} />
              </label>
              <label className="etd-collab-field">
                <span className="etd-collab-label">{t("collab.roomName")}</span>
                <input className="etd-collab-inp" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="etd-collab-field">
                <span className="etd-collab-label">{t("collab.roomDesc")}</span>
                <input className="etd-collab-inp" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} />
              </label>
              <label className="etd-collab-field">
                <span className="etd-collab-label">{t("collab.password")}</span>
                <input
                  className="etd-collab-inp"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </label>
              <button type="submit" className="etd-collab-btn">
                {t("collab.startHost")}
              </button>
            </form>

            <section className="etd-collab-sec">
              <button type="button" className="etd-collab-btn" disabled={scanning} onClick={() => void search()}>
                {t("collab.discover")}
              </button>

              {scanning && (
                <p className="etd-collab-scan etd-anim-shimmer" role="status">
                  {t("collab.discovering")}
                </p>
              )}

              {!scanning && found.length === 0 && <p className="etd-collab-empty">{t("collab.discoverEmpty")}</p>}

              <ul className="etd-collab-rooms">
                {found.map((r) => (
                  <li className="etd-collab-room" key={keyOf(r)} data-testid="collab-room">
                    <div className="etd-collab-room-top">
                      <span className="etd-collab-room-name">{r.name}</span>
                      {r.locked && (
                        <span className="etd-collab-lock" title={t("collab.locked")}>
                          🔒
                        </span>
                      )}
                      <span className="etd-collab-room-count">{t("collab.memberCount", { n: r.members })}</span>
                    </div>
                    {r.desc && <p className="etd-collab-room-desc">{r.desc}</p>}
                    <div className="etd-collab-room-foot">
                      <code className="etd-collab-room-host">
                        {r.host}:{r.port}
                      </code>
                      {r.locked && (
                        <input
                          className="etd-collab-inp etd-collab-inp-pw"
                          type="password"
                          aria-label={t("collab.passwordRequired")}
                          value={pw[keyOf(r)] ?? ""}
                          onChange={(e) => setPw({ ...pw, [keyOf(r)]: e.target.value })}
                        />
                      )}
                      <button type="button" className="etd-collab-btn" onClick={() => void join(r)}>
                        {t("collab.join")}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        {/* ── 3 · 已连接：成员 + 操作流 ── */}
        {inRoom && (
          <>
            <section className="etd-collab-sec">
              <h4 className="etd-collab-h">{t("collab.members")}</h4>
              {members.length === 0 && <p className="etd-collab-empty">{t("collab.membersEmpty")}</p>}
              <ul className="etd-collab-memberlist">
                {members.map((m) => (
                  <li className="etd-collab-member" key={m.id} data-testid="collab-member">
                    <span className="etd-collab-who">{m.name || m.id}</span>
                    <span className="etd-collab-role" data-role={m.role}>
                      {t("collab." + m.role)}
                    </span>
                    <span className="etd-collab-editing">
                      {m.editing ? t("collab.editing") + " " + m.editing : "—"}
                    </span>
                    {/* 管理动作只在房主这一侧出现：房客拿到它们也只会被 Rust 的角色门挡回来 */}
                    {isOwner && (
                      <span className="etd-collab-member-act">
                        <select
                          className="etd-collab-select"
                          aria-label={t("collab.role")}
                          value={m.role}
                          onChange={(e) => void collabSend({ t: "role", target: m.id, role: e.target.value as CollabRole })}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {t("collab." + r)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="etd-collab-btn etd-collab-kick"
                          aria-label={t("collab.kick")}
                          onClick={() => void collabSend({ t: "kick", target: m.id })}
                        >
                          {t("collab.kick")}
                        </button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section className="etd-collab-sec">
              <div className="etd-collab-sec-top">
                <h4 className="etd-collab-h">{t("collab.activity")}</h4>
                <div className="etd-collab-ops-act">
                  <button type="button" className="etd-collab-btn" onClick={togglePause}>
                    {paused ? t("collab.resume") : t("collab.pause")}
                  </button>
                  <button
                    type="button"
                    className="etd-collab-btn"
                    onClick={() => {
                      parked.current = []
                      setLog([])
                    }}
                  >
                    {t("collab.clear")}
                  </button>
                </div>
              </div>
              {paused && (
                <p className="etd-collab-note" role="status">
                  {t("collab.paused")}
                </p>
              )}
              {log.length === 0 ? (
                <p className="etd-collab-empty">{t("collab.activityEmpty")}</p>
              ) : (
                <ol className="etd-collab-ops" data-testid="collab-ops">
                  {log.map((e) => (
                    <li className="etd-collab-op" key={e.key}>
                      <span className="etd-collab-op-who">{e.who}</span>
                      <span className="etd-collab-op-time">{e.at}</span>
                      <span className="etd-collab-op-what">{t("collab.op." + e.kind)}</span>
                      {e.page && <code className="etd-collab-op-page">{e.page}</code>}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        )}
      </div>

      {/* ── 4 · 底部：收摊 ── */}
      {inRoom && (
        <footer className="etd-collab-foot">
          <button type="button" className="etd-collab-btn" onClick={() => void shutdown()}>
            {hosting ? t("collab.stopRoom") : t("collab.leave")}
          </button>
        </footer>
      )}
    </div>
  )
}

export default CollabPanel