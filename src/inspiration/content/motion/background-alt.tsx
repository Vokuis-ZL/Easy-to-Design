import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(useGSAP)

type SceneDraw = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
) => void

interface Tones {
  strong: string
  muted: string
  accent: string
  faint: string
}

function useTones(): Tones {
  const [tones] = useState<Tones>(() => {
    const style = getComputedStyle(document.documentElement)
    const strong = style.getPropertyValue('--atlas-border-strong').trim()
    const muted = style.getPropertyValue('--atlas-muted').trim()
    const accent = style.getPropertyValue('--atlas-accent').trim()
    const border = style.getPropertyValue('--atlas-border').trim()
    return { strong, muted, accent, faint: border }
  })
  return tones
}

function useScene(draw: SceneDraw) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const saved = useRef(draw)
  saved.current = draw

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let frame = 0
    let width = 1
    let height = 1

    const resize = (): void => {
      const rect = canvas.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      canvas.width = Math.max(1, Math.round(width * ratio))
      canvas.height = Math.max(1, Math.round(height * ratio))
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    const start = performance.now()
    const tick = (now: number): void => {
      ctx.clearRect(0, 0, width, height)
      saved.current(ctx, width, height, now - start)
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return canvasRef
}

function frame(): string {
  return 'relative h-full w-full overflow-hidden rounded-md border border-line bg-surface-2'
}

function ConicSweep() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      const sweep = root?.querySelector<HTMLElement>('[data-sweep]')
      if (!sweep) return
      gsap.fromTo(
        sweep,
        { rotation: 0 },
        { rotation: 360, transformOrigin: '50% 50%', duration: 48, ease: 'none', repeat: -1 },
      )
    },
    { scope },
  )

  return (
    <div ref={scope} className={frame()}>
      <div
        className="absolute inset-0"
        style={{
          background:
            'conic-gradient(from 0deg at 50% 50%, transparent 0deg, color-mix(in oklab, var(--atlas-border-strong) 34%, transparent) 26deg, color-mix(in oklab, var(--atlas-accent) 20%, transparent) 44deg, transparent 70deg)',
        }}
      />
      <div
        data-sweep
        className="absolute inset-0"
        style={{
          background:
            'conic-gradient(from 0deg at 50% 50%, transparent 0deg, transparent 340deg, color-mix(in oklab, var(--atlas-accent) 16%, transparent) 352deg, transparent 360deg)',
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--atlas-surface-2)_38%,transparent_78%)]" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        conic sweep · 48s
      </span>
    </div>
  )
}

function FineGridBreathe() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      gsap.to('[data-grid]', {
        backgroundPosition: '18px 18px',
        opacity: 0.85,
        duration: 9,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className={frame()}>
      <div
        data-grid
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--atlas-border-strong) 0.5px, transparent 0.5px), linear-gradient(to bottom, var(--atlas-border-strong) 0.5px, transparent 0.5px)',
          backgroundSize: '18px 18px',
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_10%,var(--atlas-surface-2)_86%)]" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        18px grid · drift 9s
      </span>
    </div>
  )
}

function DiagonalHatch() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      gsap.to('[data-hatch-a]', {
        y: -14,
        duration: 7,
        ease: 'none',
        repeat: -1,
      })
      gsap.to('[data-hatch-b]', {
        y: 14,
        duration: 7,
        ease: 'none',
        repeat: -1,
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className={frame()}>
      <div
        data-hatch-a
        className="absolute inset-x-[-20%] inset-y-0 opacity-55"
        style={{
          backgroundImage:
            'repeating-linear-gradient(135deg, color-mix(in oklab, var(--atlas-border-strong) 40%, transparent) 0 1px, transparent 1px 10px)',
        }}
      />
      <div
        data-hatch-b
        className="absolute inset-x-[-20%] inset-y-0 opacity-25"
        style={{
          backgroundImage:
            'repeating-linear-gradient(135deg, color-mix(in oklab, var(--atlas-accent) 26%, transparent) 0 1px, transparent 1px 22px)',
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,transparent,var(--atlas-surface-2)_92%)]" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        cross hatch · counter drift
      </span>
    </div>
  )
}

function HorizonGradient() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      gsap.to('[data-glow]', {
        opacity: 0.75,
        scaleX: 1.08,
        duration: 11,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className={frame()}>
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, var(--atlas-bg-alt) 0%, color-mix(in oklab, var(--atlas-surface-2) 70%, var(--atlas-border-strong)) 62%, color-mix(in oklab, var(--atlas-surface-2) 40%, var(--atlas-accent)) 100%)',
        }}
      />
      <div
        data-glow
        className="absolute inset-x-6 bottom-2 h-16 origin-bottom scale-x-100 rounded-[50%] opacity-45 blur-2xl"
        style={{
          background:
            'radial-gradient(ellipse at 50% 100%, color-mix(in oklab, var(--atlas-accent) 40%, transparent), transparent 70%)',
        }}
      />
      <div className="absolute inset-x-0 bottom-[26%] h-px bg-line-strong/40" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        horizon falloff
      </span>
    </div>
  )
}

function DotDrift() {
  const tones = useTones()
  const [dots] = useState(() =>
    Array.from({ length: 26 }, (_, index) => ({
      x: (index * 37 % 100) / 100,
      y: (index * 61 % 100) / 100,
      vx: ((index % 5) - 2) * 0.00012,
      vy: (((index % 3) - 1) * 0.00009),
      size: 1 + (index % 3) * 0.5,
    })),
  )

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number): void => {
    for (const dot of dots) {
      dot.x += dot.vx
      dot.y += dot.vy
      if (dot.x < -0.02 || dot.x > 1.02) dot.vx = -dot.vx
      if (dot.y < -0.02 || dot.y > 1.02) dot.vy = -dot.vy
    }

    for (let i = 0; i < dots.length; i += 1) {
      for (let j = i + 1; j < dots.length; j += 1) {
        const from = dots[i]
        const to = dots[j]
        const distance = Math.hypot((from.x - to.x) * width, (from.y - to.y) * height)
        if (distance > 74) continue
        ctx.globalAlpha = (1 - distance / 74) * 0.26
        ctx.strokeStyle = tones.strong
        ctx.lineWidth = 0.75
        ctx.beginPath()
        ctx.moveTo(from.x * width, from.y * height)
        ctx.lineTo(to.x * width, to.y * height)
        ctx.stroke()
      }
    }

    for (const dot of dots) {
      ctx.globalAlpha = 0.6
      ctx.fillStyle = dot.size > 1.6 ? tones.muted : tones.strong
      ctx.beginPath()
      ctx.arc(dot.x * width, dot.y * height, dot.size, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  const canvasRef = useScene(draw)

  return (
    <div className={frame()}>
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        26 dots · nearest-neighbour links
      </span>
    </div>
  )
}

interface Mote {
  x: number
  y: number
  vx: number
  vy: number
}

function AvoidParticles() {
  const tones = useTones()
  const [motes] = useState<Mote[]>(() =>
    Array.from({ length: 30 }, (_, index) => ({
      x: (index * 29 % 97) / 97,
      y: (index * 53 % 89) / 89,
      vx: ((index % 4) - 1.5) * 0.00016,
      vy: (((index % 7) - 3) * 0.00009),
    })),
  )

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number): void => {
    for (const mote of motes) {
      mote.x += mote.vx
      mote.y += mote.vy
      if (mote.x < 0.01 || mote.x > 0.99) mote.vx = -mote.vx
      if (mote.y < 0.01 || mote.y > 0.99) mote.vy = -mote.vy
    }

    for (let i = 0; i < motes.length; i += 1) {
      for (let j = i + 1; j < motes.length; j += 1) {
        const a = motes[i]
        const b = motes[j]
        const dx = (a.x - b.x) * width
        const dy = (a.y - b.y) * height
        const distance = Math.hypot(dx, dy)
        const minimum = Math.min(width, height) * 0.16
        if (distance >= minimum || distance === 0) continue
        const push = ((minimum - distance) / minimum) * 0.0005
        const ux = (dx / distance) * push
        const uy = (dy / distance) * push
        a.vx += ux
        a.vy += uy
        b.vx -= ux
        b.vy -= uy
      }
    }

    for (const mote of motes) {
      const speed = Math.hypot(mote.vx, mote.vy)
      const cap = 0.0004
      if (speed > cap) {
        mote.vx = (mote.vx / speed) * cap
        mote.vy = (mote.vy / speed) * cap
      }
      ctx.globalAlpha = 0.7
      ctx.fillStyle = tones.muted
      ctx.beginPath()
      ctx.arc(mote.x * width, mote.y * height, 1.6, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  const canvasRef = useScene(draw)

  return (
    <div className={frame()}>
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        30 motes · mutual repulsion
      </span>
    </div>
  )
}

function RayBurst() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const rays = root.querySelectorAll<SVGLineElement>('[data-ray]')
      if (rays.length === 0) return
      gsap.fromTo(
        rays,
        { autoAlpha: 0, scaleY: 0.2 },
        {
          autoAlpha: 0.5,
          scaleY: 1,
          transformOrigin: '50% 100%',
          duration: 1.6,
          ease: 'sine.out',
          stagger: { each: 0.06, from: 'start' },
          repeat: -1,
          repeatDelay: 0.5,
        },
      )
    },
    { scope },
  )

  const rays = Array.from({ length: 18 }, (_, index) => index)

  return (
    <div ref={scope} className={frame()}>
      <svg viewBox="0 0 200 120" className="absolute inset-0 block size-full" preserveAspectRatio="none" aria-hidden>
        {rays.map((index) => {
          const x = 8 + index * 10.8
          const height = 26 + ((index * 13) % 5) * 14
          return (
            <line
              key={index}
              data-ray
              x1={x}
              y1={120}
              x2={x}
              y2={120 - height}
              stroke="var(--atlas-border-strong)"
              strokeWidth="0.8"
            />
          )
        })}
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center_bottom,color-mix(in oklab,var(--atlas-accent)_14%,transparent),transparent_72%)]" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        18 rays · stagger 60ms
      </span>
    </div>
  )
}

function BokehField() {
  const scope = useRef<HTMLDivElement>(null)
  const circles = [
    { size: 78, left: '6%', top: '18%', tone: 'primary' },
    { size: 44, left: '58%', top: '6%', tone: 'accent' },
    { size: 62, left: '70%', top: '48%', tone: 'primary' },
    { size: 36, left: '22%', top: '52%', tone: 'accent' },
    { size: 52, left: '42%', top: '30%', tone: 'primary' },
  ]

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-bokeh]'))
      nodes.forEach((node, index) => {
        gsap.to(node, {
          xPercent: index % 2 === 0 ? 8 : -10,
          yPercent: index % 2 === 0 ? -12 : 9,
          scale: 1.12,
          duration: 13 + index * 3,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
        })
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className={frame()}>
      {circles.map((circle, index) => (
        <span
          key={circle.size + index}
          data-bokeh
          className="absolute rounded-full blur-xl"
          style={{
            width: circle.size,
            height: circle.size,
            left: circle.left,
            top: circle.top,
            opacity: 0.16,
            background: `radial-gradient(circle at 40% 35%, color-mix(in oklab, var(--atlas-${circle.tone}) 55%, transparent), transparent 72%)`,
          }}
        />
      ))}
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        5 discs · blur-xl
      </span>
    </div>
  )
}

function contourPath(radius: number, phase: number): string {
  const steps = 72
  const points: string[] = []
  for (let index = 0; index <= steps; index += 1) {
    const angle = (index / steps) * Math.PI * 2
    const wobble =
      1 +
      0.09 * Math.sin(angle * 3 + phase) +
      0.05 * Math.sin(angle * 5 - phase * 1.7) +
      0.03 * Math.cos(angle * 8 + phase)
    const r = radius * wobble
    const x = 150 + Math.cos(angle) * r
    const y = 74 + Math.sin(angle) * r * 0.62
    points.push(`${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  return `M ${points.join(' L ')} Z`
}

const CONTOURS = [16, 26, 37, 49, 62, 76, 91, 107].map((radius, index) =>
  contourPath(radius, index * 0.8),
)

function ContourField() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      gsap.to('[data-contours]', {
        rotation: 7,
        scale: 1.04,
        svgOrigin: '150 74',
        duration: 30,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className={frame()}>
      <svg viewBox="0 0 300 148" className="absolute inset-0 block size-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <g data-contours>
          {CONTOURS.map((path, index) => (
            <path
              key={index}
              d={path}
              fill="none"
              stroke={index % 3 === 0 ? 'var(--atlas-accent)' : 'var(--atlas-border-strong)'}
              strokeWidth={index % 3 === 0 ? 0.9 : 0.7}
              opacity={index % 3 === 0 ? 0.34 : 0.3}
            />
          ))}
        </g>
      </svg>
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        8 iso-lines · SVG path
      </span>
    </div>
  )
}

function FallLines() {
  const tones = useTones()

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, elapsed: number): void => {
    const gap = 17
    const columns = Math.ceil(width / gap) + 1
    const speed = 0.13
    const length = height * 0.24

    ctx.lineWidth = 1
    for (let index = 0; index < columns; index += 1) {
      const x = index * gap
      const phase = (index * 47) % 100
      const y = ((elapsed * speed + phase * 2.6) % (height + length * 3)) - length * 1.5
      ctx.globalAlpha = 0.34
      ctx.strokeStyle = index % 5 === 0 ? tones.accent : tones.strong
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, y + length)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  const canvasRef = useScene(draw)

  return (
    <div className={frame()}>
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" />
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-surface-2 to-transparent" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        fall lines · 17px pitch
      </span>
    </div>
  )
}

function MeshLines() {
  const tones = useTones()

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, elapsed: number): void => {
    const columns = 9
    const rows = 5
    const time = elapsed * 0.0005

    ctx.lineWidth = 0.75
    ctx.strokeStyle = tones.strong

    for (let row = 0; row < rows; row += 1) {
      ctx.globalAlpha = 0.34
      ctx.beginPath()
      for (let column = 0; column <= columns; column += 1) {
        const x = (column / columns) * width
        const y =
          (row / (rows - 1)) * height +
          Math.sin(time * 1.6 + column * 0.7 + row * 0.5) * (height * 0.045)
        if (column === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }

    for (let column = 0; column <= columns; column += 1) {
      ctx.globalAlpha = 0.26
      ctx.beginPath()
      for (let row = 0; row <= rows; row += 1) {
        const y = (row / rows) * height
        const x =
          (column / columns) * width +
          Math.sin(time * 1.3 + row * 0.8 + column * 0.4) * (width * 0.022)
        if (row === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }

    ctx.globalAlpha = 0.55
    ctx.fillStyle = tones.muted
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column <= columns; column += 1) {
        const x =
          (column / columns) * width +
          Math.sin(time * 1.3 + row * 0.8 + column * 0.4) * (width * 0.022)
        const y =
          (row / (rows - 1)) * height +
          Math.sin(time * 1.6 + column * 0.7 + row * 0.5) * (height * 0.045)
        ctx.beginPath()
        ctx.arc(x, y, 1.1, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }

  const canvasRef = useScene(draw)

  return (
    <div className={frame()}>
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        9 × 5 mesh · sine drift
      </span>
    </div>
  )
}

function NoiseField() {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-surface-2">
      <div className="atlas-grain absolute inset-0 opacity-70" />
      <div className="absolute inset-0 bg-[linear-gradient(115deg,color-mix(in_oklab,var(--atlas-border-strong)_18%,transparent),transparent_58%)]" />
      <div className="absolute inset-0 border border-accent/10" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        feTurbulence · static
      </span>
    </div>
  )
}

function LightBand() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      gsap.fromTo(
        '[data-band]',
        { xPercent: -130 },
        { xPercent: 130, duration: 14, ease: 'sine.inOut', repeat: -1, yoyo: true },
      )
    },
    { scope },
  )

  return (
    <div ref={scope} className={frame()}>
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,var(--atlas-bg-alt),transparent_38%,transparent_64%,var(--atlas-bg-alt))]" />
      <div
        data-band
        className="absolute inset-y-[-20%] w-[46%] skew-x-[-14deg] blur-2xl"
        style={{
          background:
            'linear-gradient(to right, transparent, color-mix(in oklab, var(--atlas-accent) 22%, transparent) 45%, color-mix(in oklab, var(--atlas-primary) 16%, transparent) 60%, transparent)',
        }}
      />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        light band · 14s traverse
      </span>
    </div>
  )
}

function TriangleTiling() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      gsap.to('[data-tri]', {
        backgroundPositionY: '46px',
        duration: 8,
        ease: 'none',
        repeat: -1,
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className={frame()}>
      <div
        data-tri
        className="absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            'repeating-linear-gradient(60deg, var(--atlas-border-strong) 0 1px, transparent 1px 23px), repeating-linear-gradient(-60deg, var(--atlas-border-strong) 0 1px, transparent 1px 23px)',
          backgroundSize: '100% 46px',
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,color-mix(in_oklab,var(--atlas-accent)_10%,transparent),transparent_70%)]" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        triangle lattice · 46px tile
      </span>
    </div>
  )
}

function PulseRings() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const rings = root.querySelectorAll<SVGCircleElement>('[data-ring]')
      if (rings.length === 0) return
      gsap.fromTo(
        rings,
        { scale: 0.12, autoAlpha: 0 },
        {
          scale: 1,
          autoAlpha: 0.42,
          duration: 3.4,
          ease: 'power1.out',
          stagger: 0.85,
          repeat: -1,
          transformOrigin: '50% 50%',
        },
      )
    },
    { scope },
  )

  const rings = Array.from({ length: 4 }, (_, index) => index)

  return (
    <div ref={scope} className={frame()}>
      <svg viewBox="0 0 200 120" className="absolute inset-0 block size-full" preserveAspectRatio="none" aria-hidden>
        {rings.map((index) => (
          <circle
            key={index}
            data-ring
            cx="100"
            cy="60"
            r="52"
            fill="none"
            stroke={index === 0 ? 'var(--atlas-accent)' : 'var(--atlas-border-strong)'}
            strokeWidth="0.8"
            opacity="0"
          />
        ))}
      </svg>
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        ripple rings · 850ms stagger
      </span>
    </div>
  )
}

const STAR_LAYERS = [
  { count: 22, depth: 0.3, speed: 0.012 },
  { count: 16, depth: 0.6, speed: 0.03 },
  { count: 10, depth: 1, speed: 0.06 },
]

function StarfieldDepths() {
  const tones = useTones()
  const [layers] = useState(() =>
    STAR_LAYERS.map((layer, layerIndex) =>
      Array.from({ length: layer.count }, (_, index) => ({
        x: (index * (17 + layerIndex * 7) % 97) / 97,
        y: (index * (31 + layerIndex * 11) % 89) / 89,
        twinkle: 0.5 + ((index + layerIndex) % 4) * 0.14,
        depth: layer.depth,
        speed: layer.speed,
      })),
    ),
  )

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, elapsed: number): void => {
    for (const layer of layers) {
      for (const star of layer) {
        const x = star.x * width
        const y = ((star.y + (elapsed * star.speed) / 1000) % 1) * height
        const flicker = 0.55 + 0.45 * Math.sin(elapsed * 0.001 * star.twinkle * 4 + star.x * 9)
        ctx.globalAlpha = Math.min(0.9, (0.14 + star.depth * 0.5) * flicker)
        ctx.fillStyle = star.depth > 0.9 ? tones.muted : star.depth > 0.5 ? tones.strong : tones.faint
        ctx.fillRect(x, y, 0.8 + star.depth * 1.3, 0.8 + star.depth * 1.3)
      }
    }
    ctx.globalAlpha = 1
  }

  const canvasRef = useScene(draw)

  return (
    <div className={frame()}>
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" />
      <div className="absolute inset-0 bg-[linear-gradient(to_top,var(--atlas-surface-2)_2%,transparent_46%)]" />
      <span className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">
        3 depths · 48 stars
      </span>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'bg2-conic-sweep',
    name: { zh: '锥形缓扫', en: 'Slow Conic Sweep' },
    description: {
      zh: '低对比锥形渐变以 48 秒一周旋转，径向遮罩把边缘收进底色',
      en: 'A low-contrast conic gradient turns once every 48s under a radial mask',
    },
    category: 'background',
    tags: ['conic', 'gradient', 'slow'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: ConicSweep,
  },
  {
    id: 'bg2-fine-grid-breathe',
    name: { zh: '细网格呼吸', en: 'Fine Grid Breathe' },
    description: {
      zh: '18px 细线网格按一个平移周期循环，位移与透明度形成缓慢呼吸',
      en: 'An 18px hairline grid translates exactly one period while opacity breathes',
    },
    category: 'background',
    tags: ['grid', 'breath', 'seamless'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: FineGridBreathe,
  },
  {
    id: 'bg2-diagonal-hatch',
    name: { zh: '交叉斜纹场', en: 'Diagonal Hatch Field' },
    description: {
      zh: '两层 135 度重复线性渐变反向平移，间距不同避免拍频',
      en: 'Two 135 degree repeating gradients counter-drift at different pitches',
    },
    category: 'background',
    tags: ['hatch', 'gradient', 'drift'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: DiagonalHatch,
  },
  {
    id: 'bg2-horizon-gradient',
    name: { zh: '地平线渐层', en: 'Soft Horizon Gradient' },
    description: {
      zh: '底部堆叠的线性渐变加一条椭圆辉光，构成安静的地平线落差',
      en: 'Stacked linear falloff with an elliptical glow forms a quiet horizon',
    },
    category: 'background',
    tags: ['gradient', 'horizon', 'calm'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: HorizonGradient,
  },
  {
    id: 'bg2-dot-drift',
    name: { zh: '漂移点阵', en: 'Drifting Dot Constellation' },
    description: {
      zh: 'Canvas 中 26 个点慢速漂移，只给最近邻画极淡的连线',
      en: 'Twenty-six canvas dots drift slowly and only their nearest neighbours are linked',
    },
    category: 'background',
    tags: ['canvas', 'dots', 'constellation'],
    engines: ['canvas'],
    deps: [],
    demo: DotDrift,
  },
  {
    id: 'bg2-avoid-particles',
    name: { zh: '互斥粒子', en: 'Mutually Avoidant Particles' },
    description: {
      zh: '粒子进入半径内互推并限制速度上限，形成互不重叠的分布',
      en: 'Particles repel inside a radius and are speed-capped so they never overlap',
    },
    category: 'background',
    tags: ['canvas', 'physics', 'particles'],
    engines: ['canvas'],
    deps: [],
    demo: AvoidParticles,
  },
  {
    id: 'bg2-ray-burst',
    name: { zh: '射线迸发', en: 'Ray Burst From A Point' },
    description: {
      zh: 'SVG 直线从底部一点以 60ms 错峰生长并淡出后重置',
      en: 'SVG rays grow from a single point on a 60ms stagger, then fade and reset',
    },
    category: 'background',
    tags: ['svg', 'rays', 'stagger'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: RayBurst,
  },
  {
    id: 'bg2-bokeh-field',
    name: { zh: '散景圆场', en: 'Bokeh Field' },
    description: {
      zh: '五枚低透明度模糊圆盘以长周期错相漂移，模拟浅景深',
      en: 'Five low-opacity blurred discs drift on offset long cycles like shallow depth of field',
    },
    category: 'background',
    tags: ['blur', 'circles', 'drift'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: BokehField,
  },
  {
    id: 'bg2-contour-lines',
    name: { zh: '等高线场', en: 'Topographic Contours' },
    description: {
      zh: 'SVG 路径按正弦叠加扰动生成八条闭合等值线，整体缓慢摆动',
      en: 'Eight closed iso-lines built from summed sine perturbations drift as one group',
    },
    category: 'background',
    tags: ['svg', 'contour', 'path'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: ContourField,
  },
  {
    id: 'bg2-fall-lines',
    name: { zh: '下落细线', en: 'Fall Lines Field' },
    description: {
      zh: '17px 等距的细线在 Canvas 中按列错相匀速下落并循环回绕',
      en: 'Seventeen-pixel fall lines wrap on a per-column phase offset at constant speed',
    },
    category: 'background',
    tags: ['canvas', 'lines', 'loop'],
    engines: ['canvas'],
    deps: [],
    demo: FallLines,
  },
  {
    id: 'bg2-mesh-lines',
    name: { zh: '浮动网格线', en: 'Floating Mesh Of Lines' },
    description: {
      zh: '9×5 交点网格每帧按正弦偏移，横向与纵向细线轻微起伏',
      en: 'A 9 by 5 lattice offsets every vertex by sine so the mesh breathes on both axes',
    },
    category: 'background',
    tags: ['canvas', 'mesh', 'sine'],
    engines: ['canvas'],
    deps: [],
    demo: MeshLines,
  },
  {
    id: 'bg2-noise-field',
    name: { zh: '静态噪点场', en: 'Static Noise Field' },
    description: {
      zh: 'feTurbulence 颗粒层保持静止，只靠一层斜向渐变提供纵深',
      en: 'A static feTurbulence grain field gains depth only from one angled gradient',
    },
    category: 'background',
    tags: ['grain', 'noise', 'static'],
    engines: ['css'],
    deps: [],
    demo: NoiseField,
  },
  {
    id: 'bg2-light-band',
    name: { zh: '缓慢光带', en: 'Slow Moving Light Band' },
    description: {
      zh: '一道倾斜的模糊光带在 14 秒内往返穿过画面，上下用遮罩收边',
      en: 'A skewed blurred band crosses the frame in 14s with masked top and bottom edges',
    },
    category: 'background',
    tags: ['gradient', 'band', 'mask'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: LightBand,
  },
  {
    id: 'bg2-triangle-tiling',
    name: { zh: '三角平铺', en: 'Triangle Lattice' },
    description: {
      zh: '两组 60 度重复渐变叠成三角网格，按一个平铺周期滚动',
      en: 'Two 60 degree repeating gradients form a triangle lattice scrolling one tile',
    },
    category: 'background',
    tags: ['tile', 'gradient', 'seamless'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: TriangleTiling,
  },
  {
    id: 'bg2-pulse-rings',
    name: { zh: '涟漪圆环', en: 'Expanding Ripple Rings' },
    description: {
      zh: '四个同心圆按 850ms 错峰放大并淡出，末端透明度归零循环无缝',
      en: 'Four concentric rings expand and fade on an 850ms stagger for a seamless loop',
    },
    category: 'background',
    tags: ['svg', 'rings', 'stagger'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: PulseRings,
  },
  {
    id: 'bg2-starfield-depths',
    name: { zh: '三层星场', en: 'Three Depth Starfield' },
    description: {
      zh: '三层星点各按深度比例下落并独立闪烁，亮度与尺寸随深度衰减',
      en: 'Three star layers fall at depth-scaled speeds with independent twinkle and fade',
    },
    category: 'background',
    tags: ['canvas', 'stars', 'depth'],
    engines: ['canvas'],
    deps: [],
    demo: StarfieldDepths,
  },
]

export default entries