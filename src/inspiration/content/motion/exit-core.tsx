import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { EntryDraft } from '@/lib/registry/types'
import { useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1]
const EASE_IN: [number, number, number, number] = [0.4, 0, 1, 1]
const EASE_BACK: [number, number, number, number] = [0.36, 0, 0.66, -0.56]

function useExitCycle(hold: number) {
  const reduced = useReducedMotion()
  const [visible, setVisible] = useState(true)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let inner = 0
    const outer = window.setTimeout(() => {
      setVisible(false)
      inner = window.setTimeout(() => setVisible(true), hold)
    }, 1900)
    return () => {
      window.clearTimeout(outer)
      window.clearTimeout(inner)
    }
  }, [hold, nonce])

  const replay = useCallback(() => {
    setVisible(true)
    setNonce((value) => value + 1)
  }, [])

  const dismiss = useCallback(() => {
    setVisible(false)
    setNonce((value) => value + 1)
  }, [])

  return { visible, reduced, replay, dismiss }
}

function exitTiming(reduced: boolean, duration: number): number {
  return reduced ? 0.14 : duration
}

function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="atlas-grid-bg relative grid h-24 w-full max-w-[15rem] place-items-center overflow-hidden rounded-lg border border-line bg-bg-alt">
      {children}
    </div>
  )
}

function ReplayTrigger({
  onClick,
  label,
}: {
  onClick: () => void
  label: string
}) {
  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onClick()
        }
      }}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.96 }}
      className="cursor-pointer select-none rounded-pill border border-line bg-surface-2 px-3 py-1 font-mono text-[10px] tracking-wide text-muted transition-colors hover:border-primary/60 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      {label}
    </motion.div>
  )
}

function FadeScaleDown() {
  const { visible, reduced, replay } = useExitCycle(700)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <AnimatePresence initial={false}>
          {visible ? (
            <motion.div
              key="fade-scale"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{
                opacity: 0,
                scale: 0.78,
                y: 6,
                transition: { duration: exitTiming(reduced, 0.55), ease: EASE_IN },
              }}
              transition={{ duration: 0.42, ease: EASE_OUT }}
              className="grid h-16 w-28 place-items-center rounded-lg bg-primary font-display text-xs font-semibold text-primary-fg"
            >
              Panel
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Stage>
      <ReplayTrigger onClick={replay} label="replay exit" />
    </div>
  )
}

const EXIT_DIRECTIONS = [
  { label: 'left', exit: { x: -190, y: 0 } },
  { label: 'right', exit: { x: 190, y: 0 } },
  { label: 'top', exit: { x: 0, y: -150 } },
  { label: 'bottom', exit: { x: 0, y: 150 } },
]

function SlideOutDirections() {
  const { visible, reduced, replay } = useExitCycle(800)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <div className="grid grid-cols-2 gap-2">
          <AnimatePresence initial={false}>
            {visible
              ? EXIT_DIRECTIONS.map((direction, index) => (
                  <motion.div
                    key={direction.label}
                    initial={{ opacity: 0, scale: 0.9, ...direction.exit }}
                    animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                    exit={{
                      opacity: 0,
                      ...direction.exit,
                      transition: {
                        duration: exitTiming(reduced, 0.48),
                        delay: exitTiming(reduced, index * 0.05),
                        ease: EASE_IN,
                      },
                    }}
                    transition={{ duration: 0.4, delay: index * 0.07, ease: EASE_OUT }}
                    className={cn(
                      'grid h-9 w-16 place-items-center rounded-md font-mono text-[10px] tracking-wide uppercase',
                      index % 2 === 0 ? 'bg-primary/80 text-primary-fg' : 'bg-accent/70 text-accent-fg',
                    )}
                  >
                    {direction.label}
                  </motion.div>
                ))
              : null}
          </AnimatePresence>
        </div>
      </Stage>
      <ReplayTrigger onClick={replay} label="replay exit" />
    </div>
  )
}

function CollapseHeight() {
  const { visible, reduced, replay } = useExitCycle(800)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <motion.div
          className="grid w-40"
          animate={{ gridTemplateRows: visible ? '1fr' : '0fr' }}
          transition={{ duration: exitTiming(reduced, 0.5), ease: visible ? EASE_OUT : EASE_IN }}
        >
          <div className="overflow-hidden">
            <motion.div
              className="flex flex-col gap-1.5 rounded-lg border border-line bg-surface p-2.5"
              animate={{ opacity: visible ? 1 : 0 }}
              transition={{ duration: exitTiming(reduced, 0.3) }}
            >
              <span className="h-2 w-1/2 rounded-full bg-primary/70" />
              <span className="h-1.5 w-full rounded-full bg-line-strong" />
              <span className="h-1.5 w-4/5 rounded-full bg-line-strong" />
            </motion.div>
          </div>
        </motion.div>
      </Stage>
      <span className="font-mono text-[10px] tracking-wide text-subtle uppercase">1fr → 0fr</span>
      <ReplayTrigger onClick={replay} label="toggle collapse" />
    </div>
  )
}

function ScaleToZeroSpin() {
  const { visible, reduced, replay } = useExitCycle(800)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <AnimatePresence initial={false}>
          {visible ? (
            <motion.div
              key="spin-zero"
              initial={{ opacity: 0, rotate: -60, scale: 0.6 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{
                opacity: 0,
                scale: 0,
                rotate: 540,
                transition: { duration: exitTiming(reduced, 0.6), ease: EASE_IN },
              }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              className="grid size-16 place-items-center rounded-lg bg-gradient-to-br from-primary to-accent font-display text-xs font-semibold text-primary-fg"
            >
              spin
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Stage>
      <ReplayTrigger onClick={replay} label="replay exit" />
    </div>
  )
}

function BlurOut() {
  const { visible, reduced, replay } = useExitCycle(750)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <AnimatePresence initial={false}>
          {visible ? (
            <motion.div
              key="blur-out"
              initial={{ opacity: 0, filter: 'blur(0px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={{
                opacity: 0,
                filter: 'blur(18px)',
                scale: 0.92,
                transition: { duration: exitTiming(reduced, 0.62), ease: EASE_IN },
              }}
              transition={{ duration: 0.36, ease: EASE_OUT }}
              className="grid h-14 w-32 place-items-center rounded-lg border border-line bg-surface-2 font-mono text-[11px] text-fg"
            >
              blur filter
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Stage>
      <ReplayTrigger onClick={replay} label="replay exit" />
    </div>
  )
}

const SHATTER_OFFSETS = [
  { x: -120, y: -90, rotate: -70 },
  { x: 0, y: -110, rotate: -20 },
  { x: 120, y: -90, rotate: 40 },
  { x: -140, y: -10, rotate: 90 },
  { x: 0, y: 10, rotate: 160 },
  { x: 140, y: -10, rotate: 220 },
  { x: -120, y: 90, rotate: -140 },
  { x: 0, y: 110, rotate: -60 },
  { x: 120, y: 90, rotate: 130 },
]

function ShatterExit() {
  const { visible, reduced, replay } = useExitCycle(900)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <div className="grid grid-cols-3 gap-1">
          <AnimatePresence initial={false}>
            {visible
              ? SHATTER_OFFSETS.map((shard, index) => (
                  <motion.span
                    key={`shard-${index}`}
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{
                      opacity: 0,
                      ...shard,
                      transition: {
                        duration: exitTiming(reduced, 0.62),
                        delay: exitTiming(reduced, (index % 3) * 0.04),
                        ease: EASE_IN,
                      },
                    }}
                    transition={{ duration: 0.34, delay: index * 0.025, ease: EASE_OUT }}
                    className="size-7 rounded-sm bg-primary/85"
                  />
                ))
              : null}
          </AnimatePresence>
        </div>
      </Stage>
      <ReplayTrigger onClick={replay} label="replay exit" />
    </div>
  )
}

function SwipeThrowExit() {
  const { visible, reduced, replay, dismiss } = useExitCycle(1100)
  const [direction, setDirection] = useState(1)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <AnimatePresence initial={false}>
          {visible ? (
            <motion.div
              key="swipe"
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.28}
              dragMomentum={false}
              dragSnapToOrigin
              animate={{ x: 0 }}
              onDragEnd={(_event, info) => {
                const projected = info.offset.x + info.velocity.x * 0.18
                if (Math.abs(projected) < 48) return
                setDirection(projected >= 0 ? 1 : -1)
                dismiss()
              }}
              exit={{
                x: direction * 240,
                opacity: 0,
                rotate: direction * 12,
                transition: { duration: exitTiming(reduced, 0.42), ease: EASE_IN },
              }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              className="grid h-16 w-36 cursor-grab place-items-center rounded-lg bg-accent/80 font-display text-xs font-semibold text-accent-fg active:cursor-grabbing"
            >
              drag me
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Stage>
      <span className="font-mono text-[10px] tracking-wide text-subtle uppercase">
        drag · throw
      </span>
      <ReplayTrigger onClick={replay} label="bring back" />
    </div>
  )
}

function ImplodeExit() {
  const { visible, reduced, replay } = useExitCycle(850)
  const pieces = 5
  const gap = 22

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <div className="flex items-center gap-[9px]">
          <AnimatePresence initial={false}>
            {visible
              ? Array.from({ length: pieces }, (_unused, index) => {
                  const offset = (index - (pieces - 1) / 2) * gap
                  return (
                    <motion.span
                      key={`implode-${index}`}
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{
                        opacity: 0,
                        x: -offset,
                        scale: 0.2,
                        rotate: offset * 2.4,
                        transition: {
                          duration: exitTiming(reduced, 0.45),
                          delay: exitTiming(reduced, (pieces - 1) / 2 - Math.abs(index - (pieces - 1) / 2) * 0.06),
                          ease: EASE_IN,
                        },
                      }}
                      transition={{ duration: 0.32, delay: index * 0.06, ease: EASE_OUT }}
                      className="size-6 rounded-sm bg-primary"
                    />
                  )
                })
              : null}
          </AnimatePresence>
          <span className="ml-1 size-1.5 shrink-0 rounded-full bg-accent" />
        </div>
      </Stage>
      <span className="font-mono text-[10px] tracking-wide text-subtle uppercase">converge</span>
      <ReplayTrigger onClick={replay} label="replay exit" />
    </div>
  )
}

function DissolveMaskExit() {
  const { visible, reduced, replay } = useExitCycle(900)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <AnimatePresence initial={false}>
          {visible ? (
            <motion.div
              key="dissolve"
              initial={{
                opacity: 1,
                maskImage: 'radial-gradient(circle at 50% 50%, var(--atlas-fg) 0%, var(--atlas-fg) 78%)',
              }}
              animate={{
                opacity: 1,
                maskImage: 'radial-gradient(circle at 50% 50%, var(--atlas-fg) 0%, var(--atlas-fg) 78%)',
              }}
              exit={{
                opacity: 1,
                maskImage: 'radial-gradient(circle at 50% 50%, var(--atlas-fg) 0%, var(--atlas-fg) 0%)',
                transition: { duration: exitTiming(reduced, 0.72), ease: EASE_IN },
              }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="grid h-16 w-32 place-items-center rounded-lg bg-primary font-mono text-[11px] text-primary-fg"
            >
              dissolve
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Stage>
      <span className="font-mono text-[10px] tracking-wide text-subtle uppercase">mask-image</span>
      <ReplayTrigger onClick={replay} label="replay exit" />
    </div>
  )
}

function BounceOutExit() {
  const { visible, reduced, replay } = useExitCycle(900)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <AnimatePresence initial={false}>
          {visible ? (
            <motion.div
              key="bounce-out"
              initial={{ opacity: 0, y: -60, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{
                opacity: 0,
                y: 190,
                scale: 0.82,
                transition: { duration: exitTiming(reduced, 0.72), ease: EASE_BACK },
              }}
              transition={{ duration: 0.5, ease: EASE_OUT }}
              className="grid h-11 w-24 place-items-center rounded-pill bg-accent font-mono text-[11px] text-accent-fg"
            >
              bounce out
            </motion.div>
          ) : null}
        </AnimatePresence>
        <span className="pointer-events-none absolute inset-x-6 bottom-4 h-px bg-line-strong" />
      </Stage>
      <span className="font-mono text-[10px] tracking-wide text-subtle uppercase">
        back.in ease
      </span>
      <ReplayTrigger onClick={replay} label="replay exit" />
    </div>
  )
}

function ClipTriangleClose() {
  const { visible, reduced, replay } = useExitCycle(900)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <AnimatePresence initial={false}>
          {visible ? (
            <motion.div
              key="triangle-close"
              initial={{ clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)', opacity: 0.2 }}
              animate={{
                clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
                opacity: 1,
              }}
              exit={{
                clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)',
                opacity: 0.2,
                transition: { duration: exitTiming(reduced, 0.6), ease: EASE_IN },
              }}
              transition={{ duration: 0.5, ease: EASE_OUT }}
              className="grid h-16 w-32 place-items-center rounded-lg bg-gradient-to-br from-primary to-accent font-display text-xs font-semibold text-primary-fg"
            >
              clip close
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Stage>
      <ReplayTrigger onClick={replay} label="replay exit" />
    </div>
  )
}

const SHRED_SIDES = [
  { clip: 'inset(0% 0% 0% 100%)', edge: 'left' },
  { clip: 'inset(0% 100% 0% 0%)', edge: 'right' },
  { clip: 'inset(100% 0% 0% 0%)', edge: 'top' },
  { clip: 'inset(0% 0% 100% 0%)', edge: 'bottom' },
]

function ShredExit() {
  const { visible, reduced, replay } = useExitCycle(900)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <Stage>
        <div className="flex h-16 w-36 overflow-hidden">
          <AnimatePresence initial={false}>
            {visible
              ? SHRED_SIDES.map((strip, index) => (
                  <motion.span
                    key={`strip-${index}`}
                    className={cn(
                      'h-full flex-1',
                      index % 2 === 0 ? 'bg-primary/85' : 'bg-accent/70',
                    )}
                    initial={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
                    animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
                    exit={{
                      clipPath: strip.clip,
                      x: index === 0 ? -46 : index === 1 ? 46 : 0,
                      y: index === 2 ? -46 : index === 3 ? 46 : 0,
                      opacity: 0,
                      transition: {
                        duration: exitTiming(reduced, 0.5),
                        delay: exitTiming(reduced, index * 0.06),
                        ease: EASE_IN,
                      },
                    }}
                    transition={{ duration: 0.36, delay: index * 0.05, ease: EASE_OUT }}
                  />
                ))
              : null}
          </AnimatePresence>
        </div>
      </Stage>
      <span className="font-mono text-[10px] tracking-wide text-subtle uppercase">
        clip-path strips
      </span>
      <ReplayTrigger onClick={replay} label="replay exit" />
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'exit-fade-scale-down',
    name: { zh: '淡出缩小', en: 'Fade And Scale Down' },
    description: {
      zh: '最通用的退场：透明度归零并缩到 0.78',
      en: 'The universal exit: opacity to zero while scaling down to 0.78',
    },
    category: 'exit',
    tags: ['fade', 'scale', 'motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: FadeScaleDown,
  },
  {
    id: 'exit-slide-four-directions',
    name: { zh: '四向滑出', en: 'Slide Out Four Directions' },
    description: {
      zh: '四个卡片沿各自方向滑出并错开延迟',
      en: 'Four cards leave along their own axis with a staggered delay',
    },
    category: 'exit',
    tags: ['slide', 'stagger', 'grid'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SlideOutDirections,
  },
  {
    id: 'exit-collapse-height',
    name: { zh: '高度塌陷', en: 'Collapse Height' },
    description: {
      zh: '用 grid-template-rows 从 1fr 到 0fr 收掉任意高度',
      en: 'grid-template-rows goes 1fr to 0fr so any content height collapses',
    },
    category: 'exit',
    tags: ['clip', 'grid', 'motion'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: CollapseHeight,
  },
  {
    id: 'exit-scale-zero-spin',
    name: { zh: '旋转归零', en: 'Scale To Zero' },
    description: {
      zh: '缩放到 0 并旋转 540 度退出',
      en: 'Scales to zero while spinning through 540 degrees on the way out',
    },
    category: 'exit',
    tags: ['scale', 'loop', 'motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ScaleToZeroSpin,
  },
  {
    id: 'exit-blur-out',
    name: { zh: '模糊消散', en: 'Blur Out' },
    description: {
      zh: 'filter blur 推到 18px 并同步降透明度',
      en: 'Pushes filter blur to 18px while fading opacity in step',
    },
    category: 'exit',
    tags: ['blur', 'fade', 'motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: BlurOut,
  },
  {
    id: 'exit-shatter-pieces',
    name: { zh: '碎裂退场', en: 'Shatter Into Pieces' },
    description: {
      zh: '九块碎片按预设矢量向外炸开',
      en: 'Nine shards burst outward along preset vectors',
    },
    category: 'exit',
    tags: ['stagger', 'grid', 'motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ShatterExit,
  },
  {
    id: 'exit-swipe-throw',
    name: { zh: '拖拽甩出', en: 'Swipe Away' },
    description: {
      zh: '拖拽位移加速度投影决定甩出方向与速度',
      en: 'Drag offset plus projected velocity picks the throw direction and speed',
    },
    category: 'exit',
    tags: ['drag', 'slide', 'motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SwipeThrowExit,
  },
  {
    id: 'exit-implode',
    name: { zh: '内爆塌缩', en: 'Implode' },
    description: {
      zh: '元素向中轴汇聚，外侧先走内侧后走',
      en: 'Elements converge on the centre axis, the outside ones leaving first',
    },
    category: 'exit',
    tags: ['scale', 'stagger', 'spring'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ImplodeExit,
  },
  {
    id: 'exit-dissolve-mask',
    name: { zh: '遮罩溶解', en: 'Dissolve Via Mask' },
    description: {
      zh: 'radial-gradient 遮罩半径收缩到 0 实现溶解',
      en: 'A radial-gradient mask shrinks to zero radius to dissolve the surface',
    },
    category: 'exit',
    tags: ['mask', 'fade', 'motion'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: DissolveMaskExit,
  },
  {
    id: 'exit-bounce-back-in',
    name: { zh: '回弹退场', en: 'Bounce Back Out' },
    description: {
      zh: 'back.in 缓动反向使用，落地前先向上蓄力',
      en: 'back.in runs in reverse so the element loads upward before it lands',
    },
    category: 'exit',
    tags: ['spring', 'slide', 'motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: BounceOutExit,
  },
  {
    id: 'exit-clip-triangle-close',
    name: { zh: '三角闭合', en: 'Clip Triangle Close' },
    description: {
      zh: 'clip-path polygon 四个点收拢到画面中心',
      en: 'Four clip-path polygon points collapse into the centre of the frame',
    },
    category: 'exit',
    tags: ['clip', 'scale', 'motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ClipTriangleClose,
  },
  {
    id: 'exit-shred-strips',
    name: { zh: '条带撕碎', en: 'Shred Strips' },
    description: {
      zh: '四条带各自 inset 收边并朝外位移',
      en: 'Each of four strips insets its own edge and drifts outward',
    },
    category: 'exit',
    tags: ['clip', 'stagger', 'grid'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ShredExit,
  },
]

export default entries