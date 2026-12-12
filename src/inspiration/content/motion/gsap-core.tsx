import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Flip } from 'gsap/Flip'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(Flip, useGSAP)

function GridListFlip() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const grid = scope.current?.querySelector('[data-grid]')
      const list = scope.current?.querySelector('[data-list]')
      const toggle = scope.current?.querySelector('[data-toggle]')
      if (!grid || !list || !(toggle instanceof HTMLButtonElement)) return

      let asList = false
      const items = Array.from(grid.children)

      const onClick = (): void => {
        asList = !asList
        const state = Flip.getState(items, { props: 'backgroundColor,color' })
        if (asList) {
          grid.className = 'flex flex-col gap-1.5'
          list.className = 'grid grid-cols-4 gap-1.5'
          for (const item of items) item.className = 'rounded-sm bg-primary px-1.5 py-1 text-[11px] text-primary-fg'
        } else {
          grid.className = 'grid grid-cols-4 gap-1.5'
          list.className = 'flex flex-col gap-1.5'
          for (const item of items) item.className = 'rounded-sm bg-surface-2 px-2 py-1.5 text-[12px] text-fg'
        }
        Flip.from(state, { duration: 0.6, ease: 'power3.inOut', absolute: true, stagger: 0.02 })
      }

      toggle.addEventListener('click', onClick)
      return () => toggle.removeEventListener('click', onClick)
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3">
      <button
        data-toggle
        type="button"
        className="rounded-pill border border-line bg-surface px-3 py-1 text-[11px] text-muted transition-colors hover:border-primary hover:text-fg"
      >
        Flip layout
      </button>
      <div data-grid className="grid w-full max-w-40 grid-cols-4 gap-1.5">
        {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((label) => (
          <div
            key={label}
            className="rounded-sm bg-surface-2 px-2 py-1.5 text-center text-[12px] text-fg"
          >
            {label}
          </div>
        ))}
      </div>
      <div data-list className="hidden" />
    </div>
  )
}

function ReorderFlip() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      const button = root?.querySelector('[data-shuffle]')
      const container = root?.querySelector('[data-stack]')
      if (!root || !button || !(container instanceof HTMLElement)) return

      const onClick = (): void => {
        const items = Array.from(container.children)
        const state = Flip.getState(items)
        const last = items.pop()
        if (last) container.insertBefore(last, container.firstChild)
        Flip.from(state, { duration: 0.55, ease: 'power2.inOut', absolute: true })
      }

      button.addEventListener('click', onClick)
      return () => button.removeEventListener('click', onClick)
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3">
      <button
        data-shuffle
        type="button"
        className="rounded-pill border border-line bg-surface px-3 py-1 text-[11px] text-muted transition-colors hover:border-primary hover:text-fg"
      >
        Rotate
      </button>
      <div data-stack className="flex h-24 w-24 items-center justify-center">
        {['1', '2', '3'].map((label) => (
          <div
            key={label}
            className="absolute flex size-14 items-center justify-center rounded-lg border border-line bg-surface text-lg font-semibold text-fg shadow-sm"
          >
            {label}
          </div>
        ))}
      </div>
    </div>
  )
}

function SharedElement() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      const trigger = root?.querySelector('[data-open]')
      const card = root?.querySelector('[data-card]')
      const detail = root?.querySelector('[data-detail]')
      if (!root || !trigger || !card || !detail) return
      if (!(card instanceof HTMLElement) || !(detail instanceof HTMLElement)) return

      const onClick = (): void => {
        const state = Flip.getState(card, { props: 'borderRadius' })
        card.style.display = 'none'
        detail.style.display = 'flex'
        Flip.from(state, { duration: 0.65, ease: 'power3.inOut', absolute: true, scale: true })
      }

      const onClose = (): void => {
        const state = Flip.getState(detail)
        detail.style.display = 'none'
        card.style.display = 'flex'
        Flip.from(state, { duration: 0.6, ease: 'power3.inOut', absolute: true, scale: true })
      }

      const closeButton = detail.querySelector('[data-close]')
      trigger.addEventListener('click', onClick)
      closeButton?.addEventListener('click', onClose)
      return () => {
        trigger.removeEventListener('click', onClick)
        closeButton?.removeEventListener('click', onClose)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div data-card className="atlas-panel flex size-28 flex-col items-center justify-center gap-2 p-3">
        <span className="size-8 rounded-md bg-primary" />
        <span className="text-[11px] text-subtle">Open</span>
        <button
          data-open
          type="button"
          className="rounded-pill bg-primary px-2.5 py-1 text-[10px] text-primary-fg"
        >
          Expand
        </button>
      </div>
      <div
        data-detail
        style={{ display: 'none' }}
        className="atlas-panel absolute h-40 w-56 flex-col items-center justify-center gap-2 p-4"
      >
        <span className="size-10 rounded-md bg-primary" />
        <span className="text-[13px] font-medium text-fg">Expanded</span>
        <button
          data-close
          type="button"
          className="rounded-pill border border-line px-2.5 py-1 text-[10px] text-muted"
        >
          Close
        </button>
      </div>
    </div>
  )
}

function MagneticStack() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const cards = Array.from(root.querySelectorAll('[data-mcard]'))
      const xTo = cards.map((_, index) =>
        gsap.quickTo(cards[index], 'x', { duration: 0.5, ease: 'power3.out' }),
      )

      const onMove = (event: PointerEvent): void => {
        const rect = root.getBoundingClientRect()
        const dx = event.clientX - (rect.left + rect.width / 2)
        for (const [index, move] of xTo.entries()) {
          const card = cards[index]
          if (!(card instanceof HTMLElement)) continue
          move(dx * (0.04 + index * 0.05))
          card.style.setProperty('--lift', String(Math.abs(dx) * (index + 1) * 0.06))
        }
      }

      const onLeave = (): void => {
        for (const move of xTo) move(0)
      }

      root.addEventListener('pointermove', onMove)
      root.addEventListener('pointerleave', onLeave)
      return () => {
        root.removeEventListener('pointermove', onMove)
        root.removeEventListener('pointerleave', onLeave)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center gap-2">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          data-mcard
          className="h-16 w-10 rounded-md border border-line bg-gradient-to-b from-surface-2 to-surface"
          style={{ opacity: 1 - index * 0.18 }}
        />
      ))}
    </div>
  )
}

function DepthScroll() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      const viewport = root?.querySelector('[data-vp]')
      if (!root || !viewport) return
      const layers = gsap.utils.toArray<HTMLElement>('[data-layer]')

      gsap.set(layers, { xPercent: 0 })
      const context = gsap.context(() => undefined, root)
      void context

      const onScroll = (): void => {
        const max = viewport.scrollHeight - viewport.clientHeight
        const progress = max > 0 ? viewport.scrollTop / max : 0
        for (const [index, layer] of layers.entries()) {
          gsap.set(layer, { xPercent: progress * (index + 1) * 14 })
        }
      }

      viewport.addEventListener('scroll', onScroll, { passive: true })
      onScroll()
      return () => {
        viewport.removeEventListener('scroll', onScroll)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div
        data-vp
        className="relative h-28 w-40 overflow-hidden rounded-md border border-line bg-surface"
      >
        <div className="flex h-48 flex-col justify-between p-3">
          {[0, 1, 2].map((layer) => (
            <div key={layer} data-layer className="space-y-1.5">
              <div
                className="h-1.5 rounded-full"
                style={{
                  width: `${90 - layer * 22}%`,
                  background: `color-mix(in oklab, var(--atlas-primary) ${70 - layer * 22}%, transparent)`,
                }}
              />
              <div
                className="h-1.5 rounded-full"
                style={{
                  width: `${70 - layer * 18}%`,
                  background: `color-mix(in oklab, var(--atlas-accent) ${60 - layer * 18}%, transparent)`,
                }}
              />
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent,var(--atlas-surface))]" />
      </div>
    </div>
  )
}

function MorphShape() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const svg = scope.current?.querySelector('[data-shape]')
      if (!svg) return
      const states = [
        'M50 8 L92 50 L50 92 L8 50 Z',
        'M50 10 C72 10 90 28 90 50 C90 72 72 90 50 90 C28 90 10 72 10 50 C10 28 28 10 50 10 Z',
        'M50 12 L86 34 L74 82 L26 82 L14 34 Z',
        'M22 22 H78 V78 H22 Z',
      ]
      let index = 0
      const tick = (): void => {
        gsap.to(svg, {
          attr: { d: states[index] },
          duration: 1.4,
          ease: 'power2.inOut',
          onComplete: () => {
            index = (index + 1) % states.length
            tick()
          },
        })
      }
      tick()
      return () => gsap.killTweensOf(svg)
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <svg viewBox="0 0 100 100" className="size-24" aria-hidden>
        <path data-shape d={states0} fill="var(--atlas-primary)" />
      </svg>
    </div>
  )
}

const states0 = 'M50 8 L92 50 L50 92 L8 50 Z'

function ClipWave() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const box = scope.current?.querySelector('[data-clip]')
      if (!box) return
      const tween = gsap.to(box, {
        clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
        duration: 2.4,
        ease: 'power2.inOut',
        yoyo: true,
        repeat: -1,
      })
      return () => tween.kill()
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div
        data-clip
        className="flex h-20 w-32 items-center justify-center rounded-md bg-gradient-to-br from-primary to-accent"
        style={{ clipPath: 'polygon(0% 42%, 100% 0%, 100% 58%, 0% 100%)' }}
      >
        <span className="text-[11px] font-medium text-primary-fg">clip</span>
      </div>
    </div>
  )
}

function RadialSpin() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const spoke = gsap.utils.toArray<HTMLElement>('[data-spoke]')
      const tween = gsap.to(spoke, {
        rotation: (index) => index * 30 + 360,
        duration: 6,
        ease: 'none',
        repeat: -1,
        stagger: 0.06,
      })
      return () => tween.kill()
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative size-24">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            data-spoke
            className="absolute inset-0"
            style={{ transform: `rotate(${index * 45}deg)` }}
          >
            <span className="absolute top-0 left-1/2 block h-2 w-1 -translate-x-1/2 rounded-full bg-primary" />
          </div>
        ))}
        <span className="absolute inset-6 rounded-full border border-line bg-surface-2" />
      </div>
    </div>
  )
}

function ElasticBars() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const bars = gsap.utils.toArray<HTMLElement>('[data-bar]')
      if (bars.length === 0) return
      const tween = gsap.to(bars, {
        scaleY: (index) => (index % 2 === 0 ? 0.35 : 1),
        duration: 0.75,
        ease: 'elastic.out(1, 0.32)',
        repeat: -1,
        yoyo: true,
        stagger: 0.06,
      })
      return () => tween.kill()
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="flex h-20 items-end gap-1.5">
        {[34, 58, 76, 48, 88, 62].map((height, index) => (
          <div
            key={height}
            data-bar
            className="w-3 origin-bottom rounded-t-sm bg-gradient-to-t from-primary to-accent"
            style={{ height: `${height}%` }}
          >
            <span className="sr-only">{index}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const RING_RADIUS = 26

function ringCircumference(): number {
  return 2 * Math.PI * RING_RADIUS
}

function CountRings() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const rings = gsap.utils.toArray<SVGCircleElement>('[data-ring]')
      const full = ringCircumference()
      for (const ring of rings) {
        ring.style.strokeDasharray = String(full)
        ring.style.strokeDashoffset = String(full)
      }
      const tween = gsap.to(rings, {
        strokeDashoffset: (index: number) => full * (0.25 + index * 0.16),
        duration: 2.6,
        ease: 'power2.out',
        repeat: -1,
        yoyo: true,
        stagger: 0.12,
      })
      return () => tween.kill()
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative size-24">
        <svg viewBox="0 0 64 64" className="size-full -rotate-90">
          <circle cx="32" cy="32" r="26" fill="none" stroke="var(--atlas-border)" strokeWidth="5" />
          {[
            'var(--atlas-primary)',
            'var(--atlas-accent)',
            'var(--atlas-success)',
          ].map((color) => (
            <circle
              key={color}
              data-ring
              cx="32"
              cy="32"
              r={RING_RADIUS}
              fill="none"
              stroke={color}
              strokeWidth="5"
              strokeLinecap="round"
            />
          ))}
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[11px] text-subtle">
          3
        </span>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'flip-grid-list',
    name: { zh: '网格列表 FLIP', en: 'Grid List FLIP' },
    description: {
      zh: '用 GSAP Flip 在网格与列表两种布局之间做连续形变',
      en: 'A continuous shape morph between grid and list using GSAP Flip',
    },
    category: 'transition',
    tags: ['flip', 'layout'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: GridListFlip,
  },
  {
    id: 'flip-reorder',
    name: { zh: 'FLIP 重排序', en: 'FLIP Reorder' },
    description: {
      zh: '重排容器子元素时用 Flip 补间位置变化',
      en: 'Tween position changes while reordering container children',
    },
    category: 'transition',
    tags: ['flip', 'layout'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ReorderFlip,
  },
  {
    id: 'shared-element-expand',
    name: { zh: '共享元素展开', en: 'Shared Element Expand' },
    description: {
      zh: '卡片展开为详情视图的共享元素转场',
      en: 'A shared element transition expanding a card into a detail view',
    },
    category: 'transition',
    tags: ['flip', 'shared-element'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SharedElement,
  },
  {
    id: 'magnetic-card-stack',
    name: { zh: '磁吸卡片堆', en: 'Magnetic Card Stack' },
    description: {
      zh: '指针移动时卡片按层级差跟随并抬升',
      en: 'Cards follow the pointer with per-layer lag and lift',
    },
    category: 'micro',
    tags: ['magnetic', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: MagneticStack,
  },
  {
    id: 'depth-scroll-layers',
    name: { zh: '纵深滚动分层', en: 'Depth Scroll Layers' },
    description: {
      zh: '在局部滚动容器内按层位移形成景深',
      en: 'Per-layer translation inside a local scroll container for depth',
    },
    category: 'parallax',
    tags: ['depth', 'scroll'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: DepthScroll,
  },
  {
    id: 'svg-path-morph-loop',
    name: { zh: 'SVG 形变循环', en: 'SVG Morph Loop' },
    description: { zh: '多边形与圆形之间的循环路径形变', en: 'A looping path morph between polygons and a circle' },
    category: 'svg',
    tags: ['morph', 'shape'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: MorphShape,
  },
  {
    id: 'clip-path-wave',
    name: { zh: '波形裁剪', en: 'Clip Path Wave' },
    description: { zh: 'clip-path 多边形裁剪的往复运动', en: 'A reciprocating clip-path polygon sweep' },
    category: 'svg',
    tags: ['clip-path', 'loop'],
    engines: ['css', 'gsap'],
    deps: ['gsap'],
    demo: ClipWave,
  },
  {
    id: 'radial-spoke-spin',
    name: { zh: '辐条旋转', en: 'Radial Spoke Spin' },
    description: { zh: '径向辐条错峰旋转形成的旋涡', en: 'Radially staggered spoke rotation forming a vortex' },
    category: 'svg',
    tags: ['rotate', 'stagger'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RadialSpin,
  },
  {
    id: 'elastic-bars',
    name: { zh: '弹性柱状', en: 'Elastic Bars' },
    description: { zh: 'elastic 缓动的柱体往复伸缩', en: 'Bars pulsing with elastic easing' },
    category: 'micro',
    tags: ['elastic', 'loop'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ElasticBars,
  },
  {
    id: 'stroke-dash-rings',
    name: { zh: '描边环组', en: 'Stroke Dash Rings' },
    description: { zh: '多环 stroke-dashoffset 循环动画', en: 'Looping stroke-dashoffset across concentric rings' },
    category: 'svg',
    tags: ['stroke', 'loop'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CountRings,
  },
]

export default entries