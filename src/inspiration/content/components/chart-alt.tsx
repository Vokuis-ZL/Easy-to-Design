import { useEffect, useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react'
import * as echarts from 'echarts'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Funnel,
  FunnelChart,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  Treemap,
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
    success: read('success'),
    warning: read('warning'),
    danger: read('danger'),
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
const PLOT = 'h-[88px] w-full min-w-0'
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
        <span className="font-medium tracking-[0.16em] uppercase">{label}</span>
        {value ? <span className="font-mono tabular-nums text-muted">{value}</span> : null}
      </div>
      {children}
    </div>
  )
}

const TIERS = [
  { tier: 'Free', accounts: 1840 },
  { tier: 'Team', accounts: 1120 },
  { tier: 'Scale', accounts: 640 },
  { tier: 'Enterprise', accounts: 310 },
]

function TierTooltip({ active, payload, label }: TooltipContentProps): ReactNode {
  if (!active || !payload || payload.length === 0) return null
  const row = payload[0]
  const amount = typeof row?.value === 'number' ? row.value : Number(row?.value ?? 0)
  return (
    <div className="rounded-sm border border-line bg-elevated px-2 py-1.5 shadow-md">
      <p className="text-[9.5px] tracking-[0.14em] text-subtle uppercase">{String(label ?? '')}</p>
      <p className="mt-0.5 font-mono text-[12px] font-semibold text-fg tabular-nums">
        {amount.toLocaleString('en-US')}
        <span className="ml-1 text-[9.5px] font-normal text-subtle">accounts</span>
      </p>
    </div>
  )
}

function BarTooltip() {
  const palette = usePalette()
  const total = TIERS.reduce((sum, row) => sum + row.accounts, 0)
  return (
    <Frame label="Accounts by tier" value={total.toLocaleString('en-US')}>
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={TIERS} margin={{ top: 6, right: 4, bottom: 0, left: -22 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="tier" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={32} />
            <Tooltip content={TierTooltip} cursor={{ fill: alpha(palette.primary, 0.08) }} />
            <Bar
              dataKey="accounts"
              fill={rgb(palette.primary)}
              radius={[4, 4, 0, 0]}
              maxBarSize={34}
              animationDuration={950}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const BUDGET = [
  { d: 'Mon', spend: 120, budget: 140 },
  { d: 'Tue', spend: 158, budget: 140 },
  { d: 'Wed', spend: 132, budget: 150 },
  { d: 'Thu', spend: 176, budget: 150 },
  { d: 'Fri', spend: 148, budget: 160 },
  { d: 'Sat', spend: 96, budget: 160 },
  { d: 'Sun', spend: 88, budget: 160 },
]

function LineReference() {
  const palette = usePalette()
  return (
    <Frame label="Spend vs budget" value="peak 176">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={BUDGET} margin={{ top: 6, right: 8, bottom: 0, left: -22 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="d" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={32} domain={[60, 200]} />
            <ReferenceLine
              y={150}
              stroke={rgb(palette.warning)}
              strokeDasharray="4 3"
              label={{ value: 'budget', position: 'insideTopRight', fill: rgb(palette.warning), fontSize: 9 }}
            />
            <ReferenceLine x="Thu" stroke={rgb(palette.danger)} strokeOpacity={0.6} strokeDasharray="2 3" />
            <Tooltip
              cursor={{ stroke: rgb(palette.border), strokeWidth: 1 }}
              contentStyle={{
                background: rgb(palette.surface2),
                border: `1px solid ${rgb(palette.border)}`,
                borderRadius: 4,
                fontSize: 10.5,
                color: rgb(palette.fg),
              }}
              formatter={(value) => [`$${Number(value).toLocaleString('en-US')}`, 'Spend']}
            />
            <Line
              dataKey="spend"
              type="monotone"
              stroke={rgb(palette.accent)}
              strokeWidth={2}
              dot={{ r: 2, fill: rgb(palette.accent), strokeWidth: 0 }}
              activeDot={{ r: 3.5, fill: rgb(palette.accent), stroke: rgb(palette.surface), strokeWidth: 2 }}
              animationDuration={1100}
              animationEasing="ease-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const FUNNEL_MIX = [
  { month: 'Jan', revenue: 182, margin: 34 },
  { month: 'Feb', revenue: 214, margin: 41 },
  { month: 'Mar', revenue: 196, margin: 38 },
  { month: 'Apr', revenue: 248, margin: 52 },
  { month: 'May', revenue: 262, margin: 49 },
]

function ComposedDualAxis() {
  const palette = usePalette()
  return (
    <Frame label="Revenue vs margin" value="49% avg">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={FUNNEL_MIX} margin={{ top: 6, right: 2, bottom: 0, left: -22 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis yAxisId="left" tick={axisTick} axisLine={false} tickLine={false} width={32} />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={axisTick}
              axisLine={false}
              tickLine={false}
              width={26}
              domain={[0, 70]}
              unit="%"
            />
            <Tooltip
              cursor={{ fill: alpha(palette.primary, 0.06) }}
              contentStyle={{
                background: rgb(palette.surface2),
                border: `1px solid ${rgb(palette.border)}`,
                borderRadius: 4,
                fontSize: 10.5,
                color: rgb(palette.fg),
              }}
            />
            <Bar
              yAxisId="left"
              dataKey="revenue"
              fill={rgb(palette.primary)}
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
              animationDuration={900}
            />
            <Line
              yAxisId="right"
              dataKey="margin"
              type="monotone"
              stroke={rgb(palette.accent)}
              strokeWidth={2}
              dot={{ r: 2, fill: rgb(palette.accent), strokeWidth: 0 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const RADIAL = [
  { stage: 'Plan', fill: 88 },
  { stage: 'Build', fill: 72 },
  { stage: 'Review', fill: 54 },
  { stage: 'Ship', fill: 36 },
]

function RadialChartDemo() {
  const palette = usePalette()
  return (
    <Frame label="Sprint progress" value="4 stages">
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            data={RADIAL}
            startAngle={90}
            endAngle={-270}
            innerRadius="26%"
            outerRadius="100%"
            barSize={9}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
            <RadialBar
              dataKey="fill"
              cornerRadius={4}
              background={{ fill: rgb(palette.surface2) }}
              animationDuration={1000}
              animationEasing="ease-out"
            />
          </RadialBarChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const REGIONS = [
  { region: 'Direct', share: 41 },
  { region: 'Search', share: 28 },
  { region: 'Social', share: 19 },
  { region: 'Referral', share: 12 },
]

function PieActiveLegend() {
  const palette = usePalette()
  const [active, setActive] = useState(0)
  const total = REGIONS.reduce((sum, slice) => sum + slice.share, 0)
  const current = REGIONS[active] ?? REGIONS[0]

  return (
    <Frame label="Acquisition" value={`${total}%`}>
      <div className="flex items-center gap-3">
        <div className="relative h-[84px] w-[84px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={REGIONS}
                dataKey="share"
                nameKey="region"
                innerRadius={22}
                outerRadius={(slice: { share: number }) => (slice.share === current?.share ? 40 : 35)}
                paddingAngle={2}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                animationDuration={900}
                animationEasing="ease-out"
              >
                {REGIONS.map((slice, index) => (
                  <Cell
                    key={slice.region}
                    fill={index === 0 ? rgb(palette.primary) : index === 1 ? rgb(palette.accent) : rgb(palette.border)}
                    fillOpacity={index === active ? 1 : 0.45}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <span className="absolute inset-0 flex items-center justify-center font-display text-[15px] font-semibold text-fg tabular-nums">
            {current?.share}
          </span>
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-1">
          {REGIONS.map((slice, index) => (
            <li key={slice.region}>
              <button
                type="button"
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onClick={() => setActive(index)}
                className={`flex w-full cursor-pointer items-center gap-1.5 rounded-xs px-1 py-0.5 text-left text-[11px] transition-colors ${
                  index === active ? 'bg-surface-2 text-fg' : 'text-muted hover:bg-surface-2'
                }`}
              >
                <span
                  className="size-1.5 shrink-0 rounded-xs"
                  style={{
                    background: index === 0 ? rgb(palette.primary) : index === 1 ? rgb(palette.accent) : rgb(palette.border),
                  }}
                />
                <span className="truncate">{slice.region}</span>
                <span className="ml-auto font-mono tabular-nums">{slice.share}%</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  )
}

const TREE = [
  {
    name: 'src',
    size: 520,
    children: [
      { name: 'motion', size: 240 },
      { name: 'components', size: 190 },
      { name: 'content', size: 90 },
    ],
  },
  { name: 'styles', size: 180 },
  { name: 'assets', size: 140 },
  { name: 'docs', size: 90 },
  { name: 'config', size: 60 },
]

interface TreeNodeProps {
  x: number
  y: number
  width: number
  height: number
  name: string
  depth: number
}

function treeNode(props: TreeNodeProps): ReactElement {
  const width = Math.max(0, props.width - 2)
  const height = Math.max(0, props.height - 2)
  const fill = props.depth === 0 ? 'var(--atlas-primary)' : 'var(--atlas-accent)'
  const opacity = props.depth === 0 ? 0.72 : 0.42
  return (
    <g>
      <rect x={props.x + 1} y={props.y + 1} width={width} height={height} rx={2} fill={fill} fillOpacity={opacity} />
      {width > 34 && height > 15 ? (
        <text x={props.x + 5} y={props.y + height / 2 + 3} fontSize={9} fill="var(--atlas-fg)">
          {props.name}
        </text>
      ) : null}
    </g>
  )
}

function TreemapChart() {
  const total = TREE.reduce((sum, node) => sum + node.size, 0)
  return (
    <Frame label="Repo footprint" value={`${total} kB`}>
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={TREE}
            dataKey="size"
            nameKey="name"
            aspectRatio={2.4}
            nodeGap={2}
            animationDuration={1000}
            animationEasing="ease-out"
            content={treeNode}
          />
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const STAGES = [
  { stage: 'Visited', value: 12400 },
  { stage: 'Signed up', value: 5820 },
  { stage: 'Activated', value: 3140 },
  { stage: 'Paid', value: 1260 },
  { stage: 'Retained', value: 640 },
]

function FunnelChartDemo() {
  const palette = usePalette()
  const rate = Math.round((1260 / 12400) * 1000) / 10
  return (
    <Frame label="Activation funnel" value={`${rate}% paid`}>
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <FunnelChart margin={{ top: 2, right: 34, bottom: 2, left: 2 }}>
            <Tooltip
              contentStyle={{
                background: rgb(palette.surface2),
                border: `1px solid ${rgb(palette.border)}`,
                borderRadius: 4,
                fontSize: 10.5,
                color: rgb(palette.fg),
              }}
              formatter={(value) => [Number(value).toLocaleString('en-US'), 'Users']}
            />
            <Funnel dataKey="value" data={STAGES} nameKey="stage" isAnimationActive animationDuration={1000}>
              {STAGES.map((row, index) => (
                <Cell
                  key={row.stage}
                  fill={index === 0 ? rgb(palette.primary) : rgb(palette.accent)}
                  fillOpacity={1 - index * 0.16}
                />
              ))}
              <LabelList position="right" fill="var(--atlas-subtle)" fontSize={9} stroke="none" />
            </Funnel>
          </FunnelChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const STEPS = [2200, -640, 1180, -320, 900]

const WATERFALL = (() => {
  let running = 0
  return STEPS.map((step, index) => {
    const base = step >= 0 ? running : running + step
    running += step
    return { name: `W${index + 1}`, step, base, total: running }
  })
})()

function Waterfall() {
  const palette = usePalette()
  return (
    <Frame label="Balance change" value={`${WATERFALL[WATERFALL.length - 1]?.total ?? 0}`}>
      <div className={PLOT}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={WATERFALL} margin={{ top: 6, right: 4, bottom: 0, left: -22 }}>
            <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="name" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} width={32} />
            <Tooltip
              cursor={{ fill: alpha(palette.primary, 0.06) }}
              contentStyle={{
                background: rgb(palette.surface2),
                border: `1px solid ${rgb(palette.border)}`,
                borderRadius: 4,
                fontSize: 10.5,
                color: rgb(palette.fg),
              }}
              formatter={(value, name) =>
                name === 'base'
                  ? null
                  : [`${Number(value) > 0 ? '+' : ''}${Number(value).toLocaleString('en-US')}`, 'Delta']
              }
            />
            <Bar dataKey="base" stackId="wf" fill="none" isAnimationActive={false} />
            <Bar dataKey="step" stackId="wf" maxBarSize={26} animationDuration={900} animationEasing="ease-out">
              {WATERFALL.map((row) => (
                <Cell
                  key={row.name}
                  fill={row.step >= 0 ? rgb(palette.success) : rgb(palette.danger)}
                  fillOpacity={0.9}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  )
}

const STACK_ORDER: OptionBuilder = (palette) => ({
  animationDuration: 1100,
  animationEasing: 'cubicOut',
  grid: { top: 16, right: 6, bottom: 2, left: 2, containLabel: true },
  legend: {
    show: true,
    bottom: -4,
    itemWidth: 8,
    itemHeight: 8,
    textStyle: { color: rgb(palette.subtle), fontSize: 9 },
    data: ['Retained', 'Trial', 'Paid'],
  },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  xAxis: {
    type: 'category',
    data: ['W1', 'W2', 'W3', 'W4'],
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
      name: 'Paid',
      stack: 'cohort',
      barWidth: '46%',
      data: [22, 31, 27, 38],
      itemStyle: { color: rgb(palette.primary), borderRadius: [4, 4, 0, 0] },
      emphasis: { focus: 'series' },
    },
    {
      type: 'bar',
      name: 'Trial',
      stack: 'cohort',
      barWidth: '46%',
      data: [46, 52, 49, 61],
      itemStyle: { color: rgb(palette.accent) },
      emphasis: { focus: 'series' },
    },
    {
      type: 'bar',
      name: 'Retained',
      stack: 'cohort',
      barWidth: '46%',
      data: [64, 58, 71, 66],
      itemStyle: { color: rgb(palette.border), borderRadius: [4, 4, 0, 0] },
      emphasis: { focus: 'series' },
    },
  ],
})

function EChartsStackOrder() {
  const palette = usePalette()
  const host = useECharts(STACK_ORDER, palette)
  return (
    <Frame label="Cohort stack order" value="paid at base">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

const ACQUISITION: OptionBuilder = (palette) => ({
  animationDuration: 1100,
  animationEasing: 'cubicOut',
  tooltip: {
    trigger: 'item',
    backgroundColor: rgb(palette.surface2),
    borderColor: rgb(palette.border),
    borderWidth: 1,
    textStyle: { color: rgb(palette.fg), fontSize: 10.5 },
    formatter: '{b} · {c}%',
  },
  title: {
    text: '2.4k',
    subtext: 'signups',
    left: 'center',
    top: 'center',
    textStyle: { color: rgb(palette.fg), fontSize: 15, fontWeight: 600 },
    subtextStyle: { color: rgb(palette.subtle), fontSize: 9 },
  },
  series: [
    {
      type: 'pie',
      name: 'Signup source',
      radius: ['62%', '88%'],
      center: ['50%', '50%'],
      label: { show: false },
      labelLine: { show: false },
      itemStyle: { borderColor: rgb(palette.surface), borderWidth: 2, borderRadius: 3 },
      data: [
        { name: 'Direct', value: 46, itemStyle: { color: rgb(palette.primary) } },
        { name: 'Search', value: 27, itemStyle: { color: rgb(palette.accent) } },
        { name: 'Social', value: 17, itemStyle: { color: rgb(palette.border) } },
        { name: 'Referral', value: 10, itemStyle: { color: rgb(palette.surface2) } },
      ],
    },
  ],
})

function EChartsPieHole() {
  const palette = usePalette()
  const host = useECharts(ACQUISITION, palette)
  return (
    <Frame label="Signup source" value="direct 46%">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

const FUNNEL_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 1100,
  animationEasing: 'cubicOut',
  tooltip: {
    trigger: 'item',
    backgroundColor: rgb(palette.surface2),
    borderColor: rgb(palette.border),
    borderWidth: 1,
    textStyle: { color: rgb(palette.fg), fontSize: 10.5 },
  },
  series: [
    {
      type: 'funnel',
      name: 'Funnel',
      left: 6,
      right: 6,
      top: 4,
      bottom: 2,
      minSize: '28%',
      gap: 2,
      sort: 'descending',
      label: {
        show: true,
        position: 'inside',
        color: rgb(palette.surface),
        fontSize: 9,
        formatter: '{b}',
      },
      itemStyle: { borderColor: rgb(palette.surface), borderWidth: 1 },
      data: [
        { name: 'Visit', value: 12400, itemStyle: { color: rgb(palette.primary) } },
        { name: 'Signup', value: 5820, itemStyle: { color: alpha(palette.primary, 0.82) } },
        { name: 'Activate', value: 3140, itemStyle: { color: rgb(palette.accent) } },
        { name: 'Pay', value: 1260, itemStyle: { color: alpha(palette.accent, 0.72) } },
      ],
    },
  ],
})

function EChartsFunnel() {
  const palette = usePalette()
  const host = useECharts(FUNNEL_OPTION, palette)
  return (
    <Frame label="Funnel · ECharts" value="12.4k top">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

const CALENDAR = '2026-04'
const CALENDAR_DAYS = 30

const CALENDAR_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 800,
  animationEasing: 'cubicOut',
  tooltip: {
    position: 'top',
    backgroundColor: rgb(palette.surface2),
    borderColor: rgb(palette.border),
    borderWidth: 1,
    textStyle: { color: rgb(palette.fg), fontSize: 10.5 },
  },
  visualMap: {
    show: false,
    min: 0,
    max: 100,
    inRange: { color: [rgb(palette.surface2), rgb(palette.accent), rgb(palette.primary)] },
  },
  calendar: {
    top: 16,
    left: 26,
    right: 4,
    bottom: 2,
    range: CALENDAR,
    cellSize: ['auto', 9],
    itemStyle: { color: rgb(palette.surface2), borderColor: rgb(palette.surface), borderWidth: 1 },
    splitLine: { show: false },
    yearLabel: { show: false },
    monthLabel: { color: rgb(palette.subtle), fontSize: 9, nameMap: 'EN' },
    dayLabel: {
      color: rgb(palette.subtle),
      fontSize: 8,
      nameMap: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    },
  },
  series: [
    {
      type: 'heatmap',
      coordinateSystem: 'calendar',
      data: Array.from({ length: CALENDAR_DAYS }, (_, index) => {
        const day = index + 1
        const wave = Math.sin(index * 0.8) * 0.5 + 0.5
        return [`${CALENDAR}-${String(day).padStart(2, '0')}`, Math.round(wave * 96 + 4)]
      }),
    },
  ],
})

function EChartsCalendar() {
  const palette = usePalette()
  const host = useECharts(CALENDAR_OPTION, palette)
  return (
    <Frame label="Deploy calendar" value="Apr 2026">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

const RIVER_DATA: [number, number, string][] = [
  [1, 42, 'Search'],
  [1, 28, 'Docs'],
  [1, 16, 'Blog'],
  [2, 51, 'Search'],
  [2, 34, 'Docs'],
  [2, 22, 'Blog'],
  [3, 38, 'Search'],
  [3, 44, 'Docs'],
  [3, 19, 'Blog'],
  [4, 62, 'Search'],
  [4, 39, 'Docs'],
  [4, 26, 'Blog'],
  [5, 55, 'Search'],
  [5, 47, 'Docs'],
  [5, 31, 'Blog'],
]

const RIVER_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 1200,
  animationEasing: 'cubicOut',
  tooltip: {
    trigger: 'item',
    backgroundColor: rgb(palette.surface2),
    borderColor: rgb(palette.border),
    borderWidth: 1,
    textStyle: { color: rgb(palette.fg), fontSize: 10.5 },
  },
  legend: {
    show: true,
    bottom: -2,
    itemWidth: 8,
    itemHeight: 8,
    textStyle: { color: rgb(palette.subtle), fontSize: 9 },
    data: ['Search', 'Docs', 'Blog'],
  },
  singleAxis: {
    type: 'time',
    axisLine: { lineStyle: { color: rgb(palette.border) } },
    axisTick: { show: false },
    axisLabel: {
      color: rgb(palette.subtle),
      fontSize: 9,
      formatter: (value: number) => `W${value}`,
    },
  },
  series: [
    {
      type: 'themeRiver',
      symbol: ['none', 'circle'],
      symbolSize: 5,
      data: RIVER_DATA,
      itemStyle: { borderWidth: 0 },
      emphasis: { itemStyle: { borderWidth: 1, borderColor: rgb(palette.fg) } },
      lineStyle: { color: 'rgb(0,0,0)', width: 0.5, opacity: 0.2 },
      label: { show: false },
    },
  ],
})

function EChartsThemeRiver() {
  const palette = usePalette()
  const host = useECharts(RIVER_OPTION, palette)
  return (
    <Frame label="Traffic mix over time" value="Search 55%">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

const SANKEY_NODES = [
  { name: 'Direct' },
  { name: 'Search' },
  { name: 'Social' },
  { name: 'Signup' },
  { name: 'Paid' },
]

const SANKEY_LINKS = [
  { source: 'Direct', target: 'Signup', value: 46 },
  { source: 'Search', target: 'Signup', value: 34 },
  { source: 'Social', target: 'Signup', value: 20 },
  { source: 'Signup', target: 'Paid', value: 41 },
]

const SANKEY_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 1100,
  animationEasing: 'cubicOut',
  tooltip: {
    trigger: 'item',
    backgroundColor: rgb(palette.surface2),
    borderColor: rgb(palette.border),
    borderWidth: 1,
    textStyle: { color: rgb(palette.fg), fontSize: 10.5 },
  },
  series: [
    {
      type: 'sankey',
      left: 6,
      right: 52,
      top: 6,
      bottom: 4,
      nodeWidth: 9,
      nodeGap: 6,
      data: SANKEY_NODES,
      links: SANKEY_LINKS,
      label: { color: rgb(palette.muted), fontSize: 9 },
      lineStyle: { color: 'gradient', opacity: 0.28, curveness: 0.5 },
      emphasis: { focus: 'adjacency' },
      itemStyle: {
        color: rgb(palette.primary),
        borderColor: rgb(palette.surface),
        borderWidth: 1,
      },
    },
  ],
})

function EChartsSankey() {
  const palette = usePalette()
  const host = useECharts(SANKEY_OPTION, palette)
  return (
    <Frame label="Signup flow" value="41 paid">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

const GRAPH_NODES = [
  { name: 'App', value: 12, symbolSize: 22 },
  { name: 'Core', value: 9, symbolSize: 18 },
  { name: 'UI', value: 7, symbolSize: 15 },
  { name: 'Charts', value: 6, symbolSize: 14 },
  { name: 'Motion', value: 5, symbolSize: 13 },
  { name: 'Docs', value: 4, symbolSize: 12 },
]

const GRAPH_LINKS = [
  { source: 'App', target: 'Core', value: 8 },
  { source: 'App', target: 'UI', value: 6 },
  { source: 'Core', target: 'Charts', value: 5 },
  { source: 'Core', target: 'Motion', value: 4 },
  { source: 'UI', target: 'Docs', value: 3 },
]

const GRAPH_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 900,
  animationEasing: 'cubicOut',
  tooltip: {
    trigger: 'item',
    backgroundColor: rgb(palette.surface2),
    borderColor: rgb(palette.border),
    borderWidth: 1,
    textStyle: { color: rgb(palette.fg), fontSize: 10.5 },
  },
  series: [
    {
      type: 'graph',
      layout: 'force',
      roam: false,
      draggable: false,
      left: 10,
      right: 32,
      top: 8,
      bottom: 6,
      data: GRAPH_NODES,
      links: GRAPH_LINKS,
      force: { repulsion: 60, edgeLength: 34, gravity: 0.14 },
      edgeSymbol: ['none', 'none'],
      lineStyle: { color: rgb(palette.border), width: 1, opacity: 0.9, curveness: 0.1 },
      label: {
        show: true,
        position: 'right',
        color: rgb(palette.muted),
        fontSize: 9,
        distance: 4,
      },
      emphasis: { focus: 'adjacency', lineStyle: { width: 2, color: rgb(palette.accent) } },
      itemStyle: { color: rgb(palette.primary), borderColor: rgb(palette.surface), borderWidth: 1 },
    },
  ],
})

function EChartsGraph() {
  const palette = usePalette()
  const host = useECharts(GRAPH_OPTION, palette)
  return (
    <Frame label="Module graph" value="force layout">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

const BOX_TEAMS = ['Design', 'Motion', 'Web', 'QA']
const BOX_VALUES: [number, number, number, number, number][] = [
  [12, 34, 46, 62, 81],
  [18, 41, 55, 66, 88],
  [9, 28, 44, 71, 92],
  [22, 39, 51, 58, 74],
]

const BOX_OPTION: OptionBuilder = (palette) => ({
  animationDuration: 1000,
  animationEasing: 'cubicOut',
  grid: { top: 10, right: 8, bottom: 2, left: 2, containLabel: true },
  tooltip: {
    trigger: 'item',
    backgroundColor: rgb(palette.surface2),
    borderColor: rgb(palette.border),
    borderWidth: 1,
    textStyle: { color: rgb(palette.fg), fontSize: 10.5 },
  },
  xAxis: {
    type: 'category',
    data: BOX_TEAMS,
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
      type: 'boxplot',
      data: BOX_VALUES,
      boxWidth: [6, 22],
      itemStyle: { color: alpha(palette.primary, 0.34), borderColor: rgb(palette.primary), borderWidth: 1.5 },
      emphasis: { itemStyle: { borderColor: rgb(palette.accent) } },
    },
  ],
})

function EChartsBoxplot() {
  const palette = usePalette()
  const host = useECharts(BOX_OPTION, palette)
  return (
    <Frame label="Score distribution" value="median 48">
      <div ref={host} className={PLOT} />
    </Frame>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'chart2-recharts-bar-tooltip',
    name: { zh: '柱状自定义提示', en: 'Bar with Hand-built Tooltip' },
    description: {
      zh: 'Tooltip content 换成自绘浮层，cursor 用半透明填充标记当前柱',
      en: 'Tooltip content is swapped for a hand-built card while the cursor fills the active column',
    },
    category: 'editor',
    tags: ['recharts', 'bar', 'tooltip'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: BarTooltip,
  },
  {
    id: 'chart2-recharts-line-reference',
    name: { zh: '双参考线折线', en: 'Line with Two Reference Lines' },
    description: {
      zh: '一条水平阈值线加一条垂直定位线，dots 与 activeDot 分开设定半径',
      en: 'A horizontal threshold line and a vertical locator, with separate radii for dots and activeDot',
    },
    category: 'editor',
    tags: ['recharts', 'line', 'reference'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: LineReference,
  },
  {
    id: 'chart2-recharts-composed-dual-axis',
    name: { zh: '双量纲组合图', en: 'Composed Chart, Two Scales' },
    description: {
      zh: '柱挂在左轴、线挂到带百分号的右轴，两条刻度各自收敛量纲',
      en: 'Bars bind to the left axis while the line takes a percentage right axis, each scale tightened',
    },
    category: 'editor',
    tags: ['recharts', 'composed', 'axis'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: ComposedDualAxis,
  },
  {
    id: 'chart2-recharts-radial-bar',
    name: { zh: '极坐标进度环', en: 'Radial Progress Ring' },
    description: {
      zh: '数值域极角轴配背景轨道，圆角扇形按内缩半径形成同心环',
      en: 'A numeric polar angle axis with a background track forms concentric rounded sectors',
    },
    category: 'editor',
    tags: ['recharts', 'radial', 'polar'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RadialChartDemo,
  },
  {
    id: 'chart2-recharts-pie-legend',
    name: { zh: '联动图例饼图', en: 'Pie with Linked Legend' },
    description: {
      zh: 'outerRadius 收成随当前索引变化的函数，图例悬浮同步高亮对应扇区',
      en: 'outerRadius becomes a function of the active index so legend hover highlights the matching sector',
    },
    category: 'editor',
    tags: ['recharts', 'pie', 'legend'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: PieActiveLegend,
  },
  {
    id: 'chart2-recharts-treemap',
    name: { zh: '矩形树图', en: 'Treemap' },
    description: {
      zh: 'content 自定义每个节点的矩形与文字，nodeGap 留出块之间的呼吸',
      en: 'A custom content renderer draws each node rectangle and label, with nodeGap separating blocks',
    },
    category: 'editor',
    tags: ['recharts', 'treemap', 'hierarchy'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: TreemapChart,
  },
  {
    id: 'chart2-recharts-funnel',
    name: { zh: '漏斗图', en: 'Funnel Chart' },
    description: {
      zh: 'Funnel 按值排序逐层收窄，每层不透明度递减并把标签贴在右侧',
      en: 'Funnel narrows layer by layer with decreasing opacity and labels pushed to the right edge',
    },
    category: 'editor',
    tags: ['recharts', 'funnel', 'conversion'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: FunnelChartDemo,
  },
  {
    id: 'chart2-recharts-waterfall',
    name: { zh: '瀑布图', en: 'Waterfall Chart' },
    description: {
      zh: '透明 base 柱与带符号的 delta 柱同栈堆叠，靠 Cell 区分正负色',
      en: 'A transparent base bar stacks with a signed delta bar, with Cells separating positive and negative',
    },
    category: 'editor',
    tags: ['recharts', 'bar', 'waterfall'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: Waterfall,
  },
  {
    id: 'chart2-echarts-stack-order',
    name: { zh: 'ECharts 自定义堆叠序', en: 'ECharts Custom Stack Order' },
    description: {
      zh: 'series 数组顺序决定堆叠层级，legend 反序列出并启用 series 聚焦',
      en: 'The series array sets the stacking order while the legend lists the reverse order with series focus',
    },
    category: 'editor',
    tags: ['echarts', 'bar', 'stack'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsStackOrder,
  },
  {
    id: 'chart2-echarts-pie-hole',
    name: { zh: 'ECharts 圆环中心标签', en: 'ECharts Ring with Centre Label' },
    description: {
      zh: '半径数组留出内圈，title 居中叠一层读数，切片用圆角与描边分隔',
      en: 'A radius array opens the inner ring, a centred title stacks the readout, slices separated by rounded borders',
    },
    category: 'editor',
    tags: ['echarts', 'donut', 'canvas'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsPieHole,
  },
  {
    id: 'chart2-echarts-funnel',
    name: { zh: 'ECharts 漏斗', en: 'ECharts Funnel' },
    description: {
      zh: 'minSize 与 gap 控制收窄节奏，标签放在梯形内部保证不越界',
      en: 'minSize and gap set the narrowing rhythm while labels stay inside the trapezoids',
    },
    category: 'editor',
    tags: ['echarts', 'funnel', 'canvas'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsFunnel,
  },
  {
    id: 'chart2-echarts-calendar',
    name: { zh: 'ECharts 日历热力图', en: 'ECharts Calendar Heatmap' },
    description: {
      zh: 'calendar 组件定义单元格网格，heatmap 走 calendar 坐标系并隐藏 visualMap',
      en: 'A calendar component lays out the cell grid while the heatmap binds to that coordinate system',
    },
    category: 'editor',
    tags: ['echarts', 'calendar', 'heatmap'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsCalendar,
  },
  {
    id: 'chart2-echarts-theme-river',
    name: { zh: 'ECharts 主题河流', en: 'ECharts Theme River' },
    description: {
      zh: 'themeRiver 把每类占比铺成流动带，singleAxis 只留一行周次标签',
      en: 'themeRiver pours each share into a flowing band above a singleAxis of week labels',
    },
    category: 'editor',
    tags: ['echarts', 'stream', 'canvas'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsThemeRiver,
  },
  {
    id: 'chart2-echarts-sankey',
    name: { zh: 'ECharts 桑基图', en: 'ECharts Sankey' },
    description: {
      zh: '节点宽度固定、连线用渐变与透明度塑形，emphasis 聚焦相邻关系',
      en: 'Fixed node widths with gradient translucent links, and emphasis focused on adjacency',
    },
    category: 'editor',
    tags: ['echarts', 'sankey', 'flow'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsSankey,
  },
  {
    id: 'chart2-echarts-graph-force',
    name: { zh: 'ECharts 力导向图', en: 'ECharts Force Graph' },
    description: {
      zh: 'force 布局按斥力与边长散开节点，标签右置且随强调高亮相邻连线',
      en: 'A force layout spreads nodes by repulsion and edge length, labels pinned right beside them',
    },
    category: 'editor',
    tags: ['echarts', 'graph', 'force'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsGraph,
  },
  {
    id: 'chart2-echarts-boxplot',
    name: { zh: 'ECharts 箱线图', en: 'ECharts Boxplot' },
    description: {
      zh: '每组五个统计量组成箱体，boxWidth 控制箱宽，emphasis 切换描边色',
      en: 'Five statistics per group form the box, with boxWidth sizing it and emphasis switching the border',
    },
    category: 'editor',
    tags: ['echarts', 'boxplot', 'stats'],
    engines: ['echarts', 'canvas'],
    deps: ['echarts'],
    demo: EChartsBoxplot,
  },
]

export default entries