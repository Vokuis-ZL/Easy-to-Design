import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent, ReactElement, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  Bookmark,
  Building2,
  Calendar,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  CreditCard,
  Download,
  FileText,
  Filter,
  Gauge,
  Globe,
  History,
  Inbox,
  Key,
  LayoutGrid,
  Mail,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  Rows3,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Table2,
  Timer,
  Trash,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Kbd,
  Progress,
  Segmented,
  Separator,
  Spinner,
  Switch,
} from '@/components/ui/primitives'
import { Checkbox, Field, Input, Select, SwitchField } from '@/components/ui/inputs'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/overlays'
import type { Column } from '@/components/ui/data'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  DataTable,
  EmptyState,
  ScrollArea,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Timeline,
} from '@/components/ui/data'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i

interface RailItem {
  icon: LucideIcon
  label: string
  count?: number
}

function ShellBar({
  title,
  subtitle,
  placeholder,
  value,
  onValueChange,
  actions,
}: {
  title: string
  subtitle: string
  placeholder: string
  value?: string
  onValueChange?: (value: string) => void
  actions?: ReactNode
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-fg">
        <Zap className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-display text-[13px] leading-tight font-semibold text-fg">
          {title}
        </span>
        <span className="block truncate text-[11px] text-subtle">{subtitle}</span>
      </span>
      <div className="relative ml-auto w-full max-w-52">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
          aria-hidden
        />
        <Input
          value={value}
          onChange={(event) => onValueChange?.(event.target.value)}
          placeholder={placeholder}
          aria-label={`${title} search`}
          className="h-8 pl-8 text-[13px]"
        />
      </div>
      {actions}
    </div>
  )
}

function Rail({
  items,
  value,
  onChange,
  width = 'sm:w-44',
  footer,
}: {
  items: RailItem[]
  value: string
  onChange: (value: string) => void
  width?: string
  footer?: ReactNode
}): ReactElement {
  return (
    <aside className={cn('flex w-full shrink-0 flex-col gap-2', width)}>
      <nav className="no-scrollbar flex gap-1 overflow-x-auto pb-0.5 sm:flex-col sm:gap-0.5 sm:overflow-x-visible">
        {items.map((item) => {
          const active = item.label === value
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onChange(item.label)}
              aria-current={active}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] whitespace-nowrap transition-colors sm:w-full',
                active
                  ? 'bg-primary-soft font-medium text-primary'
                  : 'text-muted hover:bg-surface-2 hover:text-fg',
              )}
            >
              <item.icon className="size-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.count !== undefined ? (
                <span
                  className={cn(
                    'ml-1 hidden shrink-0 rounded-pill px-1.5 text-[10px] sm:inline',
                    active ? 'bg-primary/20 text-primary' : 'bg-surface-2 text-subtle',
                  )}
                >
                  {item.count}
                </span>
              ) : null}
            </button>
          )
        })}
      </nav>
      {footer}
    </aside>
  )
}

const DASH_METRICS = [
  { label: 'Net revenue', value: '$412,908', delta: '+12.4%', bars: [42, 55, 48, 71, 64, 82, 96] },
  { label: 'Active seats', value: '1,284', delta: '+3.1%', bars: [58, 60, 63, 61, 70, 74, 79] },
  { label: 'Churn', value: '1.8%', delta: '−0.4%', bars: [30, 34, 28, 40, 36, 26, 22] },
  { label: 'Trial conversion', value: '34.2%', delta: '+5.6%', bars: [22, 34, 40, 46, 52, 66, 88] },
]

const DASH_TABS: { label: string; hint: string; tableScope: string }[] = [
  { label: 'Overview', hint: 'Revenue, seats and conversion across the last 30 days.', tableScope: 'All' },
  { label: 'Growth', hint: 'Only accounts that added a seat in the last 14 days.', tableScope: 'Growth' },
  { label: 'Retention', hint: 'Accounts with a seat removed in the last 30 days.', tableScope: 'Retention' },
  { label: 'Reliability', hint: 'Accounts affected by an incident in the last 7 days.', tableScope: 'Reliability' },
]

const DASH_ROWS: {
  id: string
  name: string
  contact: string
  scope: string
  seats: string
  mrr: string
  trend: number
}[] = [
  { id: 'a-1', name: 'Meridian Group', contact: 'ap@meridian.group', scope: 'Growth', seats: '31 → 38', mrr: '$3,420', trend: 22 },
  { id: 'a-2', name: 'Halcyon Studio', contact: 'billing@halcyon.studio', scope: 'Retention', seats: '14 → 12', mrr: '$1,150', trend: -14 },
  { id: 'a-3', name: 'Vela Systems', contact: 'ops@vela.systems', scope: 'Growth', seats: '6 → 9', mrr: '$870', trend: 50 },
  { id: 'a-4', name: 'Kestrel Co-op', contact: 'finance@kestrel.coop', scope: 'Reliability', seats: '9 → 9', mrr: '$640', trend: 0 },
  { id: 'a-5', name: 'Orbital Transit', contact: 'admin@orbital.transit', scope: 'Retention', seats: '44 → 41', mrr: '$2,910', trend: -7 },
  { id: 'a-6', name: 'Lumen Health', contact: 'it@lumen.health', scope: 'Reliability', seats: '2 → 2', mrr: '$190', trend: 0 },
]

function AdminFilterRail(): ReactElement {
  const [scope, setScope] = useState('Overview')
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)

  const activeTab = DASH_TABS.find((tab) => tab.label === scope) ?? DASH_TABS[0]

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return DASH_ROWS.filter((row) => {
      if (!showAll && activeTab.tableScope !== 'All' && row.scope !== activeTab.tableScope) return false
      if (needle.length === 0) return true
      return `${row.name} ${row.contact}`.toLowerCase().includes(needle)
    })
  }, [activeTab.tableScope, query, showAll])

  const columns: Column<(typeof DASH_ROWS)[number]>[] = [
    {
      key: 'name',
      header: 'Account',
      render: (row) => (
        <span className="flex min-w-0 items-center gap-2">
          <Avatar fallback={row.name.slice(0, 2).toUpperCase()} size={24} />
          <span className="min-w-0">
            <span className="block truncate text-[13px] text-fg">{row.name}</span>
            <span className="block truncate text-[11px] text-subtle">{row.contact}</span>
          </span>
        </span>
      ),
    },
    { key: 'scope', header: 'Signal', render: (row) => <Badge tone="neutral" size="sm">{row.scope}</Badge> },
    { key: 'seats', header: 'Seats', render: (row) => <span className="font-mono text-[11px] text-muted">{row.seats}</span> },
    { key: 'mrr', header: 'MRR', align: 'right', render: (row) => <span className="font-mono text-[11px] text-fg">{row.mrr}</span> },
    {
      key: 'trend',
      header: '30d',
      align: 'right',
      render: (row) => (
        <span
          className={cn(
            'font-mono text-[11px]',
            row.trend > 0 ? 'text-success' : row.trend < 0 ? 'text-danger' : 'text-subtle',
          )}
        >
          {row.trend > 0 ? `+${row.trend}%` : `${row.trend}%`}
        </span>
      ),
    },
  ]

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Atlas Console"
        subtitle="nadia@northwind.dev · Admin"
        placeholder="Filter accounts…"
        value={query}
        onValueChange={setQuery}
        actions={
          <Button size="sm" className="h-8">
            <Plus className="size-4" aria-hidden />
            New account
          </Button>
        }
      />
      <div className="flex flex-col gap-3 lg:flex-row">
        <Rail
          items={DASH_TABS.map((tab) => ({ icon: Gauge, label: tab.label }))}
          value={scope}
          onChange={(value) => {
            setScope(value)
            setShowAll(false)
          }}
          footer={
            <Card className="hidden flex-col gap-2 p-3 sm:flex">
              <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
                <Checkbox checked={showAll} onCheckedChange={(value) => setShowAll(value === true)} />
                Ignore the scope filter
              </label>
              <Separator />
              <p className="text-[11px] leading-relaxed text-subtle">
                Each rail item narrows the table to one signal. Turn this on to see every account at
                once.
              </p>
            </Card>
          }
        />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-sm font-semibold tracking-tight text-fg">
              {activeTab?.label} metrics
            </h2>
            <p className="text-xs text-balance text-muted">{activeTab?.hint}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {DASH_METRICS.map((metric, index) => (
              <Card key={metric.label} className="flex flex-col gap-1.5 p-3">
                <span className="truncate text-[11px] tracking-wide text-subtle uppercase">
                  {metric.label}
                </span>
                <span className="font-display text-base font-semibold tracking-tight text-fg">
                  {metric.value}
                </span>
                <div className="flex h-8 items-end gap-1" aria-hidden>
                  {metric.bars.map((height, barIndex) => (
                    <span
                      key={`${metric.label}-${barIndex}`}
                      className={cn(
                        'flex-1 rounded-xs transition-[height] duration-300',
                        barIndex === metric.bars.length - 1
                          ? index === 2
                            ? 'bg-success'
                            : 'bg-primary'
                          : 'bg-primary/20',
                      )}
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
                <span
                  className={cn(
                    'inline-flex w-fit items-center gap-1 rounded-pill px-1.5 py-0.5 text-[10px] font-medium',
                    metric.delta.startsWith('−') || metric.label === 'Trial conversion'
                      ? 'bg-success/15 text-success'
                      : 'bg-primary/15 text-primary',
                  )}
                >
                  <TrendingUp className="size-2.5" aria-hidden />
                  {metric.delta}
                </span>
              </Card>
            ))}
          </div>
          <DataTable
            columns={columns}
            rows={rows}
            empty="No account matches the current rail filter."
          />
          <p className="text-[11px] text-subtle">
            {rows.length} of {DASH_ROWS.length} accounts · refreshed 2 minutes ago
          </p>
        </div>
      </div>
    </div>
  )
}

const SETTINGS_TABS = [
  { value: 'general', label: 'General' },
  { value: 'members', label: 'Members' },
  { value: 'tokens', label: 'Tokens' },
  { value: 'advanced', label: 'Advanced' },
]

function SettingsTabs(): ReactElement {
  const [workspaceName, setWorkspaceName] = useState('Northwind Design System')
  const [locale, setLocale] = useState('en-GB')
  const [weekStart, setWeekStart] = useState('monday')
  const [saved, setSaved] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const save = (): void => {
    setSaved(true)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaved(false), 2200)
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Workspace settings"
        subtitle="Northwind Design System"
        placeholder="Search settings…"
        actions={
          <Button size="sm" className="h-8" onClick={save}>
            {saved ? 'Saved' : 'Save changes'}
          </Button>
        }
      />
      <Tabs defaultValue="general">
        <TabsList className="max-w-full flex-wrap justify-start rounded-none border-0 border-b border-line bg-transparent p-0 pb-px">
          {SETTINGS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="rounded-sm">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="general">
          <div className="grid gap-3 lg:grid-cols-2">
            <Card className="flex flex-col gap-3 p-4">
              <div className="flex items-center gap-2">
                <Building2 className="size-4 shrink-0 text-subtle" aria-hidden />
                <h3 className="text-[13px] font-medium text-fg">Identity</h3>
              </div>
              <Field label="Workspace name">
                <Input
                  value={workspaceName}
                  onChange={(event) => setWorkspaceName(event.target.value)}
                />
              </Field>
              <Field label="Default locale" hint="Applies to new surfaces only.">
                <Select
                  value={locale}
                  onValueChange={setLocale}
                  options={[
                    { value: 'en-GB', label: 'English (United Kingdom)' },
                    { value: 'de-DE', label: 'Deutsch (Deutschland)' },
                    { value: 'ja-JP', label: '日本語 (日本)' },
                  ]}
                />
              </Field>
              <Field label="Week starts on">
                <Select
                  value={weekStart}
                  onValueChange={setWeekStart}
                  options={[
                    { value: 'monday', label: 'Monday' },
                    { value: 'sunday', label: 'Sunday' },
                  ]}
                />
              </Field>
            </Card>
            <Card className="flex flex-col gap-3 p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 shrink-0 text-subtle" aria-hidden />
                <h3 className="text-[13px] font-medium text-fg">Publishing rules</h3>
              </div>
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox defaultChecked className="mt-0.5" />
                <span className="text-[13px] leading-snug text-muted">
                  Require one approval before a recipe reaches the shared library
                </span>
              </label>
              <Separator />
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox defaultChecked className="mt-0.5" />
                <span className="text-[13px] leading-snug text-muted">
                  Block merges when the frame budget regresses by more than 4ms
                </span>
              </label>
              <Separator />
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox className="mt-0.5" />
                <span className="text-[13px] leading-snug text-muted">
                  Warn when a recipe hardcodes a colour instead of using a token
                </span>
              </label>
              <Button size="xs" variant="outline" className="mt-1 self-start" onClick={save}>
                Reset to workspace defaults
              </Button>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="members">
          <Card className="flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-medium text-fg">Default roles</h3>
              <Badge tone="neutral" size="sm">
                16 members
              </Badge>
            </div>
            <Accordion type="single" collapsible defaultValue="role-editor">
              {[
                {
                  id: 'role-editor',
                  role: 'Editor',
                  detail: 'Authors recipes, publishes drafts and comments. Cannot change shared tokens.',
                },
                {
                  id: 'role-reviewer',
                  role: 'Reviewer',
                  detail: 'Approves or requests changes on any surface in the workspace.',
                },
                {
                  id: 'role-owner',
                  role: 'Owner',
                  detail: 'Billing, SSO and destructive actions. A workspace keeps at least two owners.',
                },
              ].map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger className="text-[13px]">{item.role}</AccordionTrigger>
                  <AccordionContent className="text-[13px]">{item.detail}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Card>
        </TabsContent>

        <TabsContent value="tokens">
          <Card className="flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-medium text-fg">Token layers</h3>
              <Button size="xs" variant="secondary" onClick={save}>
                <Plus className="size-3.5" aria-hidden />
                Add layer
              </Button>
            </div>
            <ul className="flex flex-col gap-2">
              {[
                { name: 'primitive', count: 42, tone: 'neutral' as const, note: 'editable' },
                { name: 'semantic', count: 186, tone: 'primary' as const, note: 'locked to theme' },
                { name: 'component', count: 314, tone: 'neutral' as const, note: 'generated' },
              ].map((layer) => (
                <li
                  key={layer.name}
                  className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface-2/40 px-3 py-2"
                >
                  <Badge tone={layer.tone} size="sm">
                    {layer.name}
                  </Badge>
                  <span className="text-[13px] text-fg">{layer.count} names</span>
                  <span className="ml-auto font-mono text-[11px] text-subtle">{layer.note}</span>
                </li>
              ))}
            </ul>
          </Card>
        </TabsContent>

        <TabsContent value="advanced">
          <Alert
            tone="warning"
            title="Advanced changes reach every surface"
            icon={<AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />}
          >
            Legacy aliases are removed in 96 days. Migrate the remaining twelve references before then,
            or extend the deprecation window by one release.
          </Alert>
        </TabsContent>
      </Tabs>
      <p className="text-[11px] text-subtle" aria-live="polite">
        {saved
          ? `Saved “${workspaceName}” · locale ${locale} · week starts ${weekStart}`
          : `Editing “${workspaceName}” · locale ${locale}`}
      </p>
    </div>
  )
}

interface Thread {
  id: string
  from: string
  initials: string
  subject: string
  preview: string
  at: string
  unread: boolean
  starred: boolean
  labels: string[]
  body: string[]
}

const THREADS: Thread[] = [
  {
    id: 't-1',
    from: 'Priya Raghunathan',
    initials: 'PR',
    subject: 'Frame budget on the marketing site',
    preview: 'The hero grid pushes p75 to 47ms on a four-year-old laptop. Can we drop the grain layer?',
    at: '09:12',
    unread: true,
    starred: true,
    labels: ['performance', 'marketing'],
    body: [
      'I profiled the marketing site on a four-year-old ThinkPad and the hero grid alone pushes p75 to 47ms.',
      'Most of that is the animated grain layer. If we drop it above 1024px the number falls to 31ms, which clears the budget with room to spare.',
      'I would rather keep the grain below that breakpoint than ship a regression. Does that trade look acceptable to design?',
    ],
  },
  {
    id: 't-2',
    from: 'Oliver Beckwith',
    initials: 'OB',
    subject: 'Re: the focus ring token',
    preview: 'Adding a ring-width token solved it. I have opened a PR with the migration.',
    at: '08:47',
    unread: true,
    starred: false,
    labels: ['a11y'],
    body: [
      'The focus ring was hardcoded in four places, so nobody could change it without a hunt. That was the real bug.',
      'I added a ring-width token with two steps and migrated every occurrence across the docs and app surfaces.',
      'The pull request is up as pull/488 and the audit is clean.',
    ],
  },
  {
    id: 't-3',
    from: 'Helena Yıldırım',
    initials: 'HY',
    subject: 'Spring presets for sheets',
    preview: 'Stiffness 180 with damping 26 reads right. Two of the presets still feel sluggish.',
    at: 'Yesterday',
    unread: false,
    starred: true,
    labels: ['motion'],
    body: [
      'I mapped the spring presets across the sheet transition and most of them feel correct.',
      'The two slowest settle at about 420ms, which reads as hesitation rather than weight.',
      'Bumping damping to 30 fixes it without losing the character.',
    ],
  },
  {
    id: 't-4',
    from: 'CI runner',
    initials: 'CI',
    subject: 'Build 2.4.1 finished',
    preview: 'All 214 recipes rendered. Budget p50 34ms, p75 41ms, longest frame 118ms.',
    at: 'Yesterday',
    unread: false,
    starred: false,
    labels: ['build'],
    body: [
      'Rendered all 214 recipes at three viewports on the 12 March commit.',
      'Budget p50 34ms, p75 41ms, longest frame 118ms in the invoice table scroll.',
      'No accessibility violations. One drift warning on a legacy accent alias.',
    ],
  },
  {
    id: 't-5',
    from: 'Marcus Adeyemi',
    initials: 'MA',
    subject: 'Vela wants the digest in German',
    preview: 'Twelve people asked for it. A locale field on the subscription would cover it.',
    at: 'Mon',
    unread: false,
    starred: false,
    labels: ['content'],
    body: [
      'Twelve people at Vela asked for the digest in German, mostly from the engineering guild.',
      'A locale field on the subscription record would cover it, and the existing translation already carries about 80% of the copy.',
      'I can write the remaining two sections if someone reviews the tone.',
    ],
  },
]

const FOLDERS: { label: string; icon: LucideIcon }[] = [
  { label: 'Inbox', icon: Inbox },
  { label: 'Assigned to me', icon: UserCheck },
  { label: 'Starred', icon: Star },
  { label: 'Snoozed', icon: Clock },
  { label: 'Sent', icon: Send },
  { label: 'Drafts', icon: Pencil },
]

const THREAD_LABELS = ['all', 'performance', 'a11y', 'motion']

function ThreadInbox(): ReactElement {
  const [folder, setFolder] = useState('Inbox')
  const [activeId, setActiveId] = useState('t-1')
  const [label, setLabel] = useState('all')
  const [starred, setStarred] = useState<string[]>(
    THREADS.filter((thread) => thread.starred).map((thread) => thread.id),
  )

  const folders = useMemo(
    () =>
      FOLDERS.map((entry) => ({
        ...entry,
        count:
          entry.label === 'Starred'
            ? starred.length
            : entry.label === 'Inbox'
              ? THREADS.filter((thread) => thread.unread).length
              : entry.label === 'Drafts'
                ? 2
                : entry.label === 'Sent'
                  ? 41
                  : undefined,
      })),
    [starred],
  )

  const visible = useMemo(
    () =>
      THREADS.filter((thread) => {
        if (folder === 'Starred' && !starred.includes(thread.id)) return false
        if (folder === 'Assigned to me' && thread.initials !== 'PR' && thread.initials !== 'HY') {
          return false
        }
        if (folder === 'Snoozed' || folder === 'Sent' || folder === 'Drafts') return false
        return label === 'all' ? true : thread.labels.includes(label)
      }),
    [folder, label, starred],
  )

  const active = THREADS.find((thread) => thread.id === activeId) ?? THREADS[0]
  const isStarred = active !== undefined && starred.includes(active.id)

  if (active === undefined) return <div className="w-full" />

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Support inbox"
        subtitle="Northwind · 2 threads need a reply today"
        placeholder="Search threads…"
        actions={
          <Button size="sm" className="h-8">
            <Mail className="size-4" aria-hidden />
            New thread
          </Button>
        }
      />
      <div className="flex flex-col gap-3 lg:flex-row">
        <Rail items={folders} value={folder} onChange={setFolder} width="sm:w-40" />
        <Card className="flex min-w-0 flex-1 flex-col overflow-hidden lg:flex-row">
          <div className="w-full shrink-0 border-b border-line lg:w-60 lg:border-r lg:border-b-0">
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto p-2">
              {THREAD_LABELS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setLabel(tag)}
                  className={cn(
                    'shrink-0 rounded-pill border px-2.5 py-0.5 text-[11px] transition-colors',
                    label === tag
                      ? 'border-transparent bg-primary text-primary-fg'
                      : 'border-line bg-surface-2 text-muted hover:text-fg',
                  )}
                >
                  {tag === 'all' ? 'All labels' : tag}
                </button>
              ))}
            </div>
            <ScrollArea className="h-56 lg:h-72">
              {visible.length === 0 ? (
                <EmptyState
                  className="py-10"
                  icon={<Inbox className="size-5" aria-hidden />}
                  title={`Nothing in ${folder.toLowerCase()}`}
                  description="Clear the label filter or pick another folder."
                />
              ) : (
                <ul>
                  {visible.map((thread) => (
                    <li key={thread.id}>
                      <button
                        type="button"
                        onClick={() => setActiveId(thread.id)}
                        className={cn(
                          'flex w-full flex-col gap-1 border-b border-line px-3 py-2.5 text-left transition-colors',
                          thread.id === active.id ? 'bg-primary-soft/60' : 'hover:bg-surface-2/60',
                        )}
                      >
                        <span className="flex items-center gap-2">
                          {thread.unread ? (
                            <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                          ) : (
                            <span className="size-1.5 shrink-0" aria-hidden />
                          )}
                          <span className="min-w-0 flex-1 truncate text-[13px] text-fg">
                            {thread.from}
                          </span>
                          <span className="shrink-0 text-[10px] text-subtle">{thread.at}</span>
                        </span>
                        <span className="truncate text-[12px] text-muted">{thread.subject}</span>
                        <span className="line-clamp-2 text-[11px] leading-snug text-subtle">
                          {thread.preview}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex flex-wrap items-start gap-2 border-b border-line p-3">
              <Avatar fallback={active.initials} size={32} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-fg">{active.from}</p>
                <p className="truncate text-[11px] text-subtle">Last message {active.at}</p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={isStarred ? 'Remove star' : 'Add star'}
                  onClick={() =>
                    setStarred((previous) =>
                      isStarred
                        ? previous.filter((id) => id !== active.id)
                        : [...previous, active.id],
                    )
                  }
                >
                  <Star
                    className={cn('size-4', isStarred && 'fill-warning text-warning')}
                    aria-hidden
                  />
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon-sm" variant="ghost" aria-label="Thread actions">
                      <MoreHorizontal className="size-4" aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Thread</DropdownMenuLabel>
                    <DropdownMenuItem onSelect={() => setFolder('Snoozed')}>
                      Snooze until tomorrow
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setFolder('Sent')}>Move to sent</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem destructive onSelect={() => setLabel('all')}>
                      Report as spam
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <div className="flex flex-col gap-2 border-b border-line px-3 py-2.5">
              <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
                {active.subject}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {active.labels.map((item) => (
                  <Badge key={item} tone="neutral" size="sm">
                    {item}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-3 p-3">
              {active.body.map((paragraph) => (
                <p key={paragraph.slice(0, 24)} className="text-[13px] leading-relaxed text-muted">
                  {paragraph}
                </p>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-line p-3">
              <Button size="xs" variant="secondary">
                <ArrowLeft className="size-3.5" aria-hidden />
                Reply
              </Button>
              <Button size="xs" variant="ghost">
                <Paperclip className="size-3.5" aria-hidden />
                Attach
              </Button>
              <span className="ml-auto text-[11px] text-subtle">
                Replying as nadia@northwind.dev
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

interface LaneCard {
  id: string
  title: string
  lane: string
  tag: string
  tone: 'primary' | 'accent' | 'warning' | 'success'
  owner: string
  estimate: string
}

const LANES = ['Ready', 'Building', 'Blocked', 'Shipped']

const INITIAL_LANE_CARDS: LaneCard[] = [
  { id: 'k1', title: 'Split hero with an honest CTA pair', lane: 'Ready', tag: 'recipe', tone: 'primary', owner: 'KM', estimate: '3 pts' },
  { id: 'k2', title: 'Reply-to-all inside the inbox shell', lane: 'Ready', tag: 'shell', tone: 'accent', owner: 'TE', estimate: '5 pts' },
  { id: 'k3', title: 'Retire the last hex values in marketing', lane: 'Building', tag: 'tokens', tone: 'primary', owner: 'LB', estimate: '2 pts' },
  { id: 'k4', title: 'Frame-budget gate on the docs site', lane: 'Blocked', tag: 'ci', tone: 'warning', owner: 'TE', estimate: '8 pts' },
  { id: 'k5', title: 'Calendar month view with an agenda rail', lane: 'Shipped', tag: 'shell', tone: 'success', owner: 'IV', estimate: '5 pts' },
  { id: 'k6', title: 'Keyboard map for the command palette', lane: 'Shipped', tag: 'a11y', tone: 'success', owner: 'KM', estimate: '2 pts' },
]

function KanbanColumns(): ReactElement {
  const [cards, setCards] = useState<LaneCard[]>(INITIAL_LANE_CARDS)
  const [mineOnly, setMineOnly] = useState(false)
  const visible = mineOnly ? cards.filter((card) => card.owner === 'KM') : cards

  const move = (cardId: string, lane: string): void =>
    setCards((previous) =>
      previous.map((card) => (card.id === cardId ? { ...card, lane } : card)),
    )

  const addCard = (lane: string): void =>
    setCards((previous) => [
      ...previous,
      {
        id: `k${previous.length + 1}`,
        title: 'Untitled recipe from the triage board',
        lane,
        tag: 'triage',
        tone: 'warning',
        owner: 'NR',
        estimate: '2 pts',
      },
    ])

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Recipe pipeline"
        subtitle={`Sprint 31 · ${cards.length} items`}
        placeholder="Search tasks…"
        actions={
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
            <Checkbox
              checked={mineOnly}
              onCheckedChange={(value) => setMineOnly(value === true)}
            />
            Mine only
          </label>
        }
      />
      <div className="no-scrollbar grid auto-cols-[minmax(13rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-1">
        {LANES.map((lane) => {
          const laneCards = visible.filter((card) => card.lane === lane)
          return (
            <section key={lane} className="flex min-w-0 flex-col gap-2">
              <header className="flex items-center gap-2">
                <h3 className="truncate text-[13px] font-medium text-fg">{lane}</h3>
                <Badge tone="neutral" size="sm">
                  {laneCards.length}
                </Badge>
                <Button size="xs" variant="ghost" className="ml-auto h-6 px-1.5" onClick={() => addCard(lane)}>
                  <Plus className="size-3.5" aria-hidden />
                  Add
                </Button>
              </header>
              <div className="flex min-h-28 flex-col gap-2 rounded-lg border border-line bg-bg-alt/60 p-2">
                {laneCards.length === 0 ? (
                  <EmptyState
                    className="px-2 py-6"
                    icon={<Circle className="size-5" aria-hidden />}
                    title="Empty lane"
                    description="Add a card, or move one in from the lane beside it."
                  />
                ) : (
                  laneCards.map((card) => (
                    <article
                      key={card.id}
                      className="atlas-panel flex flex-col gap-2 p-2.5 transition-colors hover:border-line-strong"
                    >
                      <h4 className="text-[13px] leading-snug text-fg">{card.title}</h4>
                      <div className="flex items-center gap-2">
                        <Badge tone={card.tone} size="sm">
                          {card.tag}
                        </Badge>
                        <span className="font-mono text-[10px] text-subtle">{card.estimate}</span>
                        <Avatar fallback={card.owner} size={20} className="ml-auto" />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {LANES.filter((target) => target !== lane).map((target) => (
                          <button
                            key={target}
                            type="button"
                            onClick={() => move(card.id, target)}
                            className="rounded-xs px-1 text-[10px] text-subtle transition-colors hover:text-primary"
                          >
                            → {target}
                          </button>
                        ))}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-subtle">
        <span className="inline-flex items-center gap-1.5">
          <Gauge className="size-3.5" aria-hidden />
          25 points committed · 14 shipped
        </span>
        <Progress value={56} className="h-1.5 w-40" tone="success" />
      </div>
    </div>
  )
}

const MONTHS2 = [
  { id: 'mar', label: 'March 2026', offset: 6, days: 31 },
  { id: 'apr', label: 'April 2026', offset: 2, days: 30 },
  { id: 'may', label: 'May 2026', offset: 4, days: 31 },
]

type CalTone = 'primary' | 'accent' | 'success'

const CAL_EVENTS2: Record<string, { title: string; time: string; tone: CalTone }[]> = {
  'mar-2': [{ title: 'Motion sync', time: '09:30', tone: 'primary' }],
  'mar-4': [{ title: 'Release 2.4', time: 'All day', tone: 'success' }],
  'mar-9': [{ title: 'Budget review', time: '11:00', tone: 'accent' }],
  'mar-12': [
    { title: 'Token freeze', time: '09:00', tone: 'accent' },
    { title: '1:1 with Iris', time: '15:00', tone: 'primary' },
  ],
  'mar-16': [{ title: 'Accessibility pass', time: '14:00', tone: 'accent' }],
  'mar-23': [{ title: 'Design crit', time: '10:00', tone: 'primary' }],
  'mar-30': [{ title: 'Sprint demo', time: '16:00', tone: 'success' }],
  'apr-2': [{ title: 'Docs sprint', time: '09:30', tone: 'primary' }],
  'apr-8': [{ title: 'Office hours', time: '13:00', tone: 'accent' }],
  'apr-15': [{ title: 'Release 2.5', time: 'All day', tone: 'success' }],
  'apr-23': [{ title: 'Quarterly planning', time: '09:00', tone: 'accent' }],
  'may-5': [{ title: 'Team offsite', time: 'All day', tone: 'primary' }],
  'may-13': [{ title: 'Easing workshop', time: '10:30', tone: 'accent' }],
  'may-21': [{ title: 'Release 2.6', time: 'All day', tone: 'success' }],
}

const CAL_TONE: Record<CalTone, string> = {
  primary: 'bg-primary/20 text-primary',
  accent: 'bg-accent/20 text-accent',
  success: 'bg-success/20 text-success',
}

const WEEK_HEADS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function MonthGrid(): ReactElement {
  const [monthIndex, setMonthIndex] = useState(0)
  const month = MONTHS2[monthIndex]
  const [selected, setSelected] = useState('mar-12')
  const [density, setDensity] = useState<'roomy' | 'compact'>('roomy')

  const cells = useMemo(() => {
    const out: number[] = []
    for (let index = 0; index < month.offset; index += 1) out.push(0)
    for (let day = 1; day <= month.days; day += 1) out.push(day)
    while (out.length % 7 !== 0) out.push(0)
    return out
  }, [month])

  const agenda = CAL_EVENTS2[selected] ?? []
  const monthCount = Object.keys(CAL_EVENTS2).filter((key) => key.startsWith(`${month.id}-`)).length

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Schedule"
        subtitle="Northwind Design System"
        placeholder="Search events…"
        actions={
          <Segmented<'roomy' | 'compact'>
            size="sm"
            value={density}
            onChange={setDensity}
            label="Grid density"
            options={[
              { value: 'roomy', label: 'Roomy' },
              { value: 'compact', label: 'Compact' },
            ]}
          />
        }
      />
      <div className="flex flex-col gap-3 xl:flex-row">
        <Card className="min-w-0 flex-1 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Previous month"
              onClick={() => setMonthIndex((value) => (value - 1 + MONTHS2.length) % MONTHS2.length)}
            >
              <ChevronLeft className="size-4" aria-hidden />
            </Button>
            <h2 className="font-display text-sm font-semibold tracking-tight text-fg">{month.label}</h2>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Next month"
              onClick={() => setMonthIndex((value) => (value + 1) % MONTHS2.length)}
            >
              <ChevronRight className="size-4" aria-hidden />
            </Button>
            <Button
              size="xs"
              variant="ghost"
              className="ml-auto"
              onClick={() => {
                setMonthIndex(0)
                setSelected('mar-12')
              }}
            >
              Today
            </Button>
          </div>
          <div className="grid grid-cols-7 border-b border-line bg-surface-2/50">
            {WEEK_HEADS.map((day) => (
              <span
                key={day}
                className="px-2 py-1.5 text-[10px] font-medium tracking-wide text-subtle uppercase"
              >
                {day}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((day, index) => {
              const key = day === 0 ? 'blank' : `${month.id}-${day}`
              const events = day === 0 ? [] : (CAL_EVENTS2[key] ?? [])
              const isToday = key === 'mar-12'
              return (
                <button
                  key={`${key}-${index}`}
                  type="button"
                  disabled={day === 0}
                  onClick={() => setSelected(key)}
                  className={cn(
                    'flex flex-col items-start gap-0.5 border-r border-b border-line p-1 text-left transition-colors',
                    index % 7 === 6 && 'border-r-0',
                    density === 'compact' ? 'min-h-10' : 'min-h-14',
                    day === 0 && 'bg-bg-alt/40',
                    day !== 0 && 'hover:bg-surface-2/60',
                    day !== 0 && key === selected && 'bg-primary-soft/50',
                  )}
                >
                  {day === 0 ? null : (
                    <>
                      <span
                        className={cn(
                          'flex size-4 items-center justify-center rounded-full text-[10px]',
                          isToday ? 'bg-primary font-semibold text-primary-fg' : 'text-muted',
                        )}
                      >
                        {day}
                      </span>
                      {events.slice(0, density === 'compact' ? 1 : 2).map((event) => (
                        <span
                          key={event.title}
                          className={cn(
                            'block w-full truncate rounded-xs px-1 text-[9px] leading-4',
                            CAL_TONE[event.tone],
                          )}
                        >
                          {event.title}
                        </span>
                      ))}
                    </>
                  )}
                </button>
              )
            })}
          </div>
        </Card>
        <Card className="flex w-full shrink-0 flex-col gap-2.5 p-3 xl:w-60">
          <h3 className="flex items-center gap-1.5 text-[13px] font-medium text-fg">
            <CalendarClock className="size-4 text-subtle" aria-hidden />
            {selected.replace('-', ' / ')}
          </h3>
          <Separator />
          {agenda.length === 0 ? (
            <EmptyState
              className="px-2 py-6"
              icon={<Calendar className="size-5" aria-hidden />}
              title="Nothing scheduled"
              description="Pick a highlighted day to see its agenda."
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {agenda.map((event) => (
                <li key={event.title} className="flex flex-col gap-1">
                  <span className={cn('w-fit rounded-pill px-1.5 py-0.5 text-[10px]', CAL_TONE[event.tone])}>
                    {event.time}
                  </span>
                  <span className="text-[13px] leading-snug text-fg">{event.title}</span>
                </li>
              ))}
            </ul>
          )}
          <Separator />
          <div className="flex flex-col gap-1">
            <p className="text-[11px] tracking-wide text-subtle uppercase">This month</p>
            <p className="text-[13px] text-fg">{monthCount} events</p>
            <p className="text-[11px] text-subtle">3 release gates · 6 reviews</p>
          </div>
          <Dialog modal={false}>
            <DialogTrigger asChild>
              <Button size="xs" variant="outline" className="mt-1">
                <Plus className="size-3.5" aria-hidden />
                New event
              </Button>
            </DialogTrigger>
            <DialogContent size="sm">
              <DialogHeader>
                <DialogTitle>New event</DialogTitle>
                <DialogDescription>
                  Events sync to the shared calendar for the whole workspace.
                </DialogDescription>
              </DialogHeader>
              <DialogBody className="flex flex-col gap-3">
                <Field label="Title">
                  <Input placeholder="Motion review with the guild" />
                </Field>
                <Field label="Day">
                  <Select
                    value={selected}
                    onValueChange={setSelected}
                    options={[
                      { value: selected, label: selected.replace('-', ' / ') },
                      { value: 'next-free', label: 'Next free weekday' },
                    ]}
                  />
                </Field>
              </DialogBody>
              <DialogFooter>
                <DialogClose asChild>
                  <Button size="sm" variant="secondary">
                    Cancel
                  </Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button size="sm">Create event</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </Card>
      </div>
    </div>
  )
}

interface Project {
  id: string
  name: string
  client: string
  initials: string
  status: 'On track' | 'At risk' | 'Blocked' | 'Shipped'
  progress: number
  due: string
  lead: string
  leadInitials: string
}

const PROJECTS2: Project[] = [
  { id: 'p1', name: 'Checkout redesign', client: 'Meridian Group', initials: 'MG', status: 'On track', progress: 68, due: '28 Mar', lead: 'Kofi Mensah', leadInitials: 'KM' },
  { id: 'p2', name: 'Token migration', client: 'Northwind Labs', initials: 'NL', status: 'At risk', progress: 42, due: '04 Apr', lead: 'Lena Brandt', leadInitials: 'LB' },
  { id: 'p3', name: 'Onboarding checklist', client: 'Vela Systems', initials: 'VS', status: 'On track', progress: 81, due: '21 Mar', lead: 'Iris Vandenberg', leadInitials: 'IV' },
  { id: 'p4', name: 'Invoice v2', client: 'Halcyon Studio', initials: 'HS', status: 'Blocked', progress: 24, due: '11 Apr', lead: 'Tomas Ekwueme', leadInitials: 'TE' },
  { id: 'p5', name: 'Mobile nav audit', client: 'Pinewood Retail', initials: 'PR', status: 'Shipped', progress: 100, due: '06 Mar', lead: 'Nadia Roussel', leadInitials: 'NR' },
  { id: 'p6', name: 'Docs search', client: 'Kestrel Co-op', initials: 'KC', status: 'Shipped', progress: 100, due: '02 Mar', lead: 'Sunil Rao', leadInitials: 'SR' },
]

const PROJECT_TONE: Record<Project['status'], 'success' | 'warning' | 'danger' | 'neutral'> = {
  'On track': 'success',
  'At risk': 'warning',
  Blocked: 'danger',
  Shipped: 'neutral',
}

function ProjectGridTable(): ReactElement {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [layout, setLayout] = useState<'cards' | 'table'>('cards')

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return PROJECTS2.filter((project) => {
      if (status !== 'all' && project.status !== status) return false
      if (needle.length === 0) return true
      return `${project.name} ${project.client} ${project.lead}`.toLowerCase().includes(needle)
    })
  }, [query, status])

  const columns: Column<Project>[] = [
    {
      key: 'name',
      header: 'Project',
      render: (row) => (
        <span className="flex min-w-0 items-center gap-2">
          <Avatar fallback={row.initials} size={24} />
          <span className="min-w-0">
            <span className="block truncate text-[13px] text-fg">{row.name}</span>
            <span className="block truncate text-[11px] text-subtle">{row.client}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'lead',
      header: 'Lead',
      render: (row) => (
        <span className="flex min-w-0 items-center gap-1.5">
          <Avatar fallback={row.leadInitials} size={18} />
          <span className="truncate text-[12px] text-muted">{row.lead}</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={PROJECT_TONE[row.status]} size="sm">
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (row) => (
        <span className="flex items-center gap-2">
          <Progress value={row.progress} className="h-1.5 w-16" tone={row.status === 'Blocked' ? 'danger' : 'primary'} />
          <span className="font-mono text-[11px] text-subtle">{row.progress}%</span>
        </span>
      ),
    },
    { key: 'due', header: 'Due', align: 'right', render: (row) => <span className="text-[11px] text-subtle">{row.due}</span> },
  ]

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Projects"
        subtitle={`Atlas Studio · ${rows.length} of ${PROJECTS2.length} shown`}
        placeholder="Search projects…"
        value={query}
        onValueChange={setQuery}
      />
      <Card className="flex flex-wrap items-center gap-2 p-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-subtle">
          <Filter className="size-3.5" aria-hidden />
          Status
        </span>
        <Select
          className="w-36"
          size="sm"
          value={status}
          onValueChange={setStatus}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'On track', label: 'On track' },
            { value: 'At risk', label: 'At risk' },
            { value: 'Blocked', label: 'Blocked' },
            { value: 'Shipped', label: 'Shipped' },
          ]}
        />
        <Segmented<'cards' | 'table'>
          size="sm"
          className="ml-auto"
          value={layout}
          onChange={setLayout}
          label="Layout"
          options={[
            { value: 'cards', label: <Rows3 className="size-3.5" aria-hidden /> },
            { value: 'table', label: <Table2 className="size-3.5" aria-hidden /> },
          ]}
        />
      </Card>
      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<LayoutGrid className="size-5" aria-hidden />}
            title="No project matches those filters"
            description="Try another status, or clear the search above."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setStatus('all')
                  setQuery('')
                }}
              >
                Reset filters
              </Button>
            }
          />
        </Card>
      ) : layout === 'cards' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((project) => (
            <Card key={project.id} className="flex flex-col gap-3 p-3.5">
              <div className="flex items-start gap-2.5">
                <Avatar fallback={project.initials} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-fg">{project.name}</p>
                  <p className="truncate text-[11px] text-subtle">{project.client}</p>
                </div>
                <Badge tone={PROJECT_TONE[project.status]} size="sm">
                  {project.status}
                </Badge>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-subtle">
                  <span>Progress</span>
                  <span className="font-mono">{project.progress}%</span>
                </div>
                <Progress
                  value={project.progress}
                  tone={project.status === 'Blocked' ? 'danger' : project.status === 'At risk' ? 'warning' : 'primary'}
                />
              </div>
              <div className="mt-auto flex items-center gap-2 text-[11px] text-subtle">
                <Avatar fallback={project.leadInitials} size={18} />
                <span className="truncate">{project.lead}</span>
                <span className="ml-auto shrink-0 font-mono">Due {project.due}</span>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <DataTable columns={columns} rows={rows} />
      )}
    </div>
  )
}

function ProfileShell(): ReactElement {
  const [following, setFollowing] = useState(false)
  const [notify, setNotify] = useState(true)

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar title="Profile" subtitle="@nadia · Northwind" placeholder="Search people…" />
      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Avatar fallback="NR" size={64} ring className="shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-semibold tracking-tight text-fg">
                Nadia Roussel
              </h2>
              <Badge tone="primary" size="sm">
                Design systems
              </Badge>
              <Badge tone="success" size="sm">
                <BadgeCheck className="size-3" aria-hidden />
                Verified
              </Badge>
            </div>
            <p className="max-w-lg text-[13px] leading-relaxed text-balance text-muted">
              I keep the Northwind design system honest. Currently rewriting the reduced-motion path
              across 38 recipes and losing arguments about 220 versus 260 milliseconds.
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-subtle">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" aria-hidden />
                Paris, France
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3" aria-hidden />
                Joined March 2023
              </span>
              <span className="inline-flex items-center gap-1">
                <Globe className="size-3" aria-hidden />
                northwind.dev
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              size="sm"
              variant={following ? 'secondary' : 'primary'}
              onClick={() => setFollowing((value) => !value)}
            >
              {following ? 'Following' : 'Follow'}
            </Button>
            <Button size="sm" variant="outline">
              <MessageSquare className="size-4" aria-hidden />
              Message
            </Button>
          </div>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Components shipped', value: '214' },
            { label: 'Recipes authored', value: '38' },
            { label: 'Followers', value: following ? '1,284' : '1,283' },
            { label: 'Open reviews', value: '6' },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col gap-0.5">
              <span className="font-display text-base font-semibold tracking-tight text-fg">
                {stat.value}
              </span>
              <span className="text-[11px] text-subtle">{stat.label}</span>
            </div>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
          <Switch checked={notify} onCheckedChange={setNotify} tone="accent" />
          Notify me when she publishes a recipe
        </label>
      </Card>
      <Tabs defaultValue="work">
        <TabsList className="max-w-full flex-wrap justify-start rounded-none border-0 border-b border-line bg-transparent p-0 pb-px">
          <TabsTrigger value="work" className="rounded-sm">
            Work
          </TabsTrigger>
          <TabsTrigger value="activity" className="rounded-sm">
            Activity
          </TabsTrigger>
          <TabsTrigger value="skills" className="rounded-sm">
            Skills
          </TabsTrigger>
        </TabsList>
        <TabsContent value="work">
          <div className="grid gap-3 sm:grid-cols-2">
            {PROJECTS2.slice(0, 4).map((project) => (
              <Card key={project.id} className="flex items-center gap-3 p-3">
                <Avatar fallback={project.initials} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] text-fg">{project.name}</p>
                  <p className="truncate text-[11px] text-subtle">{project.client}</p>
                </div>
                <Badge tone={PROJECT_TONE[project.status]} size="sm">
                  {project.status}
                </Badge>
              </Card>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="activity">
          <Card className="p-4">
            <Timeline
              items={[
                { time: '2 h ago', title: 'Published easing scale v3', description: 'four curves mapped onto three' },
                { time: 'yesterday', title: 'Reviewed the token rename', description: 'approved with one comment' },
                { time: '3 days ago', title: 'Authored 6 recipes', description: 'pricing, comparison, steps, FAQ' },
                { time: 'last week', title: 'Joined the accessibility guild', description: '6 members' },
              ]}
            />
          </Card>
        </TabsContent>
        <TabsContent value="skills">
          <Card className="p-4">
            <div className="flex flex-wrap gap-1.5">
              {['Design systems', 'Motion', 'Accessibility', 'Tokens', 'Prototyping'].map((skill) => (
                <Badge key={skill} tone="neutral" size="sm">
                  {skill}
                </Badge>
              ))}
            </div>
            <Separator className="my-3" />
            <p className="text-[11px] text-subtle">
              Endorsed by 48 teammates · 3 endorsements this quarter
            </p>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

interface Member {
  id: string
  name: string
  initials: string
  email: string
  role: 'Owner' | 'Admin' | 'Editor' | 'Reviewer'
  lastActive: string
}

const INITIAL_MEMBERS: Member[] = [
  { id: 'm1', name: 'Nadia Roussel', initials: 'NR', email: 'nadia@northwind.dev', role: 'Owner', lastActive: 'Just now' },
  { id: 'm2', name: 'Tomas Ekwueme', initials: 'TE', email: 'tomas@northwind.dev', role: 'Admin', lastActive: '9 min ago' },
  { id: 'm3', name: 'Iris Vandenberg', initials: 'IV', email: 'iris@northwind.dev', role: 'Editor', lastActive: '2 h ago' },
  { id: 'm4', name: 'Kofi Mensah', initials: 'KM', email: 'kofi@northwind.dev', role: 'Editor', lastActive: 'Yesterday' },
  { id: 'm5', name: 'Lena Brandt', initials: 'LB', email: 'lena@northwind.dev', role: 'Editor', lastActive: 'Yesterday' },
  { id: 'm6', name: 'Sunil Rao', initials: 'SR', email: 'sunil@northwind.dev', role: 'Reviewer', lastActive: '4 days ago' },
]

const ROLE_TONE: Record<Member['role'], 'primary' | 'accent' | 'neutral'> = {
  Owner: 'primary',
  Admin: 'accent',
  Editor: 'neutral',
  Reviewer: 'neutral',
}

const ALL_ROLES: Member['role'][] = ['Owner', 'Admin', 'Editor', 'Reviewer']

function TeamRoleTable(): ReactElement {
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS)
  const [roleFilter, setRoleFilter] = useState('all')
  const [invite, setInvite] = useState<{ open: boolean; email: string; role: Member['role']; error?: string }>({
    open: false,
    email: '',
    role: 'Editor',
  })

  const filtered = useMemo(
    () => (roleFilter === 'all' ? members : members.filter((member) => member.role === roleFilter)),
    [members, roleFilter],
  )

  const cycleRole = (id: string): void =>
    setMembers((previous) =>
      previous.map((member) => {
        if (member.id !== id || member.role === 'Owner') return member
        const index = ALL_ROLES.indexOf(member.role)
        const next = ALL_ROLES[(index + 1) % ALL_ROLES.length]
        return next === undefined ? member : { ...member, role: next }
      }),
    )

  const submitInvite = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const email = invite.email.trim()
    if (!EMAIL_PATTERN.test(email)) {
      setInvite((previous) => ({ ...previous, error: 'Use a format like name@northwind.dev' }))
      return
    }
    const handle = email.split('@')[0] ?? 'teammate'
    const member: Member = {
      id: `m${members.length + 1}`,
      name: handle.charAt(0).toUpperCase() + handle.slice(1),
      initials: handle.slice(0, 2).toUpperCase(),
      email,
      role: invite.role,
      lastActive: 'Invite pending',
    }
    setMembers((previous) => [...previous, member])
    setInvite({ open: false, email: '', role: 'Editor' })
  }

  const columns: Column<Member>[] = [
    {
      key: 'name',
      header: 'Member',
      render: (row) => (
        <span className="flex min-w-0 items-center gap-2">
          <Avatar fallback={row.initials} size={26} />
          <span className="min-w-0">
            <span className="block truncate text-[13px] text-fg">{row.name}</span>
            <span className="block truncate text-[11px] text-subtle">{row.email}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <button
          type="button"
          onClick={() => cycleRole(row.id)}
          disabled={row.role === 'Owner'}
          className="rounded-xs disabled:cursor-default"
          aria-label={
            row.role === 'Owner'
              ? `${row.name} is the owner`
              : `Change the role of ${row.name}, currently ${row.role}`
          }
        >
          <Badge tone={ROLE_TONE[row.role]} size="sm">
            {row.role}
          </Badge>
        </button>
      ),
    },
    {
      key: 'lastActive',
      header: 'Last active',
      render: (row) => <span className="text-[11px] text-subtle">{row.lastActive}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={`Actions for ${row.name}`}>
              <MoreHorizontal className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{row.name}</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => cycleRole(row.id)}>Cycle role</DropdownMenuItem>
            <DropdownMenuItem>Reset password</DropdownMenuItem>
            <DropdownMenuItem>View their activity</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              destructive
              onSelect={() =>
                setMembers((previous) => previous.filter((member) => member.id !== row.id))
              }
            >
              Remove from workspace
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Team"
        subtitle={`${members.length} members · 12 of 16 seats used`}
        placeholder="Search by name or email…"
        actions={
          <Dialog
            modal={false}
            open={invite.open}
            onOpenChange={(open) => setInvite((previous) => ({ ...previous, open }))}
          >
            <DialogTrigger asChild>
              <Button size="sm" className="h-8">
                <UserPlus className="size-4" aria-hidden />
                Invite
              </Button>
            </DialogTrigger>
            <DialogContent size="sm">
              <form onSubmit={submitInvite} noValidate>
                <DialogHeader>
                  <DialogTitle>Invite a teammate</DialogTitle>
                  <DialogDescription>
                    They land on the reviewer role and you can promote them from the table afterwards.
                  </DialogDescription>
                </DialogHeader>
                <DialogBody className="flex flex-col gap-3">
                  <Field label="Work email" error={invite.error}>
                    <Input
                      type="email"
                      value={invite.email}
                      onChange={(event) =>
                        setInvite((previous) => ({ ...previous, email: event.target.value }))
                      }
                      placeholder="name@northwind.dev"
                      aria-invalid={invite.error !== undefined}
                    />
                  </Field>
                  <Field label="Role">
                    <Select
                      value={invite.role}
                      onValueChange={(value) => {
                        if (value !== 'Owner' && value !== 'Admin' && value !== 'Editor' && value !== 'Reviewer') {
                          return
                        }
                        setInvite((previous) => ({ ...previous, role: value }))
                      }}
                      options={ALL_ROLES.filter((role) => role !== 'Owner').map((role) => ({
                        value: role,
                        label: role,
                      }))}
                    />
                  </Field>
                </DialogBody>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button size="sm" variant="secondary">
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button size="sm" type="submit">
                    Send invite
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />
      <Card className="flex flex-wrap items-center gap-2 p-2.5">
        <Select
          className="w-40"
          size="sm"
          value={roleFilter}
          onValueChange={setRoleFilter}
          options={[
            { value: 'all', label: 'All roles' },
            ...ALL_ROLES.map((role) => ({ value: role, label: role })),
          ]}
        />
        <p className="text-[11px] text-subtle">
          Click a role badge to cycle it. Owners cannot be changed from the table.
        </p>
        <Button size="sm" variant="outline" className="ml-auto">
          <Download className="size-4" aria-hidden />
          CSV
        </Button>
      </Card>
      <DataTable
        columns={columns}
        rows={filtered}
        empty="No member matches that role."
      />
    </div>
  )
}

interface Invoice2 {
  id: string
  number: string
  date: string
  plan: string
  total: string
  status: 'Paid' | 'Due' | 'Void'
}

const INVOICES2: Invoice2[] = [
  { id: 'i1', number: 'INV-1041', date: '12 Mar 2026', plan: 'Atlas · annual', total: '$8,880.00', status: 'Paid' },
  { id: 'i2', number: 'INV-1028', date: '12 Feb 2026', plan: 'Atlas · annual', total: '$8,880.00', status: 'Paid' },
  { id: 'i3', number: 'INV-1015', date: '12 Jan 2026', plan: 'Studio · annual', total: '$828.00', status: 'Paid' },
  { id: 'i4', number: 'INV-1002', date: '12 Dec 2025', plan: 'Studio · monthly', total: '$69.00', status: 'Void' },
  { id: 'i5', number: 'INV-0994', date: '12 Nov 2025', plan: 'Studio · monthly', total: '$69.00', status: 'Paid' },
]

const INVOICE_TONE: Record<Invoice2['status'], 'success' | 'warning' | 'neutral'> = {
  Paid: 'success',
  Due: 'warning',
  Void: 'neutral',
}

function BillingInvoices(): ReactElement {
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('yearly')
  const [renew, setRenew] = useState(true)
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const unit = cycle === 'yearly' ? 59 : 74

  const columns: Column<Invoice2>[] = [
    {
      key: 'number',
      header: 'Invoice',
      render: (row) => (
        <span className="min-w-0">
          <span className="block font-mono text-[11px] text-fg">{row.number}</span>
          <span className="block text-[11px] text-subtle">{row.date}</span>
        </span>
      ),
    },
    { key: 'plan', header: 'Plan', render: (row) => <span className="text-[12px] text-muted">{row.plan}</span> },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (row) => <span className="font-mono text-[11px] text-fg">{row.total}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={INVOICE_TONE[row.status]} size="sm">
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'download',
      header: '',
      align: 'right',
      render: (row) => (
        <Button
          size="xs"
          variant="ghost"
          onClick={() => setDownloaded(row.number)}
          aria-label={`Download ${row.number}`}
        >
          {downloaded === row.number ? (
            <>
              <Check className="size-3.5" aria-hidden />
              Saved
            </>
          ) : (
            <Download className="size-3.5" aria-hidden />
          )}
        </Button>
      ),
    },
  ]

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Billing"
        subtitle="Northwind Labs · renews 12 April 2026"
        placeholder="Search invoices…"
        actions={
          <Segmented<'monthly' | 'yearly'>
            size="sm"
            value={cycle}
            onChange={setCycle}
            label="Billing cycle"
            options={[
              { value: 'monthly', label: 'Monthly' },
              { value: 'yearly', label: 'Yearly' },
            ]}
          />
        }
      />
      <div className="grid gap-3 lg:grid-cols-[1.05fr_0.95fr]">
        <Card className="flex flex-col gap-4 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-semibold tracking-tight text-fg">Atlas</h2>
                <Badge tone="success" size="sm">
                  Active
                </Badge>
              </div>
              <p className="text-xs text-muted">16 seats · Visa ending 4242 · renews 12 April 2026</p>
            </div>
            <p className="text-right">
              <span className="block font-display text-xl font-semibold tracking-tight text-fg">
                ${(unit * 16).toLocaleString('en-US')}
              </span>
              <span className="block text-[11px] text-subtle">
                per month, billed {cycle}
              </span>
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-subtle">Seats in use</span>
              <span className="font-mono text-subtle">12 of 16</span>
            </div>
            <Progress value={75} tone="accent" />
          </div>
          <Separator />
          <div className="flex flex-col gap-2.5">
            <h3 className="text-[13px] font-medium text-fg">Payment method</h3>
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-2 text-subtle">
                <CreditCard className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-fg">Visa ending 4242</p>
                <p className="truncate text-[11px] text-subtle">Expires 08 / 28</p>
              </div>
              <Button size="xs" variant="outline" className="shrink-0">
                Update
              </Button>
            </div>
            <SwitchField
              label="Auto-renew the Atlas plan"
              description="We email you seven days before the renewal date."
              checked={renew}
              onCheckedChange={setRenew}
            />
            <Alert tone="warning" title="Switching to monthly raises the unit price">
              ${unit * 16} per month on the yearly cycle, ${74 * 16} on monthly. Nothing changes until
              12 April.
            </Alert>
          </div>
        </Card>
        <Card className="flex flex-col gap-3 p-4">
          <h3 className="text-[13px] font-medium text-fg">Usage this cycle</h3>
          {[
            { label: 'Animated sessions', value: 78 },
            { label: 'Storage', value: 42 },
            { label: 'Review links', value: 91 },
            { label: 'Guest reviewers', value: 33 },
          ].map((meter) => (
            <div key={meter.label} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-subtle">{meter.label}</span>
                <span className="font-mono text-subtle">{meter.value}%</span>
              </div>
              <Progress value={meter.value} tone={meter.value > 85 ? 'warning' : 'primary'} className="h-1.5" />
            </div>
          ))}
          <Separator />
          <div className="flex items-center gap-2 text-[11px] text-subtle">
            <Wallet className="size-3.5" aria-hidden />
            Credits applied this year: $240.00
          </div>
        </Card>
      </div>
      <DataTable columns={columns} rows={INVOICES2} />
      <p className="text-[11px] text-subtle" aria-live="polite">
        {downloaded === null
          ? 'Invoices are issued on the twelfth of each month and emailed to ap@northwind.dev.'
          : `${downloaded} saved to your downloads folder.`}
      </p>
    </div>
  )
}

const NOTIFY_GROUPS = [
  {
    title: 'Collaboration',
    description: 'What happens inside the workspaces you are part of.',
    items: [
      { id: 'g1', label: 'Mentions and replies', copy: 'A direct mention, or a reply to your comment.' },
      { id: 'g2', label: 'Review requests', copy: 'Somebody asks you to approve a recipe change.' },
      { id: 'g3', label: 'Recipe published', copy: 'A recipe you follow reaches the shared library.' },
      { id: 'g4', label: 'Token changes', copy: 'Any edit to the shared colour or easing scale.' },
    ],
  },
  {
    title: 'Delivery',
    description: 'Where these reach you and how quickly.',
    items: [
      { id: 'g5', label: 'Desktop notifications', copy: 'Only while the Atlas app is running.' },
      { id: 'g6', label: 'Email digest', copy: 'One summary instead of individual emails.' },
      { id: 'g7', label: 'Slack bridge', copy: 'Posts review requests into #design-reviews.' },
    ],
  },
]

function NotificationGroups(): ReactElement {
  const [switches, setSwitches] = useState<Record<string, boolean>>({
    g1: true,
    g2: true,
    g3: false,
    g4: true,
    g5: false,
    g6: true,
    g7: false,
  })
  const [cadence, setCadence] = useState('daily')
  const [quiet, setQuiet] = useState(true)
  const [testing, setTesting] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const enabled = Object.values(switches).filter(Boolean).length

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Notifications"
        subtitle="Per-workspace preferences"
        placeholder="Search settings…"
        actions={
          <Button
            size="sm"
            variant="secondary"
            className="h-8"
            loading={testing}
            onClick={() => {
              setTesting(true)
              if (timer.current !== null) window.clearTimeout(timer.current)
              timer.current = window.setTimeout(() => setTesting(false), 900)
            }}
          >
            Send a test
          </Button>
        }
      />
      <Card className="flex flex-wrap items-center gap-3 p-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
          <Bell className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-fg">{enabled} channels enabled</p>
          <p className="truncate text-[11px] text-subtle">
            Changes apply to Northwind Design System only
          </p>
        </div>
        <Badge tone="neutral" size="sm">
          {testing ? 'Test sent 1 s ago' : 'Last test 3 days ago'}
        </Badge>
      </Card>
      {NOTIFY_GROUPS.map((group) => (
        <Card key={group.title} className="px-4 py-1">
          <div className="border-b border-line py-3">
            <h3 className="text-[13px] font-medium text-fg">{group.title}</h3>
            <p className="mt-0.5 text-[11px] text-subtle">{group.description}</p>
          </div>
          {group.items.map((item) => (
            <div key={item.id}>
              <SwitchField
                label={item.label}
                description={item.copy}
                checked={switches[item.id] === true}
                onCheckedChange={(value) =>
                  setSwitches((previous) => ({ ...previous, [item.id]: value }))
                }
              />
              <Separator />
            </div>
          ))}
        </Card>
      ))}
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-[13px] font-medium text-fg">Digest cadence</h3>
          <p className="text-[11px] text-subtle">Applies to every channel that uses a digest.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { value: 'live', label: 'Live' },
            { value: 'daily', label: 'Daily' },
            { value: 'weekly', label: 'Weekly' },
            { value: 'off', label: 'Off' },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setCadence(option.value)}
              className={cn(
                'rounded-pill border px-3 py-1 text-[13px] transition-colors',
                cadence === option.value
                  ? 'border-transparent bg-primary text-primary-fg'
                  : 'border-line bg-surface-2 text-muted hover:text-fg',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <Separator />
        <SwitchField
          label="Quiet hours"
          description="Hold everything except security alerts between 20:00 and 08:00 CET."
          checked={quiet}
          onCheckedChange={setQuiet}
        />
        {quiet ? (
          <Alert tone="info" title="Held notifications arrive as one summary at 08:00">
            Security alerts and billing failures always come through, even during quiet hours.
          </Alert>
        ) : null}
      </Card>
    </div>
  )
}

interface Command {
  id: string
  label: string
  hint: string
  group: string
  icon: LucideIcon
  shortcut?: string
}

const COMMANDS2: Command[] = [
  { id: 'c1', label: 'Go to projects', hint: 'Every workspace you can open', group: 'Navigate', icon: LayoutGrid, shortcut: 'G P' },
  { id: 'c2', label: 'Go to team', hint: 'Members, roles and pending invites', group: 'Navigate', icon: Users },
  { id: 'c3', label: 'Go to billing', hint: 'Plan, seats and invoice history', group: 'Navigate', icon: CreditCard },
  { id: 'c4', label: 'Go to audit log', hint: 'Every workspace event, filterable', group: 'Navigate', icon: History },
  { id: 'c5', label: 'Publish a recipe', hint: 'Send a draft to the shared library', group: 'Create', icon: Plus, shortcut: 'P' },
  { id: 'c6', label: 'Create a token set', hint: 'Define a primitive layer for a theme', group: 'Create', icon: Sparkles },
  { id: 'c7', label: 'Invite a teammate', hint: 'Send a role-scoped invite by email', group: 'Create', icon: UserPlus, shortcut: 'I' },
  { id: 'c8', label: 'Toggle light and dark', hint: 'Affects this browser only', group: 'Preferences', icon: Zap, shortcut: 'T' },
  { id: 'c9', label: 'Interface density', hint: 'Roomy or compact spacing', group: 'Preferences', icon: Rows3 },
  { id: 'c10', label: 'Rotate the API key', hint: 'Tokens stay valid for 24 hours', group: 'Preferences', icon: Key, shortcut: 'R' },
]

function QuickSwitcher(): ReactElement {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [running, setRunning] = useState<string | null>(null)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (needle.length === 0) return COMMANDS2
    return COMMANDS2.filter((command) =>
      `${command.label} ${command.hint} ${command.group}`.toLowerCase().includes(needle),
    )
  }, [query])

  const groups = useMemo(() => {
    const map = new Map<string, Command[]>()
    for (const command of results) {
      const bucket = map.get(command.group)
      if (bucket) bucket.push(command)
      else map.set(command.group, [command])
    }
    return [...map.entries()]
  }, [results])

  const run = (command: Command): void => {
    setRunning(command.label)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setRunning(null), 800)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((value) => (results.length === 0 ? 0 : (value + 1) % results.length))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((value) =>
        results.length === 0 ? 0 : (value - 1 + results.length) % results.length,
      )
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const command = results[activeIndex]
      if (command) run(command)
    }
  }

  let cursor = -1

  return (
    <div className="w-full">
      <ShellBar title="Atlas Console" subtitle="Quick switcher" placeholder="Type a command or a destination…" />
      <Card className="mt-3 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
          <Search className="size-4 shrink-0 text-subtle" aria-hidden />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={onKeyDown}
            placeholder="Search commands, pages and people"
            aria-label="Command search"
            className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-subtle"
          />
          <Kbd>Esc</Kbd>
        </div>
        <ScrollArea className="h-64">
          {groups.length === 0 ? (
            <EmptyState
              className="py-10"
              icon={<Search className="size-5" aria-hidden />}
              title="No matching command"
              description="Try a page name, an action, or a teammate."
            />
          ) : (
            <div className="flex flex-col gap-3 p-2">
              {groups.map(([group, commands]) => (
                <div key={group} className="flex flex-col gap-0.5">
                  <p className="px-2 py-1 text-[10px] font-medium tracking-[0.12em] text-subtle uppercase">
                    {group}
                  </p>
                  {commands.map((command) => {
                    cursor += 1
                    const index = cursor
                    const active = index === activeIndex
                    return (
                      <button
                        key={command.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => run(command)}
                        className={cn(
                          'flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors',
                          active ? 'bg-primary-soft text-primary' : 'hover:bg-surface-2',
                        )}
                      >
                        <command.icon
                          className={cn('size-4 shrink-0', active ? 'text-primary' : 'text-subtle')}
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] text-fg">{command.label}</span>
                          <span className="block truncate text-[11px] text-subtle">{command.hint}</span>
                        </span>
                        {command.shortcut ? <Kbd>{command.shortcut}</Kbd> : null}
                        {active ? <ChevronRight className="size-3.5 shrink-0" aria-hidden /> : null}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line px-3 py-2 text-[11px] text-subtle">
          {running !== null ? (
            <span className="inline-flex items-center gap-2 text-fg">
              <Spinner label="running" />
              Running “{running}”
            </span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
                to navigate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>↵</Kbd>
                to run
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>⌘</Kbd>
                <Kbd>K</Kbd>
                anywhere
              </span>
            </>
          )}
          <span className="ml-auto font-mono">{results.length} results</span>
        </div>
      </Card>
      <span className="sr-only">
        Use the up and down arrows to move through results, then press Enter to run the highlighted
        command.
      </span>
    </div>
  )
}

const SETUP_TASKS = [
  { id: 's1', title: 'Create the workspace', copy: 'One workspace per product surface keeps tokens clean.', cta: 'Create', minutes: 2 },
  { id: 's2', title: 'Connect the repository', copy: 'Atlas reads your token file and flags drift on every merge.', cta: 'Connect', minutes: 4 },
  { id: 's3', title: 'Invite two teammates', copy: 'Every motion change is reviewed by a second pair of eyes.', cta: 'Invite', minutes: 3 },
  { id: 's4', title: 'Publish your first recipe', copy: 'Pick a section, swap the copy, ship it behind a flag.', cta: 'Publish', minutes: 6 },
  { id: 's5', title: 'Set a frame budget', copy: 'Pick a number and let CI hold the line against it.', cta: 'Set rule', minutes: 3 },
  { id: 's6', title: 'Book the onboarding call', copy: 'Forty-five minutes with a solutions engineer before your second audit.', cta: 'Book', minutes: 2 },
]

function OnboardingProgress(): ReactElement {
  const [done, setDone] = useState<Record<string, boolean>>({
    s1: true,
    s2: true,
    s3: false,
    s4: false,
    s5: true,
    s6: false,
  })
  const complete = SETUP_TASKS.filter((task) => done[task.id]).length
  const percent = Math.round((complete / SETUP_TASKS.length) * 100)
  const next = SETUP_TASKS.find((task) => !done[task.id])
  const remaining = SETUP_TASKS.filter((task) => !done[task.id]).reduce((sum, task) => sum + task.minutes, 0)

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Get started"
        subtitle={`Northwind Design System · ${complete} of ${SETUP_TASKS.length} complete`}
        placeholder="Search setup steps…"
      />
      <div className="flex flex-col gap-3 lg:flex-row">
        <Card className="flex flex-col gap-4 p-4 lg:w-64">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                percent === 100 ? 'bg-success text-success-fg' : 'bg-primary-soft text-primary',
              )}
            >
              {percent}%
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-fg">Setup progress</p>
              <p className="truncate text-[11px] text-subtle">
                About {remaining} minutes left
              </p>
            </div>
          </div>
          <Progress value={percent} tone={percent === 100 ? 'success' : 'primary'} />
          {next ? (
            <Button
              size="sm"
              block
              onClick={() => setDone((previous) => ({ ...previous, [next.id]: true }))}
            >
              {next.cta}: {next.title.toLowerCase()}
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          ) : (
            <Button size="sm" block variant="secondary">
              <Check className="size-4" aria-hidden />
              Everything is done
            </Button>
          )}
          <Separator />
          <Card className="flex flex-col gap-2 border-dashed bg-bg-alt/60 p-3">
            <p className="text-[11px] font-medium text-fg">Unlocked at 100%</p>
            <p className="text-[11px] leading-relaxed text-subtle">
              The theme generator, the Figma variables export and the community review channel.
            </p>
            <Badge tone={percent === 100 ? 'success' : 'neutral'} size="sm" className="w-fit">
              {percent === 100 ? 'Unlocked' : `${100 - percent}% to go`}
            </Badge>
          </Card>
        </Card>
        <Card className="flex min-w-0 flex-1 flex-col">
          <ul className="flex flex-col">
            {SETUP_TASKS.map((task) => {
              const checked = done[task.id] === true
              return (
                <li key={task.id} className="flex items-start gap-3 border-b border-line p-3 last:border-b-0">
                  <Checkbox
                    id={`shell2-setup-${task.id}`}
                    checked={checked}
                    onCheckedChange={(value) =>
                      setDone((previous) => ({ ...previous, [task.id]: value === true }))
                    }
                    className="mt-0.5"
                  />
                  <label htmlFor={`shell2-setup-${task.id}`} className="min-w-0 flex-1 cursor-pointer">
                    <span
                      className={cn(
                        'flex flex-wrap items-center gap-2 text-[13px] font-medium',
                        checked ? 'text-subtle line-through' : 'text-fg',
                      )}
                    >
                      {task.title}
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-subtle">
                        <Timer className="size-3" aria-hidden />
                        {task.minutes} min
                      </span>
                      {checked ? (
                        <Badge tone="success" size="sm">
                          Done
                        </Badge>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-subtle">
                      {task.copy}
                    </span>
                  </label>
                  {!checked ? (
                    <Button
                      size="xs"
                      variant="outline"
                      className="shrink-0"
                      onClick={() => setDone((previous) => ({ ...previous, [task.id]: true }))}
                    >
                      {task.cta}
                    </Button>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </Card>
      </div>
      <Alert tone="info" title="Nothing here blocks writing code">
        You can revisit any step later. Teams that finish setup in one sitting hit their first budget
        regression about three times sooner.
      </Alert>
    </div>
  )
}

interface AuditRow {
  id: string
  actor: string
  initials: string
  action: string
  target: string
  scope: string
  level: 'Info' | 'Warning' | 'Critical'
  source: string
  at: string
  detail: string
}

const INITIAL_AUDIT: AuditRow[] = [
  {
    id: 'ev1',
    actor: 'Nadia Roussel',
    initials: 'NR',
    action: 'token.publish',
    target: 'easing scale v3',
    scope: 'Tokens',
    level: 'Info',
    source: '10.4.22.87',
    at: '2 min ago',
    detail: 'Four curves published. Three aliases kept for one release to avoid a breaking change.',
  },
  {
    id: 'ev2',
    actor: 'Tomas Ekwueme',
    initials: 'TE',
    action: 'role.change',
    target: 'Iris Vandenberg · Editor → Reviewer',
    scope: 'Access',
    level: 'Warning',
    source: '10.4.19.14',
    at: '18 min ago',
    detail: 'Role changed by an Admin. The previous role is retained in the workspace audit for two years.',
  },
  {
    id: 'ev3',
    actor: 'CI runner',
    initials: 'CI',
    action: 'gate.fail',
    target: 'checkout · frame budget 42ms',
    scope: 'Build',
    level: 'Critical',
    source: '172.20.4.2',
    at: '41 min ago',
    detail: 'The p75 frame time exceeded the 38ms budget by 4ms. Merge was blocked on pull/491.',
  },
  {
    id: 'ev4',
    actor: 'Kofi Mensah',
    initials: 'KM',
    action: 'recipe.publish',
    target: 'section2-pricing-cards',
    scope: 'Content',
    level: 'Info',
    source: '10.4.31.60',
    at: '1 h ago',
    detail: 'Approved by Iris Vandenberg. Reduced-motion path present and verified with a screen reader.',
  },
  {
    id: 'ev5',
    actor: 'Lena Brandt',
    initials: 'LB',
    action: 'apikey.create',
    target: 'atlas_tokens_write ····9f2c',
    scope: 'Access',
    level: 'Warning',
    source: '10.4.8.201',
    at: '3 h ago',
    detail: 'Write-scoped key created for the CI pipeline. Keys are shown once and never stored in plain text.',
  },
  {
    id: 'ev6',
    actor: 'Sunil Rao',
    initials: 'SR',
    action: 'comment.resolve',
    target: 'section2-hero-split-visual',
    scope: 'Content',
    level: 'Info',
    source: '10.4.27.5',
    at: 'Yesterday',
    detail: 'Two threads resolved. The remaining note about viewport height was moved to the backlog.',
  },
]

const AUDIT_TONE: Record<AuditRow['level'], 'neutral' | 'warning' | 'danger'> = {
  Info: 'neutral',
  Warning: 'warning',
  Critical: 'danger',
}

function AuditLog(): ReactElement {
  const [rows, setRows] = useState<AuditRow[]>(INITIAL_AUDIT)
  const [scope, setScope] = useState('all')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  const scopes = useMemo(
    () => [...new Set(rows.map((row) => row.scope))].sort(),
    [rows],
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return rows.filter((row) => {
      if (scope !== 'all' && row.scope !== scope) return false
      if (needle.length === 0) return true
      return `${row.actor} ${row.action} ${row.target}`.toLowerCase().includes(needle)
    })
  }, [query, rows, scope])

  const criticalCount = rows.filter((row) => row.level === 'Critical').length

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Audit log"
        subtitle={`Northwind · ${rows.length} retained events · ${criticalCount} critical`}
        placeholder="Search events…"
        value={query}
        onValueChange={setQuery}
        actions={
          <Button size="sm" className="h-8" variant="secondary">
            <Download className="size-4" aria-hidden />
            Export CSV
          </Button>
        }
      />
      <Card className="flex flex-wrap items-center gap-2 p-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-subtle">
          <Filter className="size-3.5" aria-hidden />
          Scope
        </span>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {['all', ...scopes].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setScope(option)}
              className={cn(
                'shrink-0 rounded-pill border px-2.5 py-0.5 text-[11px] transition-colors',
                scope === option
                  ? 'border-transparent bg-primary text-primary-fg'
                  : 'border-line bg-surface-2 text-muted hover:text-fg',
              )}
            >
              {option === 'all' ? 'All scopes' : option}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto"
          onClick={() => setRows((previous) => previous.filter((row) => row.level !== 'Critical'))}
        >
          <Trash className="size-3.5" aria-hidden />
          Clear critical
        </Button>
      </Card>
      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<History className="size-5" aria-hidden />}
            title="No event matches that filter"
            description="Widen the scope or clear the search to see the retained history."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setScope('all')
                  setQuery('')
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <ul>
            {filtered.map((row) => (
              <li key={row.id} className="border-b border-line last:border-b-0">
                <button
                  type="button"
                  onClick={() => setExpanded(expanded === row.id ? null : row.id)}
                  aria-expanded={expanded === row.id}
                  className="flex w-full flex-wrap items-center gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-surface-2/50"
                >
                  <Avatar fallback={row.initials} size={24} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-fg">{row.action}</span>
                      <Badge tone={AUDIT_TONE[row.level]} size="sm">
                        {row.level}
                      </Badge>
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-subtle">
                      {row.actor} · {row.target}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge tone="neutral" size="sm">
                      {row.scope}
                    </Badge>
                    <span className="hidden font-mono text-[10px] text-subtle sm:block">
                      {row.source}
                    </span>
                    <span className="text-[11px] text-subtle">{row.at}</span>
                    <ChevronDown
                      className={cn(
                        'size-4 shrink-0 text-subtle transition-transform duration-300',
                        expanded === row.id && 'rotate-180',
                      )}
                      aria-hidden
                    />
                  </span>
                </button>
                {expanded === row.id ? (
                  <p className="border-t border-line bg-bg-alt/40 px-3 py-2.5 text-[13px] leading-relaxed text-muted">
                    {row.detail}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="text-[11px] text-subtle">
        Retention is 90 days on Studio and 2 years on Orbit. Export includes the requesting IP and
        user agent.
      </p>
    </div>
  )
}

const USER_ACTIVITY = [
  { time: '18 min ago', title: 'Changed Iris to Reviewer', description: 'from the team table' },
  { time: '2 h ago', title: 'Published easing scale v3', description: 'approved by two reviewers' },
  { time: 'Yesterday', title: 'Resolved 4 review threads', description: 'section2-header, pricing, steps, FAQ' },
  { time: '3 days ago', title: 'Merged the token rename', description: 'pull/482 into the motion branch' },
  { time: 'Last week', title: 'Joined the workspace', description: 'invited by Nadia Roussel' },
]

function UserDetail(): ReactElement {
  const [suspended, setSuspended] = useState(false)
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const copyEmail = (): void => {
    setCopied(true)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Members"
        subtitle="iris@northwind.dev"
        placeholder="Search members…"
        actions={
          <Button size="sm" className="h-8" variant="secondary" onClick={copyEmail}>
            {copied ? 'Copied' : 'Copy email'}
          </Button>
        }
      />
      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Avatar fallback="IV" size={56} ring className="shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-semibold tracking-tight text-fg">
                Iris Vandenberg
              </h2>
              <Badge tone="accent" size="sm">
                Reviewer
              </Badge>
              <Badge tone={suspended ? 'danger' : 'success'} size="sm">
                {suspended ? 'Suspended' : 'Active'}
              </Badge>
            </div>
            <p className="truncate text-[13px] text-muted">
              Motion Lead · Rotterdam, Netherlands · joined August 2023
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-subtle">
              <span className="inline-flex items-center gap-1">
                <Activity className="size-3" aria-hidden />
                128 recipes authored
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="size-3" aria-hidden />
                412 review comments
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" aria-hidden />
                Last active 2 hours ago
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button size="sm" variant="outline">
              <Pencil className="size-4" aria-hidden />
              Edit role
            </Button>
            <Button
              size="sm"
              variant={suspended ? 'secondary' : 'ghost'}
              onClick={() => setSuspended((value) => !value)}
            >
              {suspended ? 'Restore access' : 'Suspend'}
            </Button>
          </div>
        </div>
        {suspended ? (
          <Alert tone="danger" title="Access is suspended">
            Iris keeps her published work and loses the ability to comment or publish. Sessions end
            within sixty seconds.
          </Alert>
        ) : null}
      </Card>
      <Tabs defaultValue="activity">
        <TabsList className="max-w-full flex-wrap justify-start rounded-none border-0 border-b border-line bg-transparent p-0 pb-px">
          <TabsTrigger value="activity" className="rounded-sm">
            Activity
          </TabsTrigger>
          <TabsTrigger value="reviews" className="rounded-sm">
            Reviews
          </TabsTrigger>
          <TabsTrigger value="sessions" className="rounded-sm">
            Sessions
          </TabsTrigger>
        </TabsList>
        <TabsContent value="activity">
          <Card className="p-4">
            <Timeline items={USER_ACTIVITY} />
          </Card>
        </TabsContent>
        <TabsContent value="reviews">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { title: 'section2-pricing-cards', verdict: 'Approved', when: '1 h ago' },
              { title: 'shell2-kanban-columns', verdict: 'Changes requested', when: 'Yesterday' },
              { title: 'section2-integration-grid', verdict: 'Approved', when: '2 days ago' },
              { title: 'shell2-calendar-month', verdict: 'Approved', when: '4 days ago' },
            ].map((review) => (
              <Card key={review.title} className="flex flex-wrap items-center gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-[11px] text-fg">{review.title}</p>
                  <p className="truncate text-[11px] text-subtle">{review.when}</p>
                </div>
                <Badge tone={review.verdict === 'Approved' ? 'success' : 'warning'} size="sm">
                  {review.verdict}
                </Badge>
              </Card>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="sessions">
          <Card>
            {[
              { device: 'Chrome 134 on macOS', where: 'Rotterdam, NL', when: 'Active now', live: true },
              { device: 'Safari 18 on iPhone', where: 'Rotterdam, NL', when: '3 h ago', live: false },
              { device: 'Firefox 133 on Linux', where: 'Berlin, DE', when: '2 days ago', live: false },
            ].map((session) => (
              <div
                key={session.device}
                className="flex flex-wrap items-center gap-2.5 border-b border-line px-3 py-2.5 last:border-b-0"
              >
                <span
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    session.live ? 'bg-success' : 'bg-line-strong',
                  )}
                  aria-hidden
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-fg">{session.device}</span>
                  <span className="block truncate text-[11px] text-subtle">{session.where}</span>
                </span>
                <span className="text-[11px] text-subtle">{session.when}</span>
                <Button size="xs" variant="ghost" className="shrink-0">
                  Revoke
                </Button>
              </div>
            ))}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

interface Document {
  id: string
  name: string
  kind: string
  owner: string
  initials: string
  size: string
  updated: string
  shared: boolean
}

const DOCUMENTS: Document[] = [
  { id: 'd1', name: 'Easing scale rationale.pdf', kind: 'Research', owner: 'Nadia Roussel', initials: 'NR', size: '1.2 MB', updated: '2 h ago', shared: true },
  { id: 'd2', name: 'Token migration plan.docx', kind: 'Planning', owner: 'Lena Brandt', initials: 'LB', size: '340 KB', updated: 'Yesterday', shared: true },
  { id: 'd3', name: 'Frame budget baseline.json', kind: 'Data', owner: 'Tomas Ekwueme', initials: 'TE', size: '88 KB', updated: 'Yesterday', shared: false },
  { id: 'd4', name: 'Spring preset sweeps.fig', kind: 'Design', owner: 'Iris Vandenberg', initials: 'IV', size: '6.4 MB', updated: '4 days ago', shared: true },
  { id: 'd5', name: 'Audit notes week 11.md', kind: 'Research', owner: 'Sunil Rao', initials: 'SR', size: '18 KB', updated: '5 days ago', shared: false },
  { id: 'd6', name: 'Vendor contract (redacted).pdf', kind: 'Legal', owner: 'Nadia Roussel', initials: 'NR', size: '2.1 MB', updated: '1 week ago', shared: false },
]

const DOC_KINDS = ['all', 'Research', 'Planning', 'Design', 'Data', 'Legal']

function DocumentLibrary(): ReactElement {
  const [kind, setKind] = useState('all')
  const [query, setQuery] = useState('')
  const [sharedOnly, setSharedOnly] = useState(false)
  const [layout, setLayout] = useState<'list' | 'grid'>('list')
  const [selected, setSelected] = useState<Document | null>(null)

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return DOCUMENTS.filter((doc) => {
      if (kind !== 'all' && doc.kind !== kind) return false
      if (sharedOnly && !doc.shared) return false
      if (needle.length === 0) return true
      return `${doc.name} ${doc.owner}`.toLowerCase().includes(needle)
    })
  }, [kind, query, sharedOnly])

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Library"
        subtitle={`${DOCUMENTS.length} documents · ${rows.length} shown`}
        placeholder="Search documents…"
        value={query}
        onValueChange={setQuery}
        actions={
          <Button size="sm" className="h-8">
            <Plus className="size-4" aria-hidden />
            Upload
          </Button>
        }
      />
      <Card className="flex flex-wrap items-center gap-2 p-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-subtle">
          <Filter className="size-3.5" aria-hidden />
          Type
        </span>
        {DOC_KINDS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setKind(option)}
            className={cn(
              'rounded-pill border px-2.5 py-0.5 text-[11px] transition-colors',
              kind === option
                ? 'border-transparent bg-primary text-primary-fg'
                : 'border-line bg-surface-2 text-muted hover:text-fg',
            )}
          >
            {option === 'all' ? 'All' : option}
          </button>
        ))}
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-[11px] text-muted">
          <Switch checked={sharedOnly} onCheckedChange={setSharedOnly} tone="accent" />
          Shared with the team
        </label>
        <Segmented<'list' | 'grid'>
          size="sm"
          value={layout}
          onChange={setLayout}
          label="Layout"
          options={[
            { value: 'list', label: <Rows3 className="size-3.5" aria-hidden /> },
            { value: 'grid', label: <LayoutGrid className="size-3.5" aria-hidden /> },
          ]}
        />
      </Card>
      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText className="size-5" aria-hidden />}
            title="No document matches those filters"
            description="Clear the shared toggle, or upload the first file in this type."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setKind('all')
                  setSharedOnly(false)
                  setQuery('')
                }}
              >
                Reset filters
              </Button>
            }
          />
        </Card>
      ) : layout === 'list' ? (
        <ul className="flex flex-col gap-1.5">
          {rows.map((doc) => (
            <li key={doc.id}>
              <button
                type="button"
                onClick={() => setSelected(doc)}
                className={cn(
                  'flex w-full flex-wrap items-center gap-3 rounded-md border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:bg-elevated',
                  selected?.id === doc.id && 'border-primary/50',
                )}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-subtle">
                  <FileText className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-fg">{doc.name}</span>
                  <span className="block truncate text-[11px] text-subtle">
                    {doc.kind} · {doc.size} · updated {doc.updated}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <Avatar fallback={doc.initials} size={22} />
                  <span className="hidden truncate text-[11px] text-muted sm:block">{doc.owner}</span>
                  <Badge tone={doc.shared ? 'neutral' : 'primary'} size="sm">
                    {doc.shared ? 'Shared' : 'Private'}
                  </Badge>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {rows.map((doc) => (
            <Card key={doc.id} className="flex flex-col gap-2 p-3">
              <span className="flex size-8 items-center justify-center rounded-md bg-surface-2 text-subtle">
                <FileText className="size-4" aria-hidden />
              </span>
              <p className="truncate text-[13px] text-fg">{doc.name}</p>
              <p className="truncate text-[11px] text-subtle">{doc.owner}</p>
              <div className="mt-auto flex items-center gap-1.5">
                <Badge tone="neutral" size="sm">
                  {doc.kind}
                </Badge>
                <Button
                  size="xs"
                  variant="ghost"
                  className="ml-auto h-6 px-1.5"
                  onClick={() => setSelected(doc)}
                >
                  Preview
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {selected ? (
        <Card className="flex flex-wrap items-center gap-3 p-3">
          <FileText className="size-4 shrink-0 text-subtle" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-fg">{selected.name}</p>
            <p className="truncate text-[11px] text-subtle">
              {selected.kind} · {selected.size} · owned by {selected.owner}
            </p>
          </div>
          <Button size="xs" variant="secondary">
            <Download className="size-3.5" aria-hidden />
            Download
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setSelected(null)}>
            Close
          </Button>
        </Card>
      ) : null}
    </div>
  )
}

interface Workspace {
  id: string
  name: string
  initials: string
  plan: string
  members: number
  role: 'Owner' | 'Admin' | 'Member' | 'Guest'
}

const WORKSPACES: Workspace[] = [
  { id: 'w1', name: 'Northwind Design System', initials: 'NW', plan: 'Atlas', members: 16, role: 'Owner' },
  { id: 'w2', name: 'Meridian Checkout', initials: 'MC', plan: 'Studio', members: 8, role: 'Admin' },
  { id: 'w3', name: 'Vela Marketing Site', initials: 'VM', plan: 'Studio', members: 5, role: 'Member' },
  { id: 'w4', name: 'Kestrel Research', initials: 'KR', plan: 'Orbit', members: 41, role: 'Guest' },
  { id: 'w5', name: 'Halcyon Docs', initials: 'HD', plan: 'Studio', members: 3, role: 'Member' },
  { id: 'w6', name: 'Orbital Sandbox', initials: 'OS', plan: 'Free', members: 1, role: 'Owner' },
]

function AppSwitcher(): ReactElement {
  const [current, setCurrent] = useState('w1')
  const [query, setQuery] = useState('')
  const [dense, setDense] = useState(false)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (needle.length === 0) return WORKSPACES
    return WORKSPACES.filter((workspace) =>
      `${workspace.name} ${workspace.plan}`.toLowerCase().includes(needle),
    )
  }, [query])

  const active = WORKSPACES.find((workspace) => workspace.id === current)

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellBar
        title="Workspaces"
        subtitle="Signed in as nadia@northwind.dev"
        placeholder="Find a workspace…"
        value={query}
        onValueChange={setQuery}
      />
      <Card className="flex flex-wrap items-center gap-3 p-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-fg">
          <Building2 className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-fg">{active?.name ?? 'No workspace'}</p>
          <p className="truncate text-[11px] text-subtle">
            {active ? `${active.plan} plan · ${active.members} members · you are ${active.role.toLowerCase()}` : 'Pick one below'}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
            <Switch checked={dense} onCheckedChange={setDense} tone="accent" />
            Compact rows
          </label>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="sm" variant="outline" className="h-8">
                <UserPlus className="size-4" aria-hidden />
                Invite
              </Button>
            </TooltipTrigger>
            <TooltipContent>Send an invite into the current workspace</TooltipContent>
          </Tooltip>
        </div>
      </Card>
      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Search className="size-5" aria-hidden />}
            title={`No workspace matches “${query}”`}
            description="Ask an owner for an invite, or clear the search to see all six."
            action={
              <Button size="sm" variant="secondary" onClick={() => setQuery('')}>
                Clear search
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((workspace) => {
            const selected = workspace.id === current
            return (
              <Card
                key={workspace.id}
                interactive
                onClick={() => setCurrent(workspace.id)}
                className={cn('flex cursor-pointer flex-col gap-3 p-3.5', selected && 'border-primary/60')}
              >
                <div className="flex items-start gap-2.5">
                  <Avatar fallback={workspace.initials} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-fg">{workspace.name}</p>
                    <p className="truncate text-[11px] text-subtle">
                      {workspace.plan} · {workspace.members} members
                    </p>
                  </div>
                  {selected ? (
                    <Badge tone="primary" size="sm">
                      Current
                    </Badge>
                  ) : (
                    <Bookmark className="size-3.5 shrink-0 text-subtle" aria-hidden />
                  )}
                </div>
                <div className={cn('flex flex-wrap', dense ? 'gap-1' : 'gap-1.5')}>
                  <Badge tone="neutral" size="sm">
                    {workspace.role}
                  </Badge>
                  <Badge tone={workspace.plan === 'Orbit' ? 'accent' : 'neutral'} size="sm">
                    {workspace.plan}
                  </Badge>
                </div>
                <Button
                  size="xs"
                  variant={selected ? 'secondary' : 'ghost'}
                  className="mt-auto"
                  onClick={() => setCurrent(workspace.id)}
                >
                  {selected ? 'Switched' : 'Switch to this'}
                  <ArrowRight className="size-3.5" aria-hidden />
                </Button>
              </Card>
            )
          })}
        </div>
      )}
      <Alert tone="info" title="Guests can read shared recipes">
        Kestrel Research gives you comment-only access. Editing tokens needs an Admin or the Owner.
      </Alert>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'shell2-admin-filter-rail',
    name: { zh: '后台筛选栏', en: 'Admin with Filter Rail' },
    description: {
      zh: '左侧按信号筛选的后台外壳，指标卡与账户表格随所选范围同步变化',
      en: 'An admin shell whose rail narrows four metric cards and the account table together',
    },
    category: 'app-shell',
    tags: ['dashboard', 'filter', 'table'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: AdminFilterRail,
  },
  {
    id: 'shell2-settings-tabs',
    name: { zh: '标签页设置', en: 'Settings with Tabs' },
    description: {
      zh: '顶部标签页切换的设置外壳，含表单、发布规则勾选、角色手风琴与令牌分层',
      en: 'A tabbed settings shell with form rows, publishing rules, a role accordion and token layers',
    },
    category: 'app-shell',
    tags: ['settings', 'tabs', 'form'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: SettingsTabs,
  },
  {
    id: 'shell2-inbox',
    name: { zh: '会话收件箱', en: 'Thread Inbox' },
    description: {
      zh: '文件夹栏、标签胶囊、线程列表与阅读面板，支持收藏切换与动作菜单',
      en: 'Folder rail, label chips, thread list and reading pane with starring and an action menu',
    },
    category: 'app-shell',
    tags: ['inbox', 'list', 'workspace'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: ThreadInbox,
  },
  {
    id: 'shell2-kanban-columns',
    name: { zh: '列式看板', en: 'Kanban Columns' },
    description: {
      zh: '四列看板，卡片可一键移列、就地新增，并支持只看自己负责的任务',
      en: 'A four-lane board where cards move between lanes, get added inline and filter by owner',
    },
    category: 'app-shell',
    tags: ['kanban', 'board', 'workspace'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: KanbanColumns,
  },
  {
    id: 'shell2-calendar-month',
    name: { zh: '可调密度月历', en: 'Calendar Month Grid' },
    description: {
      zh: '月视图网格配右侧议程栏，密度在宽松与紧凑间切换并支持新建事件',
      en: 'A month grid with an agenda rail, a roomy or compact density switch and event creation',
    },
    category: 'app-shell',
    tags: ['calendar', 'data-view', 'schedule'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: MonthGrid,
  },
  {
    id: 'shell2-project-grid',
    name: { zh: '项目卡片表格切换', en: 'Project Card/Table Toggle' },
    description: {
      zh: '可搜索、按状态筛选的项目列表，卡片与表格两种视图间切换',
      en: 'A searchable, status-filtered project list that switches between card and table layouts',
    },
    category: 'app-shell',
    tags: ['list', 'data-view', 'filter'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: ProjectGridTable,
  },
  {
    id: 'shell2-profile',
    name: { zh: '个人资料页', en: 'Profile Shell' },
    description: {
      zh: '带头像、统计、关注开关与工作/动态/技能标签页的个人页外壳',
      en: 'A profile header with avatar, four stats, a follow toggle and work, activity and skill tabs',
    },
    category: 'app-shell',
    tags: ['profile', 'tabs', 'content'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: ProfileShell,
  },
  {
    id: 'shell2-billing-invoices',
    name: { zh: '账单与发票', en: 'Billing with Invoices' },
    description: {
      zh: '套餐卡、付款方式、自动续费开关与可逐条下载的发票表格',
      en: 'A plan card with payment method, auto-renew switch and an invoice table with per-row download',
    },
    category: 'app-shell',
    tags: ['billing', 'table', 'data-view'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: BillingInvoices,
  },
  {
    id: 'shell2-team-roles',
    name: { zh: '成员角色表', en: 'Team Role Table' },
    description: {
      zh: '成员表格可直接循环切换角色，并带带邮箱校验的邀请弹窗与移除操作',
      en: 'A member table with click-to-cycle roles, a validated invite dialog and a remove action',
    },
    category: 'app-shell',
    tags: ['table', 'team', 'form'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: TeamRoleTable,
  },
  {
    id: 'shell2-notification-groups',
    name: { zh: '分组通知设置', en: 'Notification Groups' },
    description: {
      zh: '按协作与投递分组的通知开关、胶囊式频率选择与静默时段提示',
      en: 'Grouped notification switches, a pill-style cadence selector and a quiet-hours notice',
    },
    category: 'app-shell',
    tags: ['settings', 'notifications', 'forms'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: NotificationGroups,
  },
  {
    id: 'shell2-quick-switcher',
    name: { zh: '命令面板切换器', en: 'Command Quick Switcher' },
    description: {
      zh: '带键盘上下导航、分组结果、快捷键提示与执行中状态的命令面板',
      en: 'A command palette with arrow-key navigation, grouped results, shortcuts and run state',
    },
    category: 'app-shell',
    tags: ['navigation', 'search', 'keyboard'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: QuickSwitcher,
  },
  {
    id: 'shell2-onboarding-progress',
    name: { zh: '上手进度', en: 'Onboarding Progress' },
    description: {
      zh: '带进度环、剩余时间估算、解锁奖励与可勾选任务列表的上手外壳',
      en: 'An onboarding shell with a progress ring, remaining-time estimate, unlock reward and tasks',
    },
    category: 'app-shell',
    tags: ['onboarding', 'progress', 'checklist'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: OnboardingProgress,
  },
  {
    id: 'shell2-audit-log',
    name: { zh: '审计日志', en: 'Audit Log' },
    description: {
      zh: '可按范围筛选、可展开明细的审计日志，含等级标记与严重事件清理',
      en: 'A scope-filtered audit log with expandable detail rows, level badges and a purge action',
    },
    category: 'app-shell',
    tags: ['table', 'admin', 'security'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: AuditLog,
  },
  {
    id: 'shell2-user-detail',
    name: { zh: '用户详情页', en: 'User Detail Shell' },
    description: {
      zh: '成员详情外壳，含停用开关、复制邮箱与活动/评审/会话三组标签内容',
      en: 'A member detail shell with suspend toggle, copy-email and activity, review and session tabs',
    },
    category: 'app-shell',
    tags: ['profile', 'tabs', 'team'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: UserDetail,
  },
  {
    id: 'shell2-document-library',
    name: { zh: '文档库', en: 'Document Library' },
    description: {
      zh: '按类型筛选的文档库，支持共享开关、列表/网格切换与选中详情条',
      en: 'A typed document library with a shared toggle, list or grid layout and a selection bar',
    },
    category: 'app-shell',
    tags: ['data-view', 'filter', 'content'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: DocumentLibrary,
  },
  {
    id: 'shell2-app-switcher',
    name: { zh: '应用工作区切换器', en: 'App Switcher' },
    description: {
      zh: '工作区网格切换器，含搜索、行密度开关、当前标记与角色权限说明',
      en: 'A workspace grid with search, a row density switch, current marker and role context',
    },
    category: 'app-shell',
    tags: ['navigation', 'workspace', 'grid'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: AppSwitcher,
  },
]

export default entries