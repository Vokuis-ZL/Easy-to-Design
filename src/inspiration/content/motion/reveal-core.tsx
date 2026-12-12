import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const ALLOW_MOTION = '(prefers-reduced-motion: no-preference)'

function RevealBatchStagger() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const rows = Array.from(scope.querySelectorAll<HTMLElement>('[data-batch-row]'))
        if (rows.length === 0) return
        gsap.set(rows, { autoAlpha: 0, y: 26, scale: 0.96 })

        ScrollTrigger.batch(rows, {
          scroller: scrollerElement,
          start: 'top 92%',
          interval: 0.14,
          batchMax: 3,
          onEnter: (batch) => {
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              scale: 1,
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
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>batch · stagger</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[380px] flex-col gap-3 p-3">
          {['Overview', 'Signals', 'Latency', 'Throughput', 'Errors', 'Retention'].map(
            (label, index) => (
              <div
                key={label}
                data-batch-row
                className="flex items-center justify-between rounded-lg border border-line bg-surface px-3 py-2.5"
              >
                <span className="text-[12px] text-fg">{label}</span>
                <span className="font-mono text-[10px] text-subtle">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  )
}

function RevealFadeUpToggle() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const items = Array.from(scope.querySelectorAll<HTMLElement>('[data-toggle-item]'))
        if (items.length === 0) return
        gsap.set(items, { autoAlpha: 0, y: 34 })

        items.forEach((item) => {
          gsap.to(item, {
            autoAlpha: 1,
            y: 0,
            duration: 0.65,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: item,
              scroller: scrollerElement,
              start: 'top 92%',
              end: 'bottom 60%',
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
        <span>toggleActions · reverse</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[400px] flex-col gap-6 p-3">
          {['Play on enter, reverse on leave', 'The same pair runs backwards', 'Re-entering replays from zero', 'Scroll back to undo every step'].map(
            (label, index) => (
              <div key={label} data-toggle-item>
                <div className="rounded-md border border-line bg-surface px-3 py-2.5">
                  <p className="text-[12px] leading-snug text-fg">{label}</p>
                </div>
                <p className="mt-1.5 pl-1 font-mono text-[10px] text-subtle">
                  block {String(index + 1).padStart(2, '0')}
                </p>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  )
}

function RevealScrubRise() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-scrub-stage]')
        if (!stage) return
        const blocks = Array.from(stage.querySelectorAll<HTMLElement>('[data-scrub-block]'))
        if (blocks.length === 0) return

        gsap.fromTo(
          blocks,
          { autoAlpha: 0.1, y: 72 },
          {
            autoAlpha: 1,
            y: 0,
            ease: 'none',
            stagger: 0.06,
            scrollTrigger: {
              trigger: stage,
              scroller: scrollerElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.55,
            },
          },
        )
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>scrub · opacity + y</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div
          data-scrub-stage
          className="relative flex min-h-[420px] flex-col justify-center gap-5 px-4 py-6"
        >
          {['Scroll progress', 'Drives every property', 'No easing to fight', 'Position only'].map(
            (label) => (
              <div
                key={label}
                data-scrub-block
                className="rounded-lg border border-line bg-surface px-3 py-3"
              >
                <p className="font-display text-[13px] leading-snug text-fg">{label}</p>
                <span className="mt-1.5 block h-px w-full bg-line" />
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  )
}

function RevealLinesSplit() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const block = scope.querySelector<HTMLElement>('[data-line-block]')
        if (!block) return
        const lines = Array.from(block.querySelectorAll<HTMLElement>('[data-line]'))
        if (lines.length === 0) return

        gsap.set(lines, { yPercent: 112 })
        gsap.to(lines, {
          yPercent: 0,
          duration: 0.78,
          stagger: 0.09,
          ease: 'power4.out',
          scrollTrigger: {
            trigger: block,
            scroller: scrollerElement,
            start: 'top 88%',
            toggleActions: 'play none none none',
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
        <span>line by line</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[360px] flex-col gap-3 p-3">
          <div data-line-block className="rounded-lg border border-line bg-surface p-3.5">
            {['Motion is not', 'decoration.', 'It is the grammar', 'of state and time.'].map((line) => (
              <div key={line} className="overflow-hidden pb-[2px]">
                <span
                  data-line
                  className="block font-display text-[15px] leading-[1.5] tracking-tight text-fg"
                >
                  {line}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            Each line lives in its own overflow clip, so the mask never breaks between rows.
          </p>
        </div>
      </div>
    </div>
  )
}

function RevealGridBatch() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const cards = Array.from(scope.querySelectorAll<HTMLElement>('[data-grid-card]'))
        if (cards.length === 0) return
        gsap.set(cards, { autoAlpha: 0, y: 32, scale: 0.94 })

        ScrollTrigger.batch(cards, {
          scroller: scrollerElement,
          start: 'top 90%',
          batchMax: 4,
          interval: 0.16,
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
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>batchMax · 4</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative grid min-h-[420px] grid-cols-2 content-start gap-2 p-3">
          {Array.from({ length: 10 }, (_, index) => index).map((index) => (
            <div
              key={index}
              data-grid-card
              className="flex h-[52px] flex-col justify-between rounded-md border border-line bg-surface px-2.5 py-2"
            >
              <span
                className={
                  index % 3 === 0
                    ? 'h-1 w-8 rounded-pill bg-primary'
                    : 'h-1 w-10 rounded-pill bg-line-strong'
                }
              />
              <span className="font-mono text-[9px] text-subtle">
                {String(index + 1).padStart(2, '0')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function RevealRotateAlternate() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const cards = Array.from(scope.querySelectorAll<HTMLElement>('[data-rotate-card]'))
        if (cards.length === 0) return

        cards.forEach((card, index) => {
          const even = index % 2 === 0
          gsap.fromTo(
            card,
            { autoAlpha: 0, x: even ? -54 : 54, rotation: even ? -8 : 8 },
            {
              autoAlpha: 1,
              x: 0,
              rotation: 0,
              duration: 0.7,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: card,
                scroller: scrollerElement,
                start: 'top 90%',
                toggleActions: 'play none none reverse',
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
        <span>rotate · alternate</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[400px] flex-col gap-4 p-3">
          {Array.from({ length: 5 }, (_, index) => index).map((index) => (
            <div
              key={index}
              data-rotate-card
              className={
                index % 2 === 0
                  ? 'flex h-14 items-center gap-3 rounded-lg border border-line bg-surface pr-3 pl-3.5'
                  : 'flex h-14 items-center justify-end gap-3 rounded-lg border border-primary/35 bg-primary-soft px-3.5'
              }
            >
              <span
                className={
                  index % 2 === 0
                    ? 'font-display text-[13px] text-fg'
                    : 'font-display text-[13px] text-primary'
                }
              >
                {index % 2 === 0 ? 'enters from left' : 'enters from right'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function RevealClipWipe() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const panels = Array.from(scope.querySelectorAll<HTMLElement>('[data-wipe-panel]'))
        if (panels.length === 0) return

        panels.forEach((panel, index) => {
          const hidden =
            index % 3 === 1
              ? 'inset(0% 0% 0% 100%)'
              : index % 3 === 2
                ? 'inset(100% 0% 0% 0%)'
                : 'inset(0% 100% 0% 0%)'

          gsap.fromTo(
            panel,
            { clipPath: hidden },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              ease: 'power2.inOut',
              duration: 1,
              scrollTrigger: {
                trigger: panel,
                scroller: scrollerElement,
                start: 'top 88%',
                end: 'top 46%',
                scrub: 0.4,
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
        <span>clip-path wipe</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[380px] flex-col gap-3 p-3">
          {['left', 'right', 'down'].map((edge, index) => (
            <div
              key={edge}
              data-wipe-panel
              className="relative h-[104px] overflow-hidden rounded-lg border border-line bg-surface"
            >
              <div className="atlas-grid-bg absolute inset-0 opacity-70" />
              <div className="relative flex h-full flex-col justify-between p-3">
                <span className="font-mono text-[9px] text-subtle">wipe · {edge}</span>
                <span className="font-display text-[13px] text-fg">
                  {index === 0 ? 'left to right' : index === 1 ? 'right to left' : 'top to bottom'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function RevealScalePin() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const stage = scope.querySelector<HTMLElement>('[data-scale-stage]')
        const card = scope.querySelector<HTMLElement>('[data-scale-card]')
        if (!stage || !card) return

        gsap.set(card, { scale: 2.1, autoAlpha: 0.2, transformOrigin: 'center center' })
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            scroller: scrollerElement,
            start: 'top 82%',
            end: '+=210',
            pin: card,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.5,
          },
        })
        timeline.to(card, { scale: 1, autoAlpha: 1, ease: 'power2.out', duration: 1 }, 0)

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
        <span>pin · scale 2.1 → 1</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-scale-stage className="relative mx-3 flex min-h-[360px] flex-col justify-center py-6">
          <div
            data-scale-card
            className="h-[124px] w-full rounded-lg border border-line bg-gradient-to-br from-primary/75 via-primary/35 to-accent/45 shadow-glow"
          />
          <p className="mt-10 text-center font-mono text-[10px] leading-relaxed text-subtle">
            pinned while scrubbing
          </p>
        </div>
      </div>
    </div>
  )
}

function RevealCounter() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const readout = scope.querySelector<HTMLElement>('[data-counter-value]')
      const rule = scope.querySelector<HTMLElement>('[data-counter-rule]')
      const block = scope.querySelector<HTMLElement>('[data-counter-block]')
      if (!readout || !block) return

      const total = 12840
      const format = new Intl.NumberFormat('en-US')
      readout.textContent = format.format(0)

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        const state = { value: 0 }
        if (rule) gsap.set(rule, { scaleX: 0, transformOrigin: 'left center' })

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: block,
            scroller: scrollerElement,
            start: 'top 86%',
            toggleActions: 'play none none none',
          },
        })

        timeline.to(
          state,
          {
            value: total,
            duration: 1.5,
            ease: 'power2.out',
            onUpdate: () => {
              readout.textContent = format.format(Math.round(state.value))
            },
          },
          0,
        )

        if (rule) {
          timeline.to(rule, { scaleX: 1, duration: 1.5, ease: 'power2.out' }, 0)
        }
      })

      media.add('(prefers-reduced-motion: reduce)', () => {
        readout.textContent = format.format(total)
        if (rule) gsap.set(rule, { scaleX: 1, transformOrigin: 'left center' })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>count on enter</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div className="relative flex min-h-[340px] flex-col gap-3 p-3">
          <div className="h-[92px] rounded-md border border-line bg-bg-alt" />
          <div
            data-counter-block
            className="rounded-lg border border-line bg-surface px-3.5 py-3"
          >
            <div className="flex items-baseline gap-1.5">
              <span
                data-counter-value
                className="font-display text-[26px] leading-none tracking-tight text-fg tabular-nums"
              >
                0
              </span>
              <span className="font-mono text-[10px] text-primary">+ sessions</span>
            </div>
            <div className="mt-2.5 h-1 w-full overflow-hidden rounded-pill bg-line">
              <div data-counter-rule className="h-full w-full rounded-pill bg-primary" />
            </div>
          </div>
          {['Reveals once', 'Eased with power2.out', 'Rounded every frame'].map((label) => (
            <div key={label} className="rounded-md border border-line bg-surface px-3 py-2.5">
              <p className="text-[11px] text-muted">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function RevealProgressBar() {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const scope = root.current
      const scrollerElement = scroller.current
      if (!scope || !scrollerElement) return

      const stage = scope.querySelector<HTMLElement>('[data-progress-stage]')
      const rail = scope.querySelector<HTMLElement>('[data-progress-rail]')
      if (!stage || !rail) return

      const media = gsap.matchMedia()
      media.add(ALLOW_MOTION, () => {
        gsap.set(rail, { scaleX: 0, transformOrigin: 'left center' })
        gsap.to(rail, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: stage,
            scroller: scrollerElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.3,
          },
        })

        const rows = Array.from(scope.querySelectorAll<HTMLElement>('[data-progress-row]'))
        rows.forEach((row) => {
          const fill = row.querySelector<HTMLElement>('[data-progress-fill]')
          if (!fill) return
          gsap.set(fill, { scaleX: 0, transformOrigin: 'left center' })
          gsap.to(fill, {
            scaleX: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: row,
              scroller: scrollerElement,
              start: 'top 94%',
              end: 'top 60%',
              scrub: 0.4,
            },
          })
        })
      })

      return () => media.revert()
    },
    { scope: root },
  )

  const metrics: Array<{ label: string; value: string; width: string }> = [
    { label: 'Design tokens', value: '92%', width: '92%' },
    { label: 'Motion specs', value: '74%', width: '74%' },
    { label: 'Charts', value: '58%', width: '58%' },
  ]

  return (
    <div ref={root} className="flex h-full w-full flex-col gap-1">
      <div className="flex shrink-0 items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>progress · fill</span>
        <span className="text-primary/70">scroll</span>
      </div>
      <div
        ref={scroller}
        className="relative h-28 w-full overflow-y-auto rounded-md border border-line bg-bg-alt"
      >
        <div data-progress-stage className="relative flex min-h-[400px] flex-col">
          <div className="sticky top-0 z-10 h-1 w-full bg-line/60">
            <div data-progress-rail className="h-full w-full rounded-pill bg-primary" />
          </div>
          <div className="flex flex-col gap-3 p-3">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                data-progress-row
                className="rounded-md border border-line bg-surface px-3 py-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted">{metric.label}</span>
                  <span className="font-mono text-[10px] text-fg">{metric.value}</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-pill bg-line">
                  <div
                    data-progress-fill
                    style={{ width: metric.width }}
                    className="h-full rounded-pill bg-gradient-to-r from-primary to-accent"
                  />
                </div>
              </div>
            ))}
            <p className="text-[11px] leading-relaxed text-muted">
              The top rail tracks the whole container; each row owns its own range.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'reveal-batch-stagger',
    name: { zh: '批量错峰揭示', en: 'Batch Stagger Reveal' },
    description: {
      zh: '用 ScrollTrigger.batch 把同一屏进入的元素合并成一批统一错峰播放',
      en: 'ScrollTrigger.batch groups everything entering in one screen into a single staggered playback',
    },
    category: 'reveal',
    tags: ['scroll', 'batch', 'stagger'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RevealBatchStagger,
  },
  {
    id: 'reveal-fade-in-up-toggle',
    name: { zh: '淡入上移（可逆）', en: 'Fade Up Toggle' },
    description: {
      zh: 'toggleActions 设为 play reverse play reverse，进场淡入上移、回滚时反向收回',
      en: 'toggleActions set to play reverse play reverse so the rise unwinds when scrolling back',
    },
    category: 'reveal',
    tags: ['scroll', 'toggle', 'reverse'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RevealFadeUpToggle,
  },
  {
    id: 'reveal-scrub-opacity-rise',
    name: { zh: '滚动擦除显现', en: 'Scrubbed Opacity Rise' },
    description: {
      zh: 'scrub 把滚动进度直接映射到透明度与 Y 位移，动画完全由手势控制',
      en: 'Scrub maps scroll progress straight onto opacity and Y offset, leaving the gesture in control',
    },
    category: 'reveal',
    tags: ['scroll', 'scrub', 'opacity'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RevealScrubRise,
  },
  {
    id: 'reveal-lines-split',
    name: { zh: '逐行文字揭示', en: 'Line By Line Reveal' },
    description: {
      zh: '每一行放进独立的 overflow 遮罩并以 yPercent 依次上推，形成干净的文字揭示',
      en: 'Each line sits in its own overflow clip and pushes up with yPercent for a clean text reveal',
    },
    category: 'reveal',
    tags: ['scroll', 'text', 'clip'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RevealLinesSplit,
  },
  {
    id: 'reveal-grid-batch-max',
    name: { zh: '网格批次揭示', en: 'Grid Batch Max' },
    description: {
      zh: '用 batchMax 限制每批数量，避免一屏元素同时涌入造成节奏失控',
      en: 'batchMax caps how many cards animate per pass so a dense grid never lands all at once',
    },
    category: 'reveal',
    tags: ['scroll', 'batch', 'grid'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RevealGridBatch,
  },
  {
    id: 'reveal-rotate-alternate',
    name: { zh: '交替旋转入场', en: 'Alternate Rotate In' },
    description: {
      zh: '按索引奇偶从左右两侧带角度旋入，反向滚动时撤销当前项',
      en: 'Index parity drives entry from the left or right with a slight rotation, reversed on scroll back',
    },
    category: 'reveal',
    tags: ['scroll', 'rotate', 'alternate'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RevealRotateAlternate,
  },
  {
    id: 'reveal-clip-path-wipe',
    name: { zh: '裁剪擦除揭示', en: 'Clip Path Wipe' },
    description: {
      zh: '用 inset() 裁剪路径按滚动进度分别从左、右、上揭开面板',
      en: 'An inset() clip path wipes panels in from left, right and top as scroll progress advances',
    },
    category: 'reveal',
    tags: ['scroll', 'clip', 'scrub'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RevealClipWipe,
  },
  {
    id: 'reveal-scale-pin',
    name: { zh: '钉住缩放落位', en: 'Pinned Scale Down' },
    description: {
      zh: '把卡片 pin 在滚动容器中并配合 scrub 从 2.1 倍缩放归位到 1 倍',
      en: 'The card is pinned inside the scroller and scrubbed from 2.1 scale down to its resting size',
    },
    category: 'reveal',
    tags: ['scroll', 'pin', 'scale'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RevealScalePin,
  },
  {
    id: 'reveal-counter-count-up',
    name: { zh: '滚动计数', en: 'Counter Count Up' },
    description: {
      zh: '数字对象以 power2.out 递增并在每帧格式化为千分位，底部同步填充进度条',
      en: 'A numeric object eases up with power2.out, formats per frame and drives a rule underneath',
    },
    category: 'reveal',
    tags: ['scroll', 'counter', 'number'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RevealCounter,
  },
  {
    id: 'reveal-progress-fill',
    name: { zh: '滚动进度填充', en: 'Progress Fill' },
    description: {
      zh: '顶部粘性轨道用 scrub 反映整段滚动进度，每行指标再各自按触发区间填充',
      en: 'A sticky rail scrubs the whole container progress while each metric row fills on its own range',
    },
    category: 'reveal',
    tags: ['scroll', 'progress', 'scrub'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: RevealProgressBar,
  },
]

export default entries
