import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { CSSProperties } from 'react'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(useGSAP)

const FACES = ['translateZ(38px)', 'rotateY(180deg) translateZ(38px)', 'rotateY(90deg) translateZ(38px)', 'rotateY(-90deg) translateZ(38px)', 'rotateX(90deg) translateZ(38px)', 'rotateX(-90deg) translateZ(38px)']

function CardFan() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-card]'))
    if (cards.length === 0) return
    const centre = (cards.length - 1) / 2

    const fan = cards.map((card, index) => {
      const offset = index - centre
      gsap.set(card, {
        rotationY: offset * 16,
        rotationX: Math.abs(offset) * -5,
        x: offset * 26,
        z: -Math.abs(offset) * 18,
        transformOrigin: '50% 130%',
      })
      return {
        index,
        rotate: gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3.out' }),
        depth: gsap.quickTo(card, 'z', { duration: 0.5, ease: 'power3.out' }),
      }
    })

    const open = (): void => {
      fan.forEach((item) => {
        const offset = item.index - centre
        item.rotate(offset * 9)
        item.depth(item.index === Math.round(centre) ? 44 : -Math.abs(offset) * 14)
      })
    }
    const close = (): void => {
      fan.forEach((item) => {
        const offset = item.index - centre
        item.rotate(offset * 16)
        item.depth(-Math.abs(offset) * 18)
      })
    }

    root.addEventListener('pointerenter', open)
    root.addEventListener('pointerleave', close)
    return () => {
      root.removeEventListener('pointerenter', open)
      root.removeEventListener('pointerleave', close)
    }
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full cursor-pointer overflow-hidden rounded-md border border-line bg-bg-alt">
        <div
          className="absolute inset-0 grid place-items-center"
          style={{ perspective: '760px', transformStyle: 'preserve-3d' }}
        >
          {[0, 1, 2, 3, 4].map((index) => (
            <div
              key={index}
              data-card
              className="absolute inset-0 m-auto h-[74px] w-14 rounded-md border border-line-strong bg-gradient-to-b from-surface-2 to-surface shadow-md"
            >
              <span className="absolute left-2 top-2 font-mono text-[9px] text-subtle">{index + 1}</span>
              <span className="absolute inset-x-2 bottom-2 h-1 rounded-pill bg-primary/50" />
            </div>
          ))}
        </div>
        <p className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">hover to fan</p>
      </div>
    </div>
  )
}

function RotatingCube() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const cube = root.querySelector('[data-cube]')
    if (!cube) return
    gsap.to(cube, {
      rotationX: 360,
      rotationY: 360,
      duration: 14,
      ease: 'none',
      repeat: -1,
    })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <div className="absolute inset-0 grid place-items-center" style={{ perspective: '640px' }}>
          <div
            data-cube
            className="relative size-[76px]"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {FACES.map((face, index) => (
              <div
                key={face}
                className={
                  index === 0
                    ? 'absolute inset-0 grid place-items-center rounded-md border border-line-strong bg-primary-soft'
                    : 'absolute inset-0 rounded-md border border-line-strong bg-surface-2/90 shadow-xs'
                }
                style={{ transform: face }}
              >
                {index === 0 ? (
                  <span className="font-mono text-[9px] tracking-widest text-primary">FRONT</span>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <p className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">6 faces</p>
      </div>
    </div>
  )
}

function LayerParallax() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    (_context, contextSafe) => {
      const root = scope.current
      if (!root || typeof contextSafe !== 'function') return
      const layers = Array.from(root.querySelectorAll<HTMLElement>('[data-depth]'))
      if (layers.length === 0) return

      const reset = contextSafe(() => {
        layers.forEach((layer) => {
          gsap.to(layer, {
            x: 0,
            y: 0,
            duration: 0.6,
            ease: 'power3.out',
          })
        })
      })

      const move = contextSafe((event: PointerEvent): void => {
        const rect = root.getBoundingClientRect()
        const x = (event.clientX - rect.left) / rect.width - 0.5
        const y = (event.clientY - rect.top) / rect.height - 0.5
        layers.forEach((layer) => {
          const depth = Number(layer.dataset.depth ?? '1')
          gsap.to(layer, {
            x: -x * depth * 26,
            y: -y * depth * 16,
            duration: 0.5,
            ease: 'power2.out',
            overwrite: 'auto',
          })
        })
      })

      root.addEventListener('pointermove', move)
      root.addEventListener('pointerleave', reset)
      return () => {
        root.removeEventListener('pointermove', move)
        root.removeEventListener('pointerleave', reset)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full cursor-pointer overflow-hidden rounded-md border border-line bg-bg-alt">
        <div
          data-depth="0.4"
          className="absolute left-[8%] top-[12%] size-20 rounded-full blur-2xl"
          style={{ background: 'radial-gradient(circle, var(--atlas-primary), transparent 70%)', opacity: 0.5 }}
        />
        <div
          data-depth="1"
          className="absolute right-[6%] top-[32%] h-12 w-[38%] rounded-lg border border-line bg-surface-2 shadow-sm"
        />
        <div
          data-depth="1.8"
          className="absolute bottom-[22%] left-[16%] h-[52px] w-[34%] rounded-lg border border-line-strong bg-surface shadow-lg"
        />
        <div
          data-depth="2.6"
          className="absolute bottom-[14%] right-[14%] size-8 rounded-md bg-primary"
        />
        <p className="absolute bottom-2.5 left-3 z-10 font-mono text-[10px] text-subtle">
          4 depth layers
        </p>
      </div>
    </div>
  )
}

function TiltCard() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    (_context, contextSafe) => {
      const root = scope.current
      if (!root || typeof contextSafe !== 'function') return
      const card = root.querySelector<HTMLElement>('[data-tilt]')
      const glare = root.querySelector<HTMLElement>('[data-glare]')
      if (!card || !glare) return
      const rotateX = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3.out' })
      const rotateY = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3.out' })

      const reset = contextSafe(() => {
        rotateX(0)
        rotateY(0)
        gsap.to(glare, { opacity: 0, duration: 0.4, ease: 'power2.out' })
      })

      const move = contextSafe((event: PointerEvent): void => {
        const rect = root.getBoundingClientRect()
        const px = (event.clientX - rect.left) / rect.width - 0.5
        const py = (event.clientY - rect.top) / rect.height - 0.5
        rotateY(px * 16)
        rotateX(-py * 14)
        gsap.to(glare, {
          xPercent: px * 120,
          yPercent: py * 120,
          opacity: 0.7,
          duration: 0.4,
          ease: 'power2.out',
        })
      })

      root.addEventListener('pointermove', move)
      root.addEventListener('pointerleave', reset)
      return () => {
        root.removeEventListener('pointermove', move)
        root.removeEventListener('pointerleave', reset)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <div className="absolute inset-0 grid place-items-center" style={{ perspective: '800px' }}>
          <div
            data-tilt
            className="relative h-[100px] w-[64%] max-w-[220px] cursor-pointer rounded-lg border border-line-strong bg-gradient-to-br from-surface-2 to-surface p-3 shadow-lg"
          >
            <div className="h-2.5 w-16 rounded-pill bg-primary" />
            <div className="mt-2 space-y-1.5">
              <div className="h-1.5 w-full rounded-pill bg-line" />
              <div className="h-1.5 w-4/5 rounded-pill bg-line" />
              <div className="h-1.5 w-3/5 rounded-pill bg-line" />
            </div>
            <div
              data-glare
              className="pointer-events-none absolute inset-0 rounded-lg opacity-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, color-mix(in oklab, var(--atlas-primary) 55%, transparent), transparent 62%)',
              }}
            />
          </div>
        </div>
        <p className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">follow cursor</p>
      </div>
    </div>
  )
}

function IsoLayers() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const plates = Array.from(root.querySelectorAll<HTMLElement>('[data-plate]'))
    if (plates.length === 0) return
    plates.forEach((plate, index) => {
      gsap.set(plate, { x: index * -7, y: index * -7 })
    })
    gsap.from(plates, {
      y: 34,
      opacity: 0,
      duration: 0.7,
      ease: 'power3.out',
      stagger: 0.12,
    })
    gsap.to(plates, {
      y: -10,
      duration: 3.2,
      delay: 1.2,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
      stagger: 0.12,
    })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <div
          className="absolute inset-0 grid place-items-center"
          style={{ perspective: '900px', transform: 'rotateX(58deg) rotateZ(-45deg)' }}
        >
          {[0, 1, 2].map((layer) => (
            <div
              key={layer}
              data-plate
              className={
                layer === 2
                  ? 'absolute inset-0 m-auto size-[84px] rounded-md border border-line-strong bg-primary/85 shadow-md'
                  : 'absolute inset-0 m-auto size-[84px] rounded-md border border-line bg-surface-2/90 shadow-sm'
              }
            />
          ))}
        </div>
        <p className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">rotateX 58 / rotateZ -45</p>
      </div>
    </div>
  )
}

function GridFloor3D() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const grid = root.querySelector<HTMLElement>('[data-3d-grid]')
    if (!grid) return
    gsap.fromTo(
      grid,
      { backgroundPositionY: '0px' },
      { backgroundPositionY: '34px', duration: 1.4, ease: 'none', repeat: -1 },
    )
    gsap.fromTo(grid, { opacity: 0.55 }, { opacity: 0.9, duration: 1.4, ease: 'sine.inOut', repeat: -1, yoyo: true })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-bg-alt">
        <div
          className="absolute inset-x-0 bottom-0 top-[46%] origin-bottom"
          style={{ transform: 'rotateX(70deg)', perspective: '520px', perspectiveOrigin: '50% 0%' }}
        >
          <div
            data-3d-grid
            className="absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(to right, var(--atlas-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--atlas-grid) 1px, transparent 1px)',
              backgroundSize: '34px 34px',
              maskImage: 'linear-gradient(to bottom, black 6%, transparent 88%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 6%, transparent 88%)',
            }}
          />
        </div>
        <div className="absolute inset-x-0 top-[46%] h-px bg-line-strong/70" />
        <div
          className="absolute left-1/2 top-[24%]"
          style={{ transform: 'translateX(-50%)', perspective: '260px' }}
        >
          <div
            className="size-14 rounded-md border border-line-strong bg-primary/80 shadow-glow"
            style={{ transform: 'rotateX(56deg)' }}
          />
        </div>
      </div>
    </div>
  )
}

function TextParallax() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    (_context, contextSafe) => {
      const root = scope.current
      if (!root || typeof contextSafe !== 'function') return
      const layers = Array.from(root.querySelectorAll<HTMLElement>('[data-text-depth]'))
      if (layers.length === 0) return

      const reset = contextSafe(() => {
        layers.forEach((layer) => {
          gsap.to(layer, { x: 0, duration: 0.6, ease: 'power3.out' })
        })
      })

      const move = contextSafe((event: PointerEvent): void => {
        const rect = root.getBoundingClientRect()
        const px = (event.clientX - rect.left) / rect.width - 0.5
        layers.forEach((layer) => {
          const depth = Number(layer.dataset.textDepth ?? '1')
          gsap.to(layer, {
            x: px * depth * 34,
            duration: 0.5,
            ease: 'power2.out',
            overwrite: 'auto',
          })
        })
      })

      root.addEventListener('pointermove', move)
      root.addEventListener('pointerleave', reset)
      return () => {
        root.removeEventListener('pointermove', move)
        root.removeEventListener('pointerleave', reset)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full cursor-pointer overflow-hidden rounded-md border border-line bg-bg-alt">
        <div className="absolute inset-0 grid place-items-center">
          <div data-text-depth="0.4" className="absolute font-display text-[38px] font-bold leading-none text-fg/12">
            LAYER
          </div>
          <div data-text-depth="0.9" className="absolute font-display text-[30px] font-semibold leading-none text-fg/25">
            LAYER
          </div>
          <div data-text-depth="1.6" className="absolute font-display text-[22px] font-semibold leading-none text-primary/70">
            LAYER
          </div>
          <div data-text-depth="2.4" className="absolute font-display text-[14px] font-medium leading-none tracking-[0.3em] text-muted">
            DEPTH
          </div>
        </div>
        <p className="absolute bottom-2.5 left-3 font-mono text-[10px] text-subtle">4 text planes</p>
      </div>
    </div>
  )
}

function GlassHighlight() {
  const scope = useRef<HTMLDivElement>(null)
  const shell = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = shell.current
    if (!root) return
    const panel = root.querySelector<HTMLElement>('[data-glass]')
    if (!panel) return

    const reset = (): void => {
      panel.style.setProperty('--x', '50%')
      panel.style.setProperty('--y', '50%')
      panel.style.setProperty('--strength', '0')
    }

    const move = (event: PointerEvent): void => {
      const rect = panel.getBoundingClientRect()
      panel.style.setProperty('--x', `${event.clientX - rect.left}px`)
      panel.style.setProperty('--y', `${event.clientY - rect.top}px`)
      panel.style.setProperty('--strength', '1')
    }

    reset()
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', reset)
    return () => {
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', reset)
    }
  }, { scope: shell })

  const glassStyle: CSSProperties = {
    backgroundImage:
      'radial-gradient(180px circle at var(--x, 50%) var(--y, 50%), color-mix(in oklab, var(--atlas-primary) calc(var(--strength, 0) * 34%), transparent), transparent 70%)',
  }

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <div
        ref={shell}
        className="relative h-full w-full cursor-pointer overflow-hidden rounded-md border border-line bg-bg-alt"
      >
        <div className="atlas-dots-bg absolute inset-0 opacity-60" />
        <div
          data-glass
          className="atlas-glass absolute left-1/2 top-1/2 h-[86px] w-[76%] max-w-[190px] -translate-x-1/2 -translate-y-1/2 rounded-lg shadow-lg"
          style={glassStyle}
        >
          <div className="flex h-full flex-col justify-between p-3">
            <div>
              <p className="font-display text-[12px] font-semibold text-fg">Pointer highlight</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted">
                CSS 变量跟随光标
              </p>
            </div>
            <span className="h-1 w-14 rounded-pill bg-primary" />
          </div>
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'x3d-card-fan',
    name: { zh: '3D 卡片扇形展开', en: 'CSS 3D Card Fan' },
    description: { zh: 'preserve-3d 下用 rotateY 与 translateZ 让卡片呈扇形散开', en: 'preserve-3d plus rotateY and translateZ spreads cards into a fan' },
    category: 'svg',
    tags: ['3d', 'cards', 'hover'],
    engines: ['css', 'gsap'],
    deps: ['gsap'],
    demo: CardFan,
  },
  {
    id: 'x3d-rotating-cube',
    name: { zh: '旋转立方体', en: 'Rotating Cube' },
    description: { zh: '六个 translateZ 定位的面组成立方体并匀速双轴旋转', en: 'Six translateZ-positioned faces form a cube spinning on both axes' },
    category: 'svg',
    tags: ['3d', 'cube', 'loop'],
    engines: ['css', 'gsap'],
    deps: ['gsap'],
    demo: RotatingCube,
  },
  {
    id: 'x3d-layer-parallax',
    name: { zh: '分层视差场景', en: 'Layered Parallax Scene' },
    description: { zh: '鼠标位置换算成每层 depth 系数，各层反向位移形成景深', en: 'Pointer position feeds a per-layer depth factor for counter-moving planes' },
    category: 'svg',
    tags: ['parallax', 'pointer', 'depth'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: LayerParallax,
  },
  {
    id: 'x3d-tilt-card',
    name: { zh: '跟随倾斜卡片', en: 'Cursor Following Tilt Card' },
    description: { zh: 'quickTo 驱动 rotationX/Y，高光层同步位移并淡入', en: 'quickTo drives rotationX/Y while a glare layer tracks and fades in' },
    category: 'svg',
    tags: ['tilt', 'quickto', '3d'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: TiltCard,
  },
  {
    id: 'x3d-iso-layers',
    name: { zh: '等距堆叠层', en: 'Isometric Stacked Layers' },
    description: { zh: 'rotateX 58 度加 rotateZ 负 45 度把方块压成等距投影', en: 'rotateX 58deg with rotateZ -45deg squashes planes into an isometric stack' },
    category: 'svg',
    tags: ['isometric', '3d', 'stagger'],
    engines: ['css', 'gsap'],
    deps: ['gsap'],
    demo: IsoLayers,
  },
  {
    id: 'x3d-perspective-grid',
    name: { zh: '透视网格地面', en: 'Perspective Grid Floor' },
    description: { zh: 'rotateX 压平网格平面并用 background-position 循环推进', en: 'A rotateX flattened grid plane advances with a looping background-position' },
    category: 'svg',
    tags: ['perspective', 'grid', 'loop'],
    engines: ['css', 'gsap'],
    deps: ['gsap'],
    demo: GridFloor3D,
  },
  {
    id: 'x3d-text-parallax',
    name: { zh: '文字深度视差', en: 'Depth Layered Text' },
    description: { zh: '同词不同字号透明度分层，按 depth 系数做水平位移', en: 'One word repeated at varied size and opacity shifts by depth factor' },
    category: 'svg',
    tags: ['text', 'parallax', 'pointer'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: TextParallax,
  },
  {
    id: 'x3d-glass-highlight',
    name: { zh: '玻璃高光卡片', en: 'Pointer Tracked Glass' },
    description: { zh: 'CSS 变量 --x/--y 跟随光标，只重绘一层径向渐变高光', en: 'CSS variables --x/--y follow the cursor and repaint one radial highlight' },
    category: 'svg',
    tags: ['glass', 'pointer', 'css-vars'],
    engines: ['css'],
    deps: [],
    demo: GlassHighlight,
  },
]

export default entries
