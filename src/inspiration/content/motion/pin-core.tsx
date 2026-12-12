import { useRef, useState } from 'react'
import type { RefObject } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useReducedMotion } from '@/lib/hooks'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const ALLOW_MOTION = '(prefers-reduced-motion: no-preference)'

function Meta({ label, hint }: { label: string; hint: string }) {
  return (
    <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
      <span>{label}</span>
      <span className="text-primary/70">{hint}</span>
    </div>
  )
}

function PinVerticalHold() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-hold-stage]')
        const card = scope.querySelector<HTMLElement>('[data-hold-card]')
        if (!stage || !card) return

        ScrollTrigger.create({
          trigger: stage,
          scroller: scrollerElement,
          start: 'top top',
          end: '+=190',
          pin: card,
          pinSpacing: true,
          anticipatePin: 1,
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pin · vertical hold" hint="scroll" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-hold-stage className="relative flex min-h-[360px] flex-col gap-2 p-3">
          <p className="text-[11px] leading-relaxed text-subtle">
            The panel stops at the top of the scroller until the range is spent.
          </p>
          <div
            data-hold-card
            className="mt-6 flex h-[88px] flex-col justify-between rounded-lg border border-line-strong bg-surface px-3.5 py-3 shadow-md"
          >
            <span className="font-mono text-[9px] text-subtle">start · top top</span>
            <span className="font-display text-[15px] tracking-tight text-fg">Held in place</span>
            <span className="h-1 w-16 rounded-pill bg-primary" />
          </div>
          <p className="mt-8 text-[11px] leading-relaxed text-muted">
            Pin spacing reserves the extra scroll the pin consumes, so the next block never jumps
            under the reader.
          </p>
        </div>
      </div>
    </div>
  )
}

function PinScrubTimeline() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-tl-stage]')
        const card = scope.querySelector<HTMLElement>('[data-tl-card]')
        const layers = Array.from(scope.querySelectorAll<HTMLElement>('[data-tl-layer]'))
        if (!stage || !card || layers.length === 0) return

        gsap.set(layers, { autoAlpha: 0.25, scale: 0.9, transformOrigin: 'center center' })

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            scroller: scrollerElement,
            start: 'top top',
            end: '+=260',
            pin: card,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.55,
          },
        })

        timeline.to(layers, { autoAlpha: 1, scale: 1, ease: 'power2.out', duration: 1 }, 0)
        timeline.to(card, { rotation: 2.5, duration: 1, ease: 'none' }, 0)
        timeline.to(layers[layers.length - 1], { x: 46, ease: 'power1.inOut', duration: 1 }, 0)

        const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh())
        return () => window.cancelAnimationFrame(frame)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pin + scrub timeline" hint="scrub 0.55" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-tl-stage className="relative flex min-h-[360px] flex-col gap-2 p-3">
          <div
            data-tl-card
            className="mt-6 flex h-[96px] flex-col justify-center gap-2 rounded-lg border border-line-strong bg-surface px-3.5"
          >
            <div data-tl-layer className="flex h-3 w-2/3 rounded-xs bg-line-strong" />
            <div data-tl-layer className="flex h-3 w-full rounded-xs bg-primary/45" />
            <div data-tl-layer className="flex h-3 w-1/2 rounded-xs bg-accent/45" />
          </div>
          <p className="mt-10 text-[11px] leading-relaxed text-muted">
            One pinned card, one scrubbed timeline. Progress is the only clock in the room.
          </p>
        </div>
      </div>
    </div>
  )
}

function PinStickyStack() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const cards = Array.from(scope.querySelectorAll<HTMLElement>('[data-stack-card]'))
        if (cards.length < 2) return

        cards.forEach((card, index) => {
          gsap.set(card, { transformOrigin: 'center top' })

          ScrollTrigger.create({
            trigger: card,
            scroller: scrollerElement,
            start: 'top top',
            end: 'bottom top',
            pin: true,
            pinSpacing: false,
            anticipatePin: 1,
          })

          const next = cards[index + 1]
          if (!next) return

          gsap.to(card, {
            scale: 0.86,
            autoAlpha: 0.5,
            ease: 'none',
            scrollTrigger: {
              trigger: next,
              scroller: scrollerElement,
              start: 'top bottom',
              end: 'top top',
              scrub: 0.25,
            },
          })
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const steps = ['Scope', 'Draft', 'Review', 'Ship']

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="sticky stack · pinSpacing false" hint="scroll" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex flex-col gap-6 px-3 pt-4 pb-16">
          {steps.map((label, index) => (
            <div key={label} className="relative h-[74px]">
              <div
                data-stack-card
                className={
                  index === steps.length - 1
                    ? 'flex h-[74px] w-full items-center justify-between rounded-lg border border-primary/35 bg-primary-soft px-3.5'
                    : 'flex h-[74px] w-full items-center justify-between rounded-lg border border-line bg-surface px-3.5 shadow-md'
                }
              >
                <span className="font-display text-[14px] tracking-tight text-fg">{label}</span>
                <span className="font-mono text-[9px] text-subtle">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function PinHorizontalGallery() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const viewport = scope.querySelector<HTMLElement>('[data-gal-viewport]')
      const track = scope.querySelector<HTMLElement>('[data-gal-track]')
      if (!viewport || !track) return

      const distance = (): number => Math.max(0, track.scrollWidth - viewport.clientWidth)

      if (reduced) {
        gsap.set(track, { x: () => -distance() })
        return
      }

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: viewport,
            scroller: scrollerElement,
            start: 'top top',
            end: () => `+=${Math.max(220, distance() * 1.15)}`,
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        })

        timeline.to(track, { x: () => -distance(), ease: 'none' }, 0)

        const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh())
        return () => window.cancelAnimationFrame(frame)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const frames = ['Intake', 'Draft', 'Compose', 'Grade', 'Master', 'Archive']

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pin → horizontal" hint="ease none" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[200px] flex-col gap-2 px-3 pt-3">
          <p className="text-[11px] text-subtle">Vertical scroll becomes horizontal travel.</p>
          <div
            data-gal-viewport
            className="relative h-[104px] w-full overflow-hidden rounded-md border border-line bg-surface"
          >
            <div data-gal-track className="flex h-full w-max items-stretch gap-1.5 p-1.5">
              {frames.map((label, index) => (
                <div
                  key={label}
                  className="flex h-full w-[96px] shrink-0 flex-col justify-between rounded-sm border border-line bg-bg-alt p-2"
                >
                  <span className="font-mono text-[9px] text-subtle">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="font-display text-[12px] text-fg">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PinReleaseSnap() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-snap-stage]')
        const card = scope.querySelector<HTMLElement>('[data-snap-card]')
        const readout = scope.querySelector<HTMLElement>('[data-snap-readout]')
        const rail = scope.querySelector<HTMLElement>('[data-snap-rail]')
        if (!stage || !card) return

        const trigger = ScrollTrigger.create({
          trigger: stage,
          scroller: scrollerElement,
          start: 'top top',
          end: '+=280',
          pin: card,
          pinSpacing: true,
          anticipatePin: 1,
          snap: {
            snapTo: 0.5,
            duration: { min: 0.15, max: 0.4 },
            delay: 0.05,
            ease: 'power2.inOut',
          },
          onUpdate: (self) => {
            if (rail) gsap.set(rail, { scaleX: self.progress, transformOrigin: 'left center' })
            if (readout) {
              readout.textContent = `${String(Math.round(self.progress * 100)).padStart(3, '0')}%`
            }
          },
        })

        return () => trigger.kill()
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pin · snap on release" hint="snap 0.5" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-snap-stage className="relative flex min-h-[360px] flex-col gap-3 p-3">
          <div
            data-snap-card
            className="mt-4 flex h-[84px] flex-col justify-between rounded-lg border border-line-strong bg-surface px-3.5 py-3 shadow-md"
          >
            <span className="font-mono text-[9px] text-subtle">snap · power2.inOut</span>
            <span className="flex items-baseline gap-2">
              <span className="font-display text-[15px] tracking-tight text-fg">Two stops</span>
              <span data-snap-readout className="font-mono text-[10px] text-primary tabular-nums">
                000%
              </span>
            </span>
            <span className="h-1 w-full overflow-hidden rounded-pill bg-line">
              <span data-snap-rail className="block h-full w-full rounded-pill bg-primary" />
            </span>
          </div>
          <p className="mt-8 text-[11px] leading-relaxed text-muted">
            Scroll hard and let go — the pin settles on the nearer half instead of resting wherever
            the finger left it.
          </p>
        </div>
      </div>
    </div>
  )
}

function PinProgressIndicator() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const section = scope.querySelector<HTMLElement>('[data-ind-section]')
        const rail = scope.querySelector<HTMLElement>('[data-ind-rail]')
        const knob = scope.querySelector<HTMLElement>('[data-ind-knob]')
        const labels = Array.from(scope.querySelectorAll<HTMLElement>('[data-ind-label]'))
        if (!section || !rail || !knob || labels.length === 0) return

        gsap.set(rail, { scaleX: 0, transformOrigin: 'left center' })
        gsap.set(knob, { xPercent: -50 })

        ScrollTrigger.create({
          trigger: section,
          scroller: scrollerElement,
          start: 'top top',
          end: 'bottom bottom',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            gsap.set(rail, { scaleX: self.progress })
            gsap.set(knob, { left: `${self.progress * 100}%` })
            const active = Math.min(
              labels.length - 1,
              Math.floor(self.progress * labels.length * 0.999),
            )
            labels.forEach((label, index) => {
              label.classList.toggle('text-primary', index === active)
              label.classList.toggle('text-subtle', index !== active)
            })
          },
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const stages = ['Define', 'Draft', 'Review', 'Ship']

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pinned progress · onUpdate" hint="live" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-ind-section className="relative flex min-h-[340px] flex-col gap-3 p-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[9px] text-subtle">chapter progress</span>
            <span className="font-mono text-[9px] text-subtle">04 stages</span>
          </div>
          <div className="relative mt-2 h-4">
            <span className="absolute top-1.5 right-0 left-0 h-1 rounded-pill bg-line" />
            <span
              data-ind-rail
              className="absolute top-1.5 left-0 h-1 rounded-pill bg-primary"
            />
            <span
              data-ind-knob
              className="absolute top-0 left-0 size-4 rounded-full border border-primary bg-primary-soft"
            />
          </div>
          <div className="flex items-center justify-between">
            {stages.map((label) => (
              <span key={label} data-ind-label className="font-mono text-[9px] text-subtle">
                {label}
              </span>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2">
            {['Scope locked', 'Frames drafted', 'Notes resolved', 'Delivery queued'].map(
              (label) => (
                <div
                  key={label}
                  className="rounded-md border border-line bg-surface px-3 py-2.5 text-[11px] text-muted"
                >
                  {label}
                </div>
              ),
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function PinStickySidebar() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const wrapper = scope.querySelector<HTMLElement>('[data-side-wrap]')
        const sidebar = scope.querySelector<HTMLElement>('[data-side-bar]')
        if (!wrapper || !sidebar) return

        ScrollTrigger.create({
          trigger: wrapper,
          scroller: scrollerElement,
          start: 'top top',
          end: 'bottom bottom',
          pin: sidebar,
          pinSpacing: false,
          anticipatePin: 1,
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const notes = [
    { title: 'Brief', body: 'Three beats, one promise.' },
    { title: 'Draft', body: 'Cut to the spine.' },
    { title: 'Review', body: 'Silence the extras.' },
    { title: 'Ship', body: 'Export, archive, close.' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pinned sidebar" hint="pinSpacing false" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-side-wrap className="relative grid min-h-[340px] grid-cols-[84px_1fr] gap-2 p-3">
          <div
            data-side-bar
            className="flex h-[76px] flex-col justify-between rounded-lg border border-line-strong bg-surface px-2.5 py-2.5"
          >
            <span className="font-mono text-[9px] text-subtle">notes</span>
            <span className="font-display text-[13px] tracking-tight text-fg">Rail</span>
            <span className="h-1 w-8 rounded-pill bg-primary" />
          </div>
          <div className="flex flex-col gap-2">
            {notes.map((note) => (
              <div
                key={note.title}
                className="rounded-md border border-line bg-surface px-3 py-2.5"
              >
                <p className="text-[11px] text-fg">{note.title}</p>
                <p className="mt-0.5 text-[10px] leading-snug text-muted">{note.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function PinChapterMarker() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-marker-stage]')
        const marker = scope.querySelector<HTMLElement>('[data-marker-pin]')
        const body = scope.querySelector<HTMLElement>('[data-marker-body]')
        const numeral = scope.querySelector<HTMLElement>('[data-marker-num]')
        const title = scope.querySelector<HTMLElement>('[data-marker-title]')
        if (!stage || !marker || !body || !numeral || !title) return

        const chapters = ['Ground', 'Shape', 'Detail', 'Release']

        gsap.set(body, { transformOrigin: 'left center' })

        ScrollTrigger.create({
          trigger: stage,
          scroller: scrollerElement,
          start: 'top top',
          end: '+=260',
          pin: marker,
          pinSpacing: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            const index = Math.min(
              chapters.length - 1,
              Math.floor(self.progress * chapters.length * 0.999),
            )
            numeral.textContent = String(index + 1).padStart(2, '0')
            title.textContent = chapters[index]
            gsap.set(body, {
              scale: 1 - self.progress * 0.22,
              autoAlpha: 1 - self.progress * 0.5,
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
      <Meta label="pinned chapter marker" hint="01 → 04" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-marker-stage className="relative min-h-[360px] px-3 py-3">
          <div
            data-marker-pin
            className="flex h-[84px] w-[92px] items-stretch rounded-lg border border-line-strong bg-surface px-3 py-2.5 shadow-md"
          >
            <div data-marker-body className="flex w-full flex-col justify-between">
              <span data-marker-num className="font-display text-[22px] leading-none text-primary tabular-nums">
                01
              </span>
              <span data-marker-title className="font-mono text-[9px] text-fg">
                Ground
              </span>
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-2">
            {[
              'Frame the problem before the layout',
              'Reduce until the structure holds',
              'Tune the last five percent only',
              'Ship the smallest complete thing',
            ].map((label, index) => (
              <div
                key={label}
                className={
                  index === 0
                    ? 'rounded-md border border-primary/35 bg-primary-soft px-3 py-2.5 text-[11px] text-primary'
                    : 'rounded-md border border-line bg-surface px-3 py-2.5 text-[11px] text-muted'
                }
              >
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function PinSpacingCompare() {
  const root = useRef<HTMLDivElement>(null)
  const scrollerA = useRef<HTMLDivElement>(null)
  const scrollerB = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const first = scrollerA.current
      const second = scrollerB.current
      if (!scope || !first || !second) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const spaced = scope.querySelector<HTMLElement>('[data-space-true]')
        const tight = scope.querySelector<HTMLElement>('[data-space-false]')
        if (!spaced || !tight) return

        ScrollTrigger.create({
          trigger: spaced,
          scroller: first,
          start: 'top top',
          end: '+=110',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
        })

        ScrollTrigger.create({
          trigger: tight,
          scroller: second,
          start: 'top top',
          end: '+=110',
          pin: true,
          pinSpacing: false,
          anticipatePin: 1,
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const column = (
    attribute: string,
    label: string,
    tail: string,
    panelRef: RefObject<HTMLDivElement | null>,
  ) => (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[9px] text-subtle">pinSpacing {attribute}</span>
        <span className="font-mono text-[9px] text-muted">{label}</span>
      </div>
      <div
        ref={panelRef}
        className="relative h-[72px] w-full overflow-y-auto rounded-sm border border-line bg-bg-alt"
      >
        <div className="relative px-1.5 py-1.5">
          <div
            data-space={attribute}
            className="flex h-[26px] items-center rounded-sm border border-line-strong bg-surface px-2 font-mono text-[9px] text-fg"
          >
            pinned
          </div>
          <div className="mt-[14px] h-[18px] rounded-sm border border-dashed border-line-strong px-2 pt-0.5 font-mono text-[9px] text-subtle">
            next
          </div>
        </div>
        <div className="h-[120px]" />
      </div>
      <p className="text-[10px] leading-snug text-subtle">{tail}</p>
    </div>
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pinSpacing · true vs false" hint="scroll each" />
      <div className="grid h-[96px] w-full grid-cols-2 gap-2">
        {column('true', 'holds', 'A spacer reserves the scroll the pin consumes.', scrollerA)}
        {column('false', 'pushes', 'No spacer — the next block arrives immediately.', scrollerB)}
      </div>
    </div>
  )
}

function PinScrubScaleRotate() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-sr-stage]')
        const frame = scope.querySelector<HTMLElement>('[data-sr-frame]')
        const glyph = scope.querySelector<HTMLElement>('[data-sr-glyph]')
        if (!stage || !frame || !glyph) return

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            scroller: scrollerElement,
            start: 'top top',
            end: '+=240',
            pin: frame,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.4,
          },
        })

        timeline.fromTo(
          frame,
          { scale: 0.82, rotation: -6 },
          { scale: 1, rotation: 0, ease: 'none', duration: 1 },
          0,
        )
        timeline.fromTo(glyph, { scale: 0.7, autoAlpha: 0.4 }, { scale: 1.1, autoAlpha: 1, ease: 'none', duration: 1 }, 0)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pin · scrub scale + rotation" hint="ease none" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-sr-stage className="relative flex min-h-[360px] flex-col gap-2 p-3">
          <div className="mt-4 flex justify-center">
            <div
              data-sr-frame
              className="flex h-[96px] w-full items-center justify-center rounded-lg border border-line bg-elevated"
            >
              <div
                data-sr-glyph
                className="flex size-14 items-center justify-center rounded-md bg-gradient-to-br from-primary via-primary/50 to-accent/45"
              >
                <span className="font-display text-[13px] text-bg">01</span>
              </div>
            </div>
          </div>
          <p className="mt-8 text-[11px] leading-relaxed text-muted">
            Scale and rotation share one scrubbed range, so the pinned card settles on its own
            transform budget.
          </p>
        </div>
      </div>
    </div>
  )
}

function PinComparisonSlider() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const stage = scope.querySelector<HTMLElement>('[data-cmp-stage]')
      const frame = scope.querySelector<HTMLElement>('[data-cmp-frame]')
      const top = scope.querySelector<HTMLElement>('[data-cmp-top]')
      const handle = scope.querySelector<HTMLElement>('[data-cmp-handle]')
      if (!stage || !frame || !top || !handle) return

      const apply = (progress: number): void => {
        const pct = reduced ? 100 : progress * 100
        gsap.set(top, { clipPath: `inset(0 ${100 - pct}% 0 0)` })
        gsap.set(handle, { left: `${pct}%` })
      }

      if (reduced) {
        apply(1)
        return
      }

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        gsap.set(top, { clipPath: 'inset(0 100% 0 0)' })
        gsap.set(handle, { left: '0%' })

        ScrollTrigger.create({
          trigger: stage,
          scroller: scrollerElement,
          start: 'top top',
          end: '+=220',
          pin: frame,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: 0.35,
          onUpdate: (self) => apply(self.progress),
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pinned comparison wipe" hint="scrub 0.35" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-cmp-stage className="relative flex min-h-[340px] flex-col gap-2 p-3">
          <div
            data-cmp-frame
            className="relative mt-4 h-[96px] w-full overflow-hidden rounded-lg border border-line"
          >
            <div className="atlas-grid-bg absolute inset-0 bg-bg-alt" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-display text-[13px] text-subtle">grade · v1</span>
            </div>
            <div
              data-cmp-top
              className="absolute inset-0 bg-primary-soft"
            >
              <div className="atlas-dots-bg absolute inset-0 opacity-70" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-display text-[13px] text-primary">grade · v2</span>
              </div>
            </div>
            <span
              data-cmp-handle
              className="absolute top-0 bottom-0 left-0 w-px bg-primary"
            />
          </div>
          <p className="mt-8 text-[11px] leading-relaxed text-muted">
            The divider is pure scroll position — no drag, no pointer math, no state.
          </p>
        </div>
      </div>
    </div>
  )
}

function PinPlaybackTransport() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)

  const { contextSafe } = useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      const marker = scope?.querySelector<HTMLElement>('[data-play-marker]')
      const track = scope?.querySelector<HTMLElement>('[data-play-track]')
      if (!scope || !scrollerElement || !marker || !track) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const trigger = ScrollTrigger.create({
          trigger: track,
          scroller: scrollerElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.25,
          onUpdate: (self) => {
            const travel = Math.max(0, scrollerElement.scrollHeight - scrollerElement.clientHeight)
            gsap.set(marker, {
              y: self.progress * Math.max(0, travel - 14),
              autoAlpha: self.progress > 0.01 || travel === 0 ? 1 : 0,
            })
          },
        })

        return () => trigger.kill()
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const proxy = useRef({ v: 0 })

  const stop = contextSafe(() => {
    gsap.killTweensOf(proxy.current)
    setPlaying(false)
  })

  const toggle = contextSafe(() => {
    const scrollerElement = scroller.current
    if (!scrollerElement) return
    const max = Math.max(0, scrollerElement.scrollHeight - scrollerElement.clientHeight)

    if (playing) {
      stop()
      return
    }

    const remaining = Math.max(0, max - scrollerElement.scrollTop)
    proxy.current.v = scrollerElement.scrollTop
    gsap.to(proxy.current, {
      v: max,
      duration: Math.max(0.9, remaining / 80),
      ease: 'none',
      onUpdate: () => {
        scrollerElement.scrollTop = proxy.current.v
      },
      onComplete: () => setPlaying(false),
    })
    setPlaying(true)
  })

  const reset = contextSafe(() => {
    const scrollerElement = scroller.current
    if (!scrollerElement) return
    stop()
    scrollerElement.scrollTo({ top: 0, behavior: 'smooth' })
  })

  const frames = ['Open', 'Establish', 'Develop', 'Resolve', 'Close']

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pinned transport bar" hint="play / pause" />
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={toggle}
          className="rounded-sm border border-line-strong bg-surface px-2 py-1 font-mono text-[9px] text-fg transition-colors duration-200 hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          {playing ? 'pause' : 'play'}
        </button>
        <button
          type="button"
          onClick={reset}
          className="rounded-sm border border-line bg-surface px-2 py-1 font-mono text-[9px] text-muted transition-colors duration-200 hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          reset
        </button>
      </div>
      <div
        ref={scroller}
        className="relative h-[76px] w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-play-track className="relative flex h-[420px] flex-col gap-2 p-3">
          <div className="pointer-events-none absolute inset-y-0 right-2 z-10 w-1.5 rounded-pill bg-line/70">
            <div
              data-play-marker
              className="absolute top-0 left-0 h-3 w-full rounded-pill bg-primary"
            />
          </div>
          {frames.map((label, index) => (
            <div
              key={label}
              className={
                index === 1
                  ? 'rounded-md border border-primary/35 bg-primary-soft px-3 py-2.5 text-[11px] text-primary'
                  : 'rounded-md border border-line bg-surface px-3 py-2.5 text-[11px] text-muted'
              }
            >
              <span className="font-mono text-[9px] text-subtle">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="ml-2">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function PinNested() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const outer = scope.querySelector<HTMLElement>('[data-nest-outer]')
        const inner = scope.querySelector<HTMLElement>('[data-nest-inner]')
        const lane = scope.querySelector<HTMLElement>('[data-nest-lane]')
        const rows = Array.from(scope.querySelectorAll<HTMLElement>('[data-nest-row]'))
        if (!outer || !inner || !lane || rows.length === 0) return

        gsap.set(rows, { autoAlpha: 0, y: 18, transformOrigin: 'center center' })

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: outer,
            scroller: scrollerElement,
            start: 'top top',
            end: '+=220',
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.4,
          },
        })

        timeline.to(rows, { autoAlpha: 1, y: 0, ease: 'none', stagger: 0.08, duration: 1 }, 0)

        ScrollTrigger.create({
          trigger: lane,
          scroller: scrollerElement,
          start: 'top top',
          end: '+=140',
          pin: true,
          pinSpacing: false,
          anticipatePin: 1,
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const rows = ['Nested pins keep separate spacers', 'Inner pin uses pinSpacing false', 'Outer owns the scroll budget']

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="nested pins" hint="outer + inner" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-nest-outer className="relative min-h-[200px]">
          <div data-nest-lane className="absolute inset-x-0 top-0 px-3 pt-3">
            <div className="flex h-[76px] w-[120px] flex-col justify-between rounded-lg border border-line-strong bg-surface px-3 py-2.5 shadow-md">
              <span className="font-mono text-[9px] text-subtle">inner pin</span>
              <span className="font-display text-[13px] tracking-tight text-fg">Nested</span>
              <span className="h-1 w-10 rounded-pill bg-primary" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5 px-3 pt-32">
            {rows.map((label) => (
              <div
                key={label}
                data-nest-row
                className="rounded-md border border-line bg-surface px-3 py-2 text-[10px] text-muted"
              >
                {label}
              </div>
            ))}
          </div>
        </div>
        <div className="h-[200px]" />
      </div>
    </div>
  )
}

function PinEndCaps() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-cap-stage]')
        const core = scope.querySelector<HTMLElement>('[data-cap-core]')
        const before = scope.querySelector<HTMLElement>('[data-cap-before]')
        const after = scope.querySelector<HTMLElement>('[data-cap-after]')
        if (!stage || !core || !before || !after) return

        ScrollTrigger.create({
          trigger: core,
          scroller: scrollerElement,
          start: 'top top',
          end: '+=200',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
        })

        gsap.set(before, { autoAlpha: 1, y: 0 })
        gsap.set(after, { autoAlpha: 0, y: -20 })

        gsap
          .timeline({
            scrollTrigger: {
              trigger: stage,
              scroller: scrollerElement,
              start: 'top 62%',
              end: 'bottom 30%',
              scrub: 0.45,
            },
          })
          .to(before, { autoAlpha: 0.3, y: -14, ease: 'power2.in', duration: 0.35 }, 0.3)
          .fromTo(
            after,
            { autoAlpha: 0, y: -20 },
            { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 0.3 },
            0.7,
          )
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pinned end caps" hint="in → hold → out" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-cap-stage className="relative flex min-h-[400px] flex-col gap-6 px-3 py-4">
          <p data-cap-before className="text-[11px] leading-relaxed text-muted">
            Lead-in copy sits above the fold and dims as the panel takes over.
          </p>
          <div
            data-cap-core
            className="flex h-[88px] flex-col justify-between rounded-lg border border-line-strong bg-surface px-3.5 py-3 shadow-md"
          >
            <span className="font-mono text-[9px] text-subtle">held range · 200px</span>
            <span className="font-display text-[15px] tracking-tight text-fg">The hold</span>
            <span className="h-1 w-16 rounded-pill bg-primary" />
          </div>
          <p data-cap-after className="text-[11px] leading-relaxed text-muted">
            Release copy fades in once the pin is spent, so the section resolves instead of stopping.
          </p>
          <div className="rounded-md border border-line bg-surface px-3 py-2.5 text-[11px] text-subtle">
            Tail content the reader can actually scroll into.
          </div>
        </div>
      </div>
    </div>
  )
}

function PinHorizontalStepper() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const viewport = scope.querySelector<HTMLElement>('[data-step-viewport]')
      const track = scope.querySelector<HTMLElement>('[data-step-track]')
      const readout = scope.querySelector<HTMLElement>('[data-step-readout]')
      if (!viewport || !track) return

      const steps = Array.from(track.querySelectorAll<HTMLElement>('[data-step-item]'))
      const distance = (): number => Math.max(0, track.scrollWidth - viewport.clientWidth)

      const highlight = (progress: number): void => {
        const active = Math.min(
          steps.length - 1,
          Math.max(0, Math.round(progress * (steps.length - 1))),
        )
        steps.forEach((step, index) => {
          step.classList.toggle('border-primary/45', index === active)
          step.classList.toggle('bg-primary-soft', index === active)
          step.classList.toggle('text-primary', index === active)
          step.classList.toggle('border-line', index !== active)
          step.classList.toggle('bg-surface', index !== active)
          step.classList.toggle('text-fg', index !== active)
        })
        if (readout) {
          readout.textContent = `${String(active + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}`
        }
      }

      if (reduced) {
        gsap.set(track, { x: () => -distance() })
        highlight(1)
        return
      }

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: viewport,
            scroller: scrollerElement,
            start: 'top top',
            end: () => `+=${Math.max(200, distance() * 1.2)}`,
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.5,
            invalidateOnRefresh: true,
            snap: {
              snapTo: 1 / Math.max(1, steps.length - 1),
              duration: { min: 0.15, max: 0.4 },
              delay: 0.05,
              ease: 'power2.inOut',
            },
            onUpdate: (self) => highlight(self.progress),
          },
        })

        timeline.to(track, { x: () => -distance(), ease: 'none' }, 0)

        const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh())
        return () => window.cancelAnimationFrame(frame)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const steps = ['Define', 'Draft', 'Review', 'Ship', 'Retire']

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pinned horizontal stepper" hint="snap per step" />
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[200px] flex-col gap-2 px-3 pt-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[9px] text-subtle">workflow</span>
            <span data-step-readout className="font-mono text-[9px] text-primary tabular-nums">
              01 / 05
            </span>
          </div>
          <div
            data-step-viewport
            className="relative h-[92px] w-full overflow-hidden rounded-md border border-line bg-surface"
          >
            <div data-step-track className="flex h-full w-max items-stretch gap-1.5 p-1.5">
              {steps.map((label, index) => (
                <div
                  key={label}
                  data-step-item
                  className="flex h-full w-[92px] shrink-0 flex-col justify-between rounded-sm border border-line bg-surface p-2"
                >
                  <span className="font-mono text-[9px] text-subtle">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="font-display text-[12px] text-fg">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PinRefreshResize() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const frame = useRef(0)
  const [expanded, setExpanded] = useState(false)

  const { contextSafe } = useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      const track = scope?.querySelector<HTMLElement>('[data-refresh-track]')
      if (!scope || !scrollerElement || !track) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        ScrollTrigger.create({
          trigger: track,
          scroller: scrollerElement,
          start: 'top top',
          end: '+=180',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        })

        const observer = new ResizeObserver(() => {
          ScrollTrigger.refresh()
        })
        observer.observe(track)

        return () => observer.disconnect()
      })

      return () => {
        window.cancelAnimationFrame(frame.current)
        media.revert()
      }
    },
    { scope: root },
  )

  const toggle = contextSafe(() => {
    setExpanded((value) => !value)
    window.cancelAnimationFrame(frame.current)
    frame.current = window.requestAnimationFrame(() => ScrollTrigger.refresh())
  })

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <Meta label="pin · refresh on resize" hint={expanded ? 'tall' : 'short'} />
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={toggle}
          className="rounded-sm border border-line-strong bg-surface px-2 py-1 font-mono text-[9px] text-fg transition-colors duration-200 hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          {expanded ? 'collapse block' : 'insert block'}
        </button>
        <span className="font-mono text-[9px] text-subtle">invalidateOnRefresh</span>
      </div>
      <div
        ref={scroller}
        className="relative h-[76px] w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[260px] flex-col gap-2 p-3">
          <div
            data-refresh-track
            className="mt-2 flex h-[70px] w-full flex-col justify-between rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 shadow-md"
          >
            <span className="font-mono text-[9px] text-subtle">pinned</span>
            <span className="font-display text-[14px] tracking-tight text-fg">
              {expanded ? 'Range recalculated' : 'Range calibrated'}
            </span>
            <span className="h-1 w-14 rounded-pill bg-primary" />
          </div>
          {expanded ? (
            <div className="flex flex-col gap-2">
              <div className="rounded-md border border-line bg-surface px-3 py-2.5 text-[11px] text-muted">
                The inserted block pushed the tail down — refresh recalculated every start and end.
              </div>
              <div className="rounded-md border border-line bg-surface px-3 py-2.5 text-[11px] text-muted">
                A ResizeObserver on the track keeps the range honest on container resize.
              </div>
            </div>
          ) : null}
          <div className="rounded-md border border-dashed border-line px-3 py-2.5 text-[10px] text-subtle">
            tail content
          </div>
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'pin-vertical-hold',
    name: { zh: '纵向钉住', en: 'Vertical Pin' },
    description: {
      zh: '元素在滚动容器顶部停住直到行程耗尽，用 pinSpacing 预留这段滚动',
      en: 'The element holds at the top of its scroller until the range is spent, with pinSpacing reserving the travel',
    },
    category: 'pin',
    tags: ['pin', 'scroll', 'hold'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinVerticalHold,
  },
  {
    id: 'pin-scrub-timeline',
    name: { zh: '钉住 + 擦除时间线', en: 'Pinned Scrub Timeline' },
    description: {
      zh: '一个被 pin 住的容器里跑 scrub 时间线，滚动进度是唯一的时间来源',
      en: 'A scrubbed timeline runs inside a pinned container, leaving scroll progress as the only clock',
    },
    category: 'pin',
    tags: ['pin', 'scrub', 'timeline'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinScrubTimeline,
  },
  {
    id: 'pin-sticky-stack',
    name: { zh: '卡片堆叠', en: 'Sticky Stack' },
    description: {
      zh: '卡片以 pinSpacing false 依次钉住，下一张压上来时上一张缩放淡出',
      en: 'Cards pin in sequence with pinSpacing false, each scaling back as the next arrives',
    },
    category: 'pin',
    tags: ['pin', 'stack', 'pin-spacing'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinStickyStack,
  },
  {
    id: 'pin-horizontal-gallery',
    name: { zh: '钉住横向画廊', en: 'Pinned Horizontal Gallery' },
    description: {
      zh: '把竖向滚动映射成横向位移，ease 必须为 none 才能与手指同步',
      en: 'Vertical scroll becomes horizontal travel, with ease none so the track stays locked to the gesture',
    },
    category: 'pin',
    tags: ['pin', 'horizontal', 'scrub'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinHorizontalGallery,
  },
  {
    id: 'pin-release-snap',
    name: { zh: '松手吸附', en: 'Release Snap' },
    description: {
      zh: '钉住区段结束后用 snap 把滚动位置收敛到最近的刻度',
      en: 'Once the pinned range is spent, snap settles the scroll position on the nearest step',
    },
    category: 'pin',
    tags: ['pin', 'snap', 'release'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinReleaseSnap,
  },
  {
    id: 'pin-progress-indicator',
    name: { zh: '钉住进度指示器', en: 'Pinned Progress Indicator' },
    description: {
      zh: '被 pin 的区段用 onUpdate 把 self.progress 映射到轨道、节点与阶段高亮',
      en: 'The pinned section maps self.progress onto a rail, a knob and the active stage highlight',
    },
    category: 'pin',
    tags: ['pin', 'progress', 'indicator'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinProgressIndicator,
  },
  {
    id: 'pin-sticky-sidebar',
    name: { zh: '钉住侧栏', en: 'Pinned Sidebar' },
    description: {
      zh: '侧栏在右栏内容滚过期间保持固定，用 pinSpacing false 避免撑开布局',
      en: 'The sidebar holds while the right column scrolls, with pinSpacing false so the grid never inflates',
    },
    category: 'pin',
    tags: ['pin', 'sidebar', 'layout'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinStickySidebar,
  },
  {
    id: 'pin-chapter-marker',
    name: { zh: '钉住章节编号', en: 'Pinned Chapter Marker' },
    description: {
      zh: '固定的大号编号随进度切换章节名，并同步缩小淡出',
      en: 'A pinned numeral swaps the chapter name on progress while scaling back and fading',
    },
    category: 'pin',
    tags: ['pin', 'chapter', 'marker'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinChapterMarker,
  },
  {
    id: 'pin-spacing-compare',
    name: { zh: '占位对比', en: 'pinSpacing Compared' },
    description: {
      zh: '并排对比 pinSpacing true 与 false：占位符决定下一个区块是留白还是紧跟',
      en: 'pinSpacing true and false side by side, showing whether the next block gets room or arrives immediately',
    },
    category: 'pin',
    tags: ['pin', 'pin-spacing', 'compare'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinSpacingCompare,
  },
  {
    id: 'pin-scrub-scale-rotate',
    name: { zh: '钉住缩放旋转', en: 'Pinned Scale Rotate' },
    description: {
      zh: '在钉住区间内用 scrub 同时驱动 scale 与 rotation，收敛在自身变换预算内',
      en: 'A single scrubbed range drives both scale and rotation inside the pinned window',
    },
    category: 'pin',
    tags: ['pin', 'scrub', 'transform'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinScrubScaleRotate,
  },
  {
    id: 'pin-comparison-wipe',
    name: { zh: '钉住对比擦除', en: 'Pinned Comparison Wipe' },
    description: {
      zh: '被 pin 的画框用 clip-path 按滚动进度揭开前后对比，不需要任何指针逻辑',
      en: 'A pinned frame reveals the before and after with clip-path driven straight by scroll progress',
    },
    category: 'pin',
    tags: ['pin', 'clip', 'scrub'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinComparisonSlider,
  },
  {
    id: 'pin-transport-controls',
    name: { zh: '钉住播放控制条', en: 'Pinned Transport Bar' },
    description: {
      zh: '固定播放条通过代理对象补间滚动位置，让长时间线可以被按钮驱动',
      en: 'A pinned transport bar scrubs the scroll position through a proxy object so a long timeline can be driven by a button',
    },
    category: 'pin',
    tags: ['pin', 'control', 'timeline'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinPlaybackTransport,
  },
  {
    id: 'pin-nested',
    name: { zh: '嵌套钉住', en: 'Nested Pins' },
    description: {
      zh: '外层 pin 管滚动预算、内层 pin 用 pinSpacing false 贴合，二者互不干扰',
      en: 'An outer pin owns the scroll budget while an inner pin with pinSpacing false rides along',
    },
    category: 'pin',
    tags: ['pin', 'nested', 'pin-spacing'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinNested,
  },
  {
    id: 'pin-end-caps',
    name: { zh: '钉住首尾文字', en: 'Pinned End Caps' },
    description: {
      zh: '进入钉住区段前淡入引导语，走完行程后再淡出收束语',
      en: 'Lead-in copy fades in before the pin engages and release copy fades in once the range is spent',
    },
    category: 'pin',
    tags: ['pin', 'fade', 'range'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinEndCaps,
  },
  {
    id: 'pin-horizontal-stepper',
    name: { zh: '横向步进器', en: 'Horizontal Stepper' },
    description: {
      zh: '钉住的横向轨道按 scrub 前进，并用 snap 让每个刻度停得住',
      en: 'A pinned horizontal track advances on scrub and snaps so every step holds its position',
    },
    category: 'pin',
    tags: ['pin', 'horizontal', 'snap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinHorizontalStepper,
  },
  {
    id: 'pin-refresh-resize',
    name: { zh: '钉住与刷新', en: 'Pin And Refresh' },
    description: {
      zh: '布局变化后调用 ScrollTrigger.refresh 并用 ResizeObserver 兜底重算行程',
      en: 'ScrollTrigger.refresh runs after layout changes, with a ResizeObserver as a safety net',
    },
    category: 'pin',
    tags: ['pin', 'refresh', 'resize'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: PinRefreshResize,
  },
]

export default entries