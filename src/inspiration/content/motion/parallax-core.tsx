import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const ALLOW_MOTION = '(prefers-reduced-motion: no-preference)'

function ParallaxLayers() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-layer-stage]')
        if (!stage) return
        const layers = Array.from(stage.querySelectorAll<HTMLElement>('[data-depth]'))
        if (layers.length === 0) return

        layers.forEach((layer) => {
          const distance = Number(layer.dataset.depth ?? '0') * 26
          gsap.fromTo(
            layer,
            { y: -distance },
            {
              y: distance,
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

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>layers · 3 depths</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-layer-stage
          className="relative flex min-h-[340px] items-center justify-center overflow-hidden"
        >
          <div data-depth="0.4" className="absolute size-24 rounded-full bg-accent/20 blur-2xl" />
          <div data-depth="0.9" className="absolute size-16 rotate-45 rounded-lg bg-primary/30" />
          <div
            data-depth="1.6"
            className="relative flex flex-col items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-3"
          >
            <span className="font-display text-[13px] text-fg">foreground</span>
            <span className="font-mono text-[9px] text-subtle">near · fast</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function ParallaxPointer() {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const stageElement = stage.current
      if (!scope || !stageElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const layers = Array.from(scope.querySelectorAll<HTMLElement>('[data-move-depth]'))
        if (layers.length === 0) return

        const movers = layers.map((layer) => ({
          toX: gsap.quickTo(layer, 'x', { duration: 0.55, ease: 'power3.out' }),
          toY: gsap.quickTo(layer, 'y', { duration: 0.55, ease: 'power3.out' }),
          depth: Number(layer.dataset.moveDepth ?? '0'),
        }))

        const handleMove = (event: PointerEvent): void => {
          const rect = stageElement.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0) return
          const px = (event.clientX - rect.left) / rect.width - 0.5
          const py = (event.clientY - rect.top) / rect.height - 0.5
          movers.forEach((mover) => {
            mover.toX(px * mover.depth * 90)
            mover.toY(py * mover.depth * 90)
          })
        }

        const handleLeave = (): void => {
          movers.forEach((mover) => {
            mover.toX(0)
            mover.toY(0)
          })
        }

        stageElement.addEventListener('pointermove', handleMove)
        stageElement.addEventListener('pointerleave', handleLeave)

        return () => {
          stageElement.removeEventListener('pointermove', handleMove)
          stageElement.removeEventListener('pointerleave', handleLeave)
        }
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>pointer · quickTo</span>
        <span className="text-primary/70">move</span>
      </div>
      <div
        ref={stage}
        className="relative h-28 w-full overflow-hidden rounded-md border border-line bg-bg-alt"
      >
        <div data-move-depth="0.3" className="atlas-dots-bg absolute -inset-8 opacity-60" />
        <div
          data-move-depth="0.8"
          className="absolute top-4 left-6 size-10 rounded-full bg-accent/35 blur-[2px]"
        />
        <div
          data-move-depth="1.5"
          className="absolute right-8 bottom-5 size-6 rotate-45 rounded-sm bg-primary/70"
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-pill border border-line bg-surface/80 px-3 py-1.5 font-mono text-[10px] text-muted backdrop-blur-sm">
            quickTo · 0.55s
          </div>
        </div>
      </div>
    </div>
  )
}

function ParallaxHorizontalScrub() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const viewport = scope.querySelector<HTMLElement>('[data-x-viewport]')
        const track = scope.querySelector<HTMLElement>('[data-x-track]')
        if (!viewport || !track) return

        gsap.to(track, {
          x: () => -Math.max(0, track.scrollWidth - viewport.clientWidth),
          ease: 'none',
          scrollTrigger: {
            trigger: viewport,
            scroller: scrollerElement,
            start: 'top 72%',
            end: '+=240',
            scrub: 0.55,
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
        <span>scrub → x</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[360px] flex-col gap-3 p-3">
          <div
            data-x-viewport
            className="relative h-[150px] w-full overflow-hidden rounded-md border border-line bg-surface"
          >
            <div data-x-track className="flex h-full w-max items-stretch gap-2 p-2">
              {['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'].map((label, index) => (
                <div
                  key={label}
                  className="flex h-full w-[112px] shrink-0 flex-col justify-between rounded-sm border border-line bg-bg-alt p-2"
                >
                  <span className="font-mono text-[9px] text-subtle">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="font-display text-[12px] text-fg">{label}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            The tween target is measured from scrollWidth minus clientWidth, so the track always lands
            flush.
          </p>
        </div>
      </div>
    </div>
  )
}

function ParallaxStickyCrossfade() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const sections = Array.from(scope.querySelectorAll<HTMLElement>('[data-sticky-section]'))
        if (sections.length === 0) return

        sections.forEach((section, index) => {
          const card = section.querySelector<HTMLElement>('[data-sticky-card]')
          if (!card) return
          const previous =
            index > 0 ? sections[index - 1].querySelector<HTMLElement>('[data-sticky-card]') : null
          const range = {
            trigger: section,
            scroller: scrollerElement,
            start: 'top 72%',
            end: 'top 36%',
            scrub: 0.35,
          }

          gsap.fromTo(
            card,
            { autoAlpha: 0, y: 28 },
            { autoAlpha: 1, y: 0, ease: 'power2.out', scrollTrigger: { ...range } },
          )

          if (previous) {
            gsap.fromTo(
              previous,
              { autoAlpha: 1, y: 0 },
              { autoAlpha: 0, y: -24, ease: 'power2.in', scrollTrigger: { ...range } },
            )
          }
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>sticky · crossfade</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative pt-6 pb-10">
          {['Draft', 'Review', 'Ship'].map((label, index) => (
            <div key={label} data-sticky-section className="relative h-[168px]">
              <div
                data-sticky-card
                className="sticky top-3 mx-3 flex h-[112px] flex-col justify-between rounded-lg border border-line bg-surface px-3.5 py-3 shadow-md"
              >
                <span className="font-mono text-[9px] text-subtle">
                  step {String(index + 1).padStart(2, '0')}
                </span>
                <span className="font-display text-[17px] tracking-tight text-fg">{label}</span>
                <span className="h-1 w-14 rounded-pill bg-primary" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ParallaxImageScale() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const frame = scope.querySelector<HTMLElement>('[data-image-frame]')
        const surface = scope.querySelector<HTMLElement>('[data-image-surface]')
        const caption = scope.querySelector<HTMLElement>('[data-image-caption]')
        if (!frame || !surface) return

        const range = {
          trigger: frame,
          scroller: scrollerElement,
          start: 'top bottom',
          end: 'bottom top',
        }

        gsap.fromTo(
          surface,
          { yPercent: -9, scale: 1.24 },
          { yPercent: 9, scale: 1.24, ease: 'none', scrollTrigger: { ...range, scrub: 0.7 } },
        )

        if (caption) {
          gsap.fromTo(
            caption,
            { y: 30 },
            { y: -30, ease: 'none', scrollTrigger: { ...range, scrub: 0.5 } },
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
        <span>image · scale 1.24</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[360px] flex-col gap-3 p-3">
          <div
            data-image-frame
            className="relative h-[200px] w-full overflow-hidden rounded-lg border border-line"
          >
            <div
              data-image-surface
              className="atlas-grid-bg absolute inset-0 bg-gradient-to-br from-primary/45 via-surface to-accent/40"
            />
            <div className="atlas-dots-bg absolute inset-0 opacity-70" />
            <div
              data-image-caption
              className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-bg/90 to-transparent p-3"
            >
              <span className="font-display text-[14px] tracking-tight text-fg">Depth field</span>
              <span className="font-mono text-[9px] text-subtle">overscaled</span>
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            Overscaling by 24% guarantees the vertical drift never exposes an edge.
          </p>
        </div>
      </div>
    </div>
  )
}

function ParallaxPinScrub() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const section = scope.querySelector<HTMLElement>('[data-pin-section]')
        const pinned = scope.querySelector<HTMLElement>('[data-pin-target]')
        const plate = scope.querySelector<HTMLElement>('[data-pin-plate]')
        const caption = scope.querySelector<HTMLElement>('[data-pin-caption]')
        if (!section || !pinned) return

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            scroller: scrollerElement,
            start: 'top 74%',
            end: '+=300',
            pin: pinned,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.5,
          },
        })

        timeline.fromTo(
          pinned,
          { scale: 1.4, autoAlpha: 0.25 },
          { scale: 1, autoAlpha: 1, ease: 'power2.out', duration: 1 },
          0,
        )

        if (plate) {
          timeline.fromTo(
            plate,
            { xPercent: -55 },
            { xPercent: 0, ease: 'power3.out', duration: 1 },
            0,
          )
        }

        if (caption) {
          timeline.fromTo(
            caption,
            { yPercent: 70, autoAlpha: 0 },
            { yPercent: 0, autoAlpha: 1, ease: 'power2.out', duration: 0.7 },
            0.2,
          )
        }

        const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh())
        return () => window.cancelAnimationFrame(frame)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>pin · scrub timeline</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-pin-section className="relative mx-3 flex min-h-[420px] flex-col justify-center">
          <div
            data-pin-target
            className="relative h-[168px] w-full overflow-hidden rounded-lg border border-line bg-gradient-to-br from-primary/60 via-surface to-accent/40 shadow-lg"
          >
            <div data-pin-plate className="absolute inset-x-3 top-3 h-px bg-line-strong" />
            <div
              data-pin-caption
              className="absolute inset-x-0 bottom-0 p-3 font-mono text-[9px] text-subtle"
            >
              pinned · 300px of scrub
            </div>
          </div>
          <p className="mt-10 text-center text-[11px] text-muted">
            The card stays put while scale, line and caption resolve in sequence.
          </p>
        </div>
      </div>
    </div>
  )
}

function ParallaxHorizontalFake() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const section = scope.querySelector<HTMLElement>('[data-fake-section]')
        const track = scope.querySelector<HTMLElement>('[data-fake-track]')
        if (!section || !track) return

        gsap.set(track, { xPercent: 0, transformOrigin: 'left center' })
        gsap.to(track, {
          xPercent: -70,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            scroller: scrollerElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.6,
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
        <span>xPercent −70 · none</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-fake-section
          className="relative flex min-h-[380px] flex-col justify-center gap-3 py-6"
        >
          <div className="relative h-[120px] w-full overflow-hidden rounded-md border border-line bg-surface">
            <div data-fake-track className="flex h-full w-max items-stretch gap-2 p-2">
              {Array.from({ length: 6 }, (_, index) => index).map((index) => (
                <div
                  key={index}
                  className="flex h-full w-[104px] shrink-0 flex-col justify-between rounded-sm border border-line bg-bg-alt p-2"
                >
                  <span className="h-1 w-6 rounded-pill bg-primary" />
                  <span className="font-mono text-[9px] text-subtle">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <p className="px-3 text-[11px] leading-relaxed text-muted">
            Vertical distance is re-labelled as horizontal travel, so ease must stay none.
          </p>
        </div>
      </div>
    </div>
  )
}

function ParallaxVelocitySkew() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      const strip = scope ? scope.querySelector<HTMLElement>('[data-velocity-strip]') : null
      if (!scope || !scrollerElement || !strip) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const toSkew = gsap.quickTo(strip, 'skewY', { duration: 0.55, ease: 'power3.out' })
        const target = { skew: 0 }
        const current = { skew: 0 }
        let frame = 0

        const render = (): void => {
          current.skew += (target.skew - current.skew) * 0.14
          toSkew(current.skew)
          frame = window.requestAnimationFrame(render)
        }

        frame = window.requestAnimationFrame(render)

        const trigger = ScrollTrigger.create({
          trigger: strip,
          scroller: scrollerElement,
          start: 'top bottom',
          end: 'bottom top',
          onUpdate: (self) => {
            target.skew = gsap.utils.clamp(-14, 14, self.getVelocity() / -240)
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

  const bars = [46, 72, 38, 88, 56, 66, 30, 80]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>velocity → skewY</span>
        <span className="text-primary/70">flick</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[340px] flex-col justify-center gap-4 overflow-hidden py-8">
          {[0, 1].map((group) => (
            <div key={group} className="flex h-14 items-center justify-center gap-1.5">
              {bars.map((height, index) => (
                <div
                  key={`${group}-${index}`}
                  className="w-2.5 rounded-t-sm bg-gradient-to-t from-primary/35 to-primary"
                  style={{ height: `${height}%`, opacity: group === 0 ? 1 : 0.45 }}
                />
              ))}
            </div>
          ))}
          <div
            data-velocity-strip
            className="flex h-14 items-center justify-center gap-2 rounded-md border border-line bg-surface px-3"
          >
            {['fast', 'stop', 'fast back'].map((label) => (
              <span key={label} className="rounded-pill bg-primary-soft px-2 py-0.5 font-mono text-[9px] text-primary">
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function ParallaxZoomBackground() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-zoom-stage]')
        const backdrop = scope.querySelector<HTMLElement>('[data-zoom-backdrop]')
        const copy = scope.querySelector<HTMLElement>('[data-zoom-copy]')
        if (!stage || !backdrop) return

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            scroller: scrollerElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          },
        })

        timeline.fromTo(
          backdrop,
          { scale: 1, autoAlpha: 0.5 },
          { scale: 1.5, autoAlpha: 1, ease: 'none', duration: 1 },
          0,
        )

        if (copy) {
          timeline.fromTo(
            copy,
            { y: 44, autoAlpha: 0.2 },
            { y: -44, autoAlpha: 1, ease: 'none', duration: 1 },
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
        <span>zoom · 1 → 1.5</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-zoom-stage
          className="relative flex min-h-[400px] flex-col justify-center gap-3 px-3 py-8"
        >
          <div className="relative h-[190px] w-full overflow-hidden rounded-lg border border-line bg-bg-alt">
            <div
              data-zoom-backdrop
              className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_40%,var(--atlas-primary),transparent_70%)]"
            />
            <div className="atlas-dots-bg absolute inset-0 opacity-40" />
          </div>
          <div data-zoom-copy className="rounded-lg border border-line bg-surface px-3.5 py-3">
            <p className="font-display text-[14px] tracking-tight text-fg">Slow push in</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Scale and copy drift share one scrubbed timeline, so they stay in lockstep.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function ParallaxDotsGrid() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const field = scope.querySelector<HTMLElement>('[data-dot-field]')
        if (!field) return
        const rows = Array.from(field.querySelectorAll<HTMLElement>('[data-dot-row]'))
        if (rows.length === 0) return
        const centre = (rows.length - 1) / 2

        rows.forEach((row, index) => {
          const depth = (index - centre) * 4
          const toY = gsap.quickTo(row, 'y', { duration: 0.4, ease: 'power2.out' })
          const progress = { value: 0 }

          gsap.to(progress, {
            value: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: field,
              scroller: scrollerElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
            },
            onUpdate: () => {
              toY(progress.value * depth)
            },
          })
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const rowCount = 6
  const columns = 10

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>dot grid · offset</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-dot-field
          className="relative flex min-h-[380px] flex-col justify-center gap-5 py-8"
        >
          {Array.from({ length: rowCount }, (_, rowIndex) => {
            const distance = Math.abs(rowIndex - (rowCount - 1) / 2)
            return (
              <div key={rowIndex} data-dot-row className="flex h-[13px] items-center justify-between">
                {Array.from({ length: columns }, (_, columnIndex) => (
                  <span
                    key={columnIndex}
                    className={
                      distance === 0
                        ? 'size-1.5 rounded-full bg-primary'
                        : 'size-1.5 rounded-full bg-line-strong'
                    }
                  />
                ))}
              </div>
            )
          })}
          <p className="px-3 pt-4 text-[11px] leading-relaxed text-muted">
            Every row owns a depth value; a single scrubbed proxy feeds them all.
          </p>
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'parallax-layers-depth',
    name: { zh: '多层景深视差', en: 'Layered Depth' },
    description: {
      zh: '给每一层不同的位移距离，用同一个 scrub 区间制造远慢近快的纵深',
      en: 'Each layer gets its own travel distance across one scrubbed range for far-slow, near-fast depth',
    },
    category: 'parallax',
    tags: ['parallax', 'scroll', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ParallaxLayers,
  },
  {
    id: 'parallax-pointer-quickto',
    name: { zh: '指针视差', en: 'Pointer Parallax' },
    description: {
      zh: '用 gsap.quickTo 跟随指针做缓动位移，不依赖滚动且事件解绑后立即停止',
      en: 'gsap.quickTo eases each layer toward the pointer position with listeners removed on cleanup',
    },
    category: 'parallax',
    tags: ['parallax', 'pointer', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ParallaxPointer,
  },
  {
    id: 'parallax-horizontal-scrub',
    name: { zh: '横向擦除平移', en: 'Horizontal Scrub' },
    description: {
      zh: '按容器剩余宽度计算位移，用 scrub 把纵向滚动翻译成横向轨道移动',
      en: 'Travel is measured from the leftover track width so vertical scroll becomes horizontal motion',
    },
    category: 'parallax',
    tags: ['parallax', 'horizontal', 'scrub'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ParallaxHorizontalScrub,
  },
  {
    id: 'parallax-sticky-crossfade',
    name: { zh: '粘性交叉淡入', en: 'Sticky Crossfade' },
    description: {
      zh: '用 CSS sticky 堆叠区块，再让相邻两层在滚动区间内交叉淡化',
      en: 'CSS sticky stacks the sections while neighbouring layers cross-fade across one scroll range',
    },
    category: 'parallax',
    tags: ['parallax', 'sticky', 'crossfade'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ParallaxStickyCrossfade,
  },
  {
    id: 'parallax-image-scale-compensation',
    name: { zh: '图片缩放补偿', en: 'Image Scale Compensation' },
    description: {
      zh: '图片先放大到 1.24 倍再做视差漂移，避免露出容器边缘',
      en: 'The surface is pre-scaled to 1.24 so vertical drift can never expose a container edge',
    },
    category: 'parallax',
    tags: ['parallax', 'scale', 'media'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ParallaxImageScale,
  },
  {
    id: 'parallax-pin-scrub-timeline',
    name: { zh: '钉住擦除时间线', en: 'Pinned Scrub Timeline' },
    description: {
      zh: '高区块把卡片 pin 住，用一条 scrub 时间线依次完成缩放、滑入与说明浮现',
      en: 'A tall section pins its card while one scrubbed timeline resolves scale, slide and caption',
    },
    category: 'parallax',
    tags: ['parallax', 'pin', 'timeline'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ParallaxPinScrub,
  },
  {
    id: 'parallax-horizontal-fake-scroll',
    name: { zh: '伪横向滚动', en: 'Fake Horizontal Scroll' },
    description: {
      zh: '纵向滚动距离直接驱动 xPercent，配合 ease none 才能保持线性手感',
      en: 'Vertical distance drives xPercent directly and only ease none keeps the mapping linear',
    },
    category: 'parallax',
    tags: ['parallax', 'horizontal', 'scrub'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ParallaxHorizontalFake,
  },
  {
    id: 'parallax-velocity-skew',
    name: { zh: '速度倾斜', en: 'Velocity Skew' },
    description: {
      zh: '用 getVelocity 换算倾斜角，并在 rAF 循环里阻尼收敛到静止值',
      en: 'getVelocity becomes a skew angle, damped to rest inside a cleaned-up rAF loop',
    },
    category: 'parallax',
    tags: ['parallax', 'velocity', 'skew'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ParallaxVelocitySkew,
  },
  {
    id: 'parallax-zoom-background',
    name: { zh: '背景推近', en: 'Zoom Background' },
    description: {
      zh: '背景从 1 倍缓慢推到 1.5 倍，与文案位移共用同一条 scrub 时间线',
      en: 'A backdrop pushes from scale 1 to 1.5 while copy drifts on the very same scrubbed timeline',
    },
    category: 'parallax',
    tags: ['parallax', 'zoom', 'scrub'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ParallaxZoomBackground,
  },
  {
    id: 'parallax-dots-grid-offset',
    name: { zh: '点阵滚动偏移', en: 'Dot Grid Offset' },
    description: {
      zh: '每一行点阵带独立深度，一个 scrub 代理对象把滚动进度分发到各行位移',
      en: 'Each dot row carries its own depth while one scrubbed proxy fans progress out across them',
    },
    category: 'parallax',
    tags: ['parallax', 'grid', 'depth'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ParallaxDotsGrid,
  },
]

export default entries
