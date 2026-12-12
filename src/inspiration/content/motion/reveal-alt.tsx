import { useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useReducedMotion } from '@/lib/hooks'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(ScrollTrigger, useGSAP, SplitText)

const ALLOW_MOTION = '(prefers-reduced-motion: no-preference)'

function Reveal2MaskDirections() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-r2-mask-stage]')
        if (!stage) return
        const panels = Array.from(stage.querySelectorAll<HTMLElement>('[data-r2-mask-panel]'))
        if (panels.length === 0) return

        const axes = ['scaleX', 'scaleX', 'scaleY', 'scaleY'] as const

        panels.forEach((panel, index) => {
          gsap.fromTo(
            panel,
            { [axes[index]]: 0 },
            {
              [axes[index]]: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: stage,
                scroller: scrollerElement,
                start: 'top top',
                end: 'bottom bottom',
                scrub: 0.45,
              },
            },
          )
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const labels = [
    { name: 'left', axis: 'scaleX', origin: 'left center' },
    { name: 'right', axis: 'scaleX', origin: 'right center' },
    { name: 'top', axis: 'scaleY', origin: 'center top' },
    { name: 'bottom', axis: 'scaleY', origin: 'center bottom' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>mask · 4 origins</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-r2-mask-stage
          className="relative grid min-h-[420px] grid-cols-2 content-center gap-2 p-3"
        >
          {labels.map((label, index) => (
            <div key={label.name} className="flex flex-col gap-1">
              <div className="relative h-[92px] overflow-hidden rounded-md border border-line bg-surface">
                <div
                  data-r2-mask-panel
                  style={{
                    transformOrigin: label.origin,
                    background:
                      index % 2 === 0
                        ? 'linear-gradient(135deg, var(--atlas-primary), transparent 78%)'
                        : 'linear-gradient(315deg, var(--atlas-accent), transparent 78%)',
                  }}
                  className="absolute inset-0 h-full w-full"
                />
                <div className="atlas-grid-bg absolute inset-0 opacity-60" />
                <span className="absolute bottom-1.5 left-2 font-mono text-[9px] text-fg">
                  {label.name}
                </span>
              </div>
              <span className="font-mono text-[9px] text-subtle">
                {label.axis} · {label.origin}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Reveal2BatchGrid() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const readoutRef = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      const readout = readoutRef.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const cards = Array.from(scope.querySelectorAll<HTMLElement>('[data-r2-batch-card]'))
        if (cards.length === 0) return
        gsap.set(cards, { autoAlpha: 0, y: 28, rotation: -3 })

        let seen = 0
        const total = cards.length

        ScrollTrigger.batch(cards, {
          scroller: scrollerElement,
          start: 'top 88%',
          batchMax: 2,
          interval: 0.18,
          onEnter: (batch) => {
            seen += batch.length
            if (readout) readout.textContent = `${String(seen).padStart(2, '0')}/${String(total).padStart(2, '0')}`
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              rotation: 0,
              duration: 0.62,
              stagger: 0.08,
              ease: 'power3.out',
              overwrite: true,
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
        <span>batch · max 2</span>
        <span ref={readoutRef} className="text-primary/70">
          00/08
        </span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative grid min-h-[440px] grid-cols-2 content-start gap-2 p-3">
          {Array.from({ length: 8 }, (_, index) => index).map((index) => (
            <div
              key={index}
              data-r2-batch-card
              className="flex h-[64px] flex-col justify-between rounded-md border border-line bg-surface px-2.5 py-2"
            >
              <span className="font-mono text-[9px] text-subtle">
                cell {String(index + 1).padStart(2, '0')}
              </span>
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
    </div>
  )
}

function Reveal2ScrubWidth() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-r2-width-stage]')
        if (!stage) return
        const bars = Array.from(stage.querySelectorAll<HTMLElement>('[data-r2-width-bar]'))
        if (bars.length === 0) return

        bars.forEach((bar, index) => {
          gsap.fromTo(
            bar,
            { width: '0%' },
            {
              width: '100%',
              ease: 'none',
              scrollTrigger: {
                trigger: bar,
                scroller: scrollerElement,
                start: `top ${88 - index * 6}%`,
                end: 'top 42%',
                scrub: 0.4,
              },
            },
          )
        })

        const label = scope.querySelector<HTMLElement>('[data-r2-width-label]')
        if (label) {
          gsap.fromTo(
            label,
            { autoAlpha: 0.2, x: -16 },
            {
              autoAlpha: 1,
              x: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: stage,
                scroller: scrollerElement,
                start: 'top top',
                end: 'bottom bottom',
                scrub: 0.5,
              },
            },
          )
        }
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const rows: Array<{ label: string; value: string }> = [
    { label: 'Bundle budget', value: '312 kB' },
    { label: 'First paint', value: '0.9 s' },
    { label: 'Interaction to paint', value: '64 ms' },
    { label: 'Layout shifts', value: '0.004' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>scrub · width</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-r2-width-stage
          className="relative flex min-h-[420px] flex-col justify-center gap-4 p-3"
        >
          {rows.map((row) => (
            <div key={row.label} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-fg">{row.label}</span>
                <span className="font-mono text-[10px] text-subtle">{row.value}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-pill bg-line">
                <div
                  data-r2-width-bar
                  className="h-full w-full rounded-pill bg-gradient-to-r from-primary to-accent"
                />
              </div>
            </div>
          ))}
          <p
            data-r2-width-label
            className="font-mono text-[10px] leading-relaxed text-muted"
          >
            width is animated, not scaleX, so the gradient never stretches.
          </p>
        </div>
      </div>
    </div>
  )
}

function Reveal2WordParagraph() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const paragraphRef = useRef<HTMLParagraphElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      const paragraph = paragraphRef.current
      if (!scope || !scrollerElement || !paragraph) return

      const media = gsap.matchMedia()
      let split: SplitText | null = null

      media.add(ALLOW_MOTION, () => {
        split = SplitText.create(paragraph, { type: 'words', mask: 'words' })
        gsap.set(split.words, { yPercent: 118, rotate: 4 })
        gsap.to(split.words, {
          yPercent: 0,
          rotate: 0,
          duration: 0.72,
          stagger: 0.028,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: paragraph,
            scroller: scrollerElement,
            start: 'top 88%',
            toggleActions: 'play none none none',
          },
        })

        return () => {
          split?.revert()
          split = null
        }
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>SplitText · words</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[380px] flex-col justify-center gap-3 p-3.5">
          <div className="h-16 rounded-md border border-line bg-surface/60" />
          <p
            ref={paragraphRef}
            className="text-balance font-display text-[15px] leading-[1.55] tracking-tight text-fg"
          >
            A mask per word means no glyph ever rises through a neighbour, and the stagger reads as
            one continuous sentence instead of a list.
          </p>
          <p className="text-[11px] leading-relaxed text-muted">
            SplitText runs inside matchMedia so the split is reverted the moment the query stops
            matching.
          </p>
        </div>
      </div>
    </div>
  )
}

function Reveal2RowBars() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const rows = Array.from(scope.querySelectorAll<HTMLElement>('[data-r2-bar-row]'))
        if (rows.length === 0) return

        rows.forEach((row, index) => {
          const bar = row.querySelector<HTMLElement>('[data-r2-bar-fill]')
          if (bar) {
            gsap.fromTo(
              bar,
              { scaleX: 0, transformOrigin: index % 2 === 0 ? 'left center' : 'right center' },
              {
                scaleX: 1,
                ease: 'power2.out',
                duration: 0.75,
                scrollTrigger: {
                  trigger: row,
                  scroller: scrollerElement,
                  start: 'top 93%',
                  toggleActions: 'play none none none',
                },
              },
            )
          }

          gsap.from(row, {
            autoAlpha: 0,
            y: 18,
            duration: 0.5,
            ease: 'power2.out',
            delay: 0.05,
            scrollTrigger: {
              trigger: row,
              scroller: scrollerElement,
              start: 'top 93%',
              toggleActions: 'play none none none',
            },
          })
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const rows: Array<{ name: string; owner: string; width: string }> = [
    { name: 'tokens.json', owner: 'core', width: '78%' },
    { name: 'theme.css', owner: 'core', width: '64%' },
    { name: 'motion.ts', owner: 'motion', width: '91%' },
    { name: 'charts.ts', owner: 'data', width: '52%' },
    { name: 'overlays.tsx', owner: 'ui', width: '85%' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>row · own trigger</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[420px] flex-col gap-2.5 p-3">
          {rows.map((row, index) => (
            <div
              key={row.name}
              data-r2-bar-row
              className="flex flex-col gap-1.5 rounded-md border border-line bg-surface px-3 py-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-fg">{row.name}</span>
                <span className="font-mono text-[9px] text-subtle">{row.owner}</span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-pill bg-line">
                <div
                  data-r2-bar-fill
                  style={{ width: row.width }}
                  className={
                    index % 2 === 0
                      ? 'h-full rounded-pill bg-primary'
                      : 'h-full rounded-pill bg-accent'
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Reveal2ReverseClean() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-r2-rev-stage]')
        if (!stage) return
        const layers = Array.from(stage.querySelectorAll<HTMLElement>('[data-r2-rev-layer]'))
        if (layers.length === 0) return

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            scroller: scrollerElement,
            start: 'top top',
            end: 'bottom bottom',
            toggleActions: 'play reverse play reverse',
          },
        })

        timeline
          .fromTo(
            layers[0] ?? null,
            { autoAlpha: 0, y: 40 },
            { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' },
          )
          .fromTo(
            layers[1] ?? null,
            { autoAlpha: 0, x: -34 },
            { autoAlpha: 1, x: 0, duration: 0.4, ease: 'power2.out' },
            0.1,
          )
          .fromTo(
            layers[2] ?? null,
            { scaleX: 0 },
            { scaleX: 1, duration: 0.4, ease: 'power2.inOut' },
            0.2,
          )
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>reverse · clean unwind</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-r2-rev-stage
          className="relative flex min-h-[420px] flex-col justify-center gap-2.5 p-3"
        >
          <div data-r2-rev-layer className="h-[104px] rounded-lg border border-line bg-surface p-3">
            <span className="font-display text-[14px] tracking-tight text-fg">
              One timeline, one trigger
            </span>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Three labelled steps resolve in sequence and unwind in the same order.
            </p>
          </div>
          <div
            data-r2-rev-layer
            className="flex h-[52px] items-center rounded-md border border-primary/30 bg-primary-soft px-3"
          >
            <span className="font-mono text-[10px] text-primary">step 02 · slides from the left</span>
          </div>
          <div data-r2-rev-layer className="h-[12px] w-full overflow-hidden rounded-pill bg-line">
            <div className="h-full w-full rounded-pill bg-gradient-to-r from-primary to-accent" />
          </div>
          <p className="pt-3 text-center font-mono text-[10px] text-subtle">
            scroll back — every step returns to its start value
          </p>
        </div>
      </div>
    </div>
  )
}

function Reveal2HorizontalReveal() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const trackScroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      const trackElement = trackScroller.current
      if (!scope || !scrollerElement || !trackElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const cards = Array.from(
          trackElement.querySelectorAll<HTMLElement>('[data-r2-h-card]'),
        )
        if (cards.length === 0) return
        gsap.set(cards, { autoAlpha: 0, scale: 0.9, yPercent: 18 })

        const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh())

        ScrollTrigger.create({
          scroller: trackElement,
          horizontal: true,
          trigger: trackElement.firstElementChild,
          start: 'left left',
          end: 'right right',
          onUpdate: (self) => {
            const visible = Math.min(cards.length, Math.round(self.progress * cards.length * 1.35))
            cards.slice(0, visible).forEach((card, index) => {
              gsap.to(card, {
                autoAlpha: 1,
                scale: 1,
                yPercent: 0,
                duration: 0.5,
                delay: index * 0.02,
                ease: 'power3.out',
                overwrite: true,
              })
            })
          },
        })

        return () => window.cancelAnimationFrame(frame)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const items: Array<{ title: string; meta: string }> = [
    { title: 'Tokens', meta: '92 refs' },
    { title: 'Motion', meta: '148 refs' },
    { title: 'Charts', meta: '64 refs' },
    { title: 'Overlays', meta: '37 refs' },
    { title: 'Layouts', meta: '81 refs' },
    { title: 'Type', meta: '26 refs' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>horizontal · trigger</span>
        <span className="text-primary/70">drag →</span>
      </div>
      <div className="relative flex h-28 w-full flex-col justify-center gap-1.5 rounded-md border border-line bg-bg-alt p-2.5">
        <p className="font-mono text-[9px] text-subtle">
          the scroller below is itself a ScrollTrigger scroller
        </p>
        <div
          ref={trackScroller}
          className="relative h-[68px] w-full overflow-x-auto overflow-y-hidden rounded-sm border border-line no-scrollbar"
        >
          <div className="flex h-full w-max items-stretch gap-2 px-1 py-1">
            {items.map((item, index) => (
              <div
                key={item.title}
                data-r2-h-card
                className={
                  index % 2 === 0
                    ? 'flex h-full w-[104px] shrink-0 flex-col justify-between rounded-sm border border-line bg-surface p-2'
                    : 'flex h-full w-[104px] shrink-0 flex-col justify-between rounded-sm border border-accent/30 bg-accent-soft p-2'
                }
              >
                <span className="font-mono text-[9px] text-subtle">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="font-display text-[12px] text-fg">{item.title}</span>
                <span className="font-mono text-[9px] text-muted">{item.meta}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Reveal2ImagePlaceholder() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const frames = Array.from(scope.querySelectorAll<HTMLElement>('[data-r2-img-frame]'))
        if (frames.length === 0) return

        frames.forEach((frame, index) => {
          const placeholder = frame.querySelector<HTMLElement>('[data-r2-img-placeholder]')
          const media_ = frame.querySelector<HTMLElement>('[data-r2-img-media]')

          if (placeholder) {
            gsap.fromTo(
              placeholder,
              { scale: 1 },
              {
                scale: 0.86,
                autoAlpha: 0,
                duration: 0.85,
                ease: 'power2.inOut',
                scrollTrigger: {
                  trigger: frame,
                  scroller: scrollerElement,
                  start: `top ${86 - index * 5}%`,
                  toggleActions: 'play none none none',
                },
              },
            )
          }

          if (media_) {
            gsap.fromTo(
              media_,
              { clipPath: 'inset(14% 14% 14% 14% round 10px)' },
              {
                clipPath: 'inset(0% 0% 0% 0% round 10px)',
                ease: 'power3.inOut',
                duration: 0.9,
                scrollTrigger: {
                  trigger: frame,
                  scroller: scrollerElement,
                  start: `top ${86 - index * 5}%`,
                  toggleActions: 'play none none none',
                },
              },
            )
          }
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const shots: Array<{ name: string; tone: string }> = [
    { name: 'Overview', tone: 'from-primary/55' },
    { name: 'Detail', tone: 'from-accent/50' },
    { name: 'Density', tone: 'from-primary/40' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>placeholder · scale down</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[400px] flex-col gap-3 p-3">
          {shots.map((shot) => (
            <div
              key={shot.name}
              data-r2-img-frame
              className="relative h-[128px] overflow-hidden rounded-md border border-line bg-bg-alt"
            >
              <div
                data-r2-img-placeholder
                className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_25%,var(--atlas-primary),transparent_72%)]"
              />
              <div
                data-r2-img-media
                className={`absolute inset-0 bg-gradient-to-br ${shot.tone} via-surface to-bg-alt`}
              >
                <div className="atlas-grid-bg absolute inset-0 opacity-70" />
                <div className="atlas-dots-bg absolute inset-0 opacity-40" />
              </div>
              <span className="absolute bottom-2 left-2.5 font-mono text-[10px] text-fg">
                {shot.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Reveal2CounterUnit() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const suffixRef = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      const value = readout.current
      if (!scope || !scrollerElement || !value) return
      const unit = scope.querySelector<HTMLElement>('[data-r2-unit-block]')
      if (!unit) return

      const target = 94
      const formatter = new Intl.NumberFormat('en-US')
      value.textContent = formatter.format(0)

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const state = { value: 0 }
        const lines = Array.from(unit.querySelectorAll<HTMLElement>('[data-r2-unit-line]'))
        gsap.set(lines, { autoAlpha: 0, y: 14 })
        if (suffixRef.current) gsap.set(suffixRef.current, { autoAlpha: 0, y: 8 })

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: unit,
            scroller: scrollerElement,
            start: 'top 84%',
            toggleActions: 'play none none none',
          },
        })

        timeline
          .to(state, {
            value: target,
            duration: 1.4,
            ease: 'power2.out',
            onUpdate: () => {
              value.textContent = formatter.format(Math.round(state.value))
            },
          })
          .to(
            value,
            { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' },
            0,
          )
          .to(
            suffixRef.current,
            { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' },
            0.12,
          )
          .to(lines, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.08, ease: 'power2.out' }, 0.2)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>counter · one unit</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[380px] flex-col gap-3 p-3">
          <div className="h-[64px] rounded-md border border-line bg-surface/60" />
          <div
            data-r2-unit-block
            className="rounded-lg border border-line bg-surface px-3.5 py-3"
          >
            <div className="flex items-baseline gap-2">
              <span
                ref={readout}
                className="font-display text-[30px] leading-none tracking-tight text-fg tabular-nums"
              >
                0
              </span>
              <span
                ref={suffixRef}
                className="font-mono text-[10px] text-primary"
              >
                % on time
              </span>
            </div>
            <div className="mt-2.5 flex flex-col gap-1">
              <span data-r2-unit-line className="block h-px w-full bg-line" />
              <span data-r2-unit-line className="block h-px w-3/4 bg-line" />
              <span data-r2-unit-line className="block h-px w-1/2 bg-line" />
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            Number, unit and rules sit on one timeline, so they resolve as a single object.
          </p>
        </div>
      </div>
    </div>
  )
}

function Reveal2ContainerAnimation() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      const viewportElement = viewport.current
      const trackElement = track.current
      if (!scope || !scrollerElement || !viewportElement || !trackElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const panels = Array.from(trackElement.querySelectorAll<HTMLElement>('[data-r2-ca-panel]'))
        if (panels.length === 0) return

        const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh())

        const rail = gsap.to(trackElement, {
          x: () => -(trackElement.scrollWidth - viewportElement.clientWidth),
          ease: 'none',
          scrollTrigger: {
            trigger: viewportElement,
            scroller: scrollerElement,
            start: 'top top',
            end: '+=320',
            scrub: 0.5,
          },
        })

        panels.forEach((panel) => {
          const body = panel.querySelector<HTMLElement>('[data-r2-ca-body]')
          const rule = panel.querySelector<HTMLElement>('[data-r2-ca-rule]')
          const base = {
            trigger: panel,
            containerAnimation: rail,
            start: 'left 88%',
            toggleActions: 'play none none none' as const,
          }

          if (body) {
            gsap.from(body, { autoAlpha: 0, y: 16, duration: 0.5, ease: 'power2.out', scrollTrigger: base })
          }
          if (rule) {
            gsap.from(rule, { scaleX: 0, duration: 0.6, ease: 'power2.out', scrollTrigger: base })
          }
        })

        return () => window.cancelAnimationFrame(frame)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const panels: Array<{ step: string; title: string; copy: string }> = [
    { step: '01', title: 'Collect', copy: 'Gather every source value first.' },
    { step: '02', title: 'Interpolate', copy: 'One range owns the whole rail.' },
    { step: '03', title: 'Commit', copy: 'Children read progress, not time.' },
    { step: '04', title: 'Settle', copy: 'Ease none keeps the mapping honest.' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>containerAnimation</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative min-h-[420px] p-3">
          <div
            ref={viewport}
            className="relative h-[116px] w-full overflow-hidden rounded-md border border-line bg-bg-alt"
          >
            <div ref={track} className="flex h-full w-max items-stretch gap-2 p-2">
              {panels.map((panel, index) => (
                <div
                  key={panel.step}
                  data-r2-ca-panel
                  className={
                    index % 2 === 0
                      ? 'flex h-full w-[128px] shrink-0 flex-col justify-between rounded-sm border border-line bg-surface p-2.5'
                      : 'flex h-full w-[128px] shrink-0 flex-col justify-between rounded-sm border border-primary/30 bg-primary-soft p-2.5'
                  }
                >
                  <span className="font-mono text-[9px] text-subtle">{panel.step}</span>
                  <span
                    data-r2-ca-body
                    className="font-display text-[13px] leading-tight text-fg"
                  >
                    {panel.title}
                  </span>
                  <span className="text-[10px] leading-snug text-muted">{panel.copy}</span>
                  <div className="h-1 w-full overflow-hidden rounded-pill bg-line">
                    <div data-r2-ca-rule className="h-full w-full rounded-pill bg-primary" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            The rail tween is handed to <span className="font-mono text-primary">containerAnimation</span>,
            so each panel reveals against horizontal position rather than a second scroll axis.
          </p>
        </div>
      </div>
    </div>
  )
}

function Reveal2SnapRows() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const sections = Array.from(scope.querySelectorAll<HTMLElement>('[data-r2-snap-row]'))
        if (sections.length === 0) return

        sections.forEach((section) => {
          const inner = section.querySelector<HTMLElement>('[data-r2-snap-inner]')
          if (!inner) return
          gsap.from(inner, {
            autoAlpha: 0,
            y: 26,
            duration: 0.6,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              scroller: scrollerElement,
              start: 'top 70%',
              toggleActions: 'play none none none',
            },
          })
        })

        const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh())
        return () => window.cancelAnimationFrame(frame)
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const rows: Array<{ title: string; copy: string }> = [
    { title: 'Align', copy: 'Snap points come from the grid, not magic numbers.' },
    { title: 'Measure', copy: 'Every row is the same height, so the cadence holds.' },
    { title: 'Reveal', copy: 'Each section owns one trigger boundary.' },
    { title: 'Settle', copy: 'Proximity snapping keeps long content scrollable.' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>snap-y · grid rows</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full snap-y snap-proximity overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex flex-col">
          {rows.map((row, index) => (
            <section
              key={row.title}
              data-r2-snap-row
              className="relative flex h-[104px] snap-start items-center border-b border-line/70 px-3.5 last:border-b-0"
            >
              <div data-r2-snap-inner className="flex w-full flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[9px] text-primary">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="h-px w-6 bg-line-strong" />
                </div>
                <span className="font-display text-[14px] tracking-tight text-fg">
                  {row.title}
                </span>
                <span className="text-[11px] leading-snug text-muted">{row.copy}</span>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

function Reveal2ClassToggle() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const [armed, setArmed] = useState(false)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      if (!armed) {
        gsap.set(scope.querySelectorAll<HTMLElement>('[data-r2-gate-item]'), {
          autoAlpha: 1,
          y: 0,
        })
        return
      }

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const items = Array.from(scope.querySelectorAll<HTMLElement>('[data-r2-gate-item]'))
        if (items.length === 0) return
        gsap.set(items, { autoAlpha: 0, y: 30 })

        ScrollTrigger.batch(items, {
          scroller: scrollerElement,
          start: 'top 90%',
          batchMax: 3,
          onEnter: (batch) => {
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: 0.6,
              stagger: 0.07,
              ease: 'power3.out',
              overwrite: true,
            })
          },
        })
      })

      return () => media.revert()
    },
    { scope: root, dependencies: [armed], revertOnUpdate: true },
  )

  const items: Array<{ name: string; state: string }> = [
    { name: 'boundary', state: 'armed' },
    { name: 'layout', state: 'armed' },
    { name: 'paint', state: 'armed' },
    { name: 'input', state: 'armed' },
    { name: 'storage', state: 'armed' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <span className="font-mono text-[10px] leading-none text-subtle">gated on class</span>
        <button
          type="button"
          onClick={() => setArmed((value) => !value)}
          className="rounded-pill border border-line-strong px-2.5 py-1 font-mono text-[9px] text-fg transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {armed ? 'disarm' : 'arm'}
        </button>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[380px] flex-col gap-2.5 p-3">
          {items.map((item) => (
            <div
              key={item.name}
              data-r2-gate-item
              className="flex h-[44px] items-center justify-between rounded-md border border-line bg-surface px-3"
            >
              <span className="font-mono text-[11px] text-fg">{item.name}</span>
              <span
                className={
                  armed
                    ? 'rounded-pill bg-primary-soft px-2 py-0.5 font-mono text-[9px] text-primary'
                    : 'rounded-pill bg-line/70 px-2 py-0.5 font-mono text-[9px] text-muted'
                }
              >
                {armed ? item.state : 'idle'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Reveal2ReducedMotion() {
  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      if (reduced) {
        gsap.set(scope.querySelectorAll<HTMLElement>('[data-r2-rm-item]'), {
          autoAlpha: 1,
          y: 0,
          scale: 1,
        })
        return
      }

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const items = Array.from(scope.querySelectorAll<HTMLElement>('[data-r2-rm-item]'))
        if (items.length === 0) return
        gsap.set(items, { autoAlpha: 0, y: 26, scale: 0.96 })
        ScrollTrigger.batch(items, {
          scroller: scrollerElement,
          start: 'top 90%',
          batchMax: 3,
          onEnter: (batch) => {
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.55,
              stagger: 0.06,
              ease: 'power3.out',
              overwrite: true,
            })
          },
        })
      })

      return () => media.revert()
    },
    { scope: root, dependencies: [reduced] },
  )

  const items = ['prefers-reduced-motion', 'end state rendered', 'no transforms', 'content intact']

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>reduced motion</span>
        <span className={reduced ? 'text-warning' : 'text-primary'}>
          {reduced ? 'reduce · static' : 'no-preference · scroll'}
        </span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[360px] flex-col gap-2.5 p-3">
          {items.map((item) => (
            <div
              key={item}
              data-r2-rm-item
              className="flex h-[46px] items-center justify-between rounded-md border border-line bg-surface px-3"
            >
              <span className="text-[11px] text-fg">{item}</span>
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Reveal2StaggerOrigins() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const groups = Array.from(scope.querySelectorAll<HTMLElement>('[data-r2-origin-group]'))
        if (groups.length === 0) return

        const starts: Record<string, string> = {
          start: 'top bottom',
          center: 'top center',
          end: 'top top',
          edges: 'top 96%',
        }
        const froms: Record<string, 'start' | 'center' | 'end' | 'edges'> = {
          start: 'start',
          center: 'center',
          end: 'end',
          edges: 'edges',
        }

        groups.forEach((group) => {
          const name = group.dataset.r2OriginGroup ?? 'start'
          const chips = Array.from(group.querySelectorAll<HTMLElement>('[data-r2-origin-chip]'))
          if (chips.length === 0) return
          gsap.set(chips, { autoAlpha: 0, scale: 0.7 })

          gsap.to(chips, {
            autoAlpha: 1,
            scale: 1,
            duration: 0.5,
            ease: 'back.out(1.7)',
            stagger: { each: 0.05, from: froms[name] ?? 'start' },
            scrollTrigger: {
              trigger: group,
              scroller: scrollerElement,
              start: starts[name] ?? 'top bottom',
              toggleActions: 'play none none none',
            },
          })
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const groups: Array<{ name: string; label: string }> = [
    { name: 'start', label: 'from: start' },
    { name: 'center', label: 'from: center' },
    { name: 'end', label: 'from: end' },
    { name: 'edges', label: 'from: edges' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>stagger origins</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[420px] flex-col gap-3 p-3">
          {groups.map((group) => (
            <div
              key={group.name}
              data-r2-origin-group={group.name}
              className="rounded-md border border-line bg-surface px-3 py-2.5"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] text-fg">{group.label}</span>
                <span className="font-mono text-[9px] text-subtle">
                  start: {group.name === 'center' ? 'top center' : `top ${group.name === 'end' ? 'top' : group.name === 'edges' ? '96%' : 'bottom'}`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                {Array.from({ length: 7 }, (_, index) => index).map((index) => (
                  <span
                    key={index}
                    data-r2-origin-chip
                    className={
                      index % 2 === 0
                        ? 'size-3 rounded-xs bg-primary'
                        : 'size-3 rounded-full bg-line-strong'
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Reveal2OnceVsToggle() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const once = Array.from(scope.querySelectorAll<HTMLElement>('[data-r2-once-item]'))
        const toggle = Array.from(scope.querySelectorAll<HTMLElement>('[data-r2-toggle-item]'))
        gsap.set([...once, ...toggle], { autoAlpha: 0, y: 26 })

        once.forEach((item) => {
          gsap.to(item, {
            autoAlpha: 1,
            y: 0,
            duration: 0.55,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: item,
              scroller: scrollerElement,
              start: 'top 92%',
              once: true,
            },
          })
        })

        toggle.forEach((item) => {
          gsap.to(item, {
            autoAlpha: 1,
            y: 0,
            duration: 0.55,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: item,
              scroller: scrollerElement,
              start: 'top 92%',
              end: 'bottom 55%',
              toggleActions: 'play reverse play reverse',
            },
          })
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>once vs toggle</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative grid min-h-[420px] grid-cols-2 content-start gap-2 p-3">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[9px] text-primary">once: true</span>
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                data-r2-once-item
                className="flex h-[56px] items-center rounded-md border border-line bg-surface px-2.5"
              >
                <span className="font-mono text-[10px] text-fg">
                  once {String(index + 1).padStart(2, '0')}
                </span>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[9px] text-accent">toggle reverse</span>
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                data-r2-toggle-item
                className="flex h-[56px] items-center rounded-md border border-line bg-surface px-2.5"
              >
                <span className="font-mono text-[10px] text-fg">
                  toggle {String(index + 1).padStart(2, '0')}
                </span>
              </div>
            ))}
          </div>
          <p className="col-span-2 pt-2 text-[11px] leading-relaxed text-muted">
            The left column never undoes; the right column unwinds and replays with every pass.
          </p>
        </div>
      </div>
    </div>
  )
}

function Reveal2FullBleedMask() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const section = scope.querySelector<HTMLElement>('[data-r2-fb-section]')
        if (!section) return
        const window_ = section.querySelector<HTMLElement>('[data-r2-fb-window]')
        const layer = section.querySelector<HTMLElement>('[data-r2-fb-layer]')
        if (!window_ || !layer) return

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            scroller: scrollerElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.5,
          },
        })

        timeline
          .fromTo(
            window_,
            { clipPath: 'inset(0% 0% 100% 0% round 8px)' },
            { clipPath: 'inset(0% 0% 0% 0% round 8px)', ease: 'none', duration: 1 },
            0,
          )
          .fromTo(
            layer,
            { yPercent: -12, scale: 1.2 },
            { yPercent: 12, scale: 1.2, ease: 'none', duration: 1 },
            0,
          )
          .fromTo(
            section.querySelector<HTMLElement>('[data-r2-fb-copy]'),
            { y: 26, autoAlpha: 0.15 },
            { y: -26, autoAlpha: 1, ease: 'none', duration: 1 },
            0,
          )
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>full bleed · mask</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-r2-fb-section className="relative min-h-[420px] w-full p-3">
          <div
            data-r2-fb-window
            className="relative h-[200px] w-full overflow-hidden rounded-lg border border-line bg-bg-alt"
          >
            <div
              data-r2-fb-layer
              className="absolute inset-0 h-full w-full bg-gradient-to-br from-primary/55 via-surface to-accent/45"
            >
              <div className="atlas-grid-bg absolute inset-0 opacity-70" />
              <div className="atlas-dots-bg absolute inset-0 opacity-40" />
            </div>
            <div
              data-r2-fb-copy
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-bg/90 to-transparent p-3"
            >
              <span className="font-display text-[16px] tracking-tight text-fg">
                Oversized, masked, drifting
              </span>
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            The mask opens vertically while the layer drifts behind it — the edge is never visible
            because the layer is pre-scaled to 1.2.
          </p>
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'reveal2-mask-four-directions',
    name: { zh: '四向遮罩揭示', en: 'Masked From Four Directions' },
    description: {
      zh: '四个面板分别以左右上下为 transform-origin 缩放遮罩，共享同一条 scrub 区间',
      en: 'Four panels scale their mask from left, right, top and bottom origins across one scrub range',
    },
    category: 'reveal',
    tags: ['mask', 'scroll', 'scrub'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2MaskDirections,
  },
  {
    id: 'reveal2-batch-grid-capped',
    name: { zh: '限流网格批次', en: 'Capped Grid Batch' },
    description: {
      zh: 'batchMax 限制每批只进两个元素，并实时汇报已揭示数量',
      en: 'batchMax lets only two cells through per pass while a live readout tracks the count',
    },
    category: 'reveal',
    tags: ['batch', 'grid', 'scroll'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2BatchGrid,
  },
  {
    id: 'reveal2-scrub-width-bar',
    name: { zh: '宽度擦除进度', en: 'Scrubbed Width Reveal' },
    description: {
      zh: '直接补间 width 而非 scaleX，让渐变填充条不发生拉伸变形',
      en: 'Animating width instead of scaleX keeps the gradient inside each fill bar undistorted',
    },
    category: 'reveal',
    tags: ['width', 'scrub', 'progress'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2ScrubWidth,
  },
  {
    id: 'reveal2-word-mask-paragraph',
    name: { zh: '逐词遮罩段落', en: 'Per Word Mask' },
    description: {
      zh: 'SplitText 以 mask: words 拆词，每个词在独立遮罩内上推并带轻微旋转',
      en: 'SplitText with mask: words lifts each word inside its own clip with a small rotation',
    },
    category: 'reveal',
    tags: ['text', 'split', 'mask'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2WordParagraph,
  },
  {
    id: 'reveal2-row-bar-wipe',
    name: { zh: '行内进度条擦除', en: 'Row Bar Wipe' },
    description: {
      zh: '列表每行以自己的触发边界擦除进度条，奇偶行分别从左右展开',
      en: 'Each row wipes its own bar from its own trigger boundary, alternating left and right origins',
    },
    category: 'reveal',
    tags: ['list', 'stagger', 'progress'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2RowBars,
  },
  {
    id: 'reveal2-reverse-unwind',
    name: { zh: '可逆时间线', en: 'Reversible Timeline' },
    description: {
      zh: '一条时间线用 play reverse play reverse 驱动，回滚时按原序退回起始值',
      en: 'One timeline driven by play reverse play reverse unwinds in the same order on scroll back',
    },
    category: 'reveal',
    tags: ['timeline', 'reverse', 'scroll'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2ReverseClean,
  },
  {
    id: 'reveal2-horizontal-scroller',
    name: { zh: '横向滚动揭示', en: 'Horizontal Scroller Reveal' },
    description: {
      zh: '把一个 overflow-x 容器直接交给 ScrollTrigger 当 scroller，按横向进度揭示卡片',
      en: 'An overflow-x container is handed to ScrollTrigger as the scroller and drives reveals from horizontal progress',
    },
    category: 'reveal',
    tags: ['horizontal', 'scroller', 'scroll'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2HorizontalReveal,
  },
  {
    id: 'reveal2-image-placeholder-scale',
    name: { zh: '占位图缩放交接', en: 'Placeholder Hand Off' },
    description: {
      zh: '占位色块先缩到 0.86 并淡出，同时真实画面用 clip-path inset 展开完成交接',
      en: 'A placeholder colour scales to 0.86 and fades as the real surface opens with a clip-path inset',
    },
    category: 'reveal',
    tags: ['media', 'placeholder', 'clip'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2ImagePlaceholder,
  },
  {
    id: 'reveal2-counter-unit-block',
    name: { zh: '计数整体揭示', en: 'Counter As One Unit' },
    description: {
      zh: '数字、单位与分隔线挂在同一条时间线上，作为一个整体按序落位',
      en: 'Number, unit and rules share one timeline so the whole stat block resolves as a single object',
    },
    category: 'reveal',
    tags: ['counter', 'timeline', 'number'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2CounterUnit,
  },
  {
    id: 'reveal2-container-animation',
    name: { zh: '容器动画驱动揭示', en: 'Container Animation Reveal' },
    description: {
      zh: '把横向轨道补间交给 containerAnimation，让子元素按水平位置而非另一条滚动轴揭示',
      en: 'The horizontal rail tween is passed as containerAnimation so children reveal by horizontal position',
    },
    category: 'reveal',
    tags: ['container', 'horizontal', 'timeline'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2ContainerAnimation,
  },
  {
    id: 'reveal2-snap-grid-rows',
    name: { zh: '网格行吸附揭示', en: 'Snap Grid Rows' },
    description: {
      zh: '滚动容器开启 snap-y，每个等高行节拍统一并各自持有一个触发边界',
      en: 'The scroller sets snap-y so evenly sized rows share a cadence and each holds one trigger boundary',
    },
    category: 'reveal',
    tags: ['snap', 'grid', 'scroll'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2SnapRows,
  },
  {
    id: 'reveal2-class-toggle-gate',
    name: { zh: '类名开关门控', en: 'Class Toggle Gate' },
    description: {
      zh: '只有在开关打开状态下才创建批次触发器，关闭时还原为静态终态',
      en: 'Batch triggers only exist while the toggle is armed, and reverting leaves a static end state',
    },
    category: 'reveal',
    tags: ['toggle', 'batch', 'state'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2ClassToggle,
  },
  {
    id: 'reveal2-reduced-motion-end',
    name: { zh: '减弱动效终态', en: 'Reduced Motion End State' },
    description: {
      zh: '读取 useReducedMotion，开启减弱动效时直接渲染终态而不创建任何补间',
      en: 'useReducedMotion short-circuits the tween entirely and renders the finished state instead',
    },
    category: 'reveal',
    tags: ['reduced-motion', 'accessibility', 'batch'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2ReducedMotion,
  },
  {
    id: 'reveal2-stagger-origins',
    name: { zh: '错峰起点四选', en: 'Stagger Origins' },
    description: {
      zh: '同一组件用 start、center、end、edges 四种错峰起点并配不同的触发位置',
      en: 'One component staggered from start, center, end and edges, each with its own trigger position',
    },
    category: 'reveal',
    tags: ['stagger', 'origin', 'scroll'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2StaggerOrigins,
  },
  {
    id: 'reveal2-once-vs-toggle',
    name: { zh: '单次与可逆对比', en: 'Once Versus Toggle' },
    description: {
      zh: '并排对比 once: true 与 toggleActions 双向播放在回滚时的差异',
      en: 'A side-by-side comparison of once: true against toggleActions both ways on scroll back',
    },
    category: 'reveal',
    tags: ['once', 'toggle', 'compare'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2OnceVsToggle,
  },
  {
    id: 'reveal2-fullbleed-mask-drift',
    name: { zh: '全幅遮罩视差揭示', en: 'Full Bleed Mask Reveal' },
    description: {
      zh: '遮罩自下而上打开的同时背景层在遮罩内做视差漂移，预放大 1.2 倍避免露边',
      en: 'A mask opens from the bottom while the layer drifts behind it, pre-scaled to 1.2 so no edge shows',
    },
    category: 'reveal',
    tags: ['mask', 'parallax', 'scrub'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Reveal2FullBleedMask,
  },
]

export default entries
