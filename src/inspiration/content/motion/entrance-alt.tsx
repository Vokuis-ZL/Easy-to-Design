import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { EntryDraft } from '@/lib/registry/types'
import { useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

gsap.registerPlugin(useGSAP)

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1]
const EASE_GLIDE: [number, number, number, number] = [0.22, 1, 0.36, 1]
const EASE_UNROLL: [number, number, number, number] = [0.33, 1, 0.68, 1]

const RISE_LINES = [
  ['Every', 'frame', 'is', 'a', 'decision'],
  ['about', 'weight', 'and', 'time'],
]

function WordMaskRise() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <div className="flex flex-col items-center [perspective:700px]">
        {RISE_LINES.map((words, lineIndex) => (
          <div key={lineIndex} className="flex flex-wrap items-baseline justify-center gap-x-1.5">
            {words.map((word, wordIndex) => (
              <span key={word} className="inline-block overflow-hidden py-px">
                <motion.span
                  className="block font-display text-[13px] font-semibold tracking-tight text-fg"
                  initial={{ y: '120%', rotateX: -26, opacity: 0 }}
                  animate={{ y: '0%', rotateX: 0, opacity: 1 }}
                  transition={{
                    duration: 0.82,
                    delay: 0.05 + lineIndex * 0.19 + wordIndex * 0.045,
                    ease: EASE_OUT,
                  }}
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </div>
        ))}
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        per-word overflow mask
      </span>
    </div>
  )
}

const ACCORDION_ROWS = [
  { id: 'timing', title: 'Timing', body: 'Easing before distance.' },
  { id: 'stagger', title: 'Stagger', body: 'Offsets grow with travel.' },
  { id: 'origin', title: 'Origin', body: 'Start where the eye rests.' },
]

function AccordionHeightReveal() {
  const [open, setOpen] = useState<string | null>('timing')
  const reduced = useReducedMotion()
  const duration = reduced ? 0 : 0.5

  return (
    <div className="flex h-full w-full flex-col items-center justify-center px-4">
      <div className="w-full max-w-[14rem] overflow-hidden rounded-lg border border-line bg-surface">
        {ACCORDION_ROWS.map((row) => {
          const isOpen = open === row.id
          return (
            <div key={row.id} className="border-b border-line last:border-b-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : row.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-0.5 text-left transition-colors hover:bg-surface-2"
              >
                <span className="font-display text-[12px] font-semibold text-fg">{row.title}</span>
                <motion.span
                  className="text-muted"
                  initial={false}
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration, ease: EASE_OUT }}
                >
                  <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                    <path
                      d="M2.5 4.6 L6 8 L9.5 4.6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    key="body"
                    className="overflow-hidden"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration, ease: EASE_OUT }}
                  >
                    <p className="px-3 pb-1.5 text-[11px] leading-snug text-muted">{row.body}</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
      <span className="mt-2 font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        height auto · 500ms
      </span>
    </div>
  )
}

interface OriginSpec {
  id: string
  origin: string
  dot: string
  fill: string
}

const ORIGIN_SPECS: OriginSpec[] = [
  { id: 'tl', origin: 'left top', dot: 'left-1 top-1', fill: 'bg-primary' },
  { id: 'cc', origin: 'center center', dot: 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2', fill: 'bg-accent' },
  { id: 'br', origin: 'right bottom', dot: 'right-1 bottom-1', fill: 'bg-primary' },
  { id: 'tr', origin: 'right top', dot: 'right-1 top-1', fill: 'bg-accent' },
  { id: 'bl', origin: 'left bottom', dot: 'left-1 bottom-1', fill: 'bg-accent' },
  { id: 'tc', origin: 'center top', dot: 'left-1/2 top-1 -translate-x-1/2', fill: 'bg-primary' },
]

function OriginScale() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4">
      <div className="grid w-full max-w-[13rem] grid-cols-3 gap-2">
        {ORIGIN_SPECS.map((spec, index) => (
          <div key={spec.id} className="relative aspect-[3/2]">
            <motion.span
              className={cn('absolute inset-0 rounded-sm border border-line', spec.fill)}
              style={{ transformOrigin: spec.origin }}
              initial={{ scale: 0.06, opacity: 0, rotate: -14 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.7, delay: 0.06 + index * 0.08, ease: EASE_OUT }}
            />
            <motion.span
              className={cn('absolute z-10 size-1.5 rounded-full bg-fg', spec.dot)}
              initial={false}
              animate={{ scale: [0, 1] }}
              transition={{ duration: 0.3, delay: 0.34 + index * 0.08, ease: 'backOut' }}
            />
          </div>
        ))}
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        transform-origin · scale 0.06 → 1
      </span>
    </div>
  )
}

const FLY_LINES = [
  { id: 'head', label: 'Motion is a material', side: 'left', width: 90 },
  { id: 'rule', label: '', side: 'right', width: 44 },
  { id: 'body', label: 'Tune weight, distance', side: 'left', width: 78 },
  { id: 'tag', label: 'Stagger 0.08s', side: 'right', width: 54 },
]

function FlyInOvershoot() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      if (reduced) return
      const fromLeft = root.querySelectorAll<HTMLElement>('[data-fly-left]')
      const fromRight = root.querySelectorAll<HTMLElement>('[data-fly-right]')
      gsap.from(fromLeft, {
        xPercent: -142,
        opacity: 0,
        duration: 0.95,
        ease: 'back.out(1.45)',
        stagger: 0.08,
        delay: 0.1,
      })
      gsap.from(fromRight, {
        xPercent: 142,
        opacity: 0,
        duration: 0.95,
        ease: 'back.out(1.45)',
        stagger: 0.08,
        delay: 0.16,
      })
    },
    { scope, dependencies: [reduced] },
  )

  return (
    <div className="flex h-full w-full items-center justify-center px-4">
      <div
        ref={scope}
        className="flex h-28 w-full max-w-[13rem] flex-col justify-center gap-1 overflow-hidden rounded-lg border border-line bg-bg-alt p-2.5"
      >
        {FLY_LINES.map((line, index) => (
          <div
            key={line.id}
            data-fly-left={line.side === 'left' ? '' : undefined}
            data-fly-right={line.side === 'right' ? '' : undefined}
            className={cn(
              'flex min-w-0 items-center',
              line.side === 'right' ? 'justify-end' : 'justify-start',
            )}
          >
            {line.label ? (
              <span
                className={cn(
                  'truncate rounded-sm border border-line bg-surface px-2 py-0.5 font-mono text-[10px] tracking-wide text-fg',
                  index === 0 ? 'font-display text-[11px]' : '',
                )}
                style={{ width: `${line.width}%` }}
              >
                {line.label}
              </span>
            ) : (
              <span
                className="h-px shrink-0 bg-gradient-to-r from-transparent via-line-strong to-transparent"
                style={{ width: `${line.width}%` }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

const DROP_ROWS = [
  { id: 'a', label: 'Optical centre', value: 0.82 },
  { id: 'b', label: 'Contrast ratio', value: 0.64 },
  { id: 'c', label: 'Optical weight', value: 0.71 },
  { id: 'd', label: 'Type ramp', value: 0.55 },
]

function SpringDropList() {
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4">
      <div className="flex w-full max-w-[13rem] flex-col gap-1">
        {DROP_ROWS.map((row, index) => (
          <motion.div
            key={row.id}
            className="flex origin-top items-center gap-2 rounded-sm border border-line bg-surface px-2.5 py-0.5"
            initial={{ y: -30, opacity: 0, scaleY: 0.82 }}
            animate={{ y: 0, opacity: 1, scaleY: 1 }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    type: 'spring',
                    stiffness: 420,
                    damping: 18,
                    mass: 0.9,
                    delay: 0.05 + index * 0.075,
                  }
            }
          >
            <span className="font-mono text-[9px] text-primary">{row.id.toUpperCase()}</span>
            <span className="truncate text-[11px] text-fg">{row.label}</span>
            <span
              className="ml-auto h-1 shrink-0 rounded-full bg-primary/60"
              style={{ width: `${row.value * 30}px` }}
            />
          </motion.div>
        ))}
        <span className="h-px w-full bg-line-strong" />
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        spring 420/18 · 75ms chain
      </span>
    </div>
  )
}

function RadialWipe() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const panel = scope.current?.querySelector<HTMLElement>('[data-radial]')
      if (!panel) return
      const closed = 'conic-gradient(from 0deg at 50% 50%, black 0deg 0deg, transparent 0deg 360deg)'
      const open = 'conic-gradient(from 0deg at 50% 50%, black 0deg 360deg, transparent 360deg 360deg)'
      if (reduced) {
        gsap.set(panel, { maskImage: open })
        return
      }
      const tween = gsap.fromTo(
        panel,
        { maskImage: closed },
        { maskImage: open, duration: 1.25, ease: 'power3.inOut', repeat: -1, repeatDelay: 1.4 },
      )
      return () => tween.kill()
    },
    { scope, dependencies: [reduced] },
  )

  return (
    <div className="flex h-full w-full items-center justify-center px-4">
      <div ref={scope} className="w-full max-w-[13rem]">
        <div
          data-radial
          className="atlas-dots-bg relative flex h-28 flex-col justify-end gap-1.5 overflow-hidden rounded-lg border border-line bg-surface p-3"
        >
          <span className="font-mono text-[9px] tracking-[0.2em] text-subtle uppercase">
            conic mask · 0 → 360deg
          </span>
          <span className="font-display text-[14px] font-semibold tracking-tight text-fg">
            Radial wipe
          </span>
          <span className="h-1 rounded-full bg-primary" style={{ width: '38%' }} />
          <span className="h-1 rounded-full bg-accent/70" style={{ width: '62%' }} />
          <span className="mt-0.5 size-1.5 self-center rounded-full bg-fg" />
        </div>
      </div>
    </div>
  )
}

function PieSliceReveal() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const panel = scope.current?.querySelector<HTMLElement>('[data-pie]')
      const hand = scope.current?.querySelector<HTMLElement>('[data-hand]')
      if (!panel || !hand) return
      const closed = 'conic-gradient(from 214deg at 16% 84%, black 0deg 0deg, transparent 0deg 360deg)'
      const open = 'conic-gradient(from 214deg at 16% 84%, black 0deg 196deg, transparent 196deg 360deg)'
      if (reduced) {
        gsap.set(panel, { maskImage: open })
        gsap.set(hand, { rotate: 320, opacity: 0.55 })
        return
      }
      const tween = gsap.timeline({ repeat: -1, repeatDelay: 1.4 })
      tween
        .fromTo(panel, { maskImage: closed }, { maskImage: open, duration: 1.05, ease: 'power2.inOut' }, 0)
        .fromTo(hand, { rotate: 124, opacity: 0.9 }, { rotate: 320, opacity: 0.55, duration: 1.05, ease: 'power2.inOut' }, 0)
      return () => tween.kill()
    },
    { scope, dependencies: [reduced] },
  )

  return (
    <div className="flex h-full w-full items-center justify-center px-4">
      <div ref={scope} className="relative size-28">
        <div
          data-pie
          className="absolute inset-0 overflow-hidden rounded-full border border-line"
          style={{
            background:
              'conic-gradient(from 0deg, var(--atlas-primary) 0deg 120deg, var(--atlas-accent) 120deg 216deg, var(--atlas-primary-soft) 216deg 300deg, var(--atlas-surface-2) 300deg 360deg)',
          }}
        >
          <span className="absolute inset-0 grid place-items-center">
            <span className="rounded-pill bg-bg/70 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.18em] text-fg uppercase">
              pie
            </span>
          </span>
        </div>
        <span
          data-hand
          className="absolute h-px w-12 origin-left bg-fg/70"
          style={{ left: '18px', bottom: '18px', transform: 'rotate(124deg)' }}
        />
        <span className="absolute bottom-3.5 left-3.5 z-10 size-1.5 rounded-full bg-fg" />
      </div>
    </div>
  )
}

const SHUFFLE_TEXT = 'MOTION'

function identityOrder(): number[] {
  return SHUFFLE_TEXT.split('').map((_, index) => index)
}

function seededOrder(round: number): number[] {
  const order = identityOrder()
  let seed = (round + 1) * 2654435761
  for (let cursor = order.length - 1; cursor > 0; cursor -= 1) {
    seed = (seed * 48271) % 2147483647
    const swap = seed % (cursor + 1)
    const held = order[cursor]
    order[cursor] = order[swap]
    order[swap] = held
  }
  if (order.every((value, index) => value === index)) {
    const last = order.length - 1
    const held = order[0]
    order[0] = order[last]
    order[last] = held
  }
  return order
}

function ShuffleLetters() {
  const [round, setRound] = useState(0)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return
    const id = window.setInterval(() => setRound((value) => value + 1), 290)
    return () => window.clearInterval(id)
  }, [reduced])

  const order = useMemo(() => (reduced ? identityOrder() : seededOrder(round)), [round, reduced])
  const letters = SHUFFLE_TEXT.split('')

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <div className="flex items-end gap-1">
        {order.map((letterIndex, slot) => {
          const settled = order[slot] === slot
          return (
            <span key={slot} className="relative block h-8 w-5 overflow-hidden rounded-sm bg-surface">
              <motion.span
                className="absolute inset-x-0 top-0 flex flex-col"
                initial={false}
                animate={{ y: `${-(letterIndex * 100) / letters.length}%` }}
                transition={{ duration: reduced ? 0 : 0.32, ease: [0.32, 0.72, 0, 1] }}
              >
                {letters.map((char, index) => (
                  <span
                    key={index}
                    className={cn(
                      'flex h-8 items-center justify-center font-display text-[15px] font-semibold transition-colors',
                      index === letterIndex ? 'text-fg' : 'text-subtle',
                    )}
                  >
                    {char}
                  </span>
                ))}
              </motion.span>
              <span
                className={cn(
                  'pointer-events-none absolute inset-x-0 bottom-0 h-px transition-colors',
                  settled ? 'bg-primary' : 'bg-transparent',
                )}
              />
            </span>
          )
        })}
      </div>
      <span className="font-mono text-[9px] tracking-[0.2em] text-subtle uppercase">
        slot-machine shuffle · settles in place
      </span>
    </div>
  )
}

interface FaceSpec {
  id: string
  className: string
  transform: string
}

const CUBE_SIZE = 72
const CUBE_HALF = CUBE_SIZE / 2

const CUBE_FACES: FaceSpec[] = [
  { id: 'front', className: 'bg-primary', transform: `translateZ(${CUBE_HALF}px)` },
  { id: 'side', className: 'bg-accent', transform: `rotateY(90deg) translateZ(${CUBE_HALF}px)` },
  {
    id: 'top',
    className: 'bg-elevated border border-line-strong',
    transform: `rotateX(90deg) translateZ(${CUBE_HALF}px)`,
  },
]

function CubeRotateIn() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 [perspective:900px]">
      <div className="relative">
        <motion.div
          className="relative [transform-style:preserve-3d]"
          style={{ width: CUBE_SIZE, height: CUBE_SIZE }}
          initial={{ rotateX: -78, rotateY: -68, opacity: 0 }}
          animate={{ rotateX: -24, rotateY: -32, opacity: 1 }}
          transition={{ duration: 1.15, ease: EASE_GLIDE }}
        >
          {CUBE_FACES.map((face) => (
            <motion.span
              key={face.id}
              className={cn('absolute inset-0 rounded-md [backface-visibility:hidden]', face.className)}
              style={{ transform: face.transform }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.55, ease: EASE_OUT }}
            />
          ))}
        </motion.div>
        <span className="absolute -bottom-6 left-1/2 h-px w-24 -translate-x-1/2 bg-line-strong" />
      </div>
      <span className="font-mono text-[9px] tracking-[0.2em] text-subtle uppercase">
        preserve-3d · rotateX-24 rotateY-32
      </span>
    </div>
  )
}

const SQUASH_TILES = [
  { id: 'a', label: 'In', className: 'bg-primary' },
  { id: 'b', label: 'Out', className: 'bg-accent' },
  { id: 'c', label: 'Settle', className: 'bg-primary/70' },
]

function SquashBounceIn() {
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <div className="relative flex h-20 items-end gap-3">
        {SQUASH_TILES.map((tile, index) => (
          <div key={tile.id} className="relative">
            <motion.span
              className={cn(
                'flex h-14 w-11 items-start justify-center rounded-md pt-1.5 font-mono text-[8px] tracking-wide text-primary-fg uppercase',
                tile.className,
              )}
              initial={{ y: 92, scaleY: 0.7, scaleX: 1.2, opacity: 0 }}
              animate={{
                y: 0,
                scaleY: [0.7, 1.16, 0.93, 1],
                scaleX: [1.2, 0.88, 1.05, 1],
                opacity: 1,
              }}
              transition={
                reduced
                  ? { duration: 0 }
                  : {
                      duration: 0.92,
                      times: [0, 0.52, 0.78, 1],
                      ease: [0.24, 0.86, 0.32, 1],
                      delay: 0.05 + index * 0.13,
                    }
              }
            >
              {tile.label}
            </motion.span>
            <motion.span
              className="absolute -bottom-1 left-1/2 h-1 w-7 -translate-x-1/2 rounded-pill bg-line-strong"
              initial={{ opacity: 0.5, scaleX: 0.4 }}
              animate={{ opacity: [0.5, 0.16, 0.34, 0.28], scaleX: [0.4, 1, 0.7, 0.8] }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: 0.92, times: [0, 0.52, 0.78, 1], delay: 0.05 + index * 0.13 }
              }
            />
          </div>
        ))}
        <span className="absolute inset-x-0 bottom-0 h-px bg-line-strong" />
      </div>
      <span className="font-mono text-[9px] tracking-[0.22em] text-subtle uppercase">
        squash 1.2 / stretch 1.16
      </span>
    </div>
  )
}

function UnrollScroll() {
  const reduced = useReducedMotion()
  const unroll = reduced ? { duration: 0 } : { duration: 0.92, ease: EASE_UNROLL }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center px-4">
      <div className="relative flex w-full max-w-[12rem] flex-col items-center">
        <span className="z-10 h-2 w-full rounded-pill bg-primary" />
        <motion.div
          className="w-full overflow-hidden border-x-2 border-primary/60 bg-surface"
          initial={{ height: 0 }}
          animate={{ height: 96 }}
          transition={unroll}
        >
          <motion.div
            className="flex flex-col gap-1.5 p-2.5"
            style={{ transformOrigin: 'top center' }}
            initial={{ scaleY: 0.25, opacity: 0 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={reduced ? { duration: 0 } : { duration: 0.78, ease: EASE_OUT }}
          >
            {[88, 66, 74].map((width) => (
              <span
                key={width}
                className="h-1.5 rounded-full bg-primary/45"
                style={{ width: `${width}%` }}
              />
            ))}
            <span className="font-mono text-[8px] tracking-[0.2em] text-subtle uppercase">
              unroll · height + scaleY
            </span>
          </motion.div>
        </motion.div>
        <motion.span
          className="z-10 -mt-1 h-2 w-full rounded-pill bg-accent"
          initial={{ y: -94 }}
          animate={{ y: 0 }}
          transition={unroll}
        />
      </div>
    </div>
  )
}

const TYPE_LABEL = 'Timing is the typeface'
const TYPE_HINT = 'characters append one by one, then a rule sweeps left to right'

function TypewriterUnderline() {
  const [count, setCount] = useState(0)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (count >= TYPE_LABEL.length) return
    if (reduced) {
      setCount(TYPE_LABEL.length)
      return
    }
    const id = window.setTimeout(() => {
      setCount((value) => Math.min(value + 1, TYPE_LABEL.length))
    }, 68)
    return () => window.clearTimeout(id)
  }, [count, reduced])

  const settled = count >= TYPE_LABEL.length

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-5">
      <div className="w-full max-w-[13rem]">
        <span className="font-mono text-[12px] leading-none text-fg">
          {TYPE_LABEL.slice(0, count)}
          <span
            className={cn(
              'ml-0.5 inline-block h-3 w-px translate-y-0.5 bg-primary',
              settled ? 'animate-[atlas-pulse_1.1s_ease-in-out_infinite]' : '',
            )}
          />
        </span>
        <motion.span
          className="mt-2 block h-px origin-left bg-gradient-to-r from-primary to-transparent"
          initial={false}
          animate={{ scaleX: settled ? 1 : 0 }}
          transition={{ duration: reduced ? 0 : 0.48, ease: EASE_OUT }}
        />
      </div>
      <span className="max-w-[13rem] text-center text-[10px] leading-relaxed text-muted">
        {TYPE_HINT}
      </span>
    </div>
  )
}

const GLASS_FRAME: CSSProperties = {
  maskImage: 'linear-gradient(black 0 0) content-box, linear-gradient(black 0 0)',
  maskComposite: 'exclude',
  WebkitMaskImage: 'linear-gradient(black 0 0) content-box, linear-gradient(black 0 0)',
  WebkitMaskComposite: 'xor',
}

const GLASS_BARS = [
  { id: 'a', left: 74, right: 22 },
  { id: 'b', left: 58, right: 34 },
  { id: 'c', left: 82, right: 14 },
]

function GlassPanelSweep() {
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full items-center justify-center px-4">
      <div className="relative w-full max-w-[13rem] rounded-xl p-px">
        <div className="absolute inset-0 overflow-hidden rounded-xl p-px" style={GLASS_FRAME}>
          <motion.span
            className="absolute inset-0"
            style={{
              backgroundImage:
                'conic-gradient(from 40deg, var(--atlas-primary), var(--atlas-accent) 34%, var(--atlas-primary) 62%, var(--atlas-primary-soft) 100%)',
            }}
            initial={false}
            animate={{ rotate: reduced ? 0 : 360 }}
            transition={
              reduced ? { duration: 0 } : { duration: 3.4, repeat: Infinity, ease: 'linear' }
            }
          />
        </div>
        <motion.div
          className="atlas-glass relative rounded-xl px-3.5 py-3"
          initial={{ y: 16, opacity: 0, filter: 'blur(6px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.75, ease: EASE_OUT }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[12px] font-semibold text-fg">Session</span>
            <span className="rounded-pill bg-primary-soft px-1.5 py-0.5 font-mono text-[8px] tracking-[0.16em] text-primary uppercase">
              live
            </span>
          </div>
          <div className="mt-2 space-y-1.5">
            {GLASS_BARS.map((bar) => (
              <div key={bar.id} className="flex items-center gap-2">
                <span className="h-1.5 rounded-full bg-primary/55" style={{ width: `${bar.left}%` }} />
                <span className="ml-auto h-1.5 rounded-full bg-accent/55" style={{ width: `${bar.right}%` }} />
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function ImageCrossfade() {
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4">
      <div className="relative w-full max-w-[13rem] overflow-hidden rounded-lg border border-line">
        <div className="relative h-24 w-full">
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-surface-2 via-elevated to-surface-2 bg-[length:200%_100%] animate-[atlas-shimmer_1.5s_linear_infinite]"
            initial={{ opacity: 1 }}
            animate={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.6, delay: 1.5, repeat: Infinity, repeatDelay: 1.9, ease: EASE_OUT }}
          />
          <motion.div
            className="absolute inset-0"
            style={{ transformOrigin: 'center' }}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={reduced ? undefined : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 1.5, repeat: Infinity, repeatDelay: 1.9, ease: EASE_OUT }}
          >
            <svg
              viewBox="0 0 240 140"
              preserveAspectRatio="xMidYMid slice"
              className="size-full"
              aria-hidden
            >
              <rect width="240" height="140" fill="var(--atlas-surface-2)" />
              <circle cx="178" cy="42" r="19" fill="var(--atlas-primary)" opacity="0.85" />
              <path d="M0 112 L58 72 L108 106 L166 60 L240 100 V140 H0 Z" fill="var(--atlas-primary)" opacity="0.32" />
              <path
                d="M0 130 L48 96 L100 124 L164 88 L240 122 V140 H0 Z"
                fill="var(--atlas-accent)"
                opacity="0.42"
              />
            </svg>
          </motion.div>
        </div>
      </div>
      <span className="font-mono text-[9px] tracking-[0.2em] text-subtle uppercase">
        shimmer placeholder → crossfade
      </span>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'alt-entrance-word-mask-rise',
    name: { zh: '逐词遮罩升起', en: 'Word Mask Rise' },
    description: {
      zh: '每个单词单独包一层 overflow 遮罩，文字从词框下方推入',
      en: 'Each word gets its own overflow mask and is pushed up from below the line box',
    },
    category: 'entrance',
    tags: ['mask', 'stagger', 'text'],
    engines: ['motion'],
    deps: ['motion'],
    demo: WordMaskRise,
  },
  {
    id: 'alt-entrance-accordion-height',
    name: { zh: '手风琴高度揭示', en: 'Accordion Height Reveal' },
    description: {
      zh: '用 height:auto 与 overflow:hidden 组合出可逆的手风琴展开',
      en: 'height:auto combined with overflow:hidden produces a reversible accordion expansion',
    },
    category: 'entrance',
    tags: ['clip', 'height', 'layout'],
    engines: ['motion'],
    deps: ['motion'],
    demo: AccordionHeightReveal,
  },
  {
    id: 'alt-entrance-origin-scale',
    name: { zh: '原点缩放', en: 'Origin Scale' },
    description: {
      zh: '改写 transform-origin，让每个色块从自己的锚点缩放展开',
      en: 'Rewriting transform-origin so each tile scales out of its own anchor point',
    },
    category: 'entrance',
    tags: ['origin', 'scale', 'grid'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: OriginScale,
  },
  {
    id: 'alt-entrance-fly-in-overshoot',
    name: { zh: '越屏飞入', en: 'Fly In Overshoot' },
    description: {
      zh: 'GSAP back.out 从视口外飞入并带过冲，越过终点再收回',
      en: 'GSAP back.out flies in from off-screen and overshoots past the target before settling',
    },
    category: 'entrance',
    tags: ['overshoot', 'clip', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: FlyInOvershoot,
  },
  {
    id: 'alt-entrance-spring-drop-list',
    name: { zh: '弹簧坠落列表', en: 'Spring Drop List' },
    description: {
      zh: 'spring 参数让列表项依次从上沿坠入并收敛',
      en: 'A tuned spring drops each list row in from the top rail and settles',
    },
    category: 'entrance',
    tags: ['spring', 'stagger', 'list'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SpringDropList,
  },
  {
    id: 'alt-entrance-radial-wipe',
    name: { zh: '径向擦除', en: 'Radial Wipe' },
    description: {
      zh: '动画 conic-gradient 遮罩的黑色扇形角度，做出径向擦除',
      en: 'Animating the black wedge angle of a conic-gradient mask produces a radial wipe',
    },
    category: 'entrance',
    tags: ['conic', 'mask', 'gsap'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: RadialWipe,
  },
  {
    id: 'alt-entrance-pie-slice',
    name: { zh: '扇形切片揭示', en: 'Pie Slice Reveal' },
    description: {
      zh: '以边角为原点旋转 conic 遮罩，切出一块扇形饼图',
      en: 'A conic mask rotating about a corner origin cuts out a pie slice',
    },
    category: 'entrance',
    tags: ['conic', 'mask', 'rotate'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: PieSliceReveal,
  },
  {
    id: 'alt-entrance-shuffle-letters',
    name: { zh: '洗牌入场', en: 'Shuffle Letters' },
    description: {
      zh: '每个字母槽位在乱序字模中跳动，落在正确位置才停止',
      en: 'Every letter slot scrolls a scrambled strip and only stops once it lands right',
    },
    category: 'entrance',
    tags: ['shuffle', 'text', 'loop'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ShuffleLetters,
  },
  {
    id: 'alt-entrance-cube-rotate',
    name: { zh: '立方体旋入', en: 'Cube Rotate In' },
    description: {
      zh: 'preserve-3d 的三面立方体从斜角旋入并停在三分之四视角',
      en: 'A three-faced preserve-3d cube rotates in and rests at a three-quarter view',
    },
    category: 'entrance',
    tags: ['3d', 'perspective', 'rotate'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: CubeRotateIn,
  },
  {
    id: 'alt-entrance-squash-bounce',
    name: { zh: '落地挤压回弹', en: 'Squash Bounce In' },
    description: {
      zh: '落地瞬间压扁再拉长，用 times 关键帧控制挤压量',
      en: 'Squash and stretch on impact, with keyframe times controlling the deformation',
    },
    category: 'entrance',
    tags: ['squash', 'spring', 'physics'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SquashBounceIn,
  },
  {
    id: 'alt-entrance-unroll-scroll',
    name: { zh: '卷轴展开', en: 'Unroll Scroll' },
    description: {
      zh: '容器高度与内容 scaleY 同步推进，上下轴杆反向错位',
      en: 'Container height and inner scaleY advance together while the rods lag behind',
    },
    category: 'entrance',
    tags: ['height', 'scale', 'unroll'],
    engines: ['motion'],
    deps: ['motion'],
    demo: UnrollScroll,
  },
  {
    id: 'alt-entrance-typewriter-underline',
    name: { zh: '打字机下划线', en: 'Typewriter Underline' },
    description: {
      zh: '逐字符追加文本，收尾时再从左到右扫出下划线',
      en: 'Characters append one by one, then a rule sweeps left to right on completion',
    },
    category: 'entrance',
    tags: ['typewriter', 'text', 'sweep'],
    engines: ['motion'],
    deps: ['motion'],
    demo: TypewriterUnderline,
  },
  {
    id: 'alt-entrance-glass-border-sweep',
    name: { zh: '玻璃描边扫光', en: 'Glass Border Sweep' },
    description: {
      zh: 'content-box 遮罩抠出 1px 描边，旋转的锥形渐变沿边框巡游',
      en: 'A content-box mask carves a 1px border that a rotating conic gradient travels along',
    },
    category: 'entrance',
    tags: ['glass', 'gradient', 'mask'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: GlassPanelSweep,
  },
  {
    id: 'alt-entrance-shimmer-crossfade',
    name: { zh: '微光占位交叉淡入', en: 'Shimmer Crossfade' },
    description: {
      zh: '微光占位层淡出的同时图像层放大淡入，完成占位交接',
      en: 'The shimmer placeholder fades out while the image scales and fades in behind it',
    },
    category: 'entrance',
    tags: ['shimmer', 'crossfade', 'loading'],
    engines: ['motion', 'css', 'svg'],
    deps: ['motion'],
    demo: ImageCrossfade,
  },
]

export default entries
