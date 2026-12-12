import { useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { SplitText } from 'gsap/SplitText'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { AnimatePresence, motion } from 'motion/react'
import type { EntryDraft } from '@/lib/registry/types'
import { useRandomId, useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

gsap.registerPlugin(SplitText, ScrambleTextPlugin, MotionPathPlugin, useGSAP)

interface Reapable {
  restart: () => void
  kill: () => void
  revert: () => void
}

const SPLIT_STYLE = { textWrap: 'initial' as const, fontKerning: 'none' as const }
const EASE_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1]

const LABEL = 'font-mono text-[10px] uppercase tracking-[0.24em] text-subtle'

function CharMaskReveal() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const split = SplitText.create('[data-split]', { type: 'chars', mask: 'chars', aria: 'auto' })
      gsap.from(split.chars, {
        yPercent: 116,
        duration: 0.68,
        ease: 'power4.out',
        stagger: 0.03,
      })
      return () => {
        split.revert()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <p
        data-split
        style={SPLIT_STYLE}
        className="font-display text-[26px] leading-none font-semibold tracking-tight text-fg"
      >
        Aperture
      </p>
      <span className={LABEL}>chars · mask: chars</span>
    </div>
  )
}

function WordStaggerFromEnd() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const split = SplitText.create('[data-split]', { type: 'words', aria: 'auto' })
      gsap.from(split.words, {
        xPercent: -60,
        yPercent: 40,
        autoAlpha: 0,
        filter: 'blur(6px)',
        duration: 0.7,
        ease: 'expo.out',
        stagger: { each: 0.07, from: 'end' },
      })
      return () => {
        split.revert()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <p data-split style={SPLIT_STYLE} className="max-w-[17rem] text-center text-[13px] leading-relaxed text-fg">
        Every word lands after the one before it
      </p>
      <span className={LABEL}>stagger from end</span>
    </div>
  )
}

function LineMaskSkew() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const split = SplitText.create('[data-split]', { type: 'lines', mask: 'lines', aria: 'auto' })
      gsap.from(split.lines, {
        xPercent: -104,
        skewX: -7,
        autoAlpha: 0,
        duration: 0.78,
        ease: 'expo.out',
        stagger: { each: 0.1, from: 'center' },
      })
      return () => {
        split.revert()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <p
        data-split
        style={SPLIT_STYLE}
        className="max-w-[15rem] text-center font-display text-[17px] leading-snug font-medium text-fg"
      >
        Lines arrive skewed and straighten inside their masks
      </p>
      <span className={LABEL}>lines · mask · skewX</span>
    </div>
  )
}

function AutoSplitRevert() {
  const scope = useRef<HTMLDivElement>(null)
  const latest = useRef<gsap.core.Tween | null>(null)

  const build = (self: SplitText): Reapable => {
    const tween = gsap.from(self.words, {
      yPercent: 108,
      autoAlpha: 0,
      duration: 0.5,
      ease: 'power3.out',
      stagger: 0.035,
    })
    latest.current = tween
    return tween
  }

  const { contextSafe } = useGSAP(
    () => {
      const split = SplitText.create('[data-split]', {
        type: 'lines,words',
        mask: 'words',
        autoSplit: true,
        aria: 'auto',
        onSplit: build,
      })
      return () => {
        latest.current?.kill()
        latest.current = null
        split.revert()
      }
    },
    { scope },
  )

  const replay = contextSafe((): void => {
    const tween = latest.current
    if (tween) tween.restart()
  })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <p data-split style={SPLIT_STYLE} className="max-w-[16rem] text-center text-[13px] leading-relaxed text-muted">
        Resize the window and the lines re-split without leaking the previous tween.
      </p>
      <div className="flex items-center gap-2">
        <span className={LABEL}>autoSplit</span>
        <button
          type="button"
          onClick={replay}
          className="cursor-pointer rounded-sm border border-line bg-surface px-2.5 py-1 text-[10px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface-2"
        >
          Replay
        </button>
      </div>
    </div>
  )
}

function ScrambleDecode() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  const { contextSafe } = useGSAP(
    () => {
      const target = scope.current?.querySelector('[data-decode]')
      if (!target) return
      if (reduced) target.textContent = 'RESOLVED'
    },
    { scope },
  )

  const decode = contextSafe((): void => {
    const target = scope.current?.querySelector('[data-decode]')
    if (!target) return
    if (reduced) {
      target.textContent = 'RESOLVED'
      return
    }
    gsap.fromTo(
      target,
      { scrambleText: { text: '', chars: 'lowerCase', speed: 0.4 } },
      {
        duration: 1.1,
        ease: 'none',
        overwrite: true,
        scrambleText: { text: 'RESOLVED', chars: 'upperCase', speed: 0.6, revealDelay: 0.18 },
      },
    )
  })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <span
        data-decode
        className="font-mono text-[15px] font-medium tracking-[0.1em] text-primary"
        aria-label="RESOLVED"
      >
        {reduced ? 'RESOLVED' : '~~~~~~~~'}
      </span>
      <button
        type="button"
        onClick={decode}
        className="cursor-pointer rounded-sm border border-line bg-surface px-3 py-1.5 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface-2"
      >
        Decode
      </button>
    </div>
  )
}

const TYPE_PHRASE = 'Quiet systems, loud results.'

function TypewriterBlockCaret() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const line = scope.current?.querySelector('[data-line]')
      if (!line) return
      if (reduced) {
        line.textContent = TYPE_PHRASE
        return
      }
      const state = { n: 0 }
      const tween = gsap.to(state, {
        n: TYPE_PHRASE.length,
        duration: TYPE_PHRASE.length * 0.055,
        ease: 'none',
        repeat: -1,
        repeatDelay: 1.5,
        snap: { n: 1 },
        onUpdate: () => {
          line.textContent = TYPE_PHRASE.slice(0, state.n)
        },
      })
      return () => {
        tween.kill()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <p className="flex max-w-full items-center font-mono text-[13px] text-fg">
        <span data-line className="truncate" />
        <span
          aria-hidden
          className="ml-1 inline-block h-[15px] w-[7px] shrink-0 translate-y-[2px] bg-accent animate-[atlas-pulse_1s_steps(2,end)_infinite]"
        />
      </p>
      <span className={LABEL}>block caret · 55ms</span>
    </div>
  )
}

function GradientSheenHover() {
  const scope = useRef<HTMLDivElement>(null)

  const { contextSafe } = useGSAP(() => {}, { scope })

  const sweep = contextSafe((): void => {
    const target = scope.current?.querySelector('[data-sheen]')
    if (!target) return
    gsap.fromTo(
      target,
      { backgroundPosition: '130% 0' },
      { backgroundPosition: '-130% 0', duration: 1.1, ease: 'power2.inOut', overwrite: true },
    )
  })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <button
        type="button"
        onClick={sweep}
        className="cursor-pointer bg-clip-text font-display text-[24px] font-bold tracking-tight text-transparent"
        style={{
          backgroundImage:
            'linear-gradient(96deg, var(--atlas-subtle) 34%, var(--atlas-fg) 46%, var(--atlas-accent) 52%, var(--atlas-fg) 58%, var(--atlas-subtle) 66%)',
          backgroundSize: '240% 100%',
          backgroundPosition: '130% 0',
        }}
      >
        Sheen
      </button>
      <span className={LABEL}>background-clip: text</span>
    </div>
  )
}

const FLIP_WORD = 'DEPTH'

function LetterFlipHover() {
  const scope = useRef<HTMLDivElement>(null)
  const chars = useRef<Element[]>([])

  const { contextSafe } = useGSAP(
    () => {
      chars.current = Array.from(scope.current?.querySelectorAll('[data-char]') ?? [])
      gsap.set(chars.current, { rotateY: -104, transformOrigin: '50% 50%', transformPerspective: 620 })
    },
    { scope },
  )

  const enter = contextSafe((): void => {
    gsap.to(chars.current, {
      rotateY: 0,
      duration: 0.62,
      ease: 'power4.out',
      stagger: { each: 0.045, from: 'center' },
      overwrite: true,
    })
  })

  const leave = contextSafe((): void => {
    gsap.to(chars.current, {
      rotateY: 104,
      duration: 0.36,
      ease: 'power2.in',
      stagger: { each: 0.03, from: 'edges' },
      overwrite: true,
    })
  })

  return (
    <div
      ref={scope}
      onPointerEnter={enter}
      onPointerLeave={leave}
      className="flex h-full w-full flex-col items-center justify-center gap-3 px-4"
    >
      <div className="flex" style={{ transformStyle: 'preserve-3d' }}>
        {Array.from(FLIP_WORD).map((char, index) => (
          <span
            key={`${char}-${index}`}
            data-char
            className="inline-block font-display text-[26px] font-bold text-fg"
            style={{ backfaceVisibility: 'hidden' }}
          >
            {char}
          </span>
        ))}
      </div>
      <span className={LABEL}>hover · rotateY from center</span>
    </div>
  )
}

function OutlineTrace() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const timeline = gsap.timeline({ repeat: -1, repeatDelay: 1.4 })
      timeline
        .fromTo(
          '[data-trace]',
          { strokeDashoffset: 1500 },
          { strokeDashoffset: 0, duration: 2.1, ease: 'power2.inOut' },
        )
        .fromTo(
          '[data-wipe]',
          { attr: { width: 0 } },
          { attr: { width: 260 }, duration: 0.65, ease: 'expo.out' },
          '-=0.4',
        )
        .to('[data-wipe]', { attr: { width: 0 }, duration: 0.5, ease: 'power2.in' }, '+=0.9')
    },
    { scope },
  )

  const clipId = useRandomId('trace-clip')

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center px-4">
      <svg viewBox="0 0 260 64" className="h-auto w-[228px] max-w-full" role="img" aria-label="Outlined word traced">
        <defs>
          <clipPath id={clipId}>
            <rect data-wipe x="0" y="0" width="0" height="64" />
          </clipPath>
        </defs>
        <text
          x="130"
          y="44"
          textAnchor="middle"
          fill="var(--atlas-accent)"
          clipPath={`url(#${clipId})`}
          style={{ fontSize: 34, letterSpacing: '0.08em', fontFamily: 'var(--atlas-font-display)' }}
        >
          Vector
        </text>
        <text
          data-trace
          x="130"
          y="44"
          textAnchor="middle"
          fill="none"
          stroke="var(--atlas-primary)"
          strokeWidth="1.25"
          strokeDasharray="1500"
          strokeDashoffset="1500"
          style={{ fontSize: 34, letterSpacing: '0.08em', fontFamily: 'var(--atlas-font-display)' }}
        >
          Vector
        </text>
      </svg>
    </div>
  )
}

function WeightSlider() {
  const scope = useRef<HTMLDivElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()

  const { contextSafe } = useGSAP(() => {}, { scope })

  const apply = contextSafe((value: number): void => {
    const word = scope.current?.querySelector<HTMLElement>('[data-weight]')
    if (!word) return
    const state = { w: 100 }
    gsap.to(state, {
      w: value,
      duration: reduced ? 0 : 0.4,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: () => {
        word.style.fontVariationSettings = `"wght" ${Math.round(state.w)}`
        if (readout.current) readout.current.textContent = String(Math.round(state.w))
      },
    })
  })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <span
        data-weight
        className="max-w-full truncate font-display text-[24px] font-semibold tracking-tight text-fg"
        style={{ fontVariationSettings: '"wght" 520' }}
      >
        Grotesk
      </span>
      <div className="flex w-full max-w-[13rem] items-center gap-2.5">
        <input
          type="range"
          min={100}
          max={900}
          step={10}
          defaultValue={520}
          aria-label="Font weight"
          onChange={(event) => apply(Number(event.currentTarget.value))}
          className="h-1 min-w-0 flex-1 cursor-pointer appearance-none rounded-pill bg-surface-2 accent-primary"
        />
        <span ref={readout} className="w-8 shrink-0 text-right font-mono text-[10px] text-subtle tabular-nums">
          520
        </span>
      </div>
    </div>
  )
}

function TrackingChain() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      if (reduced) return
      const lines = scope.current?.querySelectorAll('[data-chain]')
      if (!lines || lines.length === 0) return
      gsap.to(lines, {
        letterSpacing: '0.34em',
        wordSpacing: '0.2em',
        duration: 1.8,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        stagger: { each: 0.35, from: 'start' },
      })
      return () => {
        gsap.killTweensOf(lines)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-2.5 overflow-hidden px-4">
      <span
        data-chain
        className="block max-w-full truncate font-display text-[15px] font-semibold uppercase text-fg"
        style={{ letterSpacing: '0.1em' }}
      >
        Precision
      </span>
      <span
        data-chain
        className="block max-w-full truncate font-display text-[15px] font-semibold uppercase text-muted"
        style={{ letterSpacing: '0.1em' }}
      >
        Restraint
      </span>
      <span
        data-chain
        className="block max-w-full truncate font-display text-[15px] font-semibold uppercase text-subtle"
        style={{ letterSpacing: '0.1em' }}
      >
        Rhythm
      </span>
    </div>
  )
}

const PATH_WORDS = ['TYPE', 'FOLLOWS', 'THE', 'CURVE']

function PathDistributed() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const words = scope.current?.querySelectorAll('[data-node]')
      if (!words) return
      words.forEach((word, index) => {
        const start = index / words.length
        gsap.set(word, {
          motionPath: {
            path: '[data-curve]',
            align: '[data-curve]',
            alignOrigin: [0.5, 0.5],
            autoRotate: true,
            start,
            end: start + 0.2,
          },
        })
      })
      gsap.from(words, {
        autoAlpha: 0,
        duration: 0.5,
        ease: 'power2.out',
        stagger: 0.12,
        delay: 0.1,
      })
      return () => {
        gsap.killTweensOf(words)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="relative flex h-full w-full items-center justify-center overflow-hidden px-3">
      <svg viewBox="0 0 320 116" className="h-auto max-h-[78px] w-full max-w-[280px]" aria-hidden>
        <path
          data-curve
          d="M 8 92 C 78 92 86 22 160 22 C 234 22 242 92 312 92"
          fill="none"
          className="stroke-line"
          strokeWidth="1.25"
        />
      </svg>
      {PATH_WORDS.map((word) => (
        <span
          key={word}
          data-node
          className="pointer-events-none absolute font-display text-[11px] font-bold tracking-[0.12em] text-primary"
        >
          {word}
        </span>
      ))}
    </div>
  )
}

const HEADLINES = [
  ['Motion', 'with', 'intent'],
  ['Type', 'that', 'breathes'],
  ['Frames', 'worth', 'reading'],
]

function RewordHeadline() {
  const [index, setIndex] = useState(0)
  const reduced = useReducedMotion()
  const words = HEADLINES[index % HEADLINES.length]

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <AnimatePresence mode="wait" initial={false}>
        <motion.h3
          key={index}
          initial="hidden"
          animate="show"
          exit="gone"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: reduced ? 0 : 0.06 } },
            gone: { transition: { staggerChildren: reduced ? 0 : 0.03, staggerDirection: -1 } },
          }}
          className="flex max-w-full flex-wrap items-baseline justify-center gap-x-2 font-display text-[20px] font-semibold tracking-tight"
        >
          {words.map((word) => (
            <motion.span
              key={word}
              variants={{
                hidden: { opacity: 0, y: reduced ? 0 : 14, filter: 'blur(5px)' },
                show: { opacity: 1, y: 0, filter: 'blur(0px)' },
                gone: { opacity: 0, y: reduced ? 0 : -10, filter: 'blur(5px)' },
              }}
              transition={{ duration: reduced ? 0.12 : 0.45, ease: EASE_EXPO }}
              className={cn('text-fg', word === 'with' || word === 'that' ? 'text-subtle' : undefined)}
            >
              {word}
            </motion.span>
          ))}
        </motion.h3>
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setIndex((value) => value + 1)}
        className="cursor-pointer rounded-sm border border-line bg-surface px-3 py-1.5 text-[11px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface-2"
      >
        Re-word
      </button>
    </div>
  )
}

const TERMINAL_LINES = ['$ atlas build --watch', 'compiling 214 modules', 'ready in 1.2s']

function TerminalReveal() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const rows = Array.from(scope.current?.querySelectorAll('[data-row]') ?? [])
      if (rows.length === 0) return
      if (reduced) {
        rows.forEach((row) => {
          row.textContent = row.getAttribute('data-full') ?? ''
        })
        return
      }
      const timeline = gsap.timeline({ repeat: -1, repeatDelay: 1.3 })
      rows.forEach((row, position) => {
        const full = row.getAttribute('data-full') ?? ''
        const state = { n: 0 }
        timeline.add(() => {
          row.textContent = ''
        }, position === 0 ? 0 : '>')
        timeline.to(state, {
          n: full.length,
          duration: full.length * 0.022,
          ease: 'none',
          snap: { n: 1 },
          onUpdate: () => {
            row.textContent = full.slice(0, state.n)
          },
        })
      })
      return () => {
        timeline.kill()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center px-4">
      <div className="w-full max-w-[240px] rounded-md border border-line bg-surface p-3">
        <div className="mb-2 flex items-center gap-1.5">
          <span className="size-1.5 rounded-pill bg-border" />
          <span className="size-1.5 rounded-pill bg-border" />
          <span className="size-1.5 rounded-pill bg-border" />
          <span className="ml-1 truncate font-mono text-[9px] tracking-[0.18em] text-subtle uppercase">
            zsh — atlas
          </span>
        </div>
        <div className="flex flex-col gap-1">
          {TERMINAL_LINES.map((line, index) => (
            <p
              key={line}
              data-row
              data-full={line}
              className={cn(
                'truncate font-mono text-[11px]',
                index === 0 ? 'text-primary' : 'text-muted',
              )}
            >
              {reduced ? line : ''}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}

function CharColourWave() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const split = SplitText.create('[data-split]', { type: 'chars', aria: 'auto' })
      if (reduced) {
        gsap.set(split.chars, { color: 'var(--atlas-fg)' })
        return () => {
          split.revert()
        }
      }
      const state = { v: 0 }
      const tween = gsap.to(state, {
        v: 1,
        duration: 0.9,
        ease: 'power2.inOut',
        repeat: -1,
        yoyo: true,
        repeatDelay: 0.2,
        onUpdate: () => {
          split.chars.forEach((char, index) => {
            const local = gsap.utils.clamp(0, 1, state.v * 1.7 - index * 0.09)
            const mix = Math.round((1 - local) * 100)
            gsap.set(char, {
              color: `color-mix(in oklab, var(--atlas-subtle) ${mix}%, var(--atlas-accent))`,
            })
          })
        },
      })
      return () => {
        tween.kill()
        split.revert()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <p
        data-split
        style={SPLIT_STYLE}
        className="max-w-full truncate font-display text-[24px] font-bold tracking-tight"
      >
        Chromatic
      </p>
      <span className={LABEL}>color-mix wave</span>
    </div>
  )
}

function ClipMaskLines() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const split = SplitText.create('[data-split]', { type: 'lines', aria: 'auto' })
      gsap.from(split.lines, {
        clipPath: 'inset(0 0 100% 0)',
        yPercent: 18,
        duration: 0.72,
        ease: 'expo.out',
        stagger: 0.12,
      })
      return () => {
        split.revert()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <p
        data-split
        style={SPLIT_STYLE}
        className="max-w-[15rem] text-center font-display text-[18px] leading-snug font-medium text-fg"
      >
        Each line is cut open by its own clip path
      </p>
      <span className={LABEL}>clip-path: inset()</span>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'text2-char-mask-reveal',
    name: { zh: '字符遮罩上推', en: 'Char Mask Rise' },
    description: {
      zh: 'SplitText 以 chars 生成逐字遮罩，每个字形从遮罩下沿推入',
      en: 'SplitText builds a mask per char so each glyph rises out of its own window',
    },
    category: 'text',
    tags: ['split-text', 'mask', 'chars'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CharMaskReveal,
  },
  {
    id: 'text2-word-stagger-end',
    name: { zh: '逐词尾部错峰', en: 'Word Stagger From End' },
    description: {
      zh: '按词切分后以 from end 的 stagger 反向推进，并叠加位移与模糊',
      en: 'Word splits stagger from the end while xPercent and blur carry the motion',
    },
    category: 'text',
    tags: ['split-text', 'stagger', 'blur'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: WordStaggerFromEnd,
  },
  {
    id: 'text2-line-mask-skew',
    name: { zh: '整行斜切滑入', en: 'Line Mask Skew' },
    description: {
      zh: '按行加遮罩并从中心错峰，skewX 从负值归零完成斜切修正',
      en: 'Line masks slide in from the centre while skewX unwinds back to zero',
    },
    category: 'text',
    tags: ['split-text', 'lines', 'skew'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: LineMaskSkew,
  },
  {
    id: 'text2-autosplit-revert',
    name: { zh: '自动重切分回收', en: 'Auto Split With Revert' },
    description: {
      zh: 'autoSplit 的 onSplit 返回补间，尺寸变化重切分时旧动画被 GSAP 回收',
      en: 'The onSplit callback returns the tween so autoSplit reverts it before re-splitting',
    },
    category: 'text',
    tags: ['split-text', 'autoSplit', 'cleanup'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: AutoSplitRevert,
  },
  {
    id: 'text2-scramble-decode',
    name: { zh: '乱码解码', en: 'Scramble Decode' },
    description: {
      zh: 'ScrambleTextPlugin 把占位符逐位解码为完整单词，revealDelay 控制揭示节奏',
      en: 'ScrambleTextPlugin decodes a placeholder into the word, revealDelay setting the cadence',
    },
    category: 'text',
    tags: ['scramble', 'decode', 'plugin'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ScrambleDecode,
  },
  {
    id: 'text2-typewriter-block-caret',
    name: { zh: '块状光标打字机', en: 'Typewriter Block Caret' },
    description: {
      zh: '用 snap 把字符索引取整写入文本节点，尾部跟一个方块光标闪烁',
      en: 'A snapped numeric index writes into the text node while a block caret blinks',
    },
    category: 'text',
    tags: ['typewriter', 'caret', 'loop'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TypewriterBlockCaret,
  },
  {
    id: 'text2-gradient-sheen-hover',
    name: { zh: '高光扫过文字', en: 'Gradient Sheen Sweep' },
    description: {
      zh: 'background-clip:text 裁掉填充，交互时推移 backgroundPosition 扫过高光带',
      en: 'background-clip:text trims the fill while backgroundPosition sweeps a sheen band',
    },
    category: 'text',
    tags: ['gradient', 'background-clip', 'hover'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: GradientSheenHover,
  },
  {
    id: 'text2-letter-flip-hover',
    name: { zh: '逐字三维翻面', en: 'Letter Flip Around Y' },
    description: {
      zh: '每个字母 inline-block 并保留 3D，悬停时以中心为原点 stagger 翻回正面',
      en: 'Inline-block letters keep 3D context and flip back to front from the centre',
    },
    category: 'text',
    tags: ['hover', '3d', 'split-text'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: LetterFlipHover,
  },
  {
    id: 'text2-outline-trace',
    name: { zh: '描边描线', en: 'Outline Trace' },
    description: {
      zh: '用 stroke-dashoffset 手动描出文字轮廓，再用 clip-path 让填充块追上来',
      en: 'stroke-dashoffset traces the letterforms, then a clip-path lets the fill catch up',
    },
    category: 'text',
    tags: ['svg', 'stroke', 'clip'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: OutlineTrace,
  },
  {
    id: 'text2-weight-slider',
    name: { zh: '可变字重滑杆', en: 'Variable Weight Slider' },
    description: {
      zh: '滑杆数值补间进 fontVariationSettings 的 wght 轴，字重随手势连续变化',
      en: 'The slider value is tweened into the wght axis of fontVariationSettings',
    },
    category: 'text',
    tags: ['variable-font', 'input', 'typography'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: WeightSlider,
  },
  {
    id: 'text2-tracking-chain',
    name: { zh: '字距链式呼吸', en: 'Tracking Chain' },
    description: {
      zh: '多行文本各自以固定时间差往补 letterSpacing，形成链式呼吸',
      en: 'Several lines yoyo letterSpacing with a fixed delay between them, a breathing chain',
    },
    category: 'text',
    tags: ['letter-spacing', 'loop', 'typography'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TrackingChain,
  },
  {
    id: 'text2-path-distributed',
    name: { zh: '文字沿路径排布', en: 'Text Distributed On Path' },
    description: {
      zh: 'MotionPathPlugin 用递增的 start/end 把每个词钉在曲线的不同区段上',
      en: 'MotionPathPlugin pins each word to its own segment of the curve with rising start and end',
    },
    category: 'text',
    tags: ['motion-path', 'svg', 'layout'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: PathDistributed,
  },
  {
    id: 'text2-reword-headline',
    name: { zh: '标题换词', en: 'Re-Word Headline' },
    description: {
      zh: 'AnimatePresence 以 staggerChildren 逐词换掉标题内容并模糊进出',
      en: 'AnimatePresence swaps the headline word by word with staggerChildren and a blur',
    },
    category: 'text',
    tags: ['presence', 'stagger', 'headline'],
    engines: ['motion'],
    deps: ['motion'],
    demo: RewordHeadline,
  },
  {
    id: 'text2-terminal-reveal',
    name: { zh: '终端逐行揭示', en: 'Terminal Line Reveal' },
    description: {
      zh: 'GSAP 时间轴把每行命令按字符切片写入，形成终端式的连续输出',
      en: 'A GSAP timeline writes each command in character slices for a terminal-style stream',
    },
    category: 'text',
    tags: ['typewriter', 'timeline', 'mono'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TerminalReveal,
  },
  {
    id: 'text2-char-colour-wave',
    name: { zh: '逐字色彩波', en: 'Character Colour Wave' },
    description: {
      zh: '按字符索引错开 color-mix 的混色比例，形成一道横向色彩波',
      en: 'Per-character offsets on a color-mix ratio send a colour wave across the word',
    },
    category: 'text',
    tags: ['colour', 'stagger', 'split-text'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CharColourWave,
  },
  {
    id: 'text2-clip-mask-lines',
    name: { zh: '整行裁切揭开', en: 'Clip Path Line Reveal' },
    description: {
      zh: '按行切分后用 clip-path inset 从零高度展开，逐行错峰揭开整段文字',
      en: 'Line splits expand from zero height through clip-path inset with a stagger',
    },
    category: 'text',
    tags: ['clip-path', 'split-text', 'lines'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: ClipMaskLines,
  },
]

export default entries
