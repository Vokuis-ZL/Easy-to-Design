/**
 * 会话列表（opencode 的 session 切换器）。
 *
 * 形态：头部标题就是触发器 —— 点它展开「这个工程里的所有对话」。
 * 这是 opencode 的做法（标题本身可点），也省掉一个额外的图标按钮：
 * AI 面板的头部只有一行，多一个按钮就挤掉标题的可读宽度。
 *
 * 浮层 fixed + 向上/向下按空间选：面板是 `overflow:hidden`，absolute 会被裁
 * （与模型切换器、上下文圆环同一个理由）。
 */
import { useState } from "react"
import { createPortal } from "react-dom"
import { LUCIDE } from "../../lucide/icons"
import type { Translator } from "./ConfigCard"
import { filterSessions, groupSessions, type SessionGroup, type SessionMeta } from "../../lib/ai/session"

/** 渲染期不许直接读时钟（与 AiStudio2 的 nowMs 同一条 lint 规则），包一层。 */
function nowMs(): number {
  return Date.now()
}

export default function SessionMenu({
  sessions,
  currentId,
  onPick,
  onNew,
  onDelete,
  onOpen,
  t,
}: {
  sessions: SessionMeta[]
  currentId: string
  onPick: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  /** 展开前回调：宿主在这里现读一次索引（避免在 effect 里同步状态） */
  onOpen?: () => void
  t: Translator
}) {
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null)
  const [q, setQ] = useState("")
  /** 打开那一刻的"现在"。分组只看相对年龄，常驻组件期间不重算。 */
  const [now] = useState(() => nowMs())
  const Chev = LUCIDE["chevron-up"]
  const Plus = LUCIDE["plus"]
  const X = LUCIDE["x"]
  const SearchIcon = LUCIDE["search"]

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (pos) {
      setPos(null)
      return
    }
    const r = e.currentTarget.getBoundingClientRect()
    const width = Math.max(240, Math.min(320, window.innerWidth - 24))
    setPos({ left: Math.max(12, r.left), top: r.bottom + 6, width })
    setQ("")
    onOpen?.()
  }

  const when = (ms: number) => {
    if (!ms) return ""
    const d = new Date(ms)
    const pad = (n: number) => String(n).padStart(2, "0")
    return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  const shown = groupSessions(filterSessions(sessions, q), now) as SessionGroup[]

  return (
    <span className="etd-sm">
      <button
        type="button"
        className="etd-sm-btn"
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={!!pos}
        title={t("ai2.sessions")}
        data-testid="ai2-sessions"
      >
        {Chev ? <Chev size={11} /> : null}
      </button>

      {pos &&
        createPortal(
        <>
          <div className="etd-sm-scrim" onClick={() => setPos(null)} aria-hidden="true" />
          <div className="etd-sm-pop" role="listbox" style={{ left: pos.left, top: pos.top, width: pos.width }}>
            <div className="etd-sm-head">{t("ai2.sessions")}</div>
            <button
              type="button"
              className="etd-sm-new"
              onClick={() => {
                setPos(null)
                onNew()
              }}
              data-testid="ai2-session-new"
            >
              {Plus ? <Plus size={12} /> : null}
              {t("ai2.newChat")}
            </button>
            <div className="etd-sm-search">
              {SearchIcon ? <SearchIcon size={11} /> : null}
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("ai2.sessSearch")}
                aria-label={t("ai2.sessSearch")}
                data-testid="ai2-session-search"
              />
            </div>
            <div className="etd-sm-list">
              {sessions.length === 0 && <div className="etd-sm-note">{t("ai2.sessionEmpty")}</div>}
              {shown.map((g) => (
                <div key={g.id}>
                  <div className="etd-sm-group">{t("ai2.sess." + g.id)}</div>
                  {g.items.map((s) => (
                    <div key={s.id} className={"etd-sm-row" + (s.id === currentId ? " on" : "")}>
                      <button
                        type="button"
                        className="etd-sm-pick"
                        onClick={() => {
                          setPos(null)
                          onPick(s.id)
                        }}
                        data-testid={"ai2-session-" + s.id}
                      >
                        <span className="etd-sm-title">{s.title || t("ai2.newChat")}</span>
                        <span className="etd-sm-time">{when(s.updatedAt)}</span>
                      </button>
                      <button
                        type="button"
                        className="etd-sm-del"
                        aria-label={t("ai2.sessionDelete")}
                        title={t("ai2.sessionDelete")}
                        onClick={() => onDelete(s.id)}
                      >
                        {X ? <X size={11} /> : null}
                      </button>
                    </div>
                  ))}
                </div>
              ))}
              {sessions.length > 0 && shown.length === 0 && <div className="etd-sm-note">{t("ai2.sessNoMatch")}</div>}
            </div>
          </div>
        </>,
        document.body,
      )}
    </span>
  )
}
