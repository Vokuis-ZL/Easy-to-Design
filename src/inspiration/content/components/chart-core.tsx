import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import * as echarts from 'echarts'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import type { EntryDraft } from '@/lib/registry/types'

type Rgb = readonly [number, number, number]

const TOKENS = {
  primary: '--atlas-primary',
  accent: '--atlas-accent',
  success: '--atlas-success',
  warning: '--atlas-warning',
  danger: '--atlas-danger',
  info: '--atlas-info',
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

function sample(css: string): Rgb {
  const context = probe()
  if (!context || css === '') return [128, 128, 128]
  context.clearRect(0, 0, 1, 1)
  context.fillStyle = css
  context.fillRect(0, 0, 1, 1)
  const data = context.getImageData(0, 0, 1, 1).data
  return [data[0], data[1], data[2]]
}

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement)
  const read = (name: TokenName): Rgb => sample(style.getPropertyValue(TOKENS[name]).trim())
  return {
    primary: read('primary'),
    accent: read('accent'),
    success: read('success'),
    warning: read('warning'),
    danger: read('danger'),
    info: read('info'),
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

const FRAME = 'flex h-full w-full flex-col gap-1.5 p-2'
const CAPTION = 'flex items-center justify-between gap-2 text-[10.5px] text-subtle'
const PLOT = 'h-[90px] w-full min-w-0'

function Plot({
  label,
  value,
  children,
}: {
  label: string
  value?: string
  children: ReactNode
}): React.ReactElement {
  return (
    <div className={FRAME}>
      <div className={CAPTION}>
        <span className="font-medium tracking-[0.16em] uppercase">{label}</span>
        {value ? <span className="font-mono tabular-nums text-muted">{value}</span> : null}
      </div>
      {children}
    </div>
  )
}

const axisTick = { fill: 'var(--atlas-subtle)', fontSize: 10 } as const
const grid = 'var(--atlas-border)'

const REVENUE = [
  { month: 'Jan', value: 1820, orders: 320 },
  { month: 'Feb', value: 2410, orders: 402 },
  { month: 'Mar', value: 2180, orders: 388 },
  { month: 'Apr', value: 2960, orders: 471 },
  { month: 'May', value: 3180, orders: 512 },
  { month: 'Jun', value: 3540, orders: 588 },
]

function RechartsAreaGradient() {
  const palette = usePalette()
  return (
    <Plot label="Weekly revenue" value="$18.1k">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={REVENUE} margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
            <defs>
              <linearGradient id="chart-area-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={rgb(palette.primary)} stopOpacity={0.42} />
                <stop offset="100%" stopColor={rgb(palette.primary)} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} />
            <Tooltip
              cursor={{ stroke: rgb(palette.border), strokeWidth: 1 }}
              contentStyle={{
                background: rgb(palette.surface2),
                border: `1px solid ${rgb(palette.border)}`,
                borderRadius: 8,
                fontSize: 11,
                color: rgb(palette.fg),
              }}
              labelStyle={{ color: rgb(palette.muted) }}
              formatter={(value) => [`$${Number(value).toLocaleString('en-US')}`, 'Revenue']}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={rgb(palette.primary)}
              strokeWidth={2}
              fill="url(#chart-area-fill)"
              dot={false}
              activeDot={{ r: 3, fill: rgb(palette.primary), stroke: rgb(palette.surface), strokeWidth: 2 }}
              animationDuration={1200}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Plot>
  )
}

const CHANNELS = [
  { channel: 'Direct', sessions: 4820, conversion: 3.1 },
  { channel: 'Search', sessions: 3910, conversion: 2.4 },
  { channel: 'Social', sessions: 2740, conversion: 1.8 },
  { channel: 'Email', sessions: 1980, conversion: 4.6 },
  { channel: 'Referral', sessions: 1240, conversion: 2.9 },
]

function SessionTooltip({
  active,
  payload,
  label,
}: TooltipContentProps): ReactNode {
  if (!active || !payload || payload.length === 0) return null
  const row = payload[0]
  const sessions = typeof row?.value === 'number' ? row.value : Number(row?.value ?? 0)
  return (
    <div className="rounded-md border border-line bg-elevated px-2.5 py-1.5 shadow-md">
      <p className="text-[10.5px] tracking-[0.14em] text-subtle uppercase">{String(label ?? '')}</p>
      <p className="mt-0.5 font-mono text-[12px] font-semibold text-fg tabular-nums">
        {sessions.toLocaleString('en-US')}
        <span className="ml-1 text-[10px] font-normal text-subtle">sessions</span>
      </p>
    </div>
  )
}

function RechartsBarTooltip() {
  const palette = usePalette()
  return (
    <Plot label="Sessions by channel" value="14.7k">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={CHANNELS} margin={{ top: 6, right: 4, bottom: 0, left: -18 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="channel" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={40} />
            <Tooltip content={SessionTooltip} cursor={{ fill: alpha(palette.primary, 0.08) }} />
            <Bar
              dataKey="sessions"
              radius={[6, 6, 2, 2]}
              maxBarSize={34}
              animationDuration={1000}
              animationEasing="ease-out"
            >
              {CHANNELS.map((row) => (
                <Cell
                  key={row.channel}
                  fill={row.channel === 'Email' ? rgb(palette.accent) : rgb(palette.primary)}
                  fillOpacity={row.channel === 'Email' ? 1 : 0.78}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Plot>
  )
}

const LATENCY = [
  { t: '00', p50: 42, p95: 96 },
  { t: '04', p50: 38, p95: 88 },
  { t: '08', p50: 56, p95: 142 },
  { t: '12', p50: 61, p95: 168 },
  { t: '16', p50: 54, p95: 131 },
  { t: '20', p50: 47, p95: 104 },
  { t: '24', p50: 44, p95: 99 },
]

function RechartsLineReference() {
  const palette = usePalette()
  return (
    <Plot label="p95 latency" value="168 ms peak">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={LATENCY} margin={{ top: 8, right: 6, bottom: 0, left: -20 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="t" tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={38} domain={[0, 200]} />
            <ReferenceLine
              y={150}
              stroke={rgb(palette.danger)}
              strokeDasharray="4 3"
              label={{ value: 'SLA 150', position: 'insideTopRight', fill: rgb(palette.danger), fontSize: 9 }}
            />
            <Tooltip
              cursor={{ stroke: rgb(palette.border), strokeWidth: 1 }}
              contentStyle={{
                background: rgb(palette.surface2),
                border: `1px solid ${rgb(palette.border)}`,
                borderRadius: 8,
                fontSize: 11,
                color: rgb(palette.fg),
              }}
            />
            <Line
              type="monotone"
              dataKey="p95"
              stroke={rgb(palette.accent)}
              strokeWidth={2}
              dot={{ r: 2.5, fill: rgb(palette.accent), strokeWidth: 0 }}
              activeDot={{ r: 4, fill: rgb(palette.accent), stroke: rgb(palette.surface), strokeWidth: 2 }}
              animationDuration={1200}
              animationEasing="ease-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Plot>
  )
}

function RechartsComposedDualAxis() {
  const palette = usePalette()
  return (
    <Plot label="Revenue vs margin" value="42% margin">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={REVENUE} margin={{ top: 6, right: 2, bottom: 0, left: -20 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis yAxisId="left" tick={axisTick} axisLine={false} tickLine={false} width={38} />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={axisTick}
              axisLine={false}
              tickLine={false}
              width={30}
              domain={[0, 60]}
              unit="%"
            />
            <Tooltip
              contentStyle={{
                background: rgb(palette.surface2),
                border: `1px solid ${rgb(palette.border)}`,
                borderRadius: 8,
                fontSize: 11,
                color: rgb(palette.fg),
              }}
            />
            <Bar yAxisId="left" dataKey="value" fill={rgb(palette.primary)} radius={[5, 5, 1, 1]} maxBarSize={22} />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="orders"
              stroke={rgb(palette.accent)}
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Plot>
  )
}

const RADIAL = [
  { name: 'Ship', fill: 82 },
  { name: 'Sign', fill: 64 },
  { name: 'Plan', fill: 91 },
  { name: 'Test', fill: 47 },
  { name: 'Ship', fill: 73 },
]

function RechartsRadialBar() {
  const palette = usePalette()
  return (
    <Plot label="Pipeline health" value="avg 71%">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            data={RADIAL}
            startAngle={90}
            endAngle={-270}
            innerRadius="24%"
            outerRadius="100%"
            barSize={9}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
            <RadialBar
              dataKey="fill"
              cornerRadius={5}
              background={{ fill: rgb(palette.surface2) }}
              animationDuration={1100}
            />
          </RadialBarChart>
        </ResponsiveContainer>
      </div>
    </Plot>
  )
}

const RADAR_AXES = [
  { axis: 'Craft', design: 92, engineering: 78 },
  { axis: 'Motion', design: 86, engineering: 71 },
  { axis: 'Type', design: 74, engineering: 58 },
  { axis: 'Colour', design: 88, engineering: 63 },
  { axis: 'Depth', design: 69, engineering: 84 },
  { axis: 'Docs', design: 61, engineering: 91 },
]

function RechartsRadar() {
  const palette = usePalette()
  return (
    <Plot label="Skill matrix" value="design vs engineering">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={RADAR_AXES} outerRadius="72%">
            <PolarGrid stroke={grid} />
            <PolarAngleAxis dataKey="axis" tick={{ ...axisTick, fontSize: 9 }} />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Legend
              iconType="circle"
              iconSize={6}
              wrapperStyle={{ fontSize: 10, color: rgb(palette.muted) }}
            />
            <Radar
              name="Design"
              dataKey="design"
              stroke={rgb(palette.primary)}
              strokeWidth={1.75}
              fill={rgb(palette.primary)}
              fillOpacity={0.24}
            />
            <Radar
              name="Engineering"
              dataKey="engineering"
              stroke={rgb(palette.accent)}
              strokeWidth={1.75}
              fill={rgb(palette.accent)}
              fillOpacity={0.16}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </Plot>
  )
}

const STACK = [
  { week: 'W1', desktop: 42, mobile: 58 },
  { week: 'W2', desktop: 51, mobile: 63 },
  { week: 'W3', desktop: 47, mobile: 71 },
  { week: 'W4', desktop: 64, mobile: 69 },
  { week: 'W5', desktop: 72, mobile: 81 },
  { week: 'W6', desktop: 68, mobile: 88 },
]

function RechartsStackedBar() {
  const palette = usePalette()
  return (
    <Plot label="Weekly active" value="156k">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={STACK} margin={{ top: 6, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="week" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={38} />
            <Tooltip
              contentStyle={{
                background: rgb(palette.surface2),
                border: `1px solid ${rgb(palette.border)}`,
                borderRadius: 8,
                fontSize: 11,
                color: rgb(palette.fg),
              }}
            />
            <Bar
              dataKey="desktop"
              stackId="a"
              fill={rgb(palette.primary)}
              maxBarSize={26}
              animationDuration={950}
            />
            <Bar
              dataKey="mobile"
              stackId="a"
              fill={rgb(palette.accent)}
              fillOpacity={0.85}
              radius={[6, 6, 0, 0]}
              maxBarSize={26}
              animationDuration={950}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Plot>
  )
}

const BUILD_SCRIPT: OptionBuilder = (palette) => ({
  animationDuration: 1100,
  animationEasing: 'cubicOut',
  grid: { top: 18, right: 6, bottom: 4, left: 2, containLabel: true },
  tooltip: {
    trigger: 'axis',
    backgroundColor: rgb(palette.surface2),
    borderColor: rgb(palette.border),
    borderWidth: 1,
    textStyle: { color: rgb(palette.fg), fontSize: 11 },
  },
  xAxis: {
    type: 'category',
    data: ['v1.0', 'v1.1', 'v1.2', 'v1.3', 'v1.4', 'v1.5'],
    axisLine: { lineStyle: { color: rgb(palette.border) } },
    axisTick: { show: false },
    axisLabel: { color: rgb(palette.subtle), fontSize: 10 },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: rgb(palette.border), type: 'dashed' } },
    axisLabel: { color: rgb(palette.subtle), fontSize: 10 },
  },
  series: [
    {
      type: 'bar',
      name: 'Bundle',
      data: [128, 142, 137, 168, 191, 205],
      barWidth: '46%',
      itemStyle: { color: rgb(palette.primary), borderRadius: [6, 6, 0, 0] },
      emphasis: { itemStyle: { color: rgb(palette.accent) } },
    },
  ],
})

function EChartsBarRounded() {
  const palette = usePalette()
  const host = useECharts(BUILD_SCRIPT, palette)
  return (
    <Plot label="Bundle size" value="205 kB">
      <div ref={host} className={PLOT} />
    </Plot>
  )
}

const BUILD_TREND: OptionBuilder = (palette) => ({
  animationDuration: 1200,
  animationEasing: 'cubicOut',
  grid: { top: 16, right: 8, bottom: 4, left: 2, containLabel: true },
  tooltip: { trigger: 'axis' },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    axisLine: { lineStyle: { color: rgb(palette.border) } },
    axisTick: { show: false },
    axisLabel: { color: rgb(palette.subtle), fontSize: 10 },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: rgb(palette.border), type: 'dashed' } },
    axisLabel: { color: rgb(palette.subtle), fontSize: 10 },
  },
  series: [
    {
      type: 'line',
      name: 'Deploys',
      smooth: 0.35,
      symbol: 'circle',
      symbolSize: 5,
      data: [12, 18, 15, 26, 23, 34, 29],
      lineStyle: { width: 2.2, color: rgb(palette.accent), cap: 'round' },
      itemStyle: { color: rgb(palette.accent), borderColor: rgb(palette.surface), borderWidth: 1.5 },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: alpha(palette.accent, 0.4) },
            { offset: 1, color: alpha(palette.accent, 0.02) },
          ],
        },
      },
    },
  ],
})

function EChartsLineGradient() {
  const palette = usePalette()
  const host = useECharts(BUILD_TREND, palette)
  return (
    <Plot label="Deploys" value="29 today">
      <div ref={host} className={PLOT} />
    </Plot>
  )
}

const TRAFFIC = [
  { name: 'Direct', value: 46 },
  { name: 'Search', value: 27 },
  { name: 'Social', value: 16 },
  { name: 'Referral', value: 11 },
]

const TRAFFIC_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 1200,
  animationEasing: 'cubicOut',
  tooltip: {
    trigger: 'item',
    backgroundColor: rgb(palette.surface2),
    borderColor: rgb(palette.border),
    borderWidth: 1,
    textStyle: { color: rgb(palette.fg), fontSize: 11 },
    formatter: '{b} · {c}%',
  },
  title: {
    text: '46%',
    subtext: 'direct',
    left: 'center',
    top: 'center',
    textStyle: { color: rgb(palette.fg), fontSize: 20, fontWeight: 600 },
    subtextStyle: { color: rgb(palette.subtle), fontSize: 10 },
  },
  series: [
    {
      type: 'pie',
      name: 'Traffic',
      radius: ['58%', '82%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: true,
      label: { show: false },
      labelLine: { show: false },
      itemStyle: { borderColor: rgb(palette.surface), borderWidth: 2, borderRadius: 4 },
      data: TRAFFIC.map((slice, index) => ({
        ...slice,
        itemStyle: {
          color: [palette.primary, palette.accent, palette.info, palette.border][index] ?? palette.muted,
        },
      })),
    },
  ],
})

function EChartsDonutCentre() {
  const palette = usePalette()
  const host = useECharts(TRAFFIC_OPTION, palette)
  return (
    <Plot label="Acquisition" value="direct 46%">
      <div ref={host} className={PLOT} />
    </Plot>
  )
}

const GAUGE_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 1400,
  animationEasing: 'cubicOut',
  series: [
    {
      type: 'gauge',
      startAngle: 210,
      endAngle: -30,
      min: 0,
      max: 100,
      radius: '96%',
      center: ['50%', '58%'],
      progress: { show: true, width: 8, itemStyle: { color: rgb(palette.primary), borderRadius: 4 } },
      axisLine: { lineStyle: { width: 8, color: [[1, rgb(palette.surface2)]], borderRadius: 4 } },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      pointer: { show: false },
      anchor: { show: false },
      title: { show: true, offsetCenter: [0, '34%'], color: rgb(palette.subtle), fontSize: 10 },
      detail: {
        valueAnimation: true,
        offsetCenter: [0, '2%'],
        color: rgb(palette.fg),
        fontSize: 22,
        fontWeight: 600,
        formatter: '{value}%',
      },
      data: [{ value: 76, name: 'SLO' }],
    },
  ],
})

function EChartsGauge() {
  const palette = usePalette()
  const host = useECharts(GAUGE_OPTION, palette)
  return (
    <Plot label="SLO budget" value="76%">
      <div ref={host} className={PLOT} />
    </Plot>
  )
}

const HEAT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const HEAT_HOURS = ['00', '04', '08', '12', '16', '20', '22']
const HEAT_DATA: [number, number, number][] = HEAT_DAYS.flatMap((_, row) =>
  HEAT_HOURS.map((__, column): [number, number, number] => {
    const wave = Math.sin(row * 1.3 + column * 0.9) * 0.5 + 0.5
    const office = column >= 2 && column <= 4 ? 0.35 : 0
    return [column, row, Math.round((wave + office) * 92 + 4)]
  }),
)

const HEATMAP_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 900,
  animationEasing: 'cubicOut',
  grid: { top: 6, right: 8, bottom: 2, left: 2, containLabel: true },
  tooltip: {
    position: 'top',
    backgroundColor: rgb(palette.surface2),
    borderColor: rgb(palette.border),
    borderWidth: 1,
    textStyle: { color: rgb(palette.fg), fontSize: 11 },
  },
  xAxis: {
    type: 'category',
    data: HEAT_HOURS,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: rgb(palette.subtle), fontSize: 9 },
    splitArea: { show: false },
  },
  yAxis: {
    type: 'category',
    data: HEAT_DAYS,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: rgb(palette.subtle), fontSize: 9 },
    splitArea: { show: false },
  },
  visualMap: {
    min: 0,
    max: 100,
    calculable: false,
    orient: 'horizontal',
    left: 'center',
    bottom: -2,
    itemWidth: 8,
    itemHeight: 60,
    textStyle: { color: rgb(palette.subtle), fontSize: 9 },
    inRange: {
      color: [rgb(palette.surface2), rgb(palette.accent), rgb(palette.primary), rgb(palette.warning)],
    },
  },
  series: [
    {
      type: 'heatmap',
      data: HEAT_DATA,
      itemStyle: { borderColor: rgb(palette.surface), borderWidth: 1.5, borderRadius: 2 },
      emphasis: { itemStyle: { borderColor: rgb(palette.fg), borderWidth: 1 } },
    },
  ],
})

function EChartsHeatmap() {
  const palette = usePalette()
  const host = useECharts(HEATMAP_OPTION, palette)
  return (
    <Plot label="Requests by hour" value="peak 12:00">
      <div ref={host} className={PLOT} />
    </Plot>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'chart-recharts-area-gradient',
    name: { zh: '渐变面积图', en: 'Gradient Area Chart' },
    description: {
      zh: 'Recharts defs 里的 linearGradient 承接主色渐隐，堆叠在面积填充之下',
      en: 'A linearGradient in Recharts defs fades the primary tone beneath the area fill',
    },
    category: 'editor',
    tags: ['recharts', 'area', 'gradient'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RechartsAreaGradient,
  },
  {
    id: 'chart-recharts-bar-tooltip',
    name: { zh: '圆角柱与自定义提示', en: 'Rounded Bars & Custom Tooltip' },
    description: {
      zh: '柱体用 radius 收角并限制最大宽度，Tooltip content 换成自绘浮层',
      en: 'Bars use radius and a max width while Tooltip content swaps in a hand-built floating card',
    },
    category: 'editor',
    tags: ['recharts', 'bar', 'tooltip'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RechartsBarTooltip,
  },
  {
    id: 'chart-recharts-line-reference',
    name: { zh: '参考线折线图', en: 'Line with Reference Line' },
    description: {
      zh: 'ReferenceLine 画出 SLA 阈值，activeDot 在悬浮时放大并描出底色',
      en: 'A ReferenceLine draws the SLA threshold while activeDot grows and strokes against the surface',
    },
    category: 'editor',
    tags: ['recharts', 'line', 'reference'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RechartsLineReference,
  },
  {
    id: 'chart-recharts-composed-dual-axis',
    name: { zh: '双轴组合图', en: 'Composed Dual Axis' },
    description: {
      zh: '柱与线挂在两条 Y 轴上，靠 yAxisId 区分量纲完全不同的指标',
      en: 'Bars and a line bind to two Y axes, separating metrics with entirely different magnitudes',
    },
    category: 'editor',
    tags: ['recharts', 'composed', 'axis'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RechartsComposedDualAxis,
  },
  {
    id: 'chart-recharts-radial-bar',
    name: { zh: '极坐标柱状图', en: 'Radial Bar Chart' },
    description: {
      zh: '极角轴设为数值域后，RadialBar 以圆角扇形展示各阶段完成度',
      en: 'With a numeric polar angle axis, RadialBar renders rounded sectors for stage completion',
    },
    category: 'editor',
    tags: ['recharts', 'radial', 'polar'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RechartsRadialBar,
  },
  {
    id: 'chart-recharts-radar',
    name: { zh: '雷达图', en: 'Radar Chart' },
    description: {
      zh: '两组指标叠加在同一雷达网格上，用低不透明度填充区分主次',
      en: 'Two metric sets overlay one radar grid, separated by low-opacity fills',
    },
    category: 'editor',
    tags: ['recharts', 'radar', 'polar'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RechartsRadar,
  },
  {
    id: 'chart-recharts-stacked-bar',
    name: { zh: '堆叠柱状图', en: 'Stacked Bar Chart' },
    description: {
      zh: '相同 stackId 的柱子首尾相接，只有顶段负责收口圆角',
      en: 'Bars sharing a stackId butt together, with only the top segment carrying the rounded cap',
    },
    category: 'editor',
    tags: ['recharts', 'bar', 'stack'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RechartsStackedBar,
  },
  {
    id: 'chart-echarts-bar-rounded',
    name: { zh: 'ECharts 圆角柱', en: 'ECharts Rounded Bars' },
    description: {
      zh: '在定高容器初始化实例，itemStyle.borderRadius 收角，emphasis 切换强调色',
      en: 'Initialises the instance on a sized host, rounds with itemStyle.borderRadius and shifts hue on emphasis',
    },
    category: 'editor',
    tags: ['echarts', 'bar', 'canvas'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsBarRounded,
  },
  {
    id: 'chart-echarts-line-gradient',
    name: { zh: 'ECharts 渐变面积线', en: 'ECharts Gradient Area Line' },
    description: {
      zh: 'areaStyle 用 linear 色带对象在 canvas 里画出从实到虚的垂直渐变',
      en: 'areaStyle paints a vertical fade on canvas through a linear colour-stop object',
    },
    category: 'editor',
    tags: ['echarts', 'line', 'gradient'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsLineGradient,
  },
  {
    id: 'chart-echarts-donut-centre',
    name: { zh: 'ECharts 环图中心', en: 'ECharts Donut with Centre Label' },
    description: {
      zh: '环半径留出内圈，title 居中压一层读数，形成仪表盘式的中心标签',
      en: 'The donut radius leaves an inner ring while a centred title stacks a readout inside it',
    },
    category: 'editor',
    tags: ['echarts', 'donut', 'canvas'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsDonutCentre,
  },
  {
    id: 'chart-echarts-gauge',
    name: { zh: 'ECharts 仪表盘', en: 'ECharts Gauge' },
    description: {
      zh: '隐藏刻度与指针，只保留进度弧与居中数值，把仪表盘收敛成单一读数',
      en: 'Ticks and pointer hidden, leaving a progress arc and a centred value as one clean readout',
    },
    category: 'editor',
    tags: ['echarts', 'gauge', 'canvas'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsGauge,
  },
  {
    id: 'chart-echarts-heatmap',
    name: { zh: 'ECharts 热力图', en: 'ECharts Heatmap' },
    description: {
      zh: 'visualMap 的 inRange 色带把请求量映射到由表面色到警示色的连续梯度',
      en: 'A visualMap inRange ramp maps request volume from surface tone through to the warning hue',
    },
    category: 'editor',
    tags: ['echarts', 'heatmap', 'canvas'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsHeatmap,
  },
]

export default entries
