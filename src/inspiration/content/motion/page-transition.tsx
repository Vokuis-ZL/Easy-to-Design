import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Flip } from 'gsap/Flip'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'

gsap.registerPlugin(Flip, useGSAP)

const identity = <T extends (...args: never[]) => unknown>(fn: T): T => fn

const VIEWS = [
  { key: 'a', title: 'Overview', body: 'Revenue, sessions and retention at a glance.' },
  { key: 'b', title: 'Cohorts', body: 'Weekly retention broken down by signup cohort.' },
  { key: 'c', title: 'Funnels', body: 'Step-by-step drop-off across the checkout flow.' },
]

function useAutoCycle(length: number, delay: number): [number, (next: number) => void] {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((value) => (value + 1) % length)
    }, delay)
    return () => window.clearInterval(id)
  }, [length, delay])
  return [index, setIndex]
}

function FadeThrough() {
  const [index, setIndex] = useAutoCycle(VIEWS.length, 2600)

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="relative h-[124px] w-full min-w-0">
        <AnimatePresence mode="sync">
          <motion.div
            key={VIEWS[index].key}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 rounded-md border border-line bg-surface px-4"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
              {VIEWS[index].title}
            </span>
            <span className="text-[12px] leading-snug text-muted">{VIEWS[index].body}</span>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex items-center justify-center gap-1.5">
        {VIEWS.map((view, dot) => (
          <button
            key={view.key}
            type="button"
            aria-label={view.title}
            onClick={() => setIndex(dot)}
            className={cn(
              'size-1.5 cursor-pointer rounded-pill transition-colors',
              dot === index ? 'bg-primary' : 'bg-border hover:bg-line-strong',
            )}
          />
        ))}
      </div>
    </div>
  )
}

function SlidePush() {
  const [index, setIndex] = useAutoCycle(VIEWS.length, 2800)

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="relative h-[124px] w-full min-w-0 overflow-hidden rounded-md border border-line">
        <motion.div
          className="absolute inset-y-0 left-0 flex w-full"
          animate={{ x: `${-index * 100}%` }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          {VIEWS.map((view) => (
            <div
              key={view.key}
              className="flex w-full shrink-0 flex-col justify-center gap-1.5 bg-surface px-4"
            >
              <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
                {view.title}
              </span>
              <span className="text-[12px] leading-snug text-muted">{view.body}</span>
            </div>
          ))}
        </motion.div>
      </div>
      <div className="flex items-center justify-center gap-1.5">
        {VIEWS.map((view, dot) => (
          <button
            key={view.key}
            type="button"
            aria-label={view.title}
            onClick={() => setIndex(dot)}
            className={cn(
              'size-1.5 cursor-pointer rounded-pill transition-colors',
              dot === index ? 'bg-primary' : 'bg-border hover:bg-line-strong',
            )}
          />
        ))}
      </div>
    </div>
  )
}

function ScaleClip() {
  const [index, setIndex] = useAutoCycle(VIEWS.length, 2800)

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="relative h-[124px] w-full min-w-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={VIEWS[index].key}
            initial={{ opacity: 0, scale: 0.94, clipPath: 'inset(12% 10% 12% 10%)' }}
            animate={{ opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
            exit={{ opacity: 0, scale: 1.03, clipPath: 'inset(48% 46% 48% 46%)' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 rounded-md border border-line bg-surface px-4"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
              {VIEWS[index].title}
            </span>
            <span className="text-[12px] leading-snug text-muted">{VIEWS[index].body}</span>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex items-center justify-center gap-1.5">
        {VIEWS.map((view, dot) => (
          <button
            key={view.key}
            type="button"
            aria-label={view.title}
            onClick={() => setIndex(dot)}
            className={cn(
              'size-1.5 cursor-pointer rounded-pill transition-colors',
              dot === index ? 'bg-primary' : 'bg-border hover:bg-line-strong',
            )}
          />
        ))}
      </div>
    </div>
  )
}

const FLIP_LAYOUTS = [
  { key: 'grid', label: 'Grid' },
  { key: 'list', label: 'List' },
  { key: 'focus', label: 'Focus' },
]

function FlipLayouts() {
  const scope = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState(0)

  useGSAP(
    (_context, contextSafe) => {
      const root = scope.current
      if (!root) return
      const safe = contextSafe ?? identity
      const enter = safe((elements: Element[]): void => {
        gsap.fromTo(elements, { opacity: 0 }, { opacity: 1, duration: 0.3 })
      })
      const leave = safe((elements: Element[]): void => {
        gsap.to(elements, { opacity: 0, duration: 0.25 })
      })
      const state = Flip.getState(root.querySelectorAll('[data-flip]'))
      Flip.from(state, {
        duration: 0.6,
        ease: 'power2.inOut',
        absolute: true,
        stagger: 0.05,
        onEnter: enter,
        onLeave: leave,
      })
    },
    { scope, dependencies: [layout] },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col gap-3 p-4">
      <div className="flex items-center gap-1.5">
        {FLIP_LAYOUTS.map((item, position) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setLayout(position)}
            className={cn(
              'flex-1 cursor-pointer rounded-sm border px-2 py-1.5 text-[11px] font-medium transition-colors',
              layout === position
                ? 'border-line-strong bg-primary-soft text-primary'
                : 'border-line bg-surface-2 text-muted hover:text-fg',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div
        className={cn(
          'grid h-[124px] w-full min-w-0 gap-1.5',
          layout === 0 && 'grid-cols-3',
          layout === 1 && 'grid-cols-1',
          layout === 2 && 'grid-cols-2 grid-rows-2',
        )}
      >
        {['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta'].map((name, index) => (
          <div
            key={name}
            data-flip
            className={cn(
              'flex items-center justify-center rounded-sm border border-line bg-surface text-[12px] font-medium text-fg',
              layout === 0 && 'h-full',
              layout === 1 && 'h-full',
              layout === 2 && 'h-full',
              index === 0 && 'bg-primary-soft text-primary',
            )}
          >
            {name}
          </div>
        ))}
      </div>
    </div>
  )
}

const CARDS = [
  { id: 'a', title: 'Northwind', meta: '1,204 orders' },
  { id: 'b', title: 'Contoso', meta: '892 orders' },
  { id: 'c', title: 'Initech', meta: '631 orders' },
]

function SharedLayoutCard() {
  const [open, setOpen] = useState<string | null>(null)

  return (
    <div className="flex h-full w-full flex-col gap-2.5 p-4">
      <div className="relative flex min-h-0 flex-1 flex-col gap-2">
        <AnimatePresence mode="popLayout">
          {open === null ? (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="grid flex-1 grid-cols-3 gap-2"
            >
              {CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setOpen(card.id)}
                  className="flex cursor-pointer flex-col justify-center gap-1 rounded-md border border-line bg-surface px-2.5 py-2 text-left transition-colors hover:border-line-strong hover:bg-surface-2"
                >
                  <span className="truncate text-[12px] font-medium text-fg">{card.title}</span>
                  <span className="truncate text-[10px] text-subtle tabular-nums">{card.meta}</span>
                </button>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key={open}
              layout
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-1 flex-col justify-center gap-2 rounded-md border border-line bg-surface px-4 py-3"
            >
              {CARDS.filter((card) => card.id === open).map((card) => (
                <div key={card.id} className="flex flex-col gap-1">
                  <span className="font-display text-[17px] leading-none font-semibold text-fg">
                    {card.title}
                  </span>
                  <span className="text-[12px] text-muted tabular-nums">{card.meta}</span>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="mt-1 w-fit cursor-pointer rounded-sm border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
              >
                Back to grid
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function CircularReveal() {
  const [open, setOpen] = useState(false)
  const [origin, setOrigin] = useState({ x: 50, y: 50 })

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-4 p-4">
      <button
        type="button"
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect()
          setOrigin({
            x: ((event.clientX - box.left) / box.width) * 100,
            y: ((event.clientY - box.top) / box.height) * 100,
          })
          setOpen(true)
        }}
        className="cursor-pointer rounded-sm bg-primary px-4 py-2 text-[12px] font-medium text-primary-fg transition-transform hover:scale-[1.03] active:scale-95"
      >
        Open from here
      </button>
      <p className="max-w-[240px] text-center text-[11px] leading-relaxed text-subtle">
        clip-path circle 的圆心跟随点击位置，半径从 0 扩到足以覆盖整个画布。
      </p>
      <motion.div
        aria-hidden={!open}
        initial={false}
        animate={
          open
            ? { clipPath: `circle(150% at ${origin.x}% ${origin.y}%)`, opacity: 1 }
            : { clipPath: `circle(0% at ${origin.x}% ${origin.y}%)`, opacity: 0 }
        }
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-elevated"
      >
        <span className="font-display text-[18px] font-semibold text-fg">Detail view</span>
        <span className="text-[12px] text-muted">Circular reveal from the tap origin</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-1 cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1.5 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface"
        >
          Close
        </button>
      </motion.div>
    </div>
  )
}

function WipeGradient() {
  const [index, setIndex] = useAutoCycle(VIEWS.length, 2800)

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="relative h-[124px] w-full min-w-0 overflow-hidden rounded-md border border-line">
        {VIEWS.map((view, position) => (
          <div
            key={view.key}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-4"
            style={{ clipPath: position <= index ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)' }}
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
              {view.title}
            </span>
            <span className="text-[12px] leading-snug text-muted">{view.body}</span>
          </div>
        ))}
        <motion.div
          key={`edge-${index}`}
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-primary/45 to-transparent"
        />
      </div>
      <div className="flex items-center justify-center gap-1.5">
        {VIEWS.map((view, dot) => (
          <button
            key={view.key}
            type="button"
            aria-label={view.title}
            onClick={() => setIndex(dot)}
            className={cn(
              'size-1.5 cursor-pointer rounded-pill transition-colors',
              dot === index ? 'bg-primary' : 'bg-border hover:bg-line-strong',
            )}
          />
        ))}
      </div>
    </div>
  )
}

function StackedCards() {
  const [top, setTop] = useState(0)

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="relative h-[150px] w-full min-w-0">
        {VIEWS.map((view, position) => {
          const order = (position - top + VIEWS.length) % VIEWS.length
          return (
            <motion.button
              key={view.key}
              type="button"
              onClick={() => setTop(position)}
              animate={{
                y: order * 14,
                scale: 1 - order * 0.05,
                opacity: order === 0 ? 1 : 0.55 - order * 0.15,
              }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'absolute inset-x-2 top-0 flex cursor-pointer flex-col justify-center gap-1.5 rounded-lg border px-4 py-3 text-left shadow-sm',
                order === 0
                  ? 'z-30 border-line-strong bg-surface'
                  : 'z-10 border-line bg-surface-2',
              )}
            >
              <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
                {view.title}
              </span>
              <span className="truncate text-[12px] text-muted">{view.body}</span>
            </motion.button>
          )
        })}
      </div>
      <p className="text-center text-[11px] text-subtle">Click a card to bring it to the front</p>
    </div>
  )
}

const STAGGER_ROWS = [
  { label: 'Sessions', value: '18,204', width: 100 },
  { label: 'Signups', value: '1,482', width: 62 },
  { label: 'Trials', value: '318', width: 34 },
  { label: 'Paid', value: '96', width: 18 },
]

function CrossfadeStagger() {
  const [index, setIndex] = useAutoCycle(2, 3000)

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <AnimatePresence mode="wait">
        <motion.ul
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="flex flex-1 flex-col justify-center gap-2"
        >
          {STAGGER_ROWS.map((row, position) => (
            <motion.li
              key={row.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.42,
                delay: 0.08 + position * 0.07,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="flex items-center gap-2.5"
            >
              <span className="w-[54px] shrink-0 text-[11px] text-subtle">{row.label}</span>
              <span className="h-4 rounded-xs bg-primary/85" style={{ width: `${row.width}%` }} />
              <span className="ml-auto font-mono text-[11px] text-fg tabular-nums">{row.value}</span>
            </motion.li>
          ))}
        </motion.ul>
      </AnimatePresence>
      <div className="flex items-center justify-center gap-1.5">
        {[0, 1].map((dot) => (
          <button
            key={dot}
            type="button"
            aria-label={`variant ${dot + 1}`}
            onClick={() => setIndex(dot)}
            className={cn(
              'size-1.5 cursor-pointer rounded-pill transition-colors',
              dot === index ? 'bg-primary' : 'bg-border hover:bg-line-strong',
            )}
          />
        ))}
      </div>
    </div>
  )
}

const NAV_ITEMS = ['Overview', 'Cohorts', 'Funnels']

function DirectionalNav() {
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const index = step % NAV_ITEMS.length

  const go = (delta: number): void => {
    setDirection(delta)
    setStep((value) => Math.max(0, value + delta))
  }

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="relative h-[124px] w-full min-w-0 overflow-hidden rounded-md border border-line">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={NAV_ITEMS[index]}
            custom={direction}
            initial={{ x: direction > 0 ? '100%' : '-100%', opacity: 0 }}
            animate={{ x: '0%', opacity: 1 }}
            exit={{ x: direction > 0 ? '-100%' : '100%', opacity: 0 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-4"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
              {NAV_ITEMS[index]}
            </span>
            <span className="text-[12px] leading-snug text-muted">
              Sliding in from the side you navigated to.
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={step === 0}
          className="cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1.5 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-40"
        >
          Back
        </button>
        <span className="font-mono text-[11px] text-subtle tabular-nums">
          {index + 1} / {NAV_ITEMS.length}
        </span>
        <button
          type="button"
          onClick={() => go(1)}
          className="cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1.5 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
        >
          Forward
        </button>
      </div>
    </div>
  )
}

function ModalExpand() {
  const [open, setOpen] = useState(false)

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-3 p-4">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="cursor-pointer rounded-md border border-line bg-surface px-4 py-2.5 text-[12px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface-2"
      >
        Open dialog
      </button>
      <p className="max-w-[250px] text-center text-[11px] leading-relaxed text-subtle">
        Dialog 展开为全屏：共享同一层，只换尺寸与圆角。
      </p>
      <AnimatePresence>
        {open && (
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.86, borderRadius: 28 }}
            animate={{ opacity: 1, scale: 1, borderRadius: 14 }}
            exit={{ opacity: 0, scale: 0.9, borderRadius: 28 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 z-10 flex flex-col justify-center gap-2 border border-line bg-bg-alt px-5"
          >
            <span className="font-display text-[18px] font-semibold text-fg">Fullscreen</span>
            <span className="text-[12px] leading-snug text-muted">
              The dialog grew to fill the frame while keeping its own layer.
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-1 w-fit cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1.5 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
            >
              Close
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function wipe(scope: HTMLDivElement | null): void {
  const panels = scope?.querySelectorAll('[data-panel]')
  if (!panels) return
  gsap.fromTo(
    panels,
    { yPercent: 104, skewY: 7 },
    { yPercent: 0, skewY: 0, duration: 0.72, ease: 'power4.out', stagger: 0.07 },
  )
}

function CurtainSkew() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    wipe(scope.current)
  }, { scope })

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div
        ref={scope}
        className="relative h-[136px] w-full min-w-0 overflow-hidden rounded-md border border-line"
      >
        <div className="absolute inset-0 flex flex-col justify-center gap-1.5 bg-surface px-4">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
            Report
          </span>
          <span className="text-[12px] leading-snug text-muted">
            Four curtains lift away one after another, each skewed on the way up.
          </span>
        </div>
        {[0, 1, 2, 3].map((panel) => (
          <span
            key={panel}
            data-panel
            className="absolute inset-x-0 flex h-1/4 items-center border-b border-line bg-elevated px-4"
            style={{ top: `${panel * 25}%`, transformOrigin: 'bottom center' }}
          >
            <span className="h-1 w-16 rounded-pill bg-border" />
          </span>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          wipe(scope.current)
        }}
        className="self-center cursor-pointer rounded-sm border border-line bg-surface-2 px-3 py-1.5 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
      >
        Replay wipe
      </button>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'transition-fade-through',
    name: { zh: '淡入淡出转场', en: 'Fade Through' },
    description: {
      zh: '两个视图同时在场，交出方淡出、接手方淡入',
      en: 'Both views coexist while the outgoing one fades out and the incoming one fades in',
    },
    category: 'transition',
    tags: ['fade', 'presence'],
    engines: ['motion'],
    deps: ['motion'],
    demo: FadeThrough,
  },
  {
    id: 'transition-slide-push',
    name: { zh: '滑动推移', en: 'Slide Push' },
    description: {
      zh: '横向轨道整体位移，视口不换页而是把下一屏推入',
      en: 'A single horizontal track translates so the next screen is pushed in',
    },
    category: 'transition',
    tags: ['slide', 'push'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SlidePush,
  },
  {
    id: 'transition-scale-clip',
    name: { zh: '缩放裁切', en: 'Scale Clip' },
    description: {
      zh: '入场时 clip-path 由内向外张开，退出时向中心收拢',
      en: 'clip-path opens outward on enter and collapses toward the centre on exit',
    },
    category: 'transition',
    tags: ['clip', 'scale', 'fade'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ScaleClip,
  },
  {
    id: 'transition-flip-layouts',
    name: { zh: 'GSAP Flip 布局', en: 'GSAP Flip Layouts' },
    description: {
      zh: '用 Flip.getState 捕获网格与列表之间的差异并补间位置尺寸',
      en: 'Flip.getState captures the grid-to-list delta and tweens position and size',
    },
    category: 'transition',
    tags: ['flip', 'layout', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: FlipLayouts,
  },
  {
    id: 'transition-shared-layout-card',
    name: { zh: '共享布局卡片', en: 'Shared Layout Card' },
    description: {
      zh: '同一元素从网格位置形变放大为详情视图，返回时逆向收回',
      en: 'One element morphs from its grid cell into the detail view and back again',
    },
    category: 'transition',
    tags: ['layout', 'card', 'shared'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SharedLayoutCard,
  },
  {
    id: 'transition-circular-reveal',
    name: { zh: '圆形揭示', en: 'Circular Reveal' },
    description: {
      zh: 'clip-path circle 的圆心跟随点击坐标，半径从零扩到全屏',
      en: 'A clip-path circle follows the tap coordinates while its radius grows to full size',
    },
    category: 'transition',
    tags: ['clip', 'reveal', 'pointer'],
    engines: ['motion'],
    deps: ['motion'],
    demo: CircularReveal,
  },
  {
    id: 'transition-gradient-wipe',
    name: { zh: '渐变擦除', en: 'Gradient Wipe' },
    description: {
      zh: '视图按 clip-path 逐层覆盖，一条渐变高光扫过接缝',
      en: 'Views stack through clip-path while a gradient highlight sweeps the seam',
    },
    category: 'transition',
    tags: ['wipe', 'gradient', 'clip'],
    engines: ['motion'],
    deps: ['motion'],
    demo: WipeGradient,
  },
  {
    id: 'transition-stacked-cards',
    name: { zh: '卡片堆叠', en: 'Stacked Cards' },
    description: {
      zh: '卡片绝对定位叠放，用 y 与 scale 的层级差表达前后关系',
      en: 'Absolutely stacked cards express depth through y offset and scale per level',
    },
    category: 'transition',
    tags: ['stack', 'depth', 'card'],
    engines: ['motion'],
    deps: ['motion'],
    demo: StackedCards,
  },
  {
    id: 'transition-crossfade-stagger',
    name: { zh: '交叉淡化错峰', en: 'Crossfade Stagger' },
    description: {
      zh: '整体交叉淡化后再对子项做索引延迟的入场错峰',
      en: 'A crossfade of the container followed by an index-delayed stagger on the children',
    },
    category: 'transition',
    tags: ['fade', 'stagger', 'list'],
    engines: ['motion'],
    deps: ['motion'],
    demo: CrossfadeStagger,
  },
  {
    id: 'transition-directional-nav',
    name: { zh: '方向感知导航', en: 'Directional Nav' },
    description: {
      zh: '把导航方向作为自定义值传给 AnimatePresence，决定进出场方向',
      en: 'Navigation direction is passed as a custom value to AnimatePresence to set the sides',
    },
    category: 'transition',
    tags: ['directional', 'nav', 'slide'],
    engines: ['motion'],
    deps: ['motion'],
    demo: DirectionalNav,
  },
  {
    id: 'transition-modal-expand',
    name: { zh: '弹窗展开全屏', en: 'Modal Expand' },
    description: {
      zh: '同一层从居中圆角小窗补间到全屏，退出时反向收回',
      en: 'One layer tweens from a centred rounded dialog to fullscreen and contracts back',
    },
    category: 'transition',
    tags: ['modal', 'expand', 'radius'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ModalExpand,
  },
  {
    id: 'transition-curtain-skew',
    name: { zh: '幕布斜切', en: 'Curtain Skew' },
    description: {
      zh: '四片幕布带 skewY 依次上移揭开内容，transform-origin 决定轴向',
      en: 'Four curtains lift away with skewY in sequence, driven by transform-origin',
    },
    category: 'transition',
    tags: ['curtain', 'skew', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CurtainSkew,
  },
]

export default entries