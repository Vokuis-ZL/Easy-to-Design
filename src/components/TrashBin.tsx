import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { LUCIDE } from "../lucide/icons"
import { useStore } from "../store/context"
import { LOCALE_META } from "../lib/g11n"
import { useG11n } from "./g11n-context"
import { useToast } from "./toast-context"

/** 面板清空的二次确认窗口（毫秒） */
const CONFIRM_MS = 2600
/** 飞行体落桶动画时长 */
const FLY_MS = 0.34

function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const C = LUCIDE[name]
  return C ? <C size={size} /> : null
}

export default function TrashBin() {
  const { trash, trashOpen, setTrashOpen, trashHot, flyTrash, setFlyTrash, restoreTrash, purgeTrash, clearTrash } = useStore()
  const { t, locale } = useG11n()
  const toast = useToast()
  const reduced = useReducedMotion() === true
  const [confirming, setConfirming] = useState(false)
  const [bump, setBump] = useState(0)
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (confirmTimer.current) clearTimeout(confirmTimer.current)
    },
    [],
  )

  const stamp = useCallback(
    (at: number) => {
      try {
        return new Intl.DateTimeFormat(LOCALE_META[locale].bcp47, {
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(at))
      } catch {
        return ""
      }
    },
    [locale],
  )

  // 落桶瞬间的桶身回弹：飞行体动画结束才算「吃到了」
  const eat = useCallback(() => {
    setFlyTrash(null)
    if (!reduced) setBump((v) => v + 1)
  }, [reduced, setFlyTrash])

  const onClear = () => {
    if (!confirming) {
      setConfirming(true)
      if (confirmTimer.current) clearTimeout(confirmTimer.current)
      confirmTimer.current = setTimeout(() => setConfirming(false), CONFIRM_MS)
      return
    }
    if (confirmTimer.current) clearTimeout(confirmTimer.current)
    setConfirming(false)
    clearTrash()
    toast.show(t("trash.cleared"), "info", 1400)
  }

  const onRestore = (id: string) => {
    if (restoreTrash(id)) toast.show(t("trash.restored"), "ok", 1200)
    else toast.show(t("ui.empty"), "warn", 1200)
  }

  const onPurge = (id: string) => {
    purgeTrash(id)
    toast.show(t("trash.purged"), "info", 1200)
  }

  // 飞行体：只在有在飞的垃圾时渲染，动画结束即自我清理
  const fly = flyTrash
  const binRect = typeof document !== "undefined" ? document.querySelector("[data-trash]")?.getBoundingClientRect() : null

  const flyNode =
    fly &&
    createPortal(
      <motion.div
        className="etd-trash-fly"
        initial={{ x: fly.x, y: fly.y, scale: 1, opacity: 0.9, rotate: 0 }}
        animate={
          binRect
            ? { x: binRect.left + binRect.width / 2, y: binRect.top + binRect.height / 2, scale: 0.08, opacity: 0, rotate: 22 }
            : { opacity: 0 }
        }
        transition={reduced ? { duration: 0 } : { duration: FLY_MS, ease: [0.32, 0, 0.24, 1] }}
        onAnimationComplete={eat}
        style={{ width: fly.w, height: fly.h }}
      >
        <span className="etd-trash-fly-label">{fly.label}</span>
      </motion.div>,
      document.body,
    )

  return (
    <div className={"etd-trash" + (trashOpen ? " open" : "")}>
      <AnimatePresence>
        {trashOpen && (
          <motion.div
            className="etd-trash-panel"
            role="dialog"
            aria-label={t("trash.title")}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 340, damping: 32 }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="etd-trash-head">
              <b>{t("trash.title")}</b>
              <span className="etd-trash-n">{trash.length}</span>
              <button
                type="button"
                className={"etd-trash-clear" + (confirming ? " on" : "")}
                disabled={!trash.length}
                onClick={onClear}
                title={t("trash.clear")}
              >
                {confirming ? t("trash.confirm") : t("trash.clear")}
              </button>
              <button type="button" className="etd-trash-x" onClick={() => setTrashOpen(false)} aria-label={t("app.close")}>
                <Icon name="x" size={14} />
              </button>
            </div>

            {!trash.length ? (
              <div className="etd-trash-empty">
                <Icon name="delete" size={22} />
                <b>{t("trash.empty")}</b>
                <span>{t("trash.emptyHint")}</span>
              </div>
            ) : (
              <ul className="etd-trash-list">
                <AnimatePresence initial={false}>
                  {trash.map((e) => (
                    <motion.li
                      key={e.id}
                      className="etd-trash-row"
                      layout={!reduced}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 24 }}
                      transition={reduced ? { duration: 0 } : { duration: 0.22 }}
                    >
                      <span className={"etd-trash-kind " + e.type}>
                        <Icon name={e.type === "page" ? "square-stack" : "box"} size={15} />
                      </span>
                      <span className="etd-trash-info">
                        <b title={e.label}>{e.label || (e.type === "page" ? t("trash.page") : t("trash.comp"))}</b>
                        <span>
                          {e.type === "page" ? t("trash.page") : t("trash.count", { n: e.comps.length })}
                          {" · "}
                          {stamp(e.at)}
                        </span>
                      </span>
                      <button type="button" className="etd-trash-act" onClick={() => onRestore(e.id)} title={t("trash.restore")}>
                        <Icon name="rotate-ccw" size={14} />
                      </button>
                      <button type="button" className="etd-trash-act danger" onClick={() => onPurge(e.id)} title={t("trash.purge")}>
                        <Icon name="delete" size={14} />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        data-trash=""
        className={"etd-trash-btn" + (trashHot ? " hot" : "") + (trashOpen ? " on" : "")}
        title={t("trash.dropHint")}
        aria-label={t("trash.title")}
        aria-expanded={trashOpen}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => setTrashOpen(!trashOpen)}
        animate={reduced || !bump ? undefined : { scale: [1, 1.22, 0.94, 1], rotate: [0, -7, 5, 0] }}
        transition={{ duration: 0.42, ease: "easeOut" }}
        key={"btn" + bump}
      >
        <Icon name="delete" size={19} />
        {trash.length > 0 && <span className="etd-trash-badge">{trash.length > 99 ? "99+" : trash.length}</span>}
      </motion.button>
      {flyNode}
    </div>
  )
}