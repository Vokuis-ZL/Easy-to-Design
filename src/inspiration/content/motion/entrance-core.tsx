import { useRef } from 'react'
import { motion } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'

gsap.registerPlugin(useGSAP)

function FadeUp() {
  return (
    <div className="flex h-full w-full items-center justify-center gap-2">
      {[0, 1, 2, 3].map((index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="size-7 rounded-md bg-primary"
        />
      ))}
    </div>
  )
}

const OFFSETS: Record<string, { x: number; y: number }> = {
  left: { x: -70, y: 0 },
  right: { x: 70, y: 0 },
  top: { x: 0, y: -70 },
  bottom: { x: 0, y: 70 },
}

function SlideIn() {
  const edges = ['left', 'right', 'top', 'bottom']
  return (
    <div className="grid h-full w-full grid-cols-2 gap-2">
      {edges.map((edge, index) => (
        <motion.div
          key={edge}
          initial={{ opacity: 0, ...OFFSETS[edge] }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.55, delay: index * 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-md bg-accent"
        />
      ))}
    </div>
  )
}

function ScalePop() {
  return (
    <div className="flex h-full w-full items-center justify-center gap-3">
      {[0, 1, 2].map((index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, scale: 0.3 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: 0.7,
            delay: index * 0.14,
            type: 'spring',
            stiffness: 260,
            damping: 14,
          }}
          className="size-8 rounded-full bg-primary"
        />
      ))}
    </div>
  )
}

function StaggerGrid() {
  const cells = Array.from({ length: 12 })
  return (
    <div className="grid h-full w-full grid-cols-4 gap-1.5">
      {cells.map((_, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, scale: 0.4, rotate: -20 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{
            duration: 0.5,
            delay: index * 0.04,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="rounded-sm bg-primary/80"
        />
      ))}
    </div>
  )
}

function ClipReveal() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="overflow-hidden rounded-md">
        <motion.div
          initial={{ y: '-110%' }}
          animate={{ y: '0%' }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="bg-gradient-to-r from-primary to-accent px-6 py-3 font-display text-sm font-semibold text-primary-fg"
        >
          Reveal
        </motion.div>
      </div>
    </div>
  )
}

function BlurUp() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2">
      {['Blur up', 'Blur in'].map((label, index) => (
        <motion.div
          key={label}
          initial={{ opacity: 0, y: 18, filter: 'blur(12px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.8, delay: index * 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-md border border-line bg-surface-2 px-4 py-2 text-[13px] text-fg"
        >
          {label}
        </motion.div>
      ))}
    </div>
  )
}

function GsapTimeline() {
  const scope = useRef<HTMLDivElement>(null)
  const { contextSafe } = useGSAP(() => {}, { scope })

  const run = contextSafe((): void => {
    if (!scope.current) return
    const bars = scope.current.querySelectorAll('[data-bar]')
    if (bars.length === 0) return
    gsap.killTweensOf(bars)
    const timeline = gsap.timeline()
    bars.forEach((bar, index) => {
      timeline.fromTo(
        bar,
        { scaleY: 0.1, opacity: 0.2 },
        { scaleY: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)' },
        index * 0.08,
      )
    })
  })

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div ref={scope} className="flex h-16 items-end gap-1.5">
        {[40, 70, 55, 90, 65, 80].map((height, index) => (
          <button
            key={height}
            data-bar
            type="button"
            onClick={run}
            style={{ height: `${height}%` }}
            className="w-3 cursor-pointer rounded-t-sm bg-primary transition-[filter] hover:brightness-110"
          >
            <span className="sr-only">{index}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function RotateX() {
  return (
    <div className="flex h-full w-full items-center justify-center" style={{ perspective: 600 }}>
      {[0, 1, 2].map((index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, rotateX: -90, y: -30 }}
          animate={{ opacity: 1, rotateX: 0, y: 0 }}
          transition={{ duration: 0.7, delay: index * 0.15, ease: [0.16, 1, 0.3, 1] }}
          className={cn('mx-1 h-14 w-10 rounded-md', index === 1 ? 'bg-accent' : 'bg-primary')}
        />
      ))}
    </div>
  )
}

function ElasticCards() {
  return (
    <div className="flex h-full w-full items-center justify-center gap-2">
      {[0, 1, 2].map((index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
          transition={{
            opacity: { duration: 0.4, delay: index * 0.1 },
            scale: { duration: 0.7, delay: index * 0.1, ease: [0.34, 1.56, 0.64, 1] },
            y: { duration: 2, delay: 0.8 + index * 0.1, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="h-12 w-10 rounded-md bg-gradient-to-b from-primary to-accent"
        />
      ))}
    </div>
  )
}

function SkeletonShimmer() {
  return (
    <div className="flex h-full w-full flex-col gap-2 p-2">
      <div className="flex items-center gap-2">
        <div className="size-8 shrink-0 rounded-full bg-gradient-to-r from-surface-2 via-elevated to-surface-2 bg-[length:200%_100%] animate-[atlas-shimmer_1.4s_linear_infinite]" />
        <div className="flex-1 space-y-1.5">
          <div className="h-2 w-1/2 rounded-full bg-gradient-to-r from-surface-2 via-elevated to-surface-2 bg-[length:200%_100%] animate-[atlas-shimmer_1.4s_linear_infinite]" />
          <div className="h-2 w-3/4 rounded-full bg-gradient-to-r from-surface-2 via-elevated to-surface-2 bg-[length:200%_100%] animate-[atlas-shimmer_1.6s_linear_infinite]" />
        </div>
      </div>
      <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-surface-2 via-elevated to-surface-2 bg-[length:200%_100%] animate-[atlas-shimmer_1.8s_linear_infinite]" />
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'fade-up',
    name: { zh: '淡入上移', en: 'Fade Up' },
    description: { zh: '最经典的入场：透明度加 Y 轴位移，配合四方向缓动', en: 'The classic entrance: opacity plus Y translation with four-directional easing' },
    category: 'entrance',
    tags: ['fade', 'translate', 'stagger'],
    engines: ['motion'],
    deps: ['motion'],
    demo: FadeUp,
  },
  {
    id: 'slide-in-four-directions',
    name: { zh: '四向滑入', en: 'Slide In Four Directions' },
    description: { zh: '从左、右、上、下四个方向依次滑入', en: 'Slides in sequentially from left, right, top and bottom' },
    category: 'entrance',
    tags: ['slide', 'translate', 'grid'],
    engines: ['motion'],
    deps: ['motion'],
    demo: SlideIn,
  },
  {
    id: 'scale-pop',
    name: { zh: '弹性缩放', en: 'Scale Pop' },
    description: { zh: 'spring 物理弹性入场，带过冲回弹', en: 'Spring-physics entrance with overshoot and settle' },
    category: 'entrance',
    tags: ['scale', 'spring'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ScalePop,
  },
  {
    id: 'stagger-grid',
    name: { zh: '网格错峰', en: 'Stagger Grid' },
    description: { zh: '12 个格子按索引错峰缩放旋转入场', en: 'Twelve cells scale and rotate in on an index-based stagger' },
    category: 'entrance',
    tags: ['stagger', 'grid'],
    engines: ['motion'],
    deps: ['motion'],
    demo: StaggerGrid,
  },
  {
    id: 'clip-reveal',
    name: { zh: '遮罩揭示', en: 'Clip Reveal' },
    description: { zh: 'overflow 遮罩内自上而下的揭示动画', en: 'Top-down reveal inside an overflow clip' },
    category: 'entrance',
    tags: ['clip', 'reveal'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ClipReveal,
  },
  {
    id: 'blur-up',
    name: { zh: '模糊聚焦', en: 'Blur Up' },
    description: { zh: '从高斯模糊中浮现并上移', en: 'Emerges from a Gaussian blur while rising' },
    category: 'entrance',
    tags: ['blur', 'filter'],
    engines: ['motion'],
    deps: ['motion'],
    demo: BlurUp,
  },
  {
    id: 'gsap-bar-timeline',
    name: { zh: 'GSAP 柱状时间线', en: 'GSAP Bar Timeline' },
    description: { zh: '用 GSAP timeline 让柱子按 back.out 缓动依次弹出', en: 'A GSAP timeline pops bars in sequence with back.out easing' },
    category: 'entrance',
    tags: ['gsap', 'timeline', 'chart'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: GsapTimeline,
  },
  {
    id: 'rotate-x',
    name: { zh: 'X 轴翻转', en: 'Rotate X' },
    description: { zh: '3D 透视下的 X 轴翻转入场', en: 'Entrance with an X-axis flip under 3D perspective' },
    category: 'entrance',
    tags: ['3d', 'rotate', 'perspective'],
    engines: ['motion'],
    deps: ['motion'],
    demo: RotateX,
  },
  {
    id: 'elastic-float',
    name: { zh: '弹性浮动', en: 'Elastic Float' },
    description: { zh: '弹性入场后持续上下浮动', en: 'Springy entrance followed by a continuous float' },
    category: 'entrance',
    tags: ['spring', 'float', 'loop'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ElasticCards,
  },
  {
    id: 'skeleton-shimmer',
    name: { zh: '骨架微光', en: 'Skeleton Shimmer' },
    description: { zh: '加载骨架的流光扫过效果', en: 'The sweeping shimmer used by loading skeletons' },
    category: 'entrance',
    tags: ['skeleton', 'loading', 'shimmer'],
    engines: ['css'],
    deps: [],
    demo: SkeletonShimmer,
  },
]

export default entries