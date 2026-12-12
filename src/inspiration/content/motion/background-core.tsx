import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { EntryDraft } from '@/lib/registry/types'
import { withAlpha } from '@/lib/color'

gsap.registerPlugin(useGSAP)

type SceneDraw = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
) => void

interface Palette {
  primary: string
  accent: string
  fg: string
  line: string
}

function alphaColor(color: string, alpha: number): string {
  const value = color.trim()
  if (value.startsWith('#')) return withAlpha(value, alpha)
  if (value.length === 0) return value
  return `${value.slice(0, -1)} / ${alpha})`
}

function usePalette(): Palette {
  const [palette] = useState<Palette>(() => {
    const style = getComputedStyle(document.documentElement)
    return {
      primary: style.getPropertyValue('--atlas-primary').trim(),
      accent: style.getPropertyValue('--atlas-accent').trim(),
      fg: style.getPropertyValue('--atlas-fg').trim(),
      line: style.getPropertyValue('--atlas-border-strong').trim(),
    }
  })
  return palette
}

function useCanvasScene(draw: SceneDraw, downscale = 1) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const saved = useRef(draw)
  saved.current = draw

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const ratio = Math.min(window.devicePixelRatio || 1, 2) * downscale
    let frame = 0
    let width = 1
    let height = 1

    const resize = (): void => {
      const rect = canvas.getBoundingClientRect()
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
  }, [downscale])

  return canvasRef
}

function blobStyle(token: string): CSSProperties {
  return {
    background: `radial-gradient(circle at 50% 50%, color-mix(in oklab, var(${token}) 62%, transparent), transparent 70%)`,
  }
}

function DriftingBlobs() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const blobs = Array.from(root.querySelectorAll<HTMLElement>('[data-blob]'))
    blobs.forEach((blob, index) => {
      gsap.to(blob, {
        xPercent: index === 1 ? -24 : 26,
        yPercent: index === 1 ? 22 : -18,
        scale: index === 1 ? 1.3 : 0.88,
        duration: 14 + index * 5,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      })
    })
  }, { scope })

  return (
    <div
      ref={scope}
      className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt"
    >
      <div data-blob className="absolute left-[6%] top-[8%] size-36 blur-3xl" style={blobStyle('--atlas-primary')} />
      <div data-blob className="absolute bottom-[4%] right-[4%] size-40 blur-3xl" style={blobStyle('--atlas-accent')} />
      <div data-blob className="absolute left-[38%] top-[42%] size-24 blur-2xl" style={blobStyle('--atlas-info')} />
      <div className="absolute inset-0 grid place-items-center">
        <p className="rounded-pill border border-line bg-bg/70 px-3 py-1 text-[11px] tracking-wide text-muted">
          Ambient
        </p>
      </div>
    </div>
  )
}

function DotGridBreathe() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const dots = root.querySelector<HTMLElement>('[data-dots]')
    const glow = root.querySelector<HTMLElement>('[data-glow]')
    if (!dots || !glow) return
    gsap.to(dots, {
      backgroundSize: '34px 34px',
      opacity: 0.9,
      duration: 7,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    })
    gsap.to(glow, {
      scale: 1.18,
      opacity: 0.5,
      duration: 7,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    })
  }, { scope })

  return (
    <div
      ref={scope}
      className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt"
    >
      <div
        data-dots
        className="atlas-dots-bg absolute inset-0 opacity-70"
        style={{ backgroundSize: '22px 22px' }}
      />
      <div
        data-glow
        className="absolute left-1/2 top-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={blobStyle('--atlas-primary')}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_18%,var(--atlas-bg-alt)_92%)]" />
      <div className="absolute inset-0 grid place-items-center">
        <span className="font-mono text-[11px] text-subtle">grid 22 → 34</span>
      </div>
    </div>
  )
}

function GridFloor() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const floor = root.querySelector<HTMLElement>('[data-floor]')
    if (!floor) return
    gsap.fromTo(
      floor,
      { backgroundPositionY: '0px' },
      {
        backgroundPositionY: '30px',
        duration: 1.6,
        ease: 'none',
        repeat: -1,
      },
    )
  }, { scope })

  return (
    <div
      ref={scope}
      className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt"
      style={{ perspective: '420px' }}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: 'linear-gradient(to bottom, transparent 52%, color-mix(in oklab, var(--atlas-primary) 26%, transparent) 100%)',
        }}
      />
      <div
        data-floor
        className="absolute inset-x-[-40%] top-[54%] h-[70%] origin-top opacity-80"
        style={{
          transform: 'rotateX(74deg)',
          backgroundImage:
            'linear-gradient(to right, var(--atlas-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--atlas-grid) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
          maskImage: 'linear-gradient(to bottom, black, transparent 82%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 82%)',
        }}
      />
      <div className="absolute inset-x-0 top-[53%] h-px bg-line-strong/60" />
    </div>
  )
}

function Constellation() {
  const palette = usePalette()
  const [dots] = useState(() => {
    const list: { x: number; y: number; vx: number; vy: number }[] = []
    for (let index = 0; index < 40; index += 1) {
      list.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.0022,
        vy: (Math.random() - 0.5) * 0.0022,
      })
    }
    return list
  })

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number): void => {
    for (const dot of dots) {
      dot.x += dot.vx
      dot.y += dot.vy
      if (dot.x < -0.06 || dot.x > 1.06) dot.vx = -dot.vx
      if (dot.y < -0.06 || dot.y > 1.06) dot.vy = -dot.vy
    }

    const reach = Math.min(width, height) * 0.3
    ctx.lineWidth = 1
    ctx.strokeStyle = palette.line
    for (let i = 0; i < dots.length; i += 1) {
      for (let j = i + 1; j < dots.length; j += 1) {
        const from = dots[i]
        const to = dots[j]
        const dx = (from.x - to.x) * width
        const dy = (from.y - to.y) * height
        const distance = Math.hypot(dx, dy)
        if (distance > reach) continue
        ctx.globalAlpha = (1 - distance / reach) * 0.42
        ctx.beginPath()
        ctx.moveTo(from.x * width, from.y * height)
        ctx.lineTo(to.x * width, to.y * height)
        ctx.stroke()
      }
    }

    ctx.fillStyle = palette.fg
    for (const dot of dots) {
      ctx.globalAlpha = 0.72
      ctx.beginPath()
      ctx.arc(dot.x * width, dot.y * height, 1.5, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  const canvasRef = useCanvasScene(draw)

  return (
    <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" />
      <div className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">40 particles</div>
    </div>
  )
}

function GrainDrift() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const grain = root.querySelector<HTMLElement>('[data-grain]')
    const light = root.querySelector<HTMLElement>('[data-light]')
    if (!grain || !light) return
    gsap
      .timeline({ repeat: -1, yoyo: true })
      .to(grain, { x: 15, duration: 0.12, ease: 'none' })
      .to(grain, { y: -11, duration: 0.12, ease: 'none' })
      .to(grain, { x: -15, duration: 0.12, ease: 'none' })
      .to(grain, { y: 11, duration: 0.12, ease: 'none' })
    gsap.to(light, {
      xPercent: -8,
      yPercent: 6,
      duration: 9,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    })
  }, { scope })

  return (
    <div
      ref={scope}
      className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt"
    >
      <div data-grain className="atlas-grain absolute -inset-8 opacity-90" />
      <div data-light className="absolute -left-6 top-2 size-44 blur-3xl" style={blobStyle('--atlas-accent')} />
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
      <div className="absolute inset-0 grid place-items-center">
        <p className="text-[12px] font-medium text-fg">Film grain drift</p>
      </div>
    </div>
  )
}

function ConicRotation() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const wheel = root.querySelector<HTMLElement>('[data-wheel]')
    if (!wheel) return
    gsap.to(wheel, {
      rotation: 360,
      duration: 34,
      ease: 'none',
      repeat: -1,
    })
    gsap.to(wheel, {
      scale: 1.08,
      duration: 9,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    })
  }, { scope })

  return (
    <div
      ref={scope}
      className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt"
    >
      <div
        data-wheel
        className="absolute left-1/2 top-1/2 aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2 opacity-40 blur-xl"
        style={{
          background:
            'conic-gradient(from 0deg at 50% 50%, var(--atlas-primary), var(--atlas-accent), var(--atlas-bg-alt), var(--atlas-info), var(--atlas-primary))',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-bg-alt/40 via-transparent to-bg-alt/80" />
    </div>
  )
}

function AuroraRibbons() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const ribbons = Array.from(root.querySelectorAll<HTMLElement>('[data-ribbon]'))
    ribbons.forEach((ribbon, index) => {
      gsap.to(ribbon, {
        xPercent: index % 2 === 0 ? 32 : -28,
        skewX: index === 1 ? -18 : 14,
        scaleY: index === 1 ? 0.78 : 1.18,
        duration: 11 + index * 4,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      })
    })
  }, { scope })

  return (
    <div
      ref={scope}
      className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt"
    >
      <div data-ribbon className="absolute -left-10 top-[14%] h-16 w-[130%] rotate-[-8deg] blur-2xl" style={blobStyle('--atlas-primary')} />
      <div data-ribbon className="absolute -right-10 top-[40%] h-12 w-[120%] rotate-[6deg] blur-2xl" style={blobStyle('--atlas-accent')} />
      <div data-ribbon className="absolute -left-6 bottom-[8%] h-10 w-[110%] rotate-[-4deg] blur-xl" style={blobStyle('--atlas-info')} />
      <div className="absolute inset-0 bg-gradient-to-t from-bg-alt via-transparent to-bg-alt/60" />
    </div>
  )
}

function Starfield() {
  const palette = usePalette()
  const [stars] = useState(() => {
    const list: { x: number; y: number; depth: number }[] = []
    for (let index = 0; index < 72; index += 1) {
      list.push({ x: Math.random(), y: Math.random(), depth: 0.2 + Math.random() * 0.8 })
    }
    return list
  })

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, elapsed: number): void => {
    const glow = ctx.createRadialGradient(
      width * 0.72,
      height * 0.24,
      0,
      width * 0.72,
      height * 0.24,
      Math.max(width, height) * 0.7,
    )
    glow.addColorStop(0, alphaColor(palette.primary, 0.16))
    glow.addColorStop(1, alphaColor(palette.primary, 0))
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, width, height)

    for (const star of stars) {
      const y = (star.y + elapsed * 0.00006 * star.depth) % 1
      const size = 0.7 + star.depth * 1.5
      ctx.globalAlpha = 0.18 + star.depth * 0.7
      ctx.fillStyle = star.depth > 0.62 ? palette.primary : palette.line
      ctx.fillRect(star.x * width, y * height, size, size)
    }
    ctx.globalAlpha = 1
  }

  const canvasRef = useCanvasScene(draw)

  return (
    <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" />
      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-bg-alt to-transparent" />
    </div>
  )
}

function DiagonalStripes() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const stripes = root.querySelector<HTMLElement>('[data-stripes]')
    if (!stripes) return
    gsap.fromTo(
      stripes,
      { x: 0 },
      { x: 20, duration: 2.6, ease: 'none', repeat: -1 },
    )
  }, { scope })

  return (
    <div
      ref={scope}
      className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt"
    >
      <div
        data-stripes
        className="absolute -left-[100%] top-0 h-full w-[300%]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(45deg, var(--atlas-grid) 0 1.5px, transparent 1.5px 14.142px)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-tr from-primary/12 via-transparent to-accent/12" />
    </div>
  )
}

function LightRays() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const rays = root.querySelector<HTMLElement>('[data-rays]')
    if (!rays) return
    gsap.to(rays, {
      rotation: 26,
      duration: 22,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    })
    gsap.to(rays, {
      autoAlpha: 0.55,
      duration: 6,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    })
  }, { scope })

  return (
    <div
      ref={scope}
      className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt"
    >
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          maskImage: 'radial-gradient(ellipse at 50% 0%, black 4%, transparent 68%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 0%, black 4%, transparent 68%)',
        }}
      >
        <div
          data-rays
          className="absolute inset-[-30%] blur-md"
          style={{
            background:
              'conic-gradient(from 190deg at 50% -10%, transparent 0deg, color-mix(in oklab, var(--atlas-primary) 42%, transparent) 10deg, transparent 24deg, transparent 46deg, color-mix(in oklab, var(--atlas-accent) 34%, transparent) 58deg, transparent 74deg)',
          }}
        />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-bg-alt to-transparent" />
    </div>
  )
}

function LiquidMesh() {
  const palette = usePalette()

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, elapsed: number): void => {
    const time = elapsed * 0.00022
    ctx.globalCompositeOperation = 'lighter'
    for (let index = 0; index < 5; index += 1) {
      const phase = time * (1 + index * 0.22) + index * 1.7
      const cx = width * (0.5 + 0.36 * Math.cos(phase))
      const cy = height * (0.5 + 0.32 * Math.sin(phase * 0.86 + index))
      const radius = Math.max(width, height) * (0.3 + 0.07 * Math.sin(phase * 1.4))
      const base = index % 2 === 0 ? palette.primary : palette.accent
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
      gradient.addColorStop(0, alphaColor(base, 0.5))
      gradient.addColorStop(0.55, alphaColor(base, 0.16))
      gradient.addColorStop(1, alphaColor(base, 0))
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, width, height)
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  const canvasRef = useCanvasScene(draw, 1 / 12)

  return (
    <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg-alt/70 via-transparent to-bg-alt/40" />
      <div className="absolute bottom-2 left-3 font-mono text-[10px] text-subtle">1/12 res</div>
    </div>
  )
}

const HEX_POINTS = '0,-13 11.26,-6.5 11.26,6.5 0,13 -11.26,6.5 -11.26,-6.5'

function HexPulse() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const cells = root.querySelectorAll<SVGPolygonElement>('[data-hex]')
    if (cells.length === 0) return
    gsap.fromTo(
      cells,
      { autoAlpha: 0.16, scale: 0.82 },
      {
        autoAlpha: 1,
        scale: 1,
        duration: 1.7,
        ease: 'sine.inOut',
        repeat: -1,
        stagger: 0.32,
        repeatDelay: 0.35,
      },
    )
  }, { scope })

  return (
    <div
      ref={scope}
      className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt"
    >
      <svg viewBox="0 0 120 104" className="absolute inset-0 block size-full" aria-hidden="true">
        <defs>
          <pattern
            id="bg-hex-pattern"
            width="22.52"
            height="39"
            patternUnits="userSpaceOnUse"
          >
            <polygon points={HEX_POINTS} x="11.26" y="13" fill="none" stroke="var(--atlas-border)" strokeWidth="1" />
            <polygon points={HEX_POINTS} x="0" y="32.5" fill="none" stroke="var(--atlas-border)" strokeWidth="1" />
            <polygon points={HEX_POINTS} x="22.52" y="32.5" fill="none" stroke="var(--atlas-border)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bg-hex-pattern)" />
        <g transform="translate(60 52)">
          <polygon data-hex points={HEX_POINTS} fill="none" stroke="var(--atlas-primary)" strokeWidth="1.4" />
        </g>
        <g transform="translate(60 52) scale(1.55)">
          <polygon data-hex points={HEX_POINTS} fill="none" stroke="var(--atlas-accent)" strokeWidth="1.2" />
        </g>
        <g transform="translate(60 52) scale(2.25)">
          <polygon data-hex points={HEX_POINTS} fill="none" stroke="var(--atlas-border-strong)" strokeWidth="1" />
        </g>
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_10%,var(--atlas-bg-alt)_88%)]" />
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'bg-drift-blobs',
    name: { zh: '漂浮渐变色块', en: 'Drifting Gradient Blobs' },
    description: { zh: '三团高斯模糊径向渐变以 sine.inOut 长周期往复漂移', en: 'Three blurred radial gradients drift on long sine.inOut cycles' },
    category: 'background',
    tags: ['gradient', 'blur', 'loop'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: DriftingBlobs,
  },
  {
    id: 'bg-dot-grid-breathe',
    name: { zh: '呼吸点阵', en: 'Breathing Dot Grid' },
    description: { zh: '点阵背景的 background-size 与遮罩辉光同步缩放形成呼吸感', en: 'Dot grid background-size and a masked glow scale together to breathe' },
    category: 'background',
    tags: ['grid', 'breath', 'mask'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: DotGridBreathe,
  },
  {
    id: 'bg-grid-floor',
    name: { zh: '透视网格地面', en: 'Perspective Grid Floor' },
    description: { zh: 'rotateX 压平的网格平面用 background-position 无限滚动', en: 'A rotateX flattened grid plane scrolls forever via background-position' },
    category: 'background',
    tags: ['perspective', 'grid', 'scroll'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: GridFloor,
  },
  {
    id: 'bg-constellation',
    name: { zh: '粒子星座连线', en: 'Particle Constellation' },
    description: { zh: 'Canvas 中 40 个粒子反弹漂移，距离内的两点绘制连线', en: 'Forty canvas particles drift and bounce, linking pairs within reach' },
    category: 'background',
    tags: ['canvas', 'particles', 'lines'],
    engines: ['canvas'],
    deps: [],
    demo: Constellation,
  },
  {
    id: 'bg-grain-drift',
    name: { zh: '颗粒漂移', en: 'Grain Drift' },
    description: { zh: 'feTurbulence 噪点层用 steps 缓动跳格位移模拟胶片颗粒抖动', en: 'A feTurbulence grain layer jitters with a steps easing' },
    category: 'background',
    tags: ['grain', 'noise', 'texture'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: GrainDrift,
  },
  {
    id: 'bg-conic-rotate',
    name: { zh: '锥形渐变旋转', en: 'Conic Gradient Rotation' },
    description: { zh: 'conic-gradient 色盘线性匀速旋转并做缓慢呼吸缩放', en: 'A conic-gradient wheel rotates linearly while breathing in scale' },
    category: 'background',
    tags: ['gradient', 'rotate', 'loop'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: ConicRotation,
  },
  {
    id: 'bg-aurora-ribbons',
    name: { zh: '极光飘带', en: 'Aurora Ribbons' },
    description: { zh: '多层倾斜模糊条带以不同周期位移与 skewX 交错摆动', en: 'Layered tilted blurred ribbons sway on offset periods' },
    category: 'background',
    tags: ['gradient', 'skew', 'layer'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: AuroraRibbons,
  },
  {
    id: 'bg-starfield-parallax',
    name: { zh: '视差星空', en: 'Starfield Parallax' },
    description: { zh: '三层深度的星点按深度比例漂移，亮度与尺寸随深度衰减', en: 'Stars drift at depth-scaled speeds with depth-faded size and alpha' },
    category: 'background',
    tags: ['canvas', 'parallax', 'depth'],
    engines: ['canvas'],
    deps: [],
    demo: Starfield,
  },
  {
    id: 'bg-diagonal-stripes',
    name: { zh: '斜纹流动', en: 'Flowing Diagonal Stripes' },
    description: { zh: 'repeating-linear-gradient 条带整体平移一个周期实现无缝流动', en: 'A repeating linear gradient translates exactly one period for a seamless flow' },
    category: 'background',
    tags: ['gradient', 'stripes', 'loop'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: DiagonalStripes,
  },
  {
    id: 'bg-light-rays',
    name: { zh: '柔和光束', en: 'Soft Light Rays' },
    description: { zh: '锥形渐变加径向遮罩做丁达尔光束，缓慢旋转与呼吸', en: 'A conic gradient under a radial mask drifts like soft Tyndall rays' },
    category: 'background',
    tags: ['gradient', 'mask', 'rotate'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: LightRays,
  },
  {
    id: 'bg-liquid-mesh',
    name: { zh: '流体渐变网格', en: 'Liquid Gradient Mesh' },
    description: { zh: '1/12 分辨率画布用 lighter 叠加径向渐变再由 CSS 拉伸放大', en: 'A 1/12 resolution canvas stacks radial gradients with lighter and upscales in CSS' },
    category: 'background',
    tags: ['canvas', 'gradient', 'low-res'],
    engines: ['canvas'],
    deps: [],
    demo: LiquidMesh,
  },
  {
    id: 'bg-hex-pulse',
    name: { zh: '六边形脉冲', en: 'Hex Grid Pulse' },
    description: { zh: 'pattern 平铺的六边形网格加中心同心六边形的错峰脉冲', en: 'A tiled hex pattern with concentric hexes pulsing on a stagger' },
    category: 'background',
    tags: ['svg', 'hex', 'stagger'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: HexPulse,
  },
]

export default entries
