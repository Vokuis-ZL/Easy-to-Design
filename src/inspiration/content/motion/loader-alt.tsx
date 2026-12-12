import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Skeleton } from '@/components/ui/primitives'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'

gsap.registerPlugin(useGSAP)

const RING_RADIUS = 30
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS
const SHIMMER = 'animate-[atlas-shimmer_2.4s_linear_infinite]'

function TwoColumnSkeleton() {
  return (
    <div className="flex h-full w-full gap-3">
      <div className="flex w-[34%] flex-col gap-2 rounded-md border border-line bg-surface p-2.5">
        <Skeleton className="h-2.5 w-3/4 rounded-full" />
        <div className="mt-1 flex flex-1 flex-col justify-between">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex items-center gap-2">
              <Skeleton className="size-3 rounded-sm" />
              <Skeleton
                className="h-2 rounded-full"
                style={{ width: index === 1 ? '86%' : index === 3 ? '64%' : '100%' }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-between rounded-md border border-line bg-surface p-2.5">
        <div className="flex items-center gap-2">
          <Skeleton className="size-7 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-2.5 w-1/2 rounded-full" />
            <Skeleton className="h-2 w-1/3 rounded-full" />
          </div>
          <Skeleton className="h-4 w-11 rounded-sm" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-2 w-4/5 rounded-full" />
          <div className="flex gap-1.5 pt-0.5">
            <Skeleton className="h-5 w-1/3 rounded-sm" />
            <Skeleton className="h-5 w-1/3 rounded-sm" />
            <Skeleton className="h-5 w-1/3 rounded-sm" />
          </div>
        </div>
      </div>
    </div>
  )
}

function ShimmerText() {
  const bodyWidths = ['100%', '88%', '54%']
  return (
    <div className="flex h-full w-full flex-col justify-center gap-3 px-1">
      <div className="space-y-2">
        <Skeleton
          className="h-3 w-1/3 rounded-full bg-[linear-gradient(90deg,var(--atlas-surface-2),var(--atlas-elevated)_50%,var(--atlas-surface-2))] bg-[length:200%_100%] animate-[atlas-shimmer_2s_linear_infinite]"
          style={{ animationDelay: '0ms' }}
        />
        {bodyWidths.map((width, index) => (
          <div
            key={width}
            className={cn(
              'h-2 rounded-full bg-[linear-gradient(90deg,var(--atlas-surface-2),var(--atlas-elevated)_50%,var(--atlas-surface-2))] bg-[length:200%_100%]',
              SHIMMER,
            )}
            style={{ width, animationDelay: `${index * 140}ms` }}
          />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        text placeholder · background-position sweep
      </span>
    </div>
  )
}

function LivePercentRing() {
  const arcRef = useRef<SVGCircleElement>(null)
  const shellRef = useRef<HTMLDivElement>(null)
  const [pct, setPct] = useState(0)

  useEffect(() => {
    let frame = 0
    let shown = -1
    const start = performance.now()
    const cycle = 4600

    const tick = (now: number): void => {
      const t = ((now - start) % cycle) / cycle
      const value = Math.min(1, t / 0.84)
      const shell = shellRef.current
      const arc = arcRef.current
      if (arc) arc.style.strokeDashoffset = `${RING_CIRCUMFERENCE * (1 - value)}`
      if (shell) {
        const fade = t < 0.9 ? 1 : t < 0.97 ? 1 - (t - 0.9) / 0.07 : (t - 0.97) / 0.03
        shell.style.opacity = `${fade.toFixed(3)}`
      }
      const rounded = Math.round(value * 100)
      if (rounded !== shown) {
        shown = rounded
        setPct(rounded)
      }
      frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div ref={shellRef} className="relative size-[68px]">
        <svg viewBox="0 0 72 72" className="size-full -rotate-90" aria-hidden>
          <circle cx="36" cy="36" r={RING_RADIUS} fill="none" className="stroke-line" strokeWidth="2.5" />
          <circle
            ref={arcRef}
            cx="36"
            cy="36"
            r={RING_RADIUS}
            fill="none"
            className="stroke-primary"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={RING_CIRCUMFERENCE}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center">
          <span className="font-mono text-[15px] leading-none text-fg">{pct}</span>
          <span className="sr-only">percent complete</span>
        </span>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        dashoffset ← Math.round(progress)
      </span>
    </div>
  )
}

function IndeterminateBar() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-2">
      <div className="w-full space-y-2.5">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
            Fetching bundle
          </span>
          <span className="font-mono text-[10px] text-muted">unknown size</span>
        </div>
        <div className="relative h-1.5 w-full overflow-hidden rounded-pill bg-surface-2">
          <motion.span
            className="absolute inset-y-0 left-0 w-[34%] rounded-pill bg-primary"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 1.45, ease: 'linear', repeat: Infinity, repeatDelay: 0.4 }}
          />
          <motion.span
            className="absolute inset-y-0 left-0 w-[34%] rounded-pill bg-accent/55"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 2.6, ease: 'linear', repeat: Infinity, delay: 0.5 }}
          />
        </div>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        two runners · linear · off-track reset
      </span>
    </div>
  )
}

function SkeletonToContent() {
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 1500)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="relative h-full w-full">
      <AnimatePresence initial={false}>
        {loaded ? (
          <motion.div
            key="data"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.32, ease: 'easeOut' }}
            className="absolute inset-0 flex flex-col justify-between rounded-md border border-line bg-surface p-3"
          >
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-medium text-primary-fg">
                AM
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-medium text-fg">Atlas Motion Kit</p>
                <p className="truncate text-[10px] text-subtle">v2.4.0 · 1.2 MB · updated 2m ago</p>
              </div>
              <span className="rounded-pill bg-primary-soft px-2 py-0.5 text-[10px] text-primary">
                ready
              </span>
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-surface-2" />
              <div className="h-1.5 w-11/12 rounded-full bg-surface-2" />
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
              AnimatePresence crossfade · 320ms
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.32, ease: 'easeOut' }}
            className="absolute inset-0 flex flex-col justify-between rounded-md border border-line bg-surface p-3"
          >
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-2.5 w-1/2 rounded-full" />
                <Skeleton className="h-2 w-2/3 rounded-full" />
              </div>
              <Skeleton className="h-4 w-12 rounded-pill" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-1.5 w-full rounded-full" />
              <Skeleton className="h-1.5 w-11/12 rounded-full" />
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
              reserving layout height
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const STAGES = ['Parse', 'Resolve', 'Bundle', 'Ready']

function SegmentedStages() {
  const scope = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  useGSAP(
    () => {
      const state = { value: 0 }
      let current = -1
      gsap.fromTo(
        '[data-fill]',
        { scaleX: 0 },
        {
          scaleX: 1,
          transformOrigin: 'left center',
          duration: 5.6,
          ease: 'none',
          repeat: -1,
          repeatDelay: 0.55,
        },
      )
      gsap.to(state, {
        value: STAGES.length,
        duration: 5.6,
        ease: 'none',
        repeat: -1,
        repeatDelay: 0.55,
        onUpdate() {
          const index = Math.min(STAGES.length - 1, Math.floor(state.value))
          if (index !== current) {
            current = index
            setActive(index)
          }
        },
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3.5 px-2">
      <div className="w-full space-y-2">
        <div className="relative flex w-full gap-1">
          {STAGES.map((_, index) => (
            <span
              key={STAGES[index]}
              className={cn(
                'h-1.5 flex-1 rounded-pill transition-colors duration-300',
                index <= active ? 'bg-surface-2' : 'bg-line',
              )}
            />
          ))}
          <span
            data-fill
            className="pointer-events-none absolute inset-y-0 left-0 w-full origin-left rounded-pill bg-primary/85"
          />
        </div>
        <div className="flex w-full justify-between">
          {STAGES.map((stage, index) => (
            <span
              key={stage}
              className={cn(
                'font-mono text-[10px] uppercase tracking-[0.18em] transition-colors duration-300',
                index === active ? 'text-primary' : index < active ? 'text-muted' : 'text-subtle',
              )}
            >
              {stage}
            </span>
          ))}
        </div>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        stage {active + 1} / {STAGES.length}
      </span>
    </div>
  )
}

const UPLOADS = [
  { name: 'atlas-bundle.js', size: '482 KB' },
  { name: 'tokens.json', size: '12 KB' },
  { name: 'motion-plate.webm', size: '8.4 MB' },
]

function UploadQueue() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const fills = gsap.utils.toArray<HTMLElement>('[data-upload-fill]')
      const values = UPLOADS.map(() => ({ value: 0 }))
      fills.forEach((fill, index) => {
        const value = values[index]
        gsap.to(value, {
          value: 100,
          duration: 2.4 + index * 0.85,
          ease: 'power1.inOut',
          delay: index * 0.18,
          repeat: -1,
          repeatDelay: 0.45,
          onUpdate() {
            fill.style.width = `${value.value.toFixed(2)}%`
          },
        })
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col justify-center gap-2 px-1">
      {UPLOADS.map((file) => (
        <div key={file.name} className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate font-mono text-[10px] text-muted">{file.name}</span>
            <span className="shrink-0 font-mono text-[10px] text-subtle">{file.size}</span>
          </div>
          <div className="relative h-1 w-full overflow-hidden rounded-pill bg-surface-2">
            <span
              data-upload-fill
              className="absolute inset-y-0 left-0 w-0 rounded-pill bg-primary"
            />
          </div>
        </div>
      ))}
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        parallel uploads · independent tweens
      </span>
    </div>
  )
}

const CHART_BARS = [42, 68, 54, 86, 62, 94, 48, 74]

function ChartSkeleton() {
  return (
    <div className="flex h-full w-full flex-col justify-center gap-2.5 px-1">
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
          Weekly sessions
        </span>
        <span className="font-mono text-[10px] text-subtle">last 8 weeks</span>
      </div>
      <div className="flex h-[46px] items-end gap-1.5 border-b border-line pb-px">
        {CHART_BARS.map((height, index) => (
          <div
            key={height + index}
            className={cn(
              'flex-1 rounded-t-[2px] bg-[linear-gradient(180deg,var(--atlas-elevated),var(--atlas-surface-2))] bg-[length:100%_200%]',
              SHIMMER,
            )}
            style={{ height: `${height}%`, animationDelay: `${index * 110}ms` }}
          />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        chart-shaped skeleton · 110ms stagger
      </span>
    </div>
  )
}

function AvatarRows() {
  return (
    <div className="flex h-full w-full flex-col justify-center gap-1.5 px-1">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="flex items-center gap-2.5 rounded-md border border-line bg-surface px-2 py-1"
        >
          <Skeleton className="size-6 rounded-full" />
          <div className="flex-1 space-y-1">
            <Skeleton className="h-2 rounded-full" style={{ width: `${44 + index * 14}%` }} />
            <Skeleton className="h-1.5 w-1/4 rounded-full" />
          </div>
          <Skeleton className="h-3.5 w-8 rounded-sm" />
        </div>
      ))}
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        list rows · 6px rhythm
      </span>
    </div>
  )
}

function MediaPlaceholder() {
  return (
    <div className="flex h-full w-full flex-col justify-center gap-2.5">
      <div className="relative overflow-hidden rounded-md border border-line bg-surface">
        <div
          className={cn(
            'absolute inset-0 bg-[linear-gradient(90deg,var(--atlas-surface-2),var(--atlas-elevated)_50%,var(--atlas-surface-2))] bg-[length:200%_100%]',
            SHIMMER,
          )}
        />
        <div className="relative flex h-[58px] items-center justify-center">
          <span className="relative grid size-9 place-items-center rounded-full border border-line-strong/70 bg-bg-alt/60">
            <span className="absolute inset-0 rounded-full border border-primary/50 animate-[atlas-pulse_1.8s_ease-in-out_infinite]" />
            <svg viewBox="0 0 12 14" className="ml-0.5 size-3" aria-hidden>
              <path d="M1 1.4 11 7 1 12.6Z" className="fill-primary" />
            </svg>
          </span>
        </div>
        <span className="absolute bottom-1.5 right-1.5 rounded-pill bg-bg-alt/80 px-1.5 py-0.5 font-mono text-[9px] text-muted">
          02:14
        </span>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        media placeholder · play affordance
      </span>
    </div>
  )
}

function WorkPulse() {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => setSeconds((value) => (value + 1) % 60), 1000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div className="relative size-[62px]">
        <span className="absolute inset-0 rounded-full border border-line" />
        <span className="absolute inset-1.5 rounded-full border border-dashed border-line-strong/60 animate-[atlas-spin_4.4s_linear_infinite]" />
        <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary border-r-primary/60 animate-[atlas-spin_1.15s_linear_infinite]" />
        <span className="absolute inset-[26%] rounded-full bg-primary animate-[atlas-pulse_1.15s_ease-in-out_infinite]" />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-muted">Indexing workspace</span>
        <span className="font-mono text-[10px] text-subtle">
          {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
        </span>
      </div>
    </div>
  )
}

function PhaseWave() {
  const scope = useRef<HTMLDivElement>(null)
  const bars = Array.from({ length: 11 }, (_, index) => index)

  useGSAP(
    () => {
      const nodes = gsap.utils.toArray<HTMLElement>('[data-phase-bar]')
      const phase = { value: 0 }
      gsap.to(phase, {
        value: Math.PI * 2,
        duration: 1.5,
        ease: 'none',
        repeat: -1,
        onUpdate() {
          nodes.forEach((node, index) => {
            const value = Math.sin(phase.value - index * 0.6)
            node.style.transform = `scaleY(${(0.22 + (value + 1) * 0.39).toFixed(3)})`
          })
        },
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="flex h-11 items-center gap-1.5">
        {bars.map((index) => (
          <span
            key={index}
            data-phase-bar
            className="w-2 rounded-pill bg-primary/80"
            style={{ height: '100%', transform: 'scaleY(0.22)', transformOrigin: '50% 50%' }}
          />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        sin(phase − i·0.6) · phase 0 → 2π
      </span>
    </div>
  )
}

function ArcTail() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="relative size-[74px]">
        <svg viewBox="0 0 88 88" className="size-full" aria-hidden>
          <defs>
            <linearGradient id="loader2-arc-gradient" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--atlas-border-strong)" stopOpacity="0.12" />
              <stop offset="45%" stopColor="var(--atlas-primary)" stopOpacity="0.45" />
              <stop offset="100%" stopColor="var(--atlas-primary)" />
            </linearGradient>
          </defs>
          <path
            d="M 12 44 A 34 34 0 1 1 44 10"
            fill="none"
            className="stroke-line"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <g className="origin-center animate-[atlas-spin_1.6s_linear_infinite]">
            <path
              d="M 12 44 A 34 34 0 1 1 44 10"
              fill="none"
              stroke="url(#loader2-arc-gradient)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="12" cy="44" r="2" className="fill-primary" />
          </g>
        </svg>
        <span className="absolute inset-0 grid place-items-center font-mono text-[10px] uppercase tracking-[0.2em] text-subtle">
          sync
        </span>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        arc gradient tail · 250°
      </span>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex h-full w-full flex-col justify-center gap-2.5 px-1">
      <div className="space-y-1.5 rounded-md border border-line bg-surface p-2.5">
        <Skeleton className="h-2 w-full rounded-full" />
        <Skeleton className="h-2 w-[62%] rounded-full" />
        <div className="flex items-center gap-0.5">
          <Skeleton className="h-2 w-[18%] rounded-full" />
          <motion.span
            className="h-3 w-0.5 rounded-xs bg-primary"
            animate={{ opacity: [1, 1, 0, 0] }}
            transition={{ duration: 1.06, times: [0, 0.49, 0.5, 1], repeat: Infinity, ease: 'linear' }}
          />
        </div>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        three lines · blinking caret
      </span>
    </div>
  )
}

function DotGridFill() {
  const scope = useRef<HTMLDivElement>(null)
  const cells = Array.from({ length: 24 }, (_, index) => index)

  useGSAP(
    () => {
      const dots = gsap.utils.toArray<HTMLElement>('[data-cell]')
      gsap
        .timeline({ repeat: -1 })
        .fromTo(
          dots,
          { scale: 0.18, opacity: 0.22 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.3,
            ease: 'power2.out',
            stagger: 0.055,
          },
        )
        .to(dots, {
          scale: 0.18,
          opacity: 0.22,
          duration: 0.32,
          ease: 'power2.in',
          stagger: 0.018,
        }, 0.85)
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="grid grid-cols-8 gap-1.5">
        {cells.map((index) => (
          <span
            key={index}
            data-cell
            className="size-2 rounded-sm bg-primary"
            style={{ transform: 'scale(0.18)', opacity: 0.22 }}
          />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        stagger fill → stagger reset
      </span>
    </div>
  )
}

function SnapProgress() {
  const scope = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const fill = fillRef.current
      const label = labelRef.current
      const state = { value: 0 }
      gsap.to(state, {
        value: 100,
        duration: 3.2,
        ease: 'power1.inOut',
        snap: { value: 5 },
        repeat: -1,
        repeatDelay: 0.6,
        onUpdate() {
          const value = state.value
          if (fill) fill.style.width = `${value.toFixed(2)}%`
          if (label) label.textContent = `${Math.round(value)}`
        },
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-2">
      <div className="w-full space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
            snap: 5
          </span>
          <span ref={labelRef} className="font-mono text-[10px] text-primary">
            0
          </span>
        </div>
        <div className="relative h-1.5 w-full overflow-hidden rounded-pill bg-surface-2">
          <span ref={fillRef} className="absolute inset-y-0 left-0 w-0 rounded-pill bg-primary" />
          <div className="absolute inset-0 flex justify-between px-px">
            {Array.from({ length: 11 }, (_, index) => (
              <span key={index} className="w-px bg-bg-alt" />
            ))}
          </div>
        </div>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        determinate · quantised to 5%
      </span>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'loader2-two-column-skeleton',
    name: { zh: '两栏骨架屏', en: 'Two Column Skeleton' },
    description: {
      zh: '占位块按真实侧栏加内容的两栏结构排布，加载时不产生布局跳动',
      en: 'Placeholders mirror a real sidebar-plus-content layout so nothing reflows on load',
    },
    category: 'loader',
    tags: ['skeleton', 'layout', 'placeholder'],
    engines: ['css'],
    deps: [],
    demo: TwoColumnSkeleton,
  },
  {
    id: 'loader2-shimmer-text',
    name: { zh: '文字微光占位', en: 'Shimmering Text Placeholder' },
    description: {
      zh: '行状占位块的渐变用 background-position 循环扫描模拟微光',
      en: 'Line-shaped placeholders sweep a gradient with background-position to shimmer',
    },
    category: 'loader',
    tags: ['skeleton', 'shimmer', 'text'],
    engines: ['css'],
    deps: [],
    demo: ShimmerText,
  },
  {
    id: 'loader2-live-percent-ring',
    name: { zh: '实时百分比环', en: 'Live Percent Ring' },
    description: {
      zh: 'rAF 直接写 dashoffset 与整数百分比，数值始终与进度一致',
      en: 'A rAF loop writes dashoffset and the integer percentage from one shared value',
    },
    category: 'loader',
    tags: ['progress', 'svg', 'raf'],
    engines: ['svg', 'css'],
    deps: [],
    demo: LivePercentRing,
  },
  {
    id: 'loader2-indeterminate-bar',
    name: { zh: '不定进度条', en: 'Indeterminate Progress Bar' },
    description: {
      zh: '两段不同速度的滑块在轨道内往复，循环点在轨道外不产生跳变',
      en: 'Two runners at different speeds cycle the track with the reset hidden off-track',
    },
    category: 'loader',
    tags: ['progress', 'indeterminate', 'loop'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: IndeterminateBar,
  },
  {
    id: 'loader2-skeleton-to-content',
    name: { zh: '骨架过渡到内容', en: 'Skeleton To Content Crossfade' },
    description: {
      zh: 'AnimatePresence 在骨架与真实数据之间做 320ms 透明度交接',
      en: 'AnimatePresence hands off between skeleton and real data with a 320ms fade',
    },
    category: 'loader',
    tags: ['skeleton', 'transition', 'motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SkeletonToContent,
  },
  {
    id: 'loader2-segmented-stages',
    name: { zh: '分段阶段进度', en: 'Segmented Stage Progress' },
    description: {
      zh: '一条线性补间同时驱动分段填充与当前阶段标签索引',
      en: 'One linear tween drives both the segmented fill and the active stage index',
    },
    category: 'loader',
    tags: ['progress', 'segments', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SegmentedStages,
  },
  {
    id: 'loader2-upload-queue',
    name: { zh: '上传队列', en: 'Upload Queue With Per-File Progress' },
    description: {
      zh: '每个文件一条独立 GSAP 补间写宽度，并发推进互不影响',
      en: 'One GSAP tween per file writes its own width so uploads progress independently',
    },
    category: 'loader',
    tags: ['progress', 'queue', 'gsap'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: UploadQueue,
  },
  {
    id: 'loader2-chart-skeleton',
    name: { zh: '图表骨架', en: 'Chart Shaped Skeleton' },
    description: {
      zh: '柱状图按真实比例摆出占位柱，图形轮廓在加载期保持不变',
      en: 'Placeholder bars sit at real proportions so the chart shape never changes',
    },
    category: 'loader',
    tags: ['skeleton', 'chart', 'stagger'],
    engines: ['css'],
    deps: [],
    demo: ChartSkeleton,
  },
  {
    id: 'loader2-avatar-rows',
    name: { zh: '头像列表骨架', en: 'Avatar Skeleton Rows' },
    description: {
      zh: '列表行按头像加双行文字加尾部标签的真实结构占位',
      en: 'List rows are reserved as avatar, two text lines and a trailing tag',
    },
    category: 'loader',
    tags: ['skeleton', 'list', 'avatar'],
    engines: ['css'],
    deps: [],
    demo: AvatarRows,
  },
  {
    id: 'loader2-media-placeholder',
    name: { zh: '媒体占位', en: 'Media Placeholder With Play' },
    description: {
      zh: '视频占位块保留播放按钮与时长角标，可点击区域先于内容就位',
      en: 'A video slot keeps its play affordance and duration chip before media arrives',
    },
    category: 'loader',
    tags: ['skeleton', 'media', 'shimmer'],
    engines: ['css', 'svg'],
    deps: [],
    demo: MediaPlaceholder,
  },
  {
    id: 'loader2-work-pulse',
    name: { zh: '任务脉冲', en: 'Working Pulse' },
    description: {
      zh: '环形转速与内点亮度同相，加秒表读数让循环读作真实工作',
      en: 'Ring speed and core brightness move together, with a clock so the loop reads as work',
    },
    category: 'loader',
    tags: ['pulse', 'status', 'timer'],
    engines: ['css'],
    deps: [],
    demo: WorkPulse,
  },
  {
    id: 'loader2-phase-wave',
    name: { zh: '正弦相位波', en: 'Sine Phase Wave' },
    description: {
      zh: '单个 phase 补间按 sin(phase − i·0.6) 写出每根条的高度',
      en: 'One phase tween writes each bar height from sin(phase − i·0.6)',
    },
    category: 'loader',
    tags: ['bars', 'wave', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PhaseWave,
  },
  {
    id: 'loader2-arc-tail',
    name: { zh: '弧线拖尾', en: 'Rotating Arc With Tail' },
    description: {
      zh: '沿 250 度弧长的线性渐变让尾端自然淡出，头部是一个实心点',
      en: 'A linear gradient along a 250 degree arc fades the tail behind a solid head',
    },
    category: 'loader',
    tags: ['svg', 'arc', 'gradient'],
    engines: ['svg', 'css'],
    deps: [],
    demo: ArcTail,
  },
  {
    id: 'loader2-typing-indicator',
    name: { zh: '输入中占位', en: 'Typing Placeholder With Caret' },
    description: {
      zh: '三行骨架代表已发出的内容，末尾光标用分段时间轴闪烁',
      en: 'Three skeleton lines stand in for sent content while the caret blinks on a stepped cycle',
    },
    category: 'loader',
    tags: ['typing', 'caret', 'loop'],
    engines: ['css', 'motion'],
    deps: ['motion'],
    demo: TypingIndicator,
  },
  {
    id: 'loader2-dot-grid-fill',
    name: { zh: '点阵渐满', en: 'Dot Grid Filling Progressively' },
    description: {
      zh: '时间轴先错峰充满全部点再错峰复位，循环点状态完全一致',
      en: 'A timeline fills every dot on a stagger then resets on another, so the loop is seamless',
    },
    category: 'loader',
    tags: ['grid', 'stagger', 'timeline'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: DotGridFill,
  },
  {
    id: 'loader2-snap-progress',
    name: { zh: '吸附式进度', en: 'Snapped Determinate Progress' },
    description: {
      zh: 'GSAP 的 snap 把补间值量化到 5 的倍数，进度条与读数同步跳档',
      en: 'GSAP snap quantises the tween to multiples of 5 so bar and readout step together',
    },
    category: 'loader',
    tags: ['progress', 'snap', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SnapProgress,
  },
]

export default entries