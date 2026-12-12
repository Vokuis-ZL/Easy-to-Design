import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import type { EntryDraft } from '@/lib/registry/types'

const SPRING = { type: 'spring', stiffness: 320, damping: 30 } as const

function AccordionExpand() {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-40 overflow-hidden rounded-md border border-line">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between px-3 py-2 text-[12px] text-fg"
        >
          Details
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={SPRING} className="text-subtle">
            <svg viewBox="0 0 12 12" className="size-3" fill="none">
              <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </motion.span>
        </button>
        <motion.div
          initial={false}
          animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden"
        >
          <p className="px-3 pb-3 text-[11px] leading-relaxed text-muted">
            Animated content revealed with an auto height transition.
          </p>
        </motion.div>
      </div>
    </div>
  )
}

function TabUnderline() {
  const [index, setIndex] = useState(0)
  const labels = ['Day', 'Week', 'Month']
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-4">
          {labels.map((label, position) => (
            <button
              key={label}
              type="button"
              onClick={() => setIndex(position)}
              className={
                position === index ? 'text-[13px] font-medium text-fg' : 'text-[13px] text-subtle'
              }
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative h-0.5 w-32">
          <motion.span
            className="absolute inset-y-0 w-10 rounded-full bg-primary"
            animate={{ x: index * 42.6 }}
            transition={SPRING}
          />
        </div>
      </div>
    </div>
  )
}

function NumberFlip() {
  const [value, setValue] = useState(128)
  const digits = useMemo(() => String(value).padStart(3, '0').split(''), [value])
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div className="flex gap-1 overflow-hidden rounded-md border border-line px-2 py-2 font-mono text-2xl text-fg">
        {digits.map((digit, index) => (
          <AnimatePresence key={index} mode="popLayout" initial={false}>
            <motion.span
              key={digit}
              initial={{ y: '-100%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="block w-4 text-center"
            >
              {digit}
            </motion.span>
          </AnimatePresence>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setValue((current) => (current >= 999 ? 0 : current + 137))}
        className="rounded-pill border border-line px-3 py-1 text-[11px] text-muted transition-colors hover:border-primary hover:text-fg"
      >
        Increment
      </button>
    </div>
  )
}

function IconSwap() {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex h-full w-full items-center justify-center">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-fg"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? 'close' : 'menu'}
            initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            {open ? (
              <svg viewBox="0 0 16 16" className="size-4" fill="none">
                <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" className="size-4" fill="none">
                <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            )}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  )
}

function LayoutShift() {
  const [wide, setWide] = useState(false)
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3">
      <motion.div
        layout
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className={
          wide
            ? 'flex h-16 w-48 items-center justify-center rounded-md bg-primary text-[12px] text-primary-fg'
            : 'flex size-16 items-center justify-center rounded-md bg-accent text-[12px] text-accent-fg'
        }
      >
        {wide ? 'expanded' : 'compact'}
      </motion.div>
      <button
        type="button"
        onClick={() => setWide((value) => !value)}
        className="rounded-pill border border-line px-3 py-1 text-[11px] text-muted transition-colors hover:border-primary hover:text-fg"
      >
        Toggle
      </button>
    </div>
  )
}

function CheckboxMorph() {
  const [checked, setChecked] = useState(false)
  return (
    <div className="flex h-full w-full items-center justify-center">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => setChecked((value) => !value)}
        className={
          checked
            ? 'flex size-6 items-center justify-center rounded-md bg-primary text-primary-fg'
            : 'flex size-6 items-center justify-center rounded-md border border-line-strong'
        }
      >
        <AnimatePresence initial={false}>
          {checked ? (
            <motion.svg
              key="check"
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
            >
              <motion.path
                d="M3.5 8.5L6.5 11.5L12.5 5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.svg>
          ) : null}
        </AnimatePresence>
      </button>
    </div>
  )
}

function ProgressStretch() {
  const [running, setRunning] = useState(true)
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div className="h-2 w-40 overflow-hidden rounded-pill bg-surface-2">
        <motion.div
          className="h-full rounded-pill bg-gradient-to-r from-primary to-accent"
          animate={{ width: running ? '100%' : '18%' }}
          transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1], repeat: running ? Infinity : 0 }}
        />
      </div>
      <button
        type="button"
        onClick={() => setRunning((value) => !value)}
        className="rounded-pill border border-line px-3 py-1 text-[11px] text-muted transition-colors hover:border-primary hover:text-fg"
      >
        {running ? 'Pause' : 'Resume'}
      </button>
    </div>
  )
}

function ToastStack() {
  const [items, setItems] = useState<{ id: number; label: string }[]>([
    { id: 1, label: 'Saved' },
    { id: 2, label: 'Synced' },
  ])
  const next = useRef(3)

  const push = useCallback(() => {
    const id = next.current
    next.current += 1
    setItems((prev) => [...prev, { id, label: `Event ${id}` }])
  }, [])

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div className="flex w-40 flex-col gap-1.5">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, x: 40, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.96 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-between rounded-md border border-line bg-surface px-3 py-2 text-[12px] text-fg"
            >
              {item.label}
              <button
                type="button"
                onClick={() => setItems((prev) => prev.filter((entry) => entry.id !== item.id))}
                className="text-subtle transition-colors hover:text-danger"
              >
                <svg viewBox="0 0 12 12" className="size-3" fill="none">
                  <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <button
        type="button"
        onClick={push}
        className="rounded-pill border border-line px-3 py-1 text-[11px] text-muted transition-colors hover:border-primary hover:text-fg"
      >
        Add toast
      </button>
    </div>
  )
}

function SwipeReveal() {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="relative w-44 overflow-hidden rounded-md">
        <div className="flex h-14 items-center justify-between bg-danger/20 px-3">
          <span className="text-[11px] text-danger">Archive</span>
          <span className="text-[11px] text-danger">Delete</span>
        </div>
        <motion.div
          drag="x"
          dragConstraints={{ left: -72, right: 0 }}
          dragElastic={0.12}
          onDragEnd={(_event, info) => {
            if (info.offset.x < -50) setOpen(true)
          }}
          animate={{ x: open ? -72 : 0 }}
          transition={{ type: 'spring', stiffness: 340, damping: 32 }}
          className="absolute inset-0 flex cursor-grab items-center justify-between rounded-md border border-line bg-surface px-3 active:cursor-grabbing"
        >
          <span className="text-[12px] text-fg">Message from Ana</span>
          <span className="font-mono text-[10px] text-subtle">swipe</span>
        </motion.div>
      </div>
    </div>
  )
}

function ParallaxLayers() {
  const [pointer, setPointer] = useState({ x: 0, y: 0 })
  const ref = useRef<HTMLDivElement>(null)

  const onMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    setPointer({
      x: (event.clientX - rect.left) / rect.width - 0.5,
      y: (event.clientY - rect.top) / rect.height - 0.5,
    })
  }

  useEffect(() => {
    setPointer({ x: 0, y: 0 })
  }, [])

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={() => setPointer({ x: 0, y: 0 })}
      className="flex h-full w-full items-center justify-center"
      style={{ perspective: 600 }}
    >
      <div className="relative size-28">
        {[0, 1, 2].map((layer) => (
          <motion.div
            key={layer}
            className="absolute inset-0 rounded-lg border border-line bg-surface"
            style={{ translateZ: layer * 24 }}
            animate={{
              x: pointer.x * (12 + layer * 16),
              y: pointer.y * (12 + layer * 16),
              rotateY: pointer.x * 8,
            }}
            transition={{ type: 'spring', stiffness: 220, damping: 26 }}
          />
        ))}
      </div>
    </div>
  )
}

function SkeletonSwap() {
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 1800)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-40 rounded-md border border-line p-3">
        <AnimatePresence mode="wait" initial={false}>
          {loaded ? (
            <motion.div
              key="loaded"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-2"
            >
              <div className="size-8 rounded-full bg-primary" />
              <p className="text-[13px] font-medium text-fg">Ada Lovelace</p>
              <p className="text-[11px] text-muted">Mathematician, 1815–1852</p>
            </motion.div>
          ) : (
            <motion.div
              key="skeleton"
              exit={{ opacity: 0 }}
              className="space-y-2"
            >
              <div className="size-8 rounded-full bg-surface-2" />
              <div className="h-3 w-2/3 rounded-full bg-surface-2" />
              <div className="h-3 w-1/2 rounded-full bg-surface-2" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function ModalScale() {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex h-full w-full items-center justify-center">
      <AnimatePresence>
        {open ? (
          <motion.div
            key="scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-[var(--atlas-overlay)] backdrop-blur-[2px]"
          />
        ) : null}
      </AnimatePresence>
      <motion.button
        type="button"
        onClick={() => setOpen((value) => !value)}
        animate={
          open
            ? { scale: 1.25, borderRadius: 14 }
            : { scale: 1, borderRadius: 22 }
        }
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="flex h-20 w-32 items-center justify-center bg-primary text-[13px] font-medium text-primary-fg"
      >
        {open ? 'Confirm' : 'Open'}
      </motion.button>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'micro-accordion-expand',
    name: { zh: '手风琴展开', en: 'Accordion Expand' },
    description: { zh: 'auto 高度过渡的手风琴展开收起', en: 'An accordion using an auto-height transition' },
    category: 'micro',
    tags: ['accordion', 'height'],
    engines: ['motion'],
    deps: ['motion'],
    demo: AccordionExpand,
  },
  {
    id: 'micro-tab-underline',
    name: { zh: '标签下划线', en: 'Tab Underline' },
    description: { zh: '标签切换时弹簧滑动的下划线', en: 'A spring-animated underline that slides between tabs' },
    category: 'micro',
    tags: ['tabs', 'spring'],
    engines: ['motion'],
    deps: ['motion'],
    demo: TabUnderline,
  },
  {
    id: 'micro-number-flip',
    name: { zh: '数字翻转', en: 'Number Flip' },
    description: { zh: '每位数字独立滚动的翻转显示', en: 'Per-digit rolling flip for a number readout' },
    category: 'data',
    tags: ['number', 'flip'],
    engines: ['motion'],
    deps: ['motion'],
    demo: NumberFlip,
  },
  {
    id: 'micro-icon-swap',
    name: { zh: '图标切换', en: 'Icon Swap' },
    description: { zh: '旋转淡出的图标状态切换', en: 'Icon state swap with rotate and fade' },
    category: 'micro',
    tags: ['icon', 'morph'],
    engines: ['motion'],
    deps: ['motion'],
    demo: IconSwap,
  },
  {
    id: 'micro-layout-shift',
    name: { zh: '布局位移', en: 'Layout Shift' },
    description: { zh: '元素在两种布局间平滑补间', en: 'An element smoothly tweening between two layouts' },
    category: 'micro',
    tags: ['layout', 'shared'],
    engines: ['motion'],
    deps: ['motion'],
    demo: LayoutShift,
  },
  {
    id: 'micro-checkbox-morph',
    name: { zh: '勾选形变', en: 'Checkbox Morph' },
    description: { zh: '对勾路径描边动画的勾选框', en: 'A checkbox whose tick draws with a path animation' },
    category: 'micro',
    tags: ['checkbox', 'path'],
    engines: ['motion'],
    deps: ['motion'],
    demo: CheckboxMorph,
  },
  {
    id: 'micro-progress-stretch',
    name: { zh: '进度延展', en: 'Progress Stretch' },
    description: { zh: '可暂停与恢复的循环进度条', en: 'A looping progress bar that can be paused and resumed' },
    category: 'micro',
    tags: ['progress', 'loop'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ProgressStretch,
  },
  {
    id: 'micro-toast-stack',
    name: { zh: 'Toast 堆叠', en: 'Toast Stack' },
    description: { zh: '进出场并带布局动画的通知堆叠', en: 'A toast stack with enter, exit and layout animation' },
    category: 'micro',
    tags: ['toast', 'layout'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ToastStack,
  },
  {
    id: 'gesture-swipe-reveal',
    name: { zh: '滑动揭示操作', en: 'Swipe To Reveal' },
    description: { zh: '左滑露出操作的列表项', en: 'A list row that reveals actions when swiped left' },
    category: 'gesture',
    tags: ['swipe', 'drag'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SwipeReveal,
  },
  {
    id: 'micro-parallax-layers',
    name: { zh: '多层视差', en: 'Parallax Layers' },
    description: { zh: '指针驱动的多层景深位移', en: 'Pointer-driven multi-layer depth shift' },
    category: 'micro',
    tags: ['parallax', 'depth'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ParallaxLayers,
  },
  {
    id: 'micro-skeleton-swap',
    name: { zh: '骨架换内容', en: 'Skeleton To Content' },
    description: { zh: '骨架屏淡出切换为真实内容', en: 'A skeleton crossfading into real content' },
    category: 'loader',
    tags: ['skeleton', 'crossfade'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SkeletonSwap,
  },
  {
    id: 'micro-modal-scale',
    name: { zh: '模态缩放', en: 'Modal Scale' },
    description: { zh: '按钮放大成为模态背景的转场', en: 'A button scaling up into a modal backdrop' },
    category: 'transition',
    tags: ['modal', 'scale'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ModalScale,
  },
]

export default entries