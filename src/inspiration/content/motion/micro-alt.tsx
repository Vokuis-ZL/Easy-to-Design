import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'

function RippleButton() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      const button = root?.querySelector('[data-ripple]')
      if (!root || !(button instanceof HTMLButtonElement)) return

      const onDown = (event: PointerEvent): void => {
        const rect = button.getBoundingClientRect()
        const size = Math.max(rect.width, rect.height) * 2
        const span = document.createElement('span')
        span.style.position = 'absolute'
        span.style.left = `${event.clientX - rect.left - size / 2}px`
        span.style.top = `${event.clientY - rect.top - size / 2}px`
        span.style.width = `${size}px`
        span.style.height = `${size}px`
        span.style.borderRadius = '50%'
        span.style.background = 'color-mix(in oklab, var(--atlas-primary) 45%, transparent)'
        span.style.pointerEvents = 'none'
        span.style.transform = 'scale(0)'
        button.appendChild(span)
        gsap.to(span, {
          scale: 1,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          onComplete: () => span.remove(),
        })
      }

      button.addEventListener('pointerdown', onDown)
      return () => button.removeEventListener('pointerdown', onDown)
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <button
        data-ripple
        type="button"
        className="relative overflow-hidden rounded-md bg-primary px-5 py-2.5 text-[13px] font-medium text-primary-fg"
      >
        Press me
      </button>
    </div>
  )
}

function PressHold() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      const button = root?.querySelector('[data-hold]')
      const fill = root?.querySelector('[data-fill]')
      if (!root || !button || !fill) return
      let tween: gsap.core.Tween | null = null

      const start = (): void => {
        tween?.kill()
        tween = gsap.fromTo(
          fill,
          { scaleX: 0 },
          { scaleX: 1, duration: 1.2, ease: 'none', transformOrigin: 'left center' },
        )
      }

      const stop = (): void => {
        tween?.kill()
        gsap.to(fill, { scaleX: 0, duration: 0.3, ease: 'power2.out', transformOrigin: 'left center' })
      }

      button.addEventListener('pointerdown', start)
      button.addEventListener('pointerup', stop)
      button.addEventListener('pointerleave', stop)
      return () => {
        button.removeEventListener('pointerdown', start)
        button.removeEventListener('pointerup', stop)
        button.removeEventListener('pointerleave', stop)
        tween?.kill()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3">
      <button
        data-hold
        type="button"
        className="relative h-9 w-32 overflow-hidden rounded-md border border-line bg-surface text-[12px] font-medium text-fg"
      >
        <span
          data-fill
          className="absolute inset-0 origin-left scale-x-0 bg-primary/25"
          aria-hidden
        />
        <span className="relative">Hold</span>
      </button>
      <span className="text-[11px] text-subtle">press and hold</span>
    </div>
  )
}

function CursorSpotlight() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const state = { x: 50, y: 50 }
      let frame = 0
      let targetX = 50
      let targetY = 50
      let previous = performance.now()

      const tick = (now: number): void => {
        const delta = Math.min(64, now - previous)
        previous = now
        const lerp = 1 - Math.pow(0.002, delta / 1000)
        state.x += (targetX - state.x) * lerp
        state.y += (targetY - state.y) * lerp
        root.style.setProperty('--mx', `${state.x}%`)
        root.style.setProperty('--my', `${state.y}%`)
        frame = requestAnimationFrame(tick)
      }

      frame = requestAnimationFrame(tick)

      const onMove = (event: PointerEvent): void => {
        const rect = root.getBoundingClientRect()
        targetX = ((event.clientX - rect.left) / rect.width) * 100
        targetY = ((event.clientY - rect.top) / rect.height) * 100
      }

      root.addEventListener('pointermove', onMove)
      return () => {
        root.removeEventListener('pointermove', onMove)
        cancelAnimationFrame(frame)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="atlas-panel relative flex h-28 w-44 items-center justify-center overflow-hidden">
        <span
          className="pointer-events-none absolute size-28 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              'radial-gradient(circle, color-mix(in oklab, var(--atlas-primary) 40%, transparent), transparent 70%)',
            left: 'var(--mx, 50%)',
            top: 'var(--my, 50%)',
            translate: '-50% -50%',
            opacity: 1,
          }}
          aria-hidden
        />
        <span className="relative text-[12px] text-muted">Move the pointer</span>
      </div>
    </div>
  )
}

function TiltCard() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      if (window.matchMedia('(pointer: coarse)').matches) return
      const rx = gsap.quickTo(root, 'rotationX', { duration: 0.5, ease: 'power3.out' })
      const ry = gsap.quickTo(root, 'rotationY', { duration: 0.5, ease: 'power3.out' })

      const onMove = (event: PointerEvent): void => {
        const rect = root.getBoundingClientRect()
        const px = (event.clientX - rect.left) / rect.width - 0.5
        const py = (event.clientY - rect.top) / rect.height - 0.5
        rx(py * -18)
        ry(px * 18)
      }

      const onLeave = (): void => {
        rx(0)
        ry(0)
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
    <div ref={scope} className="flex h-full w-full items-center justify-center" style={{ perspective: 800 }}>
      <div className="atlas-panel flex h-24 w-40 flex-col items-center justify-center gap-2 will-change-transform">
        <span className="size-7 rounded-md bg-primary" />
        <span className="text-[12px] font-medium text-fg">Tilt</span>
        <span className="text-[10px] text-subtle">3D card</span>
      </div>
    </div>
  )
}

function GlitchText() {
  const scope = useRef<HTMLDivElement>(null)
  const [glitching, setGlitching] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (!glitching) return
    timer.current = window.setTimeout(() => setGlitching(false), 700)
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [glitching])

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3">
      <button
        type="button"
        onClick={() => setGlitching(true)}
        className="rounded-pill border border-line bg-surface px-3 py-1 text-[11px] text-muted transition-colors hover:border-primary hover:text-fg"
      >
        Trigger
      </button>
      <span
        data-text={glitching ? 'ATLAS' : 'ATLAS'}
        className={cn(
          'font-display text-2xl font-bold tracking-tight text-fg transition-none',
          glitching && 'animate-[atlas-spin_0.7s_linear_1]',
        )}
        style={
          glitching
            ? {
                textShadow:
                  '2px 0 var(--atlas-accent), -2px 0 var(--atlas-primary), 0 0 20px var(--atlas-primary)',
                transform: 'translateX(1px)',
              }
            : { textShadow: 'none', transform: 'none' }
        }
      >
        ATLAS
      </span>
    </div>
  )
}

function AnimatedUnderline() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      const line = root?.querySelector('[data-line]')
      const labels = root?.querySelectorAll('[data-label]')
      if (!root || !line || !labels || labels.length === 0) return

      const nodes = Array.from(labels)
      let current = 0

      const moveTo = (index: number): void => {
        const node = nodes[index]
        if (!node) return
        gsap.to(line, { xPercent: index * 100, duration: 0.5, ease: 'power3.out' })
        for (const [i, item] of nodes.entries()) {
          gsap.to(item, {
            color: i === index ? 'var(--atlas-fg)' : 'var(--atlas-subtle)',
            duration: 0.3,
          })
        }
      }

      const onClick = (event: Event): void => {
        const index = nodes.indexOf(event.currentTarget as Element)
        if (index >= 0) {
          current = index
          moveTo(index)
        }
      }

      for (const node of nodes) node.addEventListener('click', onClick)
      moveTo(current)
      return () => {
        for (const node of nodes) node.removeEventListener('click', onClick)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div className="flex flex-col items-center gap-1">
        <div className="flex gap-4">
          {['Overview', 'Details', 'Notes'].map((label) => (
            <button
              key={label}
              data-label
              type="button"
              className="text-[12px] text-subtle transition-colors"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative h-0.5 w-40 overflow-hidden">
          <span data-line className="absolute inset-0 w-1/3 rounded-full bg-primary" />
        </div>
      </div>
    </div>
  )
}

function CountdownRing() {
  const [value, setValue] = useState(0)

  useEffect(() => {
    let frame = 0
    const total = 3200
    const start = performance.now()
    const tick = (now: number): void => {
      const progress = Math.min(1, (now - start) / total)
      setValue(progress)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const circumference = 2 * Math.PI * 26
  const remaining = Math.max(0, 100 - Math.round(value * 100))

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="relative size-24">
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
            strokeDashoffset={circumference * (1 - value)}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-lg text-fg tabular-nums">
          {remaining}
        </span>
      </div>
    </div>
  )
}

function CopyFeedback() {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const value = 'pnpm add easy-to-find'

  const copy = (): void => {
    void writeClipboard(value).then((ok) => {
      setCopied(ok)
      if (timer.current !== null) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1600)
    })
  }

  return (
    <div className="flex h-full w-full items-center justify-center">
      <button
        type="button"
        onClick={copy}
        className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 font-mono text-[12px] text-fg transition-colors hover:border-primary"
      >
        {value}
        <span
          className={cn(
            'flex size-4 items-center justify-center rounded-xs transition-colors duration-300',
            copied ? 'bg-success text-success-fg' : 'bg-surface-2 text-subtle',
          )}
          aria-hidden
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </span>
      </button>
    </div>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3" fill="none">
      <path
        d="M3.5 8.5L6.5 11.5L12.5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3" fill="none">
      <rect x="5.5" y="5.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10.5 3.5H4a1 1 0 00-1 1v6.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

async function writeClipboard(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return false
  }
}

function MarqueeLoop() {
  const items = ['Motion', 'Components', 'Themes', 'Tokens', 'Motion', 'Components', 'Themes', 'Tokens']
  return (
    <div className="atlas-mask-fade-x flex h-full w-full items-center overflow-hidden">
      <div className="flex shrink-0 animate-[atlas-marquee_9s_linear_infinite] items-center gap-6 pr-6">
        {items.map((item, index) => (
          <span key={`${item}-${index}`} className="font-display text-sm whitespace-nowrap text-subtle">
            {item}
            <span className="ml-6 text-primary">/</span>
          </span>
        ))}
      </div>
    </div>
  )
}

function StaggerHover() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const bars = gsap.utils.toArray<HTMLElement>('[data-sbar]')
      const onEnter = (event: Event): void => {
        const index = bars.indexOf(event.currentTarget as HTMLElement)
        gsap.to(bars, {
          scaleY: (i: number) => (i <= index ? 1 : 0.45),
          duration: 0.45,
          ease: 'power3.out',
          overwrite: 'auto',
        })
      }
      const onLeave = (): void => {
        gsap.to(bars, { scaleY: 1, duration: 0.5, ease: 'power3.out', overwrite: 'auto' })
      }
      for (const bar of bars) {
        bar.addEventListener('pointerenter', onEnter)
        bar.addEventListener('pointerleave', onLeave)
      }
      return () => {
        for (const bar of bars) {
          bar.removeEventListener('pointerenter', onEnter)
          bar.removeEventListener('pointerleave', onLeave)
        }
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="flex h-20 items-end gap-1.5">
        {[30, 55, 80, 45, 70, 38, 62, 50].map((height, index) => (
          <div
            key={height}
            data-sbar
            className="w-2.5 cursor-pointer origin-bottom rounded-t-sm bg-primary/70 transition-colors hover:bg-accent"
            style={{ height: `${height}%` }}
          >
            <span className="sr-only">{index}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function FocusRing() {
  const scope = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)

  useGSAP(
    () => {
      const root = scope.current
      const ring = root?.querySelector('[data-ring2]')
      if (!root || !ring) return
      const nodes = gsap.utils.toArray<HTMLElement>('[data-step]')
      gsap.to(ring, {
        yPercent: step * 100,
        duration: 0.45,
        ease: 'power3.out',
      })
      const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
          event.preventDefault()
          setStep((value) => Math.min(nodes.length - 1, value + 1))
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
          event.preventDefault()
          setStep((value) => Math.max(0, value - 1))
        }
      }
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    },
    { scope, dependencies: [step] },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div className="flex flex-col gap-1.5">
        {['Overview', 'Details', 'Notes'].map((label, index) => (
          <button
            key={label}
            data-step
            type="button"
            onClick={() => setStep(index)}
            className={cn(
              'relative h-8 w-40 rounded-md border border-line px-3 text-left text-[12px] transition-colors',
              step === index ? 'bg-surface-2 text-fg' : 'text-subtle',
            )}
          >
            {label}
            <span
              className="absolute top-1 bottom-1 -left-1 w-0.5 rounded-full bg-primary"
              aria-hidden
            />
          </button>
        ))}
      </div>
      <span
        data-ring2
        className="pointer-events-none absolute h-8 w-40 -translate-y-0 rounded-md ring-2 ring-primary/40 transition-transform"
        aria-hidden
      />
    </div>
  )
}

function SkeletonStagger() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const blocks = gsap.utils.toArray<HTMLElement>('[data-skel]')
      if (blocks.length === 0) return
      const tween = gsap.fromTo(
        blocks,
        { opacity: 0.25 },
        {
          opacity: 1,
          duration: 0.5,
          ease: 'power2.inOut',
          repeat: -1,
          yoyo: true,
          stagger: { each: 0.08, from: 'start' },
        },
      )
      return () => tween.kill()
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="w-44 space-y-2 rounded-md border border-line p-3">
        <div className="flex items-center gap-2">
          <div data-skel className="size-7 rounded-full bg-surface-2" />
          <div className="flex-1 space-y-1.5">
            <div data-skel className="h-2 w-1/2 rounded-full bg-surface-2" />
            <div data-skel className="h-2 w-3/4 rounded-full bg-surface-2" />
          </div>
        </div>
        <div data-skel className="h-2 w-full rounded-full bg-surface-2" />
        <div data-skel className="h-2 w-5/6 rounded-full bg-surface-2" />
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'micro-ripple',
    name: { zh: '点击涟漪', en: 'Click Ripple' },
    description: { zh: '点击位置向外扩散的水波反馈', en: 'A ripple expanding from the exact press point' },
    category: 'micro',
    tags: ['ripple', 'feedback'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RippleButton,
  },
  {
    id: 'micro-press-hold',
    name: { zh: '长按进度', en: 'Press And Hold' },
    description: { zh: '长按时填充进度并在松手后回退', en: 'Progress fills on hold and recedes on release' },
    category: 'micro',
    tags: ['press', 'progress'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PressHold,
  },
  {
    id: 'micro-cursor-spotlight',
    name: { zh: '光标聚光', en: 'Cursor Spotlight' },
    description: { zh: '跟随指针移动的柔光聚光灯', en: 'A soft spotlight that tracks the pointer' },
    category: 'micro',
    tags: ['cursor', 'spotlight'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CursorSpotlight,
  },
  {
    id: 'micro-tilt-card',
    name: { zh: '3D 倾斜卡片', en: '3D Tilt Card' },
    description: { zh: '指针位置驱动的 3D 旋转倾斜', en: 'Pointer-driven 3D rotation tilt' },
    category: 'micro',
    tags: ['3d', 'tilt'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TiltCard,
  },
  {
    id: 'micro-glitch-text',
    name: { zh: '故障文字', en: 'Glitch Text' },
    description: { zh: '触发式 RGB 位移故障文字', en: 'Triggered RGB-split glitch text' },
    category: 'text',
    tags: ['glitch', 'rgb'],
    engines: ['css'],
    deps: [],
    demo: GlitchText,
  },
  {
    id: 'micro-animated-underline',
    name: { zh: '下划线跟随', en: 'Sliding Underline' },
    description: { zh: '标签切换时下划线平滑滑动并同步变色', en: 'An underline slides and recolours with the active tab' },
    category: 'micro',
    tags: ['tabs', 'underline'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: AnimatedUnderline,
  },
  {
    id: 'micro-countdown-ring',
    name: { zh: '倒计时环', en: 'Countdown Ring' },
    description: { zh: '描边随倒计时收缩的进度环', en: 'A progress ring contracting with the countdown' },
    category: 'micro',
    tags: ['countdown', 'progress'],
    engines: ['svg'],
    deps: [],
    demo: CountdownRing,
  },
  {
    id: 'micro-copy-feedback',
    name: { zh: '复制反馈', en: 'Copy Feedback' },
    description: { zh: '复制成功后图标切换为对勾', en: 'The icon switches to a checkmark on successful copy' },
    category: 'micro',
    tags: ['copy', 'feedback'],
    engines: ['css'],
    deps: [],
    demo: CopyFeedback,
  },
  {
    id: 'micro-marquee-loop',
    name: { zh: '无缝跑马灯', en: 'Seamless Marquee' },
    description: { zh: '边缘淡出的无缝横向滚动', en: 'An edge-faded seamless horizontal marquee' },
    category: 'micro',
    tags: ['marquee', 'loop'],
    engines: ['css'],
    deps: [],
    demo: MarqueeLoop,
  },
  {
    id: 'micro-stagger-hover',
    name: { zh: '悬停错峰', en: 'Stagger Hover' },
    description: { zh: '悬停时按索引错峰改变柱体状态', en: 'Bars change state in an index-based stagger on hover' },
    category: 'micro',
    tags: ['stagger', 'hover'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: StaggerHover,
  },
  {
    id: 'micro-roving-focus',
    name: { zh: '移动焦点环', en: 'Roving Focus Ring' },
    description: { zh: '键盘方向键移动的浮动焦点指示环', en: 'A floating focus ring moved by arrow keys' },
    category: 'micro',
    tags: ['focus', 'keyboard'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: FocusRing,
  },
  {
    id: 'micro-skeleton-stagger',
    name: { zh: '骨架错峰', en: 'Skeleton Stagger' },
    description: { zh: '骨架块按顺序错峰呼吸', en: 'Skeleton blocks breathing in sequence' },
    category: 'loader',
    tags: ['skeleton', 'stagger'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: SkeletonStagger,
  },
]

export default entries