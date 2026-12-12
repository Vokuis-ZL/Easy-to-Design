import { useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import { gridLayout } from "../lib/grid"

export interface VirtualGridProps<T> {
  items: T[]
  itemHeight: number
  minColWidth: number
  gap?: number
  overscan?: number
  renderItem: (item: T, index: number) => ReactNode
  /** 顶部/分组前的内容（不参与虚拟化） */
  header?: ReactNode
  empty?: ReactNode
  ariaLabel?: string
  /** 内部留白（会从测量宽度里扣除，避免列宽溢出） */
  padding?: number
  /** 媒体区宽高比：给出后行高随列宽自适应（卡片随侧栏宽度缩放） */
  aspect?: number
  /** 卡片中非媒体区高度（配合 aspect 使用） */
  extraHeight?: number
  maxItemHeight?: number
  /** 初始滚动位置（灵感库重开时回到上次浏览的地方） */
  initialScroll?: number
  /** 滚动位置变化回调 */
  onScrollChange?: (n: number) => void
}

export default function VirtualGrid<T>({
  items,
  itemHeight,
  minColWidth,
  gap = 14,
  overscan = 2,
  renderItem,
  header,
  empty,
  ariaLabel,
  padding = 0,
  aspect,
  extraHeight,
  maxItemHeight,
  initialScroll = 0,
  onScrollChange,
}: VirtualGridProps<T>) {
  const ref = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(initialScroll)
  const [size, setSize] = useState({ w: minColWidth, h: itemHeight * 3 })

  // 挂载后把滚动位置还原（首帧还没内容，必须等 DOM 建好）
  useEffect(() => {
    const el = ref.current
    if (!el || initialScroll <= 0) return
    el.scrollTop = initialScroll
  }, [initialScroll])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      setSize((s) => {
        const w = el.clientWidth || s.w
        const h = el.clientHeight || s.h
        return w === s.w && h === s.h ? s : { w, h }
      })
    }
    measure()
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    }
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [])

  const layout = gridLayout({
    count: items.length,
    width: Math.max(0, size.w - padding * 2),
    itemHeight,
    gap,
    minColWidth,
    overscan,
    scrollTop,
    viewportHeight: size.h,
    aspect,
    extraHeight,
    maxItemHeight,
  })

  return (
    <div
      ref={ref}
      role="list"
      aria-label={ariaLabel}
      onScroll={(e) => {
        const n = (e.target as HTMLElement).scrollTop
        setScrollTop(n)
        onScrollChange?.(n)
      }}
      style={{ height: "100%", flex: "1 1 auto", minHeight: 0, overflow: "auto" }}
    >
      {header}
      {!items.length && empty}
      <div style={{ position: "relative", height: layout.totalHeight, margin: padding + "px " + padding + "px " + padding * 2 + "px" }}>
        {items.slice(layout.startIndex, layout.endIndex + 1).map((it, k) => {
          const i = layout.startIndex + k
          const col = i % layout.cols
          const row = Math.floor(i / layout.cols)
          return (
            <div
              key={i}
              role="listitem"
              /* `etd-vgi` 只作为动效钩子（M18：结果集前 12 项淡入，见 styles.css）。
                 虚拟化靠上面的绝对定位算位置，所以这里**只加类名，不碰 style**。 */
              className="etd-vgi"
              style={{
                position: "absolute",
                left: col * (layout.colWidth + gap),
                top: row * (layout.itemHeight + gap),
                width: layout.colWidth,
                height: layout.itemHeight,
              }}
            >
              {renderItem(it, i)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
