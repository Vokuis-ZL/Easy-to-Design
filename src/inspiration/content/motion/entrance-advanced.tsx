import { useRef } from 'react'
import { motion } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import type { EntryDraft } from '@/lib/registry/types'
import { useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

gsap.registerPlugin(useGSAP, DrawSVGPlugin)

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1]
const EASE_GLIDE: [number, number, number, number] = [0.22, 1, 0.36, 1]

function SvgLineDraw() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const strokes = root.querySelectorAll<SVGPathElement>('[data-stroke]')
      if (strokes.length === 0) return
      if (reduced) {
        gsap.set(strokes, { drawSVG: 100 })
        return
      }
      gsap.fromTo(
        strokes,
        { drawSVG: 0 },
        { drawSVG: 100, duration: 1, ease: 'power2.inOut', stagger: 0.13 },
      )
    },
    { scope, dependencies: [reduced] },
  )

  return (
    <div className="flex h-full w-full items-center justify-center px-3">
      <div ref={scope} className="w-full max-w-[13rem]">
        <svg viewBox="0 0 200 84" className="h-auto w-full" fill="none" aria-hidden>
          <rect
            data-stroke
            x="3"
            y="3"
            width="194"
            height="78"
            rx="11"
            stroke="var(--atlas-border-strong)"
            strokeWidth="1.4"
          />
          <path
            data-stroke
            d="M20 62 L52 40 L84 54 L116 26 L148 44 L180 22"
            stroke="var(--atlas-primary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            data-stroke
            cx="116"
            cy="26"
            r="5.5"
            stroke="var(--atlas-accent)"
            strokeWidth="2"
          />
        </svg>
      </div>
    </div>
  )
}

function FlipCard3D() {
  return (
    <div className="flex h-full w-full items-center justify-center gap-2 [perspective:1000px]">
      {[0, 1, 2].map((index) => (
        <motion.div
          key={index}
          className="relative h-20 w-14 [transform-style:preserve-3d]"
          initial={{ rotateY: -170, opacity: 0 }}
          animate={{ rotateY: 0, opacity: 1 }}
          transition={{ duration: 0.85, delay: index * 0.14, ease: EASE_OUT }}
        >
          <div className="absolute inset-0 grid place-items-center rounded-md bg-primary font-display text-xs font-semibold text-primary-fg shadow-sm [backface-visibility:hidden]">
            {`A${index + 1}`}
          </div>
          <div className="absolute inset-0 grid place-items-center rounded-md border border-line bg-surface-2 font-mono text-[10px] text-muted [backface-visibility:hidden] [transform:rotateY(180deg)]">
            {`B${index + 1}`}
          </div>
        </motion.div>
      ))}
    </div>
  )
}

const MASK_LINES = ['Masked reveal', 'rising from below', 'one line at a time']

function MaskedTextRise() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-3">
      <div className="flex flex-col items-center">
        {MASK_LINES.map((line, index) => (
          <span key={line} className="block overflow-hidden py-[1px]">
            <motion.span
              className="block font-display text-[17px] font-semibold tracking-tight text-fg"
              initial={{ y: '112%' }}
              animate={{ y: '0%' }}
              transition={{ duration: 0.85, delay: 0.08 + index * 0.13, ease: EASE_OUT }}
            >
              {line}
            </motion.span>
          </span>
        ))}
      </div>
      <motion.span
        className="h-px w-full max-w-[11rem] bg-gradient-to-r from-transparent via-primary to-transparent"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.5, ease: EASE_OUT }}
      />
    </div>
  )
}

function LiquidReveal() {
  return (
    <div className="flex h-full w-full items-center justify-center px-3">
      <motion.div
        className="relative flex h-28 w-full max-w-[15rem] flex-col justify-end gap-1 overflow-hidden rounded-lg border border-line bg-bg-alt p-3"
        initial={{ clipPath: 'circle(0% at 50% 104%)' }}
        animate={{ clipPath: 'circle(86% at 50% 104%)' }}
        transition={{ duration: 1.05, ease: EASE_GLIDE }}
      >
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/25 via-transparent to-accent/25" />
        <span className="relative font-display text-[15px] font-semibold text-fg">Liquid reveal</span>
        <span className="relative font-mono text-[10px] tracking-wide text-subtle uppercase">
          clip-path circle
        </span>
        <span className="relative mt-1.5 flex gap-1">
          {[68, 44, 82, 32].map((width) => (
            <motion.span
              key={width}
              className="h-1 rounded-full bg-primary/45"
              style={{ width: `${width / 2.4}%` }}
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.45 + width / 400, ease: EASE_OUT }}
            />
          ))}
        </span>
      </motion.div>
    </div>
  )
}

function FoldingCard() {
  return (
    <div className="flex h-full w-full items-center justify-center [perspective:1100px]">
      <motion.div
        className="relative h-24 w-32 [transform-style:preserve-3d]"
        style={{ transformOrigin: 'top center' }}
        initial={{ rotateX: -95 }}
        animate={{ rotateX: 0 }}
        transition={{ duration: 0.95, ease: EASE_OUT }}
      >
        <div className="absolute inset-0 rounded-md border border-line bg-surface p-3 shadow-md">
          <span className="font-mono text-[10px] tracking-wide text-subtle uppercase">fold top</span>
          <span className="mt-1 block font-display text-[13px] font-semibold text-fg">Folded panel</span>
        </div>
        <motion.div
          className="absolute inset-x-0 bottom-0 h-1/2 rounded-b-md bg-gradient-to-b from-primary/90 to-primary/60"
          style={{ transformOrigin: 'bottom center' }}
          initial={{ rotateX: 92 }}
          animate={{ rotateX: 0 }}
          transition={{ duration: 0.95, delay: 0.14, ease: EASE_OUT }}
        >
          <span className="grid h-full place-items-center font-mono text-[10px] tracking-wide text-primary-fg uppercase">
            flap
          </span>
        </motion.div>
      </motion.div>
    </div>
  )
}

function BounceDrop() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const drops = root.querySelectorAll<HTMLElement>('[data-drop]')
      if (drops.length === 0) return
      if (reduced) return
      gsap.fromTo(
        drops,
        { y: -170, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.5,
          ease: 'elastic.out(1, 0.38)',
          stagger: 0.11,
        },
      )
    },
    { scope, dependencies: [reduced] },
  )

  return (
    <div className="flex h-full w-full items-center justify-center px-3">
      <div
        ref={scope}
        className="relative flex h-28 w-full max-w-[14rem] items-end justify-center gap-2 overflow-hidden rounded-lg border border-line bg-bg-alt"
      >
        <span data-drop className="h-9 w-7 rounded-md bg-primary" />
        <span data-drop className="h-9 w-7 rounded-md bg-accent" />
        <span data-drop className="h-9 w-7 rounded-md bg-primary" />
        <span className="absolute inset-x-3 bottom-3 h-px bg-line-strong" />
      </div>
    </div>
  )
}

function ExpandingRings() {
  const reduced = useReducedMotion()

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      {[0, 1, 2].map((index) => (
        <motion.span
          key={index}
          className="absolute size-24 rounded-full border border-primary/70"
          initial={reduced ? { scale: 0.5 + index * 0.22, opacity: 0.55 - index * 0.12 } : { scale: 0.2, opacity: 0.85 }}
          animate={reduced ? undefined : { scale: [0.2, 1.2], opacity: [0.85, 0] }}
          transition={
            reduced
              ? { duration: 0 }
              : { duration: 2.6, repeat: Infinity, ease: 'circOut', delay: index * 0.85 }
          }
        />
      ))}
      <span className="relative size-2.5 rounded-full bg-primary" />
      <span className="relative ml-24 font-mono text-[10px] tracking-wide text-subtle uppercase">
        rings
      </span>
    </div>
  )
}

function LetterboxBars() {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const bars = root.querySelectorAll<HTMLElement>('[data-bar]')
      const frame = root.querySelector<HTMLElement>('[data-frame]')
      if (bars.length === 0 || !frame) return
      if (reduced) return
      const timeline = gsap.timeline()
      timeline
        .fromTo(
          bars,
          { scaleY: 0 },
          { scaleY: 1, duration: 0.62, ease: 'power4.out', stagger: 0.09 },
          0,
        )
        .fromTo(
          frame,
          { scaleX: 0.3, opacity: 0 },
          { scaleX: 1, opacity: 1, duration: 0.62, ease: 'power3.out' },
          0.26,
        )
    },
    { scope, dependencies: [reduced] },
  )

  return (
    <div className="flex h-full w-full items-center justify-center px-3">
      <div ref={scope} className="relative h-28 w-full max-w-[15rem] overflow-hidden rounded-lg border border-line">
        <span
          data-bar
          className="absolute inset-x-0 top-0 h-2 origin-top rounded-t-lg bg-primary/80"
        />
        <span
          data-bar
          className="absolute inset-x-0 bottom-0 h-2 origin-bottom rounded-b-lg bg-accent/80"
        />
        <div
          data-frame
          className="atlas-grid-bg flex h-full w-full items-center justify-center bg-surface"
        >
          <span className="font-display text-[13px] font-semibold tracking-[0.24em] text-muted uppercase">
            Letterbox
          </span>
        </div>
      </div>
    </div>
  )
}

function SpringDelayChain() {
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5">
      <div className="flex items-end gap-1.5">
        {[0, 1, 2, 3, 4].map((index) => (
          <motion.span
            key={index}
            className={cn('w-4 origin-bottom rounded-sm', index % 2 === 0 ? 'bg-primary' : 'bg-accent')}
            style={{ height: `${26 + index * 11}px` }}
            initial={{ scaleY: 0, opacity: 0 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={
              reduced
                ? { duration: 0 }
                : { type: 'spring', stiffness: 320, damping: 17, mass: 0.7, delay: index * 0.11 }
            }
          />
        ))}
      </div>
      <span className="font-mono text-[10px] tracking-wide text-subtle uppercase">
        delay 0.11 · spring 320/17
      </span>
    </div>
  )
}

function DiagonalStagger() {
  const columns = 5
  const rows = 3
  const cells = Array.from({ length: columns * rows })

  return (
    <div className="flex h-full w-full items-center justify-center px-3">
      <div className="grid w-full max-w-[15rem] grid-cols-5 gap-1.5 overflow-hidden">
        {cells.map((_, index) => {
          const row = Math.floor(index / columns)
          const column = index % columns
          const distance = row + column
          return (
            <motion.span
              key={index}
              className={cn(
                'aspect-square rounded-sm',
                distance % 3 === 0 ? 'bg-primary' : 'bg-primary/45',
              )}
              initial={{
                x: -(columns - 1 - column) * 9,
                y: -(rows - 1 - row) * 13,
                opacity: 0,
                scale: 0.55,
              }}
              animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: distance * 0.055, ease: EASE_OUT }}
            />
          )
        })}
      </div>
    </div>
  )
}

function CurtainSplit() {
  return (
    <div className="flex h-full w-full items-center justify-center px-3">
      <div className="relative h-28 w-full max-w-[15rem] overflow-hidden rounded-lg border border-line bg-surface">
        <motion.span
          className="absolute inset-0 grid place-items-center font-display text-[15px] font-semibold text-fg"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.62, ease: EASE_OUT }}
        >
          Curtain split
        </motion.span>
        <motion.span
          className="absolute inset-y-0 left-0 w-1/2 origin-left border-r border-line bg-bg-alt"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: 0.78, delay: 0.28, ease: [0.76, 0, 0.24, 1] }}
        />
        <motion.span
          className="absolute inset-y-0 right-0 w-1/2 origin-right bg-bg-alt"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: 0.78, delay: 0.36, ease: [0.76, 0, 0.24, 1] }}
        />
      </div>
    </div>
  )
}

const SWEEP_ROWS = [100, 82, 64]

function GradientSweep() {
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-3">
      {SWEEP_ROWS.map((width, index) => (
        <div
          key={width}
          className="relative h-5 w-full max-w-[14rem] overflow-hidden rounded-sm bg-surface-2"
          style={{ width: `${width}%` }}
        >
          <motion.span
            className="absolute inset-0 rounded-sm bg-[linear-gradient(90deg,transparent,var(--atlas-primary),transparent)] bg-[length:220%_100%] bg-no-repeat"
            initial={{ backgroundPosition: '130% 50%' }}
            animate={
              reduced
                ? { backgroundPosition: '50% 50%' }
                : { backgroundPosition: ['130% 50%', '-130% 50%'] }
            }
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 1.5, delay: 0.12 + index * 0.16, ease: [0.42, 0, 0.24, 1], repeat: Infinity, repeatDelay: 0.5 }
            }
          />
        </div>
      ))}
      <span className="font-mono text-[10px] tracking-wide text-subtle uppercase">
        background-position sweep
      </span>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'adv-entrance-svg-line-draw',
    name: { zh: 'SVG 描线生长', en: 'SVG Line Draw' },
    description: {
      zh: '用 DrawSVGPlugin 把 stroke 的可见区间从 0 拉到 100',
      en: 'Grows stroke visibility from 0 to 100 with DrawSVGPlugin',
    },
    category: 'entrance',
    tags: ['gsap', 'svg', 'clip'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: SvgLineDraw,
  },
  {
    id: 'adv-entrance-flip-card-3d',
    name: { zh: '3D 翻转入场', en: '3D Flip Card' },
    description: {
      zh: '在 perspective 容器里绕 Y 轴翻入正反两面',
      en: 'Flips front and back faces in around the Y axis under perspective',
    },
    category: 'entrance',
    tags: ['3d', 'perspective', 'depth'],
    engines: ['motion'],
    deps: ['motion'],
    demo: FlipCard3D,
  },
  {
    id: 'adv-entrance-masked-text-rise',
    name: { zh: '遮罩文字上推', en: 'Masked Text Rise' },
    description: {
      zh: '每行包一层 overflow 遮罩，文字从下方推入',
      en: 'Wraps each line in an overflow mask and pushes the text up from below',
    },
    category: 'entrance',
    tags: ['mask', 'clip', 'stagger'],
    engines: ['motion'],
    deps: ['motion'],
    demo: MaskedTextRise,
  },
  {
    id: 'adv-entrance-liquid-reveal',
    name: { zh: '液体揭示', en: 'Liquid Reveal' },
    description: {
      zh: 'clip-path circle 从底部原点向外扩张切开画面',
      en: 'A clip-path circle expands from a bottom origin to cut the panel open',
    },
    category: 'entrance',
    tags: ['clip', 'mask', 'gradient'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: LiquidReveal,
  },
  {
    id: 'adv-entrance-folding-card',
    name: { zh: '折叠卡片', en: 'Folding Card' },
    description: {
      zh: '以顶边为原点绕 X 轴展开，下半片延后翻折',
      en: 'Unfolds around the X axis from a top origin with a delayed flap',
    },
    category: 'entrance',
    tags: ['3d', 'perspective', 'clip'],
    engines: ['motion'],
    deps: ['motion'],
    demo: FoldingCard,
  },
  {
    id: 'adv-entrance-bounce-drop',
    name: { zh: '弹性坠落', en: 'Bounce Drop' },
    description: {
      zh: 'GSAP elastic.out 让方块落地后回弹收势',
      en: 'GSAP elastic.out drops the blocks and lets them settle with overshoot',
    },
    category: 'entrance',
    tags: ['elastic', 'gsap', 'spring'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: BounceDrop,
  },
  {
    id: 'adv-entrance-expanding-rings',
    name: { zh: '扩散光环', en: 'Expanding Rings' },
    description: {
      zh: '同心圆按 0.85s 间隔循环扩散并淡出',
      en: 'Concentric rings expand and fade on a 0.85s loop offset',
    },
    category: 'entrance',
    tags: ['loop', 'stagger', 'clip'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: ExpandingRings,
  },
  {
    id: 'adv-entrance-letterbox-bars',
    name: { zh: '电影黑边', en: 'Letterbox Bars' },
    description: {
      zh: '上下黑条从两侧 scaleY 展开，延后放出画面',
      en: 'Top and bottom bars scale in from their edges before revealing the frame',
    },
    category: 'entrance',
    tags: ['clip', 'gsap', 'stagger'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: LetterboxBars,
  },
  {
    id: 'adv-entrance-spring-delay-chain',
    name: { zh: '弹簧延迟链', en: 'Spring Delay Chain' },
    description: {
      zh: 'spring 参数配合 0.11s 递进延迟逐根弹出',
      en: 'A tuned spring on a 0.11s delay chain pops each bar in turn',
    },
    category: 'entrance',
    tags: ['spring', 'stagger', 'loop'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SpringDelayChain,
  },
  {
    id: 'adv-entrance-diagonal-stagger',
    name: { zh: '对角错峰', en: 'Diagonal Stagger' },
    description: {
      zh: '按行列之和错峰，位移沿对角线逐格逼近',
      en: 'Row plus column drives the stagger while offsets advance on a diagonal',
    },
    category: 'entrance',
    tags: ['stagger', 'depth', 'spring'],
    engines: ['motion'],
    deps: ['motion'],
    demo: DiagonalStagger,
  },
  {
    id: 'adv-entrance-curtain-split',
    name: { zh: '幕布分场', en: 'Curtain Split' },
    description: {
      zh: '两片幕布从中间向两侧拉开并交叠出场',
      en: 'Two halves scale apart from the seam and hand off to the content',
    },
    category: 'entrance',
    tags: ['clip', '3d', 'depth'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: CurtainSplit,
  },
  {
    id: 'adv-entrance-gradient-sweep',
    name: { zh: '渐变扫光', en: 'Gradient Sweep' },
    description: {
      zh: '移动 background-position 让高光扫过色带',
      en: 'Moves background-position so a highlight sweeps across each band',
    },
    category: 'entrance',
    tags: ['gradient', 'mask', 'loop'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: GradientSweep,
  },
]

export default entries