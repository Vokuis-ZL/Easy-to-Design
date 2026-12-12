import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChevronRight, Minus, Star, TrendingDown, TrendingUp } from 'lucide-react'
import type { ReactElement } from 'react'
import type { EntryDraft } from '@/lib/registry/types'
import { Badge } from '@/components/ui/primitives'
import { useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

interface Palette {
  primary: string
  accent: string
  info: string
  success: string
  warning: string
  danger: string
  line: string
  grid: string
  muted: string
  subtle: string
  fg: string
}

const BASE_PALETTE: Palette = {
  primary: 'var(--atlas-primary)',
  accent: 'var(--atlas-accent)',
  info: 'var(--atlas-info)',
  success: 'var(--atlas-success)',
  warning: 'var(--atlas-warning)',
  danger: 'var(--atlas-danger)',
  line: 'var(--atlas-border-strong)',
  grid: 'var(--atlas-border)',
  muted: 'var(--atlas-muted)',
  subtle: 'var(--atlas-subtle)',
  fg: 'var(--atlas-fg)',
}

function readVar(styles: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = styles.getPropertyValue(name).trim()
  return value.length > 0 ? value : fallback
}

function usePalette(): Palette {
  const [palette, setPalette] = useState<Palette>(BASE_PALETTE)

  useEffect(() => {
    const read = (): void => {
      const styles = getComputedStyle(document.documentElement)
      setPalette({
        primary: readVar(styles, '--atlas-primary', BASE_PALETTE.primary),
        accent: readVar(styles, '--atlas-accent', BASE_PALETTE.accent),
        info: readVar(styles, '--atlas-info', BASE_PALETTE.info),
        success: readVar(styles, '--atlas-success', BASE_PALETTE.success),
        warning: readVar(styles, '--atlas-warning', BASE_PALETTE.warning),
        danger: readVar(styles, '--atlas-danger', BASE_PALETTE.danger),
        line: readVar(styles, '--atlas-border-strong', BASE_PALETTE.line),
        grid: readVar(styles, '--atlas-border', BASE_PALETTE.grid),
        muted: readVar(styles, '--atlas-muted', BASE_PALETTE.muted),
        subtle: readVar(styles, '--atlas-subtle', BASE_PALETTE.subtle),
        fg: readVar(styles, '--atlas-fg', BASE_PALETTE.fg),
      })
    }
    read()
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-mode', 'data-theme'],
    })
    return () => observer.disconnect()
  }, [])

  return palette
}

function Sparkline({
  points,
  color,
  className,
  strokeWidth = 1.5,
}: {
  points: number[]
  color: string
  className?: string
  strokeWidth?: number
}): ReactElement {
  const max = Math.max(...points)
  const min = Math.min(...points)
  const span = max - min || 1
  const step = 100 / (points.length - 1)
  const coords = points.map(
    (value, index) => `${(index * step).toFixed(2)},${(30 - ((value - min) / span) * 24 - 3).toFixed(2)}`,
  )
  return (
    <svg
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      className={cn('h-8 w-full', className)}
      aria-hidden
    >
      <polyline
        points={coords.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

const DONUT_SEGMENTS = [
  { id: 'dn-1', name: 'Direct', value: 48200, slot: 'primary' },
  { id: 'dn-2', name: 'Organic search', value: 31400, slot: 'accent' },
  { id: 'dn-3', name: 'Referral', value: 12800, slot: 'info' },
  { id: 'dn-4', name: 'Paid social', value: 7600, slot: 'line' },
] as const

const DONUT_TOTAL = DONUT_SEGMENTS.reduce((sum, segment) => sum + segment.value, 0)

function DonutTrafficChart(): ReactElement {
  const palette = usePalette()
  const colors = useMemo(
    () =>
      DONUT_SEGMENTS.map((segment) =>
        segment.slot === 'accent'
          ? palette.accent
          : segment.slot === 'info'
            ? palette.info
            : segment.slot === 'line'
              ? palette.line
              : palette.primary,
      ),
    [palette],
  )

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="flex w-full items-center gap-3">
        <div className="relative h-24 w-24 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={DONUT_SEGMENTS}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={30}
                outerRadius={46}
                paddingAngle={2}
                stroke="none"
                animationDuration={620}
                animationEasing="ease-out"
              >
                {DONUT_SEGMENTS.map((segment, index) => (
                  <Cell key={segment.id} fill={colors[index]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[8px] leading-none font-medium tracking-wide text-subtle uppercase">
              Sessions
            </span>
            <span className="font-display text-[15px] leading-tight font-semibold tabular-nums">
              {DONUT_TOTAL.toLocaleString('en-US')}
            </span>
            <span className="text-[8px] leading-none text-subtle">last 28 days</span>
          </div>
        </div>
        <ul className="min-w-0 flex-1 space-y-1.5">
          {DONUT_SEGMENTS.map((segment, index) => (
            <li key={segment.id} className="flex items-center gap-2">
              <span
                className="size-2 shrink-0 rounded-[2px]"
                style={{ backgroundColor: colors[index] }}
                aria-hidden
              />
              <span className="min-w-0 flex-1 truncate text-[11px] text-muted">{segment.name}</span>
              <span className="shrink-0 text-[11px] font-medium tabular-nums">
                {((segment.value / DONUT_TOTAL) * 100).toFixed(1)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const BAR_ROWS = [
  { id: 'br-1', name: 'Checkout', thisWeek: 18420, lastWeek: 16100 },
  { id: 'br-2', name: 'Search', thisWeek: 13960, lastWeek: 14520 },
  { id: 'br-3', name: 'Pricing', thisWeek: 9120, lastWeek: 7480 },
  { id: 'br-4', name: 'Docs', thisWeek: 6240, lastWeek: 5980 },
  { id: 'br-5', name: 'Changelog', thisWeek: 3180, lastWeek: 2740 },
]

function HorizontalBarComparison(): ReactElement {
  const palette = usePalette()

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full">
        <div className="mb-1.5 flex items-center gap-3">
          {[
            { label: 'This week', color: palette.primary },
            { label: 'Last week', color: palette.line },
          ].map((item) => (
            <span key={item.label} className="flex items-center gap-1.5 text-[10px] text-muted">
              <span
                className="size-2 rounded-[2px]"
                style={{ backgroundColor: item.color }}
                aria-hidden
              />
              {item.label}
            </span>
          ))}
        </div>
        <div className="h-24 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={BAR_ROWS}
              layout="vertical"
              margin={{ top: 2, right: 6, bottom: 2, left: 0 }}
              barGap={2}
            >
              <CartesianGrid horizontal={false} stroke={palette.grid} />
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={58}
                tickLine={false}
                axisLine={false}
                tick={{ fill: palette.muted, fontSize: 10 }}
              />
              <Bar
                dataKey="thisWeek"
                fill={palette.primary}
                radius={[0, 3, 3, 0]}
                barSize={6}
                animationDuration={520}
              />
              <Bar
                dataKey="lastWeek"
                fill={palette.line}
                radius={[0, 3, 3, 0]}
                barSize={6}
                animationDuration={520}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

const AREA_ROWS = [
  { id: 'ar-1', month: 'Aug', web: 120, mobile: 86, partner: 24 },
  { id: 'ar-2', month: 'Sep', web: 138, mobile: 92, partner: 28 },
  { id: 'ar-3', month: 'Oct', web: 126, mobile: 104, partner: 26 },
  { id: 'ar-4', month: 'Nov', web: 154, mobile: 118, partner: 34 },
  { id: 'ar-5', month: 'Dec', web: 171, mobile: 132, partner: 38 },
  { id: 'ar-6', month: 'Jan', web: 190, mobile: 149, partner: 44 },
]

const AREA_SERIES = [
  { key: 'web', label: 'Web', color: 'primary' },
  { key: 'mobile', label: 'Mobile', color: 'accent' },
  { key: 'partner', label: 'Partner', color: 'info' },
] as const

function StackedAreaChart(): ReactElement {
  const palette = usePalette()

  const resolve = (slot: (typeof AREA_SERIES)[number]['color']): string =>
    slot === 'accent' ? palette.accent : slot === 'info' ? palette.info : palette.primary

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full">
        <div className="mb-1 flex items-center gap-3">
          {AREA_SERIES.map((series) => (
            <span key={series.key} className="flex items-center gap-1.5 text-[10px] text-muted">
              <span
                className="size-2 rounded-[2px]"
                style={{ backgroundColor: resolve(series.color) }}
                aria-hidden
              />
              {series.label}
            </span>
          ))}
        </div>
        <div className="h-24 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={AREA_ROWS} margin={{ top: 4, right: 2, bottom: 0, left: 2 }}>
              <defs>
                {AREA_SERIES.map((series) => (
                  <linearGradient key={series.key} id={`display-advanced-fill-${series.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={resolve(series.color)} stopOpacity={0.42} />
                    <stop offset="100%" stopColor={resolve(series.color)} stopOpacity={0.04} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke={palette.grid} />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                interval={0}
                tick={{ fill: palette.subtle, fontSize: 9 }}
              />
              <YAxis hide width={0} />
              <Tooltip
                cursor={{ stroke: palette.line, strokeWidth: 1 }}
                contentStyle={{
                  background: 'var(--atlas-elevated)',
                  border: '1px solid var(--atlas-border)',
                  borderRadius: 8,
                  fontSize: 11,
                  padding: '4px 8px',
                }}
                itemStyle={{ color: palette.fg }}
                labelStyle={{ color: palette.muted }}
              />
              {AREA_SERIES.map((series) => (
                <Area
                  key={series.key}
                  type="monotone"
                  dataKey={series.key}
                  stackId="traffic"
                  stroke={resolve(series.color)}
                  strokeWidth={1.5}
                  fill={`url(#display-advanced-fill-${series.key})`}
                  animationDuration={620}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

const HEAT_LEVELS = ['', 'bg-primary/25', 'bg-primary/45', 'bg-primary/70', 'bg-primary']

const HEAT_CELLS: number[] = Array.from({ length: 91 }, (_, index) => {
  const seed = (index * 7919) % 11
  if (seed > 8) return 4
  if (seed > 6) return 3
  if (seed > 4) return 2
  if (seed > 2) return 1
  return 0
})

function ContributionHeatmap(): ReactElement {
  const active = HEAT_CELLS.reduce((sum, level) => sum + level, 0)

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] leading-none font-medium tracking-wide text-subtle uppercase">
            Commits · 13 weeks
          </span>
          <span className="text-[10px] leading-none text-subtle tabular-nums">{active} active</span>
        </div>
        <div className="flex gap-1">
          <div className="flex w-2.5 shrink-0 flex-col justify-between py-px text-[8px] leading-none text-subtle">
            <span>Mon</span>
            <span>Wed</span>
            <span>Fri</span>
          </div>
          <div className="grid min-w-0 flex-1 grid-flow-col grid-rows-7 gap-[2px]">
            {HEAT_CELLS.map((level, index) => (
              <span
                key={`display-advanced-heat-${index}`}
                title={`${level * 7} commits`}
                className={cn(
                  'h-2.5 rounded-[2px] transition-[outline-color] duration-150 outline outline-offset-1 outline-transparent hover:outline-primary',
                  level === 0 ? 'bg-surface-2' : HEAT_LEVELS[level],
                )}
              />
            ))}
          </div>
        </div>
        <div className="mt-1.5 flex items-center justify-end gap-1 text-[9px] leading-none text-subtle">
          Less
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={`display-advanced-heat-legend-${level}`}
              className={cn('size-2 rounded-[2px]', level === 0 ? 'bg-surface-2' : HEAT_LEVELS[level])}
            />
          ))}
          More
        </div>
      </div>
    </div>
  )
}

const FUNNEL_STAGES = [
  { id: 'fn-1', label: 'Sessions', value: 48200, rate: '100%' },
  { id: 'fn-2', label: 'Product page', value: 21400, rate: '44.4%' },
  { id: 'fn-3', label: 'Add to cart', value: 6820, rate: '31.9%' },
  { id: 'fn-4', label: 'Purchase', value: 1940, rate: '28.4%' },
]

function funnelWidth(ratio: number): number {
  return Math.max(18, 100 * Math.pow(ratio, 0.45))
}

function FunnelChart(): ReactElement {
  const widths = useMemo(() => {
    const top = FUNNEL_STAGES[0].value
    return FUNNEL_STAGES.map((stage) => funnelWidth(stage.value / top))
  }, [])

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full space-y-1">
        {FUNNEL_STAGES.map((stage, index) => {
          const top = widths[index]
          const bottom = index < widths.length - 1 ? widths[index + 1] : top
          const insetTop = 50 - top / 2
          const insetBottom = 50 - bottom / 2
          return (
            <div key={stage.id} className="grid grid-cols-[4.5rem_1fr_2.75rem] items-center gap-2">
              <span className="truncate text-[10px] leading-none text-muted">{stage.label}</span>
              <div className="relative h-5">
                <div
                  className={cn(
                    'absolute inset-0 bg-primary transition-opacity duration-300',
                    index === 0 && 'opacity-95',
                    index === 1 && 'opacity-75',
                    index === 2 && 'opacity-55',
                    index === 3 && 'opacity-35',
                  )}
                  style={{
                    clipPath: `polygon(${insetTop}% 0%, ${100 - insetTop}% 0%, ${100 - insetBottom}% 100%, ${insetBottom}% 100%)`,
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[10px] leading-none font-semibold tabular-nums text-primary-fg">
                  {stage.value.toLocaleString('en-US')}
                </span>
              </div>
              <span className="text-right text-[10px] leading-none tabular-nums text-subtle">
                {stage.rate}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const GAUGE_ITEMS = [
  { id: 'gg-1', label: 'Quota', value: 74, tone: 'text-primary', target: 'of 100k events' },
  { id: 'gg-2', label: 'Storage', value: 38, tone: 'text-accent', target: 'of 2 TB' },
  { id: 'gg-3', label: 'Seats', value: 91, tone: 'text-warning', target: 'of 120 seats' },
]

function GaugeRow(): ReactElement {
  const palette = usePalette()
  const tones = [palette.primary, palette.accent, palette.warning]

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="grid w-full grid-cols-3 gap-2">
        {GAUGE_ITEMS.map((item, index) => {
          const radius = 34
          const length = Math.PI * radius
          return (
            <div key={item.id} className="flex flex-col items-center gap-0.5">
              <div className="relative h-[3.75rem] w-full">
                <svg viewBox="0 0 100 56" className="size-full" aria-hidden>
                  <path
                    d="M 16 50 A 34 34 0 0 1 84 50"
                    fill="none"
                    stroke={palette.grid}
                    strokeWidth={7}
                    strokeLinecap="round"
                  />
                  <path
                    d="M 16 50 A 34 34 0 0 1 84 50"
                    fill="none"
                    stroke={tones[index]}
                    strokeWidth={7}
                    strokeLinecap="round"
                    strokeDasharray={`${(length * item.value) / 100} ${length}`}
                    style={{ transition: 'stroke-dasharray 600ms cubic-bezier(0.16,1,0.3,1)' }}
                  />
                </svg>
                <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
                  <span className="font-display text-[17px] leading-none font-semibold tabular-nums">
                    {item.value}
                    <span className="text-[11px] text-subtle">%</span>
                  </span>
                  <span className="mt-0.5 text-[9px] leading-none text-subtle">{item.target}</span>
                </div>
              </div>
              <span className="text-[10px] leading-none font-medium tracking-wide text-muted uppercase">
                {item.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const KPI_SERIES = [104, 108, 103, 111, 109, 116, 112, 118, 121, 117, 124, 128]

function KpiCardWithSparkline(): ReactElement {
  const palette = usePalette()

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full rounded-lg border border-line bg-surface p-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[9px] leading-none font-medium tracking-wide text-subtle uppercase">
              Net revenue retention
            </p>
            <p className="font-display mt-1 text-[26px] leading-none font-semibold tabular-nums">
              118.4%
            </p>
          </div>
          <Badge tone="success" size="sm" className="shrink-0">
            <TrendingUp className="size-3" aria-hidden />+6.2 pts
          </Badge>
        </div>
        <div className="mt-1.5">
          <Sparkline points={KPI_SERIES} color={palette.primary} className="h-8" />
        </div>
        <div className="mt-1 flex items-center justify-between text-[9px] leading-none text-subtle">
          <span className="font-mono tabular-nums">Jan</span>
          <span className="font-mono tabular-nums">Feb</span>
        </div>
        <dl className="mt-1.5 grid grid-cols-3 gap-2 border-t border-line pt-1.5">
          {[
            { id: 'kp-1', label: 'Expansion', value: '+$42.8k' },
            { id: 'kp-2', label: 'Contraction', value: '-$9.1k' },
            { id: 'kp-3', label: 'Churned', value: '-$3.4k' },
          ].map((item) => (
            <div key={item.id}>
              <dt className="truncate text-[9px] leading-none text-subtle">{item.label}</dt>
              <dd className="mt-1 text-[12px] leading-none font-medium tabular-nums">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}

const COHORT_COLUMNS = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5']

const COHORTS: { id: string; label: string; values: number[] }[] = [
  { id: 'co-1', label: 'Wk 27', values: [100, 62, 44, 33, 27, 23] },
  { id: 'co-2', label: 'Wk 28', values: [100, 58, 39, 30, 25, 0] },
  { id: 'co-3', label: 'Wk 29', values: [100, 64, 47, 35, 0, 0] },
  { id: 'co-4', label: 'Wk 30', values: [100, 61, 42, 0, 0, 0] },
  { id: 'co-5', label: 'Wk 31', values: [100, 55, 0, 0, 0, 0] },
  { id: 'co-6', label: 'Wk 32', values: [100, 0, 0, 0, 0, 0] },
]

function cohortCell(value: number): string {
  if (value === 0) return 'bg-surface-2/60 text-subtle'
  if (value >= 90) return 'bg-primary text-primary-fg'
  if (value >= 60) return 'bg-primary/80 text-primary-fg'
  if (value >= 40) return 'bg-primary/55 text-fg'
  return 'bg-primary/30 text-muted'
}

function CohortRetentionGrid(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full">
        <div className="grid grid-cols-[2.75rem_repeat(6,minmax(0,1fr))] gap-0.5">
          <span />
          {COHORT_COLUMNS.map((column) => (
            <span
              key={`display-advanced-cohort-head-${column}`}
              className="text-center text-[9px] leading-none font-medium tracking-wide text-subtle"
            >
              {column}
            </span>
          ))}
          {COHORTS.flatMap((cohort) => [
            <span
              key={`display-advanced-cohort-label-${cohort.id}`}
              className="self-center text-[10px] leading-none font-medium text-muted"
            >
              {cohort.label}
            </span>,
            ...cohort.values.map((value, index) => (
              <span
                key={`display-advanced-cohort-${cohort.id}-${index}`}
                title={value === 0 ? 'Cohort too recent' : `${value}% retained`}
                className={cn(
                  'flex h-4.5 items-center justify-center rounded-xs text-[9px] leading-none font-medium tabular-nums transition-transform duration-150 hover:scale-[1.06]',
                  cohortCell(value),
                )}
              >
                {value === 0 ? '·' : value}
              </span>
            )),
          ])}
        </div>
        <div className="mt-1.5 flex items-center justify-end gap-1 text-[9px] leading-none text-subtle">
          Lower
          {[20, 45, 65, 80, 100].map((value) => (
            <span
              key={`display-advanced-cohort-legend-${value}`}
              className={cn('size-2.5 rounded-[2px]', cohortCell(value))}
            />
          ))}
          Higher
        </div>
      </div>
    </div>
  )
}

const TREEMAP_CELLS = [
  { id: 'tm-1', label: 'Payments', value: '$412k', col: 'span 2', row: 'span 2', tone: 'bg-primary/85 text-primary-fg', size: 'text-[15px]' },
  { id: 'tm-2', label: 'Search', value: '$186k', col: 'span 1', row: 'span 1', tone: 'bg-primary/55 text-fg', size: 'text-[11px]' },
  { id: 'tm-3', label: 'Media', value: '$143k', col: 'span 1', row: 'span 1', tone: 'bg-accent/45 text-fg', size: 'text-[11px]' },
  { id: 'tm-4', label: 'Checkout', value: '$121k', col: 'span 2', row: 'span 1', tone: 'bg-primary/35 text-fg', size: 'text-[12px]' },
  { id: 'tm-5', label: 'Auth', value: '$74k', col: 'span 1', row: 'span 1', tone: 'bg-primary/22 text-muted', size: 'text-[11px]' },
  { id: 'tm-6', label: 'Billing', value: '$61k', col: 'span 1', row: 'span 1', tone: 'bg-accent/25 text-muted', size: 'text-[11px]' },
  { id: 'tm-7', label: 'Notifications', value: '$48k', col: 'span 2', row: 'span 1', tone: 'bg-surface-2 text-muted', size: 'text-[12px]' },
] as const

function TreemapLayout(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="grid h-28 w-full grid-cols-4 grid-rows-3 gap-1">
        {TREEMAP_CELLS.map((cell) => (
          <div
            key={cell.id}
            style={{ gridColumn: cell.col, gridRow: cell.row }}
            className={cn(
              'flex min-w-0 flex-col justify-between overflow-hidden rounded-md p-1.5 transition-transform duration-200 hover:scale-[1.02]',
              cell.tone,
            )}
          >
            <span className="truncate text-[9px] leading-none font-medium tracking-wide uppercase opacity-80">
              {cell.label}
            </span>
            <span
              className={cn(
                'font-display leading-none font-semibold tabular-nums',
                cell.size,
              )}
            >
              {cell.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

const TAG_WEIGHTS: { id: string; label: string; weight: number }[] = [
  { id: 'tg-1', label: 'design-system', weight: 5 },
  { id: 'tg-2', label: 'typography', weight: 4 },
  { id: 'tg-3', label: 'motion', weight: 5 },
  { id: 'tg-4', label: 'accessibility', weight: 3 },
  { id: 'tg-5', label: 'color', weight: 2 },
  { id: 'tg-6', label: 'spacing', weight: 3 },
  { id: 'tg-7', label: 'data-viz', weight: 4 },
  { id: 'tg-8', label: 'grid', weight: 1 },
  { id: 'tg-9', label: 'icons', weight: 2 },
  { id: 'tg-10', label: 'dark-mode', weight: 3 },
  { id: 'tg-11', label: 'forms', weight: 2 },
  { id: 'tg-12', label: 'tables', weight: 4 },
  { id: 'tg-13', label: 'performance', weight: 2 },
  { id: 'tg-14', label: 'theming', weight: 3 },
  { id: 'tg-15', label: 'layout', weight: 1 },
]

const TAG_SCALE = [
  'text-[10px] font-normal text-subtle',
  'text-[11px] font-normal text-muted',
  'text-[13px] font-medium text-muted',
  'text-[15px] font-medium text-fg',
  'text-[18px] font-semibold text-fg',
  'text-[22px] font-semibold text-primary',
]

function WeightedTagCloud(): ReactElement {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="flex w-full flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1">
        {TAG_WEIGHTS.map((tag) => (
          <button
            key={tag.id}
            type="button"
            onMouseEnter={() => setHovered(tag.id)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(tag.id)}
            onBlur={() => setHovered(null)}
            className={cn(
              'cursor-default rounded-xs leading-none transition-colors duration-200 hover:text-primary focus-visible:text-primary',
              TAG_SCALE[tag.weight - 1],
              hovered === tag.id && 'text-primary',
            )}
          >
            {tag.label}
          </button>
        ))}
      </div>
    </div>
  )
}

const RATING_ROWS = [
  { id: 'rt-1', stars: 5, count: 8942 },
  { id: 'rt-2', stars: 4, count: 2310 },
  { id: 'rt-3', stars: 3, count: 903 },
  { id: 'rt-4', stars: 2, count: 412 },
  { id: 'rt-5', stars: 1, count: 280 },
]

const RATING_TOTAL = RATING_ROWS.reduce((sum, row) => sum + row.count, 0)

function RatingDistribution(): ReactElement {
  const average =
    RATING_ROWS.reduce((sum, row) => sum + row.stars * row.count, 0) / RATING_TOTAL

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="flex w-full items-stretch gap-3">
        <div className="flex w-[5.5rem] shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-line bg-surface-2/40">
          <span className="font-display text-[26px] leading-none font-semibold tabular-nums">
            {average.toFixed(1)}
          </span>
          <span className="flex items-center gap-0.5" aria-hidden>
            {[0, 1, 2, 3, 4].map((index) => (
              <Star
                key={`display-advanced-rating-star-${index}`}
                className={cn(
                  'size-3',
                  index < Math.round(average) ? 'fill-warning text-warning' : 'text-line',
                )}
              />
            ))}
          </span>
          <span className="text-[9px] leading-none text-subtle tabular-nums">
            {RATING_TOTAL.toLocaleString('en-US')} reviews
          </span>
        </div>
        <ul className="flex min-w-0 flex-1 flex-col justify-center gap-1">
          {RATING_ROWS.map((row) => (
            <li key={row.id} className="flex items-center gap-2">
              <span className="flex w-6 shrink-0 items-center gap-0.5 text-[10px] leading-none tabular-nums text-muted">
                {row.stars}
                <Star className="size-2.5 fill-warning text-warning" aria-hidden />
              </span>
              <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-pill bg-surface-2">
                <span
                  className="block h-full rounded-pill bg-primary"
                  style={{ width: `${(row.count / RATING_ROWS[0].count) * 100}%` }}
                />
              </span>
              <span className="w-9 shrink-0 text-right text-[10px] leading-none tabular-nums text-subtle">
                {((row.count / RATING_TOTAL) * 100).toFixed(1)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

interface LeaderRow {
  id: string
  name: string
  team: string
  score: number
  change: number
}

const LEADERBOARD: LeaderRow[] = [
  { id: 'lb-1', name: 'Ana Duarte', team: 'Product', score: 9840, change: 2 },
  { id: 'lb-2', name: 'Kwame Mensah', team: 'Platform', score: 9120, change: -1 },
  { id: 'lb-3', name: 'Mei-Ling Chu', team: 'Design', score: 8760, change: 0 },
  { id: 'lb-4', name: 'Tomas Vrba', team: 'Data', score: 8210, change: 3 },
  { id: 'lb-5', name: 'Priya Raghunathan', team: 'Growth', score: 7945, change: -2 },
]

function LeaderboardWithMovement(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <ol className="w-full space-y-0.5">
        {LEADERBOARD.map((row, index) => (
          <li
            key={row.id}
            className={cn(
              'flex items-center gap-2 rounded-md border px-2 py-1 transition-colors hover:border-line-strong hover:bg-surface-2/60',
              index < 3 ? 'border-line bg-primary-soft/20' : 'border-transparent',
            )}
          >
            <span
              className={cn(
                'flex size-4.5 shrink-0 items-center justify-center rounded-xs text-[10px] leading-none font-semibold tabular-nums',
                index === 0 && 'bg-primary text-primary-fg',
                index > 0 && index < 3 && 'bg-surface-2 text-muted',
                index > 2 && 'bg-transparent text-subtle',
              )}
            >
              {index + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] leading-tight font-medium">{row.name}</span>
              <span className="block truncate text-[10px] leading-tight text-subtle">{row.team}</span>
            </span>
            <span className="shrink-0 text-[12px] leading-none font-medium tabular-nums">
              {row.score.toLocaleString('en-US')}
            </span>
            <span
              className={cn(
                'flex w-7 shrink-0 items-center justify-end gap-0.5 text-[10px] leading-none tabular-nums',
                row.change > 0 && 'text-success',
                row.change < 0 && 'text-danger',
                row.change === 0 && 'text-subtle',
              )}
            >
              {row.change > 0 ? (
                <TrendingUp className="size-3" aria-hidden />
              ) : row.change < 0 ? (
                <TrendingDown className="size-3" aria-hidden />
              ) : (
                <Minus className="size-3" aria-hidden />
              )}
              {row.change === 0 ? '—' : Math.abs(row.change)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

type LogLevel = 'info' | 'warn' | 'error' | 'debug' | 'success'

const LOG_ROWS = [
  { id: 'lg-1', time: '14:02:11.884', level: 'info', source: 'api-gateway', message: 'POST /v1/checkout 201 148ms' },
  { id: 'lg-2', time: '14:02:11.402', level: 'warn', source: 'billing-worker', message: 'retry 2/5 upstream timeout (eu-west-1)' },
  { id: 'lg-3', time: '14:02:10.977', level: 'error', source: 'webhook-relay', message: 'signature mismatch, payload dropped' },
  { id: 'lg-4', time: '14:02:10.511', level: 'debug', source: 'asset-cdn', message: 'cache revalidated etag=8f3a91c0' },
  { id: 'lg-5', time: '14:02:10.204', level: 'info', source: 'search-index', message: 'segment merged, 4.2M docs' },
  { id: 'lg-6', time: '14:02:09.998', level: 'success', source: 'web-gateway', message: 'healthcheck passed in 12ms' },
] as const

const LOG_TONE: Record<LogLevel, string> = {
  info: 'text-info',
  warn: 'text-warning',
  error: 'text-danger',
  debug: 'text-subtle',
  success: 'text-success',
}

function MonospaceLogStream(): ReactElement {
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full overflow-hidden rounded-md border border-line bg-bg-alt/60">
        <div className="flex items-center gap-2 border-b border-line px-2 py-1">
          <span className="size-1.5 shrink-0 rounded-full bg-success" aria-hidden />
          <span className="font-mono text-[10px] leading-none tracking-wide text-subtle">
            live · tail -f
          </span>
          <span className="ml-auto font-mono text-[10px] leading-none text-subtle tabular-nums">
            {LOG_ROWS.length} lines
          </span>
        </div>
        <ul className="divide-y divide-line/70 font-mono">
          {LOG_ROWS.map((row, index) => (
            <motion.li
              key={row.id}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: reduced ? 0 : 0.32,
                delay: reduced ? 0 : index * 0.05,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="flex items-baseline gap-2 px-2 py-1 text-[10px] leading-none"
            >
              <span className="shrink-0 text-subtle tabular-nums">{row.time}</span>
              <span className={cn('w-10 shrink-0 font-medium uppercase', LOG_TONE[row.level])}>
                {row.level}
              </span>
              <span className="hidden shrink-0 text-muted sm:inline">{row.source}</span>
              <span className="min-w-0 flex-1 truncate text-fg/90">{row.message}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const EDGE_REGIONS = [
  { id: 'ed-1', name: 'us-east', x: 12, y: 46 },
  { id: 'ed-2', name: 'eu-west', x: 27, y: 62 },
  { id: 'ed-3', name: 'ap-south', x: 36, y: 34 },
  { id: 'ed-4', name: 'ap-northeast', x: 45, y: 52 },
]

const MAP_COLUMNS = 16
const MAP_ROWS = 7

function edgeDensity(column: number, row: number): number {
  let density = 0
  for (const region of EDGE_REGIONS) {
    const cx = (region.x / 100) * MAP_COLUMNS
    const cy = (region.y / 100) * MAP_ROWS
    const distance = (column - cx) ** 2 + ((row - cy) * 1.35) ** 2
    density = Math.max(density, Math.exp(-distance / 3.4))
  }
  if (density > 0.62) return 4
  if (density > 0.4) return 3
  if (density > 0.22) return 2
  if (density > 0.09) return 1
  return 0
}

const MAP_TILES = Array.from({ length: MAP_COLUMNS * MAP_ROWS }, (_, index) => {
  const column = index % MAP_COLUMNS
  const row = Math.floor(index / MAP_COLUMNS)
  return { id: `display-advanced-geo-${index}`, column, row, level: edgeDensity(column, row) }
})

const GEO_LEVELS = [
  'bg-surface-2/50',
  'bg-primary/22',
  'bg-primary/42',
  'bg-primary/66',
  'bg-primary',
]

function GeographicDensityGrid(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] leading-none font-medium tracking-wide text-subtle uppercase">
            Edge request density
          </span>
          <span className="text-[10px] leading-none text-subtle tabular-nums">24h · 2.4B req</span>
        </div>
        <div className="relative">
          <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-[2px]">
            {MAP_TILES.map((tile) => (
              <span
                key={tile.id}
                className={cn(
                  'h-2.5 rounded-[2px] transition-colors duration-200 hover:brightness-125',
                  GEO_LEVELS[tile.level],
                )}
              />
            ))}
          </div>
          {EDGE_REGIONS.map((region) => (
            <span
              key={`display-advanced-geo-${region.id}`}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${region.x}%`, top: `${region.y}%` }}
            >
              <span className="block size-1.5 rounded-full bg-bg ring-1 ring-primary-fg/70" />
            </span>
          ))}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
          {EDGE_REGIONS.map((region) => (
            <span
              key={`display-advanced-geo-legend-${region.id}`}
              className="flex items-center gap-1.5"
            >
              <span className="size-1.5 rounded-full bg-primary" aria-hidden />
              <span className="font-mono text-[10px] leading-none text-muted">{region.name}</span>
            </span>
          ))}
          <ChevronRight className="ml-auto size-3 text-subtle" aria-hidden />
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'display-advanced-donut-chart',
    name: { zh: '环形图', en: 'Donut Chart' },
    description: {
      zh: '内圈留空的环形占比，中心叠加总量读数',
      en: 'A donut with a hollow centre carrying the aggregate readout',
    },
    category: 'display',
    tags: ['chart', 'donut', 'legend'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: DonutTrafficChart,
  },
  {
    id: 'display-advanced-horizontal-bars',
    name: { zh: '横向条形对比', en: 'Horizontal Bar Comparison' },
    description: {
      zh: '按页面维度并排对比本周与上周的访问量',
      en: 'Paired bars comparing this week against last week per page',
    },
    category: 'display',
    tags: ['chart', 'bar', 'comparison'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: HorizontalBarComparison,
  },
  {
    id: 'display-advanced-stacked-area',
    name: { zh: '堆叠面积图', en: 'Stacked Area Chart' },
    description: {
      zh: '多通道流量按堆叠基线累加，渐变填充到底',
      en: 'Channel traffic accumulated on a shared stack with gradient fills',
    },
    category: 'display',
    tags: ['chart', 'area', 'stacked'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: StackedAreaChart,
  },
  {
    id: 'display-advanced-heatmap-calendar',
    name: { zh: '热力日历', en: 'Heatmap Calendar' },
    description: {
      zh: '按周分列、按星期分行的五级强度热力网格',
      en: 'A five-step intensity grid split by week column and weekday row',
    },
    category: 'display',
    tags: ['heatmap', 'calendar', 'grid'],
    engines: ['css'],
    deps: [],
    demo: ContributionHeatmap,
  },
  {
    id: 'display-advanced-funnel-chart',
    name: { zh: '漏斗图', en: 'Funnel Chart' },
    description: {
      zh: '用梯形裁剪把各阶段宽度插值成连续漏斗',
      en: 'Trapezoid clip paths interpolate each stage width into a continuous funnel',
    },
    category: 'display',
    tags: ['funnel', 'conversion', 'chart'],
    engines: ['css'],
    deps: [],
    demo: FunnelChart,
  },
  {
    id: 'display-advanced-gauge-radial',
    name: { zh: '径向仪表盘', en: 'Gauge / Radial Progress' },
    description: {
      zh: '半圆弧长按百分比推进，圆心给出精确读数',
      en: 'A semicircular arc advances by percentage with a precise centred readout',
    },
    category: 'display',
    tags: ['gauge', 'radial', 'svg'],
    engines: ['svg'],
    deps: [],
    demo: GaugeRow,
  },
  {
    id: 'display-advanced-kpi-card',
    name: { zh: 'KPI 卡片', en: 'KPI Card' },
    description: {
      zh: '大号等宽读数配迷你折线与拆解明细',
      en: 'A large tabular readout with a mini sparkline and a breakdown row',
    },
    category: 'display',
    tags: ['kpi', 'card', 'sparkline'],
    engines: ['svg'],
    deps: [],
    demo: KpiCardWithSparkline,
  },
  {
    id: 'display-advanced-cohort-grid',
    name: { zh: '同期群留存网格', en: 'Cohort Retention Grid' },
    description: {
      zh: '以周为行、月为列的留存率矩阵与色阶图例',
      en: 'A week-by-month retention matrix with a colour-scale legend',
    },
    category: 'display',
    tags: ['cohort', 'retention', 'matrix'],
    engines: ['css'],
    deps: [],
    demo: CohortRetentionGrid,
  },
  {
    id: 'display-advanced-treemap-grid',
    name: { zh: '树图布局', en: 'Treemap Layout' },
    description: {
      zh: 'CSS 网格跨行跨列模拟矩形树图的面积编码',
      en: 'CSS grid row and column spans emulate a rectangled treemap',
    },
    category: 'display',
    tags: ['treemap', 'grid', 'layout'],
    engines: ['css'],
    deps: [],
    demo: TreemapLayout,
  },
  {
    id: 'display-advanced-tag-cloud',
    name: { zh: '标签云', en: 'Weighted Tag Cloud' },
    description: {
      zh: '字号与色阶按标签权重分档，悬停提升对比',
      en: 'Type scale and colour step by tag weight, lifting on hover',
    },
    category: 'display',
    tags: ['tags', 'cloud', 'typography'],
    engines: ['css'],
    deps: [],
    demo: WeightedTagCloud,
  },
  {
    id: 'display-advanced-rating-bars',
    name: { zh: '评分分布', en: 'Rating Distribution' },
    description: {
      zh: '均分读数与五星占比条并列排布',
      en: 'An average readout set beside the share of ratings at each star level',
    },
    category: 'display',
    tags: ['rating', 'bars', 'summary'],
    engines: ['css'],
    deps: [],
    demo: RatingDistribution,
  },
  {
    id: 'display-advanced-leaderboard',
    name: { zh: '排行榜', en: 'Leaderboard' },
    description: {
      zh: '名次、得分与升降箭头同处一行，前三加重底色',
      en: 'Rank, score and a movement arrow per row with the top three tinted',
    },
    category: 'display',
    tags: ['leaderboard', 'ranking', 'list'],
    engines: ['css'],
    deps: [],
    demo: LeaderboardWithMovement,
  },
  {
    id: 'display-advanced-log-stream',
    name: { zh: '日志流', en: 'Log / Event Stream' },
    description: {
      zh: '等宽日志行按级别着色并错峰滑入',
      en: 'Monospace rows tinted per level sliding in on a stagger',
    },
    category: 'display',
    tags: ['log', 'stream', 'monospace'],
    engines: ['css', 'motion'],
    deps: ['motion'],
    demo: MonospaceLogStream,
  },
  {
    id: 'display-advanced-geo-density',
    name: { zh: '地理密度网格', en: 'Geographic Density Grid' },
    description: {
      zh: '瓦片网格按区域核心的径向衰减推导密度等级',
      en: 'A tile grid whose density is derived from radial falloff around regions',
    },
    category: 'display',
    tags: ['heatmap', 'geography', 'grid'],
    engines: ['css'],
    deps: [],
    demo: GeographicDensityGrid,
  },
]

export default entries