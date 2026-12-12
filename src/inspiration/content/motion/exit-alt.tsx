import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { EntryDraft } from '@/lib/registry/types'
import { useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

gsap.registerPlugin(useGSAP)

const EASE_IN: [number, number, number, number] = [0.7, 0, 0.84, 0]
const EASE_EXIT: [number, number, number, number] = [0.55, 0, 0.85, 0.35]

function useExitCycle(
  restMs: number,
  exitMs: number,
  reduced: boolean,
): { gone: boolean; nonce: number } {
  const [gone, setGone] = useState(false)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (reduced) {
      setGone(false)
      return
    }
    const hide = window.setTimeout(() => setGone(true), restMs)
    const show = window.setTimeout(() => {
      setGone(false)
      setNonce((value) => value + 1)
    }, restMs + exitMs)
    return () => {
      window.clearTimeout(hide)
      window.clearTimeout(show)
    }
  }, [nonce, restMs, exitMs, reduced])

  return { gone, nonce }
}

const COLLAPSE_ROWS = [
  { id: 'a', label: 'Replay buffer', width: 28 },
  { id: 'b', label: 'Session cache', width: 22 },
  { id: 'c', label: 'Index shards', width: 16 },
]

function CollapseFade() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1700, 620, reduced)

  return (
    <div className="flex h-full w-full items-center justify-center px-4">
      <div className="w-full max-w-[13rem]">
        {COLLAPSE_ROWS.map((row, index) => (
          <motion.div
            key={row.id}
            initial={{ height: 30, opacity: 1, marginBottom: 4 }}
            animate={{
              height: gone ? 0 : 30,
              opacity: gone ? 0 : 1,
              marginBottom: gone ? -4 : 4,
            }}
            transition={{
              duration: reduced ? 0.12 : 0.5,
              delay: reduced ? 0 : index * 0.13,
              ease: EASE_IN,
            }}
          >
            <div className="flex h-[30px] items-center justify-between gap-2 rounded-sm border border-line bg-surface px-2.5">
              <span className="truncate font-mono text-[11px] text-fg">{row.label}</span>
              <span
                className="h-1.5 shrink-0 rounded-full bg-primary/60"
                style={{ width: `${row.width}px` }}
              />
            </div>
          </motion.div>
        ))}
        <span className="mt-2 block text-center font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
          height → 0 + fade
        </span>
      </div>
    </div>
  )
}

const CLIP_ROWS = [
  { id: 'a', label: 'Draft', width: 34 },
  { id: 'b', label: 'Review', width: 26 },
  { id: 'c', label: 'Shipped', width: 18 },
]

function ClipSlideUp() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1700, 700, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4">
      <div className="relative h-24 w-full max-w-[13rem] overflow-hidden rounded-lg border border-line bg-bg-alt">
        <motion.div
          className="flex h-full flex-col justify-center gap-2 p-3"
          initial={{ y: '0%' }}
          animate={{ y: gone ? '-104%' : '0%' }}
          transition={{ duration: reduced ? 0.12 : 0.62, ease: EASE_IN }}
        >
          {CLIP_ROWS.map((row) => (
            <div key={row.id} className="flex items-center gap-2">
              <span className="size-1.5 shrink-0 rounded-full bg-primary" />
              <span className="font-mono text-[10px] text-fg">{row.label}</span>
              <span
                className="ml-auto h-1.5 rounded-full bg-primary/45"
                style={{ width: `${row.width}px` }}
              />
            </div>
          ))}
        </motion.div>
        <motion.span
          className="absolute inset-x-0 bottom-0 h-px origin-left bg-primary"
          initial={{ scaleX: 1, opacity: 0.85 }}
          animate={{ scaleX: gone ? 0 : 1, opacity: gone ? 0 : 0.85 }}
          transition={{ duration: reduced ? 0.12 : 0.62, ease: EASE_IN }}
        />
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        clip · translateY -104%
      </span>
    </div>
  )
}

const ROTATE_TILES = [
  { id: 'a', className: 'bg-primary' },
  { id: 'b', className: 'bg-accent' },
  { id: 'c', className: 'bg-primary/65' },
]

function RotateFadeOut() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1700, 900, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4">
      <div className="relative grid size-20 place-items-center">
        <svg viewBox="0 0 80 80" className="absolute inset-0 size-full" fill="none" aria-hidden>
          <circle
            cx="40"
            cy="40"
            r="31"
            stroke="var(--atlas-border)"
            strokeWidth="0.8"
            strokeDasharray="2.5 4"
          />
          <motion.circle
            cx="40"
            cy="40"
            r="31"
            stroke="var(--atlas-primary)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="195"
            initial={{ strokeDashoffset: 0, opacity: 0.9 }}
            animate={{ strokeDashoffset: gone ? 195 : 0, opacity: gone ? 0 : 0.9 }}
            transition={{ duration: reduced ? 0.12 : 0.9, ease: EASE_EXIT }}
          />
        </svg>
        <div className="flex gap-1">
          {ROTATE_TILES.map((tile, index) => (
            <motion.span
              key={tile.id}
              className={cn('size-5 rounded-xs', tile.className)}
              initial={{ opacity: 1, rotate: 0, scale: 1 }}
              animate={{ opacity: gone ? 0 : 1, rotate: gone ? -540 : 0, scale: gone ? 0.4 : 1 }}
              transition={{
                duration: reduced ? 0.12 : 0.9,
                delay: reduced ? 0 : index * 0.15,
                ease: EASE_EXIT,
              }}
            />
          ))}
        </div>
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        rotate -540° + fade
      </span>
    </div>
  )
}

function ScaleToZeroElastic() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1700, 1200, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <div className="relative grid size-20 place-items-center">
        <span className="absolute inset-0 rounded-full border border-line" />
        <span className="absolute inset-3 rounded-full border border-line" />
        <motion.span
          className="relative size-8 rounded-md bg-gradient-to-br from-primary to-accent"
          initial={{ scale: 1, opacity: 1 }}
          animate={{ scale: gone ? 0 : 1, opacity: gone ? 0 : 1 }}
          transition={
            reduced
              ? { duration: 0.12 }
              : { type: 'spring', stiffness: 200, damping: 12, mass: 0.8 }
          }
        />
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        spring 200/12
      </span>
    </div>
  )
}

const FLY_TARGETS = [
  { id: 'a', dx: -60, dy: -42 },
  { id: 'b', dx: 2, dy: -60 },
  { id: 'c', dx: 62, dy: -32 },
]

function FlyOutToTarget() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      if (reduced) return
      const chips = root.querySelectorAll<HTMLElement>('[data-chip]')
      const ring = root.querySelector<HTMLElement>('[data-ring]')
      if (chips.length === 0 || !ring) return

      const timeline = gsap.timeline({ repeat: -1, repeatDelay: 1.7, delay: 0.2 })
      timeline
        .fromTo(
          chips,
          { x: 0, y: 0, autoAlpha: 1 },
          {
            x: (index) => FLY_TARGETS[index].dx,
            y: (index) => FLY_TARGETS[index].dy,
            autoAlpha: 0,
            duration: 0.7,
            ease: 'power2.in',
            stagger: 0.11,
          },
          0,
        )
        .fromTo(
          ring,
          { scale: 1, autoAlpha: 0.9 },
          { scale: 1.55, autoAlpha: 0, duration: 0.5, ease: 'power2.out' },
          0.46,
        )
      return () => timeline.kill()
    },
    { scope, dependencies: [reduced] },
  )

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4">
      <div
        ref={scope}
        className="relative flex h-24 w-full max-w-[13rem] items-end justify-center gap-2 overflow-hidden rounded-lg border border-line bg-bg-alt"
      >
        <span className="absolute inset-x-3 top-2.5 h-px bg-line-strong" />
        <span className="absolute inset-x-3 bottom-6 h-px bg-line-strong" />
        <span
          data-ring
          className="absolute bottom-6 left-1/2 size-5 -translate-x-1/2 rounded-full border-2 border-accent"
        />
        {[0, 1, 2].map((index) => (
          <span
            key={FLY_TARGETS[index].id}
            data-chip
            className={cn('size-6 rounded-sm', index === 1 ? 'bg-accent' : 'bg-primary')}
          />
        ))}
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        gsap · 汇聚到目标环
      </span>
    </div>
  )
}

const DISSOLVE_WORDS = 'Typography carries the rhythm of every interface'.split(' ')

function DissolveBlur() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1800, 1000, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-5">
      <p className="max-w-[15rem] text-center font-display text-[13px] leading-relaxed text-fg">
        {DISSOLVE_WORDS.map((word, index) => (
          <motion.span
            key={word}
            className="mr-1.5 inline-block"
            initial={{ filter: 'blur(0px)', opacity: 1, y: 0, scale: 1 }}
            animate={{
              filter: gone ? 'blur(9px)' : 'blur(0px)',
              opacity: gone ? 0 : 1,
              y: gone ? -7 : 0,
              scale: gone ? 0.93 : 1,
            }}
            transition={{
              duration: reduced ? 0.12 : 0.86,
              delay: reduced ? 0 : index * 0.06,
              ease: EASE_IN,
            }}
          >
            {word}
          </motion.span>
        ))}
      </p>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        blur 0 → 9px
      </span>
    </div>
  )
}

const GRID_COLUMNS = 5
const GRID_ROWS = 3
const GRID_CELLS = Array.from({ length: GRID_COLUMNS * GRID_ROWS }, (_, index) => index)

function GridCollapse() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1800, 900, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <div className="grid w-full max-w-[13rem] grid-cols-5 gap-1.5">
        {GRID_CELLS.map((index) => {
          const column = index % GRID_COLUMNS
          const row = Math.floor(index / GRID_COLUMNS)
          const toCentreX = (GRID_COLUMNS - 1) / 2 - column
          const toCentreY = (GRID_ROWS - 1) / 2 - row
          const distance = Math.hypot(toCentreX, toCentreY)
          return (
            <motion.span
              key={index}
              className={cn(
                'aspect-[4/3] rounded-xs',
                index % 3 === 0 ? 'bg-primary' : 'bg-primary/45',
              )}
              initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
              animate={{
                x: gone ? toCentreX * 26 : 0,
                y: gone ? toCentreY * 26 : 0,
                scale: gone ? 0.12 : 1,
                opacity: gone ? 0 : 1,
              }}
              transition={{
                duration: reduced ? 0.12 : 0.68,
                delay: reduced ? 0 : distance * 0.055,
                ease: EASE_IN,
              }}
            />
          )
        })}
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        15 格 · 距离错峰
      </span>
    </div>
  )
}

function WipeOutEdge() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1800, 800, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4">
      <div className="relative h-24 w-full max-w-[13rem] overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex h-full flex-col justify-center gap-2 p-3">
          <span className="font-display text-[13px] font-semibold text-fg">Wipe out</span>
          {[86, 62, 44].map((width) => (
            <span
              key={width}
              className="h-1.5 rounded-full bg-primary/40"
              style={{ width: `${width}%` }}
            />
          ))}
        </div>
        <motion.span
          className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-bg via-bg to-transparent"
          initial={{ x: '-100%' }}
          animate={{ x: gone ? '100%' : '-100%' }}
          transition={{ duration: reduced ? 0.12 : 0.74, ease: EASE_IN }}
        />
        <motion.span
          className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-r from-transparent via-bg to-bg"
          initial={{ x: '100%' }}
          animate={{ x: gone ? '-100%' : '100%' }}
          transition={{ duration: reduced ? 0.12 : 0.74, ease: EASE_IN }}
        />
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        双向软边覆盖
      </span>
    </div>
  )
}

function DropOutBounce() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      if (reduced) return
      const tiles = root.querySelectorAll<HTMLElement>('[data-drop]')
      const shadow = root.querySelector<HTMLElement>('[data-shadow]')
      if (tiles.length === 0 || !shadow) return

      const timeline = gsap.timeline({ repeat: -1, repeatDelay: 1.6, delay: 0.2 })
      timeline
        .fromTo(
          tiles,
          { y: 0, autoAlpha: 1 },
          { y: 118, autoAlpha: 0, duration: 0.84, ease: 'bounce.out', stagger: 0.1 },
          0,
        )
        .fromTo(
          shadow,
          { scaleX: 1, autoAlpha: 0.6 },
          { scaleX: 0.42, autoAlpha: 0, duration: 0.5, ease: 'power2.in' },
          0.18,
        )
      return () => timeline.kill()
    },
    { scope, dependencies: [reduced] },
  )

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4">
      <div
        ref={scope}
        className="relative flex h-24 w-full max-w-[13rem] items-center justify-center gap-2 overflow-hidden rounded-lg border border-line bg-bg-alt"
      >
        <span data-shadow className="absolute bottom-2.5 h-1.5 w-14 rounded-pill bg-line-strong" />
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            data-drop
            className={cn('size-7 rounded-sm', index === 1 ? 'bg-accent' : 'bg-primary')}
          />
        ))}
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        gsap bounce.out
      </span>
    </div>
  )
}

const SCATTER_TILES = [
  { id: 'a', dx: -70, dy: -30, rotate: -140 },
  { id: 'b', dx: 12, dy: -52, rotate: 96 },
  { id: 'c', dx: 72, dy: -18, rotate: 168 },
  { id: 'd', dx: -54, dy: 12, rotate: -72 },
  { id: 'e', dx: 2, dy: 4, rotate: 42 },
  { id: 'f', dx: 62, dy: 22, rotate: 124 },
  { id: 'g', dx: -30, dy: 46, rotate: -108 },
  { id: 'h', dx: 38, dy: 48, rotate: 78 },
]

function ScatterOut() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1800, 1000, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4">
      <div className="grid h-24 w-full max-w-[13rem] grid-cols-4 content-center gap-2 overflow-hidden rounded-lg border border-line bg-bg-alt">
        {SCATTER_TILES.map((tile, index) => (
          <motion.span
            key={tile.id}
            className="mx-auto h-5 w-5 rounded-xs bg-primary"
            initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
            animate={{
              x: gone ? tile.dx : 0,
              y: gone ? tile.dy : 0,
              rotate: gone ? tile.rotate : 0,
              opacity: gone ? 0 : 1,
            }}
            transition={{
              duration: reduced ? 0.12 : 0.82,
              delay: reduced ? 0 : index * 0.05,
              ease: EASE_IN,
            }}
          />
        ))}
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        8 组矢量 · 抛射加自旋
      </span>
    </div>
  )
}

function FoldShut3D() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1800, 900, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 [perspective:1000px]">
      <div className="relative h-24 w-28 [transform-style:preserve-3d]">
        <motion.div
          className="absolute inset-x-0 bottom-0 h-1/2 origin-bottom rounded-b-md border border-line bg-surface"
          initial={{ rotateX: 0, opacity: 1 }}
          animate={{ rotateX: gone ? 90 : 0, opacity: gone ? 0.6 : 1 }}
          transition={{ duration: reduced ? 0.12 : 0.54, ease: EASE_IN }}
        >
          <span className="grid h-full place-items-center font-mono text-[9px] tracking-[0.2em] text-subtle uppercase">
            lower
          </span>
        </motion.div>
        <motion.div
          className="absolute inset-x-0 top-0 h-1/2 origin-top rounded-t-md bg-primary"
          initial={{ rotateX: 0, opacity: 1 }}
          animate={{ rotateX: gone ? -90 : 0, opacity: gone ? 0.8 : 1 }}
          transition={{
            duration: reduced ? 0.12 : 0.54,
            delay: reduced ? 0 : 0.12,
            ease: EASE_IN,
          }}
        >
          <span className="grid h-full place-items-center font-mono text-[9px] tracking-[0.2em] text-primary-fg uppercase">
            upper
          </span>
        </motion.div>
        <motion.span
          className="absolute inset-x-0 top-1/2 h-px bg-accent"
          initial={{ opacity: 1 }}
          animate={{ opacity: gone ? 0 : 1 }}
          transition={{ duration: reduced ? 0.12 : 0.34, delay: 0.4, ease: EASE_IN }}
        />
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        preserve-3d · ±90°
      </span>
    </div>
  )
}

function PixelateOut() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1900, 1000, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <div className="grid size-24 grid-cols-6 grid-rows-6 overflow-hidden rounded-md bg-surface">
        {Array.from({ length: 36 }, (_, index) => (
          <motion.span
            key={index}
            className={cn(
              'h-full w-full border border-line/60',
              index % 5 === 0 ? 'bg-primary/70' : 'bg-primary/20',
            )}
            initial={{ opacity: 1, scale: 1 }}
            animate={
              gone
                ? { opacity: [1, 1, 0.55, 0], scale: [1, 1, 0.86, 0.4] }
                : { opacity: 1, scale: 1 }
            }
            transition={{
              duration: reduced ? 0.12 : 0.9,
              times: [0, 0.4, 0.72, 1],
              delay: reduced ? 0 : (index % 6) * 0.032 + Math.floor(index / 6) * 0.016,
              ease: 'linear',
            }}
          />
        ))}
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        stepped scale · linear
      </span>
    </div>
  )
}

const SPIN_RINGS = [
  {
    id: 'outer',
    className: 'size-20 rounded-full border-2 border-dashed border-line-strong',
    spin: 460,
  },
  {
    id: 'mid',
    className: 'size-14 rounded-full border-2 border-dashed border-accent/60',
    spin: -620,
  },
  { id: 'core', className: 'size-8 rounded-md bg-primary', spin: 900 },
]

function SpinOutShrink() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1800, 1000, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <div className="relative grid size-24 place-items-center">
        {SPIN_RINGS.map((ring) => (
          <motion.span
            key={ring.id}
            className={cn('absolute', ring.className)}
            initial={{ rotate: 0, scale: 1, opacity: 1 }}
            animate={{
              rotate: gone ? ring.spin : 0,
              scale: gone ? 0.2 : 1,
              opacity: gone ? 0 : 1,
            }}
            transition={{ duration: reduced ? 0.12 : 0.96, ease: EASE_IN }}
          />
        ))}
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        三环异速 · 460 / -620 / 900°
      </span>
    </div>
  )
}

function MaskOutCircle() {
  const reduced = useReducedMotion()
  const { gone } = useExitCycle(1800, 950, reduced)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4">
      <div className="relative h-24 w-full max-w-[13rem]">
        <motion.div
          className="absolute inset-0 flex flex-col justify-center gap-2 rounded-lg border border-line bg-surface p-3"
          initial={{ clipPath: 'circle(76% at 26% 30%)' }}
          animate={{ clipPath: gone ? 'circle(0% at 26% 30%)' : 'circle(76% at 26% 30%)' }}
          transition={{ duration: reduced ? 0.12 : 0.9, ease: EASE_IN }}
        >
          <span className="font-display text-[13px] font-semibold text-fg">Mask out</span>
          {[84, 58, 40].map((width) => (
            <span
              key={width}
              className="h-1.5 rounded-full bg-primary/40"
              style={{ width: `${width}%` }}
            />
          ))}
        </motion.div>
        <motion.span
          className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent"
          style={{ left: '26%', top: '30%' }}
          initial={{ scale: 1, opacity: 0.9 }}
          animate={{ scale: gone ? 4 : 1, opacity: gone ? 0 : 0.9 }}
          transition={{ duration: reduced ? 0.12 : 0.9, ease: EASE_IN }}
        />
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        clip-path circle 76% → 0
      </span>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'alt-exit-collapse-fade',
    name: { zh: '折叠淡出', en: 'Collapse and Fade' },
    description: {
      zh: '高度收到 0 并吸收外边距，让行真正退出布局流',
      en: 'Height collapses to zero while the margin is absorbed so the row leaves the layout',
    },
    category: 'exit',
    tags: ['height', 'fade'],
    engines: ['motion'],
    deps: ['motion'],
    demo: CollapseFade,
  },
  {
    id: 'alt-exit-clip-slide-up',
    name: { zh: '裁剪上滑退场', en: 'Slide Up Behind Clip' },
    description: {
      zh: '内容整体上移超出 overflow 容器而被裁掉，只留一条收束线',
      en: 'The panel slides past the top of its overflow container and is clipped away',
    },
    category: 'exit',
    tags: ['clip', 'slide'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ClipSlideUp,
  },
  {
    id: 'alt-exit-rotate-fade',
    name: { zh: '旋转淡出', en: 'Rotate Out and Fade' },
    description: {
      zh: '纯旋转 -540° 淡出，同步放一圈 stroke-dashoffset 收束的指示环',
      en: 'A pure -540 degree rotation and fade, closed by a stroke-dashoffset progress ring',
    },
    category: 'exit',
    tags: ['rotate', 'fade', 'svg'],
    engines: ['motion', 'svg'],
    deps: ['motion'],
    demo: RotateFadeOut,
  },
  {
    id: 'alt-exit-scale-zero-spring',
    name: { zh: '弹性缩零', en: 'Scale to Zero Spring' },
    description: {
      zh: '欠阻尼 spring 缩到 0，收尾阶段的来回就是弹性余振',
      en: 'An underdamped spring scales to zero and its trailing wobble is the residual settle',
    },
    category: 'exit',
    tags: ['scale', 'spring'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ScaleToZeroElastic,
  },
  {
    id: 'alt-exit-fly-to-target',
    name: { zh: '飞向目标点', en: 'Fly Out To Target' },
    description: {
      zh: '三个色块沿各自矢量飞向落点，收进同一枚收缩的命中环',
      en: 'Three chips fly along their own vectors and land inside one collapsing hit ring',
    },
    category: 'exit',
    tags: ['path', 'gsap', 'stagger'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: FlyOutToTarget,
  },
  {
    id: 'alt-exit-dissolve-blur',
    name: { zh: '逐词溶解', en: 'Dissolve With Blur' },
    description: {
      zh: '逐词提高高斯模糊并同时位移淡出，形成颗粒状溶解',
      en: 'A rising Gaussian blur per word dissolves the sentence into a grainy fade',
    },
    category: 'exit',
    tags: ['blur', 'text', 'stagger'],
    engines: ['motion'],
    deps: ['motion'],
    demo: DissolveBlur,
  },
  {
    id: 'alt-exit-grid-collapse',
    name: { zh: '网格向心坍缩', en: 'Grid Collapse' },
    description: {
      zh: '每个格子按到中心的欧氏距离错峰，向中心收缩并消失',
      en: 'Each cell offsets by its Euclidean distance to the centre and shrinks out',
    },
    category: 'exit',
    tags: ['grid', 'collapse'],
    engines: ['motion'],
    deps: ['motion'],
    demo: GridCollapse,
  },
  {
    id: 'alt-exit-gradient-wipe',
    name: { zh: '渐变边缘擦除', en: 'Gradient Edge Wipe' },
    description: {
      zh: '两块带渐变软边的遮片对向推进，用边缘取代硬切做覆盖',
      en: 'Two gradient-edged covers advance toward each other instead of hard-cutting',
    },
    category: 'exit',
    tags: ['gradient', 'clip'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: WipeOutEdge,
  },
  {
    id: 'alt-exit-drop-bounce',
    name: { zh: '弹跳坠出', en: 'Drop Out With Bounce' },
    description: {
      zh: 'GSAP bounce.out 让色块坠出容器，落地弹跳后淡出',
      en: 'GSAP bounce.out drops the tiles past the floor and fades them after the bounce',
    },
    category: 'exit',
    tags: ['bounce', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: DropOutBounce,
  },
  {
    id: 'alt-exit-scatter-out',
    name: { zh: '四散退场', en: 'Scatter Out' },
    description: {
      zh: '每个方块按预设矢量朝不同方向抛射并附带自旋',
      en: 'Every square is thrown along its own vector with an added spin',
    },
    category: 'exit',
    tags: ['scatter', 'stagger'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ScatterOut,
  },
  {
    id: 'alt-exit-fold-shut',
    name: { zh: '对折闭合', en: 'Fold Shut In 3D' },
    description: {
      zh: '上下两半绕各自原点 rotateX 合拢，接缝线随后消失',
      en: 'Top and bottom halves fold shut around their own origins and the seam line fades',
    },
    category: 'exit',
    tags: ['3d', 'perspective'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: FoldShut3D,
  },
  {
    id: 'alt-exit-pixelate-out',
    name: { zh: '像素化消散', en: 'Pixelate Out' },
    description: {
      zh: 'times 关键帧把每个像素的缩放切成阶梯，形成逐级消散',
      en: 'times keyframes quantise each pixel scale into steps for a progressive dissolve',
    },
    category: 'exit',
    tags: ['steps', 'grid', 'scale'],
    engines: ['motion'],
    deps: ['motion'],
    demo: PixelateOut,
  },
  {
    id: 'alt-exit-spin-shrink',
    name: { zh: '异速旋转收缩', en: 'Spin Out and Shrink' },
    description: {
      zh: '三层同心环以不同角速度自旋，同时向中心收缩至消失',
      en: 'Three concentric rings spin at different rates while collapsing toward the centre',
    },
    category: 'exit',
    tags: ['rotate', 'scale'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SpinOutShrink,
  },
  {
    id: 'alt-exit-mask-circle',
    name: { zh: '圆形遮罩退场', en: 'Mask Out With Circle' },
    description: {
      zh: 'clip-path circle 从 76% 收到 0，焦点环同步放大消散',
      en: 'A clip-path circle tightens from 76 percent to zero as the focus ring expands',
    },
    category: 'exit',
    tags: ['clip-path', 'circle'],
    engines: ['motion'],
    deps: ['motion'],
    demo: MaskOutCircle,
  },
]

export default entries
