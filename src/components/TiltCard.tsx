import { useCallback, useEffect, useRef } from "react"
import { prefersReducedMotion, tiltFromPoint } from "../lib/motion"

/**
 * 大卡片的 3D 倾斜 + 蓝色发光环 + 按压回弹。
 *
 * 职责边界（刻意切得很窄）：
 * - **组件只写 `--tilt-x` / `--tilt-y` 两个 CSS 变量**；transform、transition、
 *   hover 抬起、发光环、:active 回弹全部由 `.etd-tilt` 的 CSS 负责。
 *   CSS 在 `src/ui/library.css` / `inspector.css` / `floats.css`。
 * - **不做 setState**：指针每像素都在动，走 React 状态就是每个像素一次重渲染。
 *   这里直接命令式写 `el.style.setProperty()`，React 完全不知情。
 * - **不要用在虚拟滚动网格里**（3,802 条动效网格）：指针跟随会让滚动掉帧。
 *   那里只用纯 CSS hover。
 * - reduced-motion 命中时整个指针跟随被短路，连变量都不写；
 *   剩下的 hover/active 由 CSS 的 reduced-motion 分项规则关掉（无 blanket 通配）。
 */
interface TiltCardProps {
  children: React.ReactNode
  className?: string
  /** 最大倾角（deg）。默认 6 */
  max?: number
  /** 关掉倾斜但保留回弹/发光（CSS 侧仍然生效） */
  disabled?: boolean
  onClick?: () => void
  role?: string
  tabIndex?: number
  title?: string
  onPointerDown?: (e: React.PointerEvent) => void
  onKeyDown?: (e: React.KeyboardEvent) => void
  style?: React.CSSProperties
  /** `data-*` 原样透传（测试与 CSS 都靠它们定位卡片），但键名不与具体页面耦合 */
  [dataAttr: `data-${string}`]: string | boolean | undefined
}

export default function TiltCard({
  children,
  className,
  max = 6,
  disabled,
  onClick,
  role,
  tabIndex,
  title,
  onPointerDown,
  onKeyDown,
  style,
  ...rest
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const frame = useRef(0)
  // 最近一次指针位置：只存值，不进状态
  const pt = useRef({ x: 0, y: 0 })

  const clear = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.style.removeProperty("--tilt-x")
    el.style.removeProperty("--tilt-y")
  }, [])

  const cancel = useCallback(() => {
    if (frame.current) {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [])

  // 卸载时必须撤销挂起的帧，否则会对已废弃的节点写样式
  useEffect(() => cancel, [cancel])

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return
      // 触摸跟随 = 滚动时乱晃，且 pointerleave 在触摸上不可靠
      if (e.pointerType === "touch") return
      if (prefersReducedMotion()) return
      pt.current = { x: e.clientX, y: e.clientY }
      if (frame.current) return // 已有挂起帧，丢掉中间值（只保最新）
      frame.current = requestAnimationFrame(() => {
        frame.current = 0
        const el = ref.current
        if (!el) return
        // 一帧内只读一次 rect（布局），之后只写样式，不产生 thrash
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) return
        const dx = (pt.current.x - (r.left + r.width / 2)) / (r.width / 2)
        const dy = (pt.current.y - (r.top + r.height / 2)) / (r.height / 2)
        const t = tiltFromPoint(dx, dy, max)
        el.style.setProperty("--tilt-x", `${t.x}deg`)
        el.style.setProperty("--tilt-y", `${t.y}deg`)
      })
    },
    [disabled, max],
  )

  const onPointerLeave = useCallback(() => {
    cancel()
    clear()
  }, [cancel, clear])

  const onKey = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e)
      if (e.defaultPrevented || !onClick) return
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault()
        onClick()
      }
    },
    [onClick, onKeyDown],
  )

  return (
    <div
      ref={ref}
      // className 原样透传，只额外补一个 etd-tilt（否则 CSS 不生效）
      className={className ? `etd-tilt ${className}` : "etd-tilt"}
      role={role ?? (onClick ? "button" : undefined)}
      tabIndex={tabIndex ?? (onClick ? 0 : undefined)}
      title={title}
      style={style}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onKeyDown={onKey}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerCancel={onPointerLeave}
      {...rest}
    >
      {children}
    </div>
  )
}