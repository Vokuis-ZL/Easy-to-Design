import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { SplitText } from 'gsap/SplitText'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import type { EntryDraft } from '@/lib/registry/types'

gsap.registerPlugin(SplitText, ScrambleTextPlugin, MotionPathPlugin, DrawSVGPlugin, useGSAP)

const SPLIT_STYLE = { textWrap: 'initial' as const, fontKerning: 'none' as const }

function TextCharStagger() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const split = SplitText.create('[data-split]', { type: 'chars', aria: 'auto' })
      gsap.from(split.chars, {
        opacity: 0,
        yPercent: 60,
        rotateX: -55,
        duration: 0.7,
        ease: 'power3.out',
        stagger: 0.022,
        transformOrigin: '50% 100%',
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center px-2">
      <p
        data-split
        style={{ ...SPLIT_STYLE, perspective: 600 }}
        className="font-display text-2xl font-semibold tracking-tight text-fg"
      >
        Precision
      </p>
    </div>
  )
}

function TextWordMask() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const split = SplitText.create('[data-split]', { type: 'words', mask: 'words', aria: 'auto' })
      gsap.from(split.words, {
        yPercent: 118,
        opacity: 0,
        rotateX: -35,
        duration: 0.75,
        ease: 'power3.out',
        stagger: 0.075,
        transformOrigin: '50% 100%',
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-4">
      <p
        data-split
        style={SPLIT_STYLE}
        className="text-center text-sm leading-relaxed text-muted"
      >
        Editorial typography finds its own tempo
      </p>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">per-word mask</span>
    </div>
  )
}

function TextLineSlide() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const split = SplitText.create('[data-split]', { type: 'lines', mask: 'lines', aria: 'auto' })
      gsap.from(split.lines, {
        yPercent: 100,
        duration: 0.8,
        ease: 'power4.out',
        stagger: 0.1,
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center px-5">
      <p
        data-split
        style={SPLIT_STYLE}
        className="max-w-[16rem] text-center font-display text-lg font-medium leading-snug text-fg"
      >
        Motion gives language a physical presence in the layout.
      </p>
    </div>
  )
}

function TextAutoSplit() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const rebuild = (self: SplitText): { revert: () => void; kill: () => void } =>
        gsap.from(self.chars, {
          opacity: 0,
          yPercent: 80,
          duration: 0.55,
          ease: 'power3.out',
          stagger: 0.016,
        })

      SplitText.create('[data-split]', {
        type: 'lines,chars',
        mask: 'lines',
        autoSplit: true,
        aria: 'auto',
        onSplit: rebuild,
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 px-5">
      <p data-split style={SPLIT_STYLE} className="max-w-[18rem] text-center text-sm leading-relaxed text-fg">
        Resize the browser and the lines re-split without breaking the animation.
      </p>
      <span className="font-mono text-[10px] text-subtle">autoSplit · onSplit returns tween</span>
    </div>
  )
}

function TextTypewriter() {
  const lineRef = useRef<HTMLSpanElement>(null)
  const caretRef = useRef<HTMLSpanElement>(null)
  const phrase = 'Kinetic type, quiet authority.'
  const reduced = useReducedMotionSafe()

  useEffect(() => {
    const line = lineRef.current
    const caret = caretRef.current
    if (!line || !caret) return
    let index = 0
    let raf = 0
    let last = performance.now()

    const render = (now: number): void => {
      if (now - last >= 62) {
        last = now
        index += 1
        line.textContent = phrase.slice(0, index)
        if (index >= phrase.length) {
          window.cancelAnimationFrame(raf)
          return
        }
      }
      raf = window.requestAnimationFrame(render)
    }

    if (reduced) {
      line.textContent = phrase
    } else {
      line.textContent = ''
      raf = window.requestAnimationFrame(render)
    }

    return () => window.cancelAnimationFrame(raf)
  }, [phrase, reduced])

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-4">
      <p className="font-mono text-sm text-fg">
        <span ref={lineRef} className="text-primary" />
        <span
          ref={caretRef}
          aria-hidden
          className="ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-accent animate-[atlas-pulse_1s_steps(2,end)_infinite]"
        />
      </p>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">60ms per glyph</span>
    </div>
  )
}

function TextScramble() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const words = ['ATLAS', 'ITERATION', 'GRID', 'KINETIC', 'VECTOR']
      const target = '[data-word]'
      let current = 0
      let timer: gsap.core.Tween | null = null
      const swap = (): void => {
        current = (current + 1) % words.length
        gsap.to(target, {
          duration: 0.8,
          scrambleText: { text: words[current], chars: 'upperCase', speed: 0.55, revealDelay: 0.14 },
          ease: 'none',
          overwrite: true,
          onComplete: () => {
            timer = gsap.delayedCall(0.9, swap)
          },
        })
      }
      gsap.to(target, {
        duration: 0.8,
        scrambleText: { text: words[0], chars: 'upperCase', speed: 0.55, revealDelay: 0.14 },
        ease: 'none',
        onComplete: () => {
          timer = gsap.delayedCall(0.9, swap)
        },
      })
      return () => {
        timer?.kill()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-4 px-4">
      <span
        data-word
        className="font-display text-2xl font-bold tracking-[0.08em] text-primary"
        aria-live="off"
      >
        ATLAS
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        ScrambleTextPlugin
      </span>
    </div>
  )
}

function TextGradientSweep() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      gsap.fromTo(
        '[data-sheen]',
        { backgroundPosition: '120% 0' },
        { backgroundPosition: '-120% 0', duration: 2.6, ease: 'power2.inOut', repeat: -1, repeatDelay: 0.5 },
      )
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center px-4">
      <span
        data-sheen
        className="bg-clip-text text-center font-display text-2xl font-bold tracking-tight text-transparent"
        style={{
          backgroundImage:
            'linear-gradient(100deg, var(--atlas-subtle) 0%, var(--atlas-fg) 42%, var(--atlas-accent) 52%, var(--atlas-fg) 62%, var(--atlas-subtle) 100%)',
          backgroundSize: '220% 100%',
        }}
      >
        Luminous
      </span>
    </div>
  )
}

function TextFlipHover() {
  const scope = useRef<HTMLDivElement>(null)
  const word = 'HOVER'

  useGSAP(
    () => {
      const chars = scope.current?.querySelectorAll('[data-char]')
      if (!chars) return
      const enter = (): void => {
        gsap.to(chars, {
          rotateX: 0,
          y: 0,
          duration: 0.5,
          ease: 'back.out(1.6)',
          stagger: { each: 0.035, from: 'start' },
        })
      }
      const leave = (): void => {
        gsap.to(chars, {
          rotateX: -90,
          y: -6,
          duration: 0.32,
          ease: 'power2.in',
          stagger: { each: 0.03, from: 'end' },
        })
      }
      const host = scope.current
      host?.addEventListener('pointerenter', enter)
      host?.addEventListener('pointerleave', leave)
      return () => {
        host?.removeEventListener('pointerenter', enter)
        host?.removeEventListener('pointerleave', leave)
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-4 px-4">
      <div className="flex" style={{ perspective: 700 }}>
        {Array.from(word).map((char, index) => (
          <span
            key={`${char}-${index}`}
            data-char
            style={{ transform: 'rotateX(-90deg) translateY(-6px)' }}
            className="inline-block font-display text-2xl font-bold text-fg"
          >
            {char}
          </span>
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">hover me</span>
    </div>
  )
}

function TextOutlineDraw() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const timeline = gsap.timeline({ repeat: -1, repeatDelay: 1.2 })
      timeline
        .fromTo(
          '[data-outline]',
          { drawSVG: '0% 0%' },
          { drawSVG: '0% 100%', duration: 2, ease: 'power2.inOut' },
        )
        .to('[data-outline]', { drawSVG: '100% 0%', duration: 0.8, ease: 'power2.in' }, '+=0.35')
        .fromTo(
          '[data-fill]',
          { opacity: 0 },
          { opacity: 1, duration: 0.5, ease: 'power1.out' },
          '-=0.6',
        )
        .to('[data-fill]', { opacity: 0, duration: 0.35, ease: 'power1.in' })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center">
      <svg viewBox="0 0 240 64" className="w-[220px] max-w-full" role="img" aria-label="Drawn outline type">
        <text
          data-outline
          x="120"
          y="44"
          textAnchor="middle"
          className="fill-none stroke-primary"
          strokeWidth="1.25"
          style={{ fontSize: 34, letterSpacing: '0.06em', fontFamily: 'var(--atlas-font-display)' }}
        >
          Outline
        </text>
        <text
          data-fill
          x="120"
          y="44"
          textAnchor="middle"
          opacity={0}
          className="fill-primary"
          style={{ fontSize: 34, letterSpacing: '0.06em', fontFamily: 'var(--atlas-font-display)' }}
        >
          Outline
        </text>
      </svg>
    </div>
  )
}

function TextWeightPulse() {
  const scope = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotionSafe()

  useGSAP(
    () => {
      if (reduced) return
      const readout = { wght: 300 }
      const paint = (): void => {
        const bar = barRef.current
        if (bar) bar.style.width = `${((readout.wght - 300) / 460) * 100}%`
      }
      const tween = gsap.to(readout, {
        wght: 760,
        duration: 1.4,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        repeatDelay: 0.25,
        onUpdate() {
          gsap.set('[data-weight]', { fontVariationSettings: `"wght" ${Math.round(readout.wght)}` })
          paint()
        },
        onRepeat: paint,
      })
      paint()
      return () => {
        tween.kill()
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-4 px-4">
      <span
        data-weight
        style={{ fontVariationSettings: '"wght" 300' }}
        className="font-display text-3xl font-semibold tracking-tight text-fg"
      >
        Variable
      </span>
      <span className="h-1 w-32 overflow-hidden rounded-pill bg-surface-2">
        <span ref={barRef} className="block h-full w-0 rounded-pill bg-accent" />
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        wght 300 → 760
      </span>
    </div>
  )
}

function TextTrackingBreathe() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      gsap.to('[data-track]', {
        letterSpacing: '0.42em',
        duration: 2.4,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        repeatDelay: 0.2,
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center overflow-hidden px-2">
      <span
        data-track
        style={{ letterSpacing: '0.08em' }}
        className="font-display text-lg font-semibold uppercase text-fg"
      >
        Breathe
      </span>
    </div>
  )
}

function TextPathFlow() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      gsap.to('[data-runner]', {
        motionPath: {
          path: '[data-curve]',
          align: '[data-curve]',
          alignOrigin: [0.5, 0.5],
          autoRotate: true,
        },
        duration: 6,
        ease: 'power1.inOut',
        repeat: -1,
        repeatDelay: 0.6,
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <svg viewBox="0 0 320 120" className="w-full max-w-[320px]" aria-hidden>
        <path
          data-curve
          d="M 10 84 C 70 84 90 24 160 24 C 230 24 250 84 310 84"
          fill="none"
          className="stroke-line"
          strokeWidth="1.5"
        />
      </svg>
      <span
        data-runner
        className="pointer-events-none absolute font-display text-sm font-bold uppercase tracking-[0.18em] text-primary"
      >
        Atlas
      </span>
    </div>
  )
}

function useReducedMotionSafe(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const list = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = (event: MediaQueryListEvent): void => setReduced(event.matches)
    setReduced(list.matches)
    list.addEventListener('change', handler)
    return () => list.removeEventListener('change', handler)
  }, [])
  return reduced
}

const entries: EntryDraft[] = [
  {
    id: 'text-char-stagger',
    name: { zh: '逐字错峰显现', en: 'Per-Character Stagger' },
    description: {
      zh: 'SplitText 拆成字符后按索引 stagger，配合 rotateX 与位移形成立体浮起',
      en: 'SplitText breaks the string into chars and staggers rotateX plus yPercent into a dimensional rise',
    },
    category: 'text',
    tags: ['split-text', 'stagger', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextCharStagger,
  },
  {
    id: 'text-word-mask',
    name: { zh: '逐词遮罩揭示', en: 'Word Mask Reveal' },
    description: {
      zh: '以 words 为单位生成 overflow 遮罩，逐个从下方推出',
      en: 'Words are wrapped in overflow masks that push up one by one',
    },
    category: 'text',
    tags: ['split-text', 'mask', 'stagger'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextWordMask,
  },
  {
    id: 'text-line-slide',
    name: { zh: '整行上滑', en: 'Line Slide Up' },
    description: {
      zh: '按行切分并加 lines 遮罩，整行在裁切窗口内上滑入场',
      en: 'Line splits with line masks slide upward inside clipped windows',
    },
    category: 'text',
    tags: ['split-text', 'lines', 'mask'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextLineSlide,
  },
  {
    id: 'text-autosplit-resafe',
    name: { zh: '自动重切分', en: 'Auto Split Resafe' },
    description: {
      zh: 'autoSplit 监听尺寸变化并重切分，onSplit 返回动画交给 GSAP 回收',
      en: 'autoSplit re-splits on resize and onSplit returns the tween so GSAP can clean it up',
    },
    category: 'text',
    tags: ['split-text', 'resize', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextAutoSplit,
  },
  {
    id: 'text-typewriter-caret',
    name: { zh: '打字机光标', en: 'Typewriter With Caret' },
    description: {
      zh: 'rAF 逐帧推进字符索引，尾部插入闪烁光标块',
      en: 'A rAF loop advances a character index while a caret block blinks at the tail',
    },
    category: 'text',
    tags: ['typewriter', 'rAF', 'caret'],
    engines: ['css'],
    deps: [],
    demo: TextTypewriter,
  },
  {
    id: 'text-scramble',
    name: { zh: '字符乱码过渡', en: 'Scramble Text' },
    description: {
      zh: 'ScrambleTextPlugin 在旧词与新词之间做随机字符过渡',
      en: 'ScrambleTextPlugin transitions between words through random glyphs',
    },
    category: 'text',
    tags: ['scramble', 'plugin', 'transition'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextScramble,
  },
  {
    id: 'text-gradient-sweep',
    name: { zh: '渐变流光', en: 'Gradient Sweep' },
    description: {
      zh: 'background-clip:text 裁切文字，用 backgroundPosition 循环推移高光带',
      en: 'background-clip:text trims the glyphs while backgroundPosition sweeps the highlight band',
    },
    category: 'text',
    tags: ['gradient', 'background-clip', 'loop'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextGradientSweep,
  },
  {
    id: 'text-flip-hover',
    name: { zh: '悬停字块翻转', en: 'Character Flip Hover' },
    description: {
      zh: '逐字 inline-block 包裹，pointer 事件触发带 stagger 的 3D rotateX 翻面',
      en: 'Inline-block letters flip on pointer events with a staggered 3D rotateX',
    },
    category: 'text',
    tags: ['hover', '3d', 'stagger'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextFlipHover,
  },
  {
    id: 'text-outline-draw',
    name: { zh: '描边绘制', en: 'Outline Draw' },
    description: {
      zh: 'DrawSVGPlugin 沿 SVG 描边路径绘制轮廓，随后填充实心层',
      en: 'DrawSVGPlugin traces the SVG stroke then reveals a solid fill layer',
    },
    category: 'text',
    tags: ['svg', 'draw', 'stroke'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: TextOutlineDraw,
  },
  {
    id: 'text-weight-pulse',
    name: { zh: '可变字重脉动', en: 'Variable Weight Pulse' },
    description: {
      zh: '补间 fontVariationSettings 的 wght 轴实现可变字重脉动',
      en: 'Tween the wght axis through fontVariationSettings to pulse variable weight',
    },
    category: 'text',
    tags: ['variable-font', 'loop', 'typography'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextWeightPulse,
  },
  {
    id: 'text-tracking-breathe',
    name: { zh: '字距呼吸', en: 'Tracking Breathe' },
    description: {
      zh: '在两个 letterSpacing 值之间往补，让字距缓慢呼吸',
      en: 'Yoyos between two letterSpacing values for a slow breathing rhythm',
    },
    category: 'text',
    tags: ['letter-spacing', 'loop', 'typography'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: TextTrackingBreathe,
  },
  {
    id: 'text-path-flow',
    name: { zh: '沿曲线路径', en: 'Text Along Path' },
    description: {
      zh: 'MotionPathPlugin 让文字元素贴合 SVG 曲线运动并自动转向',
      en: 'MotionPathPlugin binds an element to an SVG curve with auto-rotation',
    },
    category: 'text',
    tags: ['motion-path', 'svg', 'curve'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: TextPathFlow,
  },
]

export default entries