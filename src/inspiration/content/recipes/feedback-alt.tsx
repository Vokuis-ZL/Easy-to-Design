import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Activity,
  AlarmClock,
  ArrowDown,
  ArrowUp,
  BellRing,
  Check,
  ChevronDown,
  CircleCheck,
  CircleDot,
  ClipboardList,
  Copy,
  CornerDownRight,
  Flame,
  Gauge,
  Hand,
  Inbox,
  LifeBuoy,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  Phone,
  Pin,
  Plus,
  Rss,
  Search,
  Send,
  ShieldAlert,
  Siren,
  Star,
  Target,
  Timer,
  Trash,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { useCopy } from '@/lib/hooks'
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
  Switch,
} from '@/components/ui/primitives'
import {
  Checkbox,
  Field,
  Input,
  Label,
  Select,
  Slider,
  Textarea,
} from '@/components/ui/inputs'
import { EmptyState, Timeline } from '@/components/ui/data'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/overlays'

type Fb2Tone = 'full' | 'degraded' | 'partial' | 'down'

const FB2_TONE_CLASS: Record<Fb2Tone, string> = {
  full: 'bg-success',
  degraded: 'bg-warning',
  partial: 'bg-warning/60',
  down: 'bg-danger',
}

const FB2_TONE_LABEL: Record<Fb2Tone, string> = {
  full: 'Operational',
  degraded: 'Degraded',
  partial: 'Partial outage',
  down: 'Major outage',
}

const FB2_TONE_BADGE: Record<Fb2Tone, 'success' | 'warning' | 'danger'> = {
  full: 'success',
  degraded: 'warning',
  partial: 'warning',
  down: 'danger',
}

function Fb2Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('font-mono text-[10px] tracking-[0.18em] text-subtle uppercase', className)}>
      {children}
    </p>
  )
}

function Fb2Meta({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-[11px] text-subtle', className)}>{children}</p>
}

function Fb2Sparkline({ points, className }: { points: number[]; className?: string }) {
  const max = Math.max(...points)
  const min = Math.min(...points)
  const span = max - min || 1
  const path = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * 100
      const y = 28 - ((point - min) / span) * 24
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      className={cn('h-8 w-full text-primary', className)}
      aria-hidden
    >
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

const FB2_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

const FB2_CALENDAR = Array.from({ length: 90 }, (_, index) => {
  const date = new Date(2025, 11, 15 + index)
  const seed = (index * 11 + 5) % 29
  const tone: Fb2Tone =
    seed === 0 || seed === 17
      ? 'down'
      : seed === 6 || seed === 13 || seed === 24
        ? 'partial'
        : seed === 10
          ? 'degraded'
          : 'full'
  return {
    id: `day-${index}`,
    day: date.getDate(),
    month: date.getMonth(),
    label: `${date.getDate()} ${FB2_MONTHS[date.getMonth()]}`,
    tone,
  }
})

const STATUS_SERVICES = [
  {
    id: 's1',
    group: 'Core platform',
    tone: 'full' as Fb2Tone,
    uptime: '99.99%',
    services: [
      { id: 'a', name: 'Dashboard and console', tone: 'full' as Fb2Tone },
      { id: 'b', name: 'Authentication', tone: 'full' as Fb2Tone },
      { id: 'c', name: 'Workflow runner', tone: 'full' as Fb2Tone },
    ],
  },
  {
    id: 's2',
    group: 'Data platform',
    tone: 'degraded' as Fb2Tone,
    uptime: '99.21%',
    services: [
      { id: 'd', name: 'Ingest pipeline', tone: 'full' as Fb2Tone },
      { id: 'e', name: 'Query engine', tone: 'degraded' as Fb2Tone },
      { id: 'f', name: 'Scheduled exports', tone: 'full' as Fb2Tone },
      { id: 'g', name: 'Archive storage', tone: 'partial' as Fb2Tone },
    ],
  },
  {
    id: 's3',
    group: 'Edge and delivery',
    tone: 'full' as Fb2Tone,
    uptime: '99.98%',
    services: [
      { id: 'h', name: 'Public API', tone: 'full' as Fb2Tone },
      { id: 'i', name: 'Asset CDN', tone: 'full' as Fb2Tone },
      { id: 'j', name: 'Webhooks', tone: 'full' as Fb2Tone },
    ],
  },
  {
    id: 's4',
    group: 'Third-party dependencies',
    tone: 'full' as Fb2Tone,
    uptime: '99.94%',
    services: [
      { id: 'k', name: 'Billing (Stripe)', tone: 'full' as Fb2Tone },
      { id: 'l', name: 'Email delivery', tone: 'full' as Fb2Tone },
      { id: 'm', name: 'Error tracking (Sentry)', tone: 'full' as Fb2Tone },
    ],
  },
]

function Fb2PublicStatusBoard() {
  const [subscribed, setSubscribed] = useState(false)
  const [scope, setScope] = useState<'all' | 'degraded'>('all')
  const [age, setAge] = useState(6)

  useEffect(() => {
    const timer = window.setInterval(() => setAge((value) => value + 15), 15000)
    return () => window.clearInterval(timer)
  }, [])

  const groups = STATUS_SERVICES.filter((group) => scope === 'all' || group.tone !== 'full')
  const overall: Fb2Tone = STATUS_SERVICES.some((group) => group.tone === 'down')
    ? 'down'
    : STATUS_SERVICES.some((group) => group.tone !== 'full')
      ? 'degraded'
      : 'full'

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Atlas status</Fb2Kicker>
            <CardTitle className="text-[15px]">System status</CardTitle>
            <Fb2Meta>Checked {age}s ago · polled every 30 seconds</Fb2Meta>
          </div>
          <Button
            size="xs"
            variant={subscribed ? 'soft' : 'secondary'}
            onClick={() => setSubscribed((value) => !value)}
          >
            <BellRing className="size-3.5" />
            {subscribed ? 'Subscribed' : 'Subscribe'}
          </Button>
        </div>

        <div
          className={cn(
            'flex items-center gap-3 rounded-md border p-3',
            overall === 'full'
              ? 'border-success/30 bg-success/10'
              : overall === 'degraded'
                ? 'border-warning/30 bg-warning/10'
                : 'border-danger/30 bg-danger/10',
          )}
        >
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-full',
              overall === 'full'
                ? 'bg-success/15 text-success'
                : overall === 'degraded'
                  ? 'bg-warning/15 text-warning'
                  : 'bg-danger/15 text-danger',
            )}
          >
            {overall === 'full' ? (
              <CircleCheck className="size-5" />
            ) : (
              <ShieldAlert className="size-5" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-fg">
              {overall === 'full'
                ? 'All systems operational'
                : 'One subsystem is degraded'}
            </p>
            <p className="text-[11px] text-muted">
              {overall === 'full'
                ? 'No open incidents. Last major incident 41 days ago.'
                : 'Query latency is elevated in eu-central. Updates every 15 minutes.'}
            </p>
          </div>
        </div>

        <Segmented
          size="sm"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'all', label: 'All services' },
            { value: 'degraded', label: 'Needs attention' },
          ]}
        />
      </CardHeader>

      <CardContent className="space-y-2.5 p-4 pt-0">
        {groups.length === 0 ? (
          <p className="rounded-md border border-dashed border-line px-3 py-5 text-center text-[12px] text-subtle">
            Nothing needs attention right now.
          </p>
        ) : (
          groups.map((group) => (
            <section key={group.id} className="rounded-md border border-line bg-surface">
              <header className="flex items-center gap-2 border-b border-line px-3 py-2">
                <span className={cn('size-2 rounded-full', FB2_TONE_CLASS[group.tone])} aria-hidden />
                <h4 className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-fg">{group.group}</h4>
                <span className="font-mono text-[10.5px] text-subtle">{group.uptime} · 90d</span>
              </header>
              <ul className="divide-y divide-line">
                {group.services.map((service) => (
                  <li key={service.id} className="flex items-center gap-2.5 px-3 py-2">
                    <span
                      className={cn('size-1.5 shrink-0 rounded-full', FB2_TONE_CLASS[service.tone])}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 truncate text-[12px] text-muted">{service.name}</span>
                    <Badge tone={FB2_TONE_BADGE[service.tone]} size="sm">
                      {FB2_TONE_LABEL[service.tone]}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>90-day rolling availability 99.94%</Fb2Meta>
        <Button size="xs" variant="ghost">
          <Rss className="size-3.5" />
          Status feed
        </Button>
      </CardFooter>
    </Card>
  )
}

function Fb2Postmortem() {
  const [owners, setOwners] = useState<string[]>(['a1'])

  const actions = [
    { id: 'a1', text: 'Add a query admission cap to the shared pool.', owner: 'N. Okonkwo', due: '22 Mar', done: true },
    { id: 'a2', text: 'Fail over eu-central reads to us-east within 90 seconds.', owner: 'J. Weil', due: '26 Mar', done: false },
    { id: 'a3', text: 'Alert on connection-pool saturation at 70%, not 90%.', owner: 'P. Lindqvist', due: '19 Mar', done: false },
    { id: 'a4', text: 'Publish a capacity review with the 2027 budget.', owner: 'S. Abadi', due: '10 Apr', done: false },
  ]

  const open = actions.filter((action) => !owners.includes(action.id)).length

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="warning" size="sm">
            SEV-2
          </Badge>
          <Badge tone="success" size="sm">
            Resolved
          </Badge>
          <span className="font-mono text-[10.5px] text-subtle">INC-2471</span>
        </div>
        <CardTitle className="font-display text-[15px] leading-snug font-semibold text-balance">
          Query latency tripled in eu-central after a pool exhaustion
        </CardTitle>
        <Fb2Meta>
          14 March 2026, 09:12 to 11:47 UTC · 2h 35m · authored by Nadia Okonkwo
        </Fb2Meta>
      </CardHeader>

      <CardContent className="space-y-3.5 p-4 pt-0">
        <p className="text-[12.5px] leading-[1.65] text-muted">
          A reporting workload consumed 94% of the shared connection pool for eleven minutes. Requests
          queued rather than failed, so error rates stayed flat while p95 rose from 180ms to 5.4s. The
          on-call responder found it by chance while investigating an unrelated slow export.
        </p>

        <div className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-md border border-line bg-surface-2/40">
          {[
            { label: 'Peak p95', value: '5.4s', tone: 'text-danger' },
            { label: 'Requests queued', value: '1.4M', tone: 'text-warning' },
            { label: 'Data loss', value: 'None', tone: 'text-success' },
          ].map((stat) => (
            <div key={stat.label} className="px-3 py-2.5">
              <p className={cn('font-display text-[15px] leading-none font-semibold', stat.tone)}>
                {stat.value}
              </p>
              <p className="mt-1 text-[10px] leading-tight text-subtle">{stat.label}</p>
            </div>
          ))}
        </div>

        <Separator label="Timeline" />

        <Timeline
          items={[
            { time: '09:12', title: 'First saturation alert', description: 'Threshold crossed, paged to data-platform' },
            { time: '09:23', title: 'Responder engaged', description: 'No runbook matched, escalated to second' },
            { time: '09:51', title: 'Root cause identified', description: 'Reporting job without a concurrency limit' },
            { time: '10:35', title: 'Mitigation applied', description: 'Job paused, pool recovered within 4 minutes' },
            { time: '11:47', title: 'Closed', description: 'Queues drained, no error-budget breach' },
          ]}
        />

        <Separator label="Action items" />

        <ul className="space-y-1.5">
          {actions.map((action) => (
            <li key={action.id} className="flex items-start gap-2.5 rounded-md border border-line p-2.5">
              <button
                type="button"
                aria-label={action.done ? `Reopen ${action.text}` : `Mark ${action.text} as done`}
                onClick={() =>
                  setOwners((prev) =>
                    prev.includes(action.id)
                      ? prev.filter((id) => id !== action.id)
                      : [...prev, action.id],
                  )
                }
                className={cn(
                  'mt-0.5 flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-xs border text-transparent transition-colors',
                  action.done
                    ? 'border-success bg-success/15 text-success'
                    : 'border-line-strong hover:border-primary hover:text-primary',
                )}
              >
                <Check className="size-2.5" />
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    'text-[12px] leading-snug',
                    action.done ? 'text-subtle line-through decoration-line-strong' : 'text-fg',
                  )}
                >
                  {action.text}
                </p>
                <p className="mt-0.5 text-[10.5px] text-subtle">
                  {action.owner} · due {action.due}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>{open} of {actions.length} action items still open</Fb2Meta>
        <Badge tone={open === 0 ? 'success' : 'warning'} size="sm">
          {open === 0 ? 'All closed' : 'In review'}
        </Badge>
      </CardFooter>
    </Card>
  )
}

const SLA_TIERS = [
  { id: 't1', plan: 'Free', target: 99.5, measured: 99.94, credits: 'None', accounts: 18420 },
  { id: 't2', plan: 'Team', target: 99.9, measured: 99.97, credits: '10%', accounts: 6210 },
  { id: 't3', plan: 'Business', target: 99.95, measured: 99.98, credits: '25%', accounts: 1180 },
  { id: 't4', plan: 'Enterprise', target: 99.99, measured: 99.99, credits: '50%', accounts: 214 },
]

const SLA_RESPONSE = [
  { label: '< 15 min', value: 94 },
  { label: '15–60 min', value: 4 },
  { label: '1–4 hours', value: 1.5 },
  { label: '> 4 hours', value: 0.5 },
]

function Fb2SlaDashboard() {
  const [period, setPeriod] = useState<'30d' | '90d' | '12m'>('90d')

  const trend: Record<string, number[]> = {
    '30d': [99.71, 99.83, 99.9, 99.88, 99.95, 99.96, 99.98],
    '90d': [99.62, 99.78, 99.84, 99.88, 99.81, 99.93, 99.97],
    '12m': [99.4, 99.55, 99.62, 99.71, 99.79, 99.86, 99.97],
  }

  const points = trend[period]

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Service level agreement</Fb2Kicker>
            <CardTitle className="text-[15px]">Uptime against contract</CardTitle>
            <Fb2Meta>Measured monthly, credits applied automatically</Fb2Meta>
          </div>
          <Segmented
            size="sm"
            value={period}
            onChange={setPeriod}
            options={[
              { value: '30d', label: '30d' },
              { value: '90d', label: '90d' },
              { value: '12m', label: '12m' },
            ]}
          />
        </div>

        <div className="flex items-end justify-between gap-3 rounded-md border border-line bg-surface-2/50 p-3">
          <div>
            <Fb2Meta>Rolling measured availability</Fb2Meta>
            <p className="font-display text-[26px] leading-none font-semibold text-fg">99.97%</p>
          </div>
          <div className="w-28 text-success">
            <Fb2Sparkline points={points} />
            <p className="text-right text-[10px] text-subtle">+0.24 pts vs last period</p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        <div className="space-y-2">
          {SLA_TIERS.map((tier) => {
            const met = tier.measured >= tier.target
            const headroom = tier.measured - tier.target
            return (
              <div key={tier.id} className="rounded-md border border-line p-2.5">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="text-[12.5px] font-medium text-fg">{tier.plan}</span>
                  <span className="font-mono text-[10px] text-subtle">
                    {tier.accounts.toLocaleString()} accounts
                  </span>
                  <Badge tone={met ? 'success' : 'danger'} size="sm" className="ml-auto">
                    {met ? 'Met' : 'Breached'}
                  </Badge>
                </div>
                <div className="relative">
                  <Progress
                    value={Math.min(100, ((tier.measured - 99.3) / 0.75) * 100)}
                    tone={met ? 'success' : 'danger'}
                    className="h-1.5"
                  />
                  <span
                    className="absolute -top-1 h-3 w-px bg-fg/50"
                    style={{ left: `${Math.min(100, ((tier.target - 99.3) / 0.75) * 100)}%` }}
                    aria-hidden
                  />
                </div>
                <p className="mt-1.5 font-mono text-[10.5px] text-subtle">
                  target {tier.target}% · measured {tier.measured}% ·{' '}
                  {headroom >= 0 ? '+' : ''}
                  {headroom.toFixed(2)} pts · credits {tier.credits}
                </p>
              </div>
            )
          })}
        </div>

        <Separator label="First response" />

        <ul className="space-y-1.5">
          {SLA_RESPONSE.map((bucket) => (
            <li key={bucket.label} className="flex items-center gap-2.5">
              <span className="w-16 shrink-0 font-mono text-[10.5px] text-subtle">{bucket.label}</span>
              <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-pill bg-surface-2">
                <span
                  className={cn('block h-full rounded-pill', bucket.value > 50 ? 'bg-success' : 'bg-line-strong')}
                  style={{ width: `${Math.max(2, bucket.value)}%` }}
                />
              </span>
              <span className="w-9 shrink-0 text-right font-mono text-[10.5px] text-muted">
                {bucket.value}%
              </span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>One breach in the last twelve months</Fb2Meta>
        <Button size="xs" variant="ghost">
          <DownloadIcon />
          Export report
        </Button>
      </CardFooter>
    </Card>
  )
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden>
      <path d="M8 2.5v8m0 0L5 7.6M8 10.5l3-2.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.8 12.5h10.4" strokeLinecap="round" />
    </svg>
  )
}

function Fb2UptimeCalendar() {
  const [selected, setSelected] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'incidents'>('all')

  const days = FB2_CALENDAR.filter((day) => filter === 'all' || day.tone !== 'full')
  const affected = FB2_CALENDAR.filter((day) => day.tone !== 'full').length
  const uptime = (
    FB2_CALENDAR.reduce((total, day) => {
      const value = day.tone === 'full' ? 100 : day.tone === 'degraded' ? 99.4 : day.tone === 'partial' ? 97.2 : 88.6
      return total + value
    }, 0) /
    FB2_CALENDAR.length
  ).toFixed(3)
  const active = FB2_CALENDAR.find((day) => day.id === selected) ?? null

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>90-day history</Fb2Kicker>
            <CardTitle className="text-[15px]">Uptime calendar</CardTitle>
            <Fb2Meta>
              {uptime}% average · {affected} affected days · longest incident 41 min
            </Fb2Meta>
          </div>
          <Segmented
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All days' },
              { value: 'incidents', label: 'Incidents' },
            ]}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        <div className="flex flex-wrap items-end gap-1">
          {days.map((day) => (
            <Tooltip key={day.id}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={`${day.label}: ${FB2_TONE_LABEL[day.tone]}`}
                  onClick={() => setSelected(day.id === selected ? null : day.id)}
                  className={cn(
                    'size-4 cursor-pointer rounded-[3px] transition-transform duration-200 hover:scale-125',
                    FB2_TONE_CLASS[day.tone],
                    day.id === selected && 'ring-2 ring-fg ring-offset-1 ring-offset-[var(--atlas-bg)]',
                  )}
                />
              </TooltipTrigger>
              <TooltipContent>
                {day.label} · {FB2_TONE_LABEL[day.tone]}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {(['full', 'degraded', 'partial', 'down'] as Fb2Tone[]).map((tone) => (
            <span key={tone} className="flex items-center gap-1.5 text-[10.5px] text-subtle">
              <span className={cn('size-2.5 rounded-[3px]', FB2_TONE_CLASS[tone])} aria-hidden />
              {FB2_TONE_LABEL[tone]}
            </span>
          ))}
        </div>

        {active ? (
          <div className="rounded-md border border-line bg-surface-2/50 p-2.5">
            <div className="flex items-center gap-2">
              <Badge tone={FB2_TONE_BADGE[active.tone]} size="sm">
                {FB2_TONE_LABEL[active.tone]}
              </Badge>
              <span className="font-mono text-[10.5px] text-subtle">{active.label} 2026</span>
              <Button
                size="xs"
                variant="ghost"
                className="ml-auto"
                onClick={() => setSelected(null)}
              >
                Close
              </Button>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
              {active.tone === 'full'
                ? 'No incidents recorded. p95 latency stayed under 240ms for the whole day.'
                : active.tone === 'degraded'
                  ? 'Scheduled eu-central maintenance ran 41 minutes over. No customer action required.'
                  : active.tone === 'partial'
                    ? 'Scheduled exports queued for 22 minutes while the archive node was patched.'
                    : 'Ingest was unavailable for 38 minutes. 412 requests returned with a Retry-After header.'}
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Best month', value: 'Feb', sub: '100.00%' },
            { label: 'Worst month', value: 'Jan', sub: '99.31%' },
            { label: 'Incidents', value: '5', sub: '2 major' },
          ].map((item) => (
            <div key={item.label} className="rounded-md border border-line p-2">
              <p className="font-mono text-[10px] text-subtle">{item.label}</p>
              <p className="font-display text-[15px] leading-tight font-semibold text-fg">{item.value}</p>
              <p className="text-[10px] text-subtle">{item.sub}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

interface RoutingRule {
  id: string
  name: string
  match: string
  destinations: string[]
  enabled: boolean
}

const ROUTING_SEED: RoutingRule[] = [
  {
    id: 'rr1',
    name: 'Critical to the primary rota',
    match: 'severity = critical AND service in (api, ingest)',
    destinations: ['pager: data-oncall', 'slack: #incidents'],
    enabled: true,
  },
  {
    id: 'rr2',
    name: 'Warning to the owning team',
    match: 'severity = warning AND team = data',
    destinations: ['slack: #data-alerts'],
    enabled: true,
  },
  {
    id: 'rr3',
    name: 'Night shift quiet hours',
    match: 'severity < warning AND hour between 22 and 07',
    destinations: ['digest: daily 08:00'],
    enabled: true,
  },
  {
    id: 'rr4',
    name: 'Vendor failures to the support channel',
    match: 'source = vendor',
    destinations: ['slack: #support-eng'],
    enabled: false,
  },
]

function Fb2AlertRouting() {
  const [rules, setRules] = useState<RoutingRule[]>(ROUTING_SEED)
  const [expanded, setExpanded] = useState<string | null>('rr1')
  const [draft, setDraft] = useState('')

  const active = rules.filter((rule) => rule.enabled).length

  const addRule = (): void => {
    const name = draft.trim()
    if (name.length < 2) return
    setRules((prev) => [
      ...prev,
      {
        id: `rr-${prev.length + 1}`,
        name,
        match: 'severity = info',
        destinations: ['slack: #triage'],
        enabled: false,
      },
    ])
    setDraft('')
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Alerting · Routing rules</Fb2Kicker>
            <CardTitle className="text-[15px]">Who hears what, and when</CardTitle>
            <Fb2Meta>
              {active} of {rules.length} rules enabled · evaluated top to bottom, first match wins
            </Fb2Meta>
          </div>
          <Badge tone="success" size="sm">
            <CircleCheck className="size-3" />
            Healthy
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-2 p-4 pt-0">
        <ul className="space-y-1.5">
          {rules.map((rule) => {
            const isOpen = expanded === rule.id
            return (
              <li key={rule.id} className="rounded-md border border-line bg-surface">
                <div className="flex items-center gap-2 p-2.5">
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : rule.id)}
                    aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${rule.name}`}
                    className="cursor-pointer rounded-xs p-0.5 text-subtle transition-colors hover:text-fg"
                  >
                    <ChevronDown
                      className={cn('size-3.5 transition-transform duration-200', isOpen ? '' : '-rotate-90')}
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium text-fg">{rule.name}</p>
                    <p className="truncate font-mono text-[10px] text-subtle">{rule.match}</p>
                  </div>
                  <Badge tone={rule.enabled ? 'success' : 'neutral'} size="sm">
                    {rule.enabled ? 'On' : 'Off'}
                  </Badge>
                  <Switch
                    checked={rule.enabled}
                    aria-label={`Toggle ${rule.name}`}
                    onCheckedChange={(checked) =>
                      setRules((prev) =>
                        prev.map((item) =>
                          item.id === rule.id ? { ...item, enabled: checked } : item,
                        ),
                      )
                    }
                  />
                </div>
                <div
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="space-y-2 border-t border-line px-2.5 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {rule.destinations.map((destination) => (
                          <Badge key={destination} tone="primary" size="sm">
                            {destination}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] text-subtle">
                          Fired 41 times in the last 30 days
                        </span>
                        <Button size="xs" variant="ghost">
                          <Copy className="size-3.5" />
                          Duplicate
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <div className="flex items-end gap-2 rounded-md border border-dashed border-line p-2.5">
          <Field label="New rule name" htmlFor="fb2-route-name" className="flex-1">
            <Input
              id="fb2-route-name"
              value={draft}
              placeholder="Warning to the mobile team"
              className="h-8 text-[12px]"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') addRule()
              }}
            />
          </Field>
          <Button size="sm" variant="secondary" disabled={draft.trim().length < 2} onClick={addRule}>
            <Plus className="size-4" />
            Add rule
          </Button>
        </div>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>Last edited by Priya Raman · 2 hours ago</Fb2Meta>
        <Button size="xs" variant="ghost">
          Test routing
        </Button>
      </CardFooter>
    </Card>
  )
}

const ROTA_WEEKS = [
  {
    id: 'w1',
    label: 'Week of 9 March',
    days: [
      { day: 'Mon 9', primary: 'NO', secondary: 'PW', primaryName: 'Nadia', secondaryName: 'Pia' },
      { day: 'Tue 10', primary: 'NO', secondary: 'PW', primaryName: 'Nadia', secondaryName: 'Pia' },
      { day: 'Wed 11', primary: 'JW', secondary: 'NO', primaryName: 'Jonas', secondaryName: 'Nadia' },
      { day: 'Thu 12', primary: 'JW', secondary: 'KM', primaryName: 'Jonas', secondaryName: 'Kofi' },
      { day: 'Fri 13', primary: 'PW', secondary: 'JW', primaryName: 'Pia', secondaryName: 'Jonas' },
      { day: 'Sat 14', primary: 'KM', secondary: 'PW', primaryName: 'Kofi', secondaryName: 'Pia' },
      { day: 'Sun 15', primary: 'KM', secondary: 'JW', primaryName: 'Kofi', secondaryName: 'Jonas' },
    ],
  },
  {
    id: 'w2',
    label: 'Week of 16 March',
    days: [
      { day: 'Mon 16', primary: 'PW', secondary: 'NO', primaryName: 'Pia', secondaryName: 'Nadia' },
      { day: 'Tue 17', primary: 'PW', secondary: 'KM', primaryName: 'Pia', secondaryName: 'Kofi' },
      { day: 'Wed 18', primary: 'NO', secondary: 'PW', primaryName: 'Nadia', secondaryName: 'Pia' },
      { day: 'Thu 19', primary: 'NO', secondary: 'JW', primaryName: 'Nadia', secondaryName: 'Jonas' },
      { day: 'Fri 20', primary: 'JW', secondary: 'NO', primaryName: 'Jonas', secondaryName: 'Nadia' },
      { day: 'Sat 21', primary: 'KM', secondary: 'JW', primaryName: 'Kofi', secondaryName: 'Jonas' },
      { day: 'Sun 22', primary: 'KM', secondary: 'PW', primaryName: 'Kofi', secondaryName: 'Pia' },
    ],
  },
]

function Fb2OncallRota() {
  const [week, setWeek] = useState<string>('w1')
  const [swaps, setSwaps] = useState<string[]>([])
  const [handover, setHandover] = useState('10:00 CET, Monday')

  const active = ROTA_WEEKS.find((item) => item.id === week) ?? ROTA_WEEKS[0]

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Primary rota · Data platform</Fb2Kicker>
            <CardTitle className="text-[15px]">On-call schedule</CardTitle>
            <Fb2Meta>
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" />
                Europe/Berlin
              </span>
              <span className="mx-1.5">·</span>
              handover {handover}
            </Fb2Meta>
          </div>
          <Segmented
            size="sm"
            value={week}
            onChange={setWeek}
            options={ROTA_WEEKS.map((item) => ({ value: item.id, label: item.label.replace('Week of ', '') }))}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        <div className="overflow-hidden rounded-md border border-line">
          <table className="w-full border-collapse text-[11.5px]">
            <thead className="bg-surface-2/60">
              <tr>
                <th scope="col" className="px-2 py-1.5 text-left text-[10px] font-medium tracking-wide text-subtle uppercase">
                  Day
                </th>
                <th scope="col" className="px-2 py-1.5 text-left text-[10px] font-medium tracking-wide text-subtle uppercase">
                  Primary
                </th>
                <th scope="col" className="px-2 py-1.5 text-left text-[10px] font-medium tracking-wide text-subtle uppercase">
                  Secondary
                </th>
              </tr>
            </thead>
            <tbody>
              {active.days.map((day) => {
                const swapped = swaps.includes(`${active.id}-${day.day}`)
                return (
                  <tr key={day.day} className="border-t border-line transition-colors hover:bg-surface-2/40">
                    <td className="px-2 py-1.5 font-mono text-[10.5px] text-subtle">{day.day}</td>
                    <td className="px-2 py-1.5">
                      <span className="flex items-center gap-1.5">
                        <Avatar fallback={day.primary} size={20} />
                        <span className="text-fg">{day.primaryName}</span>
                        {swapped ? <Badge tone="warning" size="sm">swapped</Badge> : null}
                      </span>
                    </td>
                    <td className="px-2 py-1.5">
                      <span className="flex items-center gap-1.5 text-muted">
                        <Avatar fallback={day.secondary} size={20} />
                        {day.secondaryName}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-md border border-line bg-surface-2/50 p-2.5">
            <Fb2Meta>Pages so far this month</Fb2Meta>
            <p className="font-display text-[18px] leading-tight font-semibold text-fg">9</p>
            <p className="text-[10.5px] text-subtle">Median acknowledge 4m 12s</p>
          </div>
          <div className="rounded-md border border-line bg-surface-2/50 p-2.5">
            <Label className="mb-1.5 block">Handover time</Label>
            <Select
              size="sm"
              value={handover}
              onValueChange={setHandover}
              className="text-[11px]"
              options={[
                { value: '10:00 CET, Monday', label: '10:00 CET, Monday' },
                { value: '09:30 CET, Monday', label: '09:30 CET, Monday' },
                { value: '16:00 CET, Friday', label: '16:00 CET, Friday' },
              ]}
            />
          </div>
        </div>

        <Alert
          tone="info"
          icon={<AlarmClock className="mt-0.5 size-4 text-info" />}
        >
          Two gaps remain in April. Cover is unfilled for the 20th and 27th.
        </Alert>
      </CardContent>

      <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
        <Fb2Meta>6 people in rotation · 1 week handover notice</Fb2Meta>
        <Button
          size="xs"
          variant="outline"
          onClick={() =>
            setSwaps((prev) =>
              prev.length === 0 ? [`${active.id}-Wed 11`] : [],
            )
          }
        >
          <Hand className="size-3.5" />
          {swaps.length === 0 ? 'Request swap' : 'Cancel swap'}
        </Button>
      </CardFooter>
    </Card>
  )
}

interface PolicyLevel {
  id: string
  label: string
  delay: string
  targets: string[]
  method: string
}

const ESCALATION_SEED: PolicyLevel[] = [
  {
    id: 'lv1',
    label: 'Level 1 · Primary on-call',
    delay: 'immediately',
    method: 'Pager, then push',
    targets: ['data-primary', 'push: mobile'],
  },
  {
    id: 'lv2',
    label: 'Level 2 · Secondary and lead',
    delay: 'after 15 minutes',
    method: 'Pager',
    targets: ['data-secondary', 'engineering-lead'],
  },
  {
    id: 'lv3',
    label: 'Level 3 · Incident commander',
    delay: 'after 30 minutes',
    method: 'Phone, then page',
    targets: ['incident-commander', 'vp-engineering'],
  },
]

function Fb2EscalationPolicy() {
  const [levels, setLevels] = useState<PolicyLevel[]>(ESCALATION_SEED)
  const [testSeverity, setTestSeverity] = useState<'critical' | 'warning' | 'info'>('critical')
  const [ack, setAck] = useState(false)

  const reached =
    testSeverity === 'critical' ? 0 : testSeverity === 'warning' ? 1 : 2

  const addTarget = (levelId: string): void => {
    setLevels((prev) =>
      prev.map((level) =>
        level.id === levelId
          ? { ...level, targets: [...level.targets, `unrouted-${level.targets.length + 1}`] }
          : level,
      ),
    )
  }

  const removeTarget = (levelId: string, target: string): void => {
    setLevels((prev) =>
      prev.map((level) =>
        level.id === levelId
          ? { ...level, targets: level.targets.filter((item) => item !== target) }
          : level,
      ),
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Incident management</Fb2Kicker>
            <CardTitle className="text-[15px]">Escalation policy</CardTitle>
            <Fb2Meta>
              {levels.length} levels · total worst-case time to VP 46 minutes
            </Fb2Meta>
          </div>
          <Badge tone="info" size="sm">
            Draft
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        {levels.map((level, index) => (
          <div key={level.id} className="rounded-md border border-line bg-surface p-2.5">
            <div className="mb-2 flex items-center gap-2">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary-soft font-mono text-[10px] text-primary">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-fg">{level.label}</span>
              <Badge tone="neutral" size="sm">
                <Timer className="size-3" />
                {level.delay}
              </Badge>
            </div>
            <ul className="space-y-1">
              {level.targets.map((target) => (
                <li
                  key={target}
                  className="flex items-center gap-2 rounded-sm bg-surface-2/60 px-2 py-1.5"
                >
                  <CornerDownRight className="size-3 shrink-0 text-subtle" />
                  <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted">{target}</span>
                  <span className="shrink-0 text-[10px] text-subtle">{level.method}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${target}`}
                    onClick={() => removeTarget(level.id, target)}
                    className="cursor-pointer rounded-xs p-0.5 text-subtle transition-colors hover:text-danger"
                  >
                    <Trash className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
            <Button
              size="xs"
              variant="ghost"
              className="mt-1.5"
              onClick={() => addTarget(level.id)}
            >
              <Plus className="size-3.5" />
              Add target
            </Button>
          </div>
        ))}

        <div className="rounded-md border border-line bg-surface-2/50 p-2.5">
          <Fb2Kicker className="mb-1.5">Simulate a page</Fb2Kicker>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              size="sm"
              value={testSeverity}
              onChange={setTestSeverity}
              options={[
                { value: 'critical', label: 'Critical' },
                { value: 'warning', label: 'Warning' },
                { value: 'info', label: 'Info' },
              ]}
            />
            <span className="text-[11px] text-subtle">
              reaches level {reached + 1} · {levels[reached]?.delay ?? 'n/a'}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Button
              size="xs"
              variant="secondary"
              onClick={() => {
                setAck(true)
              }}
            >
              <Send className="size-3.5" />
              Run simulation
            </Button>
            {ack ? (
              <Badge tone="success" size="sm">
                <Check className="size-3" />
                Routed to {levels[reached]?.targets[0] ?? 'nobody'}
              </Badge>
            ) : null}
          </div>
        </div>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>Edited 11 March 2026 by S. Abadi</Fb2Meta>
        <Button size="xs" variant="ghost">
          Publish policy
        </Button>
      </CardFooter>
    </Card>
  )
}

const PARTICIPANTS = [
  { id: 'u1', initials: 'NO', name: 'Nadia Okonkwo', role: 'Incident commander' },
  { id: 'u2', initials: 'PW', name: 'Pia Lindqvist', role: 'Communications' },
  { id: 'u3', initials: 'KM', name: 'Kofi Mensah', role: 'Subject matter expert' },
  { id: 'u4', initials: 'LA', name: 'Lena Bauer', role: 'Customer liaison' },
]

const INCIDENT_EVENTS = [
  {
    id: 'e1',
    time: '09:12',
    channel: 'pager',
    who: 'Nadia Okonkwo',
    text: 'Paged for query latency saturation in eu-central.',
  },
  {
    id: 'e2',
    time: '09:14',
    channel: 'chat',
    who: 'Kofi Mensah',
    text: 'Pool metrics look wrong, not the query plan. Investigating.',
  },
  {
    id: 'e3',
    time: '09:31',
    channel: 'pager',
    who: 'Pia Lindqvist',
    text: 'Customer liaison joined. Drafting the status note.',
  },
  {
    id: 'e4',
    time: '09:44',
    channel: 'phone',
    who: 'Lena Bauer',
    text: 'Two enterprise accounts have asked about export delays.',
  },
  {
    id: 'e5',
    time: '10:02',
    channel: 'chat',
    who: 'Kofi Mensah',
    text: 'Found it: a reporting job without a concurrency cap. Pausing it.',
  },
  {
    id: 'e6',
    time: '10:06',
    channel: 'status',
    who: 'Nadia Okonkwo',
    text: 'Published a monitoring update. Queue is draining at 40k per second.',
  },
]

const CHANNEL_ICON: Record<string, typeof Siren> = {
  pager: Siren,
  chat: MessageSquare,
  phone: Phone,
  status: Megaphone,
}

function Fb2IncidentTimeline() {
  const [channel, setChannel] = useState('all')

  const visible = INCIDENT_EVENTS.filter((event) => channel === 'all' || event.channel === channel)

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>INC-2471 · Resolved</Fb2Kicker>
            <CardTitle className="text-[15px]">Response timeline</CardTitle>
            <Fb2Meta>2h 35m to mitigation · 6 entries across four channels</Fb2Meta>
          </div>
          <Badge tone="success" size="sm">
            Closed
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex -space-x-1.5">
            {PARTICIPANTS.map((person) => (
              <Tooltip key={person.id}>
                <TooltipTrigger asChild>
                  <span className="cursor-default">
                    <Avatar
                      fallback={person.initials}
                      size={24}
                      className="ring-2 ring-[var(--atlas-surface)]"
                    />
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  {person.name} · {person.role}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
          <span className="text-[11px] text-subtle">4 responders</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'pager', 'chat', 'phone', 'status'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setChannel(item)}
              className={cn(
                'cursor-pointer rounded-pill border px-2 py-0.5 text-[10.5px] capitalize transition-colors',
                channel === item
                  ? 'border-transparent bg-primary text-primary-fg'
                  : 'border-line bg-surface-2 text-muted hover:text-fg',
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0">
        {visible.length === 0 ? (
          <p className="rounded-md border border-dashed border-line px-3 py-5 text-center text-[12px] text-subtle">
            No entries on this channel.
          </p>
        ) : (
          <ol className="space-y-2">
            {visible.map((event) => {
              const Icon = CHANNEL_ICON[event.channel] ?? CircleDot
              const person = PARTICIPANTS.find((item) => item.name === event.who)
              return (
                <li key={event.id} className="flex items-start gap-2.5">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-subtle">
                    <Icon className="size-3" />
                  </span>
                  <div className="min-w-0 flex-1 border-b border-line pb-2 last:border-b-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10.5px] text-subtle">{event.time}</span>
                      <span className="text-[11.5px] font-medium text-fg">{event.who}</span>
                      {person ? (
                        <span className="truncate text-[10px] text-subtle">{person.role}</span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{event.text}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

const BUDGET_SERVICES = [
  { id: 'b1', name: 'Public API', budget: 43, burn: 2.1 },
  { id: 'b2', name: 'Workflow runner', budget: 61, burn: 4.4 },
  { id: 'b3', name: 'Query engine', budget: 88, burn: 11.6 },
  { id: 'b4', name: 'Ingest pipeline', budget: 12, burn: 0.8 },
]

function Fb2ErrorBudget() {
  const [frozen, setFrozen] = useState(false)

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>SLO 99.9% · rolling 30 days</Fb2Kicker>
            <CardTitle className="text-[15px]">Error budget</CardTitle>
            <Fb2Meta>38.4 minutes of downtime remain of 43.2 available</Fb2Meta>
          </div>
          <Badge tone={frozen ? 'info' : 'warning'} size="sm">
            {frozen ? 'Frozen' : 'Burn rate 2.4×'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3.5 p-4 pt-0">
        <div className="rounded-md border border-line bg-surface-2/50 p-3">
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <span className="text-[12px] text-muted">Consumed</span>
            <span className="font-mono text-[12px] text-fg">11.2%</span>
          </div>
          <Progress value={11.2} tone="success" />
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            {[
              { label: 'Projected at 30d', value: '34%' },
              { label: 'Exhaustion', value: '18 Oct' },
              { label: 'Days to freeze', value: '9' },
            ].map((item) => (
              <div key={item.label} className="rounded-sm border border-line p-1.5">
                <p className="font-mono text-[12px] text-fg">{item.value}</p>
                <p className="text-[9.5px] leading-tight text-subtle">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <Fb2Kicker className="mb-2">By service</Fb2Kicker>
          <ul className="space-y-2">
            {BUDGET_SERVICES.map((service) => (
              <li key={service.id}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-muted">{service.name}</span>
                  <span className="font-mono text-[10.5px] text-subtle">
                    {service.burn}% used · {service.burn}× burn
                  </span>
                </div>
                <Progress
                  value={service.budget}
                  tone={
                    service.budget > 80 ? 'danger' : service.budget > 50 ? 'warning' : 'success'
                  }
                  className="h-1.5"
                />
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-md border border-line p-2.5">
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-fg">Feature freeze</p>
            <p className="text-[10.5px] text-subtle">
              Blocks non-critical releases while the budget is under 25%.
            </p>
          </div>
          <Switch checked={frozen} onCheckedChange={setFrozen} />
        </div>

        <Alert tone="warning" icon={<Flame className="mt-0.5 size-4 text-warning" />} title="Query engine is close to its limit">
          At the current burn rate it exhausts its own budget six weeks before the platform does.
        </Alert>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>Recomputed hourly · owner: platform SRE</Fb2Meta>
        <Button size="xs" variant="ghost">
          <Gauge className="size-3.5" />
          Adjust SLO
        </Button>
      </CardFooter>
    </Card>
  )
}

const SCORE_DIMENSIONS = [
  { id: 'd1', name: 'Availability', score: 99.97, weight: 0.4 },
  { id: 'd2', name: 'Latency', score: 96.2, weight: 0.25 },
  { id: 'd3', name: 'Data freshness', score: 92.8, weight: 0.15 },
  { id: 'd4', name: 'Correctness', score: 99.1, weight: 0.15 },
  { id: 'd5', name: 'Recovery', score: 88.4, weight: 0.05 },
]

function Fb2ReliabilityScorecard() {
  const [window_, setWindow] = useState<'week' | 'month' | 'quarter'>('month')

  const composite =
    SCORE_DIMENSIONS.reduce((total, dimension) => total + dimension.score * dimension.weight, 0) /
    SCORE_DIMENSIONS.reduce((total, dimension) => total + dimension.weight, 0)

  const trend: Record<string, number[]> = {
    week: [98.1, 98.4, 99.2, 96.8, 99.4, 99.6, 99.7],
    month: [97.2, 97.9, 98.4, 98.1, 99.0, 99.3, 99.5],
    quarter: [95.4, 96.2, 96.9, 97.4, 97.1, 98.2, 99.5],
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Service scorecard</Fb2Kicker>
            <CardTitle className="text-[15px]">How reliable were we</CardTitle>
            <Fb2Meta>Weighted across five dimensions, updated nightly</Fb2Meta>
          </div>
          <Segmented
            size="sm"
            value={window_}
            onChange={setWindow}
            options={[
              { value: 'week', label: '7d' },
              { value: 'month', label: '30d' },
              { value: 'quarter', label: '90d' },
            ]}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-3.5 p-4 pt-0">
        <div className="flex items-end justify-between gap-3 rounded-md border border-line bg-surface-2/50 p-3">
          <div>
            <Fb2Meta>Composite score</Fb2Meta>
            <div className="flex items-baseline gap-1.5">
              <p className="font-display text-[30px] leading-none font-semibold text-fg">
                {composite.toFixed(1)}
              </p>
              <span className="text-success">
                <TrendingUp className="size-4" />
              </span>
            </div>
            <p className="text-[10.5px] text-subtle">+1.4 vs the previous period</p>
          </div>
          <div className="w-32 text-primary">
            <Fb2Sparkline points={trend[window_]} className="h-10" />
          </div>
        </div>

        <ul className="space-y-2.5">
          {SCORE_DIMENSIONS.map((dimension) => (
            <li key={dimension.id}>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11.5px] text-muted">
                  {dimension.name}
                  <span className="font-mono text-[9.5px] text-subtle">
                    {Math.round(dimension.weight * 100)}%
                  </span>
                </span>
                <span className="font-mono text-[11px] text-fg">{dimension.score.toFixed(1)}</span>
              </div>
              <Progress
                value={dimension.score}
                tone={
                  dimension.score >= 98 ? 'success' : dimension.score >= 93 ? 'warning' : 'danger'
                }
                className="h-1.5"
              />
            </li>
          ))}
        </ul>

        <div className="flex items-start gap-2 rounded-md border border-line p-2.5">
          <Activity className="mt-0.5 size-4 shrink-0 text-accent" />
          <p className="text-[11.5px] leading-relaxed text-muted">
            Recovery is the weakest dimension. Median time to restore was 46 minutes across eleven
            incidents, against a target of thirty.
          </p>
        </div>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>Compared with the SLO floor of 95.0</Fb2Meta>
        <Button size="xs" variant="ghost">
          Full report
        </Button>
      </CardFooter>
    </Card>
  )
}

const SENTIMENT_THEMES = [
  { id: 'th1', label: 'Dashboard speed', count: 412, delta: 18 },
  { id: 'th2', label: 'Onboarding clarity', count: 288, delta: 6 },
  { id: 'th3', label: 'Export reliability', count: 241, delta: -14 },
  { id: 'th4', label: 'Pricing clarity', count: 176, delta: 3 },
  { id: 'th5', label: 'Support response', count: 154, delta: 22 },
]

const SENTIMENT_QUOTES = [
  {
    id: 'q1',
    score: 5,
    text: 'The new dashboard is the first one our dispatchers actually open without being told to.',
    who: 'Operations lead, Kestrel Logistics',
  },
  {
    id: 'q2',
    score: 2,
    text: 'Scheduled exports failed three nights running and the only notice was in the app.',
    who: 'Analytics manager, Fold Studio',
  },
]

function Fb2SentimentSummary() {
  const [channel, setChannel] = useState('All channels')
  const [direction, setDirection] = useState<'delta' | 'count'>('delta')

  const sorted = useMemo(
    () =>
      [...SENTIMENT_THEMES].sort((a, b) =>
        direction === 'delta' ? b.delta - a.delta : b.count - a.count,
      ),
    [direction],
  )

  const total = SENTIMENT_THEMES.reduce((sum, theme) => sum + theme.count, 0)
  const maxCount = Math.max(...SENTIMENT_THEMES.map((theme) => theme.count))

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Voice of customer · March</Fb2Kicker>
            <CardTitle className="text-[15px]">Sentiment summary</CardTitle>
            <Fb2Meta>
              {total.toLocaleString()} tagged contacts · 9% sampled and read by a human
            </Fb2Meta>
          </div>
          <Select
            size="sm"
            value={channel}
            onValueChange={setChannel}
            className="w-28 text-[11px]"
            options={[
              { value: 'All channels', label: 'All channels' },
              { value: 'Email', label: 'Email' },
              { value: 'Chat', label: 'Chat' },
              { value: 'Phone', label: 'Phone' },
              { value: 'App store', label: 'App store' },
            ]}
          />
        </div>

        <div className="flex items-end justify-between gap-3 rounded-md border border-line bg-surface-2/50 p-3">
          <div>
            <Fb2Meta>CSAT</Fb2Meta>
            <p className="font-display text-[28px] leading-none font-semibold text-fg">4.2</p>
            <p className="text-[10.5px] text-subtle">from 2,914 rated contacts</p>
          </div>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={cn(
                  'size-3.5',
                  star <= 4 ? 'fill-warning text-warning' : 'text-line-strong',
                )}
              />
            ))}
          </div>
        </div>

        <Segmented
          size="sm"
          value={direction}
          onChange={setDirection}
          options={[
            { value: 'delta', label: 'Rank by movement' },
            { value: 'count', label: 'Rank by volume' },
          ]}
        />
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        <ul className="space-y-2">
          {sorted.map((theme) => (
            <li key={theme.id}>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-[11.5px] text-muted">{theme.label}</span>
                <span className="flex items-center gap-1.5 font-mono text-[10.5px]">
                  <span className="text-subtle">{theme.count}</span>
                  <span
                    className={cn(
                      'flex items-center gap-0.5',
                      theme.delta > 0 ? 'text-danger' : theme.delta < 0 ? 'text-success' : 'text-subtle',
                    )}
                  >
                    {theme.delta > 0 ? (
                      <TrendingUp className="size-3" />
                    ) : theme.delta < 0 ? (
                      <TrendingDown className="size-3" />
                    ) : (
                      <ArrowDown className="size-3" />
                    )}
                    {Math.abs(theme.delta)}
                  </span>
                </span>
              </div>
              <span className="block h-1.5 overflow-hidden rounded-pill bg-surface-2">
                <span
                  className="block h-full rounded-pill bg-primary transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ width: `${(theme.count / maxCount) * 100}%` }}
                />
              </span>
            </li>
          ))}
        </ul>

        <Separator label="Verbatim" />

        <ul className="space-y-2">
          {SENTIMENT_QUOTES.map((quote) => (
            <li key={quote.id} className="rounded-md border border-line bg-surface p-2.5">
              <div className="mb-1 flex items-center gap-1">
                {Array.from({ length: 5 }, (_, index) => (
                  <Star
                    key={index}
                    className={cn(
                      'size-3',
                      index < quote.score ? 'fill-warning text-warning' : 'text-line-strong',
                    )}
                  />
                ))}
              </div>
              <p className="text-[11.5px] leading-relaxed text-muted italic">“{quote.text}”</p>
              <p className="mt-1 text-[10px] text-subtle">{quote.who}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

interface Review {
  id: string
  rating: number
  platform: string
  author: string
  text: string
}

const REVIEW_SEED: Review[] = [
  {
    id: 'rv1',
    rating: 2,
    platform: 'G2',
    author: 'Fold Studio',
    text: 'Exports failed silently for three nights. The status page said everything was green.',
  },
  {
    id: 'rv2',
    rating: 5,
    platform: 'App store',
    author: 'R. Whitfield',
    text: 'The keyboard shortcuts alone justify the plan. Setup took eleven minutes.',
  },
  {
    id: 'rv3',
    rating: 3,
    platform: 'Capterra',
    author: 'Northgate Legal',
    text: 'Powerful but the first-run experience needs a guide. We asked support three times.',
  },
  {
    id: 'rv4',
    rating: 4,
    platform: 'Trustpilot',
    author: 'Halden Press',
    text: 'Reliable. What it lacks is granular roles, which our auditors asked about.',
  },
]

const REPLY_TONES = ['Warm', 'Direct', 'Technical'] as const

function Fb2ReviewResponses() {
  const { copied, copy } = useCopy()
  const [queue, setQueue] = useState<Review[]>(REVIEW_SEED)
  const [tone, setTone] = useState<(typeof REPLY_TONES)[number]>('Warm')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [posted, setPosted] = useState<string[]>([])

  const draftFor = (review: Review): string =>
    drafts[review.id] ??
    `Thanks for the detail — that is exactly the kind of report we act on. ${
      tone === 'Technical'
        ? 'We are shipping a post-incident review and a delivery notification within two weeks.'
        : tone === 'Direct'
          ? 'Here is what changed, and here is the date for the rest.'
          : 'We are sorry this landed on you, and we have a fix in flight.'
    }`

  const queueList = queue.filter((review) => !posted.includes(review.id))

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Public reviews</Fb2Kicker>
            <CardTitle className="text-[15px]">Response queue</CardTitle>
            <Fb2Meta>
              {queueList.length} awaiting a reply · average response time 6 hours
            </Fb2Meta>
          </div>
          <Badge tone="warning" size="sm">
            <Inbox className="size-3" />
            {queueList.length}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Label className="text-[11px] text-subtle">Reply tone</Label>
          <Segmented
            size="sm"
            value={tone}
            onChange={setTone}
            options={REPLY_TONES.map((item) => ({ value: item, label: item }))}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-2 p-4 pt-0">
        {queueList.length === 0 ? (
          <EmptyState
            icon={<LifeBuoy className="size-5" />}
            title="The queue is empty"
            description="Every public review from the last thirty days has an answer."
            action={
              <Button size="xs" variant="outline" onClick={() => setPosted([])}>
                Reset demo queue
              </Button>
            }
            className="py-8"
          />
        ) : (
          queueList.map((review) => (
            <article key={review.id} className="rounded-md border border-line bg-surface p-2.5">
              <div className="mb-1.5 flex items-center gap-2">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      className={cn(
                        'size-3',
                        index < review.rating ? 'fill-warning text-warning' : 'text-line-strong',
                      )}
                    />
                  ))}
                </div>
                <span className="text-[11.5px] font-medium text-fg">{review.author}</span>
                <Badge tone="neutral" size="sm">
                  {review.platform}
                </Badge>
                <span className="ml-auto font-mono text-[10px] text-subtle">{review.id.toUpperCase()}</span>
              </div>
              <p className="text-[11.5px] leading-relaxed text-muted">{review.text}</p>
              <Textarea
                rows={2}
                aria-label={`Draft reply to ${review.author}`}
                className="mt-2 text-[11.5px]"
                value={drafts[review.id] ?? ''}
                placeholder={draftFor(review)}
                onChange={(event) =>
                  setDrafts((prev) => ({ ...prev, [review.id]: event.target.value }))
                }
              />
              <div className="mt-2 flex items-center gap-2">
                <Button
                  size="xs"
                  onClick={() => setPosted((prev) => [...prev, review.id])}
                >
                  <Send className="size-3.5" />
                  Post reply
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    void copy(draftFor(review))
                  }}
                >
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  Copy draft
                </Button>
                <Button size="xs" variant="ghost" className="ml-auto" onClick={() => setQueue((prev) => prev.filter((item) => item.id !== review.id))}>
                  <Trash className="size-3.5" />
                  Dismiss
                </Button>
              </div>
            </article>
          ))
        )}
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>Tone changes every draft that has not been edited</Fb2Meta>
        <Badge tone="info" size="sm">
          {posted.length} posted
        </Badge>
      </CardFooter>
    </Card>
  )
}

interface Question {
  id: string
  type: 'single' | 'multi' | 'scale' | 'text'
  prompt: string
  required: boolean
}

const QUESTION_OPTIONS = [
  { value: 'single', label: 'Single choice' },
  { value: 'multi', label: 'Multiple choice' },
  { value: 'scale', label: 'Rating scale' },
  { value: 'text', label: 'Free text' },
]

const SURVEY_SEED: Question[] = [
  { id: 'q1', type: 'scale', prompt: 'How confident are you that a query under 5s will complete?', required: true },
  { id: 'q2', type: 'multi', prompt: 'Which surfaces do you use weekly?', required: true },
  { id: 'q3', type: 'single', prompt: 'Which plan are you on today?', required: false },
  { id: 'q4', type: 'text', prompt: 'What would you change about the last release?', required: false },
]

function Fb2SurveyBuilder() {
  const [questions, setQuestions] = useState<Question[]>(SURVEY_SEED)
  const [draft, setDraft] = useState('')
  const [type, setType] = useState<Question['type']>('single')
  const [preview, setPreview] = useState(false)

  const move = (index: number, direction: -1 | 1): void => {
    setQuestions((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const current = next[index]
      const swap = next[target]
      if (!current || !swap) return prev
      next[index] = swap
      next[target] = current
      return next
    })
  }

  const add = (): void => {
    const prompt = draft.trim()
    if (prompt.length < 4) return
    setQuestions((prev) => [...prev, { id: `q-${prev.length + 1}`, type, prompt, required: false }])
    setDraft('')
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Survey builder · Release 5.4</Fb2Kicker>
            <CardTitle className="text-[15px]">Post-release pulse</CardTitle>
            <Fb2Meta>{questions.length} questions · 4 sent · 11% response rate</Fb2Meta>
          </div>
          <Segmented
            size="sm"
            value={preview ? 'preview' : 'edit'}
            onChange={(value) => setPreview(value === 'preview')}
            options={[
              { value: 'edit', label: 'Edit' },
              { value: 'preview', label: 'Preview' },
            ]}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-2.5 p-4 pt-0">
        {preview ? (
          <ol className="space-y-2">
            {questions.map((question, index) => (
              <li key={question.id} className="rounded-md border border-line p-2.5">
                <p className="text-[12px] font-medium text-fg">
                  {index + 1}. {question.prompt}
                  {question.required ? <span className="ml-1 text-danger">*</span> : null}
                </p>
                {question.type === 'scale' ? (
                  <div className="mt-1.5 flex gap-1">
                    {Array.from({ length: 5 }, (_, star) => (
                      <Star key={star} className="size-4 text-line-strong" />
                    ))}
                  </div>
                ) : question.type === 'text' ? (
                  <div className="mt-1.5 h-9 rounded-md border border-dashed border-line" />
                ) : (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {['Team', 'Business', 'Enterprise'].map((option) => (
                      <Badge key={option} tone="neutral" size="sm">
                        {option}
                      </Badge>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <ol className="space-y-1.5">
            {questions.map((question, index) => (
              <li
                key={question.id}
                className="flex items-start gap-2 rounded-md border border-line bg-surface p-2.5"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-2 font-mono text-[10px] text-subtle">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] leading-snug text-fg">{question.prompt}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge tone="primary" size="sm">
                      {question.type}
                    </Badge>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[10.5px] text-muted">
                      <Checkbox
                        checked={question.required}
                        onCheckedChange={(value) =>
                          setQuestions((prev) =>
                            prev.map((item) =>
                              item.id === question.id ? { ...item, required: value === true } : item,
                            ),
                          )
                        }
                      />
                      Required
                    </label>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-0.5">
                  <button
                    type="button"
                    aria-label="Move question up"
                    onClick={() => move(index, -1)}
                    className="cursor-pointer rounded-xs p-0.5 text-subtle transition-colors hover:text-fg"
                  >
                    <ArrowUp className="size-3" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move question down"
                    onClick={() => move(index, 1)}
                    className="cursor-pointer rounded-xs p-0.5 text-subtle transition-colors hover:text-fg"
                  >
                    <ArrowDown className="size-3" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete question"
                    onClick={() =>
                      setQuestions((prev) => prev.filter((item) => item.id !== question.id))
                    }
                    className="cursor-pointer rounded-xs p-0.5 text-subtle transition-colors hover:text-danger"
                  >
                    <Trash className="size-3" />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}

        {!preview ? (
          <div className="space-y-2 rounded-md border border-dashed border-line p-2.5">
            <Input
              value={draft}
              placeholder="Ask something useful"
              aria-label="New question prompt"
              className="h-8 text-[12px]"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') add()
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Select
                size="sm"
                value={type}
                onValueChange={(value) => {
                  if (value === 'single' || value === 'multi' || value === 'scale' || value === 'text') {
                    setType(value)
                  }
                }}
                className="w-36 text-[11px]"
                options={QUESTION_OPTIONS}
              />
              <Button size="sm" variant="secondary" disabled={draft.trim().length < 4} onClick={add}>
                <Plus className="size-4" />
                Add question
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>Draft autosaved a few seconds ago</Fb2Meta>
        <Button size="xs">
          <Send className="size-3.5" />
          Send to 412 recipients
        </Button>
      </CardFooter>
    </Card>
  )
}

interface TriageCard {
  id: string
  title: string
  votes: number
  source: string
}

const TRIAGE_COLUMNS = [
  { id: 'new', label: 'New', tone: 'info' as const },
  { id: 'triaged', label: 'Triaged', tone: 'primary' as const },
  { id: 'planned', label: 'Planned', tone: 'accent' as const },
  { id: 'closed', label: 'Closed', tone: 'neutral' as const },
]

const TRIAGE_SEED: Record<string, TriageCard[]> = {
  new: [
    { id: 'c1', title: 'Bulk edit across filtered rows', votes: 142, source: 'Sales' },
    { id: 'c2', title: 'Explain why a query was slow', votes: 96, source: 'Support' },
    { id: 'c3', title: 'Keyboard shortcut reference', votes: 58, source: 'Interviews' },
  ],
  triaged: [
    { id: 'c4', title: 'Saved filter views', votes: 211, source: 'Research' },
    { id: 'c5', title: 'Per-workspace retention policy', votes: 74, source: 'Sales' },
  ],
  planned: [
    { id: 'c6', title: 'Export scheduling with delivery alerts', votes: 388, source: 'Support' },
  ],
  closed: [{ id: 'c7', title: 'Dark mode for the query editor', votes: 166, source: 'Interviews' }],
}

function Fb2FeedbackTriage() {
  const [board, setBoard] = useState<Record<string, TriageCard[]>>(TRIAGE_SEED)
  const [source, setSource] = useState('All sources')
  const [note, setNote] = useState('')

  const columns = TRIAGE_COLUMNS.map((column) => ({
    ...column,
    items: (board[column.id] ?? []).filter(
      (card) => source === 'All sources' || card.source === source,
    ),
  }))

  const total = columns.reduce(
    (sum, column) => sum + column.items.length,
    0,
  )

  const move = (from: string, to: string, id: string): void => {
    setBoard((prev) => {
      const sourceList = prev[from] ?? []
      const card = sourceList.find((item) => item.id === id)
      if (!card) return prev
      return {
        ...prev,
        [from]: sourceList.filter((item) => item.id !== id),
        [to]: [...(prev[to] ?? []), card],
      }
    })
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Triage · Weekly review on Fridays</Fb2Kicker>
            <CardTitle className="text-[15px]">Feedback board</CardTitle>
            <Fb2Meta>{total} items in scope · 4 sources merged</Fb2Meta>
          </div>
          <Select
            size="sm"
            value={source}
            onValueChange={setSource}
            className="w-32 text-[11px]"
            options={[
              { value: 'All sources', label: 'All sources' },
              { value: 'Support', label: 'Support' },
              { value: 'Sales', label: 'Sales' },
              { value: 'Research', label: 'Research' },
              { value: 'Interviews', label: 'Interviews' },
            ]}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-2.5 p-4 pt-0">
        <div className="grid gap-2 sm:grid-cols-2">
          {columns.map((column) => (
            <section key={column.id} className="rounded-md border border-line bg-surface-2/30 p-2">
              <header className="mb-1.5 flex items-center gap-2 px-0.5">
                <Badge tone={column.tone} size="sm">
                  {column.label}
                </Badge>
                <span className="font-mono text-[10.5px] text-subtle">{column.items.length}</span>
              </header>
              <ul className="space-y-1.5">
                {column.items.map((card) => {
                  const index = TRIAGE_COLUMNS.findIndex((item) => item.id === column.id)
                  return (
                    <li key={card.id} className="rounded-sm border border-line bg-surface p-2">
                      <p className="text-[11.5px] leading-snug text-fg">{card.title}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-mono text-[10px] text-subtle">{card.votes} votes</span>
                        <Badge tone="neutral" size="sm">
                          {card.source}
                        </Badge>
                        <span className="ml-auto flex items-center gap-0.5">
                          <button
                            type="button"
                            aria-label={`Move ${card.title} back`}
                            disabled={index === 0}
                            onClick={() => move(column.id, TRIAGE_COLUMNS[index - 1].id, card.id)}
                            className="cursor-pointer rounded-xs p-0.5 text-subtle transition-colors hover:text-fg disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ArrowUp className="size-3" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${card.title} forward`}
                            disabled={index === TRIAGE_COLUMNS.length - 1}
                            onClick={() => move(column.id, TRIAGE_COLUMNS[index + 1].id, card.id)}
                            className="cursor-pointer rounded-xs p-0.5 text-subtle transition-colors hover:text-fg disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ArrowDown className="size-3" />
                          </button>
                        </span>
                      </div>
                    </li>
                  )
                })}
                {column.items.length === 0 ? (
                  <li className="rounded-sm border border-dashed border-line px-2 py-3 text-center text-[10.5px] text-subtle">
                    Empty
                  </li>
                ) : null}
              </ul>
            </section>
          ))}
        </div>

        <div className="flex items-end gap-2 rounded-md border border-line p-2.5">
          <Field label="Triage note" htmlFor="fb2-triage-note" className="flex-1">
            <Textarea
              id="fb2-triage-note"
              rows={2}
              value={note}
              placeholder="Why was this accepted, and what would falsify it?"
              className="text-[12px]"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <Button size="sm" variant="secondary" disabled={note.trim().length < 4} onClick={() => setNote('')}>
            <Pin className="size-4" />
            Pin note
          </Button>
        </div>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>Reviewed by 6 people · next review 20 March</Fb2Meta>
        <Button size="xs" variant="ghost">
          <ClipboardList className="size-3.5" />
          Export
        </Button>
      </CardFooter>
    </Card>
  )
}

interface Flag {
  id: string
  name: string
  description: string
  rollout: number
  enabled: boolean
  envs: string[]
  targeting: string[]
}

const FLAG_SEED: Flag[] = [
  {
    id: 'fl1',
    name: 'query-timeline-v2',
    description: 'New query timeline with virtualised rows.',
    rollout: 25,
    enabled: true,
    envs: ['production', 'staging'],
    targeting: ['enterprise', 'eu-central'],
  },
  {
    id: 'fl2',
    name: 'onboarding-checklist',
    description: 'Guided checklist on first login.',
    rollout: 100,
    enabled: true,
    envs: ['production', 'staging', 'development'],
    targeting: ['all'],
  },
  {
    id: 'fl3',
    name: 'pricing-page-v3',
    description: 'Revised pricing page with annual toggle.',
    rollout: 0,
    enabled: false,
    envs: ['production'],
    targeting: ['internal'],
  },
  {
    id: 'fl4',
    name: 'bulk-export',
    description: 'Scheduled exports with delivery alerts.',
    rollout: 60,
    enabled: true,
    envs: ['production', 'staging'],
    targeting: ['beta-program', 'annual-plans'],
  },
]

function Fb2FeatureFlags() {
  const [flags, setFlags] = useState<Flag[]>(FLAG_SEED)
  const [killed, setKilled] = useState<string[]>([])
  const [env, setEnv] = useState<'production' | 'staging'>('production')

  const visible = flags.filter((flag) => flag.envs.includes(env))

  const update = (id: string, patch: Partial<Flag>): void => {
    setFlags((prev) => prev.map((flag) => (flag.id === id ? { ...flag, ...patch } : flag)))
  }

  const kill = (id: string): void => {
    setKilled((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const live = visible.filter((flag) => flag.enabled && !killed.includes(flag.id)).length

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Feature flags</Fb2Kicker>
            <CardTitle className="text-[15px]">Rollout control</CardTitle>
            <Fb2Meta>
              {live} live in {env} · {flags.length - visible.length} not present here
            </Fb2Meta>
          </div>
          <Segmented
            size="sm"
            value={env}
            onChange={setEnv}
            options={[
              { value: 'production', label: 'Production' },
              { value: 'staging', label: 'Staging' },
            ]}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-2 p-4 pt-0">
        {visible.map((flag) => {
          const isKilled = killed.includes(flag.id)
          return (
            <div
              key={flag.id}
              className={cn(
                'rounded-md border p-2.5 transition-colors',
                isKilled ? 'border-danger/40 bg-danger/5' : 'border-line bg-surface',
              )}
            >
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-[12px] text-fg">{flag.name}</p>
                  <p className="mt-0.5 text-[11px] text-subtle">{flag.description}</p>
                </div>
                <Switch
                  checked={flag.enabled && !isKilled}
                  aria-label={`Toggle ${flag.name}`}
                  onCheckedChange={(checked) => update(flag.id, { enabled: checked })}
                />
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <Slider
                  value={[flag.rollout]}
                  min={0}
                  max={100}
                  step={5}
                  disabled={isKilled}
                  aria-label={`Rollout for ${flag.name}`}
                  onValueChange={(value) => {
                    const next = value[0]
                    if (typeof next === 'number') update(flag.id, { rollout: next })
                  }}
                  className="flex-1"
                />
                <span className="w-9 shrink-0 text-right font-mono text-[11px] text-fg">
                  {flag.rollout}%
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {flag.targeting.map((segment) => (
                  <Badge key={segment} tone="neutral" size="sm">
                    {segment}
                  </Badge>
                ))}
                {flag.targeting.length === 0 ? (
                  <span className="text-[10.5px] text-subtle">No targeting rules</span>
                ) : null}
                <Button
                  size="xs"
                  variant={isKilled ? 'soft' : 'ghost'}
                  className="ml-auto"
                  onClick={() => kill(flag.id)}
                >
                  <Zap className="size-3.5" />
                  {isKilled ? 'Restore' : 'Kill switch'}
                </Button>
              </div>

              {isKilled ? (
                <p className="mt-1.5 text-[10.5px] text-danger">
                  Serving the previous variant to everyone in {env}.
                </p>
              ) : null}
            </div>
          )
        })}
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>Changes propagate within 30 seconds</Fb2Meta>
        <Badge tone={killed.length > 0 ? 'danger' : 'neutral'} size="sm">
          {killed.length} killed
        </Badge>
      </CardFooter>
    </Card>
  )
}

interface Variant {
  id: string
  label: string
  users: number
  conversion: number
}

const EXPERIMENT_VARIANTS: Variant[] = [
  { id: 'ctl', label: 'Control', users: 18420, conversion: 11.8 },
  { id: 'a', label: 'Variant A · single column', users: 9210, conversion: 14.2 },
  { id: 'b', label: 'Variant B · two columns', users: 9211, conversion: 12.6 },
]

function Fb2ExperimentResults() {
  const [metric, setMetric] = useState<'signup' | 'retention'>('signup')

  const control = EXPERIMENT_VARIANTS[0]
  const best = EXPERIMENT_VARIANTS.slice(1).reduce((winner, variant) =>
    variant.conversion > winner.conversion ? variant : winner,
  )
  const uplift = ((best.conversion - control.conversion) / control.conversion) * 100

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Experiment · EXP-1182 · stopped 13 March</Fb2Kicker>
            <CardTitle className="text-[15px]">Onboarding checklist layout</CardTitle>
            <Fb2Meta>36,841 users · ran 18 days · 95% confidence</Fb2Meta>
          </div>
          <Badge tone="success" size="sm">
            <Target className="size-3" />
            Winner found
          </Badge>
        </div>
        <Segmented
          size="sm"
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'signup', label: 'Signup completion' },
            { value: 'retention', label: '7-day retention' },
          ]}
        />
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        {EXPERIMENT_VARIANTS.map((variant) => {
          const isControl = variant.id === 'ctl'
          const relative = ((variant.conversion - control.conversion) / control.conversion) * 100
          const width =
            metric === 'signup'
              ? (variant.conversion / 100) * 100
              : Math.min(100, variant.conversion * 3.6)
          return (
            <div key={variant.id} className="rounded-md border border-line p-2.5">
              <div className="mb-1.5 flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-fg">
                  {variant.label}
                </span>
                {isControl ? (
                  <Badge tone="neutral" size="sm">
                    baseline
                  </Badge>
                ) : null}
                <span className="font-mono text-[11px] text-subtle">
                  {variant.users.toLocaleString()} users
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-pill bg-surface-2">
                  <span
                    className={cn(
                      'block h-full rounded-pill transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
                      isControl ? 'bg-line-strong' : 'bg-primary',
                    )}
                    style={{ width: `${width}%` }}
                  />
                </span>
                <span className="w-11 shrink-0 text-right font-mono text-[11px] text-fg">
                  {metric === 'signup' ? `${variant.conversion}%` : variant.conversion.toFixed(1)}
                </span>
              </div>
              {!isControl ? (
                <p
                  className={cn(
                    'mt-1 flex items-center gap-1 font-mono text-[10px]',
                    relative > 0 ? 'text-success' : 'text-danger',
                  )}
                >
                  {relative > 0 ? (
                    <TrendingUp className="size-3" />
                  ) : (
                    <TrendingDown className="size-3" />
                  )}
                  {relative > 0 ? '+' : ''}
                  {relative.toFixed(1)}% vs control
                </p>
              ) : null}
            </div>
          )
        })}

        <Alert
          tone="success"
          icon={<CircleCheck className="mt-0.5 size-4 text-success" />}
          title={`${best.label} wins by ${uplift.toFixed(1)}%`}
        >
          Probability of superiority 0.97, above the 0.95 threshold. Recommended to ship to all new
          workspaces.
        </Alert>

        <div className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface-2/50 px-2.5 py-2">
          <span className="text-[10.5px] text-subtle">Guardrail: unsubscribe rate unchanged at 1.1%</span>
          <Kbd>⌘↵</Kbd>
        </div>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>Assigned by workspace hash, 50/25/25</Fb2Meta>
        <Button size="xs" variant="outline">
          Ship winner
        </Button>
      </CardFooter>
    </Card>
  )
}

const DIGEST_THEMES = [
  {
    id: 'dg1',
    theme: 'Faster reporting',
    mentions: 1284,
    interviews: 38,
    tickets: 412,
    sales: 233,
    roadmap: 'Query timeline v2',
    strength: 92,
  },
  {
    id: 'dg2',
    theme: 'Clearer pricing',
    mentions: 612,
    interviews: 14,
    tickets: 88,
    sales: 190,
    roadmap: 'Pricing page v3',
    strength: 74,
  },
  {
    id: 'dg3',
    theme: 'Role-based access',
    mentions: 438,
    interviews: 21,
    tickets: 164,
    sales: 96,
    roadmap: 'Per-component themes',
    strength: 58,
  },
  {
    id: 'dg4',
    theme: 'Offline exports',
    mentions: 196,
    interviews: 9,
    tickets: 121,
    sales: 24,
    roadmap: 'Not on the roadmap',
    strength: 31,
  },
]

function Fb2RoadmapDigest() {
  const [threshold, setThreshold] = useState(50)
  const [dismissed, setDismissed] = useState<string[]>([])

  const visible = DIGEST_THEMES.filter(
    (theme) => theme.strength >= threshold && !dismissed.includes(theme.id),
  )

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Roadmap digest · February</Fb2Kicker>
            <CardTitle className="text-[15px]">What customers asked for</CardTitle>
            <Fb2Meta>
              {visible.length} themes above {threshold}% confidence · 4,182 signals weighted
            </Fb2Meta>
          </div>
          <Badge tone="primary" size="sm">
            <Megaphone className="size-3" />
            Digest
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Label className="shrink-0 text-[11px] text-subtle">Min. confidence</Label>
          <Slider
            value={[threshold]}
            min={20}
            max={90}
            step={5}
            className="flex-1"
            aria-label="Minimum confidence"
            onValueChange={(value) => {
              const next = value[0]
              if (typeof next === 'number') setThreshold(next)
            }}
          />
          <span className="w-8 shrink-0 text-right font-mono text-[11px] text-fg">{threshold}%</span>
        </div>
      </CardHeader>

      <CardContent className="space-y-2 p-4 pt-0">
        {visible.length === 0 ? (
          <p className="rounded-md border border-dashed border-line px-3 py-5 text-center text-[12px] text-subtle">
            No theme clears {threshold}% confidence.
          </p>
        ) : (
          visible.map((theme) => (
            <article key={theme.id} className="rounded-md border border-line bg-surface p-2.5">
              <div className="mb-1.5 flex items-center gap-2">
                <h4 className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-fg">
                  {theme.theme}
                </h4>
                <span className="font-mono text-[11px] text-muted">{theme.strength}%</span>
                <button
                  type="button"
                  aria-label={`Dismiss ${theme.theme}`}
                  onClick={() => setDismissed((prev) => [...prev, theme.id])}
                  className="cursor-pointer rounded-xs p-0.5 text-subtle transition-colors hover:text-danger"
                >
                  <Trash className="size-3" />
                </button>
              </div>
              <Progress
                value={theme.strength}
                tone={theme.strength >= 75 ? 'success' : theme.strength >= 50 ? 'warning' : 'danger'}
                className="h-1.5"
              />
              <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                {[
                  { label: 'Interviews', value: theme.interviews, icon: Users },
                  { label: 'Tickets', value: theme.tickets, icon: LifeBuoy },
                  { label: 'Sales', value: theme.sales, icon: Target },
                ].map((source) => (
                  <div key={source.label} className="rounded-sm bg-surface-2/60 px-1 py-1.5">
                    <source.icon className="mx-auto mb-0.5 size-3 text-subtle" />
                    <p className="font-mono text-[11px] text-fg">{source.value}</p>
                    <p className="text-[9px] text-subtle">{source.label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-subtle">
                <Pin className="size-3 shrink-0" />
                Maps to {theme.roadmap}
              </p>
            </article>
          ))
        )}
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>
          {dismissed.length} dismissed this cycle
        </Fb2Meta>
        <Button size="xs" variant="ghost" onClick={() => setDismissed([])}>
          Undo dismissals
        </Button>
      </CardFooter>
    </Card>
  )
}

interface Macro {
  id: string
  title: string
  category: string
  body: string
  uses: number
}

const MACRO_SEED: Macro[] = [
  {
    id: 'm1',
    title: 'Export failure with a retry',
    category: 'Troubleshooting',
    body: 'The export failed before delivery, so nothing was sent. Retry now and it will start from the last checkpoint — you do not need to re-run the query.',
    uses: 412,
  },
  {
    id: 'm2',
    title: 'Scheduled maintenance window',
    category: 'Incidents',
    body: 'We are running scheduled maintenance in {{region}} until {{time}}. Queries and dashboards are unaffected; scheduled exports may be delayed by up to ten minutes.',
    uses: 96,
  },
  {
    id: 'm3',
    title: 'Clarifying a seat count',
    category: 'Billing',
    body: 'Your workspace shows {{seats}} paid seats as of {{date}}. Any change made after that date is prorated on the next invoice.',
    uses: 218,
  },
  {
    id: 'm4',
    title: 'Escalating to engineering',
    category: 'Escalation',
    body: 'I have reproduced this on account {{account}} and attached the request id. I am escalating with priority {{priority}} and will update you within one business day.',
    uses: 74,
  },
  {
    id: 'm5',
    title: 'Closing after resolution',
    category: 'Closing',
    body: 'Glad that worked. I am closing this ticket, but reply any time to reopen it with the full history attached.',
    uses: 604,
  },
]

const MACRO_CATEGORIES = ['All', 'Troubleshooting', 'Incidents', 'Billing', 'Escalation', 'Closing']

function Fb2MacroLibrary() {
  const { copied, copy } = useCopy()
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<string>(MACRO_SEED[0].id)
  const [inserted, setInserted] = useState<Record<string, number>>({})

  const query = search.trim().toLowerCase()
  const visible = MACRO_SEED.filter((macro) => {
    const matchesCategory = category === 'All' || macro.category === category
    const matchesQuery =
      query.length === 0 ||
      macro.title.toLowerCase().includes(query) ||
      macro.body.toLowerCase().includes(query)
    return matchesCategory && matchesQuery
  })

  const current = MACRO_SEED.find((macro) => macro.id === selected) ?? MACRO_SEED[0]

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Fb2Kicker>Support · Shared responses</Fb2Kicker>
            <CardTitle className="text-[15px]">Macro library</CardTitle>
            <Fb2Meta>
              {visible.length} of {MACRO_SEED.length} macros · used 1,404 times this month
            </Fb2Meta>
          </div>
          {copied ? (
            <Badge tone="success" size="sm">
              <Check className="size-3" />
              Copied
            </Badge>
          ) : null}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle" />
          <Input
            value={search}
            placeholder="Search macros"
            aria-label="Search macros"
            className="h-8 pl-8 text-[12px]"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="atlas-scroll-x no-scrollbar -mx-1 flex items-center gap-1 px-1 pb-1">
          {MACRO_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                'shrink-0 cursor-pointer rounded-pill border px-2 py-0.5 text-[10.5px] transition-colors',
                category === item
                  ? 'border-transparent bg-primary text-primary-fg'
                  : 'border-line bg-surface-2 text-muted hover:text-fg',
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="grid gap-3 p-4 pt-0 sm:grid-cols-[1fr_140px]">
        <ul className="space-y-1.5">
          {visible.length === 0 ? (
            <li className="rounded-md border border-dashed border-line px-3 py-5 text-center text-[12px] text-subtle">
              Nothing matches “{search}”.
            </li>
          ) : (
            visible.map((macro) => (
              <li key={macro.id}>
                <button
                  type="button"
                  onClick={() => setSelected(macro.id)}
                  className={cn(
                    'w-full cursor-pointer rounded-md border p-2.5 text-left transition-colors',
                    selected === macro.id
                      ? 'border-primary/40 bg-primary-soft/50'
                      : 'border-line bg-surface hover:bg-surface-2/60',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-fg">
                      {macro.title}
                    </span>
                    {inserted[macro.id] ? (
                      <Badge tone="success" size="sm">
                        {inserted[macro.id]}×
                      </Badge>
                    ) : null}
                  </span>
                  <span className="mt-1 flex items-center gap-2 text-[10px] text-subtle">
                    <Badge tone="neutral" size="sm">
                      {macro.category}
                    </Badge>
                    {macro.uses} uses
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="space-y-2 border-t border-line pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
          <Fb2Kicker>Preview</Fb2Kicker>
          <p className="text-[11.5px] leading-relaxed text-muted">{current.body}</p>
          <div className="flex flex-wrap gap-1">
            {Array.from(current.body.matchAll(/\{\{(\w+)\}\}/g)).map((match) => (
              <Badge key={match[1]} tone="accent" size="sm">
                {match[1]}
              </Badge>
            ))}
          </div>
          <div className="space-y-1">
            <Button
              size="xs"
              block
              onClick={() =>
                setInserted((prev) => ({ ...prev, [current.id]: (prev[current.id] ?? 0) + 1 }))
              }
            >
              <Mail className="size-3.5" />
              Insert into reply
            </Button>
            <Button
              size="xs"
              variant="outline"
              block
              onClick={() => {
                void copy(current.body)
              }}
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              Copy with placeholders
            </Button>
          </div>
        </div>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <Fb2Meta>Reviewed monthly by the support leads</Fb2Meta>
        <Button size="xs" variant="ghost">
          <Plus className="size-3.5" />
          New macro
        </Button>
      </CardFooter>
    </Card>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'fb2-public-status',
    name: { zh: '按服务分组的公开状态板', en: 'Public Status Board by Service' },
    description: {
      zh: '整体横幅汇总最高严重度，分组列表逐条显示组件状态与九十天可用率',
      en: 'A banner summarises the worst severity while grouped rows show each component and its 90-day uptime',
    },
    category: 'feedback-view',
    tags: ['status', 'uptime', 'incidents'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2PublicStatusBoard,
  },
  {
    id: 'fb2-postmortem',
    name: { zh: '故障复盘页', en: 'Incident Postmortem' },
    description: {
      zh: '严重度、影响数据、事件时间线与带负责人和到期日的行动项同页排布',
      en: 'Severity, impact figures, an incident timeline and action items with owners and due dates on one page',
    },
    category: 'feedback-view',
    tags: ['postmortem', 'timeline', 'actions'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2Postmortem,
  },
  {
    id: 'fb2-sla-dashboard',
    name: { zh: 'SLA 达标看板', en: 'SLA Dashboard' },
    description: {
      zh: '各套餐的合同目标与实测值画在同一进度条上，响应时间分布独立统计',
      en: 'Contract targets and measured values share one bar per tier, with first-response distribution below',
    },
    category: 'feedback-view',
    tags: ['sla', 'uptime', 'breach'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2SlaDashboard,
  },
  {
    id: 'fb2-uptime-calendar',
    name: { zh: '可用率日历', en: 'Uptime Calendar' },
    description: {
      zh: '九十个色块按状态着色，悬浮读出当日说明，并可只显示发生过故障的日期',
      en: 'Ninety cells coloured by status, read on hover, with a filter that leaves only incident days',
    },
    category: 'feedback-view',
    tags: ['uptime', 'calendar', 'history'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2UptimeCalendar,
  },
  {
    id: 'fb2-alert-routing',
    name: { zh: '告警路由规则', en: 'Alert Routing Rules' },
    description: {
      zh: '按顺序展开的匹配规则带开关与目标徽标，可追加一条默认关闭的新规则',
      en: 'Ordered match rules expand into destinations with switches, and a new rule can be appended disabled',
    },
    category: 'feedback-view',
    tags: ['alerting', 'routing', 'rules'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2AlertRouting,
  },
  {
    id: 'fb2-oncall-rota',
    name: { zh: '值班排期表', en: 'On-call Schedule' },
    description: {
      zh: '按周切换的主备值班表，交接时间可改并标出尚未补齐的缺口',
      en: 'A primary and secondary rota that switches by week, with an editable handover time and flagged gaps',
    },
    category: 'feedback-view',
    tags: ['oncall', 'schedule', 'rota'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2OncallRota,
  },
  {
    id: 'fb2-escalation-policy',
    name: { zh: '升级策略编辑器', en: 'Escalation Policy Editor' },
    description: {
      zh: '分级延时与通知目标可增删，并用严重度模拟判断会落到第几级',
      en: 'Per-level delays and targets can be added or removed, with a severity simulation showing the level reached',
    },
    category: 'feedback-view',
    tags: ['escalation', 'policy', 'simulation'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2EscalationPolicy,
  },
  {
    id: 'fb2-incident-timeline',
    name: { zh: '带参与者的处置时间线', en: 'Incident Timeline with Participants' },
    description: {
      zh: '按通话、聊天、电话和公告四个来源过滤处置记录，参与者头像可查角色',
      en: 'Filter response entries by pager, chat, phone and status, with participant avatars revealing their role',
    },
    category: 'feedback-view',
    tags: ['incident', 'timeline', 'participants'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2IncidentTimeline,
  },
  {
    id: 'fb2-error-budget',
    name: { zh: '错误预算追踪', en: 'Error Budget Tracker' },
    description: {
      zh: '预算消耗、燃尽倍率与预计耗尽日期并列，各服务单独计量并提示冻结策略',
      en: 'Budget consumed, burn rate and projected exhaustion sit side by side, with per-service burn and a freeze toggle',
    },
    category: 'feedback-view',
    tags: ['slo', 'error-budget', 'burn-rate'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2ErrorBudget,
  },
  {
    id: 'fb2-reliability-scorecard',
    name: { zh: '可靠性记分卡', en: 'Reliability Scorecard' },
    description: {
      zh: '五个维度按权重合成总分，区间切换同时改变内联 SVG 走势线的采样',
      en: 'Five weighted dimensions compose one score, and the range switch also changes the inline SVG trend sample',
    },
    category: 'feedback-view',
    tags: ['reliability', 'scorecard', 'trend'],
    engines: ['svg', 'css', 'radix'],
    deps: [],
    demo: Fb2ReliabilityScorecard,
  },
  {
    id: 'fb2-sentiment-summary',
    name: { zh: '客户情绪汇总', en: 'Customer Sentiment Summary' },
    description: {
      zh: '主题按变化量或提及量排序，涨跌方向用颜色区分，并附上真实原话',
      en: 'Themes rank by movement or by volume with colour-coded direction, followed by verbatim quotes',
    },
    category: 'feedback-view',
    tags: ['sentiment', 'themes', 'quotes'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2SentimentSummary,
  },
  {
    id: 'fb2-review-responses',
    name: { zh: '公开评价回复队列', en: 'Review Response Queue' },
    description: {
      zh: '语气切换重写未被编辑的草稿，回复后条目离队，清空时切换到空状态',
      en: 'Tone changes rewrite unedited drafts, posting removes an item, and emptying the queue swaps in an empty state',
    },
    category: 'feedback-view',
    tags: ['reviews', 'queue', 'drafts'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2ReviewResponses,
  },
  {
    id: 'fb2-survey-builder',
    name: { zh: '问卷构建器', en: 'Survey Builder' },
    description: {
      zh: '题目可换类型、排序、设必填，预览模式按题型渲染真实的作答界面',
      en: 'Questions change type, reorder and toggle required, with a preview that renders the real input per type',
    },
    category: 'feedback-view',
    tags: ['survey', 'builder', 'questions'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2SurveyBuilder,
  },
  {
    id: 'fb2-feedback-triage',
    name: { zh: '反馈分诊看板', en: 'Feedback Triage Board' },
    description: {
      zh: '四列看板按来源过滤，卡片用箭头在列之间移动并可附上分诊理由',
      en: 'A four-column board filters by source, moves cards with arrows, and captures a written triage rationale',
    },
    category: 'feedback-view',
    tags: ['triage', 'board', 'votes'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2FeedbackTriage,
  },
  {
    id: 'fb2-feature-flags',
    name: { zh: '功能开关与灰度比例', en: 'Feature Flags with Rollout' },
    description: {
      zh: '每个开关有灰度滑杆、定向分群与环境开关，紧急停用后立即标红并可恢复',
      en: 'Each flag has a rollout slider, targeting chips and an environment switch, with a kill switch that flags red',
    },
    category: 'feedback-view',
    tags: ['flags', 'rollout', 'targeting'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2FeatureFlags,
  },
  {
    id: 'fb2-experiment-results',
    name: { zh: '实验结果对比', en: 'Experiment Results Comparison' },
    description: {
      zh: '对照组与变体并排计算相对提升，主指标切换同时改变条长与单位',
      en: 'Control and variants compute relative uplift side by side, with the metric switch changing bar length and unit',
    },
    category: 'feedback-view',
    tags: ['experiment', 'variants', 'uplift'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2ExperimentResults,
  },
  {
    id: 'fb2-roadmap-digest',
    name: { zh: '路线图反馈摘要', en: 'Roadmap Feedback Digest' },
    description: {
      zh: '把访谈、工单和销售三类信号合并成主题强度，并与对应路线图条目挂钩',
      en: 'Merges interview, ticket and sales signals into theme strength and links each theme to a roadmap item',
    },
    category: 'feedback-view',
    tags: ['roadmap', 'digest', 'signals'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2RoadmapDigest,
  },
  {
    id: 'fb2-macro-library',
    name: { zh: '客服话术库', en: 'Support Macro Library' },
    description: {
      zh: '按分类与搜索筛选话术，右侧预览抽出占位变量并统计本回复队列的插入次数',
      en: 'Filter macros by category and search, with a preview that extracts placeholders and counts inserts this session',
    },
    category: 'feedback-view',
    tags: ['macros', 'library', 'support'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Fb2MacroLibrary,
  },
]

export default entries