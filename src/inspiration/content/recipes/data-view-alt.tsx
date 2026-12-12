import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import {
  Area,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sankey,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
  type SankeyNodeProps,
} from 'recharts'
import {
  ArrowDown,
  ArrowDownRight,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  BadgeAlert,
  Bell,
  CalendarClock,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Copy,
  Download,
  Ellipsis,
  Eye,
  FileSpreadsheet,
  Filter,
  Flame,
  Inbox,
  Layers,
  LifeBuoy,
  MapPin,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Route,
  Search,
  Send,
  Siren,
  SlidersHorizontal,
  Smartphone,
  Target,
  Trash,
  TrendingDown,
  TriangleAlert,
  Waypoints,
  X,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { useCopy, useInterval, useMediaQuery } from '@/lib/hooks'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Kbd,
  Progress,
  Segmented,
  Separator,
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
} from '@/components/ui/inputs'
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Timeline,
  type Column,
} from '@/components/ui/data'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/overlays'

const nf = new Intl.NumberFormat('en-US')
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
const usd2 = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const clockFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

const THEME_VARS = [
  '--atlas-primary',
  '--atlas-accent',
  '--atlas-fg',
  '--atlas-muted',
  '--atlas-subtle',
  '--atlas-border',
  '--atlas-border-strong',
  '--atlas-surface',
  '--atlas-success',
  '--atlas-warning',
  '--atlas-danger',
] as const

function readVar(name: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value === '' ? fallback : value
}

function useThemeColors(): Record<string, string> {
  const [colors, setColors] = useState<Record<string, string>>({})
  useEffect(() => {
    const root = document.documentElement
    const read = (): void => {
      const next: Record<string, string> = {}
      for (const name of THEME_VARS) next[name] = readVar(name, `var(${name})`)
      setColors(next)
    }
    read()
    const observer = new MutationObserver(read)
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'data-mode', 'data-theme'] })
    return () => observer.disconnect()
  }, [])
  return colors
}

function hue(colors: Record<string, string>, name: string): string {
  return colors[name] ?? `var(${name})`
}

function signed(value: number, digits = 1): string {
  return `${value >= 0 ? '+' : '-'}${Math.abs(value).toFixed(digits)}%`
}

function Delta({ value, digits = 1 }: { value: number; digits?: number }): ReactElement {
  const up = value >= 0
  return (
    <Badge tone={up ? 'success' : 'danger'} size="sm" className="tabular-nums">
      {up ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
      {signed(value, digits)}
    </Badge>
  )
}

function noise(seed: number): number {
  const raw = Math.sin(seed * 78.233) * 43758.5453
  return raw - Math.floor(raw)
}

function series(seed: number, base: number, spread: number, length = 20): number[] {
  let value = base
  const points: number[] = []
  for (let index = 0; index < length; index += 1) {
    value = Math.max(base * 0.55, value + (noise(seed + index * 1.7) - 0.46) * spread)
    points.push(Math.round(value * 100) / 100)
  }
  return points
}

function Sparkline({
  values,
  stroke,
  height = 26,
}: {
  values: number[]
  stroke: string
  height?: number
}): ReactElement {
  const width = 100
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min || 1
  const points = values
    .map((value, index) => {
      const x = values.length <= 1 ? width / 2 : (index / (values.length - 1)) * width
      const y = height - 2 - ((value - min) / span) * (height - 4)
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full"
      preserveAspectRatio="none"
      style={{ height }}
      aria-hidden
    >
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Ring({
  value,
  size,
  stroke,
  strokeTone,
}: {
  value: number
  size: number
  stroke: number
  strokeTone: string
}): ReactElement {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, value))
  const dash = (clamped / 100) * circumference
  return (
    <svg width={size} height={size} className="-rotate-90" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--atlas-surface-2)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={strokeTone}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${circumference - dash}`}
        className="transition-[stroke-dasharray] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
      />
    </svg>
  )
}

const LIVE_METRICS = [
  {
    id: 'sessions',
    label: 'Active sessions',
    base: 12840,
    spread: 620,
    unit: '',
    decimals: 0,
    target: 71,
    caption: 'of 18,000 peak seats',
    stroke: 'var(--atlas-primary)',
    invert: false,
  },
  {
    id: 'orders',
    label: 'Orders per minute',
    base: 148,
    spread: 9,
    unit: '',
    decimals: 0,
    target: 62,
    caption: 'of 240 node capacity',
    stroke: 'var(--atlas-accent)',
    invert: false,
  },
  {
    id: 'success',
    label: 'Checkout success',
    base: 96.4,
    spread: 0.9,
    unit: '%',
    decimals: 1,
    target: 88,
    caption: 'against a 95% SLO',
    stroke: 'var(--atlas-success)',
    invert: false,
  },
  {
    id: 'latency',
    label: 'p95 API latency',
    base: 214,
    spread: 16,
    unit: ' ms',
    decimals: 0,
    target: 63,
    caption: 'of a 340 ms budget',
    stroke: 'var(--atlas-warning)',
    invert: true,
  },
]

function LiveMetricsStrip() {
  const [histories, setHistories] = useState<Record<string, number[]>>(() => ({
    sessions: series(11, 12840, 620),
    orders: series(29, 148, 9),
    success: series(47, 96.4, 0.9),
    latency: series(63, 214, 16),
  }))
  const [paused, setPaused] = useState(false)
  const [stream, setStream] = useState('all')
  const [stamp, setStamp] = useState(() => clockFormat.format(new Date()))

  const tick = useCallback(() => {
    setHistories((prev) => {
      const next: Record<string, number[]> = {}
      for (const metric of LIVE_METRICS) {
        const points = prev[metric.id] ?? []
        const last = points[points.length - 1] ?? metric.base
        const drifted = Math.max(metric.base * 0.6, last + (Math.random() - 0.47) * metric.spread)
        next[metric.id] = [...points.slice(-27), Math.round(drifted * 100) / 100]
      }
      return next
    })
    setStamp(clockFormat.format(new Date()))
  }, [])

  useInterval(tick, paused ? null : 2400)

  const visible = stream === 'all' ? LIVE_METRICS : LIVE_METRICS.filter((metric) => metric.id !== 'latency')

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 p-4 pb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CardTitle className="text-sm">Live operations</CardTitle>
              <Badge tone={paused ? 'neutral' : 'success'} size="sm">
                <span
                  className={cn(
                    'size-1.5 rounded-full',
                    paused ? 'bg-subtle' : 'animate-[atlas-pulse_1.6s_ease-in-out_infinite] bg-success',
                  )}
                />
                {paused ? 'Paused' : 'Streaming'}
              </Badge>
            </div>
            <CardDescription className="mt-1 text-xs">
              Rolling 60-second windows from edge-eu-1 · {stream === 'all' ? '4 pipelines' : '3 pipelines'}
            </CardDescription>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon-sm" variant="outline" aria-label="Choose pipelines">
                  <Filter className="size-4" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Pipelines</DropdownMenuLabel>
                {[
                  { value: 'all', label: 'All pipelines' },
                  { value: 'checkout', label: 'Checkout only' },
                  { value: 'platform', label: 'Platform only' },
                ].map((option) => (
                  <DropdownMenuItem key={option.value} onSelect={() => setStream(option.value)}>
                    {stream === option.value ? (
                      <Check className="size-4 text-primary" aria-hidden />
                    ) : (
                      <span className="size-4" />
                    )}
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon-sm"
                  variant={paused ? 'secondary' : 'ghost'}
                  aria-label={paused ? 'Resume the stream' : 'Pause the stream'}
                  onClick={() => setPaused((value) => !value)}
                >
                  {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{paused ? 'Resume updates' : 'Pause updates'}</TooltipContent>
            </Tooltip>
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-0">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {visible.map((metric) => {
              const points = histories[metric.id] ?? []
              const latest = points[points.length - 1] ?? metric.base
              const first = points[0] ?? metric.base
              const change = ((latest - first) / first) * 100
              const good = metric.invert ? change <= 0 : change >= 0
              return (
                <div key={metric.id} className="flex flex-col gap-1.5 rounded-md border border-line bg-surface-2/40 p-2.5">
                  <span className="truncate text-[10px] font-medium tracking-[0.12em] text-subtle uppercase">
                    {metric.label}
                  </span>
                  <div className="flex items-baseline justify-between gap-1.5">
                    <span className="font-display text-lg leading-none font-semibold text-fg tabular-nums">
                      {latest.toFixed(metric.decimals)}
                      <span className="text-[11px] font-normal text-subtle">{metric.unit}</span>
                    </span>
                    <Badge tone={good ? 'success' : 'danger'} size="sm" className="tabular-nums">
                      {signed(change)}
                    </Badge>
                  </div>
                  <Sparkline values={points} stroke={metric.stroke} height={22} />
                  <div className="flex items-center gap-1.5">
                    <Progress value={metric.target} tone={good ? 'primary' : 'warning'} className="h-1" />
                    <span className="shrink-0 font-mono text-[10px] text-subtle tabular-nums">{metric.target}%</span>
                  </div>
                  <span className="truncate text-[10px] text-subtle">{metric.caption}</span>
                </div>
              )
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-[11px] text-subtle">
            <span className="flex items-center gap-1.5">
              <RefreshCw className="size-3" aria-hidden />
              Refreshed {stamp} · every 2.4s
            </span>
            <span className="flex items-center gap-1.5">
              Ingest lag 1.8s <Kbd>S</Kbd> to snapshot
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

type RevenuePeriod = 'q3' | 'h1' | 'fy25'

const PERIOD_OPTIONS: { value: RevenuePeriod; label: string }[] = [
  { value: 'q3', label: 'Q3 26' },
  { value: 'h1', label: 'H1 26' },
  { value: 'fy25', label: 'FY25' },
]

interface RevenueLine {
  id: string
  name: string
  note: string
  current: Record<RevenuePeriod, number>
  prior: Record<RevenuePeriod, number>
  trend: number[]
}

const REVENUE_LINES: RevenueLine[] = [
  {
    id: 'platform',
    name: 'Platform subscription',
    note: 'Seats multiplied by plan mix',
    current: { q3: 486200, h1: 1398400, fy25: 2610800 },
    prior: { q3: 452700, h1: 1312600, fy25: 2419400 },
    trend: series(5, 486, 22, 6),
  },
  {
    id: 'usage',
    name: 'Usage and overage',
    note: 'Warehouse scans above 40M rows',
    current: { q3: 118400, h1: 322900, fy25: 604100 },
    prior: { q3: 102600, h1: 296400, fy25: 548700 },
    trend: series(13, 118, 9, 6),
  },
  {
    id: 'services',
    name: 'Implementation services',
    note: 'Billed hours from the delivery team',
    current: { q3: 64200, h1: 171300, fy25: 402800 },
    prior: { q3: 88400, h1: 214900, fy25: 466200 },
    trend: series(23, 64, 8, 6),
  },
  {
    id: 'addons',
    name: 'Compliance add-ons',
    note: 'SOC 2 and data residency packs',
    current: { q3: 41700, h1: 118800, fy25: 216400 },
    prior: { q3: 33100, h1: 92400, fy25: 174900 },
    trend: series(31, 41, 4, 6),
  },
  {
    id: 'marketplace',
    name: 'Marketplace take rate',
    note: '18% of partner connector revenue',
    current: { q3: 28900, h1: 79400, fy25: 148900 },
    prior: { q3: 24100, h1: 68100, fy25: 129500 },
    trend: series(41, 29, 3, 6),
  },
]

const PERIOD_LABEL: Record<RevenuePeriod, string> = {
  q3: 'Jul – Sep 2026',
  h1: 'Jan – Jun 2026',
  fy25: 'Jan – Dec 2025',
}

function RevenueBreakdown() {
  const [period, setPeriod] = useState<RevenuePeriod>('q3')
  const [basis, setBasis] = useState<'gross' | 'net'>('gross')
  const factor = basis === 'net' ? 0.815 : 1

  const totals = useMemo(() => {
    const current = REVENUE_LINES.reduce((sum, line) => sum + line.current[period] * factor, 0)
    const prior = REVENUE_LINES.reduce((sum, line) => sum + line.prior[period] * factor, 0)
    return { current, prior, change: ((current - prior) / prior) * 100 }
  }, [period, factor])

  const columns: Column<RevenueLine>[] = [
    {
      key: 'line',
      header: 'Revenue line',
      render: (line) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-fg">{line.name}</p>
          <p className="truncate text-[11px] text-subtle">{line.note}</p>
        </div>
      ),
    },
    {
      key: 'current',
      header: 'Current',
      align: 'right',
      render: (line) => (
        <span className="text-[13px] font-medium text-fg tabular-nums">
          {usd.format(Math.round(line.current[period] * factor))}
        </span>
      ),
    },
    {
      key: 'prior',
      header: 'Prior year',
      align: 'right',
      className: 'hidden sm:table-cell',
      render: (line) => (
        <span className="text-[13px] text-muted tabular-nums">
          {usd.format(Math.round(line.prior[period] * factor))}
        </span>
      ),
    },
    {
      key: 'change',
      header: 'Change',
      align: 'right',
      render: (line) => {
        const current = line.current[period] * factor
        const prior = line.prior[period] * factor
        return <Delta value={((current - prior) / prior) * 100} />
      },
    },
    {
      key: 'trend',
      header: '6m',
      align: 'right',
      className: 'hidden md:table-cell',
      render: (line) => (
        <div className="ml-auto w-20">
          <Sparkline values={line.trend} stroke="var(--atlas-primary)" height={20} />
        </div>
      ),
    },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">Revenue breakdown</CardTitle>
              <CardDescription className="mt-1 text-xs">
                {PERIOD_LABEL[period]} against the same window a year earlier.
              </CardDescription>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <Segmented size="sm" value={period} onChange={setPeriod} options={PERIOD_OPTIONS} />
              <Segmented
                size="sm"
                value={basis}
                onChange={setBasis}
                options={[
                  { value: 'gross', label: 'Gross' },
                  { value: 'net', label: 'Net' },
                ]}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <DataTable columns={columns} rows={REVENUE_LINES} />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-2/40 px-3 py-2">
            <span className="text-[12px] font-medium text-muted">Recognised revenue</span>
            <span className="flex items-center gap-2">
              <span className="font-display text-base font-semibold text-fg tabular-nums">
                {usd.format(Math.round(totals.current))}
              </span>
              <Delta value={totals.change} />
            </span>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-subtle">
            <FileSpreadsheet className="size-3.5" aria-hidden />
            Net of {usd.format(Math.round(totals.current * 0.185))} in credits, refunds and partner payouts
          </p>
        </CardContent>

        <CardFooter className="justify-between p-3">
          <Accordion type="single" collapsible className="min-w-0 flex-1">
            <AccordionItem value="method" className="border-0">
              <AccordionTrigger className="py-0 text-[12px] text-muted">Recognition policy</AccordionTrigger>
              <AccordionContent className="pb-0 text-[12px]">
                Subscriptions are recognised ratably from the invoice date, services on delivery. Credits issued
                more than 90 days back are restated into the prior period.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <Button size="xs" variant="outline">
            <Download className="size-3.5" aria-hidden />
            Export
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

type TrafficMetric = 'visitors' | 'pageviews'

interface TrafficSource {
  id: string
  name: string
  channel: 'Organic' | 'Paid' | 'Direct' | 'Referral' | 'Lifecycle'
  visitors: number
  pageviews: number
  bounce: number
  delta: number
  trend: number[]
}

const TRAFFIC_SOURCES: TrafficSource[] = [
  {
    id: 'organic',
    name: 'Organic search',
    channel: 'Organic',
    visitors: 184920,
    pageviews: 612480,
    bounce: 0.38,
    delta: 6.4,
    trend: series(3, 184, 9),
  },
  {
    id: 'direct',
    name: 'Direct and bookmarks',
    channel: 'Direct',
    visitors: 96340,
    pageviews: 284120,
    bounce: 0.29,
    delta: 2.1,
    trend: series(9, 96, 5),
  },
  {
    id: 'paid',
    name: 'Paid search',
    channel: 'Paid',
    visitors: 74180,
    pageviews: 198640,
    bounce: 0.47,
    delta: -4.8,
    trend: series(15, 74, 6),
  },
  {
    id: 'referral',
    name: 'Partner referrals',
    channel: 'Referral',
    visitors: 41260,
    pageviews: 138920,
    bounce: 0.31,
    delta: 11.7,
    trend: series(21, 41, 4),
  },
  {
    id: 'social',
    name: 'Social and community',
    channel: 'Referral',
    visitors: 29840,
    pageviews: 96200,
    bounce: 0.54,
    delta: 3.6,
    trend: series(27, 29, 3),
  },
  {
    id: 'lifecycle',
    name: 'Lifecycle email',
    channel: 'Lifecycle',
    visitors: 24610,
    pageviews: 141380,
    bounce: 0.19,
    delta: 8.9,
    trend: series(33, 24, 3),
  },
  {
    id: 'display',
    name: 'Display retargeting',
    channel: 'Paid',
    visitors: 12740,
    pageviews: 34810,
    bounce: 0.63,
    delta: -9.2,
    trend: series(39, 12, 2),
  },
]

const TOTAL_VISITORS = TRAFFIC_SOURCES.reduce((sum, source) => sum + source.visitors, 0)

function TrafficSourceTable() {
  const [metric, setMetric] = useState<TrafficMetric>('visitors')
  const [query, setQuery] = useState('')
  const [channel, setChannel] = useState('all')

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return TRAFFIC_SOURCES.filter((source) => {
      const matchesName = needle === '' || source.name.toLowerCase().includes(needle)
      const matchesChannel = channel === 'all' || source.channel === channel
      return matchesName && matchesChannel
    }).sort((a, b) => b[metric] - a[metric])
  }, [metric, query, channel])

  const columns: Column<TrafficSource>[] = [
    {
      key: 'source',
      header: 'Source',
      render: (source) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-fg">{source.name}</p>
          <div className="mt-0.5 flex items-center gap-1.5">
            <Badge tone={source.channel === 'Paid' ? 'warning' : 'neutral'} size="sm">
              {source.channel}
            </Badge>
            <span className="truncate font-mono text-[10px] text-subtle">{source.id}.atlas.dev</span>
          </div>
        </div>
      ),
    },
    {
      key: 'trend',
      header: '14d',
      className: 'hidden sm:table-cell',
      render: (source) => (
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="w-20 cursor-default">
              <Sparkline values={source.trend} stroke="var(--atlas-accent)" height={20} />
            </div>
          </TooltipTrigger>
          <TooltipContent>
            Last 14 days: {nf.format(Math.round(source.trend[0]))} to{' '}
            {nf.format(Math.round(source.trend[source.trend.length - 1]))} visitors
          </TooltipContent>
        </Tooltip>
      ),
    },
    {
      key: 'metric',
      header: metric === 'visitors' ? 'Visitors' : 'Pageviews',
      align: 'right',
      render: (source) => (
        <span className="text-[13px] font-medium text-fg tabular-nums">
          {metric === 'visitors' ? nf.format(source.visitors) : nf.format(source.pageviews)}
        </span>
      ),
    },
    {
      key: 'share',
      header: 'Share',
      className: 'hidden md:table-cell',
      render: (source) => {
        const share = (source.visitors / TOTAL_VISITORS) * 100
        return (
          <div className="flex items-center gap-2">
            <Progress value={share * 1.6} className="h-1" />
            <span className="w-9 shrink-0 text-right font-mono text-[10px] text-subtle tabular-nums">
              {share.toFixed(1)}%
            </span>
          </div>
        )
      },
    },
    {
      key: 'bounce',
      header: 'Bounce',
      align: 'right',
      className: 'hidden lg:table-cell',
      render: (source) => (
        <span className="text-[12px] text-muted tabular-nums">{(source.bounce * 100).toFixed(0)}%</span>
      ),
    },
    {
      key: 'delta',
      header: 'Δ 30d',
      align: 'right',
      render: (source) => <Delta value={source.delta} />,
    },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">Acquisition channels</CardTitle>
              <CardDescription className="mt-1 text-xs">
                {nf.format(TOTAL_VISITORS)} unique visitors across {TRAFFIC_SOURCES.length} source groups.
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={metric}
              onChange={setMetric}
              options={[
                { value: 'visitors', label: 'Visitors' },
                { value: 'pageviews', label: 'Pageviews' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 p-4 pt-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-40 flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
                aria-hidden
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search sources"
                aria-label="Search traffic sources"
                className="h-8 pl-8 text-[13px]"
              />
            </div>
            <Select
              size="sm"
              className="w-36"
              value={channel}
              onValueChange={setChannel}
              options={[
                { value: 'all', label: 'All channels' },
                { value: 'Organic', label: 'Organic' },
                { value: 'Paid', label: 'Paid' },
                { value: 'Direct', label: 'Direct' },
                { value: 'Referral', label: 'Referral' },
                { value: 'Lifecycle', label: 'Lifecycle' },
              ]}
            />
          </div>

          <DataTable
            columns={columns}
            rows={rows}
            empty={
              <EmptyState
                className="py-8"
                icon={<Search className="size-5" aria-hidden />}
                title="No sources match"
                description="Try another channel or clear the search."
              />
            }
          />

          <p className="flex items-start gap-1.5 text-[11px] text-subtle">
            <BadgeAlert className="mt-0.5 size-3 shrink-0 text-warning" aria-hidden />
            Paid search efficiency fell 4.8% after the iOS 26 release, and bounce now sits 9 points above plan.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

interface FunnelStage {
  id: string
  name: string
  count: number
  median: string
  reason: string
}

const FUNNEL_BASE: FunnelStage[] = [
  {
    id: 'visit',
    name: 'Landing sessions',
    count: 184260,
    median: '1m 48s',
    reason: 'Bot filtering and paid social bounces',
  },
  {
    id: 'pricing',
    name: 'Viewed pricing',
    count: 62380,
    median: '42s',
    reason: 'Price shock on the Scale tier',
  },
  {
    id: 'signup',
    name: 'Created workspace',
    count: 18420,
    median: '3m 12s',
    reason: 'Email verification friction',
  },
  {
    id: 'activate',
    name: 'Connected a data source',
    count: 11264,
    median: '1h 05m',
    reason: 'Connector setup timeout',
  },
  {
    id: 'upgrade',
    name: 'Started a paid plan',
    count: 3168,
    median: '2d 4h',
    reason: 'Seat budget needs procurement',
  },
]

type FunnelDevice = 'all' | 'desktop' | 'mobile'

const DEVICE_FACTOR: Record<FunnelDevice, number> = { all: 1, desktop: 0.61, mobile: 0.39 }

function ConversionFunnel() {
  const [device, setDevice] = useState<FunnelDevice>('all')
  const [selected, setSelected] = useState(2)
  const factor = DEVICE_FACTOR[device]

  const stages = useMemo(
    () => FUNNEL_BASE.map((stage) => ({ ...stage, count: Math.round(stage.count * factor) })),
    [factor],
  )

  const top = stages[0].count
  const active = stages[selected]
  const entry = stages[Math.max(0, selected - 1)]
  const next = stages[Math.min(stages.length - 1, selected + 1)]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 p-4 pb-3">
          <div className="min-w-0">
            <CardTitle className="text-sm">Signup funnel</CardTitle>
            <CardDescription className="mt-1 text-xs">
              First 30 days of the trial journey · {device === 'all' ? 'all devices' : device}
            </CardDescription>
          </div>
          <Segmented
            size="sm"
            value={device}
            onChange={setDevice}
            options={[
              { value: 'all', label: 'All' },
              { value: 'desktop', label: 'Desktop' },
              { value: 'mobile', label: 'Mobile' },
            ]}
          />
        </CardHeader>

        <CardContent className="space-y-2.5 p-4 pt-0">
          <ul className="space-y-1.5">
            {stages.map((stage, index) => {
              const share = (stage.count / top) * 100
              const previous = index === 0 ? null : stages[index - 1]
              const drop = previous === null ? 0 : previous.count - stage.count
              const dropRate = previous === null || previous.count === 0 ? 0 : (drop / previous.count) * 100
              const isActive = index === selected
              return (
                <li key={stage.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(index)}
                    className={cn(
                      'w-full cursor-pointer rounded-md border p-2 text-left transition-[border-color,background-color] duration-200',
                      isActive
                        ? 'border-primary bg-primary-soft/40'
                        : 'border-line bg-surface-2/30 hover:border-line-strong',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12px] font-medium text-fg">{stage.name}</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="font-mono text-[11px] text-fg tabular-nums">{nf.format(stage.count)}</span>
                        <Badge tone="neutral" size="sm" className="tabular-nums">
                          {share.toFixed(1)}%
                        </Badge>
                      </span>
                    </div>
                    <Progress value={share} tone={isActive ? 'primary' : 'accent'} className="mt-1.5 h-1.5" />
                    {previous !== null ? (
                      <div className="mt-1.5 flex items-center gap-2">
                        <Badge tone={dropRate > 55 ? 'danger' : 'warning'} size="sm" className="tabular-nums">
                          <TrendingDown className="size-3" aria-hidden />−{nf.format(drop)}
                        </Badge>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="cursor-help truncate text-[11px] text-subtle underline decoration-dotted underline-offset-2">
                              {dropRate.toFixed(0)}% drop-off · {stage.reason}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>
                            Biggest single reason: {stage.reason}. Median time in stage {stage.median}.
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    ) : (
                      <p className="mt-1.5 text-[11px] text-subtle">Entry step · median session {stage.median}</p>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>

          <Separator />

          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-md border border-line p-2">
              <p className="text-[10px] tracking-[0.12em] text-subtle uppercase">Step conversion</p>
              <p className="mt-1 font-display text-base font-semibold text-fg tabular-nums">
                {((active.count / entry.count) * 100).toFixed(1)}%
              </p>
            </div>
            <div className="rounded-md border border-line p-2">
              <p className="text-[10px] tracking-[0.12em] text-subtle uppercase">Median time</p>
              <p className="mt-1 font-display text-base font-semibold text-fg tabular-nums">{active.median}</p>
            </div>
            <div className="rounded-md border border-line p-2">
              <p className="text-[10px] tracking-[0.12em] text-subtle uppercase">At risk next step</p>
              <p className="mt-1 font-display text-base font-semibold text-danger tabular-nums">
                −{nf.format(Math.round(next.count * 0.34))}
              </p>
            </div>
          </div>

          <Alert tone="warning" icon={<Flame className="mt-0.5 size-4 text-warning" />}>
            <span className="text-[12px]">
              <span className="font-medium text-fg">{active.name}</span> loses more users than any other step on{' '}
              {device === 'mobile' ? 'mobile' : 'this device'}. Fixing the verification copy is worth roughly{' '}
              {nf.format(Math.round(active.count * 0.18))} extra trials a month.
            </span>
          </Alert>
        </CardContent>

        <CardFooter className="justify-between p-3">
          <span className="text-[11px] text-subtle">Attribution: 30-day, first touch</span>
          <Button size="xs" variant="outline">
            <Route className="size-3.5" aria-hidden />
            Open explorer
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

type ChurnWindow = '30d' | '90d' | '12m'

interface RetentionSet {
  gross: number
  priorGross: number
  contraction: number
  churned: number
  expansion: number
  net: number
  grr: number
}

const RETENTION_BY_WINDOW: Record<ChurnWindow, RetentionSet> = {
  '30d': {
    gross: 1.84,
    priorGross: 2.12,
    contraction: 18400,
    churned: 46200,
    expansion: 84100,
    net: 112.6,
    grr: 91.3,
  },
  '90d': {
    gross: 2.08,
    priorGross: 2.44,
    contraction: 51900,
    churned: 128400,
    expansion: 226800,
    net: 114.2,
    grr: 90.1,
  },
  '12m': {
    gross: 2.41,
    priorGross: 2.96,
    contraction: 214600,
    churned: 508900,
    expansion: 918400,
    net: 118.9,
    grr: 88.7,
  },
}

function ChurnRetentionPair() {
  const [range, setRange] = useState<ChurnWindow>('90d')
  const [cohortBasis, setCohortBasis] = useState(true)
  const data = RETENTION_BY_WINDOW[range]
  const adjustment = cohortBasis ? 1 : 0.86

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="font-display text-sm font-semibold text-fg">Revenue retention</h3>
          <Badge tone={data.net >= 118 ? 'success' : data.net >= 113 ? 'primary' : 'neutral'} size="sm">
            {data.net >= 118 ? 'Ahead of plan' : 'Within plan'}
          </Badge>
        </div>
        <Segmented
          size="sm"
          value={range}
          onChange={setRange}
          options={[
            { value: '30d', label: '30d' },
            { value: '90d', label: '90d' },
            { value: '12m', label: '12m' },
          ]}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardHeader className="p-4 pb-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <CardTitle className="text-[13px] text-muted">Gross revenue churn</CardTitle>
                <CardDescription className="mt-0.5 text-[11px]">
                  {cohortBasis ? 'Cohort basis' : 'Ledger basis'} · budget 5.0%
                </CardDescription>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="What is gross revenue churn"
                    className="cursor-help text-subtle transition-colors hover:text-primary"
                  >
                    <CircleAlert className="size-3.5" aria-hidden />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  Contraction plus full logo churn, as a share of opening MRR.
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 p-4 pt-0">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <Ring value={(data.gross / 5) * 100} size={76} stroke={8} strokeTone="var(--atlas-danger)" />
                <span className="absolute inset-0 flex items-center justify-center font-display text-base font-semibold text-fg tabular-nums">
                  {data.gross.toFixed(2)}%
                </span>
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="truncate text-muted">Contraction</span>
                  <span className="font-mono text-fg tabular-nums">
                    −{usd.format(Math.round(data.contraction * adjustment))}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="truncate text-muted">Churned logos</span>
                  <span className="font-mono text-fg tabular-nums">
                    −{usd.format(Math.round(data.churned * adjustment))}
                  </span>
                </div>
                <Delta value={((data.gross - data.priorGross) / data.priorGross) * 100} digits={2} />
              </div>
            </div>
            <Progress value={(data.gross / 5) * 100} tone={data.gross > 2.5 ? 'danger' : 'warning'} className="h-1.5" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <CardTitle className="text-[13px] text-muted">Net revenue retention</CardTitle>
                <CardDescription className="mt-0.5 text-[11px]">
                  Expansion offsets every lost dollar · target 115%
                </CardDescription>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="What is net revenue retention"
                    className="cursor-help text-subtle transition-colors hover:text-primary"
                  >
                    <CircleAlert className="size-3.5" aria-hidden />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Opening MRR plus expansion and churn, over opening MRR.</TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 p-4 pt-0">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <Ring value={data.grr} size={76} stroke={8} strokeTone="var(--atlas-primary)" />
                <span className="absolute inset-0 flex items-center justify-center font-display text-base font-semibold text-fg tabular-nums">
                  {data.net.toFixed(1)}%
                </span>
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="truncate text-muted">Expansion</span>
                  <span className="font-mono text-success tabular-nums">
                    +{usd.format(Math.round(data.expansion))}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="truncate text-muted">Gross retention</span>
                  <span className="font-mono text-fg tabular-nums">{data.grr.toFixed(1)}%</span>
                </div>
                <Delta value={((data.net - 115) / 115) * 100} />
              </div>
            </div>
            <Progress value={data.grr} tone="primary" className="h-1.5" />
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-[11px] text-subtle">
        <SwitchField
          label="Cohort basis"
          description="Align expansion and churn to the same signup cohort"
          checked={cohortBasis}
          onCheckedChange={setCohortBasis}
          className="w-full max-w-sm py-0"
        />
        <span className="flex items-center gap-1.5">
          <Layers className="size-3.5" aria-hidden />
          {cohortBasis ? 'Cohort aligned' : 'Ledger aligned'}
        </span>
      </div>
    </div>
  )
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const HOURS = ['08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20']

const HEAT_GRID = { gridTemplateColumns: `repeat(${HOURS.length}, minmax(0, 1fr))` }

type HeatMetric = 'tickets' | 'csat' | 'breach'

interface HeatCell {
  day: string
  hour: string
  tickets: number
  csat: number
  breach: number
}

function volume(day: number, hour: number, team: number): number {
  const weekend = day > 4 ? 0.24 : 1
  const shape =
    hour <= 9
      ? 0.42
      : hour <= 11
        ? 0.94
        : hour === 12
          ? 0.58
          : hour <= 16
            ? 1
            : hour <= 18
              ? 0.66
              : 0.3
  const jitter = 0.62 + noise(day * 13.7 + hour * 3.1 + team * 7.3) * 0.62
  return Math.max(2, Math.round(198 * weekend * shape * jitter))
}

function SupportHeatmap() {
  const [metric, setMetric] = useState<HeatMetric>('tickets')
  const [team, setTeam] = useState('tier1-eu')
  const teamIndex = team === 'tier1-eu' ? 0 : team === 'tier1-na' ? 1 : 2

  const grid = useMemo<HeatCell[][]>(
    () =>
      WEEKDAYS.map((day, dayIndex) =>
        HOURS.map((hour) => {
          const tickets = volume(dayIndex, Number(hour), teamIndex)
          const csat = 4.9 - (tickets / 198) * 1.4 - noise(dayIndex * 5 + Number(hour)) * 0.2
          const breach = (tickets / 198) * 16 + noise(dayIndex + Number(hour) * 2) * 6
          return { day, hour, tickets, csat, breach }
        }),
      ),
    [teamIndex],
  )

  const token = metric === 'csat' ? '--atlas-success' : metric === 'breach' ? '--atlas-danger' : '--atlas-primary'

  const peak = useMemo(() => {
    let best = { day: 'Mon', hour: '08', tickets: 0, score: Number.NEGATIVE_INFINITY }
    for (const row of grid) {
      for (const cell of row) {
        const score = metric === 'csat' ? -cell.csat : metric === 'breach' ? cell.breach : cell.tickets
        if (score > best.score) best = { day: cell.day, hour: cell.hour, tickets: cell.tickets, score }
      }
    }
    return best
  }, [grid, metric])

  const weeklyTotal = useMemo(
    () => grid.reduce((sum, row) => sum + row.reduce((inner, cell) => inner + cell.tickets, 0), 0),
    [grid],
  )

  const cellStyle = (cell: HeatCell): React.CSSProperties => {
    const raw = metric === 'tickets' ? cell.tickets : metric === 'csat' ? cell.csat : cell.breach
    const intensity = metric === 'csat' ? (raw - 3.4) / 1.5 : raw / (metric === 'tickets' ? 200 : 20)
    const pct = Math.round(Math.max(0.08, Math.min(1, intensity)) * 88)
    return { backgroundColor: `color-mix(in oklab, var(${token}) ${pct}%, var(--atlas-surface-2))` }
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">Support load</CardTitle>
              <CardDescription className="mt-1 text-xs">
                Tickets by weekday and hour, UTC · {nf.format(weeklyTotal)} this week
              </CardDescription>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <Segmented
                size="sm"
                value={metric}
                onChange={setMetric}
                options={[
                  { value: 'tickets', label: 'Tickets' },
                  { value: 'csat', label: 'CSAT' },
                  { value: 'breach', label: 'SLA' },
                ]}
              />
              <Select
                size="sm"
                className="w-36"
                value={team}
                onValueChange={setTeam}
                options={[
                  { value: 'tier1-eu', label: 'Tier 1 · Europe' },
                  { value: 'tier1-na', label: 'Tier 1 · Americas' },
                  { value: 'tier2', label: 'Tier 2 · Escalations' },
                ]}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="grid gap-3 sm:grid-cols-[auto,1fr]">
            <div className="grid grid-cols-[1.75rem,1fr] items-center gap-x-2 gap-y-1">
              <span />
              <div className="grid gap-[3px] text-center text-[9px] text-subtle" style={HEAT_GRID}>
                {HOURS.map((hour) => (
                  <span key={hour}>{hour}</span>
                ))}
              </div>
              {WEEKDAYS.map((day, dayIndex) => (
                <div key={day} className="contents">
                  <span className="text-[10px] text-subtle">{day}</span>
                  <div className="grid gap-[3px]" style={HEAT_GRID}>
                    {grid[dayIndex].map((cell) => (
                      <Tooltip key={`${day}-${cell.hour}`}>
                        <TooltipTrigger asChild>
                          <div
                            style={cellStyle(cell)}
                            className={cn(
                              'h-5 rounded-[3px] border transition-transform duration-150 hover:scale-110',
                              day === peak.day && cell.hour === peak.hour ? 'border-fg' : 'border-line/70',
                            )}
                          />
                        </TooltipTrigger>
                        <TooltipContent>
                          {day} {cell.hour}:00 · {nf.format(cell.tickets)} tickets · CSAT {cell.csat.toFixed(1)} ·{' '}
                          {cell.breach.toFixed(1)}% SLA breach
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col justify-between gap-2">
              <div className="rounded-md border border-line bg-surface-2/40 p-2.5">
                <p className="flex items-center gap-1.5 text-[10px] tracking-[0.12em] text-subtle uppercase">
                  <Flame className="size-3" aria-hidden />
                  Peak window
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-fg">
                  {peak.day} {peak.hour}:00 – {String(Number(peak.hour) + 1).padStart(2, '0')}:00
                </p>
                <p className="mt-0.5 text-[11px] text-muted">{nf.format(peak.tickets)} tickets in the hour</p>
              </div>
              <div className="rounded-md border border-line bg-surface-2/40 p-2.5">
                <p className="text-[10px] tracking-[0.12em] text-subtle uppercase">Shift advice</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  Move two agents from Friday morning to{' '}
                  <span className="text-fg">
                    {peak.day} {peak.hour}:00
                  </span>
                  . Median first response would fall under four minutes.
                </p>
              </div>
            </div>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[10px] text-subtle">
              <span>Less</span>
              {[0.12, 0.3, 0.5, 0.7, 0.88].map((step) => (
                <span
                  key={step}
                  className="size-3 rounded-[3px] border border-line/70"
                  style={{
                    backgroundColor: `color-mix(in oklab, var(${token}) ${Math.round(step * 88)}%, var(--atlas-surface-2))`,
                  }}
                />
              ))}
              <span>More</span>
            </div>
            <span className="text-[11px] text-subtle">
              Median first response 6m 12s · SLA met 94.2%
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

type CampaignStatus = 'Live' | 'Learning' | 'Paused' | 'Ended'

interface Campaign {
  id: string
  name: string
  channel: string
  status: CampaignStatus
  spend: number
  impressions: number
  clicks: number
  conversions: number
  revenue: number
  trend: number[]
}

const CAMPAIGNS: Campaign[] = [
  { id: 'c1', name: 'Q4 Brand Lift · Video 15s', channel: 'YouTube', status: 'Live', spend: 48200, impressions: 2410000, clicks: 38420, conversions: 1840, revenue: 156800, trend: series(2, 4800, 320) },
  { id: 'c2', name: 'Retargeting · Cart Abandon 7d', channel: 'Meta', status: 'Live', spend: 31840, impressions: 918400, clicks: 46210, conversions: 2418, revenue: 189400, trend: series(6, 3180, 210) },
  { id: 'c3', name: 'Search · Non-brand Warehouse', channel: 'Google', status: 'Live', spend: 27460, impressions: 412800, clicks: 58920, conversions: 1622, revenue: 131200, trend: series(10, 2740, 190) },
  { id: 'c4', name: 'Developer Docs Sponsorships', channel: 'Sponsorships', status: 'Live', spend: 18900, impressions: 642000, clicks: 21480, conversions: 764, revenue: 68400, trend: series(14, 1890, 130) },
  { id: 'c5', name: 'Lookalike · Expansion 3%', channel: 'Meta', status: 'Learning', spend: 15620, impressions: 1240000, clicks: 18240, conversions: 486, revenue: 31200, trend: series(18, 1560, 140) },
  { id: 'c6', name: 'Field Guide · Content Syndication', channel: 'Taboola', status: 'Learning', spend: 9480, impressions: 1482000, clicks: 24760, conversions: 612, revenue: 42800, trend: series(22, 948, 90) },
  { id: 'c7', name: 'EU Warehouse Summit 2026', channel: 'Events', status: 'Paused', spend: 42000, impressions: 18400, clicks: 6420, conversions: 284, revenue: 74600, trend: series(26, 4200, 320) },
  { id: 'c8', name: 'Competitor Terms · Conquest', channel: 'Google', status: 'Paused', spend: 12840, impressions: 214600, clicks: 18420, conversions: 402, revenue: 24800, trend: series(30, 1280, 110) },
  { id: 'c9', name: 'Spring Promo 2026', channel: 'Email', status: 'Ended', spend: 6240, impressions: 284000, clicks: 24180, conversions: 1342, revenue: 88400, trend: series(34, 624, 60) },
  { id: 'c10', name: 'Podcast · Data Engineering Hour', channel: 'Podcast', status: 'Ended', spend: 9800, impressions: 62400, clicks: 8420, conversions: 318, revenue: 36200, trend: series(38, 980, 90) },
  { id: 'c11', name: 'Free Trial Upgrade Nurture', channel: 'Lifecycle', status: 'Live', spend: 4180, impressions: 92400, clicks: 18640, conversions: 962, revenue: 52800, trend: series(42, 418, 40) },
  { id: 'c12', name: 'APAC Localisation Test', channel: 'Google', status: 'Learning', spend: 7240, impressions: 486200, clicks: 42840, conversions: 524, revenue: 28400, trend: series(46, 724, 80) },
]

type SortKey = 'spend' | 'roas' | 'conversions' | 'revenue'

const STATUS_TONE: Record<CampaignStatus, 'success' | 'info' | 'warning' | 'neutral'> = {
  Live: 'success',
  Learning: 'info',
  Paused: 'warning',
  Ended: 'neutral',
}

function CampaignTable() {
  const [sortKey, setSortKey] = useState<SortKey>('revenue')
  const [asc, setAsc] = useState(false)
  const [page, setPage] = useState(0)
  const [model, setModel] = useState<'last-click' | 'data-driven'>('data-driven')
  const [selected, setSelected] = useState<string | null>(null)
  const [paused, setPaused] = useState<string[]>([])

  const adjusted = useMemo(
    () =>
      CAMPAIGNS.map((campaign) => {
        const assisted = campaign.channel !== 'Email' && campaign.channel !== 'Lifecycle'
        return {
          ...campaign,
          revenue: Math.round(campaign.revenue * (model === 'data-driven' && assisted ? 1.14 : 1)),
        }
      }),
    [model],
  )

  const roas = (campaign: Campaign): number => campaign.revenue / campaign.spend

  const sorted = useMemo(() => {
    const copy = [...adjusted]
    copy.sort((a, b) => (sortKey === 'roas' ? roas(a) - roas(b) : a[sortKey] - b[sortKey]))
    return asc ? copy : copy.reverse()
  }, [adjusted, sortKey, asc])

  const perPage = 6
  const pageCount = Math.max(1, Math.ceil(sorted.length / perPage))
  const rows = sorted.slice(page * perPage, page * perPage + perPage)

  const active = adjusted.find((campaign) => campaign.id === selected) ?? null

  const sortHeader = (key: SortKey, label: string): ReactElement => (
    <button
      type="button"
      onClick={() => {
        if (sortKey === key) {
          setAsc((value) => !value)
        } else {
          setSortKey(key)
          setAsc(key === 'spend')
        }
      }}
      className={cn(
        'inline-flex cursor-pointer items-center gap-1 transition-colors',
        sortKey === key ? 'text-fg' : 'hover:text-muted',
      )}
    >
      {label}
      {sortKey === key ? (
        asc ? (
          <ArrowUp className="size-3" aria-hidden />
        ) : (
          <ArrowDown className="size-3" aria-hidden />
        )
      ) : (
        <ArrowUpDown className="size-3 opacity-40" aria-hidden />
      )}
    </button>
  )

  const columns: Column<Campaign>[] = [
    {
      key: 'name',
      header: 'Campaign',
      render: (campaign) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-fg">{campaign.name}</p>
          <div className="mt-0.5 flex items-center gap-1.5">
            <Badge tone={STATUS_TONE[paused.includes(campaign.id) ? 'Paused' : campaign.status]} size="sm">
              {paused.includes(campaign.id) ? 'Paused' : campaign.status}
            </Badge>
            <span className="truncate text-[10px] text-subtle">{campaign.channel}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'spend',
      header: sortHeader('spend', 'Spend'),
      align: 'right',
      render: (campaign) => <span className="text-[13px] text-muted tabular-nums">{usd.format(campaign.spend)}</span>,
    },
    {
      key: 'conversions',
      header: sortHeader('conversions', 'Conv.'),
      align: 'right',
      className: 'hidden sm:table-cell',
      render: (campaign) => (
        <span className="text-[13px] text-fg tabular-nums">{nf.format(campaign.conversions)}</span>
      ),
    },
    {
      key: 'revenue',
      header: sortHeader('revenue', 'Revenue'),
      align: 'right',
      render: (campaign) => (
        <span className="text-[13px] font-medium text-fg tabular-nums">{usd.format(campaign.revenue)}</span>
      ),
    },
    {
      key: 'roas',
      header: sortHeader('roas', 'ROAS'),
      align: 'right',
      render: (campaign) => (
        <span
          className={cn(
            'text-[13px] font-medium tabular-nums',
            roas(campaign) >= 4 ? 'text-success' : roas(campaign) >= 2.5 ? 'text-fg' : 'text-warning',
          )}
        >
          {roas(campaign).toFixed(2)}×
        </span>
      ),
    },
    {
      key: 'trend',
      header: '7d',
      align: 'right',
      className: 'hidden lg:table-cell',
      render: (campaign) => (
        <div className="ml-auto w-16">
          <Sparkline values={campaign.trend} stroke="var(--atlas-accent)" height={20} />
        </div>
      ),
    },
  ]

  const totalSpend = adjusted.reduce((sum, campaign) => sum + campaign.spend, 0)
  const totalRevenue = adjusted.reduce((sum, campaign) => sum + campaign.revenue, 0)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">Campaign performance</CardTitle>
              <CardDescription className="mt-1 text-xs">
                {usd.format(totalSpend)} spent · {usd.format(totalRevenue)} returned ·{' '}
                {(totalRevenue / totalSpend).toFixed(2)}× blended ROAS
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={model}
              onChange={setModel}
              options={[
                { value: 'last-click', label: 'Last click' },
                { value: 'data-driven', label: 'Data-driven' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <DataTable columns={columns} rows={rows} onRowClick={(row) => setSelected(row.id)} />

          <Pagination page={page} pageCount={pageCount} onChange={setPage} />

          {active !== null ? (
            <div className="space-y-2 rounded-md border border-primary/40 bg-primary-soft/30 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-fg">{active.name}</p>
                  <p className="mt-0.5 text-[11px] text-subtle">
                    {active.channel} · {compact.format(active.impressions)} impressions ·{' '}
                    {nf.format(active.clicks)} clicks
                  </p>
                </div>
                <Badge tone="primary" size="sm">
                  {roas(active).toFixed(2)}× ROAS
                </Badge>
              </div>
              <Progress value={Math.min(100, (active.spend / 52000) * 100)} className="h-1.5" />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                <span>
                  {usd.format(active.spend)} of a {usd.format(52000)} monthly budget · CPA{' '}
                  {usd2.format(active.spend / active.conversions)}
                </span>
                <Button
                  size="xs"
                  variant={paused.includes(active.id) ? 'soft' : 'outline'}
                  onClick={() =>
                    setPaused((prev) =>
                      prev.includes(active.id) ? prev.filter((id) => id !== active.id) : [...prev, active.id],
                    )
                  }
                >
                  {paused.includes(active.id) ? (
                    <Play className="size-3.5" aria-hidden />
                  ) : (
                    <Pause className="size-3.5" aria-hidden />
                  )}
                  {paused.includes(active.id) ? 'Resume' : 'Pause'}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-center text-[11px] text-subtle">
              Select a row to inspect pacing and pause delivery.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

interface ForecastPoint {
  month: string
  actual: number | null
  forecast: number | null
  base: number
  span: number
}

const ACTUAL_ROWS: ForecastPoint[] = [
  { month: 'Oct 25', actual: 402000, forecast: null, base: 0, span: 0 },
  { month: 'Nov 25', actual: 418000, forecast: null, base: 0, span: 0 },
  { month: 'Dec 25', actual: 431000, forecast: null, base: 0, span: 0 },
  { month: 'Jan 26', actual: 447000, forecast: null, base: 0, span: 0 },
  { month: 'Feb 26', actual: 462000, forecast: null, base: 0, span: 0 },
  { month: 'Mar 26', actual: 489000, forecast: null, base: 0, span: 0 },
]

const FORECAST_ROWS: ForecastPoint[] = [
  { month: 'Apr 26', actual: null, forecast: 512000, base: 470000, span: 84000 },
  { month: 'May 26', actual: null, forecast: 528000, base: 482000, span: 92000 },
  { month: 'Jun 26', actual: null, forecast: 541000, base: 494000, span: 94000 },
  { month: 'Jul 26', actual: null, forecast: 556000, base: 508000, span: 96000 },
  { month: 'Aug 26', actual: null, forecast: 574000, base: 522000, span: 104000 },
  { month: 'Sep 26', actual: null, forecast: 596000, base: 542000, span: 108000 },
  { month: 'Oct 26', actual: null, forecast: 618000, base: 562000, span: 112000 },
  { month: 'Nov 26', actual: null, forecast: 641000, base: 584000, span: 114000 },
  { month: 'Dec 26', actual: null, forecast: 664000, base: 606000, span: 116000 },
]

type Horizon = '6m' | '9m' | '12m'

const HORIZON_COUNT: Record<Horizon, number> = { '6m': 4, '9m': 6, '12m': 9 }

type ScenarioId = 'base' | 'bull' | 'bear'

const SCENARIOS: { id: ScenarioId; label: string; short: string; factor: number }[] = [
  { id: 'base', label: 'Base case', short: 'Base', factor: 1 },
  { id: 'bull', label: 'Bull case', short: 'Bull +4%', factor: 1.04 },
  { id: 'bear', label: 'Bear case', short: 'Bear −5%', factor: 0.95 },
]

function RevenueForecast() {
  const colors = useThemeColors()
  const [horizon, setHorizon] = useState<Horizon>('9m')
  const [scenarioId, setScenarioId] = useState<ScenarioId>('base')
  const scenario = SCENARIOS.find((entry) => entry.id === scenarioId) ?? SCENARIOS[0]

  const data = useMemo(
    () => [
      ...ACTUAL_ROWS,
      ...FORECAST_ROWS.slice(0, HORIZON_COUNT[horizon]).map((row) => ({
        ...row,
        base: Math.round(row.base * scenario.factor),
        forecast: Math.round((row.forecast ?? 0) * scenario.factor),
      })),
    ],
    [horizon, scenario],
  )

  const tooltip = (props: { active?: boolean; label?: string | number }): ReactElement | null => {
    if (!props.active || props.label === undefined) return null
    const row = data.find((item) => item.month === String(props.label))
    if (!row) return null
    return (
      <div className="min-w-[10.5rem] rounded-md border border-line bg-elevated px-2.5 py-2 shadow-md">
        <p className="text-[10px] font-medium tracking-wide text-subtle uppercase">{row.month}</p>
        {row.actual !== null ? (
          <p className="mt-1 text-[12px] text-fg">
            Actual <span className="float-right font-mono tabular-nums">{usd.format(row.actual)}</span>
          </p>
        ) : (
          <>
            <p className="mt-1 text-[12px] text-fg">
              Forecast <span className="float-right font-mono tabular-nums">{usd.format(row.forecast ?? 0)}</span>
            </p>
            <p className="text-[11px] text-subtle">
              Upper <span className="float-right font-mono tabular-nums">{usd.format(row.base + row.span)}</span>
            </p>
            <p className="text-[11px] text-subtle">
              Lower <span className="float-right font-mono tabular-nums">{usd.format(row.base)}</span>
            </p>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">Revenue forecast</CardTitle>
              <CardDescription className="mt-1 text-xs">
                {scenario.label} · 80% confidence interval · MAPE 4.1% over eight quarters
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={horizon}
              onChange={setHorizon}
              options={[
                { value: '6m', label: '6m' },
                { value: '9m', label: '9m' },
                { value: '12m', label: '12m' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-0">
          <div className="h-44 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={hue(colors, '--atlas-border')} strokeDasharray="2 4" vertical={false} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={{ stroke: hue(colors, '--atlas-border') }}
                  tick={{ fill: hue(colors, '--atlas-subtle'), fontSize: 9 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={26}
                  tick={{ fill: hue(colors, '--atlas-subtle'), fontSize: 9 }}
                />
                <ChartTooltip content={tooltip} cursor={{ stroke: hue(colors, '--atlas-border-strong') }} />
                <Area
                  dataKey="base"
                  stackId="ci"
                  stroke="none"
                  fill="none"
                  isAnimationActive={false}
                  legendType="none"
                />
                <Area
                  dataKey="span"
                  stackId="ci"
                  stroke="none"
                  fill={hue(colors, '--atlas-primary')}
                  fillOpacity={0.18}
                  isAnimationActive={false}
                  legendType="none"
                />
                <Line
                  dataKey="actual"
                  type="monotone"
                  stroke={hue(colors, '--atlas-primary')}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive
                  animationDuration={900}
                />
                <Line
                  dataKey="forecast"
                  type="monotone"
                  stroke={hue(colors, '--atlas-accent')}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                  isAnimationActive
                  animationDuration={900}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-subtle">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-primary" />
              Actual
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="h-0.5 w-4 rounded-full"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, var(--atlas-accent) 0 4px, transparent 4px 7px)',
                }}
              />
              Forecast
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-xs border border-primary/40 bg-primary/20" />
              80% interval
            </span>
          </div>
        </CardContent>

        <CardFooter className="flex-wrap items-center justify-between gap-2 p-3">
          <div className="flex items-center gap-1.5">
            {SCENARIOS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setScenarioId(entry.id)}
                className={cn(
                  'cursor-pointer rounded-md border px-2 py-1 text-[11px] transition-colors',
                  scenario.id === entry.id
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line text-muted hover:border-line-strong hover:text-fg',
                )}
              >
                {entry.short}
              </button>
            ))}
          </div>
          <Button size="xs" variant="outline">
            <Download className="size-3.5" aria-hidden />
            CSV
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

interface GeoRow {
  id: string
  code: string
  name: string
  revenue: number
  signups: number
  arpu: number
  growth: number
  trend: number[]
}

const GEO_ROWS: GeoRow[] = [
  { id: 'g1', code: 'US', name: 'United States', revenue: 486200, signups: 1840, arpu: 1484, growth: 9.2, trend: series(4, 486, 22) },
  { id: 'g2', code: 'DE', name: 'Germany', revenue: 214800, signups: 962, arpu: 1296, growth: 14.8, trend: series(9, 214, 12) },
  { id: 'g3', code: 'GB', name: 'United Kingdom', revenue: 188400, signups: 884, arpu: 1342, growth: 6.1, trend: series(14, 188, 10) },
  { id: 'g4', code: 'JP', name: 'Japan', revenue: 132600, signups: 512, arpu: 1584, growth: 21.4, trend: series(19, 132, 9) },
  { id: 'g5', code: 'BR', name: 'Brazil', revenue: 78400, signups: 628, arpu: 862, growth: 28.6, trend: series(24, 78, 6) },
  { id: 'g6', code: 'IN', name: 'India', revenue: 61200, signups: 1042, arpu: 486, growth: 34.2, trend: series(29, 61, 5) },
  { id: 'g7', code: 'SG', name: 'Singapore', revenue: 54800, signups: 214, arpu: 2186, growth: 18.2, trend: series(34, 54, 4) },
  { id: 'g8', code: 'NL', name: 'Netherlands', revenue: 46200, signups: 198, arpu: 1424, growth: 4.4, trend: series(39, 46, 3) },
  { id: 'g9', code: 'AU', name: 'Australia', revenue: 39800, signups: 176, arpu: 1318, growth: 2.9, trend: series(44, 39, 3) },
  { id: 'g10', code: 'CA', name: 'Canada', revenue: 36200, signups: 164, arpu: 1268, growth: -1.8, trend: series(49, 36, 3) },
  { id: 'g11', code: 'AE', name: 'United Arab Emirates', revenue: 28400, signups: 128, arpu: 1682, growth: 31.4, trend: series(54, 28, 3) },
  { id: 'g12', code: 'SE', name: 'Sweden', revenue: 19200, signups: 92, arpu: 1142, growth: 7.6, trend: series(59, 19, 2) },
]

type GeoMetric = 'revenue' | 'signups' | 'arpu'

function GeoPerformanceList() {
  const [metric, setMetric] = useState<GeoMetric>('revenue')
  const [selected, setSelected] = useState('g1')
  const [query, setQuery] = useState('')

  const total = GEO_ROWS.reduce((sum, row) => sum + row[metric], 0)

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return GEO_ROWS.filter(
      (row) => needle === '' || row.name.toLowerCase().includes(needle) || row.code.toLowerCase() === needle,
    ).sort((a, b) => b[metric] - a[metric])
  }, [metric, query])

  const active = GEO_ROWS.find((row) => row.id === selected) ?? GEO_ROWS[0]

  const format = (value: number): string => {
    if (metric === 'revenue') return usd.format(value)
    if (metric === 'signups') return nf.format(value)
    return usd2.format(value)
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">Geo performance</CardTitle>
              <CardDescription className="mt-1 text-xs">
                {GEO_ROWS.length} markets ·{' '}
                {metric === 'revenue'
                  ? usd.format(total)
                  : metric === 'signups'
                    ? `${nf.format(total)} signups`
                    : 'ARPU by market'}
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={metric}
              onChange={setMetric}
              options={[
                { value: 'revenue', label: 'Revenue' },
                { value: 'signups', label: 'Signups' },
                { value: 'arpu', label: 'ARPU' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 p-4 pt-0">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search markets"
              aria-label="Search markets"
              className="h-8 pl-8 text-[13px]"
            />
          </div>

          <ScrollArea className="h-52 rounded-md border border-line">
            <ul className="divide-y divide-line">
              {rows.map((row) => {
                const share = (row[metric] / total) * 100
                const isActive = row.id === active.id
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(row.id)}
                      className={cn(
                        'w-full cursor-pointer px-2.5 py-2 text-left transition-colors',
                        isActive ? 'bg-primary-soft/50' : 'hover:bg-surface-2/60',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-xs border border-line bg-surface-2 font-mono text-[10px] text-muted">
                          {row.code}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[12px] text-fg">{row.name}</span>
                        <span className="shrink-0 font-mono text-[12px] text-fg tabular-nums">
                          {format(row[metric])}
                        </span>
                        <span
                          className={cn(
                            'shrink-0 text-[11px] tabular-nums',
                            row.growth >= 0 ? 'text-success' : 'text-danger',
                          )}
                        >
                          {signed(row.growth)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 pl-8">
                        <Progress
                          value={Math.min(100, share * 2.6)}
                          tone={isActive ? 'primary' : 'accent'}
                          className="h-1"
                        />
                        <span className="w-10 shrink-0 text-right font-mono text-[10px] text-subtle tabular-nums">
                          {share.toFixed(1)}%
                        </span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </ScrollArea>

          <Separator />

          <div className="rounded-md border border-line bg-surface-2/40 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="size-3.5 text-primary" aria-hidden />
                <span className="text-[12px] font-medium text-fg">{active.name}</span>
                <Badge tone={active.growth >= 0 ? 'success' : 'danger'} size="sm">
                  {signed(active.growth)}
                </Badge>
              </div>
              <span className="font-mono text-[11px] text-muted tabular-nums">
                {usd.format(active.revenue)} · {nf.format(active.signups)} signups
              </span>
            </div>
            <div className="mt-2">
              <Sparkline values={active.trend} stroke="var(--atlas-primary)" height={28} />
            </div>
            <p className="mt-1.5 text-[11px] text-subtle">
              ARPU {usd2.format(active.arpu)} · data residency in region · billed in USD
            </p>
          </div>
        </CardContent>

        <CardFooter className="justify-between p-3">
          <span className="text-[11px] text-subtle">Excludes intercompany transfers</span>
          <Button size="xs" variant="ghost">
            Open map
            <ChevronRight className="size-3.5" aria-hidden />
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

interface DeviceSlice {
  id: string
  name: string
  sessions: number
  revenue: number
  delta: number
  token: string
}

const DEVICE_SLICES: DeviceSlice[] = [
  { id: 'desktop', name: 'Desktop web', sessions: 412800, revenue: 486200, delta: 2.1, token: '--atlas-primary' },
  { id: 'ios', name: 'iOS app', sessions: 251400, revenue: 318400, delta: 12.4, token: '--atlas-accent' },
  { id: 'android', name: 'Android app', sessions: 198600, revenue: 214600, delta: 6.8, token: '--atlas-success' },
  { id: 'tablet', name: 'Tablet web', sessions: 45200, revenue: 42800, delta: -1.6, token: '--atlas-warning' },
  { id: 'other', name: 'Other', sessions: 12800, revenue: 12600, delta: -4.2, token: '--atlas-border-strong' },
]

type DeviceMetric = 'sessions' | 'revenue'

function DeviceBreakdownDonut() {
  const colors = useThemeColors()
  const [metric, setMetric] = useState<DeviceMetric>('sessions')
  const [hover, setHover] = useState<number | null>(null)

  const total = DEVICE_SLICES.reduce((sum, slice) => sum + slice[metric], 0)
  const data = DEVICE_SLICES.map((slice) => ({ ...slice, value: slice[metric] }))
  const focused = hover === null ? null : data[hover]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 p-4 pb-3">
          <div className="min-w-0">
            <CardTitle className="text-sm">Device breakdown</CardTitle>
            <CardDescription className="mt-1 text-xs">
              {metric === 'sessions' ? `${nf.format(total)} sessions` : `${usd.format(total)} revenue`} in the last
              30 days
            </CardDescription>
          </div>
          <Segmented
            size="sm"
            value={metric}
            onChange={setMetric}
            options={[
              { value: 'sessions', label: 'Sessions' },
              { value: 'revenue', label: 'Revenue' },
            ]}
          />
        </CardHeader>

        <CardContent className="p-4 pt-0">
          <div className="flex items-center gap-4">
            <div className="relative size-[132px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={38}
                    outerRadius={62}
                    paddingAngle={2}
                    stroke="none"
                    onMouseEnter={(_data, index) => setHover(index)}
                    onMouseLeave={() => setHover(null)}
                    isAnimationActive
                    animationDuration={900}
                  >
                    {data.map((slice, index) => (
                      <Cell
                        key={slice.id}
                        fill={hue(colors, slice.token)}
                        fillOpacity={hover === null || hover === index ? 1 : 0.34}
                        stroke={hover === index ? hue(colors, '--atlas-fg') : 'none'}
                        strokeWidth={1.5}
                      />
                    ))}
                  </Pie>
                  <ChartTooltip
                    content={(props) => {
                      const entry = props.payload.at(0)
                      if (!props.active || entry === undefined) return null
                      const value = typeof entry.value === 'number' ? entry.value : 0
                      return (
                        <div className="rounded-md border border-line bg-elevated px-2.5 py-2 shadow-md">
                          <p className="text-[11px] font-medium text-fg">{String(entry.name)}</p>
                          <p className="text-[11px] text-subtle tabular-nums">
                            {metric === 'sessions' ? nf.format(value) : usd.format(value)} ·{' '}
                            {((value / total) * 100).toFixed(1)}%
                          </p>
                        </div>
                      )
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                {focused !== null ? (
                  <>
                    <span className="font-display text-sm font-semibold text-fg tabular-nums">
                      {((focused.value / total) * 100).toFixed(1)}%
                    </span>
                    <span className="mt-0.5 max-w-[76px] truncate text-[10px] text-subtle">{focused.name}</span>
                  </>
                ) : (
                  <>
                    <span className="font-display text-base font-semibold text-fg tabular-nums">
                      {compact.format(total)}
                    </span>
                    <span className="mt-0.5 text-[10px] tracking-[0.12em] text-subtle uppercase">{metric}</span>
                  </>
                )}
              </span>
            </div>

            <ul className="min-w-0 flex-1 space-y-0.5">
              {data.map((slice, index) => (
                <li key={slice.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setHover(index)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(index)}
                    onBlur={() => setHover(null)}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-2 rounded-sm px-1.5 py-1 text-left transition-colors',
                      hover === index ? 'bg-surface-2' : 'hover:bg-surface-2/60',
                    )}
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-xs"
                      style={{ backgroundColor: `var(${slice.token})` }}
                    />
                    <span className="min-w-0 flex-1 truncate text-[12px] text-muted">{slice.name}</span>
                    <span className="shrink-0 font-mono text-[11px] text-fg tabular-nums">
                      {metric === 'sessions' ? compact.format(slice.value) : usd.format(slice.value)}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 text-[11px] tabular-nums',
                        slice.delta >= 0 ? 'text-success' : 'text-danger',
                      )}
                    >
                      {signed(slice.delta)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-2/40 px-2.5 py-2 text-[11px]">
            <span className="flex items-center gap-1.5 text-muted">
              <Smartphone className="size-3.5 text-primary" aria-hidden />
              Mobile ARPU runs 14% above desktop this quarter
            </span>
            <Badge tone="success" size="sm">
              iOS fastest growing
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

interface JourneyLink {
  source: number
  target: number
  value: number
}

interface JourneyStep {
  id: string
  step: string
  users: number
  conversion: number
  median: string
}

const JOURNEY_NODES = [
  { name: 'Landing', depth: 0 },
  { name: 'Pricing', depth: 1 },
  { name: 'Sign-up', depth: 1 },
  { name: 'Verify email', depth: 2 },
  { name: 'Invite team', depth: 3 },
  { name: 'Connect data', depth: 4 },
  { name: 'Upgrade', depth: 5 },
  { name: 'Lost at pricing', depth: 2 },
  { name: 'Lost at verify', depth: 3 },
]

const JOURNEY_STEPS: Record<'all' | 'new' | 'returning', JourneyStep[]> = {
  all: [
    { id: 'j1', step: 'Landing to Pricing', users: 62380, conversion: 100, median: '42s' },
    { id: 'j2', step: 'Pricing to Sign-up', users: 18420, conversion: 29.5, median: '2m 08s' },
    { id: 'j3', step: 'Sign-up to Verify', users: 14980, conversion: 81.3, median: '18m 40s' },
    { id: 'j4', step: 'Verify to Invite', users: 11264, conversion: 75.2, median: '1d 3h' },
    { id: 'j5', step: 'Invite to Connect', users: 8462, conversion: 75.1, median: '4h 12s' },
    { id: 'j6', step: 'Connect to Upgrade', users: 3168, conversion: 37.4, median: '2d 4h' },
  ],
  new: [
    { id: 'n1', step: 'Landing to Pricing', users: 51240, conversion: 100, median: '38s' },
    { id: 'n2', step: 'Pricing to Sign-up', users: 14960, conversion: 29.2, median: '2m 24s' },
    { id: 'n3', step: 'Sign-up to Verify', users: 12180, conversion: 81.4, median: '16m 02s' },
    { id: 'n4', step: 'Verify to Invite', users: 8942, conversion: 73.4, median: '1d 6h' },
    { id: 'n5', step: 'Invite to Connect', users: 6120, conversion: 68.4, median: '5h 48m' },
    { id: 'n6', step: 'Connect to Upgrade', users: 1684, conversion: 27.5, median: '3d 2h' },
  ],
  returning: [
    { id: 'r1', step: 'Landing to Pricing', users: 4820, conversion: 100, median: '11s' },
    { id: 'r2', step: 'Pricing to Sign-up', users: 1260, conversion: 26.1, median: '44s' },
    { id: 'r3', step: 'Sign-up to Verify', users: 940, conversion: 74.6, median: '4m 12s' },
    { id: 'r4', step: 'Verify to Invite', users: 720, conversion: 76.6, median: '2h 20m' },
    { id: 'r5', step: 'Invite to Connect', users: 1082, conversion: 100, median: '1h 04m' },
    { id: 'r6', step: 'Connect to Upgrade', users: 1024, conversion: 94.6, median: '6h 18m' },
  ],
}

const JOURNEY_LINKS: Record<'all' | 'new' | 'returning', JourneyLink[]> = {
  all: [
    { source: 0, target: 1, value: 62380 },
    { source: 0, target: 2, value: 9420 },
    { source: 1, target: 2, value: 18420 },
    { source: 1, target: 7, value: 43960 },
    { source: 2, target: 3, value: 14980 },
    { source: 2, target: 7, value: 3120 },
    { source: 3, target: 4, value: 11264 },
    { source: 3, target: 8, value: 3716 },
    { source: 4, target: 5, value: 8462 },
    { source: 4, target: 6, value: 2410 },
    { source: 5, target: 6, value: 3168 },
    { source: 5, target: 8, value: 1184 },
  ],
  new: [
    { source: 0, target: 1, value: 51240 },
    { source: 0, target: 2, value: 8420 },
    { source: 1, target: 2, value: 14960 },
    { source: 1, target: 7, value: 36280 },
    { source: 2, target: 3, value: 12180 },
    { source: 2, target: 7, value: 2540 },
    { source: 3, target: 4, value: 8942 },
    { source: 3, target: 8, value: 3238 },
    { source: 4, target: 5, value: 6120 },
    { source: 4, target: 6, value: 1420 },
    { source: 5, target: 6, value: 1684 },
    { source: 5, target: 8, value: 946 },
  ],
  returning: [
    { source: 0, target: 1, value: 4820 },
    { source: 0, target: 2, value: 620 },
    { source: 1, target: 2, value: 1260 },
    { source: 1, target: 6, value: 460 },
    { source: 1, target: 7, value: 3100 },
    { source: 2, target: 3, value: 940 },
    { source: 3, target: 4, value: 720 },
    { source: 3, target: 8, value: 220 },
    { source: 4, target: 5, value: 1082 },
    { source: 4, target: 6, value: 640 },
    { source: 5, target: 6, value: 1024 },
    { source: 5, target: 8, value: 58 },
  ],
}

type JourneySegment = 'all' | 'new' | 'returning'

function JourneyFlow() {
  const colors = useThemeColors()
  const [segment, setSegment] = useState<JourneySegment>('all')
  const [sheetOpen, setSheetOpen] = useState(false)

  const steps = JOURNEY_STEPS[segment]

  const sankeyData = useMemo(
    () => ({ nodes: JOURNEY_NODES.map((node) => ({ name: node.name })), links: JOURNEY_LINKS[segment] }),
    [segment],
  )

  const columns: Column<JourneyStep>[] = [
    { key: 'step', header: 'Step', render: (step) => <span className="text-[13px] text-fg">{step.step}</span> },
    {
      key: 'users',
      header: 'Users',
      align: 'right',
      render: (step) => <span className="text-[13px] font-medium text-fg tabular-nums">{nf.format(step.users)}</span>,
    },
    {
      key: 'conversion',
      header: 'Step conv.',
      align: 'right',
      render: (step) => (
        <div className="flex items-center justify-end gap-2">
          <Progress
            value={Math.min(100, step.conversion)}
            tone={step.conversion < 30 ? 'warning' : 'primary'}
            className="h-1 w-12"
          />
          <span className="font-mono text-[11px] text-muted tabular-nums">{step.conversion.toFixed(1)}%</span>
        </div>
      ),
    },
    {
      key: 'median',
      header: 'Median',
      align: 'right',
      className: 'hidden sm:table-cell',
      render: (step) => <span className="font-mono text-[11px] text-muted tabular-nums">{step.median}</span>,
    },
  ]

  const renderNode = (props: SankeyNodeProps): ReactElement => {
    const depth = JOURNEY_NODES.find((node) => node.name === props.payload.name)?.depth ?? 2
    const early = depth <= 1
    return (
      <g>
        <rect
          x={props.x}
          y={props.y}
          width={props.width}
          height={props.height}
          rx={2}
          fill={hue(colors, '--atlas-primary')}
          fillOpacity={0.85}
          stroke={hue(colors, '--atlas-surface')}
          strokeWidth={1}
        />
        <text
          x={early ? props.x + props.width + 5 : props.x - 5}
          y={props.y + props.height / 2 + 3}
          textAnchor={early ? 'start' : 'end'}
          fontSize={9}
          fill={hue(colors, '--atlas-subtle')}
        >
          {props.payload.name}
        </text>
      </g>
    )
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">Journey flow</CardTitle>
              <CardDescription className="mt-1 text-xs">
                Identity-stitched paths across six steps ·{' '}
                {((steps[steps.length - 1].users / steps[0].users) * 100).toFixed(1)}% reach upgrade
              </CardDescription>
            </div>
            <Badge tone="info" size="sm">
              <Waypoints className="size-3" aria-hidden />
              9 nodes
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <Tabs value={segment} onValueChange={(value) => setSegment(value as JourneySegment)}>
            <TabsList className="w-full justify-start overflow-x-auto no-scrollbar">
              <TabsTrigger value="all">All visitors</TabsTrigger>
              <TabsTrigger value="new">New visitors</TabsTrigger>
              <TabsTrigger value="returning">Returning</TabsTrigger>
            </TabsList>
            {(['all', 'new', 'returning'] as const).map((id) => (
              <TabsContent key={id} value={id} className="mt-3">
                <div className="h-48 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <Sankey
                      data={sankeyData}
                      nodePadding={16}
                      nodeWidth={9}
                      margin={{ top: 6, right: 6, bottom: 6, left: 6 }}
                      node={renderNode}
                      link={{
                        stroke: hue(colors, '--atlas-accent'),
                        strokeOpacity: 0.22,
                        fill: 'none',
                      }}
                    />
                  </ResponsiveContainer>
                </div>
              </TabsContent>
            ))}
          </Tabs>

          <p className="flex items-center gap-1.5 text-[11px] text-subtle">
            <span className="h-1.5 w-5 rounded-full bg-accent/40" />
            Flow width is proportional to users · the two drop-off nodes show where flow leaves
          </p>

          <DataTable columns={columns} rows={steps} />

          <Alert tone="info" icon={<Network className="mt-0.5 size-4 text-info" />}>
            <span className="text-[12px]">
              Paths stitch on account id, not device. Anonymous mobile traffic is under-counted by roughly 6%
              because of ITP.
            </span>
          </Alert>
        </CardContent>

        <CardFooter className="justify-between p-3">
          <span className="text-[11px] text-subtle">Window: 30-day trial cohort</span>
          <Button size="xs" variant="outline" onClick={() => setSheetOpen(true)}>
            <Route className="size-3.5" aria-hidden />
            Open explorer
          </Button>
        </CardFooter>
      </Card>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen} modal={false}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle className="font-display text-base font-semibold">Journey explorer</SheetTitle>
            <p className="text-[13px] text-muted">
              Split the flow by acquisition source, plan intent and first-touch channel.
            </p>
          </SheetHeader>
          <SheetBody className="space-y-3">
            <div className="rounded-md border border-line p-3">
              <p className="text-[12px] font-medium text-fg">Suggested splits</p>
              <ul className="mt-2 space-y-1.5">
                {[
                  'First touch channel is non-brand search',
                  'Plan intent was Scale or Enterprise',
                  'Session started on mobile web',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[12px] text-muted">
                    <Filter className="mt-0.5 size-3 shrink-0 text-primary" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <Button size="sm" block onClick={() => setSheetOpen(false)}>
              Apply split
            </Button>
          </SheetBody>
          <SheetFooter>
            <Button size="sm" variant="ghost" block onClick={() => setSheetOpen(false)}>
              Close
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}

interface CohortPoint {
  week: number
  retained: number
  churned: number
  expansion: number
  contraction: number
}

interface Cohort {
  id: string
  label: string
  size: number
  w8: number
  points: CohortPoint[]
}

function buildCohort(seed: number, label: string, size: number): Cohort {
  const points: CohortPoint[] = []
  let retained = 100
  for (let week = 0; week < 9; week += 1) {
    const decay = week === 0 ? 0 : 3.4 + noise(seed + week * 2.3) * 7.6
    retained = Math.max(28, retained - decay)
    points.push({
      week,
      retained: Math.round(retained * 10) / 10,
      churned: Math.round((100 - retained) * 10) / 10,
      expansion: Math.round((9 + noise(seed + week) * 14) * 10) / 10,
      contraction: Math.round((1.4 + noise(seed + week * 5) * 3.2) * 10) / 10,
    })
  }
  return { id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-'), label, size, w8: points[8].retained, points }
}

const COHORTS: Cohort[] = [
  buildCohort(11, 'May 2026', 1284),
  buildCohort(19, 'Jun 2026', 1418),
  buildCohort(27, 'Jul 2026', 1362),
  buildCohort(35, 'Aug 2026', 1524),
  buildCohort(43, 'Sep 2026', 1642),
]

type CohortMetric = 'retention' | 'revenue'

function CohortRetentionChart() {
  const colors = useThemeColors()
  const [cohortId, setCohortId] = useState('aug-2026')
  const [metric, setMetric] = useState<CohortMetric>('retention')

  const cohort = COHORTS.find((entry) => entry.id === cohortId) ?? COHORTS[3]
  const benchmark = COHORTS.reduce((sum, entry) => sum + entry.w8, 0) / COHORTS.length

  const tooltip = (props: { active?: boolean; label?: string | number }): ReactElement | null => {
    if (!props.active || props.label === undefined) return null
    const point = cohort.points.find((entry) => entry.week === Number(props.label))
    if (!point) return null
    return (
      <div className="rounded-md border border-line bg-elevated px-2.5 py-2 shadow-md">
        <p className="text-[10px] font-medium tracking-wide text-subtle uppercase">Week {point.week}</p>
        {metric === 'retention' ? (
          <>
            <p className="mt-1 text-[12px] text-fg">
              Retained <span className="float-right font-mono tabular-nums">{point.retained.toFixed(1)}%</span>
            </p>
            <p className="text-[11px] text-subtle">
              Churned <span className="float-right font-mono tabular-nums">{point.churned.toFixed(1)}%</span>
            </p>
          </>
        ) : (
          <>
            <p className="mt-1 text-[12px] text-fg">
              Expansion <span className="float-right font-mono tabular-nums">{usd2.format(point.expansion)}</span>
            </p>
            <p className="text-[11px] text-subtle">
              Contraction <span className="float-right font-mono tabular-nums">{usd2.format(point.contraction)}</span>
            </p>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">
                {metric === 'retention' ? 'Cohort retention' : 'Cohort revenue per account'}
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                {cohort.label} · {nf.format(cohort.size)} accounts · week 8 at {cohort.w8.toFixed(1)}%
              </CardDescription>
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
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <Select
            size="sm"
            value={cohort.id}
            onValueChange={setCohortId}
            options={COHORTS.map((entry) => ({
              value: entry.id,
              label: `${entry.label} · ${nf.format(entry.size)} accounts`,
            }))}
          />

          <div className="h-44 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={cohort.points} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={hue(colors, '--atlas-border')} strokeDasharray="2 4" vertical={false} />
                <XAxis
                  dataKey="week"
                  tickLine={false}
                  axisLine={{ stroke: hue(colors, '--atlas-border') }}
                  tick={{ fill: hue(colors, '--atlas-subtle'), fontSize: 9 }}
                  tickFormatter={(value: number) => `W${value}`}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={30}
                  domain={metric === 'retention' ? [0, 100] : [0, 'auto']}
                  tick={{ fill: hue(colors, '--atlas-subtle'), fontSize: 9 }}
                />
                <ChartTooltip content={tooltip} />
                {metric === 'retention' ? (
                  <>
                    <Area
                      dataKey="churned"
                      stackId="cohort"
                      type="monotone"
                      stroke={hue(colors, '--atlas-danger')}
                      strokeWidth={1}
                      fill={hue(colors, '--atlas-danger')}
                      fillOpacity={0.24}
                      isAnimationActive
                      animationDuration={800}
                    />
                    <Area
                      dataKey="retained"
                      stackId="cohort"
                      type="monotone"
                      stroke={hue(colors, '--atlas-primary')}
                      strokeWidth={1.5}
                      fill={hue(colors, '--atlas-primary')}
                      fillOpacity={0.32}
                      isAnimationActive
                      animationDuration={800}
                    />
                  </>
                ) : (
                  <>
                    <Area
                      dataKey="contraction"
                      stackId="cohort"
                      type="monotone"
                      stroke={hue(colors, '--atlas-warning')}
                      strokeWidth={1}
                      fill={hue(colors, '--atlas-warning')}
                      fillOpacity={0.26}
                      isAnimationActive
                      animationDuration={800}
                    />
                    <Area
                      dataKey="expansion"
                      stackId="cohort"
                      type="monotone"
                      stroke={hue(colors, '--atlas-success')}
                      strokeWidth={1.5}
                      fill={hue(colors, '--atlas-success')}
                      fillOpacity={0.3}
                      isAnimationActive
                      animationDuration={800}
                    />
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-subtle">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-xs bg-primary/60" />
              {metric === 'retention' ? 'Retained share' : 'Expansion per account'}
            </span>
            <span className="flex items-center gap-1.5">
              Benchmark week 8
              <span className="font-mono text-fg tabular-nums">{benchmark.toFixed(1)}%</span>
            </span>
          </div>
        </CardContent>

        <CardFooter className="justify-between p-3">
          <span className="text-[11px] text-subtle">Accounts only, trials excluded after week 2</span>
          <Badge tone={cohort.w8 >= benchmark ? 'success' : 'warning'} size="sm">
            {cohort.w8 >= benchmark ? 'Above benchmark' : 'Below benchmark'}
          </Badge>
        </CardFooter>
      </Card>
    </div>
  )
}

type Severity = 'critical' | 'warning' | 'watch'

interface Anomaly {
  id: string
  metric: string
  surface: string
  severity: Severity
  expected: string
  actual: string
  deviation: number
  z: number
  detected: string
  owner: string
  initials: string
  series: number[]
  note: string
}

const ANOMALIES: Anomaly[] = [
  {
    id: 'an1',
    metric: 'checkout_completion',
    surface: 'Web checkout',
    severity: 'critical',
    expected: '6.4% per min',
    actual: '3.9% per min',
    deviation: -39.1,
    z: 5.4,
    detected: '09:41 UTC',
    owner: 'Mira Chen',
    initials: 'MC',
    series: series(3, 6.4, 0.4, 16),
    note: 'Payment intents are failing for cards issued in Brazil since the acquirer switch at 09:12.',
  },
  {
    id: 'an2',
    metric: 'pipeline_rows_ingested',
    surface: 'Warehouse sync',
    severity: 'warning',
    expected: '41M per hour',
    actual: '27M per hour',
    deviation: -34.1,
    z: 3.8,
    detected: '08:58 UTC',
    owner: 'Tomas Weber',
    initials: 'TW',
    series: series(11, 41, 3, 16),
    note: 'Two connectors are retrying after the ClickHouse 26.8 upgrade.',
  },
  {
    id: 'an3',
    metric: 'api_error_rate_429',
    surface: 'Public API',
    severity: 'warning',
    expected: '0.4%',
    actual: '1.1%',
    deviation: 175,
    z: 3.1,
    detected: '08:22 UTC',
    owner: 'Priya Nair',
    initials: 'PN',
    series: series(17, 0.4, 0.08, 16),
    note: 'The rate limiter counts retries twice after the token refresh path changed.',
  },
  {
    id: 'an4',
    metric: 'trial_to_paid_rate',
    surface: 'Growth',
    severity: 'watch',
    expected: '2.4%',
    actual: '2.1%',
    deviation: -12.5,
    z: 2.4,
    detected: '07:46 UTC',
    owner: 'Lena Fischer',
    initials: 'LF',
    series: series(23, 2.4, 0.12, 16),
    note: 'Small drift, inside the usual weekday pattern. Monitor for another hour.',
  },
  {
    id: 'an5',
    metric: 'session_replay_capture',
    surface: 'Browser SDK',
    severity: 'watch',
    expected: '96%',
    actual: '91%',
    deviation: -5.2,
    z: 2.1,
    detected: '06:15 UTC',
    owner: 'Diego Ramos',
    initials: 'DR',
    series: series(29, 96, 1.4, 16),
    note: 'Safari 26 sampling is fixed in SDK 4.19.2, deployed at 07:05.',
  },
]

const LIVE_ANOMALY: Anomaly = {
  id: 'an-live',
  metric: 'webhook_delivery_latency',
  surface: 'Integrations',
  severity: 'critical',
  expected: '1.2s p95',
  actual: '6.8s p95',
  deviation: 466.7,
  z: 7.2,
  detected: 'just now',
  owner: 'Mira Chen',
  initials: 'MC',
  series: series(37, 1.2, 0.3, 16),
  note: 'A partner endpoint began retrying for six minutes. The delivery backlog is 84,000 events.',
}

const SEVERITY_TONE: Record<Severity, 'danger' | 'warning' | 'info'> = {
  critical: 'danger',
  warning: 'warning',
  watch: 'info',
}

const SEVERITY_ICON: Record<Severity, ReactElement> = {
  critical: <Siren className="size-3.5" aria-hidden />,
  warning: <TriangleAlert className="size-3.5" aria-hidden />,
  watch: <Eye className="size-3.5" aria-hidden />,
}

type AnomalyTab = 'all' | 'critical' | 'resolved'

function AnomalyAlertPanel() {
  const [tab, setTab] = useState<AnomalyTab>('all')
  const [resolved, setResolved] = useState<string[]>(['an5'])
  const [selected, setSelected] = useState('an1')
  const [injected, setInjected] = useState(false)
  const [surface, setSurface] = useState('all')

  useInterval(() => setInjected(true), injected ? null : 11000)

  const all = useMemo(() => (injected ? [LIVE_ANOMALY, ...ANOMALIES] : ANOMALIES), [injected])

  const filtered = useMemo(
    () =>
      all.filter((anomaly) => {
        if (surface !== 'all' && anomaly.surface !== surface) return false
        if (tab === 'critical') return anomaly.severity === 'critical'
        if (tab === 'resolved') return resolved.includes(anomaly.id)
        return !resolved.includes(anomaly.id)
      }),
    [all, tab, surface, resolved],
  )

  const active = all.find((anomaly) => anomaly.id === selected) ?? all[0]
  const isResolved = resolved.includes(active.id)

  const timeline = [
    {
      time: active.detected,
      title: 'Detector fired',
      description: `z-score ${active.z.toFixed(1)} crossed the 3.0 threshold`,
    },
    { time: '+2m', title: 'Paged on-call', description: `Routed to ${active.owner} through the integrations rota` },
    { time: '+6m', title: 'Runbook opened', description: active.note },
    { time: '+14m', title: 'Mitigation applied', description: 'Traffic shifted to the eu-west-2 replica' },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm">Anomaly alerts</CardTitle>
                <Badge tone="danger" size="sm">
                  <span className="size-1.5 animate-[atlas-pulse_1.6s_ease-in-out_infinite] rounded-full bg-danger" />
                  {all.filter((anomaly) => !resolved.includes(anomaly.id)).length} open
                </Badge>
              </div>
              <CardDescription className="mt-1 text-xs">
                Seasonal-decomposition monitor over 214 metrics, refreshed every minute.
              </CardDescription>
            </div>
            <Select
              size="sm"
              className="w-40"
              value={surface}
              onValueChange={setSurface}
              options={[
                { value: 'all', label: 'All surfaces' },
                { value: 'Web checkout', label: 'Web checkout' },
                { value: 'Warehouse sync', label: 'Warehouse sync' },
                { value: 'Public API', label: 'Public API' },
                { value: 'Browser SDK', label: 'Browser SDK' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <Tabs value={tab} onValueChange={(value) => setTab(value as AnomalyTab)}>
            <TabsList className="w-full justify-start overflow-x-auto no-scrollbar">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="critical">Critical</TabsTrigger>
              <TabsTrigger value="resolved">Resolved</TabsTrigger>
            </TabsList>
            {(['all', 'critical', 'resolved'] as const).map((id) => (
              <TabsContent key={id} value={id} className="mt-2.5">
                <ul className="space-y-1.5">
                  {filtered.map((anomaly) => (
                    <li key={anomaly.id}>
                      <button
                        type="button"
                        onClick={() => setSelected(anomaly.id)}
                        className={cn(
                          'w-full cursor-pointer rounded-md border p-2 text-left transition-[border-color,background-color] duration-200',
                          active.id === anomaly.id
                            ? 'border-primary bg-primary-soft/40'
                            : 'border-line bg-surface-2/30 hover:border-line-strong',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <Badge tone={SEVERITY_TONE[anomaly.severity]} size="sm">
                              {SEVERITY_ICON[anomaly.severity]}
                              {anomaly.severity}
                            </Badge>
                            <span className="truncate font-mono text-[11px] text-fg">{anomaly.metric}</span>
                          </span>
                          <span
                            className={cn(
                              'shrink-0 font-mono text-[11px] tabular-nums',
                              anomaly.deviation < 0 ? 'text-danger' : 'text-warning',
                            )}
                          >
                            {signed(anomaly.deviation)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-subtle">
                          <span className="truncate">
                            {anomaly.surface} · expected {anomaly.expected} · got {anomaly.actual}
                          </span>
                          <span className="shrink-0 font-mono">{anomaly.detected}</span>
                        </div>
                      </button>
                    </li>
                  ))}
                  {filtered.length === 0 ? (
                    <li>
                      <EmptyState
                        className="py-8"
                        icon={<CircleCheck className="size-5 text-success" aria-hidden />}
                        title="Nothing to review"
                        description="No anomalies match this view right now."
                      />
                    </li>
                  ) : null}
                </ul>
              </TabsContent>
            ))}
          </Tabs>

          <Separator />

          <div className="space-y-2.5 rounded-md border border-line bg-surface-2/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Badge tone={SEVERITY_TONE[active.severity]} size="sm">
                  {SEVERITY_ICON[active.severity]}
                  z {active.z.toFixed(1)}
                </Badge>
                <span className="font-mono text-[12px] text-fg">{active.metric}</span>
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-muted">
                <Avatar fallback={active.initials} size={20} />
                {active.owner}
              </span>
            </div>
            <Sparkline values={active.series} stroke="var(--atlas-danger)" height={34} />
            <Progress value={Math.min(100, (Math.abs(active.z) / 8) * 100)} tone="danger" className="h-1" />
            <Timeline items={timeline} className="space-y-3 pl-5" />
            <div className="flex flex-wrap items-center justify-end gap-2">
              {isResolved ? (
                <Badge tone="success" size="sm">
                  <Check className="size-3" aria-hidden />
                  Resolved
                </Badge>
              ) : (
                <>
                  <Button size="xs" variant="ghost" onClick={() => setResolved((prev) => [...prev, active.id])}>
                    Acknowledge
                  </Button>
                  <Button size="xs" onClick={() => setResolved((prev) => [...prev, active.id])}>
                    <CircleCheck className="size-3.5" aria-hidden />
                    Resolve
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

type FilterLogic = 'and' | 'or'

interface FilterCondition {
  id: string
  kind: 'condition'
  field: string
  operator: string
  value: string
}

interface FilterGroup {
  id: string
  kind: 'group'
  logic: FilterLogic
  children: FilterNode[]
}

type FilterNode = FilterCondition | FilterGroup

interface FilterPatch {
  field?: string
  operator?: string
  value?: string
  logic?: FilterLogic
}

const QUERY_FIELDS = [
  { value: 'plan', label: 'Plan', operators: ['is', 'is not'], hint: 'Free, Starter, Growth, Scale' },
  { value: 'seats', label: 'Active seats', operators: ['greater than', 'less than', 'equals'], hint: 'Whole number' },
  { value: 'mrr', label: 'MRR', operators: ['greater than', 'less than', 'equals'], hint: 'USD amount' },
  { value: 'region', label: 'Billing region', operators: ['is', 'is not'], hint: 'NA, EU, APAC, LATAM' },
  { value: 'last_active', label: 'Days since active', operators: ['greater than', 'less than'], hint: 'Whole number' },
  { value: 'nps', label: 'NPS score', operators: ['greater than', 'less than', 'equals'], hint: 'Between -100 and 100' },
]

const MAX_DEPTH = 3

function conditionField(node: FilterCondition) {
  return QUERY_FIELDS.find((field) => field.value === node.field) ?? QUERY_FIELDS[0]
}

function describe(node: FilterCondition): string {
  const field = conditionField(node)
  const value = node.value.trim()
  if (value.length === 0) return `${field.label} ${node.operator} …`
  const formatted = field.value === 'mrr' ? usd.format(Number(value.replace(/[^0-9.]/g, '')) || 0) : value
  return `${field.label} ${node.operator} ${formatted}`
}

function renderFilter(node: FilterNode, depth = 0): string {
  if (node.kind === 'condition') return describe(node)
  if (node.children.length === 0) return '(no conditions)'
  const joiner = node.logic === 'and' ? ' AND ' : ' OR '
  const body = node.children.map((child) => renderFilter(child, depth + 1)).join(joiner)
  return depth === 0 ? body : `(${body})`
}

function toSql(node: FilterNode, depth = 0): string {
  if (node.kind === 'condition') {
    const field = conditionField(node)
    const value = node.value.trim()
    if (value.length === 0) return `${field.value} is null`
    const sqlValue = field.value === 'mrr' ? value.replace(/[^0-9.]/g, '') : value
    if (field.value === 'plan' || field.value === 'region') {
      return node.operator === 'is not' ? `${field.value} <> '${sqlValue}'` : `${field.value} = '${sqlValue}'`
    }
    if (node.operator === 'greater than') return `${field.value} > ${sqlValue}`
    if (node.operator === 'less than') return `${field.value} < ${sqlValue}`
    return `${field.value} = ${sqlValue}`
  }
  if (node.children.length === 0) return 'false'
  const joiner = node.logic === 'and' ? ' and ' : ' or '
  const body = node.children.map((child) => toSql(child, depth + 1)).join(joiner)
  return depth === 0 ? body : `(${body})`
}

function countNodes(node: FilterNode): { conditions: number; incomplete: number; depth: number } {
  if (node.kind === 'condition') {
    return { conditions: 1, incomplete: node.value.trim().length === 0 ? 1 : 0, depth: 1 }
  }
  let conditions = 0
  let incomplete = 0
  let depth = 0
  for (const child of node.children) {
    const stats = countNodes(child)
    conditions += stats.conditions
    incomplete += stats.incomplete
    depth = Math.max(depth, stats.depth)
  }
  return { conditions, incomplete, depth }
}

const SQL_HEAD = 'select account_id, plan, mrr, seats\nfrom analytics.accounts\nwhere '

function patchTree(node: FilterNode, id: string, patch: FilterPatch): FilterNode {
  if (node.id === id) {
    if (node.kind === 'condition') {
      const next: FilterCondition = { ...node }
      if (patch.field !== undefined) next.field = patch.field
      if (patch.operator !== undefined) next.operator = patch.operator
      if (patch.value !== undefined) next.value = patch.value
      return next
    }
    return { ...node, logic: patch.logic ?? node.logic }
  }
  if (node.kind === 'group') {
    return { ...node, children: node.children.map((child) => patchTree(child, id, patch)) }
  }
  return node
}

function stripTree(node: FilterNode, id: string): FilterNode {
  if (node.kind === 'group') {
    return {
      ...node,
      children: node.children.filter((child) => child.id !== id).map((child) => stripTree(child, id)),
    }
  }
  return node
}

function appendToGroup(node: FilterNode, groupId: string, entry: FilterNode): FilterNode {
  if (node.kind !== 'group') return node
  if (node.id === groupId) return { ...node, children: [...node.children, entry] }
  return { ...node, children: node.children.map((child) => appendToGroup(child, groupId, entry)) }
}

function QueryBuilder() {
  const { copied, copy } = useCopy()
  const [tree, setTree] = useState<FilterGroup>({
    id: 'g-root',
    kind: 'group',
    logic: 'and',
    children: [
      { id: 'c-1', kind: 'condition', field: 'plan', operator: 'is', value: 'Growth' },
      {
        id: 'g-nested',
        kind: 'group',
        logic: 'or',
        children: [
          { id: 'c-2', kind: 'condition', field: 'mrr', operator: 'greater than', value: '1200' },
          { id: 'c-3', kind: 'condition', field: 'last_active', operator: 'less than', value: '' },
        ],
      },
    ],
  })
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<{ rows: number; ms: number } | null>(null)
  const counter = useRef(0)

  const nextId = (prefix: string): string => {
    counter.current += 1
    return `${prefix}-${counter.current}`
  }

  const updateNode = useCallback((id: string, patch: FilterPatch) => {
    setTree((prev) => patchTree(prev, id, patch) as FilterGroup)
    setResult(null)
  }, [])

  const removeNode = useCallback((id: string) => {
    setTree((prev) => stripTree(prev, id) as FilterGroup)
    setResult(null)
  }, [])

  const addCondition = (groupId: string): void => {
    const entry: FilterNode = {
      id: nextId('c'),
      kind: 'condition',
      field: 'plan',
      operator: 'is',
      value: '',
    }
    setTree((prev) => appendToGroup(prev, groupId, entry) as FilterGroup)
    setResult(null)
  }

  const addGroup = (groupId: string, depth: number): void => {
    if (depth >= MAX_DEPTH) return
    const entry: FilterNode = {
      id: nextId('g'),
      kind: 'group',
      logic: 'or',
      children: [{ id: nextId('c'), kind: 'condition', field: 'region', operator: 'is', value: '' }],
    }
    setTree((prev) => appendToGroup(prev, groupId, entry) as FilterGroup)
    setResult(null)
  }

  const stats = countNodes(tree)
  const canRun = stats.incomplete === 0 && stats.conditions > 0
  const sql = `${SQL_HEAD}${toSql(tree)}\norder by mrr desc`

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => {
      setRunning(false)
      setResult({ rows: 1284, ms: 214 })
    }, 900)
    return () => window.clearTimeout(timer)
  }, [running])

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm">Query builder</CardTitle>
                <Badge tone={stats.incomplete > 0 ? 'warning' : 'primary'} size="sm">
                  {stats.conditions} conditions · depth {stats.depth}
                </Badge>
              </div>
              <CardDescription className="mt-1 text-xs">
                Filter warehouse accounts without writing SQL by hand.
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setRunning(true)} loading={running} disabled={!canRun}>
              <Search className="size-4" aria-hidden />
              Run query
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="rounded-md border border-line bg-surface-2/30 p-2">
            <p className="px-1 pb-2 text-[10px] font-medium tracking-[0.12em] text-subtle uppercase">
              Match accounts where
            </p>
            <QueryGroup
              node={tree}
              depth={0}
              onUpdate={updateNode}
              onRemove={removeNode}
              onAddCondition={addCondition}
              onAddGroup={addGroup}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[11px] break-all text-muted">{renderFilter(tree)}</p>
            <div className="flex items-center gap-1.5">
              <Button
                size="xs"
                variant="ghost"
                onClick={() => void copy(sql)}
                aria-label="Copy the generated SQL"
              >
                {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                {copied ? 'Copied' : 'Copy SQL'}
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  setTree({ id: 'g-root', kind: 'group', logic: 'and', children: [] })
                  setResult(null)
                }}
              >
                <Trash className="size-3.5" aria-hidden />
                Clear
              </Button>
            </div>
          </div>

          {stats.incomplete > 0 ? (
            <Alert tone="warning" title="One condition is missing a value">
              Fill in every value before running, or delete that condition.
            </Alert>
          ) : null}

          {result !== null ? (
            <Alert tone="success" title={`Returned ${nf.format(result.rows)} accounts in ${result.ms} ms`}>
              Saved as the segment “Expansion watch · Sep 2026” and pinned to the growth board.
            </Alert>
          ) : null}

          <Accordion type="single" collapsible>
            <AccordionItem value="sql">
              <AccordionTrigger className="text-[12px]">Generated SQL</AccordionTrigger>
              <AccordionContent>
                <pre className="overflow-x-auto rounded-md border border-line bg-bg/60 p-2.5 font-mono text-[11px] leading-relaxed text-muted">
                  <code>{sql}</code>
                </pre>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>

        <CardFooter className="justify-between p-3">
          <span className="flex items-center gap-1.5 text-[11px] text-subtle">
            <Kbd>Ctrl</Kbd>
            <Kbd>Enter</Kbd>
            to run · saved 2 minutes ago
          </span>
          <Button
            size="xs"
            variant="outline"
            onClick={() => setTree((prev) => ({ ...prev, logic: prev.logic === 'and' ? 'or' : 'and' }))}
          >
            Flip root logic
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

interface QueryGroupProps {
  node: FilterGroup
  depth: number
  onUpdate: (id: string, patch: FilterPatch) => void
  onRemove: (id: string) => void
  onAddCondition: (groupId: string) => void
  onAddGroup: (groupId: string, depth: number) => void
}

function QueryGroup({ node, depth, onUpdate, onRemove, onAddCondition, onAddGroup }: QueryGroupProps) {
  return (
    <div className={cn('space-y-1.5', depth > 0 && 'rounded-md border border-line bg-surface/60 p-2')}>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          size="sm"
          value={node.logic}
          onChange={(value) => onUpdate(node.id, { logic: value })}
          options={[
            { value: 'and', label: 'Match all' },
            { value: 'or', label: 'Match any' },
          ]}
        />
        {depth > 0 ? (
          <Button size="icon-sm" variant="ghost" aria-label="Remove group" onClick={() => onRemove(node.id)}>
            <Trash className="size-3.5" aria-hidden />
          </Button>
        ) : null}
      </div>

      <ul className="space-y-1.5">
        {node.children.map((child) => (
          <li key={child.id}>
            {child.kind === 'group' ? (
              <QueryGroup
                node={child}
                depth={depth + 1}
                onUpdate={onUpdate}
                onRemove={onRemove}
                onAddCondition={onAddCondition}
                onAddGroup={onAddGroup}
              />
            ) : (
              <ConditionRow node={child} onUpdate={onUpdate} onRemove={onRemove} />
            )}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <Button size="xs" variant="outline" onClick={() => onAddCondition(node.id)}>
          <Plus className="size-3.5" aria-hidden />
          Condition
        </Button>
        <Button size="xs" variant="ghost" disabled={depth >= MAX_DEPTH} onClick={() => onAddGroup(node.id, depth)}>
          <Layers className="size-3.5" aria-hidden />
          {depth >= MAX_DEPTH ? 'Max depth' : 'Group'}
        </Button>
      </div>
    </div>
  )
}

function ConditionRow({
  node,
  onUpdate,
  onRemove,
}: {
  node: FilterCondition
  onUpdate: (id: string, patch: FilterPatch) => void
  onRemove: (id: string) => void
}) {
  const field = conditionField(node)
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-line bg-surface-2/40 p-1.5">
      <Select
        size="sm"
        className="w-32"
        value={node.field}
        onValueChange={(value) => {
          const next = QUERY_FIELDS.find((item) => item.value === value) ?? QUERY_FIELDS[0]
          onUpdate(node.id, { field: next.value, operator: next.operators[0] })
        }}
        options={QUERY_FIELDS.map((item) => ({ value: item.value, label: item.label }))}
      />
      <Select
        size="sm"
        className="w-28"
        value={node.operator}
        onValueChange={(value) => onUpdate(node.id, { operator: value })}
        options={field.operators.map((operator) => ({ value: operator, label: operator }))}
      />
      <Input
        value={node.value}
        onChange={(event) => onUpdate(node.id, { value: event.target.value })}
        placeholder={field.hint}
        aria-label={`Value for ${field.label}`}
        className="h-8 min-w-24 flex-1 text-[13px]"
      />
      <Button size="icon-sm" variant="ghost" aria-label="Remove condition" onClick={() => onRemove(node.id)}>
        <X className="size-3.5" aria-hidden />
      </Button>
    </div>
  )
}

interface Schedule {
  id: string
  name: string
  cadence: string
  nextRun: string
  recipients: number
  format: string
  enabled: boolean
}

const INITIAL_SCHEDULES: Schedule[] = [
  {
    id: 's1',
    name: 'Monday exec pack',
    cadence: 'Weekly · Mon 07:00',
    nextRun: 'Mon 05 Oct, 07:00',
    recipients: 6,
    format: 'PDF',
    enabled: true,
  },
  {
    id: 's2',
    name: 'Churn watchlist',
    cadence: 'Daily · 06:30',
    nextRun: 'Tomorrow, 06:30',
    recipients: 3,
    format: 'CSV',
    enabled: true,
  },
  {
    id: 's3',
    name: 'Board quarterly review',
    cadence: 'Quarterly · 1st',
    nextRun: '1 Jan 2027, 08:00',
    recipients: 11,
    format: 'PDF',
    enabled: false,
  },
]

const CADENCE_OPTIONS = [
  { value: 'daily', label: 'Every day' },
  { value: 'weekly', label: 'Every Monday' },
  { value: 'monthly', label: 'First of the month' },
  { value: 'quarterly', label: 'First of the quarter' },
]

const CADENCE_SUMMARY: Record<string, string> = {
  daily: 'Daily · 07:00',
  weekly: 'Weekly · Mon 07:00',
  monthly: 'Monthly · 1st',
  quarterly: 'Quarterly · 1 Jan',
}

function ReportScheduler() {
  const { copied, copy } = useCopy()
  const [cadence, setCadence] = useState('weekly')
  const [enabled, setEnabled] = useState(true)
  const [recipientInput, setRecipientInput] = useState('')
  const [recipients, setRecipients] = useState<string[]>(['mira@atlas.dev', 'tom.weber@atlas.dev'])
  const [formats, setFormats] = useState<string[]>(['pdf'])
  const [schedules, setSchedules] = useState<Schedule[]>(INITIAL_SCHEDULES)
  const [deleting, setDeleting] = useState<Schedule | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const addRecipient = (): void => {
    const value = recipientInput.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      setRecipientInput('')
      return
    }
    setRecipients((prev) => (prev.includes(value) ? prev : [...prev, value]))
    setRecipientInput('')
  }

  useEffect(() => {
    if (!sending) return
    const timer = window.setTimeout(() => {
      setSending(false)
      setSent(true)
    }, 1100)
    return () => window.clearTimeout(timer)
  }, [sending])

  const columns: Column<Schedule>[] = [
    {
      key: 'name',
      header: 'Report',
      render: (schedule) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-fg">{schedule.name}</p>
          <p className="truncate text-[11px] text-subtle">
            {schedule.cadence} · {schedule.recipients} recipients
          </p>
        </div>
      ),
    },
    {
      key: 'next',
      header: 'Next run',
      className: 'hidden sm:table-cell',
      render: (schedule) => (
        <span className="text-[12px] text-muted tabular-nums">{schedule.nextRun}</span>
      ),
    },
    {
      key: 'format',
      header: 'Format',
      render: (schedule) => (
        <Badge tone="neutral" size="sm">
          {schedule.format}
        </Badge>
      ),
    },
    {
      key: 'enabled',
      header: 'Send',
      align: 'right',
      render: (schedule) => (
        <Switch
          checked={schedule.enabled}
          tone="success"
          aria-label={`Toggle ${schedule.name}`}
          onCheckedChange={(value) =>
            setSchedules((prev) =>
              prev.map((item) => (item.id === schedule.id ? { ...item, enabled: value } : item)),
            )
          }
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (schedule) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={`Actions for ${schedule.name}`}>
              <Ellipsis className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setSending(true)}>
              <Send className="size-4" aria-hidden />
              Run now
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Copy className="size-4" aria-hidden />
              Duplicate cadence
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={() => setDeleting(schedule)}>
              <Trash className="size-4" aria-hidden />
              Delete schedule
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">Schedule a report</CardTitle>
              <CardDescription className="mt-1 text-xs">
                {CADENCE_SUMMARY[cadence]} · delivery is idempotent, retries never duplicate a send.
              </CardDescription>
            </div>
            <Switch checked={enabled} onCheckedChange={setEnabled} tone="success" aria-label="Enable the schedule" />
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Cadence" htmlFor="dv2-sched-cadence">
              <Select size="sm" value={cadence} onValueChange={setCadence} options={CADENCE_OPTIONS} />
            </Field>
            <Field label="Time zone" htmlFor="dv2-sched-tz" hint="Recipients also see it in their own zone.">
              <Select
                size="sm"
                value="cet"
                onValueChange={() => undefined}
                options={[
                  { value: 'cet', label: 'Europe/Berlin (UTC+2)' },
                  { value: 'pst', label: 'America/Los_Angeles (UTC-7)' },
                  { value: 'sst', label: 'Asia/Singapore (UTC+8)' },
                ]}
              />
            </Field>
          </div>

          <Field label="Recipients" htmlFor="dv2-sched-recipient" hint="Press Enter to add a teammate.">
            <div className="flex items-center gap-1.5">
              <Input
                id="dv2-sched-recipient"
                value={recipientInput}
                onChange={(event) => setRecipientInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addRecipient()
                  }
                }}
                placeholder="name@atlas.dev"
                className="h-8 text-[13px]"
              />
              <Button size="icon-sm" variant="outline" aria-label="Add recipient" onClick={addRecipient}>
                <Plus className="size-4" aria-hidden />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {recipients.map((recipient) => (
                <Badge key={recipient} tone="neutral" size="sm">
                  {recipient}
                  <button
                    type="button"
                    aria-label={`Remove ${recipient}`}
                    onClick={() => setRecipients((prev) => prev.filter((item) => item !== recipient))}
                    className="cursor-pointer rounded-xs transition-colors hover:text-danger"
                  >
                    <X className="size-3" aria-hidden />
                  </button>
                </Badge>
              ))}
            </div>
          </Field>

          <div className="space-y-1.5">
            <Label>Attachments</Label>
            <div className="flex flex-wrap gap-3 rounded-md border border-line px-3 py-2">
              {[
                { id: 'pdf', label: 'PDF summary' },
                { id: 'csv', label: 'Raw CSV' },
                { id: 'link', label: 'Dashboard link' },
              ].map((format) => (
                <label key={format.id} className="flex cursor-pointer items-center gap-2 text-[12px] text-muted">
                  <Checkbox
                    checked={formats.includes(format.id)}
                    onCheckedChange={(value) =>
                      setFormats((prev) =>
                        value === true
                          ? [...new Set([...prev, format.id])]
                          : prev.filter((item) => item !== format.id),
                      )
                    }
                  />
                  {format.label}
                </label>
              ))}
            </div>
          </div>

          <Separator label="next sends" />

          <ol className="space-y-1.5">
            {[
              { label: 'Mon 05 Oct', note: 'Full pack with 14 charts' },
              { label: 'Mon 12 Oct', note: 'Full pack with 14 charts' },
              { label: 'Mon 19 Oct', note: 'Quarterly appendix included' },
            ].map((item, index) => (
              <li key={item.label} className="flex items-center gap-2 text-[12px]">
                <Badge tone={index === 0 ? 'primary' : 'neutral'} size="sm">
                  {item.label}
                </Badge>
                <span className="truncate text-muted">{item.note}</span>
              </li>
            ))}
          </ol>

          {recipients.length === 0 ? (
            <Alert tone="warning" title="Add at least one recipient">
              A schedule with nobody to send to fails silently at 07:00.
            </Alert>
          ) : null}

          {sent ? (
            <Alert
              tone="success"
              title="Test report sent"
              icon={<CircleCheck className="mt-0.5 size-4 text-success" aria-hidden />}
            >
              Delivered to {recipients.length} {recipients.length === 1 ? 'person' : 'people'} in 1.4 seconds.
            </Alert>
          ) : null}

          <DataTable
            columns={columns}
            rows={schedules}
            empty={
              <EmptyState
                className="py-8"
                icon={<CalendarClock className="size-5" aria-hidden />}
                title="No saved schedules"
                description="Save this cadence to start delivering."
              />
            }
          />
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-3">
          <Button size="xs" variant="ghost" loading={sending} onClick={() => setSending(true)}>
            <Send className="size-3.5" aria-hidden />
            Send a test
          </Button>
          <div className="flex items-center gap-2">
            <Button
              size="xs"
              variant="outline"
              onClick={() => void copy('https://atlas.dev/reports/weekly-exec-pack-2026-10-05')}
            >
              {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
              {copied ? 'Copied' : 'Copy link'}
            </Button>
            <Button size="xs" disabled={!enabled || recipients.length === 0}>
              <CalendarClock className="size-3.5" aria-hidden />
              Save schedule
            </Button>
          </div>
        </CardFooter>
      </Card>

      <AlertDialog open={deleting !== null} onOpenChange={(value) => { if (!value) setDeleting(null) }}>
        <AlertDialogContent>
          <div className="space-y-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-danger/15 text-danger">
              <Trash className="size-4" aria-hidden />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-fg">Delete “{deleting?.name ?? ''}”?</h2>
              <p className="text-[13px] leading-relaxed text-muted">
                Nobody will receive this report again. Past deliveries stay where they are.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deleting) setSchedules((prev) => prev.filter((item) => item.id !== deleting.id))
                  setDeleting(null)
                }}
              >
                Delete schedule
              </AlertDialogAction>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

interface PlanFilter {
  id: string
  label: string
  count: number
  revenue: number
  share: number
}

const PLAN_FILTERS: PlanFilter[] = [
  { id: 'starter', label: 'Starter', count: 1284, revenue: 204800, share: 84 },
  { id: 'growth', label: 'Growth', count: 642, revenue: 148600, share: 62 },
  { id: 'scale', label: 'Scale', count: 318, revenue: 94200, share: 41 },
  { id: 'enterprise', label: 'Enterprise', count: 96, revenue: 38600, share: 26 },
]

const RAIL_STATS = [
  { id: 'mrr', label: 'MRR', value: '$486,200', progress: 78, good: true },
  { id: 'signups', label: 'New accounts', value: '412', progress: 54, good: true },
  { id: 'churn', label: 'Churned MRR', value: '−$18,400', progress: 31, good: false },
]

function DashboardFilterRail() {
  const narrow = useMediaQuery('(max-width: 639px)')
  const [open, setOpen] = useState(!narrow)
  const [plans, setPlans] = useState<string[]>(['growth', 'scale'])
  const [trials, setTrials] = useState(true)
  const [testAccounts, setTestAccounts] = useState(false)
  const [region, setRegion] = useState('all')
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d')
  const [seats, setSeats] = useState<number[]>([5, 40])

  useEffect(() => {
    setOpen(!narrow)
  }, [narrow])

  const activeFilters = plans.length + (trials ? 1 : 0) + (testAccounts ? 1 : 0) + (region === 'all' ? 0 : 1)

  return (
    <div className="w-full">
      <Card>
        <Collapsible open={open} onOpenChange={setOpen}>
          <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <SlidersHorizontal className="size-3.5 text-primary" aria-hidden />
              <h3 className="truncate font-display text-sm font-semibold text-fg">Growth board</h3>
              {activeFilters > 0 ? (
                <Badge tone="primary" size="sm">
                  {activeFilters} filters
                </Badge>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Segmented
                size="sm"
                value={range}
                onChange={setRange}
                options={[
                  { value: '7d', label: '7d' },
                  { value: '30d', label: '30d' },
                  { value: '90d', label: '90d' },
                ]}
              />
              <CollapsibleTrigger asChild>
                <Button
                  size="icon-sm"
                  variant="outline"
                  aria-label={open ? 'Hide the filter rail' : 'Show the filter rail'}
                >
                  {open ? (
                    <PanelLeftClose className="size-4" aria-hidden />
                  ) : (
                    <PanelLeftOpen className="size-4" aria-hidden />
                  )}
                </Button>
              </CollapsibleTrigger>
            </div>
          </div>

          <div className="grid sm:grid-cols-[13.5rem,1fr]">
            <CollapsibleContent className="border-b border-line sm:border-r sm:border-b-0">
              <div className="space-y-3.5 p-3">
                <div className="space-y-1.5">
                  <Label>Plan</Label>
                  {PLAN_FILTERS.map((plan) => (
                    <label key={plan.id} className="flex cursor-pointer items-center gap-2 text-[12px] text-muted">
                      <Checkbox
                        checked={plans.includes(plan.id)}
                        onCheckedChange={(value) =>
                          setPlans((prev) =>
                            value === true ? [...prev, plan.id] : prev.filter((item) => item !== plan.id),
                          )
                        }
                      />
                      <span className="min-w-0 flex-1 truncate">{plan.label}</span>
                      <span className="font-mono text-[10px] text-subtle tabular-nums">{nf.format(plan.count)}</span>
                    </label>
                  ))}
                </div>

                <Separator />

                <div className="space-y-1.5">
                  <Label htmlFor="dv2-rail-region">Region</Label>
                  <Select
                    size="sm"
                    value={region}
                    onValueChange={setRegion}
                    options={[
                      { value: 'all', label: 'All regions' },
                      { value: 'na', label: 'North America' },
                      { value: 'eu', label: 'Europe' },
                      { value: 'apac', label: 'Asia Pacific' },
                    ]}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="dv2-rail-seats">Seats between</Label>
                    <span className="font-mono text-[10px] text-subtle tabular-nums">
                      {seats[0]} and {seats[1]}
                    </span>
                  </div>
                  <Slider
                    id="dv2-rail-seats"
                    value={seats}
                    onValueChange={setSeats}
                    min={1}
                    max={200}
                    step={1}
                  />
                </div>

                <Separator />

                <SwitchField
                  label="Include trials"
                  description="Accounts in their first 14 days"
                  checked={trials}
                  onCheckedChange={setTrials}
                />
                <SwitchField
                  label="Hide test accounts"
                  description="Strips atlas_demo and internal orgs"
                  checked={testAccounts}
                  onCheckedChange={setTestAccounts}
                />

                <Button
                  size="xs"
                  variant="outline"
                  block
                  onClick={() => {
                    setPlans([])
                    setTrials(false)
                    setTestAccounts(false)
                    setRegion('all')
                    setSeats([1, 200])
                  }}
                >
                  Reset filters
                </Button>
              </div>
            </CollapsibleContent>

            <div className="space-y-3 p-3">
              <div className="grid gap-2 sm:grid-cols-3">
                {RAIL_STATS.map((stat) => (
                  <div key={stat.id} className="rounded-md border border-line bg-surface-2/40 p-2.5">
                    <p className="text-[10px] tracking-[0.12em] text-subtle uppercase">{stat.label}</p>
                    <p className="mt-1 font-display text-base leading-none font-semibold text-fg tabular-nums">
                      {stat.value}
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <Progress value={stat.progress} tone={stat.good ? 'primary' : 'danger'} className="h-1" />
                      <span className="font-mono text-[10px] text-subtle tabular-nums">{stat.progress}%</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-md border border-line p-2.5">
                <p className="text-[10px] tracking-[0.12em] text-subtle uppercase">Revenue by plan</p>
                <ul className="mt-2 space-y-1.5">
                  {PLAN_FILTERS.map((plan) => (
                    <li key={plan.id} className="flex items-center gap-2">
                      <span className="w-20 shrink-0 truncate text-[12px] text-muted">{plan.label}</span>
                      <Progress value={plan.share} className="h-1.5 flex-1" />
                      <span className="w-16 shrink-0 text-right font-mono text-[11px] text-fg tabular-nums">
                        {usd.format(plan.revenue)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <Timeline
                className="space-y-3"
                items={[
                  { time: '09:40', title: 'Warehouse sync finished', description: '1.2B rows in 3m 12s, no backfill' },
                  { time: '08:05', title: 'Billing export ready', description: 'September invoice run complete' },
                  { time: '06:00', title: 'Retention model retrained', description: 'Week 36 features, MAPE 4.1%' },
                ]}
              />
            </div>
          </div>
        </Collapsible>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-[11px] text-subtle">
          <span className="flex items-center gap-1.5">
            <Filter className="size-3" aria-hidden />
            Filters apply to every panel on this board
          </span>
          <span className="flex items-center gap-1.5">
            <Bell className="size-3" aria-hidden />
            Alerts on <Kbd>R</Kbd>
          </span>
        </div>
      </Card>
    </div>
  )
}

interface KpiMetric {
  id: string
  label: string
  short: string
  current: number
  previous: number
  lastYear: number
  target: number
  invert: boolean
  breakdown: { name: string; contribution: number; share: number }[]
}

const KPI_METRICS: KpiMetric[] = [
  {
    id: 'mrr',
    label: 'Monthly recurring revenue',
    short: 'MRR',
    current: 486200,
    previous: 452700,
    lastYear: 388400,
    target: 470000,
    invert: false,
    breakdown: [
      { name: 'Starter', contribution: 4200, share: 18 },
      { name: 'Growth', contribution: 18600, share: 46 },
      { name: 'Scale', contribution: 14200, share: 34 },
      { name: 'Enterprise', contribution: -2600, share: 8 },
    ],
  },
  {
    id: 'arpa',
    label: 'Average revenue per account',
    short: 'ARPA',
    current: 1484,
    previous: 1402,
    lastYear: 1218,
    target: 1450,
    invert: false,
    breakdown: [
      { name: 'Starter', contribution: 6, share: 12 },
      { name: 'Growth', contribution: 34, share: 38 },
      { name: 'Scale', contribution: 52, share: 54 },
      { name: 'Enterprise', contribution: -10, share: 10 },
    ],
  },
  {
    id: 'expansion',
    label: 'Expansion revenue',
    short: 'Expansion',
    current: 84200,
    previous: 73900,
    lastYear: 58400,
    target: 90000,
    invert: false,
    breakdown: [
      { name: 'Starter', contribution: 1200, share: 8 },
      { name: 'Growth', contribution: 26800, share: 44 },
      { name: 'Scale', contribution: 41200, share: 72 },
      { name: 'Enterprise', contribution: 15000, share: 26 },
    ],
  },
  {
    id: 'churn',
    label: 'Gross revenue churn',
    short: 'Churn',
    current: 46200,
    previous: 38900,
    lastYear: 52100,
    target: 40000,
    invert: true,
    breakdown: [
      { name: 'Starter', contribution: 6400, share: 42 },
      { name: 'Growth', contribution: 18200, share: 68 },
      { name: 'Scale', contribution: 14600, share: 54 },
      { name: 'Enterprise', contribution: 7000, share: 26 },
    ],
  },
]

function KpiComparisonCard() {
  const [metricId, setMetricId] = useState('mrr')
  const [basis, setBasis] = useState<'previous' | 'lastYear'>('previous')
  const [overlay, setOverlay] = useState(true)

  const metric = KPI_METRICS.find((item) => item.id === metricId) ?? KPI_METRICS[0]
  const comparison = basis === 'previous' ? metric.previous : metric.lastYear
  const change = ((metric.current - comparison) / comparison) * 100
  const good = metric.invert ? change <= 0 : change >= 0
  const targetGap = ((metric.current - metric.target) / metric.target) * 100
  const max = Math.max(metric.current, comparison, metric.target)
  const money = metric.id !== 'arpa'

  const format = (value: number): string => (money ? usd.format(value) : usd2.format(value))

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">{metric.label}</CardTitle>
              <CardDescription className="mt-1 text-xs">
                Q3 2026 against {basis === 'previous' ? 'Q2 2026' : 'Q3 2025'} · plan {format(metric.target)}
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={metricId}
              onChange={setMetricId}
              options={KPI_METRICS.map((item) => ({ value: item.id, label: item.short }))}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-display text-2xl leading-none font-semibold text-fg tabular-nums">
                {format(metric.current)}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <Badge tone={good ? 'success' : 'danger'} size="sm" className="tabular-nums">
                  {change >= 0 ? (
                    <ArrowUpRight className="size-3" aria-hidden />
                  ) : (
                    <ArrowDownRight className="size-3" aria-hidden />
                  )}
                  {signed(change)}
                </Badge>
                <span className="text-[11px] text-subtle">
                  versus {format(comparison)} {basis === 'previous' ? 'last quarter' : 'a year ago'}
                </span>
              </div>
            </div>
            <Popover>
              <PopoverTrigger asChild>
                <Button size="xs" variant="outline">
                  <Layers className="size-3.5" aria-hidden />
                  Breakdown
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64">
                <p className="text-[13px] font-medium text-fg">Change by plan</p>
                <ul className="mt-2 space-y-2">
                  {metric.breakdown.map((row) => (
                    <li key={row.name} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-muted">{row.name}</span>
                        <span
                          className={cn(
                            'font-mono tabular-nums',
                            row.contribution >= 0 ? 'text-success' : 'text-danger',
                          )}
                        >
                          {row.contribution >= 0 ? '+' : '−'}
                          {format(Math.abs(row.contribution))}
                        </span>
                      </div>
                      <Progress
                        value={Math.min(100, row.share)}
                        tone={row.contribution >= 0 ? 'primary' : 'danger'}
                        className="h-1"
                      />
                    </li>
                  ))}
                </ul>
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted">Current period</span>
                <span className="font-mono text-fg tabular-nums">{format(metric.current)}</span>
              </div>
              <Progress value={(metric.current / max) * 100} className="h-2" />
            </div>
            {overlay ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted">
                    {basis === 'previous' ? 'Previous period' : 'Same period last year'}
                  </span>
                  <span className="font-mono text-subtle tabular-nums">{format(comparison)}</span>
                </div>
                <Progress value={(comparison / max) * 100} tone="accent" className="h-2" />
              </div>
            ) : null}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted">Plan target</span>
                <span className="font-mono text-subtle tabular-nums">{format(metric.target)}</span>
              </div>
              <Progress value={(metric.target / max) * 100} tone="warning" className="h-2" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-2/40 px-2.5 py-2">
            <span className="flex items-center gap-2 text-[11px]">
              <Toggle
                pressed={overlay}
                onPressedChange={setOverlay}
                aria-label="Show the comparison bar"
              />
              <span className="text-muted">Overlay comparison</span>
            </span>
            <Segmented
              size="sm"
              value={basis}
              onChange={setBasis}
              options={[
                { value: 'previous', label: 'Prev quarter' },
                { value: 'lastYear', label: 'Last year' },
              ]}
            />
          </div>

          <p className="flex items-start gap-1.5 text-[11px] text-subtle">
            <Target className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {targetGap >= 0
              ? `Beats plan by ${Math.abs(targetGap).toFixed(1)}%. Two upgrades closed the gap this week.`
              : `Misses plan by ${Math.abs(targetGap).toFixed(1)}%. Expansion inside Growth is the whole gap.`}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

type ExportStatus = 'running' | 'ready'

interface ExportJob {
  id: string
  label: string
  format: string
  progress: number
  status: ExportStatus
  size: string
  rows: string
}

interface HistoryRow {
  id: string
  name: string
  format: string
  size: string
  rows: string
  created: string
  status: 'Ready' | 'Failed' | 'Expired'
}

const INITIAL_HISTORY: HistoryRow[] = [
  {
    id: 'h1',
    name: 'billing_transactions_2026-09',
    format: 'Parquet',
    size: '184 MB',
    rows: '2.4M',
    created: '1 Oct, 06:12',
    status: 'Ready',
  },
  {
    id: 'h2',
    name: 'session_replay_index_2026-09',
    format: 'CSV',
    size: '2.1 GB',
    rows: '18.6M',
    created: '1 Oct, 06:04',
    status: 'Failed',
  },
  {
    id: 'h3',
    name: 'cohort_retention_2026-q3',
    format: 'XLSX',
    size: '412 KB',
    rows: '9.2K',
    created: '30 Sep, 18:44',
    status: 'Ready',
  },
  {
    id: 'h4',
    name: 'warehouse_events_2026-08',
    format: 'Parquet',
    size: '—',
    rows: '—',
    created: '1 Sep, 06:10',
    status: 'Expired',
  },
]

const EXPORT_FORMATS = [
  { value: 'csv', label: 'CSV' },
  { value: 'xlsx', label: 'XLSX' },
  { value: 'json', label: 'JSON' },
  { value: 'parquet', label: 'Parquet' },
]

function ExportCentre() {
  const { copied, copy } = useCopy()
  const [dataset, setDataset] = useState('events')
  const [format, setFormat] = useState('csv')
  const [range, setRange] = useState<'30d' | '90d' | '12m'>('90d')
  const [headers, setHeaders] = useState(true)
  const [gzip, setGzip] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const [split, setSplit] = useState(false)
  const [jobs, setJobs] = useState<ExportJob[]>([])
  const [history, setHistory] = useState<HistoryRow[]>(INITIAL_HISTORY)
  const [deleting, setDeleting] = useState<HistoryRow | null>(null)
  const counter = useRef(0)

  const running = jobs.some((job) => job.status === 'running')

  useInterval(
    () => {
      setJobs((prev) =>
        prev.map((job) =>
          job.status === 'running' ? { ...job, progress: Math.min(100, job.progress + 12) } : job,
        ),
      )
    },
    running ? 420 : null,
  )

  useEffect(() => {
    const finished = jobs.filter((job) => job.status === 'running' && job.progress >= 100)
    if (finished.length === 0) return
    setJobs((prev) =>
      prev.map((job) =>
        job.status === 'running' && job.progress >= 100 ? { ...job, status: 'ready' } : job,
      ),
    )
    setHistory((prev) => [
      ...finished
        .filter((job) => !prev.some((row) => row.id === job.id))
        .map((job) => ({
          id: job.id,
          name: job.label,
          format: job.format.toUpperCase(),
          size: job.size,
          rows: job.rows,
          created: 'Just now',
          status: 'Ready' as const,
        })),
      ...prev,
    ])
  }, [jobs])

  const start = (): void => {
    counter.current += 1
    setJobs((prev) => [
      {
        id: `x-${counter.current}`,
        label: `${dataset}_${range}`,
        format,
        progress: 8,
        status: 'running',
        size: format === 'csv' && !gzip ? '38.6 MB' : '4.2 MB',
        rows: format === 'csv' ? '128K' : '18.4K',
      },
      ...prev,
    ])
  }

  const columns: Column<HistoryRow>[] = [
    {
      key: 'name',
      header: 'Export',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-mono text-[11px] text-fg">{row.name}</p>
          <p className="text-[10px] text-subtle">
            {row.created} · {row.rows} rows
          </p>
        </div>
      ),
    },
    {
      key: 'format',
      header: 'Format',
      render: (row) => (
        <Badge tone="neutral" size="sm">
          <FileSpreadsheet className="size-3" aria-hidden />
          {row.format}
        </Badge>
      ),
    },
    {
      key: 'size',
      header: 'Size',
      align: 'right',
      className: 'hidden sm:table-cell',
      render: (row) => <span className="font-mono text-[11px] text-muted tabular-nums">{row.size}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (row) => (
        <Badge size="sm" tone={row.status === 'Ready' ? 'success' : row.status === 'Failed' ? 'danger' : 'neutral'}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={`Actions for ${row.name}`}>
              <Ellipsis className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={() => void copy(`https://exports.atlas.dev/${row.id}.${row.format.toLowerCase()}`)}
            >
              {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              Copy signed link
            </DropdownMenuItem>
            <DropdownMenuItem>
              <RefreshCw className="size-4" aria-hidden />
              Re-run with same options
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={() => setDeleting(row)}>
              <Trash className="size-4" aria-hidden />
              Delete export
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  const rowEstimate = range === '30d' ? 128000 : range === '90d' ? 412000 : 1840000

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm">Export centre</CardTitle>
              <CardDescription className="mt-1 text-xs">
                Signed links that expire after 24 hours · about {nf.format(rowEstimate)} rows in range
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={range}
              onChange={setRange}
              options={[
                { value: '30d', label: '30d' },
                { value: '90d', label: '90d' },
                { value: '12m', label: '12m' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Dataset" htmlFor="dv2-export-dataset">
              <Select
                size="sm"
                value={dataset}
                onValueChange={setDataset}
                options={[
                  { value: 'events', label: 'Warehouse events' },
                  { value: 'billing', label: 'Billing transactions' },
                  { value: 'cohorts', label: 'Cohort retention' },
                  { value: 'replay', label: 'Session replay index' },
                ]}
              />
            </Field>
            <div className="space-y-1.5">
              <Label>Format</Label>
              <RadioGroup
                value={format}
                onValueChange={setFormat}
                className="grid grid-cols-2 gap-1.5 rounded-md border border-line px-2.5 py-2"
              >
                {EXPORT_FORMATS.map((option) => (
                  <RadioItem key={option.value} value={option.value}>
                    {option.label}
                  </RadioItem>
                ))}
              </RadioGroup>
            </div>
          </div>

          <div className="grid gap-x-4 gap-y-1 rounded-md border border-line px-3 py-1 sm:grid-cols-2">
            <SwitchField
              label="Include headers"
              description="Column names in the first row"
              checked={headers}
              onCheckedChange={setHeaders}
            />
            <SwitchField
              label="Gzip compression"
              description="Roughly nine times smaller files"
              checked={gzip}
              onCheckedChange={setGzip}
            />
            <SwitchField
              label="Split by day"
              description="One file per day, delivered zipped"
              checked={split}
              onCheckedChange={setSplit}
            />
            <SwitchField
              label="Include soft-deleted rows"
              description="Adds a deleted_at column"
              checked={deleted}
              onCheckedChange={setDeleted}
            />
          </div>

          {rowEstimate > 1000000 ? (
            <Alert tone="warning" title="Large export">
              This range exceeds 1M rows. Expect two to four minutes, and we will email you when it is ready.
            </Alert>
          ) : null}

          {jobs.length > 0 ? (
            <ul className="space-y-1.5">
              {jobs.map((job) => (
                <li key={job.id} className="rounded-md border border-line p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <FileSpreadsheet className="size-3.5 shrink-0 text-primary" aria-hidden />
                      <span className="truncate font-mono text-[11px] text-fg">{job.label}</span>
                      <Badge tone={job.status === 'ready' ? 'success' : 'info'} size="sm">
                        {job.status === 'ready' ? 'Ready' : `${job.progress}%`}
                      </Badge>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-subtle tabular-nums">
                      {job.format.toUpperCase()} · {job.size}
                    </span>
                  </div>
                  <Progress
                    value={job.progress}
                    indeterminate={job.status === 'running' && job.progress < 12}
                    className="mt-1.5 h-1"
                  />
                </li>
              ))}
            </ul>
          ) : null}

          <DataTable
            columns={columns}
            rows={history}
            empty={
              <EmptyState
                className="py-8"
                icon={<Inbox className="size-5" aria-hidden />}
                title="No exports yet"
                description="Run an export and it will appear here with a signed link."
              />
            }
          />
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-3">
          <span className="flex items-center gap-1.5 text-[11px] text-subtle">
            <LifeBuoy className="size-3.5" aria-hidden />
            Exports expire 24 hours after creation
          </span>
          <Button size="sm" onClick={start} loading={running}>
            <Download className="size-4" aria-hidden />
            Start export
          </Button>
        </CardFooter>
      </Card>

      <AlertDialog open={deleting !== null} onOpenChange={(value) => { if (!value) setDeleting(null) }}>
        <AlertDialogContent>
          <div className="space-y-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-warning/15 text-warning">
              <Trash className="size-4" aria-hidden />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-fg">Delete this export?</h2>
              <p className="text-[13px] leading-relaxed text-muted">
                <span className="font-mono text-xs">{deleting?.name ?? ''}</span> and its signed link stop working
                immediately.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deleting) setHistory((prev) => prev.filter((row) => row.id !== deleting.id))
                  setDeleting(null)
                }}
              >
                Delete export
              </AlertDialogAction>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'dv2-live-metrics-strip',
    name: { zh: '实时指标条', en: 'Live Metrics Strip' },
    description: {
      zh: '四个运营指标按固定节拍推流刷新，并保留滚动波形',
      en: 'Four operating metrics stream on a fixed tick, each keeping a rolling sparkline and a pause control',
    },
    category: 'data-view',
    tags: ['realtime', 'kpi', 'streaming'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-dropdown-menu', '@radix-ui/react-tooltip'],
    demo: LiveMetricsStrip,
  },
  {
    id: 'dv2-revenue-breakdown-compare',
    name: { zh: '收入构成与同期对比', en: 'Revenue Breakdown With Period Comparison' },
    description: {
      zh: '按收入科目列出本期、上期与变化率，最后汇总为总额',
      en: 'Revenue lines listed with current, prior and change columns that roll up into a single total',
    },
    category: 'data-view',
    tags: ['revenue', 'table', 'comparison'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-accordion'],
    demo: RevenueBreakdown,
  },
  {
    id: 'dv2-traffic-source-table',
    name: { zh: '流量来源表', en: 'Traffic Source Table' },
    description: {
      zh: '每行带迷你波形与占比条，可切换指标并按渠道过滤',
      en: 'Per-row sparklines and share bars with a metric toggle and a channel filter',
    },
    category: 'data-view',
    tags: ['traffic', 'table', 'sparkline'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-select', '@radix-ui/react-tooltip'],
    demo: TrafficSourceTable,
  },
  {
    id: 'dv2-conversion-funnel-dropoff',
    name: { zh: '转化漏斗与流失标注', en: 'Conversion Funnel With Drop-Off Callouts' },
    description: {
      zh: '逐级展示人数、占比与流失原因，并按设备切换统计口径',
      en: 'Stage counts, shares and drop-off reasons per step, recomputed for the chosen device split',
    },
    category: 'data-view',
    tags: ['funnel', 'dropoff', 'segments'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-tooltip'],
    demo: ConversionFunnel,
  },
  {
    id: 'dv2-churn-retention-pair',
    name: { zh: '流失与留存卡片组', en: 'Churn And Retention Card Pair' },
    description: {
      zh: '双卡并置流失率与净留存率，共享时间窗与统计口径开关',
      en: 'A paired layout for churn and net retention sharing one time window and one basis switch',
    },
    category: 'data-view',
    tags: ['retention', 'churn', 'kpi'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-tooltip'],
    demo: ChurnRetentionPair,
  },
  {
    id: 'dv2-support-heatmap',
    name: { zh: '客服热力图', en: 'Support Volume Heatmap' },
    description: {
      zh: '星期与小时构成的热力网格，峰值格高亮并给出排班建议',
      en: 'A weekday-by-hour grid that highlights the peak cell and suggests how to staff it',
    },
    category: 'data-view',
    tags: ['heatmap', 'support', 'grid'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-tooltip', '@radix-ui/react-select'],
    demo: SupportHeatmap,
  },
  {
    id: 'dv2-campaign-performance-table',
    name: { zh: '广告活动效果表', en: 'Campaign Performance Table' },
    description: {
      zh: '可排序的投放与 ROAS 列、分页，以及选中行后的预算进度',
      en: 'Sortable spend and ROAS columns with pagination and a pacing panel once a row is selected',
    },
    category: 'data-view',
    tags: ['campaign', 'table', 'sorting'],
    engines: ['css'],
    deps: [],
    demo: CampaignTable,
  },
  {
    id: 'dv2-revenue-forecast-band',
    name: { zh: '收入预测与置信带', en: 'Revenue Forecast With Confidence Band' },
    description: {
      zh: '堆叠面积绘制 80% 置信区间，实际值与预测值用不同线型区分',
      en: 'A stacked area draws the 80% interval while actuals and forecasts use distinct strokes',
    },
    category: 'data-view',
    tags: ['forecast', 'chart', 'band'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: RevenueForecast,
  },
  {
    id: 'dv2-geo-performance-list',
    name: { zh: '地区表现列表', en: 'Geo Performance List' },
    description: {
      zh: '可滚动的国家列表，条形表示份额，选中后展示趋势详情',
      en: 'A scrollable market list with share bars and a trend panel for whichever row is selected',
    },
    category: 'data-view',
    tags: ['geo', 'list', 'bars'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-scroll-area', '@radix-ui/react-select'],
    demo: GeoPerformanceList,
  },
  {
    id: 'dv2-device-breakdown-donut',
    name: { zh: '设备构成环形图', en: 'Device Breakdown Donut' },
    description: {
      zh: '环形图与图例双向联动，中心读数跟随悬停切片变化',
      en: 'The donut and its legend highlight each other while the centre readout follows the hover',
    },
    category: 'data-view',
    tags: ['donut', 'legend', 'devices'],
    engines: ['recharts'],
    deps: ['recharts'],
    demo: DeviceBreakdownDonut,
  },
  {
    id: 'dv2-journey-flow',
    name: { zh: '用户旅程流向图', en: 'User Journey Sankey Flow' },
    description: {
      zh: '桑基图呈现六步转化路径，并用表格补齐每步转化率',
      en: 'A sankey lays out the six-step path and a table completes it with per-step conversion',
    },
    category: 'data-view',
    tags: ['sankey', 'journey', 'flow'],
    engines: ['recharts', 'radix'],
    deps: ['recharts', '@radix-ui/react-tabs'],
    demo: JourneyFlow,
  },
  {
    id: 'dv2-cohort-retention-chart',
    name: { zh: '同期群留存图', en: 'Cohort Retention Chart' },
    description: {
      zh: '按周堆叠留存与流失百分比，并可切换到收入口径',
      en: 'Retention stacks against churn week by week, with a switch to the revenue lens',
    },
    category: 'data-view',
    tags: ['cohort', 'retention', 'stacked'],
    engines: ['recharts', 'radix'],
    deps: ['recharts', '@radix-ui/react-select'],
    demo: CohortRetentionChart,
  },
  {
    id: 'dv2-anomaly-alert-panel',
    name: { zh: '异常告警面板', en: 'Anomaly Detection Alert Panel' },
    description: {
      zh: '按严重度分档的告警列表，选中后展开检测时间线与处置动作',
      en: 'Severity-bucketed alerts that expand into a detection timeline with resolution actions',
    },
    category: 'data-view',
    tags: ['anomaly', 'alerts', 'severity'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-tabs', '@radix-ui/react-select'],
    demo: AnomalyAlertPanel,
  },
  {
    id: 'dv2-query-builder-nested',
    name: { zh: '嵌套条件查询构建器', en: 'Query Builder With Nested Conditions' },
    description: {
      zh: '可递归嵌套条件组，实时生成过滤描述、SQL 与运行结果',
      en: 'Recursively nested condition groups derive a filter preview, SQL and a result set',
    },
    category: 'data-view',
    tags: ['query', 'nested', 'builder'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-accordion', '@radix-ui/react-select'],
    demo: QueryBuilder,
  },
  {
    id: 'dv2-report-scheduler',
    name: { zh: '报表调度器', en: 'Report Scheduler' },
    description: {
      zh: '节奏、收件人与附件格式组合成计划，并与已保存调度并列',
      en: 'Cadence, recipients and attachment formats compose a schedule beside the saved ones',
    },
    category: 'data-view',
    tags: ['scheduler', 'email', 'forms'],
    engines: ['css', 'radix'],
    deps: [
      '@radix-ui/react-select',
      '@radix-ui/react-checkbox',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-alert-dialog',
    ],
    demo: ReportScheduler,
  },
  {
    id: 'dv2-dashboard-filter-rail',
    name: { zh: '可折叠筛选栏仪表盘', en: 'Dashboard With Collapsible Filter Rail' },
    description: {
      zh: '左侧筛选栏可折叠，窄屏自动收起并保持指标区可读',
      en: 'A collapsible rail drives the panels and folds away automatically on narrow viewports',
    },
    category: 'data-view',
    tags: ['dashboard', 'filters', 'layout'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-collapsible', '@radix-ui/react-slider', '@radix-ui/react-select'],
    demo: DashboardFilterRail,
  },
  {
    id: 'dv2-kpi-comparison-card',
    name: { zh: 'KPI 对比卡', en: 'KPI Comparison Card' },
    description: {
      zh: '当前值、上期与目标三条轨道对比，并用浮层拆解变化来源',
      en: 'Current, comparison and target tracks sit side by side with a popover source breakdown',
    },
    category: 'data-view',
    tags: ['kpi', 'comparison', 'popover'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-popover', '@radix-ui/react-toggle'],
    demo: KpiComparisonCard,
  },
  {
    id: 'dv2-export-centre',
    name: { zh: '导出中心', en: 'Export Centre' },
    description: {
      zh: '格式与选项生成导出任务，实时进度完成后写入历史记录',
      en: 'Format and option choices queue an export whose progress lands in the history table',
    },
    category: 'data-view',
    tags: ['export', 'queue', 'history'],
    engines: ['css', 'radix'],
    deps: [
      '@radix-ui/react-radio-group',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-alert-dialog',
    ],
    demo: ExportCentre,
  },
]

export default entries