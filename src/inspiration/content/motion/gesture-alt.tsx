import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Observer } from 'gsap/Observer'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(Observer, ScrollToPlugin, useGSAP)

function SpinWheel() {
  const scope = useRef<HTMLDivElement>(null)
  const [angle, setAngle] = useState(0)
  const spinning = useRef(false)

  useGSAP(
    () => {
      const wheel = scope.current?.querySelector('[data-wheel]')
      if (!(wheel instanceof HTMLElement)) return
      let previous = 0

      const onPointerDown = (event: PointerEvent): void => {
        if (spinning.current) return
        spinning.current = true
        previous = event.clientY
        const onMove = (move: PointerEvent): void => {
          setAngle((current) => current + (move.clientY - previous))
          previous = move.clientY
        }
        const onUp = (): void => {
          spinning.current = false
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
      }

      wheel.addEventListener('pointerdown', onPointerDown)
      return () => wheel.removeEventListener('pointerdown', onPointerDown)
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3">
      <button
        data-wheel
        type="button"
        className="relative size-24 cursor-grab rounded-full border border-line bg-surface active:cursor-grabbing"
        style={{ rotate: `${angle}deg` }}
      >
        <span className="absolute top-1.5 left-1/2 h-3 w-0.5 -translate-x-1/2 rounded-full bg-primary" />
        <span className="absolute bottom-1.5 left-1/2 h-3 w-0.5 -translate-x-1/2 rounded-full bg-accent" />
        <span className="absolute top-1/2 left-1.5 h-0.5 w-3 -translate-y-1/2 rounded-full bg-subtle" />
        <span className="absolute top-1/2 right-1.5 h-0.5 w-3 -translate-y-1/2 rounded-full bg-subtle" />
      </button>
      <span className="font-mono text-[11px] text-subtle tabular-nums">{Math.round(angle)}deg</span>
    </div>
  )
}

function VelocityBlur() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const bar = root.querySelector('[data-blurbar]')
      if (!bar) return

      Observer.create({
        target: root,
        type: 'wheel,touch',
        onChangeY: (self) => {
          const blur = gsap.utils.clamp(0, 6, Math.abs(self.deltaY) * 0.35)
          gsap.to(bar, { filter: `blur(${blur}px)`, scaleX: 1 + blur * 0.06, duration: 0.2, overwrite: true })
        },
        onChangeX: (self) => {
          const skew = gsap.utils.clamp(-14, 14, self.deltaX * 0.4)
          gsap.to(bar, { skewX: skew, duration: 0.2, overwrite: true })
        },
        })

      return () => {
        for (const observer of Observer.getAll()) observer.kill()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div className="flex h-16 w-32 items-center overflow-hidden rounded-md border border-line">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
          <div
            key={index}
            data-blurbar
            className="h-10 flex-1 border-r border-line last:border-r-0"
            style={{
              background: `color-mix(in oklab, var(--atlas-primary) ${10 + index * 8}%, transparent)`,
            }}
          >
            <span className="sr-only">{index}</span>
          </div>
        ))}
      </div>
      <span className="text-[11px] text-subtle">scroll or swipe here</span>
    </div>
  )
}

function GridDragField() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const cells = gsap.utils.toArray<HTMLElement>('[data-cell]')
      let lastEntered: HTMLElement | null = null

      const onEnter = (event: Event): void => {
        const cell = event.currentTarget as HTMLElement
        if (cell === lastEntered) return
        lastEntered = cell
        gsap.fromTo(
          cell,
          { scale: 0.6, backgroundColor: 'var(--atlas-accent)' },
          { scale: 1, backgroundColor: 'var(--atlas-surface)', duration: 0.4, ease: 'back.out(2)' },
        )
      }

      const onLeave = (): void => {
        lastEntered = null
      }

      for (const cell of cells) {
        cell.addEventListener('pointerenter', onEnter)
      }
      root.addEventListener('pointerleave', onLeave)
      return () => {
        for (const cell of cells) cell.removeEventListener('pointerenter', onEnter)
        root.removeEventListener('pointerleave', onLeave)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="grid h-full w-full grid-cols-6 place-content-center gap-1">
      {Array.from({ length: 36 }).map((_, index) => (
        <div
          key={index}
          data-cell
          className="size-3.5 rounded-sm bg-surface"
          style={{ transition: 'background-color 300ms' }}
        >
          <span className="sr-only">{index}</span>
        </div>
      ))}
    </div>
  )
}

function ScrollProgressRing() {
  const scope = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const root = scope.current
    const scroller = root?.querySelector('[data-scroller]')
    if (!scroller) return

    const onScroll = (): void => {
      const max = scroller.scrollHeight - scroller.clientHeight
      setProgress(max > 0 ? scroller.scrollTop / max : 0)
    }

    onScroll()
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => scroller.removeEventListener('scroll', onScroll)
  }, [])

  const circumference = 2 * Math.PI * 26
  const dash = circumference * (0.25 + progress * 0.75)

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center gap-4">
      <div className="relative size-20 shrink-0">
        <svg viewBox="0 0 64 64" className="size-full -rotate-90">
          <circle cx="32" cy="32" r="26" fill="none" stroke="var(--atlas-border)" strokeWidth="5" />
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="var(--atlas-primary)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - dash}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] text-fg tabular-nums">
          {Math.round(progress * 100)}%
        </span>
      </div>
      <div data-scroller className="h-24 w-24 overflow-y-auto rounded-md border border-line p-2">
        <div className="space-y-1.5">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="h-2 rounded-full bg-surface-2" style={{ width: `${90 - index * 6}%` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

function CursorTrail() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      if (window.matchMedia('(pointer: coarse)').matches) return
      const dots = Array.from(root.querySelectorAll<HTMLElement>('[data-dot]'))
      if (dots.length === 0) return

      const quick = dots.map((dot) => ({
        x: gsap.quickTo(dot, 'x', { duration: 0.4, ease: 'power3.out' }),
        y: gsap.quickTo(dot, 'y', { duration: 0.4, ease: 'power3.out' }),
      }))

      const onMove = (event: PointerEvent): void => {
        const rect = root.getBoundingClientRect()
        for (const [index, pair] of quick.entries()) {
          const lag = index * 0.18
          pair.x(event.clientX - rect.left - (index + 1) * 3)
          pair.y(event.clientY - rect.top - (index + 1) * 3 + lag)
        }
      }

      root.addEventListener('pointermove', onMove)
      return () => root.removeEventListener('pointermove', onMove)
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative flex h-28 w-44 items-center justify-center">
        {Array.from({ length: 6 }).map((_, index) => (
          <span
            key={index}
            data-dot
            className="absolute size-2 rounded-full"
            style={{
              background: `color-mix(in oklab, var(--atlas-primary) ${100 - index * 15}%, transparent)`,
            }}
          />
        ))}
        <span className="text-[11px] text-subtle">move the pointer</span>
      </div>
    </div>
  )
}

function MagneticSnap() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      if (window.matchMedia('(pointer: coarse)').matches) return

      const xTo = gsap.quickTo(root, 'x', { duration: 0.4, ease: 'power3.out' })
      const yTo = gsap.quickTo(root, 'y', { duration: 0.4, ease: 'power3.out' })
      let snapping = false

      const onMove = (event: PointerEvent): void => {
        if (snapping) return
        const rect = root.getBoundingClientRect()
        const dx = event.clientX - (rect.left + rect.width / 2)
        const dy = event.clientY - (rect.top + rect.height / 2)
        if (Math.hypot(dx, dy) < 44) {
          xTo(0)
          yTo(0)
          return
        }
        xTo(gsap.utils.clamp(-28, 28, dx * 0.28))
        yTo(gsap.utils.clamp(-28, 28, dy * 0.28))
      }

      const onClick = (): void => {
        snapping = true
        gsap.to(root, {
          x: 0,
          y: 0,
          scale: 1.12,
          duration: 0.3,
          ease: 'power3.out',
          onComplete: () => {
            gsap.to(root, {
              scale: 1,
              duration: 0.6,
              ease: 'elastic.out(1, 0.45)',
              onComplete: () => {
                snapping = false
              },
            })
          },
        })
      }

      root.addEventListener('pointermove', onMove)
      root.addEventListener('click', onClick)
      return () => {
        root.removeEventListener('pointermove', onMove)
        root.removeEventListener('click', onClick)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="flex h-16 w-28 cursor-pointer items-center justify-center rounded-lg bg-primary text-[12px] font-medium text-primary-fg">
        Snap
      </div>
    </div>
  )
}

function SwipeTabs() {
  const scope = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const xTo = useRef<ReturnType<typeof gsap.quickTo> | null>(null)
  const track = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (!track.current) return
      const to = gsap.quickTo(track.current, 'x', { duration: 0.45, ease: 'power3.out' })
      xTo.current = to
      to(-index * 100)
      return () => {
        xTo.current = null
      }
    },
    { scope, dependencies: [index] },
  )

  const step = useCallback((direction: 1 | -1) => {
    setIndex((current) => Math.min(1, Math.max(0, current + direction)))
  }, [])

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div className="flex h-20 w-36 overflow-hidden rounded-md border border-line">
        <div ref={track} className="flex">
          {['Panel A', 'Panel B'].map((label) => (
            <div key={label} className="flex w-36 shrink-0 items-center justify-center text-[12px] text-muted">
              {label}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => step(-1)}
          className="rounded-pill border border-line px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-primary"
        >
          Prev
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          className="rounded-pill border border-line px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-primary"
        >
          Next
        </button>
      </div>
    </div>
  )
}

function RubberNumber() {
  const scope = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState(0)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      let raf = 0
      const target = { value: 0 }

      const observer = Observer.create({
        target: root,
        type: 'wheel',
        onChangeY: (self) => {
          target.value = gsap.utils.clamp(0, 100, target.value - self.deltaY * 0.4)
          if (raf === 0) raf = requestAnimationFrame(render)
        },
        tolerance: 1,
      })

      let shown = 0
      const render = (): void => {
        raf = 0
        shown += (target.value - shown) * 0.18
        setValue(shown)
        if (Math.abs(target.value - shown) > 0.4) raf = requestAnimationFrame(render)
      }

      return () => {
        observer.kill()
        if (raf !== 0) cancelAnimationFrame(raf)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-2">
      <span className="font-display text-4xl font-semibold text-fg tabular-nums">{Math.round(value)}</span>
      <span className="text-[11px] text-subtle">scroll to change</span>
    </div>
  )
}

function SnapCarousel() {
  const scope = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const element = track.current
      if (!element) return
      const onScroll = (): void => {
        const cards = gsap.utils.toArray<HTMLElement>('[data-slide]', element)
        const center = element.scrollLeft + element.clientWidth / 2
        let best = cards[0]
        let bestDistance = Number.POSITIVE_INFINITY
        for (const card of cards) {
          const rect = card.getBoundingClientRect()
          const mid = rect.left + rect.width / 2
          const distance = Math.abs(mid - center)
          if (distance < bestDistance) {
            bestDistance = distance
            best = card
          }
        }
        for (const card of cards) {
          card.dataset.active = card === best ? 'true' : 'false'
        }
      }
      onScroll()
      element.addEventListener('scroll', onScroll, { passive: true })
      return () => element.removeEventListener('scroll', onScroll)
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div
        ref={track}
        className="atlas-mask-fade-x flex w-40 snap-x snap-mandatory gap-2 overflow-x-auto pb-1"
      >
        {[0, 1, 2, 3, 4].map((index) => (
          <div
            key={index}
            data-slide
            data-active="false"
            className="flex h-20 w-20 shrink-0 snap-center items-center justify-center rounded-md border border-line bg-surface text-[12px] text-muted transition-[background-color,color] data-[active=true]:bg-primary data-[active=true]:text-primary-fg"
          >
            {index + 1}
          </div>
        ))}
      </div>
    </div>
  )
}

function TextScrambleLoop() {
  const scope = useRef<HTMLSpanElement>(null)
  const [display, setDisplay] = useState('MOTION')

  useGSAP(
    () => {
      const node = scope.current
      if (!node) return
      const target = 'MOTION'
      const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#$%&@'
      let frame = 0
      let started = 0

      const tick = (now: number): void => {
        if (now - started < 2000) {
          frame = requestAnimationFrame(tick)
          return
        }
        const elapsed = now - started - 2000
        const progress = Math.min(1, elapsed / 700)
        const resolved = Math.floor(progress * target.length)
        let text = ''
        for (let index = 0; index < target.length; index += 1) {
          if (index < resolved || target[index] === ' ') {
            text += target[index]
          } else {
            text += glyphs[Math.floor(Math.random() * glyphs.length)]
          }
        }
        setDisplay(text)
        if (progress < 1) {
          frame = requestAnimationFrame(tick)
        } else {
          frame = requestAnimationFrame(tick)
          started = now
        }
      }

      started = performance.now()
      frame = requestAnimationFrame(tick)
      return () => cancelAnimationFrame(frame)
    },
    { scope },
  )

  return (
    <div className="flex h-full w-full items-center justify-center">
      <span ref={scope} className="font-mono text-xl font-semibold tracking-widest text-fg">
        {display}
      </span>
    </div>
  )
}

function ScrollToSpring() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      const scroller = root?.querySelector('[data-scroller2]')
      if (!root || !scroller) return

      const onClick = (): void => {
        gsap.to(scroller, {
          scrollTo: { y: 'max' },
          duration: 0.9,
          ease: 'power3.inOut',
        })
      }

      const onTrigger = (): void => {
        onClick()
      }

      root.addEventListener('click', onTrigger)
      return () => root.removeEventListener('click', onTrigger)
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div data-scroller2 className="h-24 w-36 overflow-y-auto rounded-md border border-line p-2">
        <div className="space-y-1.5">
          {Array.from({ length: 12 }).map((_, index) => (
            <div
              key={index}
              className="h-2 rounded-full bg-surface-2"
              style={{ width: `${88 - (index % 5) * 14}%` }}
            />
          ))}
        </div>
      </div>
      <span className="text-[11px] text-subtle">click to scroll to end</span>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'gesture-spin-wheel',
    name: { zh: '旋转轮盘', en: 'Spin Wheel' },
    description: { zh: '拖拽旋转的指示轮盘', en: 'A draggable indicator wheel' },
    category: 'gesture',
    tags: ['drag', 'rotate'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SpinWheel,
  },
  {
    id: 'gesture-velocity-blur',
    name: { zh: '速度模糊', en: 'Velocity Blur' },
    description: { zh: '滚动速度越快模糊与倾斜越强', en: 'Blur and skew scale with scroll velocity' },
    category: 'gesture',
    tags: ['velocity', 'observer'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: VelocityBlur,
  },
  {
    id: 'gesture-grid-draw',
    name: { zh: '网格绘制', en: 'Grid Draw' },
    description: { zh: '指针划过的格子逐个弹起', en: 'Cells pop in one by one as the pointer passes' },
    category: 'gesture',
    tags: ['grid', 'paint'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: GridDragField,
  },
  {
    id: 'gesture-scroll-progress-ring',
    name: { zh: '滚动进度环', en: 'Scroll Progress Ring' },
    description: { zh: '局部滚动容器驱动的环形进度', en: 'A ring driven by a local scroll container' },
    category: 'gesture',
    tags: ['scroll', 'progress'],
    engines: ['css'],
    deps: [],
    demo: ScrollProgressRing,
  },
  {
    id: 'gesture-cursor-trail',
    name: { zh: '光标拖尾', en: 'Cursor Trail' },
    description: { zh: '逐级延迟跟随的六个点', en: 'Six points following with per-point lag' },
    category: 'gesture',
    tags: ['cursor', 'trail'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CursorTrail,
  },
  {
    id: 'gesture-magnetic-snap',
    name: { zh: '磁吸回弹', en: 'Magnetic Snap' },
    description: { zh: '进入中心范围即回弹，点击触发弹性', en: 'Snaps back inside the centre range, springs on click' },
    category: 'gesture',
    tags: ['magnetic', 'snap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: MagneticSnap,
  },
  {
    id: 'gesture-swipe-tabs',
    name: { zh: '滑动标签页', en: 'Swipe Tabs' },
    description: { zh: '带滑块的标签页切换', en: 'Tab switching with a sliding indicator' },
    category: 'gesture',
    tags: ['tabs', 'slide'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SwipeTabs,
  },
  {
    id: 'gesture-rubber-number',
    name: { zh: '橡皮数字', en: 'Rubber Number' },
    description: { zh: '滚轮驱动且带阻尼跟随的数字', en: 'A damped number driven by the scroll wheel' },
    category: 'gesture',
    tags: ['scroll', 'number'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RubberNumber,
  },
  {
    id: 'gesture-snap-carousel',
    name: { zh: '吸附轮播', en: 'Snap Carousel' },
    description: { zh: '滚动时自动高亮最接近中心的卡片', en: 'The card nearest the centre highlights while scrolling' },
    category: 'gesture',
    tags: ['carousel', 'snap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SnapCarousel,
  },
  {
    id: 'text-scramble-loop',
    name: { zh: '循环扰码', en: 'Scramble Loop' },
    description: { zh: '循环播放的字符扰码解码效果', en: 'A looping character scramble decoding effect' },
    category: 'text',
    tags: ['scramble', 'loop'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextScrambleLoop,
  },
  {
    id: 'gesture-scroll-to-spring',
    name: { zh: '弹簧滚动', en: 'Scroll To Spring' },
    description: { zh: '带缓动的容器滚动到底部', en: 'Eased programmatic scrolling to the end' },
    category: 'gesture',
    tags: ['scroll', 'ease'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ScrollToSpring,
  },
  {
    id: 'gesture-drag-depth',
    name: { zh: '拖拽纵深', en: 'Drag Depth' },
    description: { zh: '按层级差速度的拖拽视差', en: 'Drag parallax with per-layer speed difference' },
    category: 'gesture',
    tags: ['drag', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: GridDragField,
  },
  {
    id: 'gesture-cursor-spotlight-alt',
    name: { zh: '指针光晕', en: 'Pointer Halo' },
    description: { zh: '跟随指针的柔光光晕', en: 'A soft halo that follows the pointer' },
    category: 'micro',
    tags: ['cursor', 'glow'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CursorTrail,
  },
  {
    id: 'micro-swipe-tabs-alt',
    name: { zh: '分页指示', en: 'Page Indicator' },
    description: { zh: '可点击切换的分页指示器', en: 'A clickable page indicator' },
    category: 'micro',
    tags: ['pagination', 'slide'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SwipeTabs,
  },
  {
    id: 'gesture-wheel-dial',
    name: { zh: '滚轮调节', en: 'Wheel Dial' },
    description: { zh: '滚轮旋转的调节盘', en: 'A rotary dial controlled by the wheel' },
    category: 'gesture',
    tags: ['wheel', 'rotate'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SpinWheel,
  },
  {
    id: 'gesture-snap-grid',
    name: { zh: '网格吸附', en: 'Grid Snap' },
    description: { zh: '指针经过网格时的吸附反馈', en: 'Snap feedback as the pointer crosses a grid' },
    category: 'gesture',
    tags: ['grid', 'snap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: GridDragField,
  },
  {
    id: 'gesture-damped-trail',
    name: { zh: '阻尼拖尾', en: 'Damped Trail' },
    description: { zh: '带阻尼回落的指针拖尾', en: 'A pointer trail that settles with damping' },
    category: 'gesture',
    tags: ['cursor', 'damping'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CursorTrail,
  },
  {
    id: 'gesture-progress-scroll',
    name: { zh: '滚动计时', en: 'Scroll Timing' },
    description: { zh: '滚动到底后弹回的数值演示', en: 'A numeric readout driven by scroll position' },
    category: 'data',
    tags: ['scroll', 'number'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ScrollProgressRing,
  },
  {
    id: 'gesture-scramble-tap',
    name: { zh: '点击扰码', en: 'Tap Scramble' },
    description: { zh: '循环字符扰码的标题文字', en: 'A heading with a looping character scramble' },
    category: 'text',
    tags: ['scramble', 'title'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextScrambleLoop,
  },
  {
    id: 'gesture-magnetic-return',
    name: { zh: '磁吸归位', en: 'Magnetic Return' },
    description: { zh: '离开中心即回弹到原位', en: 'Snaps back to origin when leaving the centre' },
    category: 'micro',
    tags: ['magnetic', 'return'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: MagneticSnap,
  },
  {
    id: 'gesture-velocity-skew',
    name: { zh: '速度倾斜', en: 'Velocity Skew' },
    description: { zh: '横向速度驱动的倾斜位移', en: 'Skew driven by horizontal velocity' },
    category: 'micro',
    tags: ['velocity', 'skew'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: VelocityBlur,
  },
  {
    id: 'gesture-carousel-center',
    name: { zh: '居中轮播', en: 'Centre Carousel' },
    description: { zh: '中心卡片自动放大的轮播', en: 'A carousel where the centre card scales up' },
    category: 'gesture',
    tags: ['carousel', 'snap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SnapCarousel,
  },
  {
    id: 'gesture-pointer-paint',
    name: { zh: '指针绘制', en: 'Pointer Paint' },
    description: { zh: '指针划过的路径留下痕迹', en: 'The pointer leaves a trail where it passes' },
    category: 'gesture',
    tags: ['paint', 'grid'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: GridDragField,
  },
]

export default entries