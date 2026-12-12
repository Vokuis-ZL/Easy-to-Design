import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Flip } from 'gsap/Flip'
import type { EntryDraft } from '@/lib/registry/types'
import { useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

gsap.registerPlugin(Flip, useGSAP)

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1]
const GSAP_OUT = 'expo.out'
const GSAP_IN = 'power3.in'

function DotRow({
  count,
  active,
  onPick,
}: {
  count: number
  active: number
  onPick: (index: number) => void
}) {
  return (
    <div className="flex shrink-0 items-center justify-center gap-1.5">
      {Array.from({ length: count }, (_, dot) => (
        <button
          key={dot}
          type="button"
          aria-label={`View ${dot + 1}`}
          onClick={() => onPick(dot)}
          className={cn(
            'size-1.5 cursor-pointer rounded-pill transition-colors',
            dot === active ? 'bg-primary' : 'bg-line hover:bg-line-strong',
          )}
        />
      ))}
    </div>
  )
}

function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-[88px] w-full min-w-0 overflow-hidden rounded-md border border-line bg-surface">
      {children}
    </div>
  )
}

function Caption({ children }: { children: ReactNode }) {
  return <p className="min-w-0 truncate text-[11px] text-subtle">{children}</p>
}

const PAGES = [
  { key: 'p1', title: 'Overview', body: 'Sessions, revenue and retention in one frame.' },
  { key: 'p2', title: 'Cohorts', body: 'Weekly retention cut by signup cohort.' },
  { key: 'p3', title: 'Funnels', body: 'Step-by-step drop-off across checkout.' },
]

function useAutoPage(count: number, delay: number, enabled: boolean): [number, (n: number) => void] {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const id = window.setInterval(() => {
      setIndex((value) => (value + 1) % count)
    }, delay)
    return () => window.clearInterval(id)
  }, [count, delay, enabled])
  return [index, setIndex]
}

function FadeThroughScale() {
  const [index, setIndex] = useAutoPage(PAGES.length, 2800, true)
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={PAGES[index].key}
            initial={{ opacity: 0, scale: reduced ? 1 : 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reduced ? 1 : 0.97 }}
            transition={{ duration: reduced ? 0.12 : 0.46, ease: EASE_OUT }}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-3.5"
          >
            <span className="truncate text-[11px] font-medium tracking-[0.16em] text-subtle uppercase">
              {PAGES[index].title}
            </span>
            <span className="text-[12px] leading-snug text-muted">{PAGES[index].body}</span>
          </motion.div>
        </AnimatePresence>
      </Stage>
      <DotRow count={PAGES.length} active={index} onPick={setIndex} />
    </div>
  )
}

const TABS = ['Alpha', 'Beta', 'Gamma']

function DirectionalSwap() {
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const index = ((step % TABS.length) + TABS.length) % TABS.length

  const go = (delta: number): void => {
    setDir(delta)
    setStep((value) => value + delta)
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={TABS[index]}
            custom={dir}
            initial={{ x: dir > 0 ? '100%' : '-100%', opacity: 0 }}
            animate={{ x: '0%', opacity: 1 }}
            exit={{ x: dir > 0 ? '-100%' : '100%', opacity: 0 }}
            transition={{ duration: 0.34, ease: EASE_OUT }}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-3.5"
          >
            <span className="truncate font-display text-[15px] font-semibold text-fg">{TABS[index]}</span>
            <Caption>Direction {dir > 0 ? 'forward' : 'back'} drives both sides.</Caption>
          </motion.div>
        </AnimatePresence>
      </Stage>
      <div className="flex w-full max-w-[220px] shrink-0 items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => go(-1)}
          className="cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
        >
          Back
        </button>
        <span className="font-mono text-[10px] text-subtle tabular-nums">
          {index + 1} / {TABS.length}
        </span>
        <button
          type="button"
          onClick={() => go(1)}
          className="cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
        >
          Next
        </button>
      </div>
    </div>
  )
}

const SHARED_CARDS = [
  { id: 's1', title: 'Northwind', meta: '1,204 orders', tone: 'primary' },
  { id: 's2', title: 'Contoso', meta: '892 orders', tone: 'plain' },
  { id: 's3', title: 'Initech', meta: '631 orders', tone: 'plain' },
]

function LayoutIdExpand() {
  const [open, setOpen] = useState<string | null>(null)
  const active = SHARED_CARDS.find((card) => card.id === open)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <AnimatePresence mode="popLayout" initial={false}>
          {active ? (
            <motion.div
              key={active.id}
              layoutId={`shared-${active.id}`}
              transition={{ duration: 0.5, ease: EASE_OUT }}
              className="absolute inset-0 flex flex-col justify-center gap-1.5 rounded-md border border-line bg-elevated px-3.5"
            >
              <span className="truncate font-display text-[16px] font-semibold text-fg">{active.title}</span>
              <Caption>{active.meta} · shared layoutId</Caption>
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="mt-0.5 w-fit cursor-pointer rounded-sm border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface"
              >
                Close
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 grid grid-cols-3 gap-1.5 p-2.5"
            >
              {SHARED_CARDS.map((card) => (
                <motion.button
                  key={card.id}
                  type="button"
                  layoutId={`shared-${card.id}`}
                  transition={{ duration: 0.5, ease: EASE_OUT }}
                  onClick={() => setOpen(card.id)}
                  className={cn(
                    'flex cursor-pointer flex-col justify-center gap-0.5 rounded-md border px-2 py-1.5 text-left',
                    card.tone === 'primary'
                      ? 'border-line-strong bg-primary-soft'
                      : 'border-line bg-surface-2 hover:border-line-strong',
                  )}
                >
                  <span
                    className={cn(
                      'truncate text-[11px] font-medium',
                      card.tone === 'primary' ? 'text-primary' : 'text-fg',
                    )}
                  >
                    {card.title}
                  </span>
                  <span className="truncate text-[10px] text-subtle tabular-nums">{card.meta}</span>
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </Stage>
      <Caption>{open ? 'Tap close to shrink back into the grid' : 'Tap a card to expand it'}</Caption>
    </div>
  )
}

function CircleFromOrigin() {
  const scope = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const reduced = useReducedMotion()

  const { contextSafe } = useGSAP(
    () => {
      gsap.set('[data-cover]', { autoAlpha: 0, pointerEvents: 'none' })
    },
    { scope },
  )

  const reveal = contextSafe((xPercent: number, yPercent: number): void => {
    const cover = scope.current?.querySelector('[data-cover]')
    if (!cover) return
    setOpen(true)
    if (reduced) {
      gsap.set(cover, { autoAlpha: 1, pointerEvents: 'auto' })
      return
    }
    gsap.fromTo(
      cover,
      { clipPath: 'circle(0% at 50% 50%)', autoAlpha: 1, pointerEvents: 'auto' },
      {
        clipPath: `circle(150% at ${xPercent}% ${yPercent}%)`,
        duration: 0.62,
        ease: GSAP_OUT,
      },
    )
  })

  const hide = contextSafe((): void => {
    const cover = scope.current?.querySelector('[data-cover]')
    if (!cover) return
    setOpen(false)
    if (reduced) {
      gsap.set(cover, { autoAlpha: 0, pointerEvents: 'none' })
      return
    }
    gsap.to(cover, {
      clipPath: 'circle(0% at 50% 50%)',
      autoAlpha: 0,
      duration: 0.45,
      ease: GSAP_IN,
      onComplete: () => {
        gsap.set(cover, { pointerEvents: 'none' })
      },
    })
  })

  return (
    <div ref={scope} className="relative flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <div className="absolute inset-0 flex flex-col justify-center gap-1.5 px-3.5">
          <span className="truncate text-[11px] font-medium tracking-[0.16em] text-subtle uppercase">Origin</span>
          <span className="text-[12px] leading-snug text-muted">
            The circle centre is the exact pixel you pressed.
          </span>
        </div>
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }, (_, cell) => (
            <button
              key={cell}
              type="button"
              aria-label={`Open from cell ${cell + 1}`}
              onClick={(event) => {
                const host = event.currentTarget.parentElement
                if (!host) return
                const box = host.getBoundingClientRect()
                reveal(((event.clientX - box.left) / box.width) * 100, ((event.clientY - box.top) / box.height) * 100)
              }}
              className="cursor-pointer border border-line/60 transition-colors hover:bg-surface-2"
            />
          ))}
        </div>
        <div
          data-cover
          className="absolute inset-0 z-10 flex flex-col justify-center gap-1.5 bg-elevated px-3.5"
        >
          <span className="truncate font-display text-[15px] font-semibold text-fg">Detail</span>
          <Caption>circular clip-path from the pointer</Caption>
          <button
            type="button"
            onClick={hide}
            className="mt-0.5 w-fit cursor-pointer rounded-sm border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface"
          >
            Dismiss
          </button>
        </div>
      </Stage>
      <Caption>{open ? 'Tap dismiss to collapse back' : 'Tap any cell to open from there'}</Caption>
    </div>
  )
}

function SoftGradientWipe() {
  const [index, setIndex] = useAutoPage(PAGES.length, 3000, true)

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        {PAGES.map((page, position) => (
          <div
            key={page.key}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-3.5"
            style={{
              WebkitMaskImage: 'linear-gradient(to right, black 0 78%, transparent 100%)',
              WebkitMaskSize: position <= index ? '100% 100%' : '0% 100%',
              WebkitMaskRepeat: 'no-repeat',
              maskImage: 'linear-gradient(to right, black 0 78%, transparent 100%)',
              maskSize: position <= index ? '100% 100%' : '0% 100%',
              maskRepeat: 'no-repeat',
              transition: 'mask-size 620ms cubic-bezier(0.16,1,0.3,1)',
            }}
          >
            <span className="truncate text-[11px] font-medium tracking-[0.16em] text-subtle uppercase">
              {page.title}
            </span>
            <span className="text-[12px] leading-snug text-muted">{page.body}</span>
          </div>
        ))}
      </Stage>
      <DotRow count={PAGES.length} active={index} onPick={setIndex} />
    </div>
  )
}

const FAN_ITEMS = ['Brief', 'Draft', 'Review', 'Ship']

function FanOutStack() {
  const scope = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const reduced = useReducedMotion()

  const { contextSafe } = useGSAP(
    () => {
      gsap.set('[data-fan]', { y: 0, rotation: 0, scale: 1, autoAlpha: 1 })
    },
    { scope },
  )

  const toggle = contextSafe((): void => {
    const cards = scope.current?.querySelectorAll('[data-fan]')
    if (!cards || cards.length === 0) return
    setOpen((value) => !value)
    if (reduced) {
      gsap.set(cards, { y: 0, rotation: 0, scale: 1 })
      return
    }
    const spread = open ? 0 : 1
    cards.forEach((card, index) => {
      const offset = index - (cards.length - 1) / 2
      gsap.to(card, {
        y: spread * (index * 16),
        rotation: spread * offset * 3.4,
        scale: 1 - spread * index * 0.03,
        duration: 0.55,
        ease: GSAP_OUT,
        overwrite: true,
      })
    })
  })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative h-[72px] w-[190px]">
            {FAN_ITEMS.map((item, index) => (
              <span
                key={item}
                data-fan
                className={cn(
                  'absolute inset-x-0 flex h-[26px] items-center justify-between rounded-sm border px-2.5 text-[11px] font-medium',
                  index === 0 ? 'z-30 border-line-strong bg-surface' : 'z-10 border-line bg-surface-2',
                )}
                style={{ top: index * 10 }}
              >
                <span className="truncate text-fg">{item}</span>
                <span className="shrink-0 font-mono text-[10px] text-subtle tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </span>
            ))}
          </div>
        </div>
      </Stage>
      <button
        type="button"
        onClick={toggle}
        className="shrink-0 cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
      >
        {open ? 'Collapse' : 'Fan out'}
      </button>
    </div>
  )
}

const STEPS = [
  { label: 'Sessions', value: '18,204' },
  { label: 'Signups', value: '1,482' },
  { label: 'Trials', value: '318' },
]

function StaggerCrossfade() {
  const [index, setIndex] = useAutoPage(STEPS.length, 3000, true)
  const flip = index % 2 === 1
  const reduced = useReducedMotion()

  const rows = flip ? [...STEPS].reverse() : STEPS

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <AnimatePresence mode="wait" initial={false}>
          <motion.ul
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.1 : 0.24, ease: 'easeOut' }}
            className="absolute inset-0 flex flex-col justify-center gap-2 px-3.5"
          >
            {rows.map((row, position) => (
              <motion.li
                key={`${index}-${row.label}`}
                initial={{ opacity: 0, y: reduced ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduced ? 0.1 : 0.4,
                  delay: reduced ? 0 : 0.06 + position * 0.08,
                  ease: EASE_OUT,
                }}
                className="flex items-center gap-2"
              >
                <span className="w-[52px] shrink-0 truncate text-[11px] text-subtle">{row.label}</span>
                <span className="h-1.5 shrink-0 rounded-pill bg-primary/80" style={{ width: `${68 - position * 16}%` }} />
                <span className="ml-auto shrink-0 font-mono text-[11px] text-fg tabular-nums">{row.value}</span>
              </motion.li>
            ))}
          </motion.ul>
        </AnimatePresence>
      </Stage>
      <DotRow count={STEPS.length} active={index} onPick={setIndex} />
    </div>
  )
}

const CURTAIN_COUNT = 5

function SkewCurtain() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  const play = (): void => {
    const panels = scope.current?.querySelectorAll('[data-slat]')
    if (!panels || panels.length === 0) return
    gsap.killTweensOf(panels)
    if (reduced) {
      gsap.set(panels, { scaleY: 0, skewY: 0, transformOrigin: 'top center' })
      return
    }
    gsap.fromTo(
      panels,
      { scaleY: 1, skewY: 0 },
      {
        scaleY: 0,
        skewY: 4,
        transformOrigin: 'top center',
        duration: 0.62,
        ease: 'power3.inOut',
        stagger: { each: 0.07, from: 'center' },
      },
    )
  }

  const { contextSafe } = useGSAP(
    () => {
      play()
    },
    { scope },
  )

  const replay = contextSafe((): void => {
    play()
  })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <div className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-3.5">
          <span className="truncate text-[11px] font-medium tracking-[0.16em] text-subtle uppercase">Report</span>
          <span className="text-[12px] leading-snug text-muted">
            Five slats collapse to the top edge, skewed as they go.
          </span>
        </div>
        {Array.from({ length: CURTAIN_COUNT }, (_, slat) => (
          <span
            key={slat}
            data-slat
            className="absolute inset-x-0 bg-elevated"
            style={{ top: `${slat * (100 / CURTAIN_COUNT)}%`, height: `calc(${100 / CURTAIN_COUNT}% + 1px)` }}
          >
            <span className="block h-px w-full bg-line" />
          </span>
        ))}
      </Stage>
      <button
        type="button"
        onClick={replay}
        className="shrink-0 cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
      >
        Replay curtain
      </button>
    </div>
  )
}

function ZoomThrough() {
  const [index, setIndex] = useAutoPage(PAGES.length, 2900, true)
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={PAGES[index].key}
            initial={{ opacity: 0, scale: reduced ? 1 : 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reduced ? 1 : 1.22 }}
            transition={{ duration: reduced ? 0.12 : 0.5, ease: EASE_OUT }}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-3.5"
          >
            <span className="truncate text-[11px] font-medium tracking-[0.16em] text-subtle uppercase">
              {PAGES[index].title}
            </span>
            <span className="text-[12px] leading-snug text-muted">{PAGES[index].body}</span>
          </motion.div>
        </AnimatePresence>
      </Stage>
      <DotRow count={PAGES.length} active={index} onPick={setIndex} />
    </div>
  )
}

const GRID_ITEMS = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta']

function FlipGridList() {
  const scope = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  const pending = useRef<Flip.FlipState | null>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const state = pending.current
      pending.current = null
      if (!state || reduced) return
      Flip.from(state, {
        duration: 0.58,
        ease: 'power2.inOut',
        absolute: true,
        stagger: 0.04,
        onEnter: (elements) => gsap.fromTo(elements, { opacity: 0 }, { opacity: 1, duration: 0.28 }),
        onLeave: (elements) => gsap.to(elements, { opacity: 0, duration: 0.22 }),
      })
    },
    { scope, dependencies: [layout] },
  )

  const choose = (mode: 'grid' | 'list'): void => {
    const root = scope.current
    if (!root) return
    const targets = root.querySelectorAll('[data-cell]')
    pending.current = targets.length > 0 ? Flip.getState(targets) : null
    setLayout(mode)
  }

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <div className="flex w-full max-w-[190px] shrink-0 gap-1.5">
        {(['grid', 'list'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => choose(mode)}
            className={cn(
              'flex-1 cursor-pointer rounded-sm border px-2 py-1 text-[11px] font-medium capitalize transition-colors',
              layout === mode
                ? 'border-line-strong bg-primary-soft text-primary'
                : 'border-line bg-surface-2 text-muted hover:text-fg',
            )}
          >
            {mode}
          </button>
        ))}
      </div>
      <div
        className={cn(
          'h-[84px] w-full max-w-[220px] min-w-0 gap-1',
          layout === 'grid' ? 'grid grid-cols-3' : 'flex flex-col',
        )}
      >
        {GRID_ITEMS.map((name, index) => (
          <div
            key={name}
            data-cell
            className={cn(
              'flex min-w-0 items-center justify-center rounded-sm border px-1.5 text-[11px] leading-none font-medium',
              layout === 'list' && 'flex-1 justify-between',
              index === 0 ? 'border-line-strong bg-primary-soft text-primary' : 'border-line bg-surface text-fg',
            )}
          >
            <span className="truncate">{name}</span>
            {layout === 'list' && (
              <span className="shrink-0 font-mono text-[10px] text-subtle tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function SwipeAway() {
  const scope = useRef<HTMLDivElement>(null)
  const [gone, setGone] = useState(false)
  const reduced = useReducedMotion()

  const { contextSafe } = useGSAP(
    () => {
      gsap.set('[data-swipe]', { x: 0, y: 0, rotation: 0, autoAlpha: 1 })
    },
    { scope },
  )

  const throwOut = contextSafe((): void => {
    const card = scope.current?.querySelector('[data-swipe]')
    if (!card) return
    setGone(true)
    if (reduced) {
      gsap.set(card, { autoAlpha: 0 })
      return
    }
    gsap.to(card, {
      x: 320,
      y: -40,
      rotation: 14,
      autoAlpha: 0,
      duration: 0.55,
      ease: GSAP_IN,
      onComplete: () => {
        gsap.set(card, { x: 0, y: 0, rotation: 0 })
      },
    })
  })

  const reset = contextSafe((): void => {
    const card = scope.current?.querySelector('[data-swipe]')
    if (!card) return
    setGone(false)
    if (reduced) {
      gsap.set(card, { autoAlpha: 1 })
      return
    }
    gsap.fromTo(
      card,
      { x: -180, rotation: -8, autoAlpha: 0 },
      { x: 0, y: 0, rotation: 0, autoAlpha: 1, duration: 0.5, ease: GSAP_OUT },
    )
  })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <div className="absolute inset-0 flex items-center justify-center px-4">
          <div
            data-swipe
            className="flex w-full max-w-[200px] flex-col justify-center gap-1 rounded-md border border-line bg-elevated px-3 py-3"
          >
            <span className="truncate text-[12px] font-medium text-fg">Discard draft?</span>
            <span className="truncate text-[11px] text-subtle">The card leaves along its own vector.</span>
          </div>
        </div>
      </Stage>
      <button
        type="button"
        onClick={gone ? reset : throwOut}
        className="shrink-0 cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
      >
        {gone ? 'Bring it back' : 'Swipe away'}
      </button>
    </div>
  )
}

const BLIND_COUNT = 8

function VerticalBlinds() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  const play = (): void => {
    const blinds = scope.current?.querySelectorAll('[data-blind]')
    if (!blinds || blinds.length === 0) return
    gsap.killTweensOf(blinds)
    if (reduced) {
      gsap.set(blinds, { scaleY: 0, transformOrigin: 'top center' })
      return
    }
    gsap.fromTo(
      blinds,
      { scaleY: 1 },
      {
        scaleY: 0,
        transformOrigin: 'top center',
        duration: 0.5,
        ease: 'power3.inOut',
        stagger: { each: 0.045, from: 'start' },
      },
    )
  }

  const { contextSafe } = useGSAP(
    () => {
      play()
    },
    { scope },
  )

  const replay = contextSafe((): void => {
    play()
  })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <div className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-3.5">
          <span className="truncate text-[11px] font-medium tracking-[0.16em] text-subtle uppercase">Ledger</span>
          <span className="text-[12px] leading-snug text-muted">
            Columns retract to the top one after another.
          </span>
        </div>
        {Array.from({ length: BLIND_COUNT }, (_, blind) => (
          <span
            key={blind}
            data-blind
            className="absolute inset-y-0 bg-elevated/90"
            style={{ left: `${(blind * 100) / BLIND_COUNT}%`, width: `${100 / BLIND_COUNT + 0.4}%` }}
          />
        ))}
      </Stage>
      <button
        type="button"
        onClick={replay}
        className="shrink-0 cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
      >
        Replay blinds
      </button>
    </div>
  )
}

const MASK_CLOSED = 'radial-gradient(circle at 50% 50%, black 0%, transparent 0%)'
const MASK_OPEN = 'radial-gradient(circle at 50% 50%, black 78%, transparent 100%)'

function MaskDissolve() {
  const [index, setIndex] = useAutoPage(PAGES.length, 3000, true)
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={PAGES[index].key}
            initial={{ opacity: 0, maskImage: MASK_CLOSED }}
            animate={{ opacity: 1, maskImage: MASK_OPEN }}
            exit={{ opacity: 0, maskImage: MASK_CLOSED }}
            transition={{ duration: reduced ? 0.12 : 0.55, ease: EASE_OUT }}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-3.5"
          >
            <span className="truncate text-[11px] font-medium tracking-[0.16em] text-subtle uppercase">
              {PAGES[index].title}
            </span>
            <span className="text-[12px] leading-snug text-muted">{PAGES[index].body}</span>
          </motion.div>
        </AnimatePresence>
      </Stage>
      <DotRow count={PAGES.length} active={index} onPick={setIndex} />
    </div>
  )
}

function ScaleAndBlur() {
  const [index, setIndex] = useAutoPage(PAGES.length, 3000, true)
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={PAGES[index].key}
            initial={{ opacity: 0, scale: reduced ? 1 : 0.95, filter: reduced ? 'blur(0px)' : 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: reduced ? 1 : 1.05, filter: reduced ? 'blur(0px)' : 'blur(8px)' }}
            transition={{ duration: reduced ? 0.12 : 0.48, ease: EASE_OUT }}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-3.5"
          >
            <span className="truncate text-[11px] font-medium tracking-[0.16em] text-subtle uppercase">
              {PAGES[index].title}
            </span>
            <span className="text-[12px] leading-snug text-muted">{PAGES[index].body}</span>
          </motion.div>
        </AnimatePresence>
      </Stage>
      <DotRow count={PAGES.length} active={index} onPick={setIndex} />
    </div>
  )
}

const STACK_PANES = [
  { key: 'front', title: 'Inbox', body: 'Three threads need a reply today.' },
  { key: 'back', title: 'Archive', body: 'Everything filed before the quarter closed.' },
]

function PushAndPop() {
  const [front, setFront] = useState(true)
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        {STACK_PANES.map((pane, position) => {
          const isFront = (position === 0) === front
          return (
            <motion.div
              key={pane.key}
              initial={false}
              animate={{
                y: isFront ? 0 : reduced ? 10 : 18,
                scale: isFront ? 1 : 0.93,
                opacity: isFront ? 1 : 0.55,
                zIndex: isFront ? 2 : 1,
              }}
              transition={{
                duration: reduced ? 0.12 : 0.46,
                ease: isFront ? EASE_OUT : [0.4, 0, 1, 1],
              }}
              className={cn(
                'absolute inset-x-2.5 top-2.5 flex flex-col justify-center gap-1 rounded-md border px-3 py-2.5',
                isFront ? 'border-line-strong bg-surface' : 'border-line bg-surface-2',
              )}
            >
              <span className="truncate text-[11px] font-medium tracking-[0.16em] text-subtle uppercase">
                {pane.title}
              </span>
              <span className="truncate text-[12px] text-muted">{pane.body}</span>
            </motion.div>
          )
        })}
      </Stage>
      <button
        type="button"
        onClick={() => setFront((value) => !value)}
        className="shrink-0 cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
      >
        {front ? 'Push front back' : 'Pop back to front'}
      </button>
    </div>
  )
}

function ReducedMotionSwap() {
  const [index, setIndex] = useAutoPage(PAGES.length, 3000, true)
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3">
      <Stage>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={PAGES[index].key}
            initial={reduced ? false : { opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? undefined : { opacity: 0, x: -40 }}
            transition={{ duration: reduced ? 0 : 0.4, ease: EASE_OUT }}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-3.5"
          >
            <span className="truncate text-[11px] font-medium tracking-[0.16em] text-subtle uppercase">
              {PAGES[index].title}
            </span>
            <span className="text-[12px] leading-snug text-muted">{PAGES[index].body}</span>
          </motion.div>
        </AnimatePresence>
      </Stage>
      <div className="flex w-full max-w-[230px] shrink-0 items-center justify-between gap-2">
        <DotRow count={PAGES.length} active={index} onPick={setIndex} />
        <span
          className={cn(
            'shrink-0 rounded-pill px-2 py-0.5 font-mono text-[9px] tracking-[0.12em] uppercase',
            reduced ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-subtle',
          )}
        >
          {reduced ? 'instant' : 'animated'}
        </span>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'transition2-fade-through-scale',
    name: { zh: '淡出淡入带缩放', en: 'Fade Through With Scale' },
    description: {
      zh: 'popLayout 模式下旧视图缩小淡出、新视图由大一号淡入，形成一次穿透',
      en: 'Under popLayout the outgoing view shrinks away while the incoming one fades in larger',
    },
    category: 'transition',
    tags: ['fade', 'scale', 'presence'],
    engines: ['motion'],
    deps: ['motion'],
    demo: FadeThroughScale,
  },
  {
    id: 'transition2-directional-swap',
    name: { zh: '方向交换', en: 'Directional Swap' },
    description: {
      zh: '前进后退写入自定义方向值，AnimatePresence 据此决定两侧进出场',
      en: 'A custom direction value decides which sides the two views enter and exit from',
    },
    category: 'transition',
    tags: ['directional', 'nav', 'slide'],
    engines: ['motion'],
    deps: ['motion'],
    demo: DirectionalSwap,
  },
  {
    id: 'transition2-layoutid-expand',
    name: { zh: 'layoutId 共享展开', en: 'Layout Id Expand' },
    description: {
      zh: '同一 layoutId 在网格与详情之间交接，Motion 补间位置与尺寸',
      en: 'One layoutId hands over between the grid cell and the detail view',
    },
    category: 'transition',
    tags: ['layout', 'shared', 'card'],
    engines: ['motion'],
    deps: ['motion'],
    demo: LayoutIdExpand,
  },
  {
    id: 'transition2-circle-from-origin',
    name: { zh: '按点击原点开圆', en: 'Circle From Click Origin' },
    description: {
      zh: '以指针在舞台内的百分比为圆心补间 clip-path circle，半径扩到全屏',
      en: 'The click position becomes the centre of a clip-path circle growing to full size',
    },
    category: 'transition',
    tags: ['clip', 'pointer', 'reveal'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CircleFromOrigin,
  },
  {
    id: 'transition2-soft-gradient-wipe',
    name: { zh: '柔边渐变擦除', en: 'Soft Gradient Wipe' },
    description: {
      zh: '用 mask-size 从零展开一条渐变遮罩，尾端留出柔边而不是硬切',
      en: 'A gradient mask expands from zero width, leaving a soft edge instead of a hard cut',
    },
    category: 'transition',
    tags: ['wipe', 'gradient', 'mask'],
    engines: ['css'],
    deps: [],
    demo: SoftGradientWipe,
  },
  {
    id: 'transition2-fan-out-stack',
    name: { zh: '卡片扇开', en: 'Fan Out Then Collapse' },
    description: {
      zh: 'GSAP 按索引给每张卡片不同的 y 与 rotation 扇形展开，再收回原位',
      en: 'GSAP fans the cards with per-index y and rotation, then collapses them back',
    },
    category: 'transition',
    tags: ['stack', 'fan', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: FanOutStack,
  },
  {
    id: 'transition2-stagger-crossfade',
    name: { zh: '交叉淡化错峰入场', en: 'Stagger Crossfade' },
    description: {
      zh: '容器先完成交叉淡化，子项再按索引延迟逐条落位',
      en: 'The container crossfades first, then children land on an index delay',
    },
    category: 'transition',
    tags: ['fade', 'stagger', 'list'],
    engines: ['motion'],
    deps: ['motion'],
    demo: StaggerCrossfade,
  },
  {
    id: 'transition2-skew-curtain',
    name: { zh: '斜切幕布收起', en: 'Skew Curtain Retract' },
    description: {
      zh: '五片幕布以 top 为 transform-origin 缩到零高度，过程中保持 skewY',
      en: 'Five slats scale to zero height from the top edge while holding a skewY',
    },
    category: 'transition',
    tags: ['curtain', 'skew', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SkewCurtain,
  },
  {
    id: 'transition2-zoom-through',
    name: { zh: '穿越缩放', en: 'Zoom Through' },
    description: {
      zh: '旧视图向镜头外放大消失，新视图从远处推近到原位',
      en: 'The outgoing view grows past the lens while the incoming one pushes in from far away',
    },
    category: 'transition',
    tags: ['zoom', 'scale', 'fade'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ZoomThrough,
  },
  {
    id: 'transition2-flip-grid-list',
    name: { zh: '网格列表翻转', en: 'Flip Grid To List' },
    description: {
      zh: 'Flip.getState 捕获布局差异后以 absolute 定位补间，进出项单独淡入淡出',
      en: 'Flip.getState captures the delta and tweens it with absolute positioning and fades',
    },
    category: 'transition',
    tags: ['flip', 'layout', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: FlipGridList,
  },
  {
    id: 'transition2-swipe-away',
    name: { zh: '滑出丢弃', en: 'Swipe Away' },
    description: {
      zh: '卡片沿自身向量带旋转飞出画布，回来时从反方向弹入',
      en: 'The card flies out along its own vector with rotation and springs back from the opposite side',
    },
    category: 'transition',
    tags: ['swipe', 'exit', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SwipeAway,
  },
  {
    id: 'transition2-vertical-blinds',
    name: { zh: '纵向百叶', en: 'Vertical Blinds' },
    description: {
      zh: '等宽竖条按顺序 scaleY 归零，transform-origin 固定在顶边',
      en: 'Equal-width columns scale to zero in sequence with the origin pinned to the top',
    },
    category: 'transition',
    tags: ['blinds', 'columns', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: VerticalBlinds,
  },
  {
    id: 'transition2-mask-dissolve',
    name: { zh: '遮罩溶解', en: 'Mask Dissolve' },
    description: {
      zh: 'radial-gradient 作为 mask-image，半径从零扩到全屏实现边缘溶解',
      en: 'A radial-gradient mask grows from zero radius to dissolve the edges of the view',
    },
    category: 'transition',
    tags: ['mask', 'dissolve', 'fade'],
    engines: ['motion'],
    deps: ['motion'],
    demo: MaskDissolve,
  },
  {
    id: 'transition2-scale-and-blur',
    name: { zh: '缩放加模糊', en: 'Scale And Blur' },
    description: {
      zh: '进出两侧同时补间 scale 与 filter blur，用景深差代替硬切',
      en: 'Both sides tween scale and filter blur so depth replaces the hard cut',
    },
    category: 'transition',
    tags: ['scale', 'blur', 'depth'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ScaleAndBlur,
  },
  {
    id: 'transition2-push-and-pop',
    name: { zh: '前后推挤', en: 'Push And Pop' },
    description: {
      zh: '两张视图常驻同一层，靠 y、scale、zIndex 的交换表达前后关系',
      en: 'Two views share one layer and swap y, scale and zIndex to express depth order',
    },
    category: 'transition',
    tags: ['stack', 'depth', 'swap'],
    engines: ['motion'],
    deps: ['motion'],
    demo: PushAndPop,
  },
  {
    id: 'transition2-reduced-motion-swap',
    name: { zh: '减弱动效直切', en: 'Reduced Motion Swap' },
    description: {
      zh: '读取 prefers-reduced-motion，为真时把进出场初值与时长全部置空直接替换',
      en: 'With reduced motion the enter and exit values are dropped so the view just swaps',
    },
    category: 'transition',
    tags: ['reduced-motion', 'accessibility', 'fade'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ReducedMotionSwap,
  },
]

export default entries
