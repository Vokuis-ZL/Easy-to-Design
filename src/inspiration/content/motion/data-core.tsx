import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import * as echarts from 'echarts'
import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
} from 'recharts'
import type { EntryDraft } from '@/lib/registry/types'
import { useInView, useInterval } from '@/lib/hooks'

gsap.registerPlugin(useGSAP)

function token(name: string, fallback = 'transparent'): string {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value === '' ? fallback : value
}

function useThemeEpoch(): number {
  const [epoch, setEpoch] = useState(0)
  useEffect(() => {
    const root = document.documentElement
    const observer = new MutationObserver(() => setEpoch((value) => value + 1))
    observer.observe(root, { attributes: true, attributeFilter: ['data-mode', 'data-theme'] })
    return () => observer.disconnect()
  }, [])
  return epoch
}

function CountUp() {
  const scope = useRef<HTMLDivElement>(null)
  const out = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const box = useRef({ value: 0 })

  const paint = (): void => {
    if (out.current) out.current.textContent = Math.round(box.current.value).toLocaleString('en-US')
    if (bar.current) bar.current.style.transform = `scaleX(${box.current.value / 1284762})`
  }

  const play = (): void => {
    gsap.killTweensOf(box.current)
    box.current.value = 0
    paint()
    gsap.to(box.current, {
      value: 1284762,
      duration: 1.8,
      ease: 'power3.out',
      snap: { value: 1 },
      onUpdate: paint,
    })
  }

  useGSAP(play, { scope })

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center gap-3 p-4">
      <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-subtle">
        Total requests
      </span>
      <span
        ref={out}
        className="font-display text-[34px] leading-none font-semibold tracking-tight text-fg tabular-nums"
      >
        0
      </span>
      <div className="h-1 w-full overflow-hidden rounded-pill bg-surface-2">
        <div ref={bar} className="h-full w-full origin-left rounded-pill bg-primary" />
      </div>
      <button
        type="button"
        onClick={play}
        className="cursor-pointer rounded-sm border border-line bg-surface-2 px-3.5 py-1.5 text-[12px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated"
      >
        Replay
      </button>
    </div>
  )
}

function CountUpAffix() {
  const money = useRef<HTMLSpanElement>(null)
  const rate = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const play = (
      node: HTMLSpanElement | null,
      to: number,
      decimals: number,
      delay: number,
    ): gsap.core.Tween | null => {
      if (!node) return null
      const box = { value: 0 }
      const write = (): void => {
        node.textContent = box.value.toFixed(decimals)
      }
      write()
      if (reduce) {
        box.value = to
        write()
        return null
      }
      return gsap.to(box, {
        value: to,
        duration: 1.5,
        delay,
        ease: 'power2.out',
        snap: decimals > 0 ? { value: 0.01 } : { value: 1 },
        onUpdate: write,
      })
    }
    const a = play(money.current, 2480, 0, 0)
    const b = play(rate.current, 99.86, 2, 0.15)
    return () => {
      a?.kill()
      b?.kill()
    }
  }, [])

  return (
    <div className="grid h-full w-full grid-cols-2 items-center gap-2 p-4">
      <div className="flex flex-col gap-1.5 rounded-md border border-line bg-surface px-3.5 py-3">
        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">
          Revenue
        </span>
        <span className="font-display text-[22px] leading-none font-semibold text-fg tabular-nums">
          <span className="text-subtle">$</span>
          <span ref={money} className="tabular-nums">
            0
          </span>
        </span>
      </div>
      <div className="flex flex-col gap-1.5 rounded-md border border-line bg-surface px-3.5 py-3">
        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">
          Uptime
        </span>
        <span className="font-display text-[22px] leading-none font-semibold text-fg tabular-nums">
          <span ref={rate} className="tabular-nums">
            0
          </span>
          <span className="text-subtle">%</span>
        </span>
      </div>
    </div>
  )
}

function ProgressRing() {
  const scope = useRef<HTMLDivElement>(null)
  const stroke = useRef<SVGCircleElement>(null)
  const read = useRef<HTMLSpanElement>(null)
  const box = useRef({ value: 0 })
  const size = 46
  const circumference = 2 * Math.PI * size

  useGSAP(() => {
    const paint = (): void => {
      const value = box.current.value
      if (stroke.current) {
        stroke.current.style.strokeDashoffset = String(circumference * (1 - value / 100))
      }
      if (read.current) read.current.textContent = `${Math.round(value)}%`
    }
    gsap.killTweensOf(box.current)
    box.current.value = 0
    paint()
    gsap.to(box.current, {
      value: 78,
      duration: 1.7,
      ease: 'power3.out',
      snap: { value: 1 },
      onUpdate: paint,
    })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center gap-5 p-4">
      <div className="relative size-[112px] shrink-0">
        <svg viewBox="0 0 112 112" className="size-full -rotate-90">
          <circle cx="56" cy="56" r={size} fill="none" stroke="var(--atlas-surface-2)" strokeWidth="8" />
          <circle
            ref={stroke}
            cx="56"
            cy="56"
            r={size}
            fill="none"
            stroke="var(--atlas-primary)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference}
          />
        </svg>
        <span
          ref={read}
          className="absolute inset-0 flex items-center justify-center font-display text-[18px] font-semibold text-fg tabular-nums"
        >
          0%
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">
          Storage
        </span>
        <span className="text-[13px] leading-snug text-muted">78.4 GB of 100 GB used</span>
        <span className="text-[12px] font-medium text-primary tabular-nums">21.6 GB free</span>
      </div>
    </div>
  )
}

const SIGNUPS = [
  { m: 'Jan', v: 42 },
  { m: 'Feb', v: 58 },
  { m: 'Mar', v: 47 },
  { m: 'Apr', v: 81 },
  { m: 'May', v: 69 },
  { m: 'Jun', v: 96 },
]

function RechartsBars() {
  return (
    <div className="flex h-full w-full flex-col gap-2.5 p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
          Signups
        </span>
        <span className="font-display text-[15px] font-semibold text-fg tabular-nums">393</span>
      </div>
      <div className="h-32 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={SIGNUPS} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="m"
              axisLine={false}
              tickLine={false}
              interval={0}
              tick={{ fill: 'var(--atlas-subtle)', fontSize: 10 }}
            />
            <Bar
              dataKey="v"
              fill="var(--atlas-primary)"
              radius={[4, 4, 0, 0]}
              isAnimationActive
              animationDuration={1200}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

const TREND = [24, 31, 28, 42, 39, 52, 48, 61, 58, 74, 69, 86]

function RechartsLine() {
  const points = useMemo(() => TREND.map((value, index) => ({ i: index, value })), [])
  return (
    <div className="flex h-full w-full flex-col gap-2.5 p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
          Latency p95
        </span>
        <span className="font-display text-[15px] font-semibold text-fg tabular-nums">86 ms</span>
      </div>
      <div className="h-32 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 6, right: 6, bottom: 6, left: 0 }}>
            <XAxis dataKey="i" hide />
            <Line
              dataKey="value"
              type="monotone"
              stroke="var(--atlas-primary)"
              strokeWidth={2}
              strokeLinecap="round"
              dot={false}
              isAnimationActive
              animationDuration={1500}
              animationEasing="ease-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

const SPLIT = [
  { name: 'Direct', value: 46, tone: '--atlas-primary' },
  { name: 'Search', value: 31, tone: '--atlas-accent' },
  { name: 'Social', value: 23, tone: '--atlas-border-strong' },
]

function RechartsPie() {
  return (
    <div className="flex h-full w-full items-center gap-4 p-4">
      <div className="relative size-[112px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={SPLIT}
              dataKey="value"
              nameKey="name"
              innerRadius={30}
              outerRadius={50}
              paddingAngle={2}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              isAnimationActive
              animationDuration={1200}
              animationEasing="ease-out"
            >
              {SPLIT.map((slice) => (
                <Cell key={slice.tone} fill={`var(${slice.tone})`} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <span className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-[15px] leading-none font-semibold text-fg tabular-nums">
            100%
          </span>
          <span className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-subtle">Share</span>
        </span>
      </div>
      <ul className="flex min-w-0 flex-1 flex-col gap-2">
        {SPLIT.map((slice) => (
          <li key={slice.tone} className="flex items-center gap-2 text-[12px] text-muted">
            <span
              className="size-2 shrink-0 rounded-xs"
              style={{ background: `var(${slice.tone})` }}
            />
            <span className="truncate">{slice.name}</span>
            <span className="ml-auto font-mono text-[11px] text-fg tabular-nums">
              {slice.value}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']

function EChartsBars() {
  const epoch = useThemeEpoch()
  const el = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = el.current
    if (!node) return
    const primary = token('--atlas-primary')
    const border = token('--atlas-border')
    const chart = echarts.init(node)
    chart.setOption({
      animationDuration: 1100,
      animationEasing: 'cubicOut',
      grid: { left: 4, right: 8, top: 10, bottom: 2, containLabel: true },
      xAxis: {
        type: 'category',
        data: MONTHS,
        axisLine: { lineStyle: { color: border } },
        axisTick: { show: false },
        axisLabel: { color: token('--atlas-subtle'), fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: border } },
        axisLabel: { color: token('--atlas-subtle'), fontSize: 10 },
      },
      series: [
        {
          type: 'bar',
          data: [42, 58, 47, 81, 69, 96],
          barWidth: '52%',
          itemStyle: { color: primary, borderRadius: [4, 4, 0, 0] },
        },
      ],
    })

    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(node)
    return () => {
      observer.disconnect()
      chart.dispose()
    }
  }, [epoch])

  return (
    <div className="flex h-full w-full flex-col gap-2.5 p-4">
      <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
        ECharts · bar
      </span>
      <div ref={el} className="h-32 w-full min-w-0" />
    </div>
  )
}

function EChartsLine() {
  const epoch = useThemeEpoch()
  const el = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = el.current
    if (!node) return
    const accent = token('--atlas-accent')
    const soft = token('--atlas-accent-soft')
    const border = token('--atlas-border')
    const chart = echarts.init(node)
    chart.setOption({
      animationDuration: 1200,
      animationEasing: 'cubicOut',
      grid: { left: 4, right: 12, top: 12, bottom: 2, containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: MONTHS,
        axisLine: { lineStyle: { color: border } },
        axisTick: { show: false },
        axisLabel: { color: token('--atlas-subtle'), fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: border } },
        axisLabel: { color: token('--atlas-subtle'), fontSize: 10 },
      },
      series: [
        {
          type: 'line',
          smooth: true,
          data: [24, 31, 28, 42, 39, 52],
          symbol: 'circle',
          symbolSize: 7,
          lineStyle: { width: 2, color: accent },
          itemStyle: { color: accent, borderColor: token('--atlas-surface'), borderWidth: 2 },
          areaStyle: { color: soft, opacity: 0.45 },
        },
      ],
    })

    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(node)
    return () => {
      observer.disconnect()
      chart.dispose()
    }
  }, [epoch])

  return (
    <div className="flex h-full w-full flex-col gap-2.5 p-4">
      <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
        ECharts · smooth line
      </span>
      <div ref={el} className="h-32 w-full min-w-0" />
    </div>
  )
}

function EChartsGauge() {
  const epoch = useThemeEpoch()
  const node = useRef<HTMLDivElement>(null)
  const chart = useRef<echarts.ECharts | null>(null)
  const box = useRef({ value: 0 })

  useEffect(() => {
    const target = node.current
    if (!target) return
    const primary = token('--atlas-primary')
    const border = token('--atlas-border')
    const instance = echarts.init(target)
    chart.current = instance
    const write = (value: number): void => {
      instance.setOption({
        series: [{ data: [{ value, name: 'CPU load' }] }],
      })
    }
    write(0)
    instance.setOption({
      animation: false,
      series: [
        {
          type: 'gauge',
          startAngle: 210,
          endAngle: -30,
          min: 0,
          max: 100,
          radius: '104%',
          center: ['50%', '62%'],
          progress: { show: true, width: 9, itemStyle: { color: primary } },
          axisLine: { lineStyle: { width: 9, color: [[1, border]] } },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          pointer: { show: false },
          anchor: { show: false },
          title: {
            offsetCenter: [0, '38%'],
            color: token('--atlas-subtle'),
            fontSize: 10,
          },
          detail: {
            valueAnimation: false,
            offsetCenter: [0, '6%'],
            color: token('--atlas-fg'),
            fontSize: 22,
            fontWeight: 600,
            formatter: '{value}%',
          },
          data: [{ value: 0, name: 'CPU load' }],
        },
      ],
    })

    const tween = gsap.to(box.current, {
      value: 64,
      duration: 1.6,
      ease: 'power3.out',
      snap: { value: 1 },
      onUpdate: () => write(Math.round(box.current.value)),
    })

    const observer = new ResizeObserver(() => instance.resize())
    observer.observe(target)
    return () => {
      tween.kill()
      observer.disconnect()
      instance.dispose()
      chart.current = null
    }
  }, [epoch])

  return (
    <div className="flex h-full w-full flex-col gap-1 p-4">
      <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
        ECharts · gauge
      </span>
      <div ref={node} className="h-[140px] w-full min-w-0" />
    </div>
  )
}

const SPARK = [12, 18, 15, 24, 21, 30, 27, 36, 33, 41]
const SPARK_W = 220
const SPARK_H = 56

function SparklinePath() {
  const max = Math.max(...SPARK)
  const min = Math.min(...SPARK)
  const span = max - min || 1
  const nodes = SPARK.map((value, index) => {
    const x = (index / (SPARK.length - 1)) * SPARK_W
    const y = SPARK_H - ((value - min) / span) * (SPARK_H - 12) - 6
    return { x, y }
  })
  const line = nodes
    .map((node, index) => `${index === 0 ? 'M' : 'L'}${node.x.toFixed(1)} ${node.y.toFixed(1)}`)
    .join(' ')
  const last = nodes[nodes.length - 1]
  return { line, last: last ?? { x: SPARK_W, y: SPARK_H / 2 } }
}

function SparklineDraw() {
  const scope = useRef<HTMLDivElement>(null)
  const { line, last } = useMemo(() => SparklinePath(), [])
  const area = `${line} L${SPARK_W} ${SPARK_H} L0 ${SPARK_H} Z`

  useGSAP(() => {
    const path = scope.current?.querySelector('[data-spark-line]')
    if (!(path instanceof SVGPathElement)) return
    const total = path.getTotalLength()
    gsap.fromTo(
      path,
      { strokeDasharray: total, strokeDashoffset: total },
      { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut' },
    )
  }, { scope })

  return (
    <div className="flex h-full w-full flex-col justify-center gap-3 p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
          Sessions
        </span>
        <span className="font-display text-[20px] leading-none font-semibold text-fg tabular-nums">
          4,128
        </span>
      </div>
      <div ref={scope} className="w-full">
        <svg viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} className="h-14 w-full" preserveAspectRatio="none">
          <defs>
            <linearGradient id="data-spark-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--atlas-primary)" stopOpacity="0.34" />
              <stop offset="100%" stopColor="var(--atlas-primary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill="url(#data-spark-fill)" />
          <path
            data-spark-line
            d={line}
            fill="none"
            stroke="var(--atlas-primary)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx={last.x} cy={last.y} r="2.8" fill="var(--atlas-primary)" />
        </svg>
      </div>
      <div className="flex justify-between font-mono text-[10px] text-subtle">
        <span>Mon</span>
        <span>Tue</span>
        <span>Wed</span>
        <span>Thu</span>
        <span>Fri</span>
      </div>
    </div>
  )
}

const HEAT_ROWS = 5
const HEAT_COLS = 12
const HEAT = Array.from({ length: HEAT_ROWS * HEAT_COLS }, (_, index) => {
  const wave = Math.sin(index * 1.7) * 0.5 + 0.5
  const jitter = ((index * 37) % 11) / 22
  return Math.round(14 + (wave * 0.75 + jitter * 0.25) * 86)
})

function Heatmap() {
  const { ref, inView } = useInView<HTMLDivElement>({ rootMargin: '40px' })

  return (
    <div className="flex h-full w-full flex-col justify-center gap-3 p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
          Activity
        </span>
        <span className="font-mono text-[11px] text-muted tabular-nums">{HEAT.length} cells</span>
      </div>
      <div
        ref={ref}
        className="grid w-full grid-cols-12 gap-[3px]"
        style={{ gridTemplateRows: `repeat(${HEAT_ROWS}, 15px)` }}
      >
        {HEAT.map((value, index) => {
          const row = Math.floor(index / HEAT_COLS)
          const delay = row * 70 + (index % HEAT_COLS) * 18
          return (
            <span
              key={index}
              className="rounded-[2px]"
              style={{
                background: `color-mix(in oklab, var(--atlas-primary) ${value}%, var(--atlas-surface-2))`,
                opacity: inView ? 1 : 0,
                transform: inView ? 'scale(1)' : 'scale(0.35)',
                transition: `opacity 300ms ease ${delay}ms, transform 400ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

const ODO = [
  { label: 'Views', value: 12840, places: 5 },
  { label: 'Orders', value: 942, places: 4 },
]

function Odometer() {
  const cells = useRef<Array<Array<HTMLSpanElement | null>>>([])

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const tweens = ODO.flatMap((group, groupIndex) =>
      Array.from({ length: group.places }, (_, place) => {
        const node = cells.current[groupIndex]?.[place]
        if (!node) return null
        const divisor = Math.pow(10, group.places - 1 - place)
        const target = Math.floor(group.value / divisor) % 10
        const box = { value: 0 }
        const write = (): void => {
          const digit = Math.round(box.value) % 10
          node.style.transform = `translateY(-${digit * 10}%)`
        }
        write()
        if (reduce) {
          box.value = target
          write()
          return null
        }
        return gsap.to(box, {
          value: target,
          duration: 1.9,
          delay: groupIndex * 0.2 + place * 0.11,
          ease: 'power3.out',
          snap: { value: 1 },
          onUpdate: write,
        })
      }),
    )
    return () => {
      for (const tween of tweens) tween?.kill()
    }
  }, [])

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-4">
      {ODO.map((group, groupIndex) => (
        <div key={group.label} className="flex flex-col gap-1.5">
          <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">
            {group.label}
          </span>
          <div className="flex gap-1">
            {Array.from({ length: group.places }, (_, place) => (
              <span
                key={place}
                className="relative h-9 w-[18px] overflow-hidden rounded-sm border border-line bg-surface-2"
              >
                <span
                  ref={(el) => {
                    const row = cells.current[groupIndex] ?? (cells.current[groupIndex] = [])
                    row[place] = el
                  }}
                  className="absolute inset-x-0 top-0 flex flex-col transition-transform duration-100 ease-linear"
                >
                  {Array.from({ length: 10 }, (_, digit) => (
                    <span
                      key={digit}
                      className="flex h-9 items-center justify-center font-display text-[18px] font-semibold text-fg tabular-nums"
                    >
                      {digit}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function ScrollStat() {
  const { ref, inView } = useInView<HTMLDivElement>({ rootMargin: '60px' })
  const [value, setValue] = useState(0)
  const [delta, setDelta] = useState(0)
  const box = useRef({ value: 0 })
  const growth = useRef({ value: 0 })

  useEffect(() => {
    if (!inView) return
    gsap.killTweensOf(box.current)
    box.current.value = 0
    gsap.to(box.current, {
      value: 24380,
      duration: 1.7,
      ease: 'power3.out',
      snap: { value: 1 },
      onUpdate: () => setValue(Math.round(box.current.value)),
    })
    gsap.killTweensOf(growth.current)
    growth.current.value = 0
    gsap.to(growth.current, {
      value: 14.6,
      duration: 1.5,
      ease: 'power2.out',
      snap: { value: 0.1 },
      onUpdate: () => setDelta(Number(growth.current.value.toFixed(1))),
    })
  }, [inView])

  return (
    <div ref={ref} className="flex h-full w-full items-center justify-center p-4">
      <div className="w-full rounded-lg border border-line bg-surface p-4">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
            Monthly active
          </span>
          <span className="rounded-pill bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary tabular-nums">
            +{delta.toFixed(1)}%
          </span>
        </div>
        <div className="mt-2 flex items-end gap-1.5">
          <span className="font-display text-[34px] leading-none font-semibold tracking-tight text-fg tabular-nums">
            {value.toLocaleString('en-US')}
          </span>
          <span className="pb-1 text-[12px] text-subtle">users</span>
        </div>
        <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-pill bg-surface-2">
          <div
            className="h-full rounded-pill bg-primary transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ width: `${Math.min(100, (value / 30000) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}

function LiveChart() {
  const [data, setData] = useState(() => [38, 44, 35, 52, 47, 58, 49, 62, 55, 68])

  useInterval(() => {
    setData((prev) => {
      const next = prev.slice(1)
      const last = prev[prev.length - 1] ?? 50
      next.push(Math.max(18, Math.min(92, Math.round(last + (Math.random() - 0.45) * 22))))
      return next
    })
  }, 1400)

  const series = useMemo(() => data.map((value, index) => ({ i: index, value })), [data])
  const current = data[data.length - 1] ?? 0

  return (
    <div className="flex h-full w-full flex-col gap-2.5 p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-subtle">
          <span className="size-1.5 rounded-pill bg-success" />
          Live
        </span>
        <span className="font-mono text-[11px] text-muted tabular-nums">{current}</span>
      </div>
      <div className="h-32 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 6, right: 6, bottom: 6, left: 0 }}>
            <XAxis dataKey="i" hide />
            <Line
              dataKey="value"
              type="monotone"
              stroke="var(--atlas-accent)"
              strokeWidth={2}
              strokeLinecap="round"
              dot={false}
              isAnimationActive
              animationDuration={900}
              animationEasing="ease-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'data-count-up',
    name: { zh: '数字滚动', en: 'Count Up' },
    description: {
      zh: '用 GSAP 把代理对象补间到目标值，按整数取整并输出千分位',
      en: 'GSAP tweens a proxy object to the target, snapping to integers and formatting with separators',
    },
    category: 'data',
    tags: ['number', 'counter', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CountUp,
  },
  {
    id: 'data-count-up-affix',
    name: { zh: '前后缀计数', en: 'Count Up Affix' },
    description: {
      zh: '货币前缀与百分比小数共用一套补间，按各自精度分别取整',
      en: 'Currency prefix and percentage decimals share one tween, snapping to their own precision',
    },
    category: 'data',
    tags: ['number', 'counter', 'affix'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CountUpAffix,
  },
  {
    id: 'data-progress-ring',
    name: { zh: '进度环', en: 'Progress Ring' },
    description: {
      zh: '同一个计数补间同时驱动 SVG 描边 dashoffset 与中心读数',
      en: 'One count-up tween drives both the SVG stroke dashoffset and the centre readout',
    },
    category: 'data',
    tags: ['svg', 'progress', 'counter'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: ProgressRing,
  },
  {
    id: 'data-recharts-bar-grow',
    name: { zh: '柱状图生长', en: 'Recharts Bar Grow' },
    description: {
      zh: '定高容器内用 ResponsiveContainer 渲染柱状图，靠内置动画升起柱子',
      en: 'Recharts bars rise inside a sized wrapper using ResponsiveContainer and built-in animation',
    },
    category: 'data',
    tags: ['recharts', 'bar', 'grow'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RechartsBars,
  },
  {
    id: 'data-recharts-line-draw',
    name: { zh: '折线描线', en: 'Recharts Line Draw' },
    description: {
      zh: '隐藏坐标轴后由 Recharts 沿 monotone 路径逐渐描出曲线',
      en: 'With the axes hidden, Recharts progressively draws a curve along the monotone path',
    },
    category: 'data',
    tags: ['recharts', 'line', 'draw'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RechartsLine,
  },
  {
    id: 'data-recharts-donut',
    name: { zh: '环形图切片', en: 'Recharts Donut' },
    description: {
      zh: '内外半径加 paddingAngle 构形，切片从零半径逐个展开',
      en: 'Inner and outer radii plus paddingAngle shape the donut, slices expanding from zero',
    },
    category: 'data',
    tags: ['recharts', 'pie', 'slice'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RechartsPie,
  },
  {
    id: 'data-echarts-bar',
    name: { zh: 'ECharts 柱状图', en: 'ECharts Bar' },
    description: {
      zh: '在定高 div 上 init ECharts，用 ResizeObserver 处理尺寸变化并 dispose',
      en: 'Initialises ECharts on a sized div, handles resizing with a ResizeObserver and disposes on unmount',
    },
    category: 'data',
    tags: ['echarts', 'canvas', 'bar'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsBars,
  },
  {
    id: 'data-echarts-line-smooth',
    name: { zh: 'ECharts 平滑曲线', en: 'ECharts Smooth Line' },
    description: {
      zh: 'smooth 曲线配 symbol 逐点浮现，areaStyle 承接主色形成面感',
      en: 'A smooth curve reveals its symbols point by point over an areaStyle in the accent tone',
    },
    category: 'data',
    tags: ['echarts', 'line', 'canvas'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsLine,
  },
  {
    id: 'data-echarts-gauge',
    name: { zh: 'ECharts 仪表盘', en: 'ECharts Gauge' },
    description: {
      zh: '关掉 ECharts 自带动画，改由 GSAP 逐帧写入仪表盘数值',
      en: 'ECharts animation disabled, with GSAP writing the gauge value frame by frame instead',
    },
    category: 'data',
    tags: ['echarts', 'gauge', 'gsap'],
    engines: ['echarts', 'canvas', 'gsap'],
    deps: ['echarts', 'gsap'],
    demo: EChartsGauge,
  },
  {
    id: 'data-sparkline-draw',
    name: { zh: '迷你折线', en: 'Sparkline Draw' },
    description: {
      zh: '内联 SVG 用 getTotalLength 求路径长度，再回退 dashoffset 画出线条',
      en: 'Inline SVG reads getTotalLength and reverses strokeDashoffset to draw the line',
    },
    category: 'data',
    tags: ['svg', 'sparkline', 'draw'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: SparklineDraw,
  },
  {
    id: 'data-heatmap-stagger',
    name: { zh: '热力网格错峰', en: 'Heatmap Stagger' },
    description: {
      zh: '进入视口后按行列延迟渐显，色阶由 color-mix 混入主色生成',
      en: 'Cells fade in with row and column delays once in view, tinted by mixing the primary colour',
    },
    category: 'data',
    tags: ['heatmap', 'stagger', 'scroll'],
    engines: ['css'],
    deps: [],
    demo: Heatmap,
  },
  {
    id: 'data-odometer-digits',
    name: { zh: '里程表数字', en: 'Odometer Digits' },
    description: {
      zh: '十进制字条做纵向位移，transform 把当前数位对齐进可视框',
      en: 'Vertical strips of ten digits translated so the active numeral lands in the window',
    },
    category: 'data',
    tags: ['number', 'odometer', 'counter'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: Odometer,
  },
  {
    id: 'data-scroll-stat-card',
    name: { zh: '滚动计数卡片', en: 'Scroll Stat Card' },
    description: {
      zh: 'IntersectionObserver 触发卡片内两个数字补间与进度条推进',
      en: 'IntersectionObserver triggers two number tweens and the progress bar inside the card',
    },
    category: 'data',
    tags: ['scroll', 'counter', 'card'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: ScrollStat,
  },
  {
    id: 'data-live-interval-chart',
    name: { zh: '实时更新图表', en: 'Live Interval Chart' },
    description: {
      zh: '定时器推进小型数据集，useInterval 在卸载时清理计时器',
      en: 'An interval advances a small dataset, with useInterval clearing the timer on unmount',
    },
    category: 'data',
    tags: ['live', 'interval', 'recharts'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: LiveChart,
  },
]

export default entries