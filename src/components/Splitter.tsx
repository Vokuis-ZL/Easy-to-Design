import { useRef, useState } from "react"
import { useG11n } from "./g11n-context"

/**
 * 垂直分隔条：拖动时按每次指针位移回调 delta（px）。
 * 支持键盘（←/→ 每次 16px、Home/End 回默认）与双击复位。
 */
export default function Splitter({
  onDelta,
  onReset,
  label,
}: {
  onDelta: (dx: number) => void
  onReset: () => void
  label?: string
}) {
  const { t } = useG11n()
  const [dragging, setDragging] = useState(false)
  const last = useRef(0)

  const down = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    setDragging(true)
    /*  拖拽期间关掉面板的宽度过渡（M13）。
       面板常态挂着 `transition:width var(--m-dock)` 让"收起/展开"是滑动的；
       但拖分隔条时那个过渡会让面板**追不上指针**（每次 move 都在跟一个 240ms 的缓动赛跑），
       手感立刻变成"拖不动"。所以用一个 body 属性在最外层把过渡关掉 ——
       比在每次 move 里 `style.transition='none'` 干净，也不会漏掉 pointercancel 那条路。 */
    document.body.dataset.dragging = "1"
    last.current = e.clientX
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const move = (e: React.PointerEvent) => {
    if (!dragging) return
    const dx = e.clientX - last.current
    last.current = e.clientX
    if (dx) onDelta(dx)
  }
  const up = () => {
    setDragging(false)
    delete document.body.dataset.dragging
  }

  return (
    <div
      className={"etd-splitter" + (dragging ? " on" : "")}
      role="separator"
      aria-orientation="vertical"
      aria-label={label || t("layout.resize")}
      tabIndex={0}
      title={t("layout.resizeHint")}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onDoubleClick={onReset}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault()
          onDelta(-16)
        } else if (e.key === "ArrowRight") {
          e.preventDefault()
          onDelta(16)
        } else if (e.key === "Home") {
          e.preventDefault()
          onReset()
        }
      }}
    >
      <span className="etd-splitter-grip" aria-hidden="true" />
    </div>
  )
}
