import { Fragment, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  CircleAlert,
  Clock,
  FileArchive,
  FileCode,
  FileImage,
  FileText,
  Minus,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react'
import type { ReactElement } from 'react'
import type { EntryDraft } from '@/lib/registry/types'
import { Avatar, Badge, Button, Progress, Skeleton } from '@/components/ui/primitives'
import { Checkbox, Input } from '@/components/ui/inputs'
import { DataTable, EmptyState, Pagination, Timeline, tableVariants } from '@/components/ui/data'
import type { Column } from '@/components/ui/data'
import { useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const integer = new Intl.NumberFormat('en-US')

const HEAD = 'px-2.5 py-1 text-[10px]'
const CELL = 'px-2.5 py-1 text-[12px]'
const TIGHT_CELL = 'px-2.5 py-0.5 text-[12px]'

function relativeTime(minutes: number): string {
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days}d ago`
  return `${Math.round(days / 7)}w ago`
}

function Sparkline({
  points,
  className,
}: {
  points: number[]
  className?: string
}): ReactElement {
  const max = Math.max(...points)
  const min = Math.min(...points)
  const span = max - min || 1
  const step = 100 / (points.length - 1)
  const coords = points
    .map(
      (value, index) =>
        `${(index * step).toFixed(2)},${(22 - ((value - min) / span) * 18 - 2).toFixed(2)}`,
    )
    .join(' ')
  return (
    <svg
      viewBox="0 0 100 24"
      preserveAspectRatio="none"
      className={cn('h-6 w-full text-primary', className)}
      aria-hidden
    >
      <polyline
        points={coords}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Delta({ value, suffix = '%' }: { value: number; suffix?: string }): ReactElement {
  const up = value >= 0
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-[11px] leading-none font-medium tabular-nums',
        up ? 'text-success' : 'text-danger',
      )}
    >
      {up ? (
        <TrendingUp className="size-3" aria-hidden />
      ) : (
        <TrendingDown className="size-3" aria-hidden />
      )}
      {up ? '+' : ''}
      {value.toFixed(1)}
      {suffix}
    </span>
  )
}

function SortHeader({
  label,
  active,
  ascending,
  onClick,
}: {
  label: string
  active: boolean
  ascending: boolean
  onClick: () => void
}): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex items-center gap-1 transition-colors hover:text-primary"
    >
      <span>{label}</span>
      {active ? (
        ascending ? (
          <ArrowUp className="size-3 text-primary" aria-hidden />
        ) : (
          <ArrowDown className="size-3 text-primary" aria-hidden />
        )
      ) : (
        <ArrowUpDown
          className="size-3 opacity-40 transition-opacity group-hover:opacity-90"
          aria-hidden
        />
      )}
    </button>
  )
}

interface ServiceRow {
  id: string
  service: string
  region: string
  p95: number
  state: 'Healthy' | 'Degraded' | 'Down'
}

const SERVICES: ServiceRow[] = [
  { id: 'svc-1', service: 'checkout-api', region: 'eu-west-1', p95: 142, state: 'Healthy' },
  { id: 'svc-2', service: 'ledger-worker', region: 'us-east-1', p95: 96, state: 'Healthy' },
  { id: 'svc-3', service: 'search-index', region: 'ap-south-1', p95: 218, state: 'Degraded' },
  { id: 'svc-4', service: 'notify-fanout', region: 'us-west-2', p95: 74, state: 'Healthy' },
]

type ServiceSortKey = 'service' | 'region' | 'p95'

function SortableServiceTable(): ReactElement {
  const [sortKey, setSortKey] = useState<ServiceSortKey>('p95')
  const [ascending, setAscending] = useState(true)
  const [selected, setSelected] = useState<string[]>(['svc-2'])

  const rows = useMemo(() => {
    const next = [...SERVICES]
    next.sort((a, b) => {
      const left = a[sortKey]
      const right = b[sortKey]
      const result =
        typeof left === 'string' && typeof right === 'string'
          ? left.localeCompare(right)
          : Number(left) - Number(right)
      return ascending ? result : -result
    })
    return next
  }, [sortKey, ascending])

  const toggleSort = (key: ServiceSortKey): void => {
    if (key === sortKey) {
      setAscending((value) => !value)
      return
    }
    setSortKey(key)
    setAscending(true)
  }

  const toggleRow = (id: string): void => {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    )
  }

  const allSelected = selected.length === SERVICES.length
  const someSelected = selected.length > 0 && !allSelected

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full overflow-hidden rounded-md border border-line">
        <table className={tableVariants.base}>
          <thead className="bg-surface-2/60">
            <tr>
              <th scope="col" className={cn(tableVariants.head, HEAD, 'w-8')}>
                <Checkbox
                  checked={allSelected}
                  indeterminate={someSelected}
                  onCheckedChange={() =>
                    setSelected(allSelected ? [] : SERVICES.map((row) => row.id))
                  }
                  aria-label="Select all services"
                />
              </th>
              <th scope="col" className={cn(tableVariants.head, HEAD)}>
                <SortHeader
                  label="Service"
                  active={sortKey === 'service'}
                  ascending={ascending}
                  onClick={() => toggleSort('service')}
                />
              </th>
              <th scope="col" className={cn(tableVariants.head, HEAD)}>
                <SortHeader
                  label="Region"
                  active={sortKey === 'region'}
                  ascending={ascending}
                  onClick={() => toggleSort('region')}
                />
              </th>
              <th scope="col" className={cn(tableVariants.head, HEAD, 'text-right')}>
                <SortHeader
                  label="p95"
                  active={sortKey === 'p95'}
                  ascending={ascending}
                  onClick={() => toggleSort('p95')}
                />
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isSelected = selected.includes(row.id)
              return (
                <tr
                  key={row.id}
                  onClick={() => toggleRow(row.id)}
                  data-state={isSelected ? 'selected' : undefined}
                  className={cn(tableVariants.row, 'cursor-pointer')}
                >
                  <td className={cn(tableVariants.cell, CELL)}>
                    <span onClick={(event) => event.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleRow(row.id)}
                        aria-label={`Select ${row.service}`}
                      />
                    </span>
                  </td>
                  <td className={cn(tableVariants.cell, CELL)}>
                    <span className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'size-1.5 shrink-0 rounded-full',
                          row.state === 'Healthy' && 'bg-success',
                          row.state === 'Degraded' && 'bg-warning',
                          row.state === 'Down' && 'bg-danger',
                        )}
                        aria-hidden
                      />
                      <span className="truncate font-medium">{row.service}</span>
                    </span>
                  </td>
                  <td
                    className={cn(
                      tableVariants.cell,
                      CELL,
                      'font-mono text-[11px] text-muted',
                    )}
                  >
                    {row.region}
                  </td>
                  <td className={cn(tableVariants.cell, CELL, 'text-right tabular-nums')}>
                    {row.p95} ms
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

interface OrderRow {
  id: string
  customer: string
  region: string
  total: number
  status: 'Paid' | 'Pending' | 'Refunded'
}

const ORDERS: OrderRow[] = [
  { id: 'INV-2041', customer: 'Northwind Labs', region: 'DE', total: 4820, status: 'Paid' },
  { id: 'INV-2042', customer: 'Aurora Studio', region: 'NL', total: 1260, status: 'Pending' },
  { id: 'INV-2043', customer: 'Brightline Co', region: 'US', total: 9340, status: 'Paid' },
  { id: 'INV-2044', customer: 'Cobalt Health', region: 'SE', total: 715, status: 'Refunded' },
  { id: 'INV-2045', customer: 'Delta Freight', region: 'PL', total: 3120, status: 'Paid' },
  { id: 'INV-2046', customer: 'Everline GmbH', region: 'AT', total: 2480, status: 'Pending' },
  { id: 'INV-2047', customer: 'Fjord Analytics', region: 'NO', total: 5610, status: 'Paid' },
  { id: 'INV-2048', customer: 'Granite Retail', region: 'UK', total: 1890, status: 'Pending' },
]

const ORDER_COLUMNS: Column<OrderRow>[] = [
  {
    key: 'id',
    header: 'Invoice',
    className: HEAD,
    render: (row) => <span className="font-mono text-[10px] text-muted">{row.id}</span>,
  },
  {
    key: 'customer',
    header: 'Customer',
    className: TIGHT_CELL,
    render: (row) => <span className="truncate font-medium">{row.customer}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    className: TIGHT_CELL,
    render: (row) => (
      <Badge
        size="sm"
        tone={
          row.status === 'Paid' ? 'success' : row.status === 'Pending' ? 'warning' : 'neutral'
        }
      >
        {row.status}
      </Badge>
    ),
  },
  {
    key: 'total',
    header: 'Total',
    align: 'right',
    className: cn(TIGHT_CELL, 'tabular-nums'),
    render: (row) => currency.format(row.total),
  },
]

function PaginatedInvoiceTable(): ReactElement {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return ORDERS
    return ORDERS.filter(
      (row) =>
        row.customer.toLowerCase().includes(needle) || row.id.toLowerCase().includes(needle),
    )
  }, [query])

  const pageSize = 4
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pageCount - 1)
  const visible = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize)

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="flex w-full flex-col gap-1">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter invoices"
            aria-label="Filter invoices"
            className="h-7 pr-2 pl-8 text-[12px]"
          />
        </div>
        <div className="max-h-16 overflow-y-auto">
          <DataTable
            columns={ORDER_COLUMNS}
            rows={visible}
            empty="No invoice matches that filter."
          />
        </div>
        <Pagination
          page={safePage}
          pageCount={pageCount}
          onChange={setPage}
          className="gap-1 text-[11px] [&>div]:gap-0.5 [&_button]:h-6 [&_button]:min-w-6 [&_button]:px-1.5 [&_button]:text-[11px]"
        />
      </div>
    </div>
  )
}

interface Member {
  id: string
  name: string
  role: string
  state: 'Active' | 'Invited' | 'Away'
}

const MEMBERS: Member[] = [
  { id: 'm-1', name: 'Ana Duarte', role: 'Product lead', state: 'Active' },
  { id: 'm-2', name: 'Kwame Mensah', role: 'Staff engineer', state: 'Active' },
  { id: 'm-3', name: 'Mei-Ling Chu', role: 'Design systems', state: 'Away' },
  { id: 'm-4', name: 'Tomas Vrba', role: 'Data platform', state: 'Invited' },
]

function UserDirectoryList(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <ul className="w-full divide-y divide-line overflow-hidden rounded-md border border-line">
        {MEMBERS.map((member) => (
          <li
            key={member.id}
            className="flex items-center gap-2.5 px-2.5 py-1 transition-colors hover:bg-surface-2/60"
          >
            <Avatar fallback={member.name.slice(0, 2).toUpperCase()} size={24} />
            <span className="min-w-0 flex-1 truncate text-[12px] font-medium">{member.name}</span>
            <span className="hidden shrink-0 text-[11px] text-subtle sm:inline">{member.role}</span>
            <Badge
              size="sm"
              tone={
                member.state === 'Active'
                  ? 'success'
                  : member.state === 'Away'
                    ? 'warning'
                    : 'neutral'
              }
            >
              {member.state}
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  )
}

const STATS = [
  {
    id: 'st-1',
    label: 'Revenue',
    value: '$84.2k',
    delta: 12.4,
    series: [12, 18, 15, 22, 20, 27, 31],
  },
  {
    id: 'st-2',
    label: 'Sessions',
    value: '19.4k',
    delta: 4.1,
    series: [20, 19, 22, 21, 24, 23, 26],
  },
  {
    id: 'st-3',
    label: 'Churn',
    value: '1.8%',
    delta: -0.6,
    series: [9, 8, 8, 7, 6, 6, 5],
  },
]

function StatCardRow(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="grid w-full grid-cols-3 gap-2">
        {STATS.map((stat) => (
          <div
            key={stat.id}
            className="flex flex-col gap-1 rounded-md border border-line bg-surface p-2 transition-colors hover:border-line-strong"
          >
            <span className="truncate text-[9px] leading-none font-medium tracking-wide text-subtle uppercase">
              {stat.label}
            </span>
            <span className="font-display text-[17px] leading-none font-semibold tabular-nums">
              {stat.value}
            </span>
            <Delta value={stat.delta} />
            <Sparkline points={stat.series} className="h-4" />
          </div>
        ))}
      </div>
    </div>
  )
}

const PROGRESS = [
  { id: 'pr-1', label: 'Storage used', value: 78, tone: 'primary' as const },
  { id: 'pr-2', label: 'Bandwidth', value: 46, tone: 'accent' as const },
  { id: 'pr-3', label: 'Model credits', value: 92, tone: 'warning' as const },
  { id: 'pr-4', label: 'Seats assigned', value: 61, tone: 'success' as const },
]

function ProgressList(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <dl className="w-full space-y-1.5">
        {PROGRESS.map((item) => (
          <div key={item.id} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="truncate text-[11px] leading-none text-muted">{item.label}</dt>
              <dd className="shrink-0 text-[11px] leading-none font-medium tabular-nums">
                {item.value}%
              </dd>
            </div>
            <Progress value={item.value} tone={item.tone} className="h-1.5" />
          </div>
        ))}
      </dl>
    </div>
  )
}

const EVENTS = [
  { time: '09:14', title: 'Index rebuild finished', description: '4.2M documents in 6m 12s' },
  { time: '09:02', title: 'Schema v34 promoted to canary' },
  { time: '08:47', title: 'Nightly rebuild started', description: 'Triggered by scheduler' },
]

function EventTimeline(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="max-h-full w-full overflow-y-auto">
        <Timeline items={EVENTS} className="space-y-2 pl-4" />
      </div>
    </div>
  )
}

const DETAILS: { id: string; label: string; value: string }[] = [
  { id: 'dt-1', label: 'Workspace ID', value: 'ws_8f3a91c0' },
  { id: 'dt-2', label: 'Billing cycle', value: 'Monthly · renews 04 Nov' },
  { id: 'dt-3', label: 'Data residency', value: 'eu-central-1 (Frankfurt)' },
  { id: 'dt-4', label: 'Created by', value: 'Ana Duarte' },
  { id: 'dt-5', label: 'SSO enforcement', value: 'Required for all members' },
]

function DescriptionList(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <dl className="w-full divide-y divide-line overflow-hidden rounded-md border border-line">
        {DETAILS.map((detail) => (
          <div
            key={detail.id}
            className="flex items-baseline justify-between gap-3 px-2.5 py-1"
          >
            <dt className="shrink-0 text-[11px] leading-none text-subtle">{detail.label}</dt>
            <dd className="min-w-0 truncate text-right text-[12px] leading-none font-medium">
              {detail.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: '$0',
    seats: '3 seats',
    sso: false,
    sla: '—',
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$24',
    seats: '25 seats',
    sso: true,
    sla: '99.9%',
  },
  {
    id: 'scale',
    name: 'Scale',
    price: '$68',
    seats: 'Unlimited',
    sso: true,
    sla: '99.99%',
  },
]

const PLAN_HEAD = 'px-2 py-1.5 text-center text-[10px]'
const PLAN_CELL = 'px-2 py-1 text-center text-[11px] leading-none'
const FEATURE_HEAD = 'py-1.5 pr-2 pl-2.5 text-left text-[10px] leading-none font-medium tracking-wide text-subtle uppercase'
const FEATURE_CELL = 'py-1 pr-2 pl-2.5 text-left text-[11px] leading-none'
const HIGHLIGHT = 'bg-primary-soft/45'

function ComparisonTable(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full overflow-hidden rounded-md border border-line">
        <table className={tableVariants.base}>
          <thead>
            <tr className="border-b border-line bg-surface-2/60">
              <th scope="col" className={cn(tableVariants.head, FEATURE_HEAD)}>
                Plan
              </th>
              {PLANS.map((plan) => (
                <th
                  key={plan.id}
                  scope="col"
                  className={cn(
                    tableVariants.head,
                    PLAN_HEAD,
                    plan.id === 'pro' && `${HIGHLIGHT} text-primary`,
                  )}
                >
                  <span className="block text-[11px] leading-tight font-semibold normal-case">
                    {plan.name}
                  </span>
                  <span className="block text-[12px] leading-tight font-medium normal-case tabular-nums">
                    {plan.price}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line">
              <th scope="row" className={cn(FEATURE_CELL, 'font-medium text-muted')}>
                Seats included
              </th>
              {PLANS.map((plan) => (
                <td
                  key={plan.id}
                  className={cn(PLAN_CELL, 'tabular-nums', plan.id === 'pro' && HIGHLIGHT)}
                >
                  {plan.seats}
                </td>
              ))}
            </tr>
            <tr className="border-b border-line">
              <th scope="row" className={cn(FEATURE_CELL, 'font-medium text-muted')}>
                SAML SSO
              </th>
              {PLANS.map((plan) => (
                <td key={plan.id} className={cn(PLAN_CELL, plan.id === 'pro' && HIGHLIGHT)}>
                  {plan.sso ? (
                    <Check className="mx-auto size-3.5 text-success" aria-label="Included" />
                  ) : (
                    <Minus className="mx-auto size-3.5 text-subtle" aria-label="Not included" />
                  )}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className={cn(FEATURE_CELL, 'font-medium text-muted')}>
                Uptime SLA
              </th>
              {PLANS.map((plan) => (
                <td
                  key={plan.id}
                  className={cn(PLAN_CELL, 'tabular-nums', plan.id === 'pro' && HIGHLIGHT)}
                >
                  {plan.sla}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

const FILE_ICONS: Record<string, ReactElement> = {
  design: <FileImage className="size-3.5" aria-hidden />,
  code: <FileCode className="size-3.5" aria-hidden />,
  sheet: <FileText className="size-3.5" aria-hidden />,
  archive: <FileArchive className="size-3.5" aria-hidden />,
}

const FILES: {
  id: string
  name: string
  kind: keyof typeof FILE_ICONS
  size: string
  when: string
}[] = [
  { id: 'fl-1', name: 'easy-to-find.fig', kind: 'design', size: '18.4 MB', when: 'Today' },
  { id: 'fl-2', name: 'tokens.json', kind: 'code', size: '42 KB', when: 'Yesterday' },
  { id: 'fl-3', name: 'q4-forecast.csv', kind: 'sheet', size: '1.2 MB', when: '2 Oct' },
  { id: 'fl-4', name: 'brand-assets.zip', kind: 'archive', size: '96.7 MB', when: '28 Sep' },
]

function FileList(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <ul className="w-full divide-y divide-line overflow-hidden rounded-md border border-line">
        {FILES.map((file) => (
          <li
            key={file.id}
            className="flex cursor-default items-center gap-2.5 px-2.5 py-1 transition-colors hover:bg-surface-2/60"
          >
            <span className="flex size-5 shrink-0 items-center justify-center rounded-xs bg-primary-soft text-primary">
              {FILE_ICONS[file.kind]}
            </span>
            <span className="min-w-0 flex-1 truncate text-[12px] leading-none font-medium">
              {file.name}
            </span>
            <span className="shrink-0 text-[11px] leading-none tabular-nums text-muted">
              {file.size}
            </span>
            <span className="w-12 shrink-0 text-right text-[10px] leading-none text-subtle">
              {file.when}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const FEED = [
  { id: 'fd-1', who: 'Kwame Mensah', what: 'merged PR #482', ago: 6 },
  { id: 'fd-2', who: 'Mei-Ling Chu', what: 'published 12 tokens', ago: 48 },
  { id: 'fd-3', who: 'Ana Duarte', what: 'archived the Q3 board', ago: 190 },
  { id: 'fd-4', who: 'Tomas Vrba', what: 'rotated the API keys', ago: 1580 },
]

function ActivityFeed(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <ol className="w-full space-y-1">
        {FEED.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-2 rounded-md border border-transparent px-1.5 py-1 transition-colors hover:border-line hover:bg-surface-2/60"
          >
            <Users className="size-3.5 shrink-0 text-subtle" aria-hidden />
            <p className="min-w-0 flex-1 truncate text-[12px] leading-none">
              <span className="font-medium">{item.who}</span>{' '}
              <span className="text-muted">{item.what}</span>
            </p>
            <time className="shrink-0 font-mono text-[10px] leading-none tabular-nums text-subtle">
              {relativeTime(item.ago)}
            </time>
          </li>
        ))}
      </ol>
    </div>
  )
}

const METRICS = [
  { id: 'mt-1', label: 'API latency', value: '86 ms', delta: -8.2, series: [14, 12, 13, 9, 10, 7, 6] },
  { id: 'mt-2', label: 'Error rate', value: '0.21%', delta: 12.5, series: [3, 4, 3, 5, 6, 5, 7] },
  { id: 'mt-3', label: 'Queue depth', value: '1,204', delta: -3.4, series: [18, 16, 17, 15, 13, 14, 12] },
  { id: 'mt-4', label: 'Cache hit', value: '94.6%', delta: 1.1, series: [11, 12, 13, 13, 14, 15, 15] },
]

function MetricGridWithSparklines(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="grid w-full grid-cols-2 gap-1.5">
        {METRICS.map((metric) => (
          <div key={metric.id} className="rounded-md border border-line bg-surface p-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[10px] leading-none text-subtle">{metric.label}</span>
              <Delta value={metric.delta} />
            </div>
            <p className="font-display mt-1 text-[14px] leading-none font-semibold tabular-nums">
              {metric.value}
            </p>
            <Sparkline points={metric.series} className="mt-1 h-3" />
          </div>
        ))}
      </div>
    </div>
  )
}

const MATRIX_SERVICES = [
  { id: 'mx-1', name: 'api-gateway', cells: ['ok', 'ok', 'slow', 'ok'] },
  { id: 'mx-2', name: 'billing-worker', cells: ['ok', 'err', 'err', 'ok'] },
  { id: 'mx-3', name: 'asset-cdn', cells: ['ok', 'ok', 'ok', 'warn'] },
  { id: 'mx-4', name: 'webhook-relay', cells: ['warn', 'ok', 'ok', 'ok'] },
]

const REGIONS = ['iad', 'fra', 'sfo', 'nrt']

const CELL_TONE: Record<string, { box: string; mark: ReactElement }> = {
  ok: {
    box: 'bg-success/12 border-success/25',
    mark: <Check className="size-3 text-success" aria-hidden />,
  },
  warn: {
    box: 'bg-warning/12 border-warning/25',
    mark: <CircleAlert className="size-3 text-warning" aria-hidden />,
  },
  slow: {
    box: 'bg-warning/12 border-warning/25',
    mark: <Clock className="size-3 text-warning" aria-hidden />,
  },
  err: {
    box: 'bg-danger/12 border-danger/25',
    mark: <Minus className="size-3 text-danger" aria-hidden />,
  },
}

function StatusMatrix(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full overflow-hidden rounded-md border border-line">
        <table className={tableVariants.base}>
          <thead className="bg-surface-2/60">
            <tr>
              <th scope="col" className={cn(tableVariants.head, HEAD, 'text-left')}>
                Service
              </th>
              {REGIONS.map((region) => (
                <th
                  key={region}
                  scope="col"
                  className={cn(
                    tableVariants.head,
                    HEAD,
                    'w-8 text-center font-mono normal-case',
                  )}
                >
                  {region}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MATRIX_SERVICES.map((row) => (
              <tr key={row.id} className={tableVariants.row}>
                <th
                  scope="row"
                  className={cn(
                    tableVariants.cell,
                    CELL,
                    'font-mono text-[11px] font-normal text-muted',
                  )}
                >
                  {row.name}
                </th>
                {row.cells.map((state, index) => {
                  const tone = CELL_TONE[state]
                  return (
                    <td
                      key={`${row.id}-${REGIONS[index]}`}
                      className={cn(tableVariants.cell, 'py-0.5')}
                    >
                      <span
                        className={cn(
                          'mx-auto flex size-4 items-center justify-center rounded-xs border',
                          tone.box,
                        )}
                      >
                        {tone.mark}
                      </span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function InboxIllustration(): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden>
      <path
        d="M3 13.5 5.6 5.6A2 2 0 0 1 7.5 4.3h9a2 2 0 0 1 1.9 1.3L21 13.5"
        stroke="currentColor"
        strokeWidth={1.3}
        strokeLinecap="round"
      />
      <path
        d="M3 13.5h4.2l1.2 2.4h7.2l1.2-2.4H21v4.2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
        stroke="currentColor"
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      <path d="M9 9.5h6" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" />
    </svg>
  )
}

function EmptyInboxState(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full">
        <EmptyState
          icon={<InboxIllustration />}
          title="No invoices in this cycle"
          description="Synced from Stripe automatically."
          action={
            <Button variant="soft" size="xs">
              Sync now
            </Button>
          }
          className="gap-1 px-4 py-2"
        />
      </div>
    </div>
  )
}

const SKELETON_WIDTHS = [
  { id: 's1', a: 'w-16', b: 'w-24', c: 'w-12' },
  { id: 's2', a: 'w-12', b: 'w-20', c: 'w-10' },
  { id: 's3', a: 'w-20', b: 'w-16', c: 'w-14' },
  { id: 's4', a: 'w-14', b: 'w-28', c: 'w-10' },
]

function SkeletonTable(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full overflow-hidden rounded-md border border-line">
        <div className="flex items-center gap-2 border-b border-line bg-surface-2/60 px-2.5 py-1">
          <span className="text-[10px] leading-none font-medium tracking-wide text-subtle uppercase">
            Loading deployments
          </span>
          <Skeleton className="ml-auto h-3 w-10" />
        </div>
        <div className="divide-y divide-line">
          {SKELETON_WIDTHS.map((row) => (
            <div key={row.id} className="flex items-center gap-2 px-2.5 py-1.5">
              <Skeleton className={cn('h-3', row.a)} />
              <Skeleton className={cn('h-3 flex-1', row.b)} />
              <Skeleton className={cn('h-3', row.c)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

interface DeploymentRow {
  id: string
  service: string
  version: string
  author: string
  note: string
  checks: string[]
}

const DEPLOYMENTS: DeploymentRow[] = [
  {
    id: 'dp-1',
    service: 'checkout-api',
    version: 'v4.18.2',
    author: 'Kwame Mensah',
    note: 'Rolls back if the 5xx ratio exceeds 0.5% for two minutes.',
    checks: ['unit 412', 'e2e 68'],
  },
  {
    id: 'dp-2',
    service: 'asset-cdn',
    version: 'v2.0.9',
    author: 'Mei-Ling Chu',
    note: 'Adds immutable caching for hashed bundle names.',
    checks: ['unit 96'],
  },
  {
    id: 'dp-3',
    service: 'webhook-relay',
    version: 'v1.34.0',
    author: 'Ana Duarte',
    note: 'Drops the legacy v1 payload shape behind a flag.',
    checks: ['unit 208', 'e2e 41'],
  },
]

function ExpandableDeploymentTable(): ReactElement {
  const [open, setOpen] = useState<string | null>(null)
  const reduced = useReducedMotion()

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full overflow-hidden rounded-md border border-line">
        <table className={tableVariants.base}>
          <thead className="bg-surface-2/60">
            <tr>
              <th scope="col" className={cn(tableVariants.head, HEAD, 'w-8')}>
                <span className="sr-only">Expand</span>
              </th>
              <th scope="col" className={cn(tableVariants.head, HEAD)}>
                Service
              </th>
              <th scope="col" className={cn(tableVariants.head, HEAD)}>
                Version
              </th>
              <th scope="col" className={cn(tableVariants.head, HEAD, 'text-right')}>
                Author
              </th>
            </tr>
          </thead>
          <tbody>
            {DEPLOYMENTS.map((row) => {
              const expanded = open === row.id
              return (
                <Fragment key={row.id}>
                  <tr
                    onClick={() => setOpen(expanded ? null : row.id)}
                    className={cn(tableVariants.row, 'cursor-pointer')}
                  >
                    <td className={cn(tableVariants.cell, TIGHT_CELL)}>
                      <ChevronDown
                        className={cn(
                          'size-3.5 text-subtle transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                          expanded && 'rotate-180 text-primary',
                        )}
                        aria-hidden
                      />
                    </td>
                    <td className={cn(tableVariants.cell, TIGHT_CELL, 'font-medium')}>
                      {row.service}
                    </td>
                    <td
                      className={cn(
                        tableVariants.cell,
                        TIGHT_CELL,
                        'font-mono text-[11px] text-muted',
                      )}
                    >
                      {row.version}
                    </td>
                    <td className={cn(tableVariants.cell, TIGHT_CELL, 'truncate text-right')}>
                      {row.author}
                    </td>
                  </tr>
                  <AnimatePresence initial={false}>
                    {expanded ? (
                      <tr key={`${row.id}-detail`}>
                        <td colSpan={4} className="p-0">
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{
                              duration: reduced ? 0 : 0.28,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="overflow-hidden"
                          >
                            <div className="flex items-center gap-2 bg-surface-2/40 py-1 pr-2.5 pl-9">
                              <p className="min-w-0 flex-1 truncate text-[11px] leading-none text-muted">
                                {row.note}
                              </p>
                              <div className="flex shrink-0 gap-1">
                                {row.checks.map((check) => (
                                  <Badge key={check} size="sm" tone="neutral">
                                    {check}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        </td>
                      </tr>
                    ) : null}
                  </AnimatePresence>
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

interface GroupRow {
  id: string
  account: string
  seats: number
  mrr: number
}

interface AccountGroup {
  id: string
  name: string
  scope: string
  rows: GroupRow[]
}

const GROUPS: AccountGroup[] = [
  {
    id: 'gr-1',
    name: 'Enterprise',
    scope: 'North America',
    rows: [
      { id: 'gw-1', account: 'Halcyon Media', seats: 640, mrr: 38400 },
      { id: 'gw-2', account: 'Tessellate Group', seats: 415, mrr: 24900 },
    ],
  },
  {
    id: 'gr-2',
    name: 'Growth',
    scope: 'EMEA',
    rows: [
      { id: 'gw-3', account: 'Ridgeway Logistics', seats: 180, mrr: 10800 },
      { id: 'gw-4', account: 'Solace Retail', seats: 96, mrr: 5760 },
    ],
  },
]

function GroupedAccountTable(): ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full overflow-hidden rounded-md border border-line">
        <table className={tableVariants.base}>
          <thead className="bg-surface-2/60">
            <tr>
              <th scope="col" className={cn(tableVariants.head, HEAD)}>
                Account
              </th>
              <th scope="col" className={cn(tableVariants.head, HEAD, 'text-right')}>
                Seats
              </th>
              <th scope="col" className={cn(tableVariants.head, HEAD, 'text-right')}>
                MRR
              </th>
            </tr>
          </thead>
          {GROUPS.map((group) => {
            const seats = group.rows.reduce((sum, row) => sum + row.seats, 0)
            const mrr = group.rows.reduce((sum, row) => sum + row.mrr, 0)
            return (
              <tbody key={group.id}>
                <tr className="border-b border-line bg-surface-2/30">
                  <th
                    scope="colgroup"
                    className="py-1 pr-2 pl-2.5 text-left text-[10px] leading-none font-semibold tracking-wide uppercase"
                  >
                    {group.name}
                    <span className="ml-1.5 font-normal normal-case text-subtle">{group.scope}</span>
                  </th>
                  <td className="py-1 pr-2 pl-2.5 text-right text-[11px] leading-none font-medium tabular-nums">
                    {integer.format(seats)}
                  </td>
                  <td className="py-1 pr-2.5 pl-2 text-right text-[11px] leading-none font-medium tabular-nums text-primary">
                    {currency.format(mrr)}
                  </td>
                </tr>
                {group.rows.map((row) => (
                  <tr key={row.id} className={tableVariants.row}>
                    <td className={cn(tableVariants.cell, TIGHT_CELL, 'font-medium')}>
                      {row.account}
                    </td>
                    <td
                      className={cn(tableVariants.cell, TIGHT_CELL, 'text-right tabular-nums')}
                    >
                      {integer.format(row.seats)}
                    </td>
                    <td
                      className={cn(tableVariants.cell, TIGHT_CELL, 'text-right tabular-nums')}
                    >
                      {currency.format(row.mrr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            )
          })}
        </table>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'display-sortable-table',
    name: { zh: '可排序表格', en: 'Sortable Data Table' },
    description: {
      zh: '表头驱动排序，行点击切换选中状态',
      en: 'Column headers drive sort state while row clicks toggle selection',
    },
    category: 'display',
    tags: ['table', 'sort', 'selection'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-checkbox'],
    demo: SortableServiceTable,
  },
  {
    id: 'display-paginated-table',
    name: { zh: '分页搜索表格', en: 'Paginated Search Table' },
    description: {
      zh: '搜索框过滤数据源，分页组件切分结果集',
      en: 'A search field filters the source rows that pagination then slices',
    },
    category: 'display',
    tags: ['table', 'pagination', 'search'],
    engines: ['css', 'radix'],
    deps: [],
    demo: PaginatedInvoiceTable,
  },
  {
    id: 'display-user-list',
    name: { zh: '用户列表', en: 'User List' },
    description: {
      zh: '头像、姓名、角色与状态标签的横向列表',
      en: 'A row list pairing an avatar with name, role and a status badge',
    },
    category: 'display',
    tags: ['list', 'avatar', 'status'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-avatar'],
    demo: UserDirectoryList,
  },
  {
    id: 'display-stat-cards',
    name: { zh: '指标卡片', en: 'Stat Card Row' },
    description: {
      zh: '并排指标卡，用等宽数字对齐趋势增减',
      en: 'A row of stat cards where tabular numerals align the trend delta',
    },
    category: 'display',
    tags: ['metric', 'card', 'trend'],
    engines: ['css', 'svg'],
    deps: [],
    demo: StatCardRow,
  },
  {
    id: 'display-progress-list',
    name: { zh: '进度列表', en: 'Progress List' },
    description: {
      zh: '标签、百分比与进度条组成的三段式行',
      en: 'Rows built from a label, a right-aligned percentage and a progress bar',
    },
    category: 'display',
    tags: ['progress', 'list', 'metric'],
    engines: ['css', 'radix'],
    deps: ['@radix-ui/react-progress'],
    demo: ProgressList,
  },
  {
    id: 'display-event-timeline',
    name: { zh: '事件时间线', en: 'Event Timeline' },
    description: {
      zh: '竖向连线加圆点标记的按时间倒序事件流',
      en: 'A vertical rail with markers listing events newest first',
    },
    category: 'display',
    tags: ['timeline', 'events', 'history'],
    engines: ['css'],
    deps: [],
    demo: EventTimeline,
  },
  {
    id: 'display-description-list',
    name: { zh: '描述列表', en: 'Description List' },
    description: {
      zh: '键值对左右对齐，中间以细线分隔',
      en: 'Key and value pairs aligned to opposite edges and split by hairlines',
    },
    category: 'display',
    tags: ['definition', 'metadata', 'list'],
    engines: ['css'],
    deps: [],
    demo: DescriptionList,
  },
  {
    id: 'display-comparison-table',
    name: { zh: '方案对比表', en: 'Comparison Table' },
    description: {
      zh: '整列高亮推荐方案，对勾与破折号区分能力',
      en: 'A whole column is tinted to spotlight a plan, with check and dash marks',
    },
    category: 'display',
    tags: ['table', 'pricing', 'comparison'],
    engines: ['css'],
    deps: [],
    demo: ComparisonTable,
  },
  {
    id: 'display-file-list',
    name: { zh: '文件列表', en: 'File List' },
    description: {
      zh: '按扩展名选择图标，等宽数字对齐文件体积',
      en: 'Icons chosen per file type with tabular numerals aligning the file size',
    },
    category: 'display',
    tags: ['list', 'files', 'icons'],
    engines: ['css'],
    deps: [],
    demo: FileList,
  },
  {
    id: 'display-activity-feed',
    name: { zh: '动态流', en: 'Activity Feed' },
    description: {
      zh: '操作描述与相对时间戳组合的审计流',
      en: 'An audit stream pairing an action sentence with a relative timestamp',
    },
    category: 'display',
    tags: ['feed', 'activity', 'time'],
    engines: ['css'],
    deps: [],
    demo: ActivityFeed,
  },
  {
    id: 'display-metric-grid',
    name: { zh: '指标网格', en: 'Metric Grid' },
    description: {
      zh: '二维网格中的指标卡，每格内嵌迷你折线',
      en: 'A two-column grid of metrics, each with its own inline sparkline',
    },
    category: 'display',
    tags: ['metric', 'grid', 'sparkline'],
    engines: ['css', 'svg'],
    deps: [],
    demo: MetricGridWithSparklines,
  },
  {
    id: 'display-status-matrix',
    name: { zh: '状态矩阵', en: 'Status Matrix' },
    description: {
      zh: '服务与可用区交叉的单元格健康度矩阵',
      en: 'A service by availability-zone grid of health cells',
    },
    category: 'display',
    tags: ['status', 'matrix', 'health'],
    engines: ['css'],
    deps: [],
    demo: StatusMatrix,
  },
  {
    id: 'display-empty-state',
    name: { zh: '空状态', en: 'Empty State' },
    description: {
      zh: '内联插画配合标题、说明与主操作按钮',
      en: 'An inline illustration paired with a title, hint and primary action',
    },
    category: 'display',
    tags: ['empty', 'placeholder', 'onboarding'],
    engines: ['css'],
    deps: [],
    demo: EmptyInboxState,
  },
  {
    id: 'display-skeleton-table',
    name: { zh: '表格骨架屏', en: 'Skeleton Table' },
    description: {
      zh: '与真实表格同构的脉冲骨架行',
      en: 'Pulsing skeleton rows that mirror the real table structure',
    },
    category: 'display',
    tags: ['skeleton', 'loading', 'table'],
    engines: ['css'],
    deps: [],
    demo: SkeletonTable,
  },
  {
    id: 'display-expandable-row',
    name: { zh: '可展开行', en: 'Expandable Row' },
    description: {
      zh: '点击行展开详情，高度用 auto 缓动过渡',
      en: 'Row click reveals detail with an eased auto-height transition',
    },
    category: 'display',
    tags: ['table', 'expand', 'motion'],
    engines: ['css', 'motion'],
    deps: ['motion'],
    demo: ExpandableDeploymentTable,
  },
  {
    id: 'display-grouped-table',
    name: { zh: '分组汇总表', en: 'Grouped Table' },
    description: {
      zh: '按分组表头聚合并在组头计算小计',
      en: 'Rows grouped under tinted headers that carry the computed subtotal',
    },
    category: 'display',
    tags: ['table', 'grouping', 'summary'],
    engines: ['css'],
    deps: [],
    demo: GroupedAccountTable,
  },
]

export default entries