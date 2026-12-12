import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react'
import type { AnimationPlaybackControlsWithThen } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Draggable } from 'gsap/Draggable'
import { Archive, GripVertical, Share2, Star, Tag, Trash2, Undo2 } from 'lucide-react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { EntryDraft } from '@/lib/registry/types'
import { useEscapeKey } from '@/lib/hooks'
import { cn } from '@/lib/utils'

gsap.registerPlugin(Draggable, useGSAP)

const wrapDeg = gsap.utils.wrap(0, 360)

function rubberBand(distance: number, dimension: number, constant = 0.55): number {
  return (distance * constant * dimension) / (dimension + constant * Math.abs(distance))
}

function useAxisDrag(onRelease: (dx: number, vx: number) => void, map?: (value: number) => number) {
  const x = useMotionValue(0)
  const origin = useRef({ x: 0, t: 0, id: -1 })
  const start = useRef(0)
  const velocity = useRef(0)
  const [active, setActive] = useState(false)

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>): void => {
    event.currentTarget.setPointerCapture(event.pointerId)
    start.current = x.get()
    origin.current = { x: event.clientX, t: event.timeStamp, id: event.pointerId }
    velocity.current = 0
    setActive(true)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLElement>): void => {
    if (origin.current.id !== event.pointerId) return
    const raw = start.current + (event.clientX - origin.current.x)
    const dt = Math.max(event.timeStamp - origin.current.t, 1)
    velocity.current = ((event.clientX - origin.current.x) / dt) * 1000
    origin.current = { x: event.clientX, t: event.timeStamp, id: event.pointerId }
    x.set(map ? map(raw) : raw)
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLElement>): void => {
    if (origin.current.id !== event.pointerId) return
    origin.current = { ...origin.current, id: -1 }
    setActive(false)
    onRelease(x.get(), velocity.current)
  }

  return {
    x,
    active,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
  }
}

function DragBounds() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const stage = scope.current?.querySelector<HTMLElement>('[data-stage]')
    const box = scope.current?.querySelector<HTMLElement>('[data-box]')
    const readout = scope.current?.querySelector<HTMLElement>('[data-readout]')
    if (!stage || !box || !readout) return
    const write = (): void => {
      const x = Number(gsap.getProperty(box, 'x'))
      const y = Number(gsap.getProperty(box, 'y'))
      readout.textContent = `${Math.round(x)} , ${Math.round(y)}`
    }
    const instances = Draggable.create(box, {
      type: 'x,y',
      bounds: stage,
      edgeResistance: 1,
      inertia: false,
      onPressInit: write,
      onDrag: write,
      onRelease: write,
    })
    return () => {
      instances.forEach((item) => item.kill())
    }
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full flex-col justify-center gap-2 p-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">Bounds</span>
        <span data-readout className="font-mono text-[11px] text-muted tabular-nums">
          0 , 0
        </span>
      </div>
      <div
        data-stage
        className="atlas-dots-bg relative h-20 w-full overflow-hidden rounded-lg border border-line"
      >
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-line/70" />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-line/70" />
        <div
          data-box
          className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none place-items-center rounded-lg border border-primary/50 bg-primary text-[10px] font-semibold text-primary-fg shadow-md active:cursor-grabbing"
        >
          drag
        </div>
      </div>
    </div>
  )
}

function InertiaThrow() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const stage = scope.current?.querySelector<HTMLElement>('[data-stage]')
    const tile = scope.current?.querySelector<HTMLElement>('[data-tile]')
    const travel = scope.current?.querySelector<HTMLElement>('[data-travel]')
    const count = scope.current?.querySelector<HTMLElement>('[data-count]')
    if (!stage || !tile || !travel || !count) return
    const instances = Draggable.create(tile, {
      type: 'x,y',
      bounds: stage,
      edgeResistance: 0.7,
      throwProps: true,
      overshootTolerance: 0.35,
      onPressInit: () => {
        travel.textContent = '0'
        gsap.to(tile, { scale: 1.06, duration: 0.22, ease: 'power2.out' })
      },
      onThrowUpdate: () => {
        const item = instances[0]
        if (!item) return
        const left = Math.abs(item.endX - item.x) + Math.abs(item.endY - item.y)
        travel.textContent = String(Math.round(left))
      },
      onRelease: () => {
        gsap.to(tile, { scale: 1, duration: 0.5, ease: 'power2.out' })
      },
      onThrowComplete: () => {
        count.textContent = String(Number(count.textContent ?? '0') + 1)
        gsap.to(tile, { x: 0, y: 0, duration: 0.75, ease: 'power3.inOut', delay: 0.3 })
      },
    })
    return () => {
      instances.forEach((item) => item.kill())
    }
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full flex-col justify-center gap-2 p-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">Inertia</span>
        <span className="flex items-center gap-3 font-mono text-[11px] text-muted tabular-nums">
          <span>
            <span className="text-subtle">travel </span>
            <span data-travel>0</span>
          </span>
          <span>
            <span className="text-subtle">throws </span>
            <span data-count>0</span>
          </span>
        </span>
      </div>
      <div
        data-stage
        className="atlas-grid-bg relative h-20 w-full overflow-hidden rounded-lg border border-line"
      >
        <div
          data-tile
          className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none place-items-center rounded-lg border border-accent/50 bg-accent/90 font-mono text-[10px] font-medium text-accent-fg shadow-md active:cursor-grabbing"
        >
          throw
        </div>
      </div>
    </div>
  )
}

function SwipeDismiss() {
  const [present, setPresent] = useState(true)
  const [direction, setDirection] = useState(1)
  const controls = useRef<AnimationPlaybackControlsWithThen | null>(null)
  const token = useRef(0)

  const finish = (dx: number, vx: number): void => {
    const far = Math.abs(dx) > 84
    const fast = Math.abs(vx) > 520
    controls.current?.stop()
    if (!far && !fast) {
      controls.current = animate(x, 0, { type: 'spring', stiffness: 420, damping: 34, mass: 0.9 })
      return
    }
    const sign = dx === 0 ? Math.sign(vx) || 1 : Math.sign(dx)
    setDirection(sign)
    token.current += 1
    const mine = token.current
    controls.current = animate(x, sign * 380, { duration: 0.26, ease: [0.4, 0, 1, 1] })
    void controls.current.then(() => {
      if (token.current !== mine) return
      x.set(0)
      setPresent(false)
    })
  }

  const { x, active, handlers } = useAxisDrag(finish)
  const rotate = useTransform(x, [-280, 0, 280], [-11, 0, 11], { clamp: true })
  const leftHint = useTransform(x, [-76, -34], [1, 0], { clamp: true })
  const rightHint = useTransform(x, [34, 76], [0, 1], { clamp: true })

  useEffect(
    () => () => {
      token.current += 1
      controls.current?.stop()
    },
    [],
  )

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-2">
      <div className="relative h-[80px] w-full max-w-[296px]">
        {present ? (
          <motion.div
            {...handlers}
            style={{ x, rotate }}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: active ? 0.985 : 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="absolute inset-0 cursor-grab touch-pan-y select-none rounded-lg border border-line bg-surface p-2.5 shadow-md active:cursor-grabbing"
          >
            <div className="flex items-center gap-2.5">
              <span className="size-7 shrink-0 rounded-md bg-primary-soft" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-fg">Weekly motion review</p>
                <p className="truncate text-[12px] text-muted">
                  Twelve new gestures landed this week.
                </p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="rounded-pill bg-accent-soft px-2 py-0.5 text-[11px] text-accent">
                gesture
              </span>
              <span className="rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
                3 min
              </span>
            </div>
            <motion.span
              style={{ opacity: leftHint }}
              className="absolute top-2 left-2 rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-accent"
            >
              Archive
            </motion.span>
            <motion.span
              style={{ opacity: rightHint }}
              className="absolute top-2 right-2 rounded-pill bg-danger/15 px-2 py-0.5 text-[11px] font-medium text-danger"
            >
              Delete
            </motion.span>
          </motion.div>
        ) : (
          <div className="animate-[atlas-fade-up_0.3s_ease-out] flex h-full w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line">
            <p className="text-[12px] text-muted">
              Dismissed {direction > 0 ? 'right' : 'left'}
            </p>
            <button
              type="button"
              onClick={() => {
                token.current += 1
                x.set(0)
                setPresent(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
            >
              <Undo2 className="size-3.5" aria-hidden />
              Restore
            </button>
          </div>
        )}
      </div>
      <p className="text-center text-[11px] leading-tight text-subtle">
        Distance or velocity past threshold dismisses.
      </p>
    </div>
  )
}

const REVEAL_WIDTH = 152

function SwipeReveal() {
  const [status, setStatus] = useState<'inbox' | 'archived' | 'deleted'>('inbox')
  const [open, setOpen] = useState(false)
  const controls = useRef<AnimationPlaybackControlsWithThen | null>(null)

  const settle = (dx: number): void => {
    const shouldOpen = dx < -REVEAL_WIDTH * 0.42
    setOpen(shouldOpen)
    controls.current?.stop()
    controls.current = animate(x, shouldOpen ? -REVEAL_WIDTH : 0, {
      type: 'spring',
      stiffness: 460,
      damping: 36,
      mass: 0.9,
    })
  }

  const map = (value: number): number => {
    if (value > 0) return rubberBand(value, 90)
    if (value < -REVEAL_WIDTH) return -REVEAL_WIDTH - rubberBand(value + REVEAL_WIDTH, 90)
    return value
  }

  const { x, active, handlers } = useAxisDrag((dx) => settle(dx), map)
  const hintOpacity = useTransform(x, [-128, -46], [0, 1], { clamp: true })
  const hintShift = useTransform(x, [-128, -46], [8, 0], { clamp: true })

  useEffect(
    () => () => {
      controls.current?.stop()
    },
    [],
  )

  const close = (next: 'inbox' | 'archived' | 'deleted'): void => {
    setStatus(next)
    setOpen(false)
    controls.current?.stop()
    controls.current = animate(x, 0, { type: 'spring', stiffness: 460, damping: 36 })
  }

  return (
    <div className="flex h-full w-full flex-col justify-center gap-3 p-3">
      <div className="relative overflow-hidden rounded-lg border border-line">
        <div className="absolute inset-0 flex items-center justify-end gap-1.5 bg-danger/10 p-2">
          <motion.button
            type="button"
            onClick={() => close('archived')}
            className="grid size-11 place-items-center rounded-md border border-line bg-surface-2 text-muted transition-colors hover:border-accent/50 hover:text-accent"
            aria-label="Archive"
          >
            <Archive className="size-4" aria-hidden />
          </motion.button>
          <motion.button
            type="button"
            onClick={() => close('deleted')}
            className="grid size-11 place-items-center rounded-md border border-line bg-surface-2 text-muted transition-colors hover:border-danger/50 hover:text-danger"
            aria-label="Delete"
          >
            <Trash2 className="size-4" aria-hidden />
          </motion.button>
        </div>
        <motion.div
          {...handlers}
          style={{ x }}
          animate={{ scale: active ? 0.99 : 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          className="relative flex items-center gap-3 bg-surface p-3.5 shadow-sm"
        >
          <span className="size-9 shrink-0 rounded-md bg-primary-soft" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-fg">Design tokens v4</p>
            <p className="mt-0.5 truncate text-[12px] text-muted">swipe left for actions</p>
          </div>
          <motion.span
            style={{ opacity: hintOpacity, x: hintShift }}
            className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-danger"
          >
            <Share2 className="size-3.5" aria-hidden />
          </motion.span>
        </motion.div>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] text-muted">
          {status === 'inbox' ? 'Inbox' : status === 'archived' ? 'Archived' : 'Deleted'}
        </span>
        {status === 'inbox' ? (
          <span className="text-[11px] text-subtle">
            {open ? 'Latched open' : 'Drag past 42% to latch open'}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => close('inbox')}
            className="rounded-md border border-line bg-surface-2 px-2 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
          >
            Undo
          </button>
        )}
      </div>
    </div>
  )
}

const SORTER_SEED = ['Motion', 'Layout', 'Color', 'Type', 'Grid']

function SortableRow({ id, position }: { id: string; position: number }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'flex touch-none items-center gap-2 rounded-md border border-line bg-surface-2 px-2 py-2',
        isDragging && 'relative z-10 border-primary/50 bg-elevated shadow-lg',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${id}`}
        className="grid size-6 shrink-0 cursor-grab touch-none place-items-center rounded-xs text-subtle transition-colors hover:bg-surface hover:text-fg active:cursor-grabbing"
      >
        <GripVertical className="size-3.5" aria-hidden />
      </button>
      <span className="flex-1 truncate text-[13px] text-fg">{id}</span>
      <span className="font-mono text-[11px] text-subtle tabular-nums">
        {String(position + 1).padStart(2, '0')}
      </span>
    </li>
  )
}

function SortableList() {
  const [items, setItems] = useState<string[]>(SORTER_SEED)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragEnd = (event: DragEndEvent): void => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setItems((prev) => {
      const from = prev.indexOf(String(active.id))
      const to = prev.indexOf(String(over.id))
      if (from < 0 || to < 0) return prev
      return arrayMove(prev, from, to)
    })
  }

  return (
    <div className="flex h-full w-full flex-col justify-center gap-2 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">
          Reorder
        </span>
        <span className="text-[11px] text-subtle">Drag the handle</span>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        autoScroll={false}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-1.5">
            {items.map((id, index) => (
              <SortableRow key={id} id={id} position={index} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  )
}

interface PullApi {
  setPull: (raw: number) => void
  release: () => void
}

function PullRefresh() {
  const scope = useRef<HTMLDivElement>(null)
  const api = useRef<PullApi | null>(null)
  const originY = useRef(0)
  const busy = useRef(false)
  const [items, setItems] = useState(['Inbox', 'Drafts', 'Archive'])
  const [phase, setPhase] = useState<'idle' | 'ready'>('idle')

  useGSAP(() => {
    const viewport = scope.current?.querySelector<HTMLElement>('[data-viewport]')
    const track = scope.current?.querySelector<HTMLElement>('[data-track]')
    const arc = scope.current?.querySelector<SVGCircleElement>('[data-arc]')
    if (!viewport || !track || !arc) return
    const radius = 16
    const circumference = 2 * Math.PI * radius
    const limit = 44
    const state = { pull: 0, busy: false }

    gsap.set(arc, {
      strokeDasharray: circumference,
      strokeDashoffset: circumference,
      rotation: 0,
      transformOrigin: '50% 50%',
    })

    const paint = (): void => {
      const progress = gsap.utils.clamp(0, 1, state.pull / limit)
      gsap.set(track, { y: state.pull })
      gsap.set(arc, {
        strokeDashoffset: circumference * (1 - progress),
        rotation: progress * 260,
      })
    }

    const rest = (): void => {
      state.pull = 0
      gsap.to(track, { y: 0, duration: 0.5, ease: 'power3.out' })
      gsap.to(arc, {
        strokeDashoffset: circumference,
        rotation: 0,
        duration: 0.3,
        ease: 'power2.out',
      })
    }

    const release = (): void => {
      if (state.pull < limit) {
        state.busy = false
        busy.current = false
        setPhase('idle')
        rest()
        return
      }
      state.busy = true
      busy.current = true
      setPhase('ready')
      const spin = gsap.to(arc, {
        rotation: '+=360',
        duration: 0.7,
        repeat: -1,
        ease: 'none',
        transformOrigin: '50% 50%',
      })
      gsap.delayedCall(0.95, () => {
        spin.kill()
        state.busy = false
        busy.current = false
        setPhase('idle')
        setItems((prev) => [`Note ${prev.length + 1}`, ...prev])
        rest()
      })
    }

    api.current = {
      setPull: (raw) => {
        if (state.busy) return
        state.pull = raw > 0 ? rubberBand(raw, 96) : 0
        setPhase(state.pull >= limit ? 'ready' : 'idle')
        paint()
      },
      release,
    }

    return () => {
      api.current = null
    }
  }, { scope })

  return (
    <div className="flex h-full w-full flex-col justify-center gap-2 p-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">
          Pull to refresh
        </span>
        <span className="text-[11px] text-subtle">{phase === 'ready' ? 'Release' : 'Drag down'}</span>
      </div>
      <div
        data-viewport
        onPointerDown={(event) => {
          if (busy.current) return
          originY.current = event.clientY
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          if (busy.current) return
          const dy = event.clientY - originY.current
          if (dy <= 0) return
          api.current?.setPull(dy)
        }}
        onPointerUp={() => api.current?.release()}
        onPointerCancel={() => api.current?.release()}
        className="relative h-[84px] w-full touch-none overflow-hidden rounded-lg border border-line bg-bg"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 flex h-9 items-center justify-center">
          <svg viewBox="0 0 40 40" className="size-7" aria-hidden>
            <circle
              cx="20"
              cy="20"
              r="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-line"
            />
            <circle
              data-arc
              cx="20"
              cy="20"
              r="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              className="text-primary"
            />
          </svg>
        </div>
        <div className="absolute inset-x-0 top-9 border-t border-line bg-surface">
          <div data-track className="flex flex-col divide-y divide-line">
            {items.map((item) => (
              <motion.div
                key={item}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-2.5 px-3 py-1.5"
              >
                <span className="size-1.5 rounded-full bg-primary" />
                <span className="text-[12px] text-fg">{item}</span>
                <span className="ml-auto font-mono text-[11px] text-subtle">now</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function DragKnob() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const track = scope.current?.querySelector<HTMLElement>('[data-track]')
    const knob = scope.current?.querySelector<HTMLElement>('[data-knob]')
    const fill = scope.current?.querySelector<HTMLElement>('[data-fill]')
    const value = scope.current?.querySelector<HTMLElement>('[data-value]')
    if (!track || !knob || !fill || !value) return

    const rail = scope.current?.querySelector<HTMLElement>('[data-rail]')
    if (!rail) return
    const span = Math.max(rail.clientWidth, 1)
    const stops = [0, 0.25, 0.5, 0.75, 1].map((stop) => stop * span)
    const state = { x: 0, progress: 0 }
    gsap.set(knob, { xPercent: -50 })

    const paint = (): void => {
      gsap.set(fill, { scaleX: state.progress })
      const shown = String(Math.round(state.progress * 100))
      value.textContent = shown
      track.setAttribute('aria-valuenow', shown)
    }

    const sync = (): void => {
      state.x = gsap.utils.clamp(0, span, Number(gsap.getProperty(knob, 'x')))
      state.progress = span > 0 ? state.x / span : 0
      paint()
    }

    const [knobDrag] = Draggable.create(knob, {
      type: 'x',
      bounds: { minX: 0, maxX: span },
      inertia: false,
      liveSnap: true,
      snap: { x: (value: number) => gsap.utils.snap(stops, value) },
      onPressInit: () => {
        gsap.to(knob, { scale: 1.12, duration: 0.2, ease: 'power2.out' })
      },
      onDrag: sync,
      onRelease: () => {
        gsap.to(knob, { scale: 1, duration: 0.4, ease: 'power2.out' })
        gsap.to(knob, {
          x: gsap.utils.snap(stops, state.x),
          duration: 0.45,
          ease: 'power3.out',
          onUpdate: sync,
        })
      },
    })

    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
      event.preventDefault()
      const step = event.key === 'ArrowRight' ? 0.05 : -0.05
      const target = gsap.utils.snap(stops, gsap.utils.clamp(0, span, state.x + span * step))
      gsap.set(knob, { x: target })
      state.x = target
      state.progress = span > 0 ? state.x / span : 0
      paint()
    }
    track.addEventListener('keydown', onKey)
    paint()

    return () => {
      track.removeEventListener('keydown', onKey)
      knobDrag?.kill()
    }
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full flex-col justify-center gap-3 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">Knob</span>
        <span className="font-mono text-[11px] text-muted tabular-nums">
          <span data-value>0</span>%
        </span>
      </div>
      <div
        data-track
        tabIndex={0}
        role="slider"
        aria-label="Level"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        className="relative h-14 w-full touch-none rounded-lg border border-line bg-bg"
      >
        <div
          data-rail
          className="absolute inset-x-3 top-1/2 h-1 -translate-y-1/2 rounded-pill bg-surface-2"
        >
          <div
            data-fill
            className="absolute inset-y-0 left-0 w-full origin-left rounded-pill bg-primary"
          />
        </div>
        <div className="pointer-events-none absolute inset-x-3 top-1/2 h-0 -translate-y-1/2">
          {[0, 0.25, 0.5, 0.75, 1].map((stop) => (
            <span
              key={stop}
              className="absolute size-1 -translate-x-1/2 rounded-full bg-line-strong"
              style={{ left: `${stop * 100}%` }}
            />
          ))}
        </div>
        <div
          data-knob
          className="absolute top-1/2 left-3 -mt-3 size-6 cursor-grab touch-none rounded-full border border-line-strong bg-elevated shadow-md active:cursor-grabbing"
        />
      </div>
      <p className="text-[11px] text-subtle">liveSnap pins the knob to five detents on release.</p>
    </div>
  )
}

function RotateDial() {
  const scope = useRef<HTMLDivElement>(null)
  const { contextSafe } = useGSAP(() => {}, { scope })
  const center = useRef({ x: 0, y: 0 })
  const angle = useRef(0)
  const hand = useRef<HTMLDivElement | null>(null)
  const arc = useRef<SVGCircleElement | null>(null)
  const value = useRef<HTMLSpanElement | null>(null)
  const dial = useRef<HTMLDivElement | null>(null)
  const radius = 40
  const sweep = (2 * Math.PI * radius * 3) / 4

  const paint = (degrees: number): void => {
    const progress = (degrees + 135) / 270
    if (hand.current) hand.current.style.transform = `rotate(${degrees}deg)`
    if (arc.current) arc.current.style.strokeDashoffset = String(sweep * (1 - progress))
    const shown = String(Math.round(progress * 100))
    if (value.current) value.current.textContent = shown
    if (dial.current) dial.current.setAttribute('aria-valuenow', shown)
  }

  const trackPointer = (clientX: number, clientY: number): void => {
    const dx = clientX - center.current.x
    const dy = clientY - center.current.y
    let degrees = (Math.atan2(dy, dx) * 180) / Math.PI + 90
    if (degrees > 180) degrees -= 360
    if (degrees < -180) degrees += 360
    angle.current = gsap.utils.clamp(-135, 135, degrees)
    paint(angle.current)
  }

  const settle = contextSafe((from: number, to: number): void => {
    const proxy = { a: from }
    gsap.to(proxy, {
      a: to,
      duration: 0.45,
      ease: 'power3.out',
      onUpdate: () => {
        angle.current = proxy.a
        paint(proxy.a)
      },
    })
  })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 p-3">
      <div className="flex w-full items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">Dial</span>
        <span className="font-mono text-[11px] text-muted tabular-nums">
          <span ref={value}>0</span>
        </span>
      </div>
      <div
        ref={dial}
        role="slider"
        tabIndex={0}
        aria-label="Dial value"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          const rect = event.currentTarget.getBoundingClientRect()
          center.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
          trackPointer(event.clientX, event.clientY)
        }}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' && event.buttons === 0) return
          trackPointer(event.clientX, event.clientY)
        }}
        onPointerUp={() => {
          settle(angle.current, gsap.utils.snap(5, angle.current))
        }}
        onKeyDown={(event) => {
          const forward = event.key === 'ArrowUp' || event.key === 'ArrowRight'
          const back = event.key === 'ArrowDown' || event.key === 'ArrowLeft'
          if (!forward && !back) return
          event.preventDefault()
          const step = forward ? 5 : -5
          settle(angle.current, gsap.utils.clamp(-135, 135, gsap.utils.snap(5, angle.current) + step))
        }}
        className="relative grid size-[152px] cursor-grab touch-none place-items-center rounded-full border border-line bg-bg active:cursor-grabbing"
      >
        <svg viewBox="0 0 100 100" className="absolute inset-2 size-[136px]" aria-hidden>
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-line"
            strokeDasharray="1 6"
          />
          <circle
            ref={arc}
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="text-accent"
            transform="rotate(135 50 50)"
            style={{ strokeDasharray: sweep, strokeDashoffset: sweep }}
          />
        </svg>
        <div ref={hand} className="absolute inset-0" style={{ transform: 'rotate(0deg)' }} aria-hidden>
          <span className="absolute top-[20px] left-1/2 ml-[-5px] size-2.5 rounded-full bg-accent shadow-glow" />
          <span className="absolute bottom-1/2 left-1/2 ml-[-0.5px] h-[48px] w-px bg-line-strong" />
        </div>
        <span className="relative font-mono text-[13px] text-subtle">270</span>
      </div>
      <p className="text-center text-[11px] text-subtle">
        atan2 gives the pointer angle, snapped to 5 degree detents.
      </p>
    </div>
  )
}

interface PinchApi {
  reset: () => void
}

function PinchZoom() {
  const scope = useRef<HTMLDivElement>(null)
  const api = useRef<PinchApi | null>(null)

  useGSAP(() => {
    const frame = scope.current?.querySelector<HTMLElement>('[data-frame]')
    const stage = scope.current?.querySelector<HTMLElement>('[data-stage]')
    const readout = scope.current?.querySelector<HTMLElement>('[data-readout]')
    const fingers = scope.current?.querySelector<HTMLElement>('[data-fingers]')
    if (!frame || !stage || !readout || !fingers) return

    const xTo = gsap.quickTo(stage, 'x', { duration: 0.22, ease: 'power3' })
    const yTo = gsap.quickTo(stage, 'y', { duration: 0.22, ease: 'power3' })
    const sTo = gsap.quickTo(stage, 'scale', { duration: 0.22, ease: 'power3' })
    const state = { x: 0, y: 0, scale: 1 }
    const points = new Map<number, { x: number; y: number }>()
    let base: { d: number; mx: number; my: number; x: number; y: number; scale: number } | null = null

    const paint = (): void => {
      xTo(state.x)
      yTo(state.y)
      sTo(state.scale)
      readout.textContent = `${Math.round(state.scale * 100)}%`
    }

    const rebuild = (): void => {
      const list = [...points.values()]
      if (list.length === 0) {
        base = null
        return
      }
      const a = list[0]
      const b = list[1] ?? a
      base = {
        d: Math.max(Math.hypot(b.x - a.x, b.y - a.y), 1),
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
        x: state.x,
        y: state.y,
        scale: state.scale,
      }
      fingers.textContent = list.length > 1 ? '2 pointers' : '1 pointer'
    }

    const onDown = (event: PointerEvent): void => {
      frame.setPointerCapture(event.pointerId)
      points.set(event.pointerId, { x: event.clientX, y: event.clientY })
      rebuild()
    }

    const onMove = (event: PointerEvent): void => {
      if (!points.has(event.pointerId) || !base) return
      points.set(event.pointerId, { x: event.clientX, y: event.clientY })
      const list = [...points.values()]
      const a = list[0]
      const b = list[1] ?? a
      if (list.length > 1) {
        const distance = Math.hypot(b.x - a.x, b.y - a.y)
        state.scale = gsap.utils.clamp(0.7, 2.6, base.scale * (distance / base.d))
      }
      state.x = gsap.utils.clamp(-42, 42, base.x + ((a.x + b.x) / 2 - base.mx))
      state.y = gsap.utils.clamp(-42, 42, base.y + ((a.y + b.y) / 2 - base.my))
      paint()
    }

    const onUp = (event: PointerEvent): void => {
      points.delete(event.pointerId)
      rebuild()
    }

    const onWheel = (event: WheelEvent): void => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      state.scale = gsap.utils.clamp(0.7, 2.6, state.scale * Math.exp(-event.deltaY * 0.0025))
      paint()
    }

    frame.addEventListener('pointerdown', onDown)
    frame.addEventListener('pointermove', onMove)
    frame.addEventListener('pointerup', onUp)
    frame.addEventListener('pointercancel', onUp)
    frame.addEventListener('wheel', onWheel, { passive: false })

    api.current = {
      reset: () => {
        gsap.to(state, {
          x: 0,
          y: 0,
          scale: 1,
          duration: 0.5,
          ease: 'power3.out',
          onUpdate: paint,
        })
      },
    }

    return () => {
      frame.removeEventListener('pointerdown', onDown)
      frame.removeEventListener('pointermove', onMove)
      frame.removeEventListener('pointerup', onUp)
      frame.removeEventListener('pointercancel', onUp)
      frame.removeEventListener('wheel', onWheel)
      api.current = null
    }
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full flex-col justify-center gap-2 p-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">Pinch</span>
        <button
          type="button"
          onClick={() => api.current?.reset()}
          className="rounded-md border border-line bg-surface-2 px-2 py-1 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
        >
          Reset
        </button>
      </div>
      <div
        data-frame
        className="atlas-grid-bg relative h-[68px] w-full touch-none overflow-hidden rounded-lg border border-line bg-bg"
      >
        <div data-stage className="absolute inset-0 grid place-items-center">
          <div className="flex flex-col items-center gap-1">
            <span className="grid size-9 place-items-center rounded-lg border border-primary/40 bg-primary/90 text-primary-fg shadow-glow">
              <Star className="size-4" aria-hidden />
            </span>
            <span className="text-[12px] font-medium text-fg">Atlas poster</span>
            <span className="flex items-center gap-1.5 font-mono text-[10px] text-subtle">
              <span data-fingers>1 pointer</span>
              <span className="text-muted tabular-nums">
                <span data-readout>100%</span>
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

const RADIAL_ITEMS = [
  { id: 'star', label: 'Star', Icon: Star },
  { id: 'share', label: 'Share', Icon: Share2 },
  { id: 'tag', label: 'Tag', Icon: Tag },
  { id: 'trash', label: 'Delete', Icon: Trash2 },
  { id: 'archive', label: 'Archive', Icon: Archive },
]

function LongPressRadial() {
  const [open, setOpen] = useState(false)
  const [armed, setArmed] = useState(-1)
  const [action, setAction] = useState('Long press the puck')
  const timer = useRef<number | null>(null)
  const origin = useRef({ x: 0, y: 0 })

  const clear = (): void => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }

  const close = (): void => {
    clear()
    setArmed(-1)
    setOpen(false)
  }

  useEscapeKey(open, close)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-1 overflow-hidden">
      <AnimatePresence>
        {open ? (
          <motion.button
            type="button"
            aria-label="Close menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={close}
            className="absolute inset-0 cursor-default bg-bg/70 backdrop-blur-[2px]"
          />
        ) : null}
      </AnimatePresence>
      <div className="relative grid size-[96px] place-items-center">
        {open ? (
          <motion.span
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="absolute size-[88px] rounded-full border border-line"
          />
        ) : null}
        {RADIAL_ITEMS.map((item, index) => {
          const degrees = -90 + index * (360 / RADIAL_ITEMS.length)
          const radians = (degrees * Math.PI) / 180
          return (
            <motion.button
              key={item.id}
              type="button"
              aria-label={item.label}
              onClick={() => {
                setAction(item.label)
                close()
              }}
              initial={false}
              animate={{
                x: Math.cos(radians) * 34 - 16,
                y: Math.sin(radians) * 34 - 16,
                scale: open ? (armed === index ? 1.15 : 1) : 0.3,
                opacity: open ? 1 : 0,
              }}
              transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.8 }}
              style={{ position: 'absolute', left: '50%', top: '50%' }}
              className={cn(
                'absolute grid size-8 place-items-center rounded-full border transition-colors',
                armed === index
                  ? 'border-primary/60 bg-primary text-primary-fg'
                  : 'border-line bg-surface-2 text-muted',
              )}
            >
              <item.Icon className="size-3.5" aria-hidden />
            </motion.button>
          )
        })}
        <button
          type="button"
          aria-label="Open radial menu"
          onPointerDown={(event) => {
            if (open) {
              close()
              return
            }
            event.currentTarget.setPointerCapture(event.pointerId)
            origin.current = { x: event.clientX, y: event.clientY }
            setArmed(-1)
            clear()
            timer.current = window.setTimeout(() => {
              timer.current = null
              setOpen(true)
            }, 420)
          }}
          onPointerMove={(event) => {
            if (!open) {
              const moved = Math.hypot(
                event.clientX - origin.current.x,
                event.clientY - origin.current.y,
              )
              if (moved > 10) clear()
              return
            }
            const dx = event.clientX - origin.current.x
            const dy = event.clientY - origin.current.y
            if (Math.hypot(dx, dy) < 20) {
              setArmed(-1)
              return
            }
            const step = wrapDeg((Math.atan2(dy, dx) * 180) / Math.PI + 90)
            setArmed(Math.round(step / (360 / RADIAL_ITEMS.length)) % RADIAL_ITEMS.length)
          }}
          onPointerUp={() => {
            if (timer.current !== null) {
              clear()
              return
            }
            if (!open) return
            if (armed >= 0) setAction(RADIAL_ITEMS[armed].label)
            setArmed(-1)
            setOpen(false)
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            if (open) {
              close()
              return
            }
            setOpen(true)
          }}
          className={cn(
            'relative z-10 grid size-12 place-items-center rounded-full border transition-colors',
            open
              ? 'cursor-default border-line bg-surface-2 text-muted'
              : 'cursor-pointer border-primary/40 bg-primary-soft text-primary hover:border-primary/70',
          )}
        >
          <span className="size-2.5 rounded-full bg-current" />
        </button>
      </div>
      <p className="relative z-10 text-[11px] text-subtle">
        {open ? 'Slide to a target and release' : action}
      </p>
    </div>
  )
}

interface DropApi {
  reset: () => void
}

function DropZone() {
  const scope = useRef<HTMLDivElement>(null)
  const api = useRef<DropApi | null>(null)

  useGSAP(() => {
    const field = scope.current?.querySelector<HTMLElement>('[data-field]')
    const token = scope.current?.querySelector<HTMLElement>('[data-token]')
    const zone = scope.current?.querySelector<HTMLElement>('[data-zone]')
    const ring = scope.current?.querySelector<HTMLElement>('[data-ring]')
    const hint = scope.current?.querySelector<HTMLElement>('[data-hint]')
    const count = scope.current?.querySelector<HTMLElement>('[data-count]')
    if (!field || !token || !zone || !ring || !hint || !count) return

    const state = {
      id: -1,
      startX: 0,
      startY: 0,
      baseX: 0,
      baseY: 0,
      over: false,
      busy: false,
      dropped: 0,
    }
    const say = (text: string): void => {
      hint.textContent = text
    }
    const park = (): void => {
      gsap.set(token, { x: 0, y: 0, scale: 1, opacity: 1 })
    }
    const inside = (clientX: number, clientY: number): boolean => {
      const rect = zone.getBoundingClientRect()
      return (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      )
    }

    const commit = (): void => {
      state.busy = true
      say('Delivered')
      const zoneRect = zone.getBoundingClientRect()
      const tokenRect = token.getBoundingClientRect()
      const originX = Number(gsap.getProperty(token, 'x'))
      const originY = Number(gsap.getProperty(token, 'y'))
      const targetX = zoneRect.left + zoneRect.width / 2 - (tokenRect.left - originX) - tokenRect.width / 2
      const targetY = zoneRect.top + zoneRect.height / 2 - (tokenRect.top - originY) - tokenRect.height / 2
      gsap
        .timeline({
          onComplete: () => {
            state.busy = false
            state.dropped += 1
            count.textContent = String(state.dropped)
            say('Drag the chip again')
            gsap.fromTo(
              token,
              { x: 0, y: 0, scale: 0.55, opacity: 0 },
              { scale: 1, opacity: 1, duration: 0.32, ease: 'power2.out' },
            )
          },
        })
        .to(
          token,
          { x: targetX, y: targetY, scale: 0.18, opacity: 0, duration: 0.34, ease: 'power3.inOut' },
          0,
        )
        .fromTo(
          ring,
          { scale: 0.55, opacity: 1 },
          { scale: 1.3, opacity: 0, duration: 0.5, ease: 'power2.out' },
          0.08,
        )
    }

    const onDown = (event: PointerEvent): void => {
      if (state.busy) return
      token.setPointerCapture(event.pointerId)
      state.id = event.pointerId
      state.startX = event.clientX
      state.startY = event.clientY
      state.baseX = Number(gsap.getProperty(token, 'x'))
      state.baseY = Number(gsap.getProperty(token, 'y'))
      gsap.to(token, { scale: 1.08, duration: 0.2, ease: 'power2.out' })
    }

    const onMove = (event: PointerEvent): void => {
      if (state.busy || event.pointerId !== state.id) return
      const rect = field.getBoundingClientRect()
      const nextX = gsap.utils.clamp(
        -20,
        rect.width - 52,
        state.baseX + (event.clientX - state.startX),
      )
      const nextY = gsap.utils.clamp(
        -20,
        rect.height - 52,
        state.baseY + (event.clientY - state.startY),
      )
      gsap.set(token, { x: nextX, y: nextY })
      const over = inside(event.clientX, event.clientY)
      if (over === state.over) return
      state.over = over
      gsap.to(ring, {
        opacity: over ? 1 : 0,
        scale: over ? 1.04 : 1,
        duration: 0.3,
        ease: 'power2.out',
      })
      say(over ? 'Release to drop' : 'Drag the chip into the zone')
    }

    const onUp = (): void => {
      if (state.busy) return
      state.id = -1
      gsap.to(token, { scale: 1, duration: 0.26, ease: 'power2.out' })
      if (state.over) {
        state.over = false
        gsap.to(ring, { opacity: 0, scale: 1, duration: 0.3, ease: 'power2.out' })
        commit()
        return
      }
      park()
    }

    token.addEventListener('pointerdown', onDown)
    token.addEventListener('pointermove', onMove)
    token.addEventListener('pointerup', onUp)
    token.addEventListener('pointercancel', onUp)

    api.current = {
      reset: () => {
        state.dropped = 0
        count.textContent = '0'
        state.over = false
        gsap.set(ring, { opacity: 0, scale: 1 })
        say('Drag the chip into the zone')
        park()
      },
    }

    return () => {
      token.removeEventListener('pointerdown', onDown)
      token.removeEventListener('pointermove', onMove)
      token.removeEventListener('pointerup', onUp)
      token.removeEventListener('pointercancel', onUp)
      api.current = null
    }
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full flex-col justify-center gap-2 p-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">Drop zone</span>
        <span className="font-mono text-[11px] text-muted tabular-nums">
          <span data-count>0</span> dropped
        </span>
      </div>
      <div
        data-field
        className="atlas-dots-bg relative min-h-0 w-full flex-1 overflow-hidden rounded-lg border border-line bg-bg"
      >
        <div
          data-zone
          className="absolute right-2 bottom-2 grid size-12 place-items-center rounded-lg border border-dashed border-line-strong"
        >
          <span className="text-[11px] text-subtle">Drop</span>
          <span
            data-ring
            className="pointer-events-none absolute inset-0 rounded-lg border border-accent opacity-0"
          />
        </div>
        <div
          data-token
          className="absolute top-3 left-3 grid size-10 cursor-grab touch-none place-items-center rounded-md border border-primary/50 bg-primary text-[10px] font-semibold text-primary-fg shadow-md active:cursor-grabbing"
        >
          chip
        </div>
        <p className="absolute right-2 bottom-1 left-2 text-[10px] leading-tight text-subtle">
          <span data-hint>Drag the chip into the zone</span>
        </p>
      </div>
    </div>
  )
}

function RubberBand() {
  const scope = useRef<HTMLDivElement>(null)
  const { contextSafe } = useGSAP(() => {
    const el = scope.current?.querySelector<HTMLElement>('[data-track]')
    if (el) gsap.set(el, { x: 0 })
  }, { scope })
  const track = useRef<HTMLDivElement | null>(null)
  const state = useRef({ id: -1, start: 0, base: 0, page: 0, max: 0, width: 0 })

  const paintDots = (page: number): void => {
    const el = scope.current
    if (!el) return
    el.querySelectorAll('[data-dot]').forEach((dot, index) => {
      dot.setAttribute('data-active', String(index === page))
    })
  }

  const settle = contextSafe((target: number, page: number): void => {
    const el = track.current
    if (!el) return
    state.current.page = page
    state.current.base = target
    paintDots(page)
    gsap.to(el, { x: -target, duration: 0.6, ease: 'expo.out' })
  })

  const setTrack = contextSafe((value: number): void => {
    const el = track.current
    if (!el) return
    gsap.set(el, { x: value })
  })

  const onMove = (clientX: number, pointerId: number): void => {
    const current = state.current
    if (current.id !== pointerId) return
    const raw = current.base + (current.start - clientX)
    if (raw < 0) setTrack(rubberBand(raw, current.width, 0.42))
    else if (raw > current.max) {
      setTrack(-current.max - rubberBand(raw - current.max, current.width, 0.42))
    } else setTrack(-raw)
  }

  return (
    <div ref={scope} className="flex h-full w-full flex-col justify-center gap-2 p-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">
          Rubber band
        </span>
        <span className="text-[11px] text-subtle">3 pages</span>
      </div>
      <div className="relative h-[64px] w-full overflow-hidden rounded-lg border border-line bg-bg">
        <div
          ref={track}
          data-track
          onPointerDown={(event) => {
            const el = track.current
            if (!el) return
            gsap.killTweensOf(el)
            const width = event.currentTarget.parentElement?.clientWidth ?? 0
            if (width === 0) return
            event.currentTarget.setPointerCapture(event.pointerId)
            const current = state.current
            current.id = event.pointerId
            current.start = event.clientX
            current.base = -Number(gsap.getProperty(el, 'x'))
            current.max = 2 * width
            current.width = width
          }}
          onPointerMove={(event) => onMove(event.clientX, event.pointerId)}
          onPointerUp={(event) => {
            const current = state.current
            if (current.id !== event.pointerId) return
            current.id = -1
            const width = current.width
            const raw = current.base + (current.start - event.clientX)
            const page = gsap.utils.clamp(0, 2, Math.round(raw / width))
            settle(page * width, page)
          }}
          onPointerCancel={(event) => {
            const current = state.current
            if (current.id !== event.pointerId) return
            current.id = -1
            settle(current.page * current.width, current.page)
          }}
          className="flex h-full w-[300%] touch-none select-none"
        >
          {['Index', 'Archive', 'Settings'].map((label, index) => (
            <div
              key={label}
              className="flex w-full flex-col items-center justify-center gap-1.5 border-r border-line last:border-r-0"
            >
              <span
                className={cn(
                  'size-2 rounded-full',
                  index === 0 ? 'bg-primary' : 'bg-line-strong',
                )}
              />
              <span className="text-[13px] text-fg">{label}</span>
            </div>
          ))}
        </div>
        <span className="pointer-events-none absolute top-2 left-2 rounded-xs bg-surface-2/80 px-1.5 py-0.5 font-mono text-[10px] text-subtle">
          edge
        </span>
        <span className="pointer-events-none absolute top-2 right-2 rounded-xs bg-surface-2/80 px-1.5 py-0.5 font-mono text-[10px] text-subtle">
          edge
        </span>
      </div>
      <div className="flex items-center justify-center gap-1.5">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            data-dot
            data-active={index === 0}
            className="size-1.5 rounded-full bg-line-strong transition-colors data-[active=true]:bg-primary"
          />
        ))}
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'gesture-drag-bounds',
    name: { zh: '边界拖拽', en: 'Draggable Bounds' },
    description: {
      zh: '用 Draggable 的 bounds 把平移限制在容器矩形内，并实时回读变换值',
      en: 'Clamp translation to a container rectangle with Draggable bounds and read transforms back',
    },
    category: 'gesture',
    tags: ['drag', 'bounds', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: DragBounds,
  },
  {
    id: 'gesture-inertia-throw',
    name: { zh: '惯性抛掷', en: 'Inertia Throw' },
    description: {
      zh: '松手后用 throwProps 携带速度滑行，边界靠 edgeResistance 吸收',
      en: 'Release velocity carries the element while edgeResistance absorbs the walls',
    },
    category: 'gesture',
    tags: ['drag', 'inertia', 'throw'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: InertiaThrow,
  },
  {
    id: 'gesture-swipe-dismiss',
    name: { zh: '滑动关闭', en: 'Swipe To Dismiss' },
    description: {
      zh: '用 pointer capture 记录位移与速度，越阈值飞出，否则弹簧归位',
      en: 'Pointer capture tracks offset and velocity: past threshold it flies out, otherwise it springs home',
    },
    category: 'gesture',
    tags: ['swipe', 'dismiss', 'spring'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SwipeDismiss,
  },
  {
    id: 'gesture-swipe-reveal-actions',
    name: { zh: '滑动揭示操作', en: 'Swipe To Reveal Actions' },
    description: {
      zh: '前景卡片滑开露出背后的操作按钮，越过四成阈值后锁开',
      en: 'The foreground card slides off to expose actions behind it, latching open past forty percent',
    },
    category: 'gesture',
    tags: ['swipe', 'actions', 'drag'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SwipeReveal,
  },
  {
    id: 'gesture-sortable-list',
    name: { zh: '拖拽排序', en: 'Sortable List' },
    description: {
      zh: 'dnd-kit 的 SortableContext 用投影 transform 让其他行让位',
      en: 'dnd-kit SortableContext projects transforms so the remaining rows make room',
    },
    category: 'gesture',
    tags: ['reorder', 'list', 'drag'],
    engines: ['css'],
    deps: ['@dnd-kit/core', '@dnd-kit/sortable', '@dnd-kit/utilities', 'lucide-react'],
    demo: SortableList,
  },
  {
    id: 'gesture-pull-refresh',
    name: { zh: '下拉刷新', en: 'Pull To Refresh' },
    description: {
      zh: '下拉量经橡皮筋函数压缩，指示环按进度描边，松手后延迟回调插入新项',
      en: 'Pull distance passes through a rubber-band curve, the arc tracks progress, release commits',
    },
    category: 'gesture',
    tags: ['pull', 'refresh', 'rubber-band'],
    engines: ['gsap', 'motion'],
    deps: ['gsap', 'motion'],
    demo: PullRefresh,
  },
  {
    id: 'gesture-drag-knob',
    name: { zh: '拖拽旋钮', en: 'Drag Knob' },
    description: {
      zh: '旋钮沿轨道拖动并用 liveSnap 吸附到五个档位，支持方向键',
      en: 'A knob travels a track and liveSnaps to five detents, with arrow key support',
    },
    category: 'gesture',
    tags: ['knob', 'snap', 'drag'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: DragKnob,
  },
  {
    id: 'gesture-rotate-dial',
    name: { zh: '旋转拨盘', en: 'Rotate By Drag Dial' },
    description: {
      zh: 'atan2 求指针夹角并归一化到二百七十度量程，松手吸附五度刻度',
      en: 'atan2 turns the pointer into an angle, normalised into a 270 degree sweep and snapped to five',
    },
    category: 'gesture',
    tags: ['rotate', 'dial', 'pointer'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RotateDial,
  },
  {
    id: 'gesture-pinch-zoom',
    name: { zh: '双指缩放', en: 'Two Pointer Pinch' },
    description: {
      zh: '同时跟踪两个 pointer 的中点与间距，quickTo 负责跟手，滚轮捏合同样生效',
      en: 'Track the midpoint and distance of two pointers, with quickTo smoothing and trackpad pinch',
    },
    category: 'gesture',
    tags: ['pinch', 'zoom', 'pointer'],
    engines: ['gsap'],
    deps: ['gsap', 'lucide-react'],
    demo: PinchZoom,
  },
  {
    id: 'gesture-long-press-radial',
    name: { zh: '长按环形菜单', en: 'Long Press Radial' },
    description: {
      zh: '长按四百二十毫秒展开环形菜单，按指针角度高亮目标，松手执行',
      en: 'A 420 millisecond hold opens a radial menu that highlights by pointer angle and fires on release',
    },
    category: 'gesture',
    tags: ['long-press', 'radial', 'pointer'],
    engines: ['motion'],
    deps: ['motion', 'lucide-react'],
    demo: LongPressRadial,
  },
  {
    id: 'gesture-drop-zone',
    name: { zh: '拖放目标区', en: 'Drag Into Drop Zone' },
    description: {
      zh: '用 getBoundingClientRect 判定命中，命中时目标环发光并吸附到位',
      en: 'Hit testing via getBoundingClientRect lights the target ring and snaps the chip in',
    },
    category: 'gesture',
    tags: ['drag', 'drop', 'target'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: DropZone,
  },
  {
    id: 'gesture-rubber-band',
    name: { zh: '边缘橡皮筋', en: 'Rubber Band Edges' },
    description: {
      zh: '越过首尾页后位移按橡皮筋公式衰减，松手吸附到最近一页',
      en: 'Past the first or last page the offset decays by the rubber-band formula, then snaps',
    },
    category: 'gesture',
    tags: ['rubber-band', 'bounds', 'pager'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RubberBand,
  },
]

export default entries
