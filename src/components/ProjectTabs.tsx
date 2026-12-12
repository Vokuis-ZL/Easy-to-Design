import { useRef, useState } from "react"
import { useG11n } from "./g11n-context"
import { targetIndex } from "../lib/tabs"

/**
 * One tab = one project. The strip is **controlled**: it renders whatever list it is
 * given and reports intent upward.
 *
 * Why controlled rather than owning the list here: the host (Boot) is the only thing that
 * knows which document is live, so it must also be the only thing that decides which
 * project is open. A strip that kept its own copy would be a second source of truth, and
 * the two would drift the moment a tab was closed from anywhere else.
 *
 * The cap (`MAX_OPEN_TABS`) is therefore also the host's business — it owns the eviction,
 * because eviction has to persist the outgoing document and only the host has it.
 */
export interface OpenTab {
  id: string
  name: string
  icon: string
}

/** 拖拽判定阈值（px）：小于它就是一次点击。与画布的 `DRAG_SLOP` 同值。 */
const SLOP = 6

export function ProjectTabs(props: {
  tabs: OpenTab[]
  activeId: string | null
  onSelect: (id: string) => void
  onClose: (id: string) => void
  /** 拖动排序：把 `id` 挪到第 `to` 位（移除之后的插入位）。 */
  onReorder: (id: string, to: number) => void
  /** Open the launcher again (to create or pick another project). */
  onNew: () => void
}) {
  const { t } = useG11n()
  const { tabs, activeId } = props

  /**
   * 拖动状态放 ref 而不是 state：`pointermove` 每秒几十次，每次 setState 都要重渲染
   * 整条标签栏。真正需要重渲染的只有「有没有在拖」（一个 `data-drag` 属性）。
   *
   * 为什么用 pointer 而不是 HTML5 drag&drop：Tauri 的 `dragDropEnabled` 会把 Windows
   * 上的 HTML5 拖放交给系统（`dragstart` 根本不进 webview），而关掉它就没法往窗口里
   * 拖文件。pointer 事件两边都能用，也不依赖 dataTransfer。
   */
  const strip = useRef<HTMLDivElement | null>(null)
  const drag = useRef<{ id: string; x0: number; at: number; moved: boolean } | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  /** 拖动结束后浏览器还会补一发 click —— 不吞掉的话松手就会切到那个标签。 */
  const swallow = useRef(false)

  const stop = () => {
    const d = drag.current
    drag.current = null
    if (d?.moved) swallow.current = true
    setDragId(null)
  }

  // No tabs at all means there is nothing to switch between, and the launcher is already
  // on screen. Rendering an empty strip with a lone "+" would be a control with no context.
  if (tabs.length === 0) return null

  return (
    <div className="etd-lch-tabs">
      <div className="etd-lch-tabs-scroll" role="tablist" aria-label={t("lch.tabsLabel")} ref={strip}>
        {tabs.map((tab, i) => {
          const on = tab.id === activeId
          return (
            <div
              key={tab.id}
              className="etd-lch-tab"
              data-on={on ? "true" : "false"}
              data-tab-id={tab.id}
              data-drag={dragId === tab.id ? "true" : undefined}
              onPointerDown={(e) => {
                // 只认左键：右键与中键在标签上另有系统语义（菜单 / 关闭）。
                if (e.button !== 0) return
                drag.current = { id: tab.id, x0: e.clientX, at: i, moved: false }
              }}
              onPointerMove={(e) => {
                const d = drag.current
                if (!d || d.id !== tab.id) return
                if (!d.moved) {
                  if (Math.abs(e.clientX - d.x0) < SLOP) return
                  d.moved = true
                  setDragId(d.id)
                  // 捕获指针：拖出标签条（甚至拖出窗口区域）也要继续收到 move/up，
                  // 否则松手在外面就永远停在「拖拽中」。
                  // 可选调用 + try：jsdom 没有这个方法，指针已抬起时真浏览器会抛
                  // InvalidStateError —— 两者都不该让一次拖拽变成异常。
                  try {
                    e.currentTarget.setPointerCapture?.(e.pointerId)
                  } catch { /* 见上 */ }
                }
                const el = strip.current
                if (!el) return
                const rects = Array.from(el.querySelectorAll<HTMLElement>("[data-tab-id]"))
                  .filter((n) => n.dataset.tabId !== d.id)
                  .map((n) => n.getBoundingClientRect())
                const to = targetIndex(rects, e.clientX)
                if (to !== d.at) {
                  d.at = to
                  props.onReorder(d.id, to)
                }
              }}
              onPointerUp={stop}
              onPointerCancel={stop}
            >
              <button
                type="button"
                role="tab"
                className="etd-lch-tab-hit"
                aria-selected={on}
                onClick={() => {
                  if (swallow.current) {
                    swallow.current = false
                    return
                  }
                  props.onSelect(tab.id)
                }}
              >
                <span className="etd-lch-tab-icon" aria-hidden>
                  {tab.icon}
                </span>
                <span className="etd-lch-tab-name">{tab.name}</span>
              </button>
              {/* Sibling of the tab button, not a child: a close button nested inside the
                  tab would fire the tab's own click handler on every close. */}
              <button
                type="button"
                className="etd-lch-tab-x"
                aria-label={t("lch.closeTab", { name: tab.name })}
                onClick={() => props.onClose(tab.id)}
              >
                ×
              </button>
            </div>
          )
        })}
      </div>
      <button
        type="button"
        className="etd-lch-tab-new"
        aria-label={t("lch.newTab")}
        title={t("lch.newTab")}
        onClick={props.onNew}
      >
        +
      </button>
    </div>
  )
}
