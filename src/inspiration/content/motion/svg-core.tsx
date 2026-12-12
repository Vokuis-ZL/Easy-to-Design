import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(useGSAP, DrawSVGPlugin, MorphSVGPlugin, MotionPathPlugin)

const SIGNATURE = 'M16 84 C34 44 54 40 70 62 C84 82 100 92 118 72 C136 52 156 44 184 58'

function DrawOnHover() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    (_context, contextSafe) => {
      const root = scope.current
      if (!root || typeof contextSafe !== 'function') return
      const line = root.querySelector('[data-draw]')
      if (!line) return
      gsap.set(line, { drawSVG: '0% 0%' })

      const show = contextSafe(() => {
        gsap.to(line, { drawSVG: '0% 100%', duration: 1.1, ease: 'power2.inOut' })
      })
      const hide = contextSafe(() => {
        gsap.to(line, { drawSVG: '100% 100%', duration: 0.9, ease: 'power2.inOut' })
      })

      root.addEventListener('pointerenter', show)
      root.addEventListener('pointerleave', hide)
      root.addEventListener('focus', show)
      root.addEventListener('blur', hide)
      return () => {
        root.removeEventListener('pointerenter', show)
        root.removeEventListener('pointerleave', hide)
        root.removeEventListener('focus', show)
        root.removeEventListener('blur', hide)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div
        tabIndex={0}
        role="button"
        aria-label="Hover or focus to draw the line"
        className="relative h-full w-full cursor-pointer overflow-hidden rounded-md border border-line bg-bg-alt"
      >
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          <line x1="16" y1="84" x2="184" y2="84" stroke="var(--atlas-border)" strokeWidth="1" />
          <path
            d={SIGNATURE}
            fill="none"
            stroke="var(--atlas-border-strong)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
          <path
            data-draw
            d={SIGNATURE}
            fill="none"
            stroke="var(--atlas-primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="16" cy="84" r="3" fill="var(--atlas-accent)" />
          <circle cx="184" cy="58" r="3" fill="var(--atlas-accent)" />
        </svg>
        <p className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">hover to draw</p>
      </div>
    </div>
  )
}

function IconMorph() {
  const scope = useRef<HTMLDivElement>(null)
  const flipped = useRef(false)

  useGSAP(
    (_context, contextSafe) => {
      const root = scope.current
      if (!root || typeof contextSafe !== 'function') return
      const source = root.querySelector<SVGCircleElement>('#svg-morph-circle')
      const target = root.querySelector<SVGRectElement>('#svg-morph-rect')
      if (!source || !target) return
      MorphSVGPlugin.convertToPath([source, target])

      const trigger = root.querySelector<HTMLElement>('[data-trigger]')
      if (!trigger) return
      const toggle = contextSafe((): void => {
        flipped.current = !flipped.current
        const from = root.querySelector<SVGPathElement>('#svg-morph-circle')
        const to = root.querySelector<SVGPathElement>(
          flipped.current ? '#svg-morph-rect' : '#svg-morph-circle',
        )
        if (!from || !to) return
        gsap.to(from, { morphSVG: to, duration: 0.9, ease: 'power2.inOut' })
      })
      const onKeyDown = contextSafe((event: KeyboardEvent): void => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        toggle()
      })
      trigger.addEventListener('click', toggle)
      trigger.addEventListener('keydown', onKeyDown)
      return () => {
        trigger.removeEventListener('click', toggle)
        trigger.removeEventListener('keydown', onKeyDown)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div
        data-trigger
        role="button"
        tabIndex={0}
        aria-label="Toggle the shape"
        className="relative h-full w-full cursor-pointer overflow-hidden rounded-md border border-line bg-bg-alt transition-colors hover:border-line-strong"
      >
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          <circle
            id="svg-morph-circle"
            cx="100"
            cy="60"
            r="26"
            fill="var(--atlas-primary-soft)"
            stroke="var(--atlas-primary)"
            strokeWidth="2"
          />
          <rect
            id="svg-morph-rect"
            x="74"
            y="34"
            width="52"
            height="52"
            rx="12"
            fill="var(--atlas-accent-soft)"
            stroke="var(--atlas-accent)"
            strokeWidth="2"
          />
        </svg>
        <span className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">
          convertToPath + morphSVG
        </span>
      </div>
    </div>
  )
}

function DashLoop() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const lines = root.querySelectorAll('[data-dash]')
    lines.forEach((line, index) => {
      gsap.fromTo(
        line,
        { strokeDashoffset: 0 },
        {
          strokeDashoffset: -22,
          duration: 1.5 + index * 0.3,
          ease: 'none',
          repeat: -1,
        },
      )
    })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          {[0, 1, 2].map((row) => (
            <path
              key={row}
              data-dash
              d={`M20 ${44 + row * 16} L180 ${44 + row * 16}`}
              fill="none"
              stroke={row === 1 ? 'var(--atlas-primary)' : 'var(--atlas-border-strong)'}
              strokeWidth={row === 1 ? 2.5 : 1.5}
              strokeDasharray="14 8"
              strokeLinecap="round"
            />
          ))}
        </svg>
      </div>
    </div>
  )
}

function MotionPathRun() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const track = root.querySelector<SVGPathElement>('[data-track]')
    const plane = root.querySelector('[data-plane]')
    if (!track || !plane) return
    gsap.to(plane, {
      motionPath: {
        path: track,
        align: track,
        alignOrigin: [0.5, 0.5],
        autoRotate: true,
      },
      duration: 4.2,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          <path
            d="M22 92 C58 18 142 18 178 92"
            fill="none"
            stroke="var(--atlas-border)"
            strokeWidth="1"
            strokeDasharray="3 6"
          />
          <path
            data-track
            d="M22 92 C58 18 142 18 178 92"
            fill="none"
            stroke="var(--atlas-border-strong)"
            strokeWidth="1.5"
          />
          <g data-plane>
            <polygon points="0,-8 11,7 0,3 -11,7" fill="var(--atlas-primary)" />
          </g>
        </svg>
        <p className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">
          align + autoRotate
        </p>
      </div>
    </div>
  )
}

function DashCircle() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const outer = root.querySelector('[data-outer]')
    const inner = root.querySelector('[data-inner]')
    if (!outer || !inner) return
    gsap.to(outer, { rotation: 360, duration: 9, ease: 'none', repeat: -1 })
    gsap.to(inner, { rotation: -360, duration: 6, ease: 'none', repeat: -1 })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          <g transform="translate(100 60)">
            <circle r="40" fill="none" stroke="var(--atlas-border)" strokeWidth="1" />
            <circle
              data-outer
              r="40"
              fill="none"
              stroke="var(--atlas-primary)"
              strokeWidth="2"
              strokeDasharray="10 6 2 6"
              strokeLinecap="round"
            />
            <circle
              data-inner
              r="24"
              fill="none"
              stroke="var(--atlas-accent)"
              strokeWidth="2"
              strokeDasharray="26 12"
              strokeLinecap="round"
            />
            <circle r="6" fill="var(--atlas-border-strong)" />
          </g>
        </svg>
      </div>
    </div>
  )
}

function FilterDisplace() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const map = root.querySelector('[data-map]')
    const turbulence = root.querySelector('[data-turbulence]')
    if (!map || !turbulence) return
    const timeline = gsap.timeline({ repeat: -1, yoyo: true })
    timeline.fromTo(map, { attr: { scale: 2 } }, { attr: { scale: 30 }, duration: 2.6, ease: 'sine.inOut' }, 0)
    timeline.fromTo(
      turbulence,
      { attr: { baseFrequency: 0.008 } },
      { attr: { baseFrequency: 0.035 }, duration: 2.6, ease: 'sine.inOut' },
      0,
    )
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          <defs>
            <filter id="svg-filter-displace" x="-40%" y="-40%" width="180%" height="180%">
              <feTurbulence
                data-turbulence
                type="fractalNoise"
                baseFrequency="0.008"
                numOctaves="2"
                seed="7"
                result="noise"
              />
              <feDisplacementMap
                data-map
                in="SourceGraphic"
                in2="noise"
                scale="2"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
          <text
            x="100"
            y="72"
            textAnchor="middle"
            fontFamily="var(--atlas-font-display)"
            fontSize="34"
            fontWeight="600"
            letterSpacing="2"
            fill="var(--atlas-primary)"
            filter="url(#svg-filter-displace)"
          >
            FLUX
          </text>
        </svg>
      </div>
    </div>
  )
}

function GradientStops() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const first = root.querySelector('[data-stop-a]')
    const second = root.querySelector('[data-stop-b]')
    if (!first || !second) return
    const timeline = gsap.timeline({ repeat: -1, yoyo: true })
    timeline
      .fromTo(first, { attr: { offset: '0%' } }, { attr: { offset: '72%' }, duration: 3.2, ease: 'sine.inOut' }, 0)
      .fromTo(second, { attr: { offset: '100%' } }, { attr: { offset: '34%' }, duration: 3.2, ease: 'sine.inOut' }, 0)
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          <defs>
            <linearGradient id="svg-gradient-stops" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop data-stop-a offset="0%" stopColor="var(--atlas-primary)" />
              <stop data-stop-b offset="100%" stopColor="var(--atlas-accent)" />
            </linearGradient>
          </defs>
          <rect x="22" y="30" width="156" height="26" rx="8" fill="url(#svg-gradient-stops)" />
          <circle cx="100" cy="82" r="18" fill="url(#svg-gradient-stops)" opacity="0.85" />
        </svg>
      </div>
    </div>
  )
}

function ClipReveal() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const clip = root.querySelector('[data-clip]')
    if (!clip) return
    const timeline = gsap.timeline({ repeat: -1, repeatDelay: 0.4 })
    timeline
      .fromTo(
        clip,
        { attr: { x: 0, width: 0 } },
        { attr: { width: 200 }, duration: 1.3, ease: 'power2.inOut' },
      )
      .to(clip, { attr: { width: 200 }, duration: 1 })
      .set(clip, { attr: { x: 200 } })
      .to(clip, { attr: { x: 0 }, duration: 1.3, ease: 'power2.inOut' })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          <defs>
            <clipPath id="svg-clip-reveal">
              <rect data-clip x="0" y="0" width="0" height="120" />
            </clipPath>
          </defs>
          <g clipPath="url(#svg-clip-reveal)">
            <rect x="0" y="34" width="200" height="52" fill="var(--atlas-primary-soft)" />
            <text
              x="100"
              y="68"
              textAnchor="middle"
              fontFamily="var(--atlas-font-display)"
              fontSize="22"
              fontWeight="600"
              fill="var(--atlas-fg)"
            >
              WIPE
            </text>
            <rect x="0" y="86" width="200" height="1" fill="var(--atlas-accent)" />
          </g>
          <rect x="0" y="34" width="200" height="52" fill="none" stroke="var(--atlas-border)" strokeWidth="1" />
        </svg>
      </div>
    </div>
  )
}

function MarkerTrail() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const track = root.querySelector<SVGPathElement>('[data-trail]')
    const ghost = root.querySelector('[data-ghost]')
    const marker = root.querySelector('[data-marker]')
    if (!track || !ghost || !marker) return
    const timeline = gsap.timeline({ repeat: -1, repeatDelay: 0.5 })
    timeline.fromTo(
      ghost,
      { attr: { 'stroke-dashoffset': 100 } },
      { attr: { 'stroke-dashoffset': 0 }, duration: 2.6, ease: 'power1.inOut' },
      0,
    )
    timeline.fromTo(
      marker,
      { opacity: 1 },
      {
        motionPath: { path: track, align: track, alignOrigin: [0.5, 0.5] },
        duration: 2.6,
        ease: 'power1.inOut',
      },
      0,
    )
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          <path
            data-trail
            d="M18 90 C48 22 96 22 112 58 C126 90 154 96 182 44"
            pathLength="100"
            fill="none"
            stroke="var(--atlas-border)"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <path
            data-ghost
            d="M18 90 C48 22 96 22 112 58 C126 90 154 96 182 44"
            pathLength="100"
            fill="none"
            stroke="var(--atlas-accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="100"
          />
          <g data-marker>
            <polygon points="0,-7 9,6 0,2 -9,6" fill="var(--atlas-primary)" />
          </g>
        </svg>
        <p className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">marker trail</p>
      </div>
    </div>
  )
}

function HandDrawn() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const turbulence = root.querySelector('[data-sketch]')
    const strokes = root.querySelectorAll('[data-hand]')
    if (!turbulence || strokes.length === 0) return
    gsap.to(turbulence, {
      attr: { baseFrequency: 0.06 },
      duration: 1.8,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    })
    gsap.from(strokes, {
      drawSVG: '0%',
      duration: 1.6,
      ease: 'power2.inOut',
      stagger: 0.18,
      delay: 0.2,
    })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          <defs>
            <filter id="svg-hand-drawn" x="-15%" y="-15%" width="130%" height="130%">
              <feTurbulence
                data-sketch
                type="fractalNoise"
                baseFrequency="0.02"
                numOctaves="3"
                seed="3"
                result="grain"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="grain"
                scale="6"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
          <g filter="url(#svg-hand-drawn)">
            <path
              data-hand
              d="M28 78 L54 40 L78 84 L104 46 L128 80 L156 50"
              fill="none"
              stroke="var(--atlas-fg)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              data-hand
              d="M24 96 C70 88 130 88 176 96"
              fill="none"
              stroke="var(--atlas-primary)"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.8"
            />
          </g>
        </svg>
      </div>
    </div>
  )
}

function ViewBoxMorph() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const frame = root.querySelector('[data-frame]')
    if (!frame) return
    const timeline = gsap.timeline({ repeat: -1, yoyo: true, repeatDelay: 0.35 })
    timeline
      .to(frame, {
        attr: { viewBox: '58 30 84 56' },
        duration: 1.5,
        ease: 'power2.inOut',
      })
      .to({}, { duration: 1.1 })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <svg
          data-frame
          viewBox="0 0 200 120"
          className="absolute inset-0 size-full"
          aria-hidden="true"
        >
          <rect x="18" y="28" width="164" height="64" rx="10" fill="var(--atlas-surface-2)" stroke="var(--atlas-border)" />
          <circle cx="46" cy="60" r="14" fill="var(--atlas-primary)" />
          <rect x="76" y="46" width="88" height="8" rx="4" fill="var(--atlas-accent)" />
          <rect x="76" y="62" width="60" height="8" rx="4" fill="var(--atlas-border-strong)" />
          <rect x="76" y="78" width="40" height="8" rx="4" fill="var(--atlas-border-strong)" opacity="0.6" />
        </svg>
        <p className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">viewBox tween</p>
      </div>
    </div>
  )
}

function SquashBounce() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const ball = root.querySelector('[data-ball]')
    const shadow = root.querySelector('[data-shadow]')
    if (!ball || !shadow) return
    const timeline = gsap.timeline({ repeat: -1 })
    timeline
      .fromTo(ball, { y: -30 }, { y: 32, duration: 0.72, ease: 'power2.in' })
      .to(ball, {
        scaleY: 0.68,
        scaleX: 1.3,
        duration: 0.08,
        ease: 'none',
        transformOrigin: '50% 100%',
      })
      .to(ball, { scaleY: 1, scaleX: 1, duration: 0.34, ease: 'elastic.out(1, 0.45)' })
      .to(ball, { y: -30, duration: 0.62, ease: 'power1.out' })
      .to(ball, { scaleY: 1.18, scaleX: 0.86, duration: 0.1, ease: 'none' })
      .to(ball, { scaleY: 1, scaleX: 1, duration: 0.3, ease: 'power2.out' })
    timeline
      .fromTo(
        shadow,
        { attr: { rx: 6 }, opacity: 0.28 },
        { attr: { rx: 21 }, opacity: 0.62, duration: 0.72, ease: 'power2.in' },
        0,
      )
      .to(shadow, { attr: { rx: 6 }, opacity: 0.28, duration: 0.42, ease: 'power2.out' })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" aria-hidden="true">
          <line x1="24" y1="90" x2="176" y2="90" stroke="var(--atlas-border-strong)" strokeWidth="1.5" />
          <ellipse data-shadow cx="100" cy="90" rx="20" ry="4" fill="var(--atlas-primary)" opacity="0.35" />
          <g data-ball>
            <circle cx="100" cy="44" r="14" fill="var(--atlas-primary)" />
            <circle cx="100" cy="44" r="5" fill="var(--atlas-accent)" opacity="0.55" />
          </g>
        </svg>
        <p className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">squash & stretch</p>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'svg-draw-on-hover',
    name: { zh: '悬停描线', en: 'Draw SVG On Hover' },
    description: { zh: 'DrawSVGPlugin 用 drawSVG 的起止百分比在悬停时画出路径', en: 'DrawSVGPlugin animates the drawSVG start/end range on hover' },
    category: 'svg',
    tags: ['drawsvg', 'hover', 'stroke'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: DrawOnHover,
  },
  {
    id: 'svg-icon-morph',
    name: { zh: '图标形变', en: 'Icon To Icon Morph' },
    description: { zh: '先 convertToPath 把图形转成 path，再用 morphSVG 互相插值', en: 'convertToPath turns shapes into paths, then morphSVG interpolates between them' },
    category: 'svg',
    tags: ['morphsvg', 'path', 'toggle'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: IconMorph,
  },
  {
    id: 'svg-dash-loop',
    name: { zh: '虚线流动', en: 'Stroke Dash Loop' },
    description: { zh: '循环平移 stroke-dashoffset 让虚线沿路径持续流动', en: 'Looping stroke-dashoffset makes dashed strokes flow along the path' },
    category: 'svg',
    tags: ['dash', 'loop', 'stroke'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: DashLoop,
  },
  {
    id: 'svg-motion-path',
    name: { zh: '曲线路径运动', en: 'Path Motion With Auto Rotate' },
    description: { zh: 'MotionPathPlugin 的 align 与 autoRotate 让图形贴合曲线并转向', en: 'MotionPathPlugin align plus autoRotate seats and turns the shape on a curve' },
    category: 'svg',
    tags: ['motionpath', 'autorotate', 'curve'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: MotionPathRun,
  },
  {
    id: 'svg-dash-circle-rotate',
    name: { zh: '虚线圆环', en: 'Rotating Dashed Circle' },
    description: { zh: '长短虚线组成的双环以相反方向匀速旋转', en: 'Two dash patterns spin in opposite directions at constant speed' },
    category: 'svg',
    tags: ['circle', 'dash', 'rotate'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: DashCircle,
  },
  {
    id: 'svg-filter-displace',
    name: { zh: '滤镜置换', en: 'Animated Displacement Filter' },
    description: { zh: '动画 feTurbulence 的 baseFrequency 与 feDisplacementMap 的 scale', en: 'Animate feTurbulence baseFrequency and the feDisplacementMap scale' },
    category: 'svg',
    tags: ['filter', 'turbulence', 'displace'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: FilterDisplace,
  },
  {
    id: 'svg-gradient-stops',
    name: { zh: '渐变停靠点', en: 'Animated Gradient Stops' },
    description: { zh: '对 stop 的 offset 属性做补间，两个形状共享同一个渐变', en: 'Tween the offset attribute of stops shared by two shapes' },
    category: 'svg',
    tags: ['gradient', 'stop', 'attr'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: GradientStops,
  },
  {
    id: 'svg-clip-reveal',
    name: { zh: 'clipPath 揭示', en: 'clipPath Reveal' },
    description: { zh: '改变 clipPath 里矩形的 width 属性实现横向擦除', en: 'Changing the width attribute of a clip rect wipes the group' },
    category: 'svg',
    tags: ['clippath', 'reveal', 'attr'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: ClipReveal,
  },
  {
    id: 'svg-marker-trail',
    name: { zh: '标记拖尾', en: 'Marker Trail' },
    description: { zh: 'pathLength 归一化后用 dashoffset 生长轨迹，三角标记同步沿曲线行进', en: 'A pathLength-normalised dash grows the trail while a triangle rides the curve' },
    category: 'svg',
    tags: ['marker', 'trail', 'motionpath'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: MarkerTrail,
  },
  {
    id: 'svg-hand-drawn',
    name: { zh: '手绘抖动', en: 'Hand Drawn Wobble' },
    description: { zh: '低频 feTurbulence 置换笔画得到手写抖动，再用 drawSVG 画出', en: 'Low-frequency feTurbulence wobbles strokes, drawn in with drawSVG' },
    category: 'svg',
    tags: ['filter', 'handdrawn', 'drawsvg'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: HandDrawn,
  },
  {
    id: 'svg-viewbox-morph',
    name: { zh: 'viewBox 变形', en: 'ViewBox Symbol Morph' },
    description: { zh: '补间根 svg 的 viewBox 实现符号之间的镜头式切换', en: 'Tweening the root viewBox gives a lens-like symbol-to-symbol transition' },
    category: 'svg',
    tags: ['viewbox', 'attr', 'transition'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: ViewBoxMorph,
  },
  {
    id: 'svg-squash-bounce',
    name: { zh: '挤压回弹', en: 'Squash And Stretch Bounce' },
    description: { zh: '落地瞬间 scaleY 压扁并以 elastic.out 回弹，底部为变换原点', en: 'scaleY squashes at impact then settles with elastic.out from the base origin' },
    category: 'svg',
    tags: ['scale', 'bounce', 'timeline'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: SquashBounce,
  },
]

export default entries
