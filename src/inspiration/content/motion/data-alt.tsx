import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import * as echarts from 'echarts'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import type { EntryDraft } from '@/lib/registry/types'
import { useInterval } from '@/lib/hooks'

gsap.registerPlugin(useGSAP)

type Rgb = readonly [number, number, number]

const TOKENS = {
  primary: '--atlas-primary',
  accent: '--atlas-accent',
  fg: '--atlas-fg',
  muted: '--atlas-muted',
  subtle: '--atlas-subtle',
  border: '--atlas-border',
  surface: '--atlas-surface',
  surface2: '--atlas-surface-2',
} as const

type TokenName = keyof typeof TOKENS

type Palette = Record<TokenName, Rgb>

let probeContext: CanvasRenderingContext2D | null = null

function probe(): CanvasRenderingContext2D | null {
  if (probeContext) return probeContext
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  probeContext = canvas.getContext('2d', { willReadFrequently: true })
  return probeContext
}

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement)
  const read = (name: TokenName): Rgb => {
    const css = style.getPropertyValue(TOKENS[name]).trim()
    const context = probe()
    if (!context || css === '') return [128, 128, 128]
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = css
    context.fillRect(0, 0, 1, 1)
    const data = context.getImageData(0, 0, 1, 1).data
    return [data[0], data[1], data[2]]
  }
  return {
    primary: read('primary'),
    accent: read('accent'),
    fg: read('fg'),
    muted: read('muted'),
    subtle: read('subtle'),
    border: read('border'),
    surface: read('surface'),
    surface2: read('surface2'),
  }
}

function usePalette(): Palette {
  const [palette, setPalette] = useState<Palette>(readPalette)

  useEffect(() => {
    const sync = (): void => setPalette(readPalette())
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style', 'data-mode', 'data-theme'],
    })
    return () => observer.disconnect()
  }, [])

  return palette
}

function rgb(color: Rgb): string {
  return `rgb(${color[0]}, ${color[1]}, ${color[2]})`
}

function alpha(color: Rgb, value: number): string {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${value})`
}

type OptionBuilder = (palette: Palette) => echarts.EChartsCoreOption

function useECharts(build: OptionBuilder, palette: Palette): RefObject<HTMLDivElement | null> {
  const host = useRef<HTMLDivElement>(null)
  const builder = useRef(build)
  builder.current = build

  useEffect(() => {
    const node = host.current
    if (!node) return
    const chart = echarts.init(node, undefined, { renderer: 'canvas' })
    chart.setOption(builder.current(palette))
    let frame = 0
    const resize = (): void => {
      if (frame) window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => chart.resize())
    }
    const observer = new ResizeObserver(resize)
    observer.observe(node)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      observer.disconnect()
      chart.dispose()
    }
  }, [palette])

  return host
}

const FRAME = 'flex h-full w-full flex-col gap-1.5 rounded-sm bg-surface p-2'
const CAPTION = 'flex items-center justify-between gap-2 text-[10.5px] leading-none text-subtle'
const PLOT = 'h-[84px] w-full min-w-0'
const LABEL = 'font-medium tracking-[0.16em] uppercase'
const axisTick = { fill: 'var(--atlas-subtle)', fontSize: 9 } as const
const grid = 'var(--atlas-border)'

function Frame({
  label,
  value,
  children,
}: {
  label: string
  value?: string
  children: ReactNode
}): ReactElement {
  return (
    <div className={FRAME}>
      <div className={CAPTION}>
        <span className={LABEL}>{label}</span>
        {value ? <span className="font-mono tabular-nums text-muted">{value}</span> : null}
      </div>
      {children}
    </div>
  )
}

const INTEGER = new Intl.NumberFormat('en-US')
const CURRENCY = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
const STRIP = [38, 52, 44, 61, 49, 73, 58, 82, 66, 91, 78, 96]

function CountSnap() {
  const [value, setValue] = useState(0)
  const box = useRef({ value: 0 })

  useEffect(() => {
    const tween = gsap.to(box.current, {
      value: 1284762,
      duration: 2,
      ease: 'power3.out',
      snap: { value: 1 },
      onUpdate: () => setValue(Math.round(box.current.value)),
    })
    return () => {
      tween.kill()
    }
  }, [])

  return (
    <div className="flex h-full w-full flex-col justify-center gap-2.5 rounded-sm bg-surface p-3">
      <span className="text-[10.5px] font-medium tracking-[0.16em] text-subtle uppercase">
        Edge requests · today
      </span>
      <span className="font-display text-[30px] leading-none font-semibold tracking-tight text-fg tabular-nums">
        {INTEGER.format(value)}
      </span>
      <div className="grid grid-cols-12 gap-[3px]">
        {STRIP.map((_, index) => {
          const lit = index / STRIP.length < value / 1284762
          return (
            <span
              key={index}
              className="h-6 rounded-[2px]"
              style={{
                background: lit
                  ? `color-mix(in oklab, var(--atlas-primary) ${30 + index * 6}%, var(--atlas-surface-2))`
                  : 'var(--atlas-surface-2)',
              }}
            />
          )
        })}
      </div>
      <span className="font-mono text-[10.5px] text-subtle tabular-nums">
        {INTEGER.format(Math.round((value / 1284762) * 24))} / 24 h
      </span>
    </div>
  )
}

function CountAffix() {
  const [revenue, setRevenue] = useState(0)
  const [rate, setRate] = useState(0)
  const [delta, setDelta] = useState(0)
  const money = useRef({ value: 0 })
  const uptime = useRef({ value: 0 })
  const change = useRef({ value: 0 })

  useEffect(() => {
    const a = gsap.to(money.current, {
      value: 128460,
      duration: 1.9,
      ease: 'power3.out',
      snap: { value: 1 },
      onUpdate: () => setRevenue(Math.round(money.current.value)),
    })
    const b = gsap.to(uptime.current, {
      value: 99.982,
      duration: 1.9,
      ease: 'power2.out',
      snap: { value: 0.001 },
      onUpdate: () => setRate(Number(uptime.current.value.toFixed(3))),
    })
    const c = gsap.to(change.current, {
      value: 12.43,
      duration: 1.9,
      delay: 0.12,
      ease: 'back.out(1.4)',
      snap: { value: 0.01 },
      onUpdate: () => setDelta(Number(change.current.value.toFixed(2))),
    })
    return () => {
      a.kill()
      b.kill()
      c.kill()
    }
  }, [])

  return (
    <div className="grid h-full w-full grid-cols-3 items-center gap-1.5 rounded-sm bg-surface p-2">
      <div className="flex flex-col gap-1.5 rounded-xs border border-line px-2 py-2">
        <span className="text-[9.5px] tracking-[0.14em] text-subtle uppercase">Gross</span>
        <span className="font-display text-[15px] leading-none font-semibold text-fg tabular-nums">
          {CURRENCY.format(revenue)}
        </span>
      </div>
      <div className="flex flex-col gap-1.5 rounded-xs border border-line px-2 py-2">
        <span className="text-[9.5px] tracking-[0.14em] text-subtle uppercase">Uptime</span>
        <span className="font-display text-[15px] leading-none font-semibold text-fg tabular-nums">
          {rate.toFixed(3)}
          <span className="text-[10px] text-subtle">%</span>
        </span>
      </div>
      <div className="flex flex-col gap-1.5 rounded-xs border border-line px-2 py-2">
        <span className="text-[9.5px] tracking-[0.14em] text-subtle uppercase">Delta</span>
        <span className="font-display text-[15px] leading-none font-semibold text-primary tabular-nums">
          +{delta.toFixed(2)}
          <span className="text-[10px] text-subtle">%</span>
        </span>
      </div>
    </div>
  )
}

const ODO_PLACES = 7

function OdometerRoll() {
  const columns = useRef<Array<Array<HTMLSpanElement | null>>>([])

  useGSAP(() => {
    const digits = INTEGER.format(1284762).padStart(ODO_PLACES, '0').slice(-ODO_PLACES)
    const timeline = gsap.timeline()
    for (let place = 0; place < ODO_PLACES; place += 1) {
      const row = columns.current[place]
      const node = row?.[0]
      if (!node) continue
      const target = Number(digits.charAt(place))
      const box = { value: 0 }
      timeline.to(
        box,
        {
          value: target,
          duration: 1.5,
          ease: 'power3.out',
          snap: { value: 1 },
          onUpdate: () => {
            node.style.transform = `translateY(${-Math.round(box.value) * 10}%)`
          },
        },
        place * 0.08,
      )
    }
    return () => {
      timeline.kill()
    }
  }, {})

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-sm bg-surface p-3">
      <span className="text-[10.5px] font-medium tracking-[0.16em] text-subtle uppercase">
        Lifetime downloads
      </span>
      <div className="flex items-end gap-[3px]">
        {Array.from({ length: ODO_PLACES }, (_, place) => (
          <span
            key={place}
            className="h-9 w-[17px] overflow-hidden rounded-xs border border-line bg-surface-2"
          >
            <span
              ref={(el) => {
                const row = columns.current[place] ?? (columns.current[place] = [])
                row[0] = el
              }}
              className="flex flex-col"
            >
              {Array.from({ length: 10 }, (_, digit) => (
                <span
                  key={digit}
                  className="flex h-9 items-center justify-center font-display text-[17px] font-semibold text-fg tabular-nums"
                >
                  {digit}
                </span>
              ))}
            </span>
          </span>
        ))}
      </div>
      <span className="font-mono text-[10.5px] text-subtle tabular-nums">
        +{(1284762).toLocaleString('en-US')} this year
      </span>
    </div>
  )
}

function RingTween() {
  const scope = useRef<HTMLDivElement>(null)
  const stroke = useRef<SVGCircleElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const box = useRef({ value: 0 })
  const size = 40
  const circumference = 2 * Math.PI * size

  useGSAP(() => {
    const paint = (): void => {
      const value = box.current.value
      if (stroke.current) {
        stroke.current.style.strokeDashoffset = String(circumference * (1 - value / 100))
      }
      if (readout.current) readout.current.textContent = `${Math.round(value)}%`
    }
    gsap.killTweensOf(box.current)
    box.current.value = 0
    paint()
    gsap.to(box.current, {
      value: 72,
      duration: 1.8,
      ease: 'power3.out',
      snap: { value: 1 },
      onUpdate: paint,
    })
  }, { scope })

  return (
    <div ref={scope} className="flex h-full w-full items-center justify-center gap-4 rounded-sm bg-surface p-3">
      <div className="relative size-[88px] shrink-0">
        <svg viewBox="0 0 88 88" className="size-full -rotate-90">
          <circle cx="44" cy="44" r={size} fill="none" stroke="var(--atlas-surface-2)" strokeWidth="7" />
          <circle
            ref={stroke}
            cx="44"
            cy="44"
            r={size}
            fill="none"
            stroke="var(--atlas-accent)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference}
          />
        </svg>
        <span
          ref={readout}
          className="absolute inset-0 flex items-center justify-center font-display text-[16px] font-semibold text-fg tabular-nums"
        >
          0%
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[10.5px] font-medium tracking-[0.16em] text-subtle uppercase">
          Quota used
        </span>
        <span className="text-[12.5px] leading-snug text-muted">72.0 GB of 100 GB</span>
        <span className="h-1 w-full overflow-hidden rounded-pill bg-surface-2">
          <span className="block h-full w-[72%] rounded-pill bg-accent" />
        </span>
        <span className="font-mono text-[10.5px] text-primary tabular-nums">28 GB available</span>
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

function BarGrow() {
  const average = Math.round(SIGNUPS.reduce((sum, row) => sum + row.v, 0) / SIGNUPS.length)
  return (
    <Frame label="Weekly signups" value={`avg ${average}`}>
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={SIGNUPS} margin={{ top: 8, right: 0, bottom: 0, left: -22 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="m" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={30} />
            <ReferenceLine
              y={average}
              stroke="var(--atlas-accent)"
              strokeDasharray="4 3"
              label={{ value: 'avg', position: 'insideTopRight', fill: 'var(--atlas-accent)', fontSize: 9 }}
            />
            <Bar
              dataKey="v"
              fill="var(--atlas-primary)"
              radius={[5, 5, 0, 0]}
              maxBarSize={26}
              animationBegin={80}
              animationDuration={1000}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const TREND = [24, 31, 28, 42, 39, 52, 48, 61, 58, 74, 69, 86]

function useDashDraw(host: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const node = host.current
    if (!node) return
    let frame = 0
    let attempts = 0
    let tween: gsap.core.Tween | null = null
    let done = false
    const seek = (): void => {
      if (done) return
      const path = node.querySelector('path.recharts-line-curve')
      if (!(path instanceof SVGPathElement)) {
        attempts += 1
        if (attempts < 120) frame = window.requestAnimationFrame(seek)
        return
      }
      const total = path.getTotalLength()
      if (total <= 0) return
      done = true
      tween = gsap.fromTo(
        path,
        { strokeDasharray: total, strokeDashoffset: total },
        { strokeDashoffset: 0, duration: 1.7, ease: 'power2.inOut' },
      )
    }
    frame = window.requestAnimationFrame(seek)
    return () => {
      done = true
      if (frame) window.cancelAnimationFrame(frame)
      if (tween) tween.kill()
    }
  }, [host])
}

function LineDash() {
  const host = useRef<HTMLDivElement>(null)
  useDashDraw(host)
  const points = useMemo(() => TREND.map((value, index) => ({ i: index, value })), [])

  return (
    <Frame label="p95 latency" value="86 ms">
      <div ref={host} className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 6, right: 6, bottom: 0, left: -22 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="i" tick={axisTick} axisLine={false} tickLine={false} hide />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={30} />
            <Line
              dataKey="value"
              type="monotone"
              stroke="var(--atlas-primary)"
              strokeWidth={2}
              strokeLinecap="round"
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const AREA = [
  { m: 'Jan', v: 18 },
  { m: 'Feb', v: 26 },
  { m: 'Mar', v: 22 },
  { m: 'Apr', v: 34 },
  { m: 'May', v: 41 },
  { m: 'Jun', v: 38 },
]

function AreaGradient() {
  return (
    <Frame label="Active seats" value="38k">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={AREA} margin={{ top: 6, right: 4, bottom: 0, left: -22 }}>
            <defs>
              <linearGradient id="data2-area-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--atlas-primary)" stopOpacity={0.45} />
                <stop offset="100%" stopColor="var(--atlas-primary)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="m" tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={30} />
            <ReferenceArea x1="Mar" x2="Apr" fill="var(--atlas-accent)" fillOpacity={0.08} />
            <Area
              dataKey="v"
              type="monotone"
              stroke="var(--atlas-primary)"
              strokeWidth={2}
              fill="url(#data2-area-fill)"
              dot={false}
              activeDot={{ r: 3, fill: 'var(--atlas-accent)', stroke: 'var(--atlas-surface)', strokeWidth: 2 }}
              animationDuration={1300}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const SPLIT = [
  { name: 'Direct', value: 46 },
  { name: 'Search', value: 31 },
  { name: 'Social', value: 23 },
]

function DonutTotal() {
  const total = SPLIT.reduce((sum, slice) => sum + slice.value, 0)
  return (
    <Frame label="Channel share" value={`${total}%`}>
      <div className="flex items-center gap-3">
        <div className="relative h-[84px] w-[84px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={SPLIT}
                dataKey="value"
                nameKey="name"
                innerRadius={24}
                outerRadius={40}
                paddingAngle={2}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                animationDuration={1200}
                animationEasing="ease-out"
              >
                {SPLIT.map((slice, index) => (
                  <Cell
                    key={slice.name}
                    fill={`var(--atlas-${index === 0 ? 'primary' : index === 1 ? 'accent' : 'border-strong'})`}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <span className="absolute inset-0 flex items-center justify-center font-display text-[15px] font-semibold text-fg tabular-nums">
            100
          </span>
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-1.5">
          {SPLIT.map((slice, index) => (
            <li key={slice.name} className="flex items-center gap-1.5 text-[11.5px] text-muted">
              <span
                className="size-1.5 shrink-0 rounded-xs"
                style={{
                  background: `var(--atlas-${index === 0 ? 'primary' : index === 1 ? 'accent' : 'border-strong'})`,
                }}
              />
              <span className="truncate">{slice.name}</span>
              <span className="ml-auto font-mono text-fg tabular-nums">{slice.value}%</span>
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  )
}

const STACK = [
  { w: 'W1', web: 22, ios: 18, android: 9 },
  { w: 'W2', web: 26, ios: 21, android: 12 },
  { w: 'W3', web: 24, ios: 26, android: 11 },
  { w: 'W4', web: 31, ios: 24, android: 14 },
  { w: 'W5', web: 29, ios: 30, android: 13 },
]

function StackedBar() {
  return (
    <Frame label="Builds by platform" value="49 / wk">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={STACK} margin={{ top: 8, right: 0, bottom: 0, left: -22 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="w" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={30} />
            <Bar dataKey="web" stackId="p" fill="var(--atlas-primary)" maxBarSize={24} animationDuration={900}>
              <LabelList dataKey="web" position="center" fill="var(--atlas-surface)" fontSize={9} />
            </Bar>
            <Bar dataKey="ios" stackId="p" fill="var(--atlas-accent)" maxBarSize={24} animationDuration={900} />
            <Bar
              dataKey="android"
              stackId="p"
              fill="var(--atlas-border-strong)"
              radius={[5, 5, 0, 0]}
              maxBarSize={24}
              animationDuration={900}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const AXES = [
  { axis: 'Craft', score: 92 },
  { axis: 'Motion', score: 84 },
  { axis: 'Type', score: 71 },
  { axis: 'Depth', score: 66 },
  { axis: 'Docs', score: 58 },
]

function RadarScore() {
  return (
    <Frame label="Render budget" value="74 / 100">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={AXES} outerRadius="70%">
            <PolarGrid stroke={grid} />
            <PolarAngleAxis dataKey="axis" tick={{ ...axisTick, fontSize: 9 }} />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Radar
              dataKey="score"
              stroke="var(--atlas-accent)"
              strokeWidth={1.75}
              fill="var(--atlas-accent)"
              fillOpacity={0.28}
              animationDuration={1300}
              animationEasing="ease-out"
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4']
const BAR_VALUES = [128, 164, 141, 197]

const BARS_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 1100,
  animationEasing: 'cubicOut',
  grid: { top: 14, right: 6, bottom: 2, left: 2, containLabel: true },
  tooltip: { trigger: 'axis' },
  xAxis: {
    type: 'category',
    data: QUARTERS,
    axisLine: { lineStyle: { color: rgb(palette.border) } },
    axisTick: { show: false },
    axisLabel: { color: rgb(palette.subtle), fontSize: 9 },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: rgb(palette.border), type: 'dashed' } },
    axisLabel: { color: rgb(palette.subtle), fontSize: 9 },
  },
  series: [
    {
      type: 'bar',
      name: 'Jobs',
      data: BAR_VALUES,
      barWidth: '48%',
      itemStyle: { color: rgb(palette.primary), borderRadius: [5, 5, 0, 0] },
      emphasis: { itemStyle: { color: rgb(palette.accent) } },
    },
  ],
})

function EChartsBar() {
  const palette = usePalette()
  const host = useECharts(BARS_OPTION, palette)
  return (
    <Frame label="ECharts · rounded bars" value="197 jobs">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']

const LINE_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 1300,
  animationEasing: 'cubicOut',
  grid: { top: 14, right: 8, bottom: 2, left: 2, containLabel: true },
  tooltip: { trigger: 'axis' },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: MONTHS,
    axisLine: { lineStyle: { color: rgb(palette.border) } },
    axisTick: { show: false },
    axisLabel: { color: rgb(palette.subtle), fontSize: 9 },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: rgb(palette.border), type: 'dashed' } },
    axisLabel: { color: rgb(palette.subtle), fontSize: 9 },
  },
  series: [
    {
      type: 'line',
      name: 'Errors',
      smooth: 0.4,
      symbol: 'circle',
      symbolSize: 5,
      data: [24, 31, 28, 42, 39, 52],
      lineStyle: { width: 2, color: rgb(palette.primary), cap: 'round' },
      itemStyle: { color: rgb(palette.primary), borderColor: rgb(palette.surface), borderWidth: 1.5 },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: alpha(palette.primary, 0.42) },
            { offset: 1, color: alpha(palette.primary, 0.02) },
          ],
        },
      },
    },
  ],
})

function EChartsLine() {
  const palette = usePalette()
  const host = useECharts(LINE_OPTION, palette)
  return (
    <Frame label="ECharts · gradient area" value="52 errors">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

function EChartsGaugeTween() {
  const palette = usePalette()
  const host = useRef<HTMLDivElement>(null)
  const box = useRef({ value: 0 })

  useEffect(() => {
    const node = host.current
    if (!node) return
    const chart = echarts.init(node, undefined, { renderer: 'canvas' })
    chart.setOption({
      animation: false,
      series: [
        {
          type: 'gauge',
          startAngle: 200,
          endAngle: -20,
          min: 0,
          max: 120,
          radius: '108%',
          center: ['50%', '64%'],
          progress: { show: true, width: 8, roundCap: true, itemStyle: { color: rgb(palette.accent) } },
          axisLine: { lineStyle: { width: 8, color: [[1, rgb(palette.surface2)]], cap: 'round' } },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          pointer: { show: false },
          anchor: { show: false },
          title: {
            offsetCenter: [0, '42%'],
            color: rgb(palette.subtle),
            fontSize: 9,
          },
          detail: {
            valueAnimation: false,
            offsetCenter: [0, '4%'],
            color: rgb(palette.fg),
            fontSize: 19,
            fontWeight: 600,
            formatter: '{value} kph',
          },
          data: [{ value: 0, name: 'Throughput' }],
        },
      ],
    })

    const tween = gsap.to(box.current, {
      value: 96,
      duration: 1.8,
      ease: 'power3.out',
      snap: { value: 1 },
      onUpdate: () => {
        chart.setOption({ series: [{ data: [{ value: Math.round(box.current.value) }] }] })
      },
    })

    let frame = 0
    const resize = (): void => {
      if (frame) window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => chart.resize())
    }
    const observer = new ResizeObserver(resize)
    observer.observe(node)
    return () => {
      tween.kill()
      if (frame) window.cancelAnimationFrame(frame)
      observer.disconnect()
      chart.dispose()
    }
  }, [palette])

  return (
    <Frame label="ECharts · tween gauge" value="96 kph">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

const HEAT_ROWS = 4
const HEAT_COLS = 7
const HEAT = Array.from({ length: HEAT_ROWS * HEAT_COLS }, (_, index) => {
  const wave = Math.sin(index * 0.9) * 0.5 + 0.5
  return Math.round(10 + wave * 88)
})

function HeatStagger() {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const cells = scope.current?.querySelectorAll('[data-cell]')
    if (!cells || cells.length === 0) return
    gsap.fromTo(
      cells,
      { scale: 0.35, autoAlpha: 0 },
      {
        scale: 1,
        autoAlpha: 1,
        duration: 0.55,
        ease: 'back.out(1.7)',
        stagger: { each: 0.014, from: 'start' },
      },
    )
  }, { scope })

  return (
    <Frame label="Deploy heat" value={`${HEAT.length} cells`}>
      <div
        ref={scope}
        className="grid w-full gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${HEAT_COLS}, 1fr)` }}
      >
        {HEAT.map((value, index) => (
          <span
            key={index}
            data-cell
            className="h-[18px] rounded-[2px]"
            style={{
              background: `color-mix(in oklab, var(--atlas-accent) ${Math.max(8, value)}%, var(--atlas-surface-2))`,
            }}
          />
        ))}
      </div>
    </Frame>
  )
}

const SPARK = [14, 19, 16, 26, 23, 31, 27, 36, 34, 42, 39, 48]
const SPARK_W = 220
const SPARK_H = 60

function SparklineLength() {
  const scope = useRef<HTMLDivElement>(null)
  const { line, area, last } = useMemo(() => {
    const max = Math.max(...SPARK)
    const min = Math.min(...SPARK)
    const span = max - min || 1
    const nodes = SPARK.map((value, index) => ({
      x: (index / (SPARK.length - 1)) * SPARK_W,
      y: SPARK_H - ((value - min) / span) * (SPARK_H - 14) - 7,
    }))
    const path = nodes
      .map((node, index) => `${index === 0 ? 'M' : 'L'}${node.x.toFixed(1)} ${node.y.toFixed(1)}`)
      .join(' ')
    return {
      line: path,
      area: `${path} L${SPARK_W} ${SPARK_H} L0 ${SPARK_H} Z`,
      last: nodes[nodes.length - 1] ?? { x: SPARK_W, y: SPARK_H / 2 },
    }
  }, [])

  useGSAP(() => {
    const root = scope.current
    if (!root) return
    const path = root.querySelector('[data-spark]')
    const mask = root.querySelector('[data-mask]')
    if (path instanceof SVGPathElement) {
      const total = path.getTotalLength()
      gsap.fromTo(
        path,
        { strokeDasharray: total, strokeDashoffset: total },
        { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' },
      )
    }
    if (mask instanceof SVGRectElement) {
      gsap.fromTo(
        mask,
        { attr: { width: 0 } },
        { attr: { width: SPARK_W }, duration: 1.5, ease: 'power3.out' },
      )
    }
  }, { scope })

  return (
    <Frame label="Streams · 12h" value="48k">
      <div ref={scope} className="w-full">
        <svg viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} className="h-[52px] w-full" preserveAspectRatio="none">
          <defs>
            <linearGradient id="data2-spark-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--atlas-primary)" stopOpacity="0.38" />
              <stop offset="100%" stopColor="var(--atlas-primary)" stopOpacity="0" />
            </linearGradient>
            <clipPath id="data2-spark-clip">
              <rect data-mask x="0" y="0" width={SPARK_W} height={SPARK_H} />
            </clipPath>
          </defs>
          <path d={area} fill="url(#data2-spark-fill)" clipPath="url(#data2-spark-clip)" />
          <path
            data-spark
            d={line}
            fill="none"
            stroke="var(--atlas-primary)"
            strokeWidth="1.75"
            strokeLinecap="round"
            clipPath="url(#data2-spark-clip)"
          />
          <circle cx={last.x} cy={last.y} r="2.6" fill="var(--atlas-accent)" />
        </svg>
      </div>
    </Frame>
  )
}

function LiveInterval() {
  const [data, setData] = useState(() => [38, 44, 35, 52, 47, 58, 49, 62, 55, 68])

  useInterval(() => {
    setData((prev) => {
      const next = prev.slice(1)
      const last = prev[prev.length - 1] ?? 50
      next.push(Math.max(20, Math.min(94, Math.round(last + (Math.random() - 0.46) * 20))))
      return next
    })
  }, 1300)

  const series = useMemo(() => data.map((value, index) => ({ i: index, value })), [data])
  const current = data[data.length - 1] ?? 0
  const average = Math.round(data.reduce((sum, value) => sum + value, 0) / data.length)

  return (
    <Frame label="Queue depth" value={`avg ${average}`}>
      <div className="flex items-baseline justify-between">
        <span className="flex items-center gap-1.5 text-[11px] text-muted">
          <span className="size-1.5 rounded-pill bg-success" />
          live
        </span>
        <span className="font-mono text-[13px] font-semibold text-fg tabular-nums">
          {INTEGER.format(current)}
        </span>
      </div>
      <div className="h-[52px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="i" hide />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={32} hide />
            <Area
              dataKey="value"
              type="monotone"
              stroke="var(--atlas-accent)"
              strokeWidth={2}
              fill="none"
              dot={false}
              isAnimationActive
              animationDuration={600}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'data2-count-integer',
    name: { zh: '整数滚动', en: 'Integer Count Up' },
    description: {
      zh: '补间按 snap 取整到整数，再交给 Intl.NumberFormat 输出千分位',
      en: 'The tween snaps to integers and hands the value to Intl.NumberFormat for separators',
    },
    category: 'data',
    tags: ['number', 'counter', 'gsap'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CountSnap,
  },
  {
    id: 'data2-count-affix',
    name: { zh: '前缀后缀计数', en: 'Affix Count Up' },
    description: {
      zh: '货币、百分比与带符号增量共用三条补间，各自按精度取整',
      en: 'Currency, percentage and signed delta share three tweens, each snapping to its own precision',
    },
    category: 'data',
    tags: ['number', 'counter', 'format'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: CountAffix,
  },
  {
    id: 'data2-odometer-roll',
    name: { zh: '滚动里程表', en: 'Rolling Odometer' },
    description: {
      zh: '一条时间轴按位错峰驱动字条，逐列把目标数位滚进窗口',
      en: 'One timeline staggers per digit so each column rolls its target numeral into the window',
    },
    category: 'data',
    tags: ['number', 'odometer', 'timeline'],
    engines: ['gsap'],
    deps: ['gsap'],
    demo: OdometerRoll,
  },
  {
    id: 'data2-progress-ring-tween',
    name: { zh: '补间进度环', en: 'Tween Progress Ring' },
    description: {
      zh: '同一计数补间同时改写 SVG 描边偏移与中心读数',
      en: 'A single count-up tween writes the SVG stroke offset and the centre readout together',
    },
    category: 'data',
    tags: ['svg', 'progress', 'counter'],
    engines: ['gsap', 'svg'],
    deps: ['gsap'],
    demo: RingTween,
  },
  {
    id: 'data2-recharts-bar-grow',
    name: { zh: '柱状生长与均值线', en: 'Bar Grow with Average Line' },
    description: {
      zh: '柱子延迟起步升起，ReferenceLine 在同一坐标系上标出均值',
      en: 'Bars rise after a delayed begin while a ReferenceLine marks the average on the same scale',
    },
    category: 'data',
    tags: ['recharts', 'bar', 'reference'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: BarGrow,
  },
  {
    id: 'data2-recharts-line-dash',
    name: { zh: '手动描线', en: 'Manual Line Draw' },
    description: {
      zh: '关掉内置动画，等曲线节点挂载后用 getTotalLength 与 dashoffset 自己描',
      en: 'Built-in animation off, the curve is drawn by hand with getTotalLength once its node mounts',
    },
    category: 'data',
    tags: ['recharts', 'line', 'draw'],
    engines: ['recharts', 'gsap'],
    deps: ['recharts', 'gsap'],
    demo: LineDash,
  },
  {
    id: 'data2-recharts-area-gradient',
    name: { zh: '渐变面积与区间', en: 'Gradient Area with Band' },
    description: {
      zh: 'defs 里的色带铺满面积，ReferenceArea 叠一层半透明时间窗',
      en: 'A defs gradient fills the area while a ReferenceArea overlays a translucent time band',
    },
    category: 'data',
    tags: ['recharts', 'area', 'gradient'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: AreaGradient,
  },
  {
    id: 'data2-recharts-donut-total',
    name: { zh: '环图总数', en: 'Donut with Total' },
    description: {
      zh: '环图定死内外半径，圆心压一个由数据求和得到的总数',
      en: 'Fixed inner and outer radii with a total computed from the data stacked at the centre',
    },
    category: 'data',
    tags: ['recharts', 'donut', 'total'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: DonutTotal,
  },
  {
    id: 'data2-recharts-stacked-bar',
    name: { zh: '三段堆叠柱', en: 'Triple Stacked Bar' },
    description: {
      zh: '同一 stackId 的三段柱子相接，最上段负责收口，段内标注数值',
      en: 'Three bars share one stackId, the top segment caps the stack and labels sit inside each band',
    },
    category: 'data',
    tags: ['recharts', 'bar', 'stack'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: StackedBar,
  },
  {
    id: 'data2-recharts-radar',
    name: { zh: '单轴雷达', en: 'Single Axis Radar' },
    description: {
      zh: '极角轴只留分类标签，半径轴隐藏刻度，只呈现填充多边形',
      en: 'The polar angle axis keeps category labels only while the radius axis hides its ticks',
    },
    category: 'data',
    tags: ['recharts', 'radar', 'polar'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RadarScore,
  },
  {
    id: 'data2-echarts-bar-rounded',
    name: { zh: 'ECharts 圆角柱', en: 'ECharts Rounded Bars' },
    description: {
      zh: '在定高容器 init 实例，色值先经画布解析成 rgb 再交给 zrender',
      en: 'The instance is created on a sized host with colours resolved to rgb through a canvas probe',
    },
    category: 'data',
    tags: ['echarts', 'bar', 'canvas'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsBar,
  },
  {
    id: 'data2-echarts-line-area',
    name: { zh: 'ECharts 渐变面积线', en: 'ECharts Gradient Area Line' },
    description: {
      zh: 'smooth 曲线配线性色带对象，在 canvas 上画出由实到虚的面积',
      en: 'A smooth curve with a linear colour-stop object fades its area on canvas',
    },
    category: 'data',
    tags: ['echarts', 'line', 'gradient'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsLine,
  },
  {
    id: 'data2-echarts-gauge-tween',
    name: { zh: '补间仪表盘', en: 'Tween Driven Gauge' },
    description: {
      zh: '关掉 ECharts 自带动画，用 GSAP 补间逐帧写入仪表盘读数',
      en: 'With ECharts animation disabled a GSAP tween writes the gauge readout frame by frame',
    },
    category: 'data',
    tags: ['echarts', 'gauge', 'gsap'],
    engines: ['echarts', 'canvas', 'gsap'],
    deps: ['echarts', 'gsap'],
    demo: EChartsGaugeTween,
  },
  {
    id: 'data2-heatmap-stagger',
    name: { zh: '热力网格错峰', en: 'Heatmap Grid Stagger' },
    description: {
      zh: 'GSAP stagger 逐格弹入，色阶由 color-mix 把强调色混入表面色',
      en: 'A GSAP stagger springs each cell in while color-mix blends the accent into the surface tone',
    },
    category: 'data',
    tags: ['heatmap', 'stagger', 'gsap'],
    engines: ['gsap', 'css'],
    deps: ['gsap'],
    demo: HeatStagger,
  },
  {
    id: 'data2-sparkline-length',
    name: { zh: '裁切迷你线', en: 'Clipped Sparkline' },
    description: {
      zh: 'getTotalLength 描线的同时用 clipPath 矩形推进，把面积一起揭开',
      en: 'getTotalLength draws the line while a clipPath rectangle wipes the area into view',
    },
    category: 'data',
    tags: ['svg', 'sparkline', 'clip'],
    engines: ['svg', 'gsap'],
    deps: ['gsap'],
    demo: SparklineLength,
  },
  {
    id: 'data2-live-interval',
    name: { zh: '实时队列', en: 'Live Queue Feed' },
    description: {
      zh: '定时器推进滑窗数据集，useInterval 在卸载时清理计时器',
      en: 'An interval advances a sliding window dataset and useInterval clears it on unmount',
    },
    category: 'data',
    tags: ['live', 'interval', 'recharts'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: LiveInterval,
  },
]

export default entries