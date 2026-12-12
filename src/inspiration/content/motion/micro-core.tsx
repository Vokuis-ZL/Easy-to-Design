import { useEffect, useId, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { AnimatePresence, LayoutGroup, motion, useMotionValue, useSpring } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Bookmark, Check, Copy, Heart, Star } from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { useCopy, useInterval } from '@/lib/hooks'
import { cn } from '@/lib/utils'

gsap.registerPlugin(useGSAP)

function MagneticButton() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const zone = scope.current
    const button = zone?.querySelector<HTMLElement>('[data-magnet]')
    const core = zone?.querySelector<HTMLElement>('[data-core]')
    if (!zone || !button || !core) return
    const buttonX = gsap.quickTo(button, 'x', { duration: 0.55, ease: 'power3' })
    const buttonY = gsap.quickTo(button, 'y', { duration: 0.55, ease: 'power3' })
    const coreX = gsap.quickTo(core, 'x', { duration: 0.9, ease: 'power2' })
    const coreY = gsap.quickTo(core, 'y', { duration: 0.9, ease: 'power2' })
    const center = (): { x: number; y: number } => {
      const rect = button.getBoundingClientRect()
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    }
    const pull = (event: PointerEvent): void => {
      const middle = center()
      const dx = event.clientX - middle.x
      const dy = event.clientY - middle.y
      buttonX(dx * 0.3)
      buttonY(dy * 0.4)
      coreX(dx * 0.12)
      coreY(dy * 0.14)
    }
    const rest = (): void => {
      buttonX(0)
      buttonY(0)
      coreX(0)
      coreY(0)
    }
    const press = (): void => {
      gsap.to(button, { scale: 0.94, duration: 0.18, ease: 'power2.out' })
    }
    const release = (): void => {
      gsap.to(button, { scale: 1, duration: 0.5, ease: 'back.out(2.2)' })
    }

    zone.addEventListener('pointermove', pull)
    zone.addEventListener('pointerleave', rest)
    button.addEventListener('pointerdown', press)
    button.addEventListener('pointerup', release)
    button.addEventListener('pointercancel', release)

    return () => {
      zone.removeEventListener('pointermove', pull)
      zone.removeEventListener('pointerleave', rest)
      button.removeEventListener('pointerdown', press)
      button.removeEventListener('pointerup', release)
      button.removeEventListener('pointercancel', release)
      buttonX.tween.kill()
      buttonY.tween.kill()
      coreX.tween.kill()
      coreY.tween.kill()
    }
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-1.5 p-2">
      <div className="grid size-[86px] place-items-center rounded-full border border-dashed border-line">
        <button
          type="button"
          data-magnet
          className="relative grid h-9 w-24 cursor-pointer place-items-center overflow-hidden rounded-pill border border-primary/40 bg-primary text-[13px] font-semibold text-primary-fg shadow-md"
        >
          <span
            data-core
            aria-hidden
            className="absolute inset-0 rounded-pill bg-[radial-gradient(circle,var(--atlas-primary-fg),transparent_70%)] opacity-30"
          />
          <span className="relative">Pull me</span>
        </button>
      </div>
      <p className="text-center text-[11px] leading-tight text-subtle">
        quickTo trails the cursor at two speeds.
      </p>
    </div>
  )
}

interface Ripple {
  id: number
  x: number
  y: number
  size: number
}

function RippleClick() {
  const [ripples, setRipples] = useState<Ripple[]>([])
  const [taps, setTaps] = useState(0)
  const sequence = useRef(0)

  const onDown = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const size =
      Math.max(
        Math.hypot(x, y),
        Math.hypot(rect.width - x, y),
        Math.hypot(x, rect.height - y),
        Math.hypot(rect.width - x, rect.height - y),
      ) * 2
    sequence.current += 1
    const id = sequence.current
    setTaps((prev) => prev + 1)
    setRipples((prev) => [...prev.slice(-2), { id, x, y, size }])
  }

  return (
    <div className="flex h-full w-full flex-col justify-center gap-3 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">Ripple</span>
        <span className="font-mono text-[11px] text-muted tabular-nums">{taps} taps</span>
      </div>
      <motion.button
        type="button"
        onPointerDown={onDown}
        whileTap={{ scale: 0.975 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="relative h-[132px] w-full cursor-pointer touch-none overflow-hidden rounded-lg border border-line bg-surface-2"
      >
        <span className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="text-[13px] text-muted">Press anywhere</span>
        </span>
        {ripples.map((ripple) => (
          <motion.span
            key={ripple.id}
            className="pointer-events-none absolute rounded-full bg-primary/25"
            style={{
              left: `calc(${ripple.x}px - ${ripple.size / 2}px)`,
              top: `calc(${ripple.y}px - ${ripple.size / 2}px)`,
              width: ripple.size,
              height: ripple.size,
            }}
            initial={{ scale: 0, opacity: 0.85 }}
            animate={{ scale: 1, opacity: 0 }}
            transition={{ duration: 0.62, ease: 'easeOut' }}
            onAnimationComplete={() => {
              setRipples((prev) => prev.filter((item) => item.id !== ripple.id))
            }}
          />
        ))}
      </motion.button>
    </div>
  )
}

function SpringToggle() {
  const [on, setOn] = useState(false)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-2">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => setOn((prev) => !prev)}
        className={cn(
          'relative h-7 w-12 rounded-pill border p-1 transition-colors duration-300',
          on ? 'border-primary/50 bg-primary-soft' : 'border-line bg-surface-2',
        )}
      >
        <motion.span
          animate={{ x: on ? 20 : 0 }}
          transition={{ type: 'spring', stiffness: 520, damping: 32, mass: 0.7 }}
          className={cn(
            'relative grid size-5 place-items-center rounded-full shadow-sm',
            on ? 'bg-primary' : 'bg-muted',
          )}
        >
          <span className="relative grid size-3 place-items-center">
            <AnimatePresence initial={false} mode="wait">
              {on ? (
                <motion.svg
                  key="on"
                  viewBox="0 0 24 24"
                  className="absolute size-3 text-primary-fg"
                  initial={{ opacity: 0, rotate: -90, scale: 0.4 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 90, scale: 0.4 }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                >
                  <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="currentColor" />
                </motion.svg>
              ) : (
                <motion.svg
                  key="off"
                  viewBox="0 0 24 24"
                  className="absolute size-3 text-bg-alt"
                  initial={{ opacity: 0, rotate: 90, scale: 0.4 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -90, scale: 0.4 }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                >
                  <circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="2.6" />
                </motion.svg>
              )}
            </AnimatePresence>
          </span>
        </motion.span>
      </button>
      <div className="h-5 overflow-hidden">
        <AnimatePresence initial={false} mode="wait">
          <motion.p
            key={on ? 'on' : 'off'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="text-[13px] text-fg"
          >
            {on ? 'Auto-sync is on' : 'Auto-sync is off'}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}

const CHECK_ITEMS = ['Reduced motion', 'Focus rings', 'Spring easing']

function TickCheckbox() {
  const [checked, setChecked] = useState<boolean[]>([true, false, false])

  return (
    <div className="flex h-full w-full flex-col justify-center gap-1.5 p-3">
      <span className="mb-1 text-[11px] font-medium tracking-wide text-subtle uppercase">
        Preferences
      </span>
      {CHECK_ITEMS.map((item, index) => {
        const on = checked[index] ?? false
        return (
          <button
            key={item}
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={() => setChecked((prev) => prev.map((value, i) => (i === index ? !value : value)))}
            className="flex items-center gap-3 rounded-md border border-transparent px-2 py-2 text-left transition-colors hover:border-line hover:bg-surface-2"
          >
            <span className="relative grid size-5 shrink-0 place-items-center">
              <AnimatePresence>
                {on ? (
                  <motion.span
                    key={`ring-${item}`}
                    initial={{ scale: 1, opacity: 0.6 }}
                    animate={{ scale: 1.7, opacity: 0 }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-[7px] border border-primary"
                  />
                ) : null}
              </AnimatePresence>
              <motion.span
                animate={{ scale: on ? [0.88, 1] : 1 }}
                transition={{ type: 'spring', stiffness: 620, damping: 22 }}
                className={cn(
                  'grid size-5 place-items-center rounded-[7px] border',
                  on ? 'border-transparent bg-primary' : 'border-line-strong bg-bg',
                )}
              >
                <svg viewBox="0 0 24 24" className={cn('size-3.5', on ? 'text-primary-fg' : 'text-transparent')}>
                  <motion.path
                    d="M5 12.5 10 17.5 19 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
                    transition={{
                      duration: on ? 0.36 : 0.16,
                      ease: [0.16, 1, 0.3, 1],
                      delay: on ? index * 0.04 : 0,
                    }}
                  />
                </svg>
              </motion.span>
            </span>
            <span className="text-[13px] text-fg">{item}</span>
          </button>
        )
      })}
    </div>
  )
}

const BURST = [
  { angle: -96, distance: 52, size: 5 },
  { angle: -58, distance: 60, size: 4 },
  { angle: -22, distance: 56, size: 3.5 },
  { angle: 18, distance: 62, size: 4.5 },
  { angle: 54, distance: 54, size: 3.5 },
  { angle: 92, distance: 48, size: 4 },
  { angle: 138, distance: 40, size: 3 },
  { angle: 196, distance: 38, size: 3 },
]

interface Spark {
  id: number
  angle: number
  distance: number
  size: number
}

function LikeBurst() {
  const [liked, setLiked] = useState(false)
  const [run, setRun] = useState(0)
  const [sparks, setSparks] = useState<Spark[]>([])
  const sequence = useRef(0)

  const onClick = (): void => {
    if (liked) {
      setLiked(false)
      return
    }
    sequence.current += 1
    const base = sequence.current * 100
    setSparks(BURST.map((burst, index) => ({ id: base + index, ...burst })))
    setRun((prev) => prev + 1)
    setLiked(true)
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-2">
      <div className="flex items-center gap-5">
        <motion.button
          type="button"
          onClick={onClick}
          whileTap={{ scale: 0.9 }}
          aria-pressed={liked}
          aria-label="Like"
          className="relative grid size-14 cursor-pointer place-items-center rounded-full border border-line bg-surface-2"
        >
          <AnimatePresence>
            {liked ? (
              <motion.span
                key={`pulse-${run}`}
                initial={{ scale: 0.7, opacity: 0.55 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full border border-danger"
              />
            ) : null}
          </AnimatePresence>
          {sparks.map((spark) => {
            const radians = (spark.angle * Math.PI) / 180
            return (
              <motion.span
                key={spark.id}
                className="pointer-events-none absolute rounded-full bg-danger/80"
                style={{
                  left: '50%',
                  top: '50%',
                  marginLeft: -spark.size / 2,
                  marginTop: -spark.size / 2,
                  width: spark.size,
                  height: spark.size,
                }}
                initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                animate={{
                  x: Math.cos(radians) * spark.distance,
                  y: Math.sin(radians) * spark.distance,
                  scale: 0.2,
                  opacity: 0,
                }}
                transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
                onAnimationComplete={() => {
                  setSparks((prev) => prev.filter((item) => item.id !== spark.id))
                }}
              />
            )
          })}
          <AnimatePresence initial={false}>
            <motion.span
              key={run}
              initial={{ scale: liked ? 0.7 : 1 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 15 }}
              className="grid place-items-center"
            >
              <Heart
                className={cn('size-6', liked ? 'fill-danger text-danger' : 'text-muted')}
                aria-hidden
              />
            </motion.span>
          </AnimatePresence>
        </motion.button>
        <AnimatePresence initial={false} mode="wait">
          <motion.span
            key={liked ? 'on' : 'off'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="font-mono text-[13px] text-muted tabular-nums"
          >
            {liked ? '1' : '0'}
          </motion.span>
        </AnimatePresence>
      </div>
      <p className="text-[11px] text-subtle">Tap once for the burst, again to release.</p>
    </div>
  )
}

const SPOTS = [
  { id: 'a', label: 'Bounds', left: '24%', top: '30%' },
  { id: 'b', label: 'Snap', left: '66%', top: '26%' },
  { id: 'c', label: 'Inertia', left: '40%', top: '68%' },
  { id: 'd', label: 'Rubber band', left: '78%', top: '62%' },
]

function TooltipFollow() {
  const [label, setLabel] = useState('')
  const [shown, setShown] = useState(false)
  const field = useRef<HTMLDivElement>(null)
  const timer = useRef<number | null>(null)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 420, damping: 34, mass: 0.6 })
  const sy = useSpring(my, { stiffness: 420, damping: 34, mass: 0.6 })

  const clear = (): void => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }

  const follow = (event: ReactPointerEvent<HTMLSpanElement>): void => {
    const rect = field.current?.getBoundingClientRect()
    if (!rect) return
    const halfX = 60
    const halfY = 26
    mx.set(Math.min(Math.max(event.clientX - rect.left, halfX), Math.max(rect.width - halfX, halfX)))
    my.set(Math.min(Math.max(event.clientY - rect.top, halfY), Math.max(rect.height - halfY, halfY)))
  }

  const enter = (text: string, event: ReactPointerEvent<HTMLSpanElement>): void => {
    follow(event)
    setLabel(text)
    clear()
    timer.current = window.setTimeout(() => {
      timer.current = null
      setShown(true)
    }, 380)
  }

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  return (
    <div className="flex h-full w-full flex-col justify-center gap-2 p-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">Tooltip</span>
        <span className="text-[11px] text-subtle">380ms delay</span>
      </div>
      <div
        ref={field}
        className="atlas-dots-bg relative h-[76px] w-full overflow-hidden rounded-lg border border-line bg-bg"
      >
        {SPOTS.map((spot) => (
          <span
            key={spot.id}
            onPointerEnter={(event) => enter(spot.label, event)}
            onPointerMove={follow}
            onPointerDown={(event) => {
              follow(event)
              setLabel(spot.label)
              clear()
              setShown(true)
            }}
            onPointerLeave={() => {
              clear()
              setShown(false)
            }}
            className="absolute grid size-5 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center"
            style={{ left: spot.left, top: spot.top }}
          >
            <span className="size-2 rounded-full bg-accent" />
            <span className="absolute size-2 animate-[atlas-pulse_2s_ease-in-out_infinite] rounded-full bg-accent/50" />
          </span>
        ))}
        <motion.div
          style={{ x: sx, y: sy }}
          animate={{ opacity: shown ? 1 : 0, scale: shown ? 1 : 0.94 }}
          transition={{
            opacity: { duration: 0.16 },
            scale: { type: 'spring', stiffness: 460, damping: 30 },
          }}
          className="pointer-events-none absolute top-0 left-0"
        >
          <div className="w-[120px] -translate-x-1/2 -translate-y-[130%] rounded-md border border-line-strong bg-elevated px-2 py-1.5 text-center shadow-lg">
            <AnimatePresence initial={false} mode="wait">
              <motion.span
                key={label}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="block truncate text-[11px] font-medium text-fg"
              >
                {label}
              </motion.span>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

const FLIP_ITEMS = [
  { id: 'heart', label: 'Heart', Icon: Heart },
  { id: 'star', label: 'Star', Icon: Star },
  { id: 'bookmark', label: 'Bookmark', Icon: Bookmark },
]

function IconFlip3d() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-2">
      <div className="flex items-start gap-4">
        {FLIP_ITEMS.map(({ id, label, Icon }) => (
          <div key={id} className="group flex flex-col items-center gap-2" style={{ perspective: 700 }}>
            <button
              type="button"
              aria-label={`${label} toggle`}
              className="relative size-10 cursor-pointer [transform-style:preserve-3d] transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:[transform:rotateY(180deg)] group-focus-visible:[transform:rotateY(180deg)]"
            >
              <span className="absolute inset-0 grid place-items-center rounded-lg border border-line bg-surface-2 [backface-visibility:hidden] transition-colors group-hover:border-transparent">
                <Icon className="size-5 text-muted" aria-hidden />
              </span>
              <span className="absolute inset-0 grid place-items-center rounded-lg bg-primary text-primary-fg shadow-sm [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <Icon className="size-5" fill="currentColor" aria-hidden />
              </span>
            </button>
            <span className="text-[11px] text-subtle">{label}</span>
          </div>
        ))}
      </div>
      <p className="text-center text-[11px] leading-tight text-subtle">Hover or focus to flip on Y.</p>
    </div>
  )
}

const MORPH_RING = Array.from({ length: 6 }, (_, index) => {
  const angle = (index / 6) * Math.PI * 2
  return { x: Math.cos(angle) * 17, y: Math.sin(angle) * 17, scale: 1 }
})

const MORPH_BAR = Array.from({ length: 6 }, (_, index) => ({
  x: (index - 2.5) * 9.5,
  y: 0,
  scale: index === 2 || index === 3 ? 1 : 0.5,
}))

const MORPH_GRID = [
  { x: -12, y: -8, scale: 0.65 },
  { x: 0, y: -8, scale: 1 },
  { x: 12, y: -8, scale: 0.65 },
  { x: -12, y: 8, scale: 0.65 },
  { x: 0, y: 8, scale: 1 },
  { x: 12, y: 8, scale: 0.65 },
]

const MORPH_SHAPES = [MORPH_RING, MORPH_BAR, MORPH_GRID]
const MORPH_LABELS = ['ring', 'bar', 'grid']

function MorphSpinner() {
  const [shape, setShape] = useState(0)
  useInterval(() => setShape((prev) => (prev + 1) % MORPH_SHAPES.length), 1500)
  const dots = MORPH_SHAPES[shape] ?? MORPH_RING

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-2">
      <div className="relative grid size-[76px] place-items-center">
        {dots.map((dot, index) => (
          <motion.span
            key={index}
            className="absolute size-2 rounded-full bg-primary"
            style={{ left: '50%', top: '50%', marginLeft: -4, marginTop: -4 }}
            animate={{
              x: dot.x,
              y: dot.y,
              scale: dot.scale,
              opacity: 0.35 + dot.scale * 0.65,
            }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[12px] text-muted">Loading</span>
        <span className="h-4 w-14 overflow-hidden">
          <AnimatePresence initial={false} mode="wait">
            <motion.span
              key={MORPH_LABELS[shape]}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="block font-mono text-[11px] text-subtle"
            >
              {MORPH_LABELS[shape]}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
    </div>
  )
}

const ADDRESS = 'registry@easy-to-find.dev'

function CopyCheck() {
  const { copied, copy } = useCopy(1700)
  const [blocked, setBlocked] = useState(false)

  const run = async (): Promise<void> => {
    const ok = await copy(ADDRESS)
    setBlocked(!ok)
  }

  return (
    <div className="flex h-full w-full flex-col justify-center gap-3 p-3">
      <div className="flex items-center gap-2 rounded-md border border-line bg-surface-2 p-1.5 pl-3">
        <span className="flex-1 truncate font-mono text-[12px] text-fg">{ADDRESS}</span>
        <button
          type="button"
          onClick={() => {
            void run()
          }}
          aria-label="Copy address"
          className={cn(
            'relative flex h-8 shrink-0 items-center gap-1.5 overflow-hidden rounded-sm px-2.5 text-[12px] font-medium transition-colors',
            copied ? 'bg-success/15 text-success' : 'bg-primary text-primary-fg hover:bg-primary/90',
          )}
        >
          <span className="relative grid size-4 place-items-center">
            <AnimatePresence initial={false} mode="wait">
              {copied ? (
                <motion.span
                  key="done"
                  initial={{ opacity: 0, scale: 0.4, rotate: -60 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.4, rotate: 60 }}
                  transition={{ type: 'spring', stiffness: 560, damping: 20 }}
                  className="absolute"
                >
                  <Check className="size-4" aria-hidden />
                </motion.span>
              ) : (
                <motion.span
                  key="idle"
                  initial={{ opacity: 0, scale: 0.4, rotate: 60 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.4, rotate: -60 }}
                  transition={{ type: 'spring', stiffness: 560, damping: 20 }}
                  className="absolute"
                >
                  <Copy className="size-4" aria-hidden />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="h-5">
        <AnimatePresence initial={false} mode="wait">
          <motion.p
            key={copied ? 'ok' : blocked ? 'no' : 'hint'}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.18 }}
            className={cn(
              'text-[11px]',
              copied ? 'text-success' : blocked ? 'text-warning' : 'text-subtle',
            )}
          >
            {copied
              ? 'Written to the clipboard'
              : blocked
                ? 'Clipboard blocked by the browser'
                : 'Uses navigator.clipboard with a textarea fallback'}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}

function CardSpotlight() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const card = scope.current?.querySelector<HTMLElement>('[data-card]')
    const glow = scope.current?.querySelector<HTMLElement>('[data-glow]')
    if (!card || !glow) return
    gsap.set(glow, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0.78, opacity: 0 })
    const xTo = gsap.quickTo(glow, 'x', { duration: 0.55, ease: 'power3' })
    const yTo = gsap.quickTo(glow, 'y', { duration: 0.55, ease: 'power3' })
    const oTo = gsap.quickTo(glow, 'opacity', { duration: 0.32, ease: 'power2.out' })
    const sTo = gsap.quickTo(glow, 'scale', { duration: 0.4, ease: 'power2.out' })

    const onMove = (event: PointerEvent): void => {
      const rect = card.getBoundingClientRect()
      xTo(event.clientX - rect.left - rect.width / 2)
      yTo(event.clientY - rect.top - rect.height / 2)
      oTo(0.9)
      sTo(1)
    }
    const onEnter = (): void => {
      oTo(0.9)
      sTo(1)
    }
    const onLeave = (): void => {
      oTo(0)
      sTo(0.78)
    }

    card.addEventListener('pointermove', onMove)
    card.addEventListener('pointerenter', onEnter)
    card.addEventListener('pointerleave', onLeave)

    return () => {
      card.removeEventListener('pointermove', onMove)
      card.removeEventListener('pointerenter', onEnter)
      card.removeEventListener('pointerleave', onLeave)
      xTo.tween.kill()
      yTo.tween.kill()
      oTo.tween.kill()
      sTo.tween.kill()
    }
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-2 p-2">
      <div
        data-card
        className="atlas-panel relative w-full max-w-[280px] cursor-default overflow-hidden p-3 transition-[border-color,box-shadow] duration-300 hover:border-line-strong"
      >
        <span
          data-glow
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 size-[220px] rounded-full opacity-0 [background:radial-gradient(circle,var(--atlas-primary),transparent_68%)]"
        />
        <div className="relative flex items-center gap-3">
          <span className="size-9 shrink-0 rounded-md bg-primary-soft" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-fg">Ada Lovelace</p>
            <p className="mt-0.5 truncate text-[12px] text-muted">Motion systems lead</p>
          </div>
          <span className="rounded-pill bg-accent-soft px-2 py-0.5 text-[11px] text-accent">online</span>
        </div>
        <div className="relative mt-3 flex items-center gap-3">
          <span className="h-1.5 flex-1 rounded-pill bg-surface-2" />
          <span className="h-1.5 w-8 rounded-pill bg-surface-2" />
        </div>
      </div>
      <p className="text-[11px] text-subtle">The glow lags the cursor by 550ms.</p>
    </div>
  )
}

interface HoldApi {
  start: () => void
  cancel: () => void
}

const identity = <T extends (...args: never[]) => unknown>(fn: T): T => fn

function HoldProgressRing() {
  const scope = useRef<HTMLDivElement>(null)
  const api = useRef<HoldApi | null>(null)
  const [phase, setPhase] = useState<'idle' | 'holding' | 'done'>('idle')

  useGSAP((_context, contextSafe) => {
    const ring = scope.current?.querySelector<SVGCircleElement>('[data-ring]')
    const dot = scope.current?.querySelector<HTMLElement>('[data-dot]')
    const button = scope.current?.querySelector<HTMLElement>('[data-hold]')
    if (!ring || !dot || !button) return
    const safe = contextSafe ?? identity
    const radius = 18
    const circumference = 2 * Math.PI * radius
    const state = { busy: false }

    gsap.set(ring, {
      strokeDasharray: circumference,
      strokeDashoffset: circumference,
      rotation: -90,
      transformOrigin: '50% 50%',
    })

    const complete = safe(() => {
      state.busy = false
      ring.classList.remove('stroke-primary')
      ring.classList.add('stroke-success')
      button.classList.add('border-success/60')
      setPhase('done')
      gsap.fromTo(
        dot,
        { scale: 1.15 },
        { scale: 1.4, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out' },
      )
      gsap.delayedCall(1.4, () => {
        ring.classList.add('stroke-primary')
        ring.classList.remove('stroke-success')
        button.classList.remove('border-success/60')
        setPhase('idle')
        tween.progress(0)
      })
    })

    const tween = gsap.fromTo(
      ring,
      { strokeDashoffset: circumference },
      {
        strokeDashoffset: 0,
        duration: 1.2,
        ease: 'none',
        paused: true,
        onComplete: () => complete(),
      },
    )

    const start = safe(() => {
      if (state.busy) return
      state.busy = true
      tween.restart()
      gsap.to(dot, { scale: 1.15, duration: 0.2, ease: 'power2.out' })
      setPhase('holding')
    })

    const cancel = safe(() => {
      if (!state.busy) return
      state.busy = false
      tween.pause()
      gsap.to(ring, { strokeDashoffset: circumference, duration: 0.35, ease: 'power3.out' })
      gsap.to(dot, { scale: 1, duration: 0.3, ease: 'power2.out' })
      setPhase('idle')
    })

    api.current = { start, cancel }

    return () => {
      api.current = null
    }
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-2 p-2">
      <div className="relative grid size-[72px] place-items-center">
        <svg viewBox="0 0 44 44" className="absolute inset-1.5 size-[60px]" aria-hidden>
          <circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeWidth="2" className="text-surface-2" />
          <circle
            data-ring
            cx="22"
            cy="22"
            r="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            className="stroke-primary"
          />
        </svg>
        <button
          type="button"
          data-hold
          onPointerDown={() => api.current?.start()}
          onPointerUp={() => api.current?.cancel()}
          onPointerLeave={() => api.current?.cancel()}
          onPointerCancel={() => api.current?.cancel()}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            api.current?.start()
          }}
          onKeyUp={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            api.current?.cancel()
          }}
          aria-label="Hold to confirm"
          className="grid size-14 cursor-pointer place-items-center rounded-full border border-line bg-surface-2"
        >
          <span data-dot className="size-3 rounded-full bg-muted" />
        </button>
      </div>
      <div className="h-5 overflow-hidden">
        <AnimatePresence initial={false} mode="wait">
          <motion.p
            key={phase}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className={cn(
              'text-[12px]',
              phase === 'done' ? 'text-success' : phase === 'holding' ? 'text-fg' : 'text-subtle',
            )}
          >
            {phase === 'done' ? 'Confirmed' : phase === 'holding' ? 'Keep holding' : 'Hold to confirm'}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}

type Range = 'day' | 'week' | 'month'

const RANGES: { value: Range; label: string; bars: number[]; total: string }[] = [
  { value: 'day', label: 'Day', bars: [30, 52, 40, 68, 46, 80, 58], total: '2,418' },
  { value: 'week', label: 'Week', bars: [46, 66, 54, 88, 62, 76, 70], total: '16,905' },
  { value: 'month', label: 'Month', bars: [60, 50, 74, 68, 84, 56, 78], total: '68,244' },
]

function SegmentedPill() {
  const [value, setValue] = useState<Range>('day')
  const rawId = useId()
  const groupId = `micro-seg-${rawId.replace(/:/g, '')}`
  const active = RANGES.find((range) => range.value === value) ?? RANGES[0]

  return (
    <LayoutGroup id={groupId}>
      <div className="flex h-full w-full flex-col justify-center gap-4 p-3">
        <div
          role="tablist"
          className="flex items-center gap-0.5 rounded-pill border border-line bg-surface-2 p-1"
        >
          {RANGES.map((range) => {
            const selected = range.value === value
            return (
              <button
                key={range.value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setValue(range.value)}
                className={cn(
                  'relative z-10 flex-1 cursor-pointer rounded-pill px-3 py-1.5 text-[13px] font-medium transition-colors',
                  selected ? 'text-primary-fg' : 'text-muted hover:text-fg',
                )}
              >
                {selected ? (
                  <motion.span
                    layoutId={`${groupId}-pill`}
                    className="absolute inset-0 -z-10 rounded-pill bg-primary shadow-xs"
                    transition={{ type: 'spring', stiffness: 480, damping: 40 }}
                  />
                ) : null}
                {range.label}
              </button>
            )
          })}
        </div>
        <div className="flex h-[96px] items-end gap-2">
          {active.bars.map((height, index) => (
            <motion.div
              key={index}
              className="flex-1 rounded-t-sm bg-primary/70"
              animate={{ height: `${height}%` }}
              transition={{
                duration: 0.5,
                ease: [0.16, 1, 0.3, 1],
                delay: index * 0.035,
              }}
            />
          ))}
        </div>
        <div className="h-5">
          <AnimatePresence initial={false} mode="wait">
            <motion.p
              key={value}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="text-[11px] text-subtle"
            >
              <span className="font-mono text-muted">{active.total}</span> events in the selected range
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </LayoutGroup>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'micro-magnetic-button',
    name: { zh: '磁吸按钮', en: 'Magnetic Button' },
    description: {
      zh: '用两个不同速度的 quickTo 让按钮与内层光斑分层跟随光标',
      en: 'Two quickTo layers at different speeds let the button and its inner glow trail the cursor',
    },
    category: 'micro',
    tags: ['magnetic', 'cursor', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: MagneticButton,
  },
  {
    id: 'micro-ripple-click',
    name: { zh: '点击涟漪', en: 'Ripple On Click' },
    description: {
      zh: '按下时按到角落的最远距离算出半径，再由缩放淡出完成涟漪',
      en: 'The radius comes from the farthest corner, then a scale and fade completes the ripple',
    },
    category: 'micro',
    tags: ['ripple', 'click', 'feedback'],
    engines: ['motion'],
    deps: ['motion'],
    demo: RippleClick,
  },
  {
    id: 'micro-spring-toggle',
    name: { zh: '弹簧开关', en: 'Spring Toggle' },
    description: {
      zh: '旋钮用 spring 推到位，内部图标在两种字形之间做等待式交叉淡变',
      en: 'A spring drives the knob while the inner glyph cross-fades between two shapes',
    },
    category: 'micro',
    tags: ['toggle', 'spring', 'morph'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SpringToggle,
  },
  {
    id: 'micro-tick-checkbox',
    name: { zh: '描边勾选框', en: 'Tick Path Checkbox' },
    description: {
      zh: 'SVG 对勾用 pathLength 从零描到整条，盒子同时弹一下',
      en: 'The SVG tick draws from zero to full via pathLength while the box springs',
    },
    category: 'micro',
    tags: ['checkbox', 'svg', 'path'],
    engines: ['motion', 'svg'],
    deps: ['motion'],
    demo: TickCheckbox,
  },
  {
    id: 'micro-like-burst',
    name: { zh: '点赞粒子', en: 'Like Button Burst' },
    description: {
      zh: '点赞时按固定角度表抛出粒子，环形冲击波与心形用 key 重挂载重播',
      en: 'A fixed angle table throws particles while the ring and heart remount to replay',
    },
    category: 'micro',
    tags: ['like', 'particles', 'spring'],
    engines: ['motion'],
    deps: ['motion', 'lucide-react'],
    demo: LikeBurst,
  },
  {
    id: 'micro-tooltip-follow',
    name: { zh: '跟随提示', en: 'Hover Follow Tooltip' },
    description: {
      zh: '延迟三百八十毫秒才出现，位置由 MotionValue 驱动 spring 追赶光标',
      en: 'It waits 380ms, then a spring driven by MotionValues chases the cursor',
    },
    category: 'micro',
    tags: ['tooltip', 'follow', 'delay'],
    engines: ['motion'],
    deps: ['motion'],
    demo: TooltipFollow,
  },
  {
    id: 'micro-icon-flip-3d',
    name: { zh: '图标三维翻转', en: 'Icon Flip 3D' },
    description: {
      zh: '两面 preserve-3d 加 backface-visibility 隐藏，悬停即沿 Y 轴翻面',
      en: 'Two preserve-3d faces with backface-visibility hidden flip on the Y axis',
    },
    category: 'micro',
    tags: ['3d', 'icon', 'hover'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: IconFlip3d,
  },
  {
    id: 'micro-morph-spinner',
    name: { zh: '变形加载器', en: 'Morphing Spinner' },
    description: {
      zh: '六个点在环、条、方阵三种排布之间插值，形状本身就是进度指示',
      en: 'Six dots interpolate between ring, bar and grid arrangements as the shape itself',
    },
    category: 'micro',
    tags: ['loader', 'morph', 'loop'],
    engines: ['motion'],
    deps: ['motion'],
    demo: MorphSpinner,
  },
  {
    id: 'micro-copy-check',
    name: { zh: '复制反馈', en: 'Copy To Clipboard Feedback' },
    description: {
      zh: '写入剪贴板后图标在两个字形间弹动切换，并如实回报失败',
      en: 'The icon springs between two glyphs after the write, and honestly reports failure',
    },
    category: 'micro',
    tags: ['clipboard', 'feedback', 'morph'],
    engines: ['motion'],
    deps: ['motion', 'lucide-react'],
    demo: CopyCheck,
  },
  {
    id: 'micro-card-spotlight',
    name: { zh: '卡片聚光', en: 'Card Spotlight' },
    description: {
      zh: '径向渐变用 xPercent 居中后再由 quickTo 跟随光标，透明度单独过渡',
      en: 'The radial gradient is centred with xPercent then followed by quickTo, fading separately',
    },
    category: 'micro',
    tags: ['hover', 'glow', 'cursor'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CardSpotlight,
  },
  {
    id: 'micro-hold-progress-ring',
    name: { zh: '长按进度环', en: 'Press And Hold Ring' },
    description: {
      zh: '在 useGSAP 里建好 paused 补间，按下只 restart，提前松手则回描',
      en: 'A paused tween is built inside useGSAP: press restarts it, an early release redraws back',
    },
    category: 'micro',
    tags: ['press', 'hold', 'progress'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: HoldProgressRing,
  },
  {
    id: 'micro-segmented-pill',
    name: { zh: '分段滑块', en: 'Sliding Segmented Pill' },
    description: {
      zh: '同一 layoutId 在选项间移动，柱状图按索引错峰补间到新高度',
      en: 'One layoutId travels between options while the bars tween to new heights on a stagger',
    },
    category: 'micro',
    tags: ['segmented', 'layout', 'spring'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SegmentedPill,
  },
]

export default entries
