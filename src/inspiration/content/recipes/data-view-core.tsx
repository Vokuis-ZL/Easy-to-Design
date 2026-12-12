import { useEffect, useRef, useState, type ReactElement } from 'react'
import * as echarts from 'echarts'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Globe,
  Mail,
  MapPin,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Share2,
  TrendingDown,
  TriangleAlert,
  Users,
  X,
  Zap,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { useCopy, useInterval } from '@/lib/hooks'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Kbd,
  Progress,
  Segmented,
  Separator,
  Skeleton,
  Spinner,
  Switch,
  Toggle,
} from '@/components/ui/primitives'
import {
  Checkbox,
  Field,
  Input,
  Label,
  RadioGroup,
  RadioItem,
  Select,
  Slider,
  SwitchField,
  Textarea,
} from '@/components/ui/inputs'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogTrigger,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/overlays'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DataTable,
  EmptyState,
  Pagination,
  ScrollArea,
  Steps,
  Tabs,
  TabsList,
  TabsTrigger,
  Timeline,
  type Column,
} from '@/components/ui/data'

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

function mix(variable: string, percent: number): string {
  return `color-mix(in oklab, var(${variable}) ${percent}%, var(--atlas-surface))`
}

function Delta({ value, suffix = '%' }: { value: number; suffix?: string }): ReactElement {
  const up = value >= 0
  return (
    <Badge tone={up ? 'success' : 'danger'} size="sm" className="tabular-nums">
      {up ? (
        <ArrowUpRight className="size-3" aria-hidden />
      ) : (
        <ArrowDownRight className="size-3" aria-hidden />
      )}
      {up ? '+' : ''}
      {value}
      {suffix}
    </Badge>
  )
}

function ChainIcon(): ReactElement {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-subtle" aria-hidden>
      <path
        d="M6.5 9.5a2.5 2.5 0 0 0 3.54 0l2-2a2.5 2.5 0 1 0-3.54-3.54l-.7.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M9.5 6.5a2.5 2.5 0 0 0-3.54 0l-2 2a2.5 2.5 0 0 0 3.54 3.54l.7-.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  )
}

const KPI_TILES = [
  { key: 'mrr', label: 'MRR', value: '$284,910', delta: 8.4, target: 78, caption: 'of $365k plan' },
  { key: 'active', label: 'Active seats', value: '6,214', delta: 3.1, target: 64, caption: 'of 9,700 cap' },
  { key: 'nrr', label: 'Net retention', value: '118%', delta: -1.7, target: 92, caption: 'vs 112% plan' },
  { key: 'churn', label: 'Logo churn', value: '1.9%', delta: 0.4, target: 41, caption: 'budget 2.5%' },
]

const KPI_SPARKS: Record<string, number[]> = {
  mrr: [42, 46, 44, 51, 55, 53, 61, 66, 64, 72, 78],
  active: [38, 40, 44, 43, 47, 52, 50, 55, 58, 57, 64],
  nrr: [72, 74, 71, 69, 73, 76, 78, 77, 80, 84, 92],
  churn: [88, 86, 84, 82, 79, 76, 72, 68, 61, 55, 41],
}

function KpiHeaderRow() {
  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="font-display text-sm font-semibold tracking-tight text-fg">Executive overview</h3>
          <Badge tone="success" size="sm">
            <span className="size-1.5 animate-[atlas-pulse_1.6s_ease-in-out_infinite] rounded-full bg-success" />
            Live
          </Badge>
        </div>
        <div className="flex items-center gap-1.5">
          <Select
            size="sm"
            className="w-32"
            value="30d"
            onValueChange={() => undefined}
            options={[
              { value: '7d', label: 'Last 7 days' },
              { value: '30d', label: 'Last 30 days' },
              { value: 'qtd', label: 'Quarter to date' },
            ]}
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Recompute metrics">
                <RefreshCw className="size-4" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Recompute from warehouse</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-4">
        {KPI_TILES.map((tile, index) => (
          <div
            key={tile.key}
            className={cn(
              'flex flex-col gap-2 p-3 transition-colors duration-200 hover:bg-surface-2/60',
              index % 2 === 1 && 'border-l border-line',
              index >= 2 && 'border-t border-line sm:border-t-0',
              index === 2 && 'sm:border-l',
            )}
          >
            <div className="flex items-start justify-between gap-1.5">
              <span className="truncate text-[10px] font-medium tracking-[0.14em] text-subtle uppercase">
                {tile.label}
              </span>
              <HoverCard>
                <HoverCardTrigger>
                  <button
                    type="button"
                    aria-label={`How ${tile.label} is computed`}
                    className="cursor-help text-subtle transition-colors hover:text-primary"
                  >
                    <Zap className="size-3" aria-hidden />
                  </button>
                </HoverCardTrigger>
                <HoverCardContent className="w-64">
                  <p className="text-[13px] font-medium text-fg">How {tile.label} is computed</p>
                  <p className="mt-1 text-xs text-muted">
                    Rolled up nightly from the billing warehouse. Late events are backfilled within six
                    hours, so today&apos;s figure is provisional.
                  </p>
                </HoverCardContent>
              </HoverCard>
            </div>
            <div className="flex items-baseline justify-between gap-1.5">
              <span className="font-display text-lg leading-none font-semibold text-fg tabular-nums">
                {tile.value}
              </span>
              <Delta value={tile.delta} />
            </div>
            <svg viewBox="0 0 100 26" className="h-6 w-full" preserveAspectRatio="none" aria-hidden>
              <polyline
                points={KPI_SPARKS[tile.key]
                  .map((value, step) => `${(step / 10) * 100},${26 - (value / 100) * 24}`)
                  .join(' ')}
                fill="none"
                stroke="var(--atlas-primary)"
                strokeWidth="1.5"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <div className="flex items-center gap-1.5">
              <Progress value={tile.target} className="h-1" />
              <span className="shrink-0 font-mono text-[10px] text-subtle tabular-nums">{tile.target}%</span>
            </div>
            <span className="truncate text-[10px] text-subtle">{tile.caption}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-[11px] text-subtle">
        <span>Synced 2 minutes ago · warehouse lag 4m 12s</span>
        <span className="flex items-center gap-1.5">
          Press <Kbd>R</Kbd> to refresh
        </span>
      </div>
    </div>
  )
}

type Range = '7d' | '30d' | '12m'

const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: '12m', label: '12M' },
]

const REVENUE_SERIES: Record<Range, { revenue: number[]; prior: number[] }> = {
  '7d': {
    revenue: [31200, 29800, 33400, 36100, 38900, 41200, 43650],
    prior: [28800, 30100, 31500, 32900, 34100, 35800, 37200],
  },
  '30d': {
    revenue: [38200, 41500, 39800, 46200, 48900, 51300, 54600, 52900, 58400, 61200],
    prior: [34100, 36800, 37900, 40100, 42800, 44600, 47200, 48100, 50300, 52100],
  },
  '12m': {
    revenue: [268000, 274000, 291000, 305000, 298000, 322000, 341000, 356000, 372000, 388000, 401000, 429000],
    prior: [231000, 238000, 244000, 251000, 259000, 266000, 278000, 289000, 297000, 311000, 324000, 336000],
  },
}

const RANGE_AXIS: Record<Range, string[]> = {
  '7d': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  '30d': ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10'],
  '12m': ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
}

function RevenueChart() {
  const epoch = useThemeEpoch()
  const [range, setRange] = useState<Range>('30d')
  const [basis, setBasis] = useState<'gross' | 'net'>('gross')
  const el = useRef<HTMLDivElement>(null)
  const factor = basis === 'net' ? 0.82 : 1

  useEffect(() => {
    const node = el.current
    if (!node) return
    const primary = token('--atlas-primary')
    const accent = token('--atlas-accent')
    const border = token('--atlas-border')
    const subtle = token('--atlas-subtle')
    const surface = token('--atlas-surface')
    const data = REVENUE_SERIES[range]
    const chart = echarts.init(node)
    chart.setOption({
      animationDuration: 700,
      animationEasing: 'cubicOut',
      grid: { left: 4, right: 8, top: 18, bottom: 20, containLabel: true },
      tooltip: {
        trigger: 'axis',
        backgroundColor: surface,
        borderColor: border,
        textStyle: { color: subtle, fontSize: 11 },
        axisPointer: { type: 'line', lineStyle: { color: border } },
      },
      xAxis: {
        type: 'category',
        data: RANGE_AXIS[range],
        axisLine: { lineStyle: { color: border } },
        axisTick: { show: false },
        axisLabel: { color: subtle, fontSize: 10, interval: range === '12m' ? 1 : 0 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: border } },
        axisLabel: {
          color: subtle,
          fontSize: 10,
          formatter: (value: number) => `$${Math.round(value / 1000)}k`,
        },
      },
      series: [
        {
          name: 'Prior period',
          type: 'line',
          smooth: true,
          data: data.prior.map((value) => Math.round(value * factor)),
          symbol: 'none',
          lineStyle: { width: 1.5, type: 'dashed', color: accent },
        },
        {
          name: 'Revenue',
          type: 'bar',
          barWidth: '46%',
          data: data.revenue.map((value) => Math.round(value * factor)),
          itemStyle: { color: primary, borderRadius: [3, 3, 0, 0] },
        },
      ],
    })
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(node)
    return () => {
      observer.disconnect()
      chart.dispose()
    }
  }, [epoch, range, factor])

  const total = REVENUE_SERIES[range].revenue.reduce((sum, value) => sum + value, 0)
  const priorTotal = REVENUE_SERIES[range].prior.reduce((sum, value) => sum + value, 0)
  const change = Math.round(((total - priorTotal) / priorTotal) * 1000) / 10

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Net revenue</CardTitle>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <span className="font-display text-2xl leading-none font-semibold text-fg tabular-nums">
              ${Math.round(total * factor).toLocaleString('en-US')}
            </span>
            <Delta value={change} />
            <span className="text-[11px] text-subtle">vs prior {range}</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <Segmented value={range} onChange={setRange} options={RANGE_OPTIONS} size="sm" />
          <Segmented
            value={basis}
            onChange={setBasis}
            size="sm"
            options={[
              { value: 'gross', label: 'Gross' },
              { value: 'net', label: 'Net' },
            ]}
          />
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="mb-2 flex items-center gap-3 text-[11px] text-subtle">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-xs bg-primary" />
            Current
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-xs border border-dashed border-accent" />
            Prior period
          </span>
        </div>
        <div className="h-40 w-full min-w-0">
          <div ref={el} className="size-full" />
        </div>
      </CardContent>
      <CardFooter className="gap-3 p-3">
        <Accordion type="single" collapsible className="min-w-0 flex-1">
          <AccordionItem value="note" className="border-0">
            <AccordionTrigger className="py-0 text-[12px] text-muted">
              How this chart aggregates
            </AccordionTrigger>
            <AccordionContent className="pb-0 text-[12px]">
              Line items are recognised at invoice date, then restated for credits issued up to 90 days
              back. Currency is converted at the month-end rate.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        <Button variant="ghost" size="xs">
          <Download className="size-3.5" aria-hidden />
          CSV
        </Button>
      </CardFooter>
    </Card>
  )
}

const FUNNEL_STAGES = [
  { id: 'visit', name: 'Site visitors', count: 128430, note: 'Unique sessions' },
  { id: 'signup', name: 'Started trial', count: 9214, note: '7.2% of visitors' },
  { id: 'activate', name: 'Activated workspace', count: 3806, note: 'Invited 3+ teammates' },
  { id: 'pay', name: 'Converted to paid', count: 1142, note: 'First invoice settled' },
]

function FunnelReport() {
  const [span, setSpan] = useState('30d')
  const ceiling = FUNNEL_STAGES[0].count

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Activation funnel</CardTitle>
          <p className="mt-1 text-[12px] text-muted">Visitor to paying account, self-serve only</p>
        </div>
        <Select
          size="sm"
          className="w-28 shrink-0"
          value={span}
          onValueChange={setSpan}
          options={[
            { value: '7d', label: '7 days' },
            { value: '30d', label: '30 days' },
            { value: '90d', label: '90 days' },
          ]}
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-1 px-4 pb-3">
        {FUNNEL_STAGES.map((stage, index) => {
          const previous = index === 0 ? null : FUNNEL_STAGES[index - 1]
          const step = previous ? Math.round((stage.count / previous.count) * 1000) / 10 : 100
          const width = Math.max((stage.count / ceiling) * 100, 7)
          return (
            <div key={stage.id} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[12px] font-medium text-fg">{stage.name}</span>
                <span className="shrink-0 font-mono text-[12px] text-fg tabular-nums">
                  {stage.count.toLocaleString('en-US')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-7 flex-1 overflow-hidden rounded-sm bg-surface-2">
                  <motion.div
                    className="flex h-full items-center justify-end rounded-sm pr-1.5"
                    style={{ background: mix('--atlas-primary', 88 - index * 18) }}
                    initial={{ width: 0 }}
                    animate={{ width: `${width}%` }}
                    transition={{ duration: 0.7, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <span className="font-mono text-[10px] font-medium text-primary-fg tabular-nums">
                      {width.toFixed(1)}%
                    </span>
                  </motion.div>
                </div>
                <Badge
                  tone={step < 25 ? 'warning' : 'neutral'}
                  size="sm"
                  className="w-14 justify-center tabular-nums"
                >
                  {previous ? `${step}%` : '100%'}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-subtle">
                <span className="truncate">{stage.note}</span>
                {previous ? (
                  <span className="flex shrink-0 items-center gap-1">
                    <TrendingDown className="size-3" aria-hidden />
                    {previous.count - stage.count > 0
                      ? previous.count - stage.count
                      : previous.count}
                    lost
                  </span>
                ) : null}
              </div>
            </div>
          )
        })}
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="text-[11px] text-subtle">Overall conversion 0.89%</span>
        <Button variant="soft" size="xs">
          <Filter className="size-3.5" aria-hidden />
          Add segment
        </Button>
      </CardFooter>
    </Card>
  )
}

const COHORT_ROWS = [
  { label: 'Mar 2026', size: 1840, values: [100, 68, 54, 47, 43, 40] },
  { label: 'Feb 2026', size: 1712, values: [100, 71, 58, 51, 46, 42] },
  { label: 'Jan 2026', size: 1604, values: [100, 69, 57, 49, 45, 41] },
  { label: 'Dec 2025', size: 1523, values: [100, 66, 55, 46, 41, 38] },
  { label: 'Nov 2025', size: 1466, values: [100, 64, 52, 44, 39, 36] },
]

function CohortRetentionGrid() {
  const [metric, setMetric] = useState<'retention' | 'revenue'>('retention')
  const months = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5']

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Cohort retention</CardTitle>
          <p className="mt-1 text-[12px] text-muted">Share of a signup cohort still active each month</p>
        </div>
        <Segmented
          size="sm"
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'retention', label: 'Retention' },
            { value: 'revenue', label: 'Revenue' },
          ]}
        />
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="grid grid-cols-[5.5rem_repeat(6,minmax(0,1fr))] gap-1">
          <span />
          {months.map((month) => (
            <span
              key={month}
              className="pb-1 text-center text-[10px] font-medium tracking-wide text-subtle uppercase"
            >
              {month}
            </span>
          ))}
          {COHORT_ROWS.map((row) => (
            <div key={row.label} className="contents">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="flex cursor-default flex-col justify-center rounded-sm pr-1 text-left transition-colors hover:bg-surface-2"
                  >
                    <span className="text-[11px] font-medium text-fg">{row.label}</span>
                    <span className="font-mono text-[10px] text-subtle tabular-nums">{row.size} users</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {row.label} cohort · {row.size} signups
                </TooltipContent>
              </Tooltip>
              {row.values.map((value, index) => {
                const shown = metric === 'retention' ? value : Math.round(value * 0.82)
                return (
                  <div
                    key={`${row.label}-${index}`}
                    style={{ background: mix('--atlas-primary', 12 + shown * 0.78) }}
                    className="flex h-8 items-center justify-center rounded-sm font-mono text-[10px] font-medium tabular-nums"
                  >
                    <span className={shown > 55 ? 'text-primary-fg' : 'text-muted'}>{shown}</span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center text-[10px] text-subtle">
          <span>0%</span>
          <div className="flex flex-1 items-center gap-1 px-2">
            {[10, 30, 50, 70, 90].map((step) => (
              <span
                key={step}
                style={{ background: mix('--atlas-primary', step) }}
                className="h-2 flex-1 rounded-xs"
              />
            ))}
          </div>
          <span>100%</span>
        </div>
      </CardContent>
      <CardFooter className="gap-3 p-3">
        <span className="text-[11px] text-muted">Avg. M3 retention</span>
        <span className="font-mono text-[12px] font-semibold text-fg tabular-nums">48.3%</span>
        <span className="ml-auto">
          <Delta value={2.6} />
        </span>
      </CardFooter>
    </Card>
  )
}

const SOURCES = [
  { id: 'organic', name: 'Organic search', sessions: 148230, share: 42.8, delta: 4.1, tone: 'primary' },
  { id: 'direct', name: 'Direct', sessions: 74180, share: 21.4, delta: -1.2, tone: 'accent' },
  { id: 'referral', name: 'Referral', sessions: 43610, share: 12.6, delta: 9.7, tone: 'primary' },
  { id: 'social', name: 'Social', sessions: 32190, share: 9.3, delta: 18.4, tone: 'accent' },
  { id: 'email', name: 'Lifecycle email', sessions: 28040, share: 8.1, delta: -4.6, tone: 'primary' },
  { id: 'paid', name: 'Paid search', sessions: 19870, share: 5.8, delta: 6.3, tone: 'accent' },
]

function TrafficSources() {
  const [metric, setMetric] = useState<'sessions' | 'signups' | 'revenue'>('sessions')

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Acquisition breakdown</CardTitle>
          <p className="mt-1 text-[12px] text-muted">Last-visit attribution, 30 day window</p>
        </div>
        <Segmented
          size="sm"
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'sessions', label: 'Sessions' },
            { value: 'signups', label: 'Signups' },
            { value: 'revenue', label: 'Revenue' },
          ]}
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5 px-4 pb-3">
        {SOURCES.map((source) => (
          <div key={source.id} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className="size-2 shrink-0 rounded-xs"
                  style={{ background: `var(--atlas-${source.tone})` }}
                />
                <span className="truncate text-[12px] text-fg">{source.name}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <span className="font-mono text-[11px] text-fg tabular-nums">
                  {metric === 'sessions'
                    ? source.sessions.toLocaleString('en-US')
                    : Math.round(source.share * (metric === 'signups' ? 41 : 3.2))}
                </span>
                <Delta value={source.delta} />
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Progress
                value={source.share * 2.2}
                tone={source.tone === 'accent' ? 'accent' : 'primary'}
                className="h-1.5"
              />
              <span className="w-10 shrink-0 text-right font-mono text-[10px] text-subtle tabular-nums">
                {source.share}%
              </span>
            </div>
          </div>
        ))}
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          <Globe className="size-3.5" aria-hidden />
          346,120 sessions · 184 countries
        </span>
        <Button variant="ghost" size="xs">
          <ExternalLink className="size-3.5" aria-hidden />
          Full report
        </Button>
      </CardFooter>
    </Card>
  )
}

const REGIONS = [
  { city: 'Amsterdam', code: 'AMS', value: 48200, share: 88, delta: 6.2 },
  { city: 'Singapore', code: 'SIN', value: 31480, share: 62, delta: 21.4 },
  { city: 'Toronto', code: 'YTO', value: 27910, share: 55, delta: 3.8 },
  { city: 'São Paulo', code: 'GRU', value: 18320, share: 38, delta: -4.1 },
  { city: 'Lagos', code: 'LOS', value: 11470, share: 24, delta: 28.9 },
  { city: 'Warsaw', code: 'WAW', value: 8260, share: 17, delta: 1.2 },
]

function GeographyDensity() {
  const [metric, setMetric] = useState('sessions')

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Sessions by metro</CardTitle>
          <p className="mt-1 text-[12px] text-muted">Top six gateways in the last 30 days</p>
        </div>
        <Select
          size="sm"
          className="w-28 shrink-0"
          value={metric}
          onValueChange={setMetric}
          options={[
            { value: 'sessions', label: 'Sessions' },
            { value: 'signups', label: 'Signups' },
            { value: 'mrr', label: 'MRR' },
          ]}
        />
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {REGIONS.map((region) => (
            <div
              key={region.code}
              style={{ background: mix('--atlas-primary', 6 + region.share * 0.42) }}
              className="flex cursor-default flex-col justify-between gap-2 rounded-md border border-line p-2.5 transition-transform duration-200 hover:-translate-y-0.5 hover:border-line-strong"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[10px] tracking-wide text-subtle">{region.code}</span>
                <MapPin className="size-3 text-subtle" aria-hidden />
              </div>
              <span className="truncate text-[12px] font-medium text-fg">{region.city}</span>
              <div className="flex items-baseline justify-between gap-1">
                <span className="font-mono text-[13px] font-semibold text-fg tabular-nums">
                  {metric === 'mrr'
                    ? `$${Math.round(region.value / 92)}`
                    : region.value.toLocaleString('en-US')}
                </span>
                <Delta value={region.delta} />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="items-center justify-between p-3">
        <span className="text-[11px] text-subtle">Density index by active seats</span>
        <div className="flex items-center gap-1">
          {[8, 20, 34, 48, 62].map((step) => (
            <span
              key={step}
              style={{ background: mix('--atlas-primary', step) }}
              className="size-3 rounded-xs"
            />
          ))}
        </div>
      </CardFooter>
    </Card>
  )
}

interface FeedEvent {
  id: number
  who: string
  action: string
  target: string
  tone: 'neutral' | 'success' | 'warning' | 'info'
  age: string
}

const FEED_POOL: { who: string; action: string; target: string; tone: FeedEvent['tone'] }[] = [
  { who: 'Lena Ortiz', action: 'upgraded to', target: 'Scale · annual', tone: 'success' },
  { who: 'Deploy bot', action: 'promoted build', target: 'api@4.18.2 to staging', tone: 'info' },
  { who: 'Marcus Webb', action: 'invited 3 teammates to', target: 'Northwind trial', tone: 'neutral' },
  { who: 'Billing', action: 'retried failed card for', target: 'Halcyon Media', tone: 'warning' },
  { who: 'Priya Raman', action: 'exported report', target: 'Q1 retention · CSV', tone: 'neutral' },
  { who: 'Docs bot', action: 'indexed 14 pages under', target: 'Getting started', tone: 'info' },
  { who: 'Tomas Silva', action: 'closed account', target: 'Cobalt Freight', tone: 'warning' },
  { who: 'Webhooks', action: 'delivered 200 events to', target: 'api.northwind.dev', tone: 'success' },
]

const FEED_INITIAL: FeedEvent[] = FEED_POOL.slice(0, 5).map((event, index) => ({
  ...event,
  id: index,
  age: `${index * 18 + 4}s`,
}))

function RealtimeActivityFeed() {
  const [items, setItems] = useState<FeedEvent[]>(FEED_INITIAL)
  const [paused, setPaused] = useState(false)
  const cursor = useRef(0)
  const serial = useRef(FEED_POOL.length)

  useInterval(
    () => {
      setItems((current) => {
        const template = FEED_POOL[cursor.current % FEED_POOL.length]
        cursor.current += 1
        serial.current += 1
        const head: FeedEvent = { ...template, id: serial.current, age: 'now' }
        return [head, ...current.map((item, index) => ({ ...item, age: `${(index + 1) * 7}s` }))].slice(
          0,
          14,
        )
      })
    },
    paused ? null : 3400,
  )

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-center justify-between gap-3 p-4 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="relative flex size-2 shrink-0">
            {paused ? null : (
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
            )}
            <span className={cn('relative inline-flex size-2 rounded-full', paused ? 'bg-subtle' : 'bg-success')} />
          </span>
          <CardTitle className="truncate text-sm">Live workspace stream</CardTitle>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Badge tone={paused ? 'neutral' : 'info'} size="sm" className="tabular-nums">
            {paused ? 'paused' : '142/min'}
          </Badge>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={paused ? 'Resume stream' : 'Pause stream'}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? (
              <Play className="size-3.5" aria-hidden />
            ) : (
              <Pause className="size-3.5" aria-hidden />
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <Separator />
        <ScrollArea className="h-56">
          <ul className="divide-y divide-line">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-2.5 px-4 py-2.5"
                >
                  <Avatar fallback={item.who.slice(0, 2)} size={26} />
                  <p className="min-w-0 flex-1 truncate text-[12px] text-fg">
                    <span className="font-medium">{item.who}</span>{' '}
                    <span className="text-muted">{item.action}</span>{' '}
                    <span className="text-primary">{item.target}</span>
                  </p>
                  <Badge tone={item.tone} size="sm" className="shrink-0 tabular-nums">
                    {item.age}
                  </Badge>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </ScrollArea>
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          <Clock className="size-3.5" aria-hidden />
          Retained 24h
        </span>
        <span className="text-[11px] text-subtle">
          Filter with <Kbd>/</Kbd>
        </span>
      </CardFooter>
    </Card>
  )
}

interface ContentRow {
  id: string
  title: string
  kind: 'Guide' | 'Video' | 'Changelog'
  author: string
  views: number
  completion: number
  change: number
  status: 'Live' | 'Review' | 'Draft'
}

const CONTENT_ROWS: ContentRow[] = [
  { id: 'c1', title: 'Ship your first workspace in 10 minutes', kind: 'Guide', author: 'Lena Ortiz', views: 48210, completion: 71, change: 12.4, status: 'Live' },
  { id: 'c2', title: 'Migrating from legacy pipelines', kind: 'Guide', author: 'Marcus Webb', views: 31460, completion: 58, change: 4.2, status: 'Live' },
  { id: 'c3', title: 'Retiring v1 webhooks', kind: 'Changelog', author: 'Priya Raman', views: 28940, completion: 92, change: -8.6, status: 'Live' },
  { id: 'c4', title: 'Advanced permission modelling', kind: 'Video', author: 'Tomas Silva', views: 21380, completion: 44, change: 26.1, status: 'Review' },
  { id: 'c5', title: 'Audit log export playbook', kind: 'Guide', author: 'Dana Kim', views: 18920, completion: 63, change: 1.9, status: 'Live' },
  { id: 'c6', title: 'Private preview: row-level security', kind: 'Changelog', author: 'Lena Ortiz', views: 14310, completion: 38, change: 31.7, status: 'Draft' },
  { id: 'c7', title: 'Incident review template', kind: 'Guide', author: 'Marcus Webb', views: 11260, completion: 55, change: -3.2, status: 'Review' },
]

type SortKey = 'views' | 'completion' | 'change'

const TAB_FILTERS: { value: string; label: string; match: (row: ContentRow) => boolean }[] = [
  { value: 'all', label: 'All', match: () => true },
  { value: 'guides', label: 'Guides', match: (row) => row.kind === 'Guide' },
  { value: 'notes', label: 'Changelog', match: (row) => row.kind === 'Changelog' },
  { value: 'media', label: 'Video', match: (row) => row.kind === 'Video' },
]

function TopContentTable() {
  const [sort, setSort] = useState<SortKey>('views')
  const [page, setPage] = useState(0)
  const [tab, setTab] = useState('all')
  const [selected, setSelected] = useState<string | null>(null)

  const active = TAB_FILTERS.find((item) => item.value === tab) ?? TAB_FILTERS[0]
  const sorted = CONTENT_ROWS.filter(active.match).sort((a, b) => b[sort] - a[sort])
  const pageSize = 3
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, pageCount - 1)
  const visible = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize)

  const sortHeader = (key: SortKey, label: string) => (
    <button
      type="button"
      onClick={() => setSort(key)}
      className={cn(
        'inline-flex items-center gap-1 uppercase transition-colors',
        sort === key ? 'text-primary' : 'hover:text-fg',
      )}
    >
      {label}
      <TrendingDown
        className={cn('size-3 transition-opacity', sort === key ? 'opacity-100' : 'opacity-30')}
        aria-hidden
      />
    </button>
  )

  const columns: Column<ContentRow>[] = [
    {
      key: 'title',
      header: 'Title',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium text-fg">{row.title}</p>
          <p className="truncate text-[11px] text-subtle">{row.author}</p>
        </div>
      ),
    },
    {
      key: 'kind',
      header: 'Type',
      render: (row) => (
        <Badge tone={row.kind === 'Video' ? 'accent' : row.kind === 'Changelog' ? 'info' : 'neutral'} size="sm">
          {row.kind}
        </Badge>
      ),
    },
    {
      key: 'views',
      header: sortHeader('views', 'Views'),
      align: 'right',
      render: (row) => (
        <span className="font-mono text-[12px] text-fg tabular-nums">{row.views.toLocaleString('en-US')}</span>
      ),
    },
    {
      key: 'completion',
      header: sortHeader('completion', 'Done'),
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Progress value={row.completion} className="h-1 w-10" />
          <span className="font-mono text-[11px] text-muted tabular-nums">{row.completion}%</span>
        </div>
      ),
    },
    {
      key: 'change',
      header: sortHeader('change', 'Trend'),
      align: 'right',
      render: (row) => <Delta value={row.change} />,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (row) => (
        <Badge tone={row.status === 'Live' ? 'success' : row.status === 'Review' ? 'warning' : 'neutral'} size="sm">
          {row.status}
        </Badge>
      ),
    },
  ]

  return (
    <Card className="w-full">
      <CardHeader className="gap-2 p-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm">Top performing content</CardTitle>
          <Button variant="ghost" size="icon-sm" aria-label="Search content">
            <Search className="size-4" aria-hidden />
          </Button>
        </div>
        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value)
            setPage(0)
          }}
        >
          <TabsList className="max-w-full justify-start overflow-x-auto no-scrollbar">
            {TAB_FILTERS.map((filter) => (
              <TabsTrigger key={filter.value} value={filter.value}>
                {filter.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <DataTable
          columns={columns}
          rows={visible}
          onRowClick={(row) => setSelected(row.id)}
          empty="No content matches this filter"
        />
        <p className="mt-2 flex min-h-4 items-center gap-1.5 text-[11px] text-primary">
          {selected ? (
            <>
              <Check className="size-3" aria-hidden />
              Selected {CONTENT_ROWS.find((row) => row.id === selected)?.title}
            </>
          ) : (
            <span className="text-subtle">Select a row to open its report</span>
          )}
        </p>
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="text-[11px] text-subtle tabular-nums">
          {safePage * pageSize + 1}–{Math.min((safePage + 1) * pageSize, sorted.length)} of {sorted.length}
        </span>
        <Pagination page={safePage} pageCount={pageCount} onChange={setPage} className="text-[12px]" />
      </CardFooter>
    </Card>
  )
}

interface SavedReport {
  id: string
  name: string
  description: string
  owner: string
  viewers: string[]
  cadence: string
  starred: boolean
  freshness: string
}

const SAVED_REPORTS: SavedReport[] = [
  {
    id: 'r1',
    name: 'Weekly exec pack',
    description: 'MRR, churn, pipeline and the three risks we track weekly.',
    owner: 'Lena Ortiz',
    viewers: ['LO', 'MW', 'PR'],
    cadence: 'Mon 08:00',
    starred: true,
    freshness: '12 min ago',
  },
  {
    id: 'r2',
    name: 'Churn autopsy',
    description: 'Every logo lost in the last 30 days with its reason code.',
    owner: 'Dana Kim',
    viewers: ['DK', 'TS'],
    cadence: '1st of month',
    starred: false,
    freshness: '2 days ago',
  },
  {
    id: 'r3',
    name: 'Enterprise health',
    description: 'Seat utilisation and admin activity for accounts over 200 seats.',
    owner: 'Marcus Webb',
    viewers: ['MW', 'LO', 'DK', 'PR'],
    cadence: 'On demand',
    starred: false,
    freshness: '6 days ago',
  },
  {
    id: 'r4',
    name: 'Trial quality scorecard',
    description: 'Activation rate, time to first value and day-7 return by source.',
    owner: 'Priya Raman',
    viewers: ['PR'],
    cadence: 'Fri 17:30',
    starred: true,
    freshness: '1 day ago',
  },
]

function SavedReportGrid() {
  const [reports, setReports] = useState(SAVED_REPORTS)
  const [query, setQuery] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)

  const term = query.trim().toLowerCase()
  const visible = reports.filter((report) => report.name.toLowerCase().includes(term))
  const target = reports.find((report) => report.id === deleting)
  const owners = new Set(reports.map((report) => report.owner)).size

  return (
    <Card className="w-full">
      <CardHeader className="gap-2 p-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm">Saved reports</CardTitle>
          <Badge tone="neutral" size="sm" className="tabular-nums">
            {reports.length} pinned
          </Badge>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter saved reports"
              className="h-8 pl-8 text-[12px]"
            />
          </div>
          <Button size="sm" variant="secondary">
            <Plus className="size-3.5" aria-hidden />
            New
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        {visible.length === 0 ? (
          <EmptyState
            title="No report matches"
            description={`Nothing saved is called “${query.trim()}”.`}
            action={
              <Button size="xs" variant="soft" onClick={() => setQuery('')}>
                Clear filter
              </Button>
            }
          />
        ) : (
          <ContextMenu>
            <ContextMenuTrigger asChild>
              <div className="grid gap-2 sm:grid-cols-2">
                {visible.map((report) => (
                  <div
                    key={report.id}
                    className="flex flex-col gap-2 rounded-md border border-line bg-surface-2/40 p-3 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="min-w-0 flex-1 truncate text-[12px] font-semibold text-fg">
                        {report.name}
                      </h4>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <Toggle
                          aria-label={`Pin ${report.name}`}
                          pressed={report.starred}
                          onPressedChange={(pressed) =>
                            setReports((current) =>
                              current.map((item) =>
                                item.id === report.id ? { ...item, starred: pressed } : item,
                              ),
                            )
                          }
                        />
                        <AlertDialog
                          onOpenChange={(open) => {
                            if (!open) setDeleting(null)
                          }}
                        >
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="size-6"
                              aria-label={`Delete ${report.name}`}
                              onClick={() => setDeleting(report.id)}
                            >
                              <MoreHorizontal className="size-3.5" aria-hidden />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <h3 className="font-display text-base font-semibold text-fg">
                              Delete this saved report?
                            </h3>
                            <p className="mt-1.5 text-[13px] text-muted">
                              {target?.name ?? 'This report'} and its schedule will stop running. The
                              underlying metrics stay untouched.
                            </p>
                            <div className="mt-5 flex justify-end gap-2">
                              <AlertDialogCancel>Keep it</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() =>
                                  setReports((current) => current.filter((item) => item.id !== report.id))
                                }
                              >
                                Delete report
                              </AlertDialogAction>
                            </div>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-muted">{report.description}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex -space-x-1.5">
                        {report.viewers.map((viewer) => (
                          <Avatar key={viewer} fallback={viewer} size={20} ring />
                        ))}
                      </span>
                      <Badge tone="neutral" size="sm">
                        <Clock className="size-3" aria-hidden />
                        {report.cadence}
                      </Badge>
                    </div>
                    <span className="text-[10px] text-subtle">
                      Owned by {report.owner} · last run {report.freshness}
                    </span>
                  </div>
                ))}
              </div>
            </ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuItem>Open in new tab</ContextMenuItem>
              <ContextMenuItem>Duplicate report</ContextMenuItem>
              <ContextMenuItem>Export as PDF</ContextMenuItem>
              <div className="-mx-1.5 my-1.5 h-px bg-line" />
              <ContextMenuItem destructive>Move to trash</ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        )}
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="text-[11px] text-subtle">Owned by {owners} people</span>
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          <Users className="size-3.5" aria-hidden />
          shared with 6
        </span>
      </CardFooter>
    </Card>
  )
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTH_DAYS: (number | null)[] = Array.from({ length: 35 }, (_, index) =>
  index < 31 ? index + 1 : null,
)
const PRESETS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: 'custom', label: 'Custom range' },
]

function DateRangeCompare() {
  const [start, setStart] = useState(3)
  const [end, setEnd] = useState(28)
  const [compare, setCompare] = useState(true)
  const [grain, setGrain] = useState<'day' | 'week'>('day')
  const [preset, setPreset] = useState('30')

  const dayCount = end - start + 1

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="secondary" size="sm" className="justify-between">
              <span className="flex items-center gap-1.5">
                <Calendar className="size-3.5" aria-hidden />
                Mar {start} – Mar {end}, 2026
              </span>
              <ChevronRight className="size-3.5 rotate-90 text-subtle" aria-hidden />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-[19rem] p-0">
            <div className="grid grid-cols-[6.5rem_1fr]">
              <div className="border-r border-line p-2">
                <RadioGroup value={preset} onValueChange={setPreset} className="gap-1">
                  {PRESETS.map((item) => (
                    <RadioItem key={item.value} value={item.value} className="text-[12px]">
                      {item.label}
                    </RadioItem>
                  ))}
                </RadioGroup>
              </div>
              <div className="p-2">
                <div className="mb-1 flex items-center justify-between px-1">
                  <span className="text-[11px] font-medium text-fg">March 2026</span>
                  <Badge tone="primary" size="sm" className="tabular-nums">
                    {dayCount}d
                  </Badge>
                </div>
                <div className="grid grid-cols-7 gap-0.5 text-center">
                  {WEEKDAYS.map((day) => (
                    <span key={day} className="py-0.5 text-[10px] text-subtle">
                      {day}
                    </span>
                  ))}
                  {MONTH_DAYS.map((day, index) => {
                    if (day === null) {
                      return <span key={`blank-${index}`} className="h-7" />
                    }
                    const inRange = day >= start && day <= end
                    const isEdge = day === start || day === end
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          if (day <= start) setStart(day)
                          else setEnd(day)
                        }}
                        style={inRange ? { background: mix('--atlas-primary', isEdge ? 88 : 38) } : undefined}
                        className={cn(
                          'h-7 cursor-pointer rounded-sm font-mono text-[11px] transition-colors',
                          inRange
                            ? 'font-semibold text-primary-fg'
                            : 'text-muted hover:bg-surface-2 hover:text-fg',
                        )}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-line p-2">
              <span className="font-mono text-[11px] text-subtle tabular-nums">
                {dayCount} days selected
              </span>
              <div className="flex gap-1.5">
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    setStart(3)
                    setEnd(28)
                    setPreset('30')
                  }}
                >
                  Reset
                </Button>
                <Button size="xs" onClick={() => setPreset('custom')}>
                  Apply range
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <Segmented
          size="sm"
          value={grain}
          onChange={setGrain}
          options={[
            { value: 'day', label: 'Daily' },
            { value: 'week', label: 'Weekly' },
          ]}
        />
      </div>

      <div className="mt-3 rounded-lg border border-line bg-surface p-3">
        <SwitchField
          label="Compare to previous period"
          description="Aligns Mar 3–28 against Feb 3–28"
          checked={compare}
          onCheckedChange={setCompare}
        />
        <Separator className="my-2" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: 'Current', value: compare ? '$412,880' : '—', tone: 'text-fg' },
            { label: 'Previous', value: compare ? '$368,140' : '—', tone: 'text-muted' },
            { label: 'Difference', value: compare ? '+$44,740' : '—', tone: 'text-success' },
            {
              label: 'Grain',
              value: grain === 'day' ? '93 buckets' : '14 buckets',
              tone: 'text-muted',
            },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col gap-0.5">
              <span className="text-[10px] tracking-[0.14em] text-subtle uppercase">{stat.label}</span>
              <span className={cn('font-mono text-[13px] font-semibold tabular-nums', stat.tone)}>
                {stat.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

interface Condition {
  id: number
  field: string
  operator: string
  value: string
  include: boolean
}

const FIELD_OPTIONS = [
  { value: 'plan', label: 'Plan' },
  { value: 'seats', label: 'Seats' },
  { value: 'mrr', label: 'MRR' },
  { value: 'region', label: 'Region' },
  { value: 'last_seen', label: 'Last seen' },
  { value: 'nps', label: 'NPS score' },
]

const OPERATOR_OPTIONS = [
  { value: 'is', label: 'is' },
  { value: 'is_not', label: 'is not' },
  { value: 'gt', label: 'greater than' },
  { value: 'lt', label: 'less than' },
  { value: 'contains', label: 'contains' },
]

const INITIAL_CONDITIONS: Condition[] = [
  { id: 1, field: 'plan', operator: 'is', value: 'Scale', include: true },
  { id: 2, field: 'seats', operator: 'gt', value: '40', include: true },
  { id: 3, field: 'last_seen', operator: 'lt', value: '7 days ago', include: false },
]

function SegmentBuilder() {
  const [conditions, setConditions] = useState<Condition[]>(INITIAL_CONDITIONS)
  const [logic, setLogic] = useState<'and' | 'or'>('and')
  const [stage, setStage] = useState('active')
  const serial = useRef(INITIAL_CONDITIONS.length)

  const audience = conditions.reduce((total, condition) => {
    if (!condition.value.trim()) return total
    return Math.round(total / (condition.include ? 1.9 : 1.35))
  }, 128430)

  const update = (id: number, patch: Partial<Condition>): void => {
    setConditions((current) =>
      current.map((condition) => (condition.id === id ? { ...condition, ...patch } : condition)),
    )
  }

  const add = (): void => {
    serial.current += 1
    setConditions((current) => [
      ...current,
      { id: serial.current, field: 'mrr', operator: 'gt', value: '', include: true },
    ])
  }

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Segment builder</CardTitle>
          <p className="mt-1 text-[12px] text-muted">Enterprise accounts, live count on every change</p>
        </div>
        <Segmented
          size="sm"
          value={logic}
          onChange={setLogic}
          options={[
            { value: 'and', label: 'AND' },
            { value: 'or', label: 'OR' },
          ]}
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-4 pb-3">
        {conditions.length === 0 ? (
          <EmptyState
            title="No conditions yet"
            description="Add a field to start defining this segment."
            action={
              <Button size="xs" onClick={add}>
                Add condition
              </Button>
            }
          />
        ) : (
          conditions.map((condition, index) => (
            <div key={condition.id} className="flex flex-col gap-1.5">
              {index > 0 ? (
                <div className="flex items-center gap-2 pl-1">
                  <span className="rounded-xs bg-primary-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary uppercase">
                    {logic}
                  </span>
                  <span className="h-px flex-1 bg-line" />
                </div>
              ) : null}
              <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-line bg-surface-2/40 p-2">
                <Toggle
                  tone={condition.include ? 'primary' : 'danger'}
                  aria-label={condition.include ? 'Include rule' : 'Exclude rule'}
                  pressed={condition.include}
                  onPressedChange={(pressed) => update(condition.id, { include: pressed })}
                />
                <Select
                  size="sm"
                  className="w-28"
                  value={condition.field}
                  onValueChange={(value) => update(condition.id, { field: value })}
                  options={FIELD_OPTIONS}
                />
                <Select
                  size="sm"
                  className="w-32"
                  value={condition.operator}
                  onValueChange={(value) => update(condition.id, { operator: value })}
                  options={OPERATOR_OPTIONS}
                />
                <Input
                  value={condition.value}
                  onChange={(event) => update(condition.id, { value: event.target.value })}
                  placeholder="value"
                  className="h-8 min-w-24 flex-1 text-[12px]"
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remove condition"
                  onClick={() =>
                    setConditions((current) => current.filter((item) => item.id !== condition.id))
                  }
                >
                  <X className="size-3.5" aria-hidden />
                </Button>
              </div>
            </div>
          ))
        )}
        <Button variant="secondary" size="sm" className="self-start" onClick={add}>
          <Plus className="size-3.5" aria-hidden />
          Add condition
        </Button>
        <Collapsible>
          <CollapsibleTrigger className="flex items-center gap-1 text-[11px] text-muted transition-colors hover:text-primary">
            <ChevronRight className="size-3 transition-transform" aria-hidden />
            Advanced: lifecycle stage
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2">
            <Field label="Lifecycle stage" hint="Defaults to every active account">
              <Select
                size="sm"
                value={stage}
                onValueChange={setStage}
                options={[
                  { value: 'all', label: 'Any stage' },
                  { value: 'active', label: 'Activated' },
                  { value: 'dormant', label: 'Dormant 30d+' },
                ]}
              />
            </Field>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
      <CardFooter className="flex-wrap gap-2 p-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-center gap-1.5 text-[11px] text-muted">
            <Users className="size-3.5" aria-hidden />
            Estimated audience
          </span>
          <div className="flex items-center gap-2">
            <Progress value={Math.min(100, (audience / 128430) * 100)} className="h-1.5 max-w-32" />
            <span className="font-mono text-[12px] font-semibold text-fg tabular-nums">
              {audience.toLocaleString('en-US')}
            </span>
          </div>
        </div>
        <Button size="sm">Save segment</Button>
      </CardFooter>
    </Card>
  )
}

const SHARE_URL = 'https://app.northwind.dev/r/eyJpZCI6IjRlMmEifQ'

function ExportShareToolbar() {
  const { copied, copy } = useCopy()
  const [format, setFormat] = useState('xlsx')
  const [audience, setAudience] = useState('anyone')
  const [filtered, setFiltered] = useState(true)
  const [images, setImages] = useState(false)
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle')
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const generate = (): void => {
    setPhase('running')
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPhase('done'), 1500)
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-2 p-4 pb-3">
        <CardTitle className="text-sm">Export &amp; share</CardTitle>
        <Steps
          steps={['Configure', 'Generate', 'Deliver']}
          current={phase === 'idle' ? 0 : phase === 'running' ? 1 : 2}
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-3 px-4 pb-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="File format">
            <Select
              size="sm"
              value={format}
              onValueChange={setFormat}
              options={[
                { value: 'xlsx', label: 'Excel workbook (.xlsx)' },
                { value: 'csv', label: 'Flat file (.csv)' },
                { value: 'pdf', label: 'PDF snapshot (.pdf)' },
              ]}
            />
          </Field>
          <Field label="Link access" hint="Signed links expire after 14 days">
            <Select
              size="sm"
              value={audience}
              onValueChange={setAudience}
              options={[
                { value: 'anyone', label: 'Anyone with the link' },
                { value: 'team', label: 'Northwind team' },
                { value: 'invited', label: 'Invited people only' },
              ]}
            />
          </Field>
        </div>
        <div className="rounded-md border border-line bg-surface-2/40 px-3">
          <SwitchField
            className="py-1.5"
            label="Respect active filters"
            description="Only the 214 rows matching your segment"
            checked={filtered}
            onCheckedChange={setFiltered}
          />
          <Separator />
          <SwitchField
            className="py-1.5"
            label="Embed chart images"
            description="Adds six rendered PNGs, about 1.8 MB"
            checked={images}
            onCheckedChange={setImages}
          />
        </div>
        <div className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-1.5">
          <ChainIcon />
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted">{SHARE_URL}</span>
          <Button
            variant={copied ? 'soft' : 'ghost'}
            size="xs"
            onClick={() => {
              void copy(SHARE_URL)
            }}
          >
            {copied ? (
              <Check className="size-3.5" aria-hidden />
            ) : (
              <Copy className="size-3.5" aria-hidden />
            )}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
        {phase === 'running' ? (
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-2 w-2/3" />
          </div>
        ) : null}
        {phase === 'done' ? (
          <Alert tone="success" title="Export ready">
            northwind-retention-mar2026.{format} · 1.8 MB · link copied to your clipboard
          </Alert>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={generate} loading={phase === 'running'}>
            <FileSpreadsheet className="size-3.5" aria-hidden />
            Generate export
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm" aria-label="More export options">
                <Download className="size-3.5" aria-hidden />
                <ChevronRight className="size-3.5 rotate-90" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Download</DropdownMenuLabel>
              <DropdownMenuItem onSelect={generate}>
                <FileSpreadsheet className="size-3.5" aria-hidden />
                Spreadsheet
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={generate}>
                <Download className="size-3.5" aria-hidden />
                Comma separated
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Mail className="size-3.5" aria-hidden />
                  Send to
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuCheckboxItem checked onCheckedChange={() => undefined}>
                    dana@northwind.dev
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem checked={false} onCheckedChange={() => undefined}>
                    lena@northwind.dev
                  </DropdownMenuCheckboxItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Schedule</DropdownMenuLabel>
              <DropdownMenuItem>Weekdays at 08:00</DropdownMenuItem>
              <DropdownMenuItem>First day of each month</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {phase === 'running' ? <Spinner label="building export" /> : null}
        </div>
        {phase === 'done' ? (
          <Timeline
            items={[
              { time: '09:14', title: 'Export generated', description: '214 rows · 6 charts embedded' },
              { time: '09:14', title: 'Link created', description: 'Anyone with the link, 14 day expiry' },
            ]}
            className="space-y-3 pl-5 text-[11px]"
          />
        ) : null}
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          <Share2 className="size-3.5" aria-hidden />
          Shared with 4 people
        </span>
        <span className="text-[11px] text-subtle">
          <Kbd>Ctrl</Kbd> <Kbd>E</Kbd> to export
        </span>
      </CardFooter>
    </Card>
  )
}

interface Schedule {
  id: string
  name: string
  cron: string
  next: string
  recipients: string[]
  enabled: boolean
  delivery: string
}

const SCHEDULES: Schedule[] = [
  {
    id: 's1',
    name: 'Monday exec pack',
    cron: 'Every Monday · 08:00 CET',
    next: 'in 3 days',
    recipients: ['LO', 'MW', 'PR', 'DK'],
    enabled: true,
    delivery: 'PDF + Slack #exec',
  },
  {
    id: 's2',
    name: 'Churn autopsy',
    cron: '1st of each month · 07:00',
    next: 'in 14 days',
    recipients: ['DK', 'TS'],
    enabled: true,
    delivery: 'CSV attachment',
  },
  {
    id: 's3',
    name: 'Trial quality scorecard',
    cron: 'Friday · 17:30 CET',
    next: 'in 5 days',
    recipients: ['PR'],
    enabled: false,
    delivery: 'Google Sheets link',
  },
]

function ScheduledReports() {
  const [rows, setRows] = useState(SCHEDULES)
  const enabled = rows.filter((row) => row.enabled).length

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-center justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Scheduled delivery</CardTitle>
          <p className="mt-1 text-[12px] text-muted tabular-nums">
            {enabled} of {rows.length} schedules running
          </p>
        </div>
        <Button size="sm" className="shrink-0">
          <Plus className="size-3.5" aria-hidden />
          New
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col px-4 pb-3">
        {rows.map((row, index) => (
          <div key={row.id}>
            {index > 0 ? <Separator /> : null}
            <div className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-[12px] font-medium text-fg">{row.name}</span>
                  <Badge tone={row.enabled ? 'success' : 'neutral'} size="sm">
                    {row.enabled ? 'Active' : 'Paused'}
                  </Badge>
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-subtle">
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" aria-hidden />
                    {row.cron}
                  </span>
                  <span aria-hidden>·</span>
                  <span>{row.delivery}</span>
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="flex -space-x-1.5">
                    {row.recipients.map((person) => (
                      <Avatar key={person} fallback={person} size={18} ring />
                    ))}
                  </span>
                  <span className="text-[10px] text-subtle">
                    {row.recipients.length} recipient{row.recipients.length > 1 ? 's' : ''} · next{' '}
                    {row.next}
                  </span>
                </div>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="shrink-0">
                    <Switch
                      checked={row.enabled}
                      onCheckedChange={(checked) =>
                        setRows((current) =>
                          current.map((item) =>
                            item.id === row.id ? { ...item, enabled: checked } : item,
                          ),
                        )
                      }
                      aria-label={`Toggle ${row.name}`}
                    />
                  </span>
                </TooltipTrigger>
                <TooltipContent>{row.enabled ? 'Pause delivery' : 'Resume delivery'}</TooltipContent>
              </Tooltip>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${row.name}`}>
                    <MoreHorizontal className="size-4" aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>Run now</DropdownMenuItem>
                  <DropdownMenuItem>Edit schedule</DropdownMenuItem>
                  <DropdownMenuItem>Preview output</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive>Delete schedule</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ))}
        <Alert tone="info" className="mt-2">
          Next delivery goes out in 3 days at 08:00 CET to four recipients.
        </Alert>
      </CardContent>
    </Card>
  )
}

const ANOMALIES = [
  {
    id: 'a1',
    severity: 'critical' as const,
    title: 'Checkout error rate spiked',
    detail: 'Stripe declines on 3DS challenge reached 11.4% in the last twenty minutes.',
    metric: 'payments.checkout.error_rate',
    baseline: 0.9,
    actual: 11.4,
    window: '20m',
    owner: 'Dana Kim',
  },
  {
    id: 'a2',
    severity: 'warning' as const,
    title: 'API latency above objective',
    detail: 'p95 for POST /v2/ingest is 842 ms against a 600 ms objective in three of four regions.',
    metric: 'api.ingest.p95',
    baseline: 410,
    actual: 842,
    window: '1h',
    owner: 'Marcus Webb',
  },
  {
    id: 'a3',
    severity: 'warning' as const,
    title: 'Trial-to-paid down week over week',
    detail: 'Conversion fell 2.8 points, concentrated in self-serve signups from paid search.',
    metric: 'funnel.trial_to_paid',
    baseline: 12.4,
    actual: 9.6,
    window: '7d',
    owner: 'Priya Raman',
  },
  {
    id: 'a4',
    severity: 'info' as const,
    title: 'Warehouse sync behind schedule',
    detail: 'Nightly load finished 46 minutes late; dashboards show data up to 02:14 UTC.',
    metric: 'warehouse.sync_lag',
    baseline: 8,
    actual: 46,
    window: '24h',
    owner: 'Tomas Silva',
  },
]

const SEVERITY_META = {
  critical: { tone: 'danger' as const, label: 'Critical', dot: 'bg-danger' },
  warning: { tone: 'warning' as const, label: 'Warning', dot: 'bg-warning' },
  info: { tone: 'info' as const, label: 'Watch', dot: 'bg-info' },
}

function AnomalyAlertList() {
  const [severity, setSeverity] = useState('all')
  const [hideAcked, setHideAcked] = useState(false)
  const [acked, setAcked] = useState<string[]>([])
  const [sensitivity, setSensitivity] = useState(68)
  const [note, setNote] = useState('')
  const [threshold, setThreshold] = useState(6)

  const visible = ANOMALIES.filter(
    (anomaly) =>
      (severity === 'all' || anomaly.severity === severity) && !(hideAcked && acked.includes(anomaly.id)),
  )
  const open = ANOMALIES.filter((anomaly) => !acked.includes(anomaly.id)).length

  const toggleAck = (id: string): void => {
    setAcked((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-2 p-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <TriangleAlert className="size-4 shrink-0 text-warning" aria-hidden />
            <CardTitle className="truncate text-sm">Anomalies</CardTitle>
          </div>
          <Badge tone={open > 0 ? 'warning' : 'success'} size="sm" className="shrink-0 tabular-nums">
            {open} open
          </Badge>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented
            size="sm"
            value={severity}
            onChange={setSeverity}
            options={[
              { value: 'all', label: 'All' },
              { value: 'critical', label: 'Critical' },
              { value: 'warning', label: 'Warning' },
              { value: 'info', label: 'Watch' },
            ]}
          />
          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-muted">
            <Checkbox
              checked={hideAcked}
              onCheckedChange={(checked) => setHideAcked(checked === true)}
            />
            Hide acked
          </label>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-4 pb-3">
        {visible.map((anomaly) => {
          const meta = SEVERITY_META[anomaly.severity]
          const isAcked = acked.includes(anomaly.id)
          const ratio = Math.round(anomaly.actual / anomaly.baseline)
          return (
            <div
              key={anomaly.id}
              className="rounded-md border border-line bg-surface-2/40 p-2.5 transition-colors hover:border-line-strong"
            >
              <div className="flex items-start gap-2">
                <span className={cn('mt-1 size-2 shrink-0 rounded-full', meta.dot)} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[12px] font-medium text-fg">{anomaly.title}</span>
                    <Badge tone={meta.tone} size="sm">
                      {meta.label}
                    </Badge>
                    <Badge tone="neutral" size="sm" className="font-mono tabular-nums">
                      {ratio}× baseline
                    </Badge>
                    {isAcked ? (
                      <Badge tone="neutral" size="sm">
                        acked
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">{anomaly.detail}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-subtle">
                    <span>{anomaly.metric}</span>
                    <span className="tabular-nums">
                      {anomaly.baseline} → {anomaly.actual}
                    </span>
                    <span>window {anomaly.window}</span>
                    <span>owner {anomaly.owner}</span>
                  </div>
                </div>
                <Sheet modal={false}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={`Triage ${anomaly.title}`}>
                      <ExternalLink className="size-3.5" aria-hidden />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right">
                    <SheetHeader>
                      <SheetTitle className="font-display text-sm font-semibold text-fg">
                        {anomaly.title}
                      </SheetTitle>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={meta.tone} size="sm">
                          {meta.label}
                        </Badge>
                        <Badge tone="neutral" size="sm">
                          {anomaly.window} window
                        </Badge>
                      </div>
                    </SheetHeader>
                    <SheetBody className="flex flex-col gap-3">
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Baseline', value: `${anomaly.baseline}` },
                          { label: 'Observed', value: `${anomaly.actual}` },
                          { label: 'Deviation', value: `${ratio}×` },
                        ].map((item) => (
                          <div key={item.label} className="rounded-md border border-line p-2">
                            <span className="block text-[10px] tracking-wide text-subtle uppercase">
                              {item.label}
                            </span>
                            <span className="font-mono text-[13px] font-semibold text-fg tabular-nums">
                              {item.value}
                            </span>
                          </div>
                        ))}
                      </div>
                      <Field label="Triage note" hint="Shared with the on-call channel">
                        <Textarea
                          rows={4}
                          value={note}
                          onChange={(event) => setNote(event.target.value)}
                          placeholder="What did you find, and what happens next?"
                          className="text-[12px]"
                        />
                      </Field>
                      <Field label={`Minimum deviation to alert: ${threshold}σ`}>
                        <Slider
                          min={2}
                          max={10}
                          step={1}
                          value={[threshold]}
                          onValueChange={(value) => setThreshold(value[0] ?? 6)}
                        />
                      </Field>
                    </SheetBody>
                    <SheetFooter className="flex items-center justify-between gap-2">
                      <Button variant="secondary" size="sm" onClick={() => toggleAck(anomaly.id)}>
                        <Bell className="size-3.5" aria-hidden />
                        {isAcked ? 'Reopen' : 'Acknowledge'}
                      </Button>
                      <Button size="sm">Assign {anomaly.owner}</Button>
                    </SheetFooter>
                  </SheetContent>
                </Sheet>
              </div>
            </div>
          )
        })}
      </CardContent>
      <CardFooter className="flex-wrap gap-3 p-3">
        <Label className="text-[11px] text-subtle">Sensitivity {sensitivity}%</Label>
        <Slider
          min={0}
          max={100}
          step={1}
          value={[sensitivity]}
          onValueChange={(value) => setSensitivity(value[0] ?? 68)}
          className="max-w-32 flex-1"
        />
        <span className="flex items-center gap-1.5 text-[11px] text-subtle tabular-nums">
          <Filter className="size-3.5" aria-hidden />
          {visible.length} shown
        </span>
      </CardFooter>
    </Card>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'dv-kpi-header-row',
    name: { zh: 'KPI 指标头部行', en: 'KPI Header Row' },
    description: {
      zh: '指标卡网格配同比增减徽标、目标进度条与悬停解释浮层',
      en: 'A metric tile grid with delta badges, target progress and hover explanations',
    },
    category: 'data-view',
    tags: ['kpi', 'metrics', 'grid'],
    engines: ['radix', 'css'],
    deps: [],
    demo: KpiHeaderRow,
  },
  {
    id: 'dv-revenue-chart-period',
    name: { zh: '收入趋势与周期切换', en: 'Revenue Chart With Period Switcher' },
    description: {
      zh: 'ECharts 柱线组合图配合周期分段控件与口径切换，主题色从 CSS 变量读取',
      en: 'An ECharts bar-and-line combo with segmented period and basis switching, themed from CSS variables',
    },
    category: 'data-view',
    tags: ['chart', 'echarts', 'segmented'],
    engines: ['echarts', 'radix'],
    deps: ['echarts'],
    demo: RevenueChart,
  },
  {
    id: 'dv-funnel-report',
    name: { zh: '漏斗报告', en: 'Funnel Report' },
    description: {
      zh: '按阶段收窄的进度条配合逐步转化率与流失量',
      en: 'Progress bars that narrow per stage with step conversion and drop-off counts',
    },
    category: 'data-view',
    tags: ['funnel', 'progress', 'conversion'],
    engines: ['motion', 'radix'],
    deps: ['motion'],
    demo: FunnelReport,
  },
  {
    id: 'dv-cohort-retention-grid',
    name: { zh: '同期群留存网格', en: 'Cohort Retention Grid' },
    description: {
      zh: '用色彩混合深浅编码留存率的热力网格，切换指标即时重算',
      en: 'A colour-mixed heat grid encoding retention, recomputed when the metric toggles',
    },
    category: 'data-view',
    tags: ['cohort', 'heatmap', 'grid'],
    engines: ['radix', 'css'],
    deps: [],
    demo: CohortRetentionGrid,
  },
  {
    id: 'dv-traffic-sources-breakdown',
    name: { zh: '流量来源构成', en: 'Traffic Sources Breakdown' },
    description: {
      zh: '渠道行配进度条与环比徽标，指标切换改变数值口径',
      en: 'Channel rows with progress bars and period deltas that change with the metric',
    },
    category: 'data-view',
    tags: ['breakdown', 'progress', 'segments'],
    engines: ['radix', 'css'],
    deps: [],
    demo: TrafficSources,
  },
  {
    id: 'dv-geography-density-grid',
    name: { zh: '地域密度网格', en: 'Geography Density Grid' },
    description: {
      zh: '按密度指数着色的城市瓦片网格，附图例与单位切换',
      en: 'Metro tiles shaded by density index with a legend and a unit selector',
    },
    category: 'data-view',
    tags: ['geography', 'density', 'grid'],
    engines: ['radix', 'css'],
    deps: [],
    demo: GeographyDensity,
  },
  {
    id: 'dv-realtime-activity-feed',
    name: { zh: '实时活动流', en: 'Real-Time Activity Feed' },
    description: {
      zh: '定时器推送新事件并用 AnimatePresence 做进出场插值，可暂停',
      en: 'A timer pushes new events animated with AnimatePresence, and can be paused',
    },
    category: 'data-view',
    tags: ['realtime', 'feed', 'interval'],
    engines: ['motion', 'radix'],
    deps: ['motion'],
    demo: RealtimeActivityFeed,
  },
  {
    id: 'dv-top-content-table',
    name: { zh: '内容排行表格', en: 'Top Content Table' },
    description: {
      zh: '可排序分页的数据表，列头点击切换排序并联动分页与筛选标签',
      en: 'A sortable, paginated data table whose header toggles order and drives paging and tabs',
    },
    category: 'data-view',
    tags: ['table', 'sort', 'pagination'],
    engines: ['radix'],
    deps: [],
    demo: TopContentTable,
  },
  {
    id: 'dv-saved-report-grid',
    name: { zh: '已存报表卡片', en: 'Saved Report Card Grid' },
    description: {
      zh: '报表卡片配星标开关、协作者头像与删除确认对话框',
      en: 'Report cards with star toggles, collaborator avatars and a delete confirmation dialog',
    },
    category: 'data-view',
    tags: ['cards', 'grid', 'confirm'],
    engines: ['radix'],
    deps: [],
    demo: SavedReportGrid,
  },
  {
    id: 'dv-date-range-compare',
    name: { zh: '日期区间与对比', en: 'Date Range Picker And Compare' },
    description: {
      zh: '浮层日历选择起止区间，勾选后与上一周期对齐对比',
      en: 'A popover calendar picks a start and end, then aligns the previous period for comparison',
    },
    category: 'data-view',
    tags: ['date-range', 'compare', 'popover'],
    engines: ['radix'],
    deps: [],
    demo: DateRangeCompare,
  },
  {
    id: 'dv-segment-builder',
    name: { zh: '分群条件构建器', en: 'Segment Builder' },
    description: {
      zh: '可增删的条件行与 AND/OR 逻辑切换，实时估算人群规模',
      en: 'Add and remove condition rows, flip AND/OR, and estimate the audience live',
    },
    category: 'data-view',
    tags: ['builder', 'conditions', 'estimate'],
    engines: ['radix', 'css'],
    deps: [],
    demo: SegmentBuilder,
  },
  {
    id: 'dv-export-share-toolbar',
    name: { zh: '导出与分享工具条', en: 'Export And Share Toolbar' },
    description: {
      zh: '格式、访问范围与过滤开关组合出导出，异步骨架屏过渡到完成态',
      en: 'Format, access and filter switches drive an export that transitions from skeleton to done',
    },
    category: 'data-view',
    tags: ['export', 'share', 'states'],
    engines: ['radix'],
    deps: [],
    demo: ExportShareToolbar,
  },
  {
    id: 'dv-scheduled-report-list',
    name: { zh: '定时报表列表', en: 'Scheduled Report List' },
    description: {
      zh: '每行一个调度计划，含收件人头像、下次运行时间与启停开关',
      en: 'One row per schedule with recipient avatars, next run time and an enable switch',
    },
    category: 'data-view',
    tags: ['schedule', 'list', 'delivery'],
    engines: ['radix'],
    deps: [],
    demo: ScheduledReports,
  },
  {
    id: 'dv-anomaly-alert-list',
    name: { zh: '异常告警列表', en: 'Anomaly Alert List' },
    description: {
      zh: '按严重度分级的告警行，右侧抽屉承载分诊备注与阈值调节',
      en: 'Severity-ranked alert rows with a side sheet for triage notes and threshold tuning',
    },
    category: 'data-view',
    tags: ['alerts', 'anomaly', 'triage'],
    engines: ['radix'],
    deps: [],
    demo: AnomalyAlertList,
  },
]

export default entries
