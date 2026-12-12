import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const ALLOW_MOTION = '(prefers-reduced-motion: no-preference)'

function Parallax2LayerSpeeds() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-p2-stage]')
        if (!stage) return
        const layers = Array.from(stage.querySelectorAll<HTMLElement>('[data-p2-layer]'))
        if (layers.length === 0) return

        const proxy = { value: 0 }
        gsap.to(proxy, {
          value: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: stage,
            scroller: scrollerElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.5,
          },
          onUpdate: () => {
            layers.forEach((layer) => {
              const speed = Number(layer.dataset.p2Layer ?? '0')
              gsap.set(layer, { y: (proxy.value - 0.5) * speed * 120 })
            })
          },
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const layers: Array<{ speed: number; name: string; tone: string }> = [
    { speed: 0.25, name: 'sky', tone: 'bg-primary/18' },
    { speed: 0.6, name: 'ridge', tone: 'bg-primary/35' },
    { speed: 1, name: 'trees', tone: 'bg-accent/40' },
    { speed: 1.8, name: 'path', tone: 'bg-primary/60' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>speed · 0.25 → 1.8</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-p2-stage
          className="relative flex min-h-[400px] flex-col justify-center gap-2 overflow-hidden p-3"
        >
          <div className="relative h-[190px] overflow-hidden rounded-lg border border-line bg-bg-alt">
            <div className="atlas-dots-bg absolute inset-0 opacity-40" />
            {layers.map((layer) => (
              <div
                key={layer.name}
                data-p2-layer={layer.speed}
                className={`absolute inset-x-0 h-10 rounded-sm ${layer.tone}`}
                style={{ top: `${18 + Number(layer.speed) * 34}px` }}
              >
                <span className="absolute top-1 left-2 font-mono text-[9px] text-fg">
                  {layer.name} · {layer.speed}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            One proxy object spans the range; every layer reads the same progress with its own
            multiplier.
          </p>
        </div>
      </div>
    </div>
  )
}

function Parallax2PointerQuickTo() {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const stageElement = stage.current
      if (!scope || !stageElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const layers = Array.from(scope.querySelectorAll<HTMLElement>('[data-p2-quick]'))
        if (layers.length === 0) return

        const setters = layers.map((layer) => ({
          x: gsap.quickTo(layer, 'x', { duration: 0.7, ease: 'power3.out' }),
          y: gsap.quickTo(layer, 'y', { duration: 0.7, ease: 'power3.out' }),
          scale: gsap.quickTo(layer, 'scale', { duration: 0.9, ease: 'power2.out' }),
          depth: Number(layer.dataset.p2Quick ?? '1'),
        }))

        const handleMove = (event: PointerEvent): void => {
          const rect = stageElement.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0) return
          const dx = (event.clientX - rect.left) / rect.width - 0.5
          const dy = (event.clientY - rect.top) / rect.height - 0.5
          setters.forEach((setter) => {
            setter.x(dx * setter.depth * 70)
            setter.y(dy * setter.depth * 46)
            setter.scale(1 + Math.min(0.12, setter.depth * 0.05 * (1 - Math.abs(dy) * 1.6)))
          })
        }

        const handleReset = (): void => {
          setters.forEach((setter) => {
            setter.x(0)
            setter.y(0)
            setter.scale(1)
          })
        }

        stageElement.addEventListener('pointermove', handleMove)
        stageElement.addEventListener('pointerleave', handleReset)

        return () => {
          stageElement.removeEventListener('pointermove', handleMove)
          stageElement.removeEventListener('pointerleave', handleReset)
        }
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const shapes: Array<{ depth: number; className: string }> = [
    { depth: 0.4, className: 'absolute -inset-10 atlas-dots-bg opacity-50' },
    { depth: 0.9, className: 'absolute top-6 left-8 size-14 rounded-full bg-accent/25 blur-[3px]' },
    { depth: 1.6, className: 'absolute right-10 bottom-7 size-9 rotate-45 rounded-sm bg-primary/65' },
    { depth: 2.4, className: 'absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-pill bg-primary' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>quickTo · x / y / scale</span>
        <span className="text-primary/70">move</span>
      </div>
      <div
        ref={stage}
        className="relative h-28 w-full overflow-hidden rounded-md border border-line bg-bg-alt"
      >
        {shapes.map((shape, index) => (
          <div key={index} data-p2-quick={shape.depth} className={shape.className} />
        ))}
        <div className="absolute inset-x-0 bottom-0 flex justify-center p-2">
          <span className="rounded-pill border border-line bg-surface/80 px-2.5 py-1 font-mono text-[9px] text-muted backdrop-blur-sm">
            leave to reset
          </span>
        </div>
      </div>
    </div>
  )
}

function Parallax2HorizontalDrift() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const rows = Array.from(scope.querySelectorAll<HTMLElement>('[data-p2-drift-row]'))
        if (rows.length === 0) return

        rows.forEach((row, index) => {
          const track = row.querySelector<HTMLElement>('[data-p2-drift-track]')
          if (!track) return
          const direction = index % 2 === 0 ? 1 : -1
          gsap.fromTo(
            track,
            { xPercent: direction * 12 },
            {
              xPercent: direction * -12,
              ease: 'none',
              scrollTrigger: {
                trigger: row,
                scroller: scrollerElement,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.65,
              },
            },
          )
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const lines: Array<{ text: string; speed: string }> = [
    { text: 'Drift left', speed: '1.00×' },
    { text: 'Drift right', speed: '1.35×' },
    { text: 'Drift left', speed: '0.80×' },
    { text: 'Drift right', speed: '1.60×' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>drift · opposing</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[400px] flex-col justify-center gap-6 overflow-hidden py-8">
          {lines.map((line, index) => (
            <div
              key={line.speed}
              data-p2-drift-row
              className="relative flex items-center gap-3"
            >
              <span className="shrink-0 font-mono text-[9px] text-subtle">{line.speed}</span>
              <div className="relative h-[42px] flex-1 overflow-hidden">
                <div data-p2-drift-track className="absolute top-0 left-0 w-[190%]">
                  <span
                    className={
                      index % 2 === 0
                        ? 'block font-display text-[26px] leading-none tracking-tight text-fg'
                        : 'block font-display text-[26px] leading-none tracking-tight text-primary/80'
                    }
                  >
                    {line.text} {line.text}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Parallax2StickyScenes() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-p2-scene-stage]')
        if (!stage) return
        const front = stage.querySelector<HTMLElement>('[data-p2-scene-front]')
        const back = stage.querySelector<HTMLElement>('[data-p2-scene-back]')
        if (!front || !back) return

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            scroller: scrollerElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.55,
          },
        })

        timeline
          .fromTo(back, { autoAlpha: 0.2, scale: 1.08 }, { autoAlpha: 1, scale: 1, ease: 'none', duration: 1 })
          .fromTo(front, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: 0.92, ease: 'none', duration: 1 }, 0)
          .fromTo(
            stage.querySelector<HTMLElement>('[data-p2-scene-label]'),
            { autoAlpha: 0, y: 16 },
            { autoAlpha: 1, y: 0, ease: 'none', duration: 0.5 },
            0.5,
          )
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>sticky · two scenes</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-p2-scene-stage className="relative min-h-[440px]">
          <div className="sticky top-3 mx-3 h-[120px] overflow-hidden rounded-lg border border-line bg-bg-alt">
            <div
              data-p2-scene-back
              className="absolute inset-0 bg-gradient-to-br from-accent/45 via-surface to-bg-alt"
            >
              <div className="atlas-dots-bg absolute inset-0 opacity-60" />
            </div>
            <div
              data-p2-scene-front
              className="absolute inset-0 flex flex-col justify-between bg-gradient-to-br from-primary/55 via-surface to-accent/40 p-3"
            >
              <span className="font-mono text-[9px] text-fg">scene 01</span>
              <span className="font-display text-[20px] tracking-tight text-fg">Before</span>
            </div>
            <div
              data-p2-scene-label
              className="absolute inset-x-0 bottom-0 flex justify-center p-2"
            >
              <span className="rounded-pill bg-bg/80 px-2.5 py-1 font-mono text-[9px] text-muted">
                crossfade scrubbed
              </span>
            </div>
          </div>
          <p className="px-3 pt-6 text-[11px] leading-relaxed text-muted">
            The sticky frame stays while one scene scales out and the other resolves behind it.
          </p>
        </div>
      </div>
    </div>
  )
}

function Parallax2ScaleCompensated() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const frames = Array.from(scope.querySelectorAll<HTMLElement>('[data-p2-comp-frame]'))
        if (frames.length === 0) return

        frames.forEach((frame) => {
          const surface = frame.querySelector<HTMLElement>('[data-p2-comp-surface]')
          const caption = frame.querySelector<HTMLElement>('[data-p2-comp-caption]')
          const range = {
            trigger: frame,
            scroller: scrollerElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.7,
          }

          if (surface) {
            gsap.fromTo(
              surface,
              { yPercent: -7, scale: 1.18 },
              { yPercent: 7, scale: 1.18, ease: 'none', scrollTrigger: range },
            )
          }

          if (caption) {
            gsap.fromTo(
              caption,
              { y: 22, autoAlpha: 0.4 },
              { y: -22, autoAlpha: 1, ease: 'none', scrollTrigger: { ...range, scrub: 0.45 } },
            )
          }
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const frames: Array<{ title: string; meta: string }> = [
    { title: 'Ridge line', meta: '1.18× overscale' },
    { title: 'Valley floor', meta: '1.18× overscale' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>compensated · 1.18×</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[400px] flex-col justify-center gap-3 p-3">
          {frames.map((frame) => (
            <div
              key={frame.title}
              data-p2-comp-frame
              className="relative h-[148px] overflow-hidden rounded-lg border border-line bg-bg-alt"
            >
              <div
                data-p2-comp-surface
                className="absolute inset-0 h-full w-full bg-gradient-to-br from-primary/45 via-surface to-accent/40"
              >
                <div className="atlas-grid-bg absolute inset-0 opacity-70" />
              </div>
              <div
                data-p2-comp-caption
                className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-bg/90 to-transparent p-3"
              >
                <span className="font-display text-[14px] tracking-tight text-fg">{frame.title}</span>
                <span className="font-mono text-[9px] text-subtle">{frame.meta}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Parallax2PinScrub() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const section = scope.querySelector<HTMLElement>('[data-p2-pin-section]')
        const pinned = scope.querySelector<HTMLElement>('[data-p2-pin-target]')
        if (!section || !pinned) return

        const bars = Array.from(pinned.querySelectorAll<HTMLElement>('[data-p2-pin-bar]'))
        const headline = pinned.querySelector<HTMLElement>('[data-p2-pin-head]')

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            scroller: scrollerElement,
            start: 'top top',
            end: '+=280',
            pin: pinned,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.5,
          },
        })

        if (headline) {
          timeline.fromTo(
            headline,
            { autoAlpha: 0, y: 40, scale: 0.94 },
            { autoAlpha: 1, y: 0, scale: 1, ease: 'power2.out', duration: 1 },
            0,
          )
        }

        bars.forEach((bar, index) => {
          timeline.fromTo(
            bar,
            { scaleX: 0, transformOrigin: index % 2 === 0 ? 'left center' : 'right center' },
            { scaleX: 1, ease: 'power2.out', duration: 0.7 },
            0.15 + index * 0.12,
          )
        })

        const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh())
        return () => window.cancelAnimationFrame(frame)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const metrics: Array<{ label: string; value: string }> = [
    { label: 'Layers pinned', value: '04' },
    { label: 'Scrub range', value: '280px' },
    { label: 'Anticipate pin', value: '1' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>pin · scrub · bars</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-p2-pin-section className="relative flex min-h-[440px] flex-col justify-center p-3">
          <div
            data-p2-pin-target
            className="relative h-[176px] w-full overflow-hidden rounded-lg border border-line bg-gradient-to-br from-primary/40 via-surface to-accent/35 p-3.5"
          >
            <div className="atlas-dots-bg absolute inset-0 opacity-40" />
            <div data-p2-pin-head className="relative flex flex-col gap-3">
              <span className="font-display text-[18px] tracking-tight text-fg">Held in place</span>
              {metrics.map((metric, index) => (
                <div key={metric.label} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted">{metric.label}</span>
                    <span className="font-mono text-[9px] text-fg">{metric.value}</span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-pill bg-line">
                    <div
                      data-p2-pin-bar
                      className={
                        index % 2 === 0
                          ? 'h-full w-full rounded-pill bg-primary'
                          : 'h-full w-full rounded-pill bg-accent'
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-8 text-center text-[11px] leading-relaxed text-muted">
            Pinning holds the panel while the timeline fills the bars one at a time.
          </p>
        </div>
      </div>
    </div>
  )
}

function Parallax2VerticalToHorizontal() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const section = scope.querySelector<HTMLElement>('[data-p2-vh-section]')
        const viewport = scope.querySelector<HTMLElement>('[data-p2-vh-viewport]')
        const rail = scope.querySelector<HTMLElement>('[data-p2-vh-rail]')
        if (!section || !viewport || !rail) return

        const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh())

        gsap.to(rail, {
          x: () => -(rail.scrollWidth - viewport.clientWidth),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            scroller: scrollerElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        })

        return () => window.cancelAnimationFrame(frame)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const stops: Array<{ code: string; name: string }> = [
    { code: 'HQ', name: 'Headquarters' },
    { code: 'LB', name: 'Lakeside' },
    { code: 'PK', name: 'Peak road' },
    { code: 'HB', name: 'Harbour' },
    { code: 'DX', name: 'Desert exit' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>vertical → horizontal</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-p2-vh-section className="relative min-h-[460px]">
          <div
            data-p2-vh-viewport
            className="sticky top-3 mx-3 h-[120px] overflow-hidden rounded-lg border border-line bg-bg-alt"
          >
            <div data-p2-vh-rail className="flex h-full w-max items-stretch gap-2 p-2">
              {stops.map((stop, index) => (
                <div
                  key={stop.code}
                  className="relative flex h-full w-[116px] shrink-0 flex-col justify-between overflow-hidden rounded-sm border border-line bg-surface p-2.5"
                >
                  <span className="font-mono text-[9px] text-subtle">
                    {String(index + 1).padStart(2, '0')} · {stop.code}
                  </span>
                  <span className="font-display text-[13px] leading-tight text-fg">{stop.name}</span>
                  <span
                    className={
                      index % 2 === 0
                        ? 'h-1 w-10 rounded-pill bg-primary'
                        : 'h-1 w-6 rounded-pill bg-accent'
                    }
                  />
                </div>
              ))}
            </div>
          </div>
          <p className="px-3 pt-6 text-[11px] leading-relaxed text-muted">
            Travel is measured on refresh and recalculated whenever the container resizes.
          </p>
        </div>
      </div>
    </div>
  )
}

function Parallax2VelocitySkew() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const track = scope.querySelector<HTMLElement>('[data-p2-skew-track]')
        if (!track) return

        const toSkew = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3.out' })
        const toX = gsap.quickTo(track, 'x', { duration: 0.6, ease: 'power3.out' })
        const state = { skew: 0, offset: 0, targetSkew: 0, targetOffset: 0 }
        let frame = 0

        const render = (): void => {
          state.skew += (state.targetSkew - state.skew) * 0.16
          state.offset += (state.targetOffset - state.offset) * 0.12
          toSkew(state.skew)
          toX(state.offset)
          frame = window.requestAnimationFrame(render)
        }

        frame = window.requestAnimationFrame(render)

        const trigger = ScrollTrigger.create({
          trigger: track,
          scroller: scrollerElement,
          start: 'top bottom',
          end: 'bottom top',
          onUpdate: (self) => {
            const velocity = self.getVelocity()
            state.targetSkew = gsap.utils.clamp(-18, 18, velocity / -180)
            state.targetOffset = gsap.utils.clamp(-40, 40, velocity / -420)
          },
        })

        return () => {
          window.cancelAnimationFrame(frame)
          trigger.kill()
        }
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const words: Array<{ text: string; tone: string }> = [
    { text: 'Momentum', tone: 'text-fg' },
    { text: 'becomes', tone: 'text-muted' },
    { text: 'visible', tone: 'text-primary' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>velocity · skewX + x</span>
        <span className="text-primary/70">flick</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[380px] flex-col justify-center overflow-hidden">
          <div data-p2-skew-track className="flex flex-col gap-1 px-3 py-4">
            {words.map((word, index) => (
              <span
                key={word.text}
                className={`font-display text-[30px] leading-none tracking-tight ${word.tone}`}
                style={{ paddingLeft: `${index * 18}px` }}
              >
                {word.text}
              </span>
            ))}
          </div>
          <p className="px-3 pb-4 text-[11px] leading-relaxed text-muted">
            Velocity feeds both a skew angle and a lateral offset, both damped to rest.
          </p>
        </div>
      </div>
    </div>
  )
}

function Parallax2ZoomBackdrop() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-p2-zoom-stage]')
        const backdrop = scope.querySelector<HTMLElement>('[data-p2-zoom-backdrop]')
        const copy = scope.querySelector<HTMLElement>('[data-p2-zoom-copy]')
        if (!stage || !backdrop) return

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            scroller: scrollerElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.75,
          },
        })

        timeline.fromTo(
          backdrop,
          { scale: 1.6, autoAlpha: 0.2 },
          { scale: 1, autoAlpha: 1, ease: 'none', duration: 1 },
          0,
        )

        if (copy) {
          timeline.fromTo(
            copy,
            { y: 36, autoAlpha: 0.1 },
            { y: -36, autoAlpha: 1, ease: 'none', duration: 1 },
            0,
          )
        }
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>zoom · 1.6 → 1</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-p2-zoom-stage
          className="relative flex min-h-[420px] flex-col justify-center gap-3 p-3"
        >
          <div className="relative h-[190px] w-full overflow-hidden rounded-lg border border-line bg-bg-alt">
            <div
              data-p2-zoom-backdrop
              className="absolute inset-0 bg-[radial-gradient(65%_65%_at_50%_45%,var(--atlas-accent),transparent_72%)]"
            />
            <div className="atlas-grid-bg absolute inset-0 opacity-50" />
            <div className="atlas-dots-bg absolute inset-0 opacity-40" />
          </div>
          <div data-p2-zoom-copy className="rounded-lg border border-line bg-surface px-3.5 py-3">
            <p className="font-display text-[15px] tracking-tight text-fg">Settles on approach</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              The backdrop resolves as it enters and holds still at the top of its range.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function Parallax2DotsOffset() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const field = scope.querySelector<HTMLElement>('[data-p2-dots-field]')
        if (!field) return
        const columns = Array.from(field.querySelectorAll<HTMLElement>('[data-p2-dots-col]'))
        if (columns.length === 0) return
        const centre = (columns.length - 1) / 2

        const proxy = { value: 0 }
        gsap.to(proxy, {
          value: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: field,
            scroller: scrollerElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.55,
          },
          onUpdate: () => {
            columns.forEach((column, index) => {
              gsap.set(column, { y: (proxy.value - 0.5) * (index - centre) * -9 })
            })
          },
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const columnCount = 9
  const rowCount = 7

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>dots · column depth</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-p2-dots-field
          className="relative flex min-h-[400px] flex-col items-center justify-center overflow-hidden"
        >
          <div className="flex gap-3 px-3">
            {Array.from({ length: columnCount }, (_, columnIndex) => {
              const distance = Math.abs(columnIndex - (columnCount - 1) / 2)
              return (
                <div
                  key={columnIndex}
                  data-p2-dots-col
                  className="flex flex-col gap-3"
                >
                  {Array.from({ length: rowCount }, (_, rowIndex) => (
                    <span
                      key={rowIndex}
                      className={
                        distance < 0.6
                          ? 'size-2 rounded-full bg-primary'
                          : 'size-2 rounded-full bg-line-strong'
                      }
                    />
                  ))}
                </div>
              )
            })}
          </div>
          <p className="mt-8 px-4 text-center text-[11px] leading-relaxed text-muted">
            Columns nearest the middle sit still; outer columns slide twice as far.
          </p>
        </div>
      </div>
    </div>
  )
}

function Parallax2RotatedDrift() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-p2-rot-stage]')
        if (!stage) return
        const cards = Array.from(stage.querySelectorAll<HTMLElement>('[data-p2-rot-card]'))
        if (cards.length === 0) return

        cards.forEach((card, index) => {
          gsap.fromTo(
            card,
            { y: (index - 1) * 26, xPercent: 0 },
            {
              y: (index - 1) * -26,
              xPercent: index % 2 === 0 ? 8 : -8,
              ease: 'none',
              scrollTrigger: {
                trigger: stage,
                scroller: scrollerElement,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            },
          )
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const cards: Array<{ label: string; tone: string }> = [
    { label: 'α', tone: 'bg-primary/25' },
    { label: 'β', tone: 'bg-accent/25' },
    { label: 'γ', tone: 'bg-primary/45' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>rotated · −12°</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-p2-rot-stage
          className="relative flex min-h-[400px] items-center justify-center overflow-hidden"
          style={{ perspective: '700px' }}
        >
          <div
            className="relative flex h-[168px] w-[260px] flex-col justify-center gap-2"
            style={{ transform: 'rotateX(46deg) rotateZ(-38deg)' }}
          >
            {cards.map((card) => (
              <div
                key={card.label}
                data-p2-rot-card
                className={`flex h-9 items-center justify-between rounded-sm border border-line ${card.tone} px-3`}
              >
                <span className="font-mono text-[10px] text-fg">layer {card.label}</span>
                <span className="h-1 w-8 rounded-pill bg-line-strong" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Parallax2SnapContainer() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const panels = Array.from(scope.querySelectorAll<HTMLElement>('[data-p2-snap-panel]'))
        if (panels.length === 0) return

        const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh())

        panels.forEach((panel) => {
          const backdrop = panel.querySelector<HTMLElement>('[data-p2-snap-backdrop]')
          const title = panel.querySelector<HTMLElement>('[data-p2-snap-title]')
          const range = {
            trigger: panel,
            scroller: scrollerElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          }

          if (backdrop) {
            gsap.fromTo(
              backdrop,
              { yPercent: -16, scale: 1.35 },
              { yPercent: 16, scale: 1.35, ease: 'none', scrollTrigger: range },
            )
          }

          if (title) {
            gsap.fromTo(
              title,
              { yPercent: -40, autoAlpha: 0.25 },
              { yPercent: 0, autoAlpha: 1, ease: 'none', scrollTrigger: { ...range, scrub: 0.4 } },
            )
          }
        })

        return () => window.cancelAnimationFrame(frame)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const panels: Array<{ title: string; copy: string }> = [
    { title: 'One', copy: 'snap-start panel with its own backdrop depth' },
    { title: 'Two', copy: 'each panel owns an independent scrub range' },
    { title: 'Three', copy: 'snapping never fights the parallax values' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>snap-y · inside</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full snap-y snap-mandatory overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex flex-col">
          {panels.map((panel, index) => (
            <section
              key={panel.title}
              data-p2-snap-panel
              className="relative h-[112px] shrink-0 snap-start overflow-hidden border-b border-line/70"
            >
              <div
                data-p2-snap-backdrop
                className={
                  index % 2 === 0
                    ? 'absolute inset-0 h-full w-full bg-gradient-to-br from-primary/30 via-surface to-bg-alt'
                    : 'absolute inset-0 h-full w-full bg-gradient-to-br from-accent/30 via-surface to-bg-alt'
                }
              >
                <div className="atlas-grid-bg absolute inset-0 opacity-60" />
              </div>
              <div
                data-p2-snap-title
                className="relative flex h-full flex-col justify-center gap-1 px-3.5"
              >
                <span className="font-mono text-[9px] text-subtle">
                  panel {String(index + 1).padStart(2, '0')}
                </span>
                <span className="font-display text-[16px] tracking-tight text-fg">
                  {panel.title}
                </span>
                <span className="text-[10px] leading-snug text-muted">{panel.copy}</span>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

function Parallax2ProxyObject() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-p2-proxy-stage]')
        if (!stage) return
        const chips = Array.from(stage.querySelectorAll<HTMLElement>('[data-p2-proxy-chip]'))
        if (chips.length === 0) return

        const proxy = { progress: 0 }

        ScrollTrigger.create({
          trigger: stage,
          scroller: scrollerElement,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => {
            proxy.progress = self.progress
            chips.forEach((chip, index) => {
              const offset = index / chips.length
              const local = gsap.utils.clamp(0, 1, (proxy.progress - offset) * chips.length)
              gsap.set(chip, { scale: 0.72 + local * 0.28, autoAlpha: 0.35 + local * 0.65 })
            })
          },
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>proxy · local progress</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-p2-proxy-stage
          className="relative flex min-h-[400px] flex-col justify-center gap-5 p-4"
        >
          <div className="flex flex-wrap items-center justify-center gap-2">
            {Array.from({ length: 12 }, (_, index) => (
              <span
                key={index}
                data-p2-proxy-chip
                className={
                  index % 3 === 0
                    ? 'size-4 rounded-xs bg-primary'
                    : 'size-4 rounded-full bg-line-strong'
                }
              />
            ))}
          </div>
          <div className="flex flex-col items-center gap-2">
            {['one proxy', 'local window', 'clamped 0 → 1'].map((label) => (
              <span
                key={label}
                className="rounded-pill border border-line bg-surface px-2.5 py-1 font-mono text-[9px] text-muted"
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Parallax2MouseDepth() {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const stageElement = stage.current
      if (!scope || !stageElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const layers = Array.from(scope.querySelectorAll<HTMLElement>('[data-p2-mouse-depth]'))
        if (layers.length === 0) return

        const setters = layers.map((layer) => ({
          toX: gsap.quickTo(layer, 'x', { duration: 0.9, ease: 'expo.out' }),
          toY: gsap.quickTo(layer, 'y', { duration: 0.9, ease: 'expo.out' }),
          toRotate: gsap.quickTo(layer, 'rotation', { duration: 1.1, ease: 'expo.out' }),
          depth: Number(layer.dataset.p2MouseDepth ?? '1'),
        }))

        const handleMove = (event: MouseEvent): void => {
          const rect = stageElement.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0) return
          const nx = (event.clientX - rect.left) / rect.width - 0.5
          const ny = (event.clientY - rect.top) / rect.height - 0.5
          setters.forEach((setter) => {
            setter.toX(nx * setter.depth * 56)
            setter.toY(ny * setter.depth * 40)
            setter.toRotate(nx * setter.depth * 5)
          })
        }

        const handleLeave = (): void => {
          setters.forEach((setter) => {
            setter.toX(0)
            setter.toY(0)
            setter.toRotate(0)
          })
        }

        stageElement.addEventListener('mousemove', handleMove)
        stageElement.addEventListener('mouseleave', handleLeave)

        return () => {
          stageElement.removeEventListener('mousemove', handleMove)
          stageElement.removeEventListener('mouseleave', handleLeave)
        }
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const panels: Array<{ depth: number; className: string }> = [
    { depth: 0.35, className: 'absolute inset-0 atlas-grid-bg opacity-40' },
    { depth: 0.8, className: 'absolute top-8 left-10 h-10 w-20 rounded-sm bg-primary/30' },
    { depth: 1.3, className: 'absolute right-12 bottom-10 h-12 w-12 rounded-full bg-accent/35' },
    { depth: 2.1, className: 'absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-primary' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>mouse · expo depth</span>
        <span className="text-primary/70">move</span>
      </div>
      <div
        ref={stage}
        className="relative h-28 w-full overflow-hidden rounded-md border border-line bg-bg-alt"
      >
        {panels.map((panel, index) => (
          <div key={index} data-p2-mouse-depth={panel.depth} className={panel.className} />
        ))}
        <div className="absolute inset-x-0 bottom-0 flex justify-center p-2">
          <span className="rounded-pill border border-line bg-surface/80 px-2.5 py-1 font-mono text-[9px] text-muted backdrop-blur-sm">
            depth 0.35 → 2.1 · resets on leave
          </span>
        </div>
      </div>
    </div>
  )
}

function Parallax2IsometricScene() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-p2-iso-stage]')
        if (!stage) return
        const slabs = Array.from(stage.querySelectorAll<HTMLElement>('[data-p2-iso-slab]'))
        if (slabs.length === 0) return

        const proxy = { value: 0 }
        gsap.to(proxy, {
          value: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: stage,
            scroller: scrollerElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
          onUpdate: () => {
            slabs.forEach((slab) => {
              const depth = Number(slab.dataset.p2IsoSlab ?? '0')
              gsap.set(slab, { y: (proxy.value - 0.5) * depth * 46 })
            })
          },
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const slabs: Array<{ depth: number; tone: string; label: string }> = [
    { depth: 0.2, tone: 'bg-primary/15', label: 'sky' },
    { depth: 0.6, tone: 'bg-primary/30', label: 'far' },
    { depth: 1.1, tone: 'bg-accent/30', label: 'mid' },
    { depth: 1.9, tone: 'bg-primary/55', label: 'near' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>isometric · 4 slabs</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-p2-iso-stage
          className="relative flex min-h-[400px] flex-col items-center justify-center overflow-hidden"
        >
          <div className="relative" style={{ transform: 'rotateX(54deg) rotateZ(45deg)' }}>
            <div className="relative flex flex-col gap-2">
              {slabs.map((slab) => (
                <div
                  key={slab.label}
                  data-p2-iso-slab={slab.depth}
                  className={`flex h-8 w-40 items-center justify-between rounded-xs border border-line ${slab.tone} px-3`}
                >
                  <span className="font-mono text-[9px] text-fg">{slab.label}</span>
                  <span className="h-1 w-6 rounded-pill bg-line-strong" />
                </div>
              ))}
            </div>
          </div>
          <p className="mt-8 px-4 text-center text-[11px] leading-relaxed text-muted">
            Each slab keeps its own depth while the whole stack stays on one grid.
          </p>
        </div>
      </div>
    </div>
  )
}

function Parallax2ReverseOnScrollUp() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-p2-rev-stage]')
        if (!stage) return
        const items = Array.from(stage.querySelectorAll<HTMLElement>('[data-p2-rev-item]'))
        if (items.length === 0) return

        items.forEach((item, index) => {
          const fill = item.querySelector<HTMLElement>('[data-p2-rev-fill]')
          const direction = index % 2 === 0 ? 1 : -1
          const range = {
            trigger: item,
            scroller: scrollerElement,
            start: 'top 88%',
            end: 'bottom 52%',
            toggleActions: 'play reverse play reverse' as const,
          }

          gsap.fromTo(
            item,
            { x: direction * 40, autoAlpha: 0.2 },
            { x: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out', scrollTrigger: range },
          )

          if (fill) {
            gsap.fromTo(
              fill,
              { scaleX: 0, transformOrigin: direction > 0 ? 'left center' : 'right center' },
              { scaleX: 1, duration: 0.8, ease: 'power2.out', scrollTrigger: range },
            )
          }
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const items: Array<{ label: string; value: string; width: string }> = [
    { label: 'Inflow', value: '+18%', width: '72%' },
    { label: 'Retention', value: '+6%', width: '48%' },
    { label: 'Churn', value: '−11%', width: '34%' },
    { label: 'Nps', value: '+9', width: '60%' },
    { label: 'Margin', value: '+3%', width: '28%' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>reverses on scroll up</span>
        <span className="text-primary/70">scroll ↕</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-p2-rev-stage
          className="relative flex min-h-[420px] flex-col justify-center gap-2.5 p-3"
        >
          {items.map((item, index) => (
            <div
              key={item.label}
              data-p2-rev-item
              className="flex flex-col gap-1.5 rounded-md border border-line bg-surface px-3 py-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-fg">{item.label}</span>
                <span
                  className={
                    index % 2 === 0
                      ? 'font-mono text-[10px] text-primary'
                      : 'font-mono text-[10px] text-accent'
                  }
                >
                  {item.value}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-pill bg-line">
                <div
                  data-p2-rev-fill
                  style={{ width: item.width }}
                  className="h-full rounded-pill bg-gradient-to-r from-primary to-accent"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'parallax2-layer-speeds',
    name: { zh: '分层速度表', en: 'Layer Speed Table' },
    description: {
      zh: '一个 scrub 代理对象把进度分发给四层，每层用自己的速度倍率换算位移',
      en: 'A single scrubbed proxy fans progress out to four layers, each with its own speed multiplier',
    },
    category: 'parallax',
    tags: ['depth', 'scroll', 'proxy'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2LayerSpeeds,
  },
  {
    id: 'parallax2-pointer-quickto-triple',
    name: { zh: '三通道指针跟随', en: 'Pointer Quick To Triple' },
    description: {
      zh: 'quickTo 同时接管 x、y 与 scale，指针离开时全部回到原位',
      en: 'Three quickTo setters drive x, y and scale together, all snapping back when the pointer leaves',
    },
    category: 'parallax',
    tags: ['pointer', 'quickto', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2PointerQuickTo,
  },
  {
    id: 'parallax2-opposing-drift',
    name: { zh: '反向漂移文字', en: 'Opposing Drift' },
    description: {
      zh: '偶数行向左、奇数行向右漂移，超宽轨道让循环边界永远看不到',
      en: 'Even rows drift left and odd rows right, with an oversize track so the loop edge is never visible',
    },
    category: 'parallax',
    tags: ['text', 'horizontal', 'drift'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2HorizontalDrift,
  },
  {
    id: 'parallax2-sticky-two-scenes',
    name: { zh: '粘性双场景交替', en: 'Sticky Two Scene Crossfade' },
    description: {
      zh: 'sticky 画框固定，前后两个场景在一条 scrub 时间线上交叉缩放淡出',
      en: 'A sticky frame holds while two scenes cross-scale and cross-fade on one scrubbed timeline',
    },
    category: 'parallax',
    tags: ['sticky', 'crossfade', 'timeline'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2StickyScenes,
  },
  {
    id: 'parallax2-overscaled-surface',
    name: { zh: '预放大画面', en: 'Pre-scaled Surface' },
    description: {
      zh: '画面先放大到 1.18 倍再上下漂移，配合更慢的说明文字 scrub 制造层次',
      en: 'The surface is pre-scaled to 1.18 before drifting, with a slower caption scrub for separation',
    },
    category: 'parallax',
    tags: ['media', 'scale', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2ScaleCompensated,
  },
  {
    id: 'parallax2-pinned-metrics',
    name: { zh: '钉住指标面板', en: 'Pinned Metrics Panel' },
    description: {
      zh: 'pin 住面板后用错峰时间线依次填充三条指标进度条',
      en: 'The panel is pinned, then a staggered timeline fills three metric bars in sequence',
    },
    category: 'parallax',
    tags: ['pin', 'timeline', 'progress'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2PinScrub,
  },
  {
    id: 'parallax2-scroll-driven-rail',
    name: { zh: '滚动驱动轨道', en: 'Scroll Driven Rail' },
    description: {
      zh: 'sticky 视口内轨道随纵向滚动水平前进，invalidateOnRefresh 保证刷新后位移仍然准确',
      en: 'A rail inside a sticky viewport travels horizontally with vertical scroll, kept accurate by invalidateOnRefresh',
    },
    category: 'parallax',
    tags: ['horizontal', 'sticky', 'scrub'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2VerticalToHorizontal,
  },
  {
    id: 'parallax2-velocity-skew-shift',
    name: { zh: '速度倾斜与横移', en: 'Velocity Skew And Shift' },
    description: {
      zh: '滚动速度同时换算 skewX 与横向偏移，两个 quickTo 在 rAF 循环里阻尼收敛',
      en: 'Scroll velocity drives both skewX and a lateral shift, damped to rest by two quickTo setters',
    },
    category: 'parallax',
    tags: ['velocity', 'skew', 'text'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2VelocitySkew,
  },
  {
    id: 'parallax2-zoom-settle',
    name: { zh: '推近后定格', en: 'Zoom And Settle' },
    description: {
      zh: '背景从 1.6 倍推进到 1 倍落定，文案以更大幅度穿过形成速度差',
      en: 'The backdrop pushes from 1.6 to a settled 1 while copy travels further to create speed separation',
    },
    category: 'parallax',
    tags: ['zoom', 'scrub', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2ZoomBackdrop,
  },
  {
    id: 'parallax2-dot-columns',
    name: { zh: '点阵列向深度', en: 'Dot Column Depth' },
    description: {
      zh: '点阵按列分配深度，中间静止、外侧位移更大，用一个代理对象统一驱动',
      en: 'Dot columns carry their own depth — centre still, edges moving twice as far — from one proxy object',
    },
    category: 'parallax',
    tags: ['grid', 'depth', 'proxy'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2DotsOffset,
  },
  {
    id: 'parallax2-rotated-plane',
    name: { zh: '旋转平面漂移', en: 'Rotated Plane Drift' },
    description: {
      zh: '在 rotateX/rotateZ 变换后的平面上继续做 y 与 xPercent 漂移，方向需按视觉轴换算',
      en: 'Drift in y and xPercent continues on an already rotated plane, so direction is judged on the visual axis',
    },
    category: 'parallax',
    tags: ['rotate', '3d', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2RotatedDrift,
  },
  {
    id: 'parallax2-inside-snap-scroll',
    name: { zh: '吸附容器内视差', en: 'Parallax Inside Snap Scroll' },
    description: {
      zh: '在 snap-mandatory 的滚动容器里给每个面板独立的背景漂移区间',
      en: 'Each panel keeps its own backdrop drift range inside a snap-mandatory scroller',
    },
    category: 'parallax',
    tags: ['snap', 'panels', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2SnapContainer,
  },
  {
    id: 'parallax2-local-progress-proxy',
    name: { zh: '局部进度代理', en: 'Local Progress Proxy' },
    description: {
      zh: '单个 onUpdate 把总进度裁切成每个元素的局部窗口，错峰感无需多条触发器',
      en: 'One onUpdate slices total progress into a clamped local window per element, no extra triggers needed',
    },
    category: 'parallax',
    tags: ['proxy', 'onupdate', 'stagger'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2ProxyObject,
  },
  {
    id: 'parallax2-mouse-depth-reset',
    name: { zh: '鼠标景深复位', en: 'Mouse Depth With Reset' },
    description: {
      zh: 'mousemove 驱动 x、y 与 rotation 四层深度，expo.out 缓动并在场外完全复位',
      en: 'mousemove drives x, y and rotation across four depths with expo.out easing and a full reset on leave',
    },
    category: 'parallax',
    tags: ['mouse', 'depth', 'reset'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2MouseDepth,
  },
  {
    id: 'parallax2-isometric-slabs',
    name: { zh: '等距分层场景', en: 'Isometric Slab Stack' },
    description: {
      zh: '在 rotateX/rotateZ 的等距投影里给四块板不同深度，纵深与旋转轴保持一致',
      en: 'Four slabs take different depths inside a rotateX/rotateZ isometric projection, depth aligned to the rotation axis',
    },
    category: 'parallax',
    tags: ['isometric', '3d', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2IsometricScene,
  },
  {
    id: 'parallax2-reverse-metrics',
    name: { zh: '上滑回退指标', en: 'Reverse On Scroll Up' },
    description: {
      zh: '每条指标用 play reverse play reverse，上滑时位移与进度条一起退回',
      en: 'Every metric uses play reverse play reverse, so scrolling back unwinds position and bar together',
    },
    category: 'parallax',
    tags: ['reverse', 'metrics', 'toggle'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Parallax2ReverseOnScrollUp,
  },
]

export default entries
