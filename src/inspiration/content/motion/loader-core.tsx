import { useRef } from 'react'
import { motion } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { Progress, Skeleton } from '@/components/ui/primitives'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'

gsap.registerPlugin(MorphSVGPlugin, useGSAP)

const RING_RADIUS = 34
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

function LoaderDotPulse() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="flex items-center gap-2">
        {[0, 1, 2].map((index) => (
          <motion.span
            key={index}
            initial={{ opacity: 0.25, scale: 0.7 }}
            animate={{ opacity: [0.25, 1, 0.25], scale: [0.7, 1.05, 0.7] }}
            transition={{
              duration: 1.1,
              delay: index * 0.16,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="size-3 rounded-full bg-primary"
          />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        pulse · 1.1s
      </span>
    </div>
  )
}

function LoaderGradientRing() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4">
      <svg viewBox="0 0 80 80" className="size-16" role="img" aria-label="Gradient ring spinner">
        <defs>
          <linearGradient id="loader-ring-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--atlas-primary)" />
            <stop offset="100%" stopColor="var(--atlas-accent)" />
          </linearGradient>
        </defs>
        <circle cx="40" cy="40" r={RING_RADIUS} fill="none" className="stroke-line" strokeWidth="3" />
        <circle
          cx="40"
          cy="40"
          r={RING_RADIUS}
          fill="none"
          stroke="url(#loader-ring-gradient)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${RING_CIRCUMFERENCE * 0.28} ${RING_CIRCUMFERENCE}`}
          className="origin-center animate-[atlas-spin_1.1s_linear_infinite]"
        />
      </svg>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        gradient stroke
      </span>
    </div>
  )
}

function LoaderSkeletonGrid() {
  return (
    <div className="grid h-full w-full grid-cols-2 gap-3 p-1">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-3">
          <div className="flex items-center gap-2">
            <Skeleton className="size-7 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-2 w-3/4 rounded-full" />
              <Skeleton className="h-2 w-1/2 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-2 w-2/3 rounded-full" />
        </div>
      ))}
    </div>
  )
}

function LoaderProgressShimmer() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-5 px-6">
      <div className="w-full space-y-2.5">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
            Syncing assets
          </span>
          <span className="font-mono text-[10px] text-primary">68%</span>
        </div>
        <div className="relative h-2 w-full overflow-hidden rounded-pill bg-surface-2">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '0%' }}
            transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1], repeat: Infinity, repeatDelay: 0.7 }}
            className="absolute inset-y-0 left-0 w-2/3 rounded-pill bg-primary"
          >
            <span className="absolute inset-0 bg-gradient-to-r from-transparent via-primary-fg/35 to-transparent bg-[length:220%_100%] animate-[atlas-shimmer_1.5s_linear_infinite]" />
          </motion.div>
        </div>
      </div>
      <Progress value={68} className="h-1 w-full" />
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        shimmer sweep
      </span>
    </div>
  )
}

const BLOB_A =
  'M60 18 C82 18 100 32 100 52 C100 74 84 88 62 88 C40 88 22 76 22 54 C22 32 38 18 60 18 Z'
const BLOB_B =
  'M60 12 C78 20 96 22 98 40 C100 58 88 70 74 78 C60 86 42 92 32 78 C22 64 24 46 34 34 C44 22 42 4 60 12 Z'
const BLOB_C =
  'M58 14 C78 14 98 30 96 50 C94 70 74 86 54 84 C34 82 20 66 24 48 C28 30 38 14 58 14 Z'

function LoaderMorphBlob() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      gsap
        .timeline({ repeat: -1, defaults: { duration: 1.8, ease: 'sine.inOut' } })
        .to('[data-blob]', { morphSVG: BLOB_B })
        .to('[data-blob]', { morphSVG: BLOB_C })
        .to('[data-blob]', { morphSVG: BLOB_A })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-4">
      <svg viewBox="0 0 120 120" className="size-20" role="img" aria-label="Morphing blob loader">
        <path data-blob d={BLOB_A} className="fill-primary-soft stroke-primary" strokeWidth="1.5" />
      </svg>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        MorphSVGPlugin
      </span>
    </div>
  )
}

function LoaderOrbit() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="relative size-20">
        <span className="absolute inset-0 rounded-full border border-dashed border-line" />
        <span className="absolute inset-0 animate-[atlas-spin_3.4s_linear_infinite]">
          <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-primary" />
          <span className="absolute top-1/2 -right-1 size-1.5 -translate-y-1/2 rounded-full bg-accent" />
        </span>
        <motion.span
          animate={{ rotate: -360 }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-[22%] rounded-full border border-line"
        >
          <span className="absolute top-1/2 -right-0.5 size-1.5 -translate-y-1/2 rounded-full bg-primary/70" />
        </motion.span>
        <span className="absolute inset-[38%] rounded-full bg-primary animate-[atlas-pulse_1.8s_ease-in-out_infinite]" />
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">orbit</span>
    </div>
  )
}

function LoaderEqualizer() {
  const bars = [38, 74, 52, 92, 60, 44]
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="flex h-14 items-end gap-1.5">
        {bars.map((height, index) => (
          <motion.span
            key={`${height}-${index}`}
            animate={{ scaleY: [0.28, 1, 0.42, 0.9, 0.28] }}
            transition={{
              duration: 1.5,
              delay: index * 0.11,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ height: `${height}%`, transformOrigin: '50% 50%' }}
            className={cn('w-2.5 rounded-pill', index % 2 === 0 ? 'bg-primary' : 'bg-accent')}
          />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">equalizer</span>
    </div>
  )
}

function LoaderTypingDots() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="flex items-end gap-1.5">
        {[0, 1, 2].map((index) => (
          <motion.span
            key={index}
            animate={{ y: [0, -6, 0], opacity: [0.45, 1, 0.45] }}
            transition={{
              duration: 0.72,
              delay: index * 0.15,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="size-2 rounded-full bg-accent"
          />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">someone is typing</span>
    </div>
  )
}

function LoaderCircularProgress() {
  const scope = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const readout = { value: 0 }
      gsap.to(readout, {
        value: 100,
        duration: 3,
        ease: 'power1.inOut',
        repeat: -1,
        repeatDelay: 0.5,
        onUpdate() {
          const rounded = Math.round(readout.value)
          if (labelRef.current) labelRef.current.textContent = `${rounded}`
          gsap.set('[data-arc]', {
            strokeDashoffset: RING_CIRCUMFERENCE * (1 - readout.value / 100),
          })
        },
      })
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="relative size-20">
        <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden>
          <circle cx="40" cy="40" r={RING_RADIUS} fill="none" className="stroke-line" strokeWidth="3" />
          <circle
            data-arc
            cx="40"
            cy="40"
            r={RING_RADIUS}
            fill="none"
            className="stroke-primary"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={RING_CIRCUMFERENCE}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center">
          <span ref={labelRef} className="font-mono text-lg text-fg">
            0
          </span>
          <span className="sr-only">percent complete</span>
        </span>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">0 → 100</span>
    </div>
  )
}

function LoaderWaveBars() {
  const bars = [0, 1, 2, 3, 4, 5, 6, 7]
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="flex h-12 items-center gap-1.5">
        {bars.map((index) => (
          <motion.span
            key={index}
            animate={{ height: [10, 44, 22, 48, 10] }}
            transition={{
              duration: 1.6,
              delay: index * 0.09,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="w-2 rounded-pill bg-accent/80"
          />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">wave</span>
    </div>
  )
}

function LoaderDotsWave() {
  const cells = Array.from({ length: 25 }, (_, index) => index)
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="grid grid-cols-5 gap-1.5">
        {cells.map((index) => (
          <motion.span
            key={index}
            animate={{ opacity: [0.18, 1, 0.18], scale: [0.8, 1.1, 0.8] }}
            transition={{
              duration: 1.4,
              delay: (index % 5) * 0.11 + Math.floor(index / 5) * 0.07,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="size-2 rounded-sm bg-primary"
          />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">diagonal wave</span>
    </div>
  )
}

function LoaderSpringDots() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="flex items-end gap-2">
        {[0, 1, 2, 3].map((index) => (
          <motion.span
            key={index}
            animate={{ y: [0, -14], scale: [1, 1.18] }}
            transition={{
              type: 'spring',
              stiffness: 320,
              damping: 8,
              mass: 0.7,
              delay: index * 0.08,
              repeat: Infinity,
              repeatType: 'mirror',
            }}
            className="size-3 rounded-full bg-primary"
          />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-subtle">
        spring · stagger 80ms
      </span>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'loader-dot-pulse',
    name: { zh: '三点脉冲', en: 'Three Dot Pulse' },
    description: {
      zh: '三个圆点按 160ms 错峰循环缩放与透明度变化',
      en: 'Three dots cycle scale and opacity on a 160ms stagger',
    },
    category: 'loader',
    tags: ['dots', 'pulse', 'loop'],
    engines: ['motion'],
    deps: ['motion'],
    demo: LoaderDotPulse,
  },
  {
    id: 'loader-gradient-ring',
    name: { zh: '渐变描边环', en: 'Gradient Ring' },
    description: {
      zh: 'SVG linearGradient 作为描边，配合 dasharray 弧段匀速旋转',
      en: 'An SVG linearGradient stroke with a dasharray arc rotating at linear speed',
    },
    category: 'loader',
    tags: ['svg', 'gradient', 'spin'],
    engines: ['svg', 'css'],
    deps: [],
    demo: LoaderGradientRing,
  },
  {
    id: 'loader-skeleton-grid',
    name: { zh: '骨架卡片网格', en: 'Skeleton Card Grid' },
    description: {
      zh: '用骨架屏占位块铺满网格，替代加载中的内容布局',
      en: 'Skeleton placeholder blocks fill a grid to hold layout while content loads',
    },
    category: 'loader',
    tags: ['skeleton', 'grid', 'placeholder'],
    engines: ['css'],
    deps: [],
    demo: LoaderSkeletonGrid,
  },
  {
    id: 'loader-progress-shimmer',
    name: { zh: '进度条流光', en: 'Progress Shimmer' },
    description: {
      zh: '进度填充内叠加横向流光层，配合一次性推进动画',
      en: 'A horizontal shimmer layer sweeps across a determinate progress fill',
    },
    category: 'loader',
    tags: ['progress', 'shimmer', 'bar'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: LoaderProgressShimmer,
  },
  {
    id: 'loader-morph-blob',
    name: { zh: '形变有机块', en: 'Morphing Blob' },
    description: {
      zh: 'MorphSVGPlugin 在三条同点数路径之间循环补间',
      en: 'MorphSVGPlugin interpolates between three point-matched paths on a loop',
    },
    category: 'loader',
    tags: ['morph', 'svg', 'organic'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: LoaderMorphBlob,
  },
  {
    id: 'loader-orbit',
    name: { zh: '轨道卫星', en: 'Orbit With Satellites' },
    description: {
      zh: '虚线轨道上分布卫星点，反向旋转的内圈与呼吸核心',
      en: 'Satellites ride a dashed orbit while an inner ring counter-rotates',
    },
    category: 'loader',
    tags: ['orbit', 'rotate', 'loop'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: LoaderOrbit,
  },
  {
    id: 'loader-equalizer',
    name: { zh: '均衡器条', en: 'Equalizer Bars' },
    description: {
      zh: '多根条形以不同相位做 scaleY 关键帧循环',
      en: 'Bars loop scaleY keyframes on offset phases',
    },
    category: 'loader',
    tags: ['bars', 'keyframe', 'loop'],
    engines: ['motion'],
    deps: ['motion'],
    demo: LoaderEqualizer,
  },
  {
    id: 'loader-typing-dots',
    name: { zh: '正在输入', en: 'Typing Indicator' },
    description: {
      zh: '三点上下跳动加透明度渐变，模拟输入中的等待',
      en: 'Three dots bounce vertically and fade to imply pending input',
    },
    category: 'loader',
    tags: ['dots', 'typing', 'loop'],
    engines: ['motion'],
    deps: ['motion'],
    demo: LoaderTypingDots,
  },
  {
    id: 'loader-circular-progress',
    name: { zh: '环形进度计数', en: 'Circular Progress Counter' },
    description: {
      zh: 'dashoffset 推进环形进度，同时补间百分比数字',
      en: 'dashoffset drives the ring while a tween counts the percentage',
    },
    category: 'loader',
    tags: ['progress', 'counter', 'svg'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: LoaderCircularProgress,
  },
  {
    id: 'loader-wave-bars',
    name: { zh: '无限波形条', en: 'Infinite Wave Bars' },
    description: {
      zh: '条形高度沿索引错峰，形成向左推进的波形',
      en: 'Bar heights are offset by index to form a travelling wave',
    },
    category: 'loader',
    tags: ['bars', 'wave', 'loop'],
    engines: ['motion'],
    deps: ['motion'],
    demo: LoaderWaveBars,
  },
  {
    id: 'loader-dots-grid-wave',
    name: { zh: '点阵斜向脉冲', en: 'Dots Grid Pulse Wave' },
    description: {
      zh: '点阵按行列错峰计算延迟，形成斜向扩散的脉冲',
      en: 'Grid dots stagger by row and column to send a diagonal pulse outward',
    },
    category: 'loader',
    tags: ['grid', 'dots', 'wave'],
    engines: ['motion'],
    deps: ['motion'],
    demo: LoaderDotsWave,
  },
  {
    id: 'loader-spring-dots',
    name: { zh: '弹性加载点', en: 'Springy Loading Dots' },
    description: {
      zh: 'spring 刚度加 mirror 循环，点位带 80ms 错峰',
      en: 'A spring with repeat mirror loops the dots on an 80ms stagger',
    },
    category: 'loader',
    tags: ['spring', 'dots', 'stagger'],
    engines: ['motion'],
    deps: ['motion'],
    demo: LoaderSpringDots,
  },
]

export default entries