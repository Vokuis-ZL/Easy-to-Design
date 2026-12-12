import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent, ReactElement, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BellOff,
  Calendar,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Code,
  CreditCard,
  Download,
  ExternalLink,
  Folder,
  Gauge,
  Globe,
  Inbox,
  Key,
  LayoutDashboard,
  List,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  Rows3,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Table2,
  Trash,
  TrendingDown,
  TrendingUp,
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
  Skeleton,
  Spinner,
  Switch,
  Toggle,
} from '@/components/ui/primitives'
import { Checkbox, Field, Input, Label, RadioGroup, RadioItem, Select, Slider, SwitchField, Textarea } from '@/components/ui/inputs'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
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
import type { Column } from '@/components/ui/data'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DataTable,
  EmptyState,
  Pagination,
  ScrollArea,
  Steps,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Timeline,
} from '@/components/ui/data'

interface NavEntry {
  icon: LucideIcon
  label: string
  count?: number
}

function ShellNav({
  items,
  value,
  onChange,
  footer,
}: {
  items: NavEntry[]
  value: string
  onChange: (value: string) => void
  footer?: ReactNode
}): ReactElement {
  return (
    <aside className="flex w-full shrink-0 flex-col gap-2 sm:w-44">
      <nav className="no-scrollbar flex gap-1 overflow-x-auto pb-0.5 sm:w-full sm:flex-col sm:gap-0.5 sm:overflow-x-visible">
        {items.map((item) => {
          const active = item.label === value
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onChange(item.label)}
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

function ShellTopBar({
  title,
  subtitle,
  search,
  actions,
}: {
  title: string
  subtitle: string
  search: string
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
      <div className="relative ml-auto w-full max-w-56 sm:w-52">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
          aria-hidden
        />
        <Input placeholder={search} className="h-8 pl-8 text-[13px]" />
      </div>
      <div className="flex items-center gap-1.5">
        {actions}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label="Notifications">
              <Bell className="size-4" aria-hidden />
            </Button>
          </TooltipTrigger>
          <TooltipContent>3 unread notifications</TooltipContent>
        </Tooltip>
        <Avatar fallback="NR" size={26} />
      </div>
    </div>
  )
}

function MiniBars({ bars, tone }: { bars: number[]; tone: 'primary' | 'accent' | 'success' }): ReactElement {
  const fills = {
    primary: 'bg-primary/25 last:bg-primary',
    accent: 'bg-accent/25 last:bg-accent',
    success: 'bg-success/25 last:bg-success',
  }
  return (
    <div className="flex h-8 items-end gap-1" aria-hidden>
      {bars.map((height, index) => (
        <span
          key={`${height}-${index}`}
          className={cn('flex-1 rounded-xs transition-[height] duration-300', fills[tone])}
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  )
}

type DashStatus = 'Paid' | 'Pending' | 'Failed' | 'Refunded' | 'Active' | 'Invited' | 'Revoked'

interface DashRow {
  id: string
  name: string
  meta: string
  reference: string
  amount: string
  status: DashStatus
  date: string
}

interface DashScope {
  id: string
  heading: string
  hint: string
  stats: { label: string; value: string; delta: string; up: boolean; bars: number[] }[]
  rows: DashRow[]
}

const DASH_SCOPES: DashScope[] = [
  {
    id: 'Overview',
    heading: 'Revenue this quarter',
    hint: 'Fourteen invoices settled in the last 30 days.',
    stats: [
      { label: 'Net revenue', value: '$412,908', delta: '+12.4%', up: true, bars: [42, 55, 48, 71, 64, 82, 96] },
      { label: 'Active seats', value: '1,284', delta: '+3.1%', up: true, bars: [58, 60, 63, 61, 70, 74, 79] },
      { label: 'Churn', value: '1.8%', delta: '+0.4%', up: false, bars: [30, 34, 28, 40, 36, 52, 48] },
      { label: 'Trial conversion', value: '34.2%', delta: '+5.6%', up: true, bars: [22, 34, 40, 46, 52, 66, 88] },
    ],
    rows: [
      { id: 'in-1041', name: 'Northwind Labs', meta: 'nadia@northwind.dev', reference: 'INV-1041', amount: '$4,200', status: 'Paid', date: '12 Mar' },
      { id: 'in-1040', name: 'Halcyon Studio', meta: 'billing@halcyon.studio', reference: 'INV-1040', amount: '$1,150', status: 'Pending', date: '11 Mar' },
      { id: 'in-1039', name: 'Meridian Group', meta: 'ap@meridian.group', reference: 'INV-1039', amount: '$12,880', status: 'Paid', date: '09 Mar' },
      { id: 'in-1038', name: 'Kestrel Co-op', meta: 'finance@kestrel.coop', reference: 'INV-1038', amount: '$640', status: 'Refunded', date: '07 Mar' },
    ],
  },
  {
    id: 'Orders',
    heading: 'Orders in flight',
    hint: 'Every order routes through fulfilment before invoicing.',
    stats: [
      { label: 'Open orders', value: '318', delta: '+8.2%', up: true, bars: [40, 44, 52, 48, 60, 68, 74] },
      { label: 'Avg. basket', value: '$186', delta: '+2.7%', up: true, bars: [48, 50, 47, 55, 58, 62, 66] },
      { label: 'Refunds', value: '2.1%', delta: '-0.3%', up: true, bars: [56, 48, 44, 40, 38, 32, 28] },
      { label: 'Backorders', value: '17', delta: '+6', up: false, bars: [18, 24, 22, 30, 34, 40, 46] },
    ],
    rows: [
      { id: 'ord-8821', name: 'Meridian Group', meta: 'ap@meridian.group', reference: 'PO-4482', amount: '420 units', status: 'Pending', date: '12 Mar' },
      { id: 'ord-8820', name: 'Vela Systems', meta: 'ops@vela.systems', reference: 'PO-4479', amount: '120 units', status: 'Paid', date: '11 Mar' },
      { id: 'ord-8819', name: 'Pinewood Retail', meta: 'buy@pinewood.co', reference: 'PO-4471', amount: '860 units', status: 'Failed', date: '10 Mar' },
      { id: 'ord-8818', name: 'Cinder Press', meta: 'hi@cinder.press', reference: 'PO-4468', amount: '45 units', status: 'Paid', date: '09 Mar' },
    ],
  },
  {
    id: 'Customers',
    heading: 'Accounts needing attention',
    hint: 'Low usage or a failed card in the last two billing cycles.',
    stats: [
      { label: 'At risk', value: '46', delta: '+9', up: false, bars: [20, 26, 24, 34, 30, 42, 38] },
      { label: 'Expansion', value: '128', delta: '+14%', up: true, bars: [36, 42, 50, 48, 62, 70, 84] },
      { label: 'Support load', value: '19', delta: '-4', up: true, bars: [62, 54, 48, 44, 38, 34, 30] },
      { label: 'NPS', value: '61', delta: '+3', up: true, bars: [48, 52, 50, 58, 62, 66, 72] },
    ],
    rows: [
      { id: 'cu-221', name: 'Cinder Press', meta: 'Owner since 2023', reference: 'hi@cinder.press', amount: '4 seats', status: 'Refunded', date: '08 Mar' },
      { id: 'cu-220', name: 'Kestrel Co-op', meta: 'Owner since 2022', reference: 'finance@kestrel.coop', amount: '9 seats', status: 'Failed', date: '07 Mar' },
      { id: 'cu-219', name: 'Lumen Health', meta: 'Owner since 2024', reference: 'it@lumen.health', amount: '2 seats', status: 'Pending', date: '06 Mar' },
      { id: 'cu-218', name: 'Orbital Transit', meta: 'Owner since 2021', reference: 'admin@orbital.transit', amount: '31 seats', status: 'Paid', date: '05 Mar' },
    ],
  },
  {
    id: 'Payouts',
    heading: 'Payouts to your bank',
    hint: 'Stripe Express settles every Tuesday and Friday.',
    stats: [
      { label: 'Next payout', value: '$18,420', delta: 'in 2 days', up: true, bars: [30, 42, 38, 52, 48, 64, 58] },
      { label: 'Paid out (30d)', value: '$126,300', delta: '+9.1%', up: true, bars: [44, 50, 46, 60, 58, 72, 68] },
      { label: 'Held', value: '$3,180', delta: '-1 held', up: true, bars: [60, 52, 44, 38, 30, 26, 22] },
      { label: 'Failed', value: '$0', delta: '0 transfers', up: true, bars: [12, 12, 10, 10, 8, 8, 6] },
    ],
    rows: [
      { id: 'po-71', name: 'Northwind Labs', meta: 'Ending 8812', reference: 'PO-1071', amount: '$18,420.00', status: 'Pending', date: '14 Mar' },
      { id: 'po-70', name: 'Northwind Labs', meta: 'Ending 8812', reference: 'PO-1070', amount: '$24,108.50', status: 'Paid', date: '11 Mar' },
      { id: 'po-69', name: 'Northwind Labs', meta: 'Ending 8812', reference: 'PO-1069', amount: '$31,640.20', status: 'Paid', date: '07 Mar' },
      { id: 'po-68', name: 'Northwind Labs', meta: 'Ending 8812', reference: 'PO-1068', amount: '$3,180.00', status: 'Failed', date: '04 Mar' },
    ],
  },
  {
    id: 'Access',
    heading: 'Access and identity',
    hint: 'SSO coverage, live sessions and recent role changes.',
    stats: [
      { label: 'Members', value: '16', delta: '+2', up: true, bars: [48, 52, 56, 60, 64, 70, 74] },
      { label: 'SSO enforced', value: '14', delta: '+1', up: true, bars: [40, 48, 52, 58, 64, 70, 78] },
      { label: 'Live sessions', value: '9', delta: '-2', up: true, bars: [72, 68, 62, 58, 52, 46, 42] },
      { label: 'Pending invites', value: '3', delta: 'expires in 5d', up: false, bars: [20, 24, 22, 28, 26, 30, 28] },
    ],
    rows: [
      { id: 'ac-1', name: 'Nadia Roussel', meta: 'nadia@northwind.dev', reference: 'Owner', amount: 'SSO enforced', status: 'Active', date: 'Just now' },
      { id: 'ac-2', name: 'Tomas Ekwueme', meta: 'tomas@northwind.dev', reference: 'Admin', amount: 'SSO enforced', status: 'Active', date: '9 min ago' },
      { id: 'ac-3', name: 'Sunil Rao', meta: 'sunil@northwind.dev', reference: 'Viewer', amount: 'Invite sent', status: 'Invited', date: 'Yesterday' },
      { id: 'ac-4', name: 'Lena Brandt', meta: 'lena@northwind.dev', reference: 'Viewer', amount: 'Token revoked', status: 'Revoked', date: '12 days ago' },
    ],
  },
]

const DASH_NAV: NavEntry[] = [
  { icon: LayoutDashboard, label: 'Overview' },
  { icon: Receipt, label: 'Orders', count: 12 },
  { icon: Users, label: 'Customers', count: 4 },
  { icon: Wallet, label: 'Payouts' },
  { icon: Key, label: 'Access' },
]

const STATUS_TONE: Record<DashStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  Paid: 'success',
  Pending: 'warning',
  Failed: 'danger',
  Refunded: 'neutral',
  Active: 'success',
  Invited: 'warning',
  Revoked: 'danger',
}

function AdminDashboard(): ReactElement {
  const [scope, setScope] = useState('Overview')
  const active = DASH_SCOPES.find((item) => item.id === scope) ?? DASH_SCOPES[0]

  const columns: Column<DashRow>[] = [
    {
      key: 'name',
      header: 'Account',
      render: (row) => (
        <span className="flex min-w-0 items-center gap-2">
          <Avatar fallback={row.name.slice(0, 2).toUpperCase()} size={24} />
          <span className="min-w-0">
            <span className="block truncate text-[13px] text-fg">{row.name}</span>
            <span className="block truncate text-[11px] text-subtle">{row.meta}</span>
          </span>
        </span>
      ),
    },
    { key: 'reference', header: 'Reference', render: (row) => <span className="font-mono text-xs text-muted">{row.reference}</span> },
    { key: 'amount', header: 'Value', align: 'right', render: (row) => <span className="font-mono text-xs text-fg">{row.amount}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={STATUS_TONE[row.status]} size="sm">
          {row.status}
        </Badge>
      ),
    },
    { key: 'date', header: 'Updated', align: 'right', render: (row) => <span className="text-xs text-subtle">{row.date}</span> },
  ]

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellTopBar
        title="Atlas Console"
        subtitle="nadia@northwind.dev · Admin"
        search="Search accounts, invoices…"
        actions={
          <Button size="sm" className="h-8">
            <Plus className="size-4" aria-hidden />
            New invoice
          </Button>
        }
      />
      <div className="flex flex-col gap-3 lg:flex-row">
        <ShellNav
          items={DASH_NAV}
          value={scope}
          onChange={setScope}
          footer={
            <Card className="hidden gap-2 p-3 sm:flex">
              <p className="text-[11px] leading-relaxed text-subtle">
                You are on the Trial plan. Two seats left before billing starts.
              </p>
              <Button size="xs" block>
                Upgrade
                <ArrowRight className="size-3.5" aria-hidden />
              </Button>
            </Card>
          }
        />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm font-semibold tracking-tight text-fg">
                {active.heading}
              </h2>
              <Badge tone="neutral" size="sm">
                Last 30 days
              </Badge>
            </div>
            <p className="text-xs text-muted">{active.hint}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {active.stats.map((stat, index) => (
              <Card key={stat.label} className="flex flex-col gap-2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="truncate text-[11px] tracking-wide text-subtle uppercase">
                    {stat.label}
                  </span>
                  <span
                    className={cn(
                      'inline-flex shrink-0 items-center gap-0.5 rounded-pill px-1.5 py-0.5 text-[10px] font-medium',
                      stat.up ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger',
                    )}
                  >
                    {stat.up ? (
                      <TrendingUp className="size-2.5" aria-hidden />
                    ) : (
                      <TrendingDown className="size-2.5" aria-hidden />
                    )}
                    {stat.delta}
                  </span>
                </div>
                <span className="font-display text-base font-semibold tracking-tight text-fg">
                  {stat.value}
                </span>
                <MiniBars
                  bars={stat.bars}
                  tone={index === 2 ? 'accent' : index === 3 ? 'success' : 'primary'}
                />
              </Card>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-medium text-fg">Recent activity</h3>
              <Button variant="link" size="xs" className="h-auto p-0">
                Export CSV
                <Download className="size-3.5" aria-hidden />
              </Button>
            </div>
            <DataTable columns={columns} rows={active.rows} />
          </div>
        </div>
      </div>
    </div>
  )
}

const SETTINGS_NAV: NavEntry[] = [
  { icon: Users, label: 'Profile' },
  { icon: Globe, label: 'Workspace' },
  { icon: Bell, label: 'Notifications' },
  { icon: Lock, label: 'Security' },
  { icon: CreditCard, label: 'Billing' },
  { icon: Code, label: 'API keys' },
]

const SETTINGS_COPY: Record<string, { title: string; hint: string }> = {
  Profile: { title: 'Profile', hint: 'How your name appears in comments and review requests.' },
  Workspace: { title: 'Workspace', hint: 'Defaults every new project inherits.' },
  Notifications: { title: 'Notifications', hint: 'Choose what reaches you, and where.' },
  Security: { title: 'Security', hint: 'Sessions, sign-in methods and recovery.' },
  Billing: { title: 'Billing', hint: 'Plan, seats and invoice history.' },
  'API keys': { title: 'API keys', hint: 'Keys only ever appear once, at creation.' },
}

function SettingsSection({
  section,
  displayName,
  onDisplayName,
  role,
  onRole,
  density,
  onDensity,
  weeklyDigest,
  onWeeklyDigest,
  twoFactor,
  onTwoFactor,
  onDirty,
  dirty,
  onDiscard,
}: {
  section: string
  displayName: string
  onDisplayName: (value: string) => void
  role: string
  onRole: (value: string) => void
  density: string
  onDensity: (value: string) => void
  weeklyDigest: boolean
  onWeeklyDigest: (value: boolean) => void
  twoFactor: boolean
  onTwoFactor: (value: boolean) => void
  onDirty: () => void
  dirty: boolean
  onDiscard: () => void
}): ReactElement {
  const copy = SETTINGS_COPY[section]
  const [branch, setBranch] = useState('motion')

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-sm font-semibold tracking-tight text-fg">{copy.title}</h2>
        <p className="text-xs text-balance text-muted">{copy.hint}</p>
      </div>
      {dirty ? (
        <Alert tone="warning" title="Unsaved changes">
          You edited this section. Save to publish, or discard to restore the last published values.
        </Alert>
      ) : null}

      {section === 'Profile' ? (
        <Card className="p-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Avatar fallback="NR" size={48} ring />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-fg">nadia@northwind.dev</p>
                <p className="truncate text-[11px] text-subtle">PNG or JPG, up to 2 MB</p>
              </div>
              <Button size="xs" variant="secondary" className="ml-auto shrink-0">
                Change
              </Button>
            </div>
            <Separator />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Display name">
                <Input
                  value={displayName}
                  onChange={(event) => {
                    onDisplayName(event.target.value)
                    onDirty()
                  }}
                />
              </Field>
              <Field label="Role">
                <Select
                  value={role}
                  onValueChange={(value) => {
                    onRole(value)
                    onDirty()
                  }}
                  options={[
                    { value: 'design', label: 'Design' },
                    { value: 'engineering', label: 'Engineering' },
                    { value: 'product', label: 'Product' },
                    { value: 'research', label: 'Research' },
                  ]}
                />
              </Field>
            </div>
            <Field label="Short bio" hint="Shown on your public profile.">
              <Textarea
                rows={3}
                defaultValue="Design systems lead. I care about easing curves and small details."
              />
            </Field>
            <Field label="Interface density">
              <Segmented
                size="sm"
                value={density}
                onChange={(value) => {
                  onDensity(value)
                  onDirty()
                }}
                options={[
                  { value: 'comfortable', label: 'Comfortable' },
                  { value: 'compact', label: 'Compact' },
                ]}
              />
            </Field>
          </div>
        </Card>
      ) : null}

      {section === 'Notifications' ? (
        <Card className="px-4 py-1">
          <SwitchField
            label="Weekly digest"
            description="Every Monday at 09:00 in your timezone."
            checked={weeklyDigest}
            onCheckedChange={onWeeklyDigest}
          />
          <Separator />
          <SwitchField
            label="Mentions and assignments"
            description="Only when somebody @-mentions you directly."
            checked
            onCheckedChange={() => undefined}
          />
          <Separator />
          <SwitchField
            label="Deploy results"
            description="A summary for every merge to main."
            checked={false}
            onCheckedChange={() => undefined}
          />
          <Separator />
          <SwitchField
            label="Product announcements"
            description="New recipes and preset packs. Roughly monthly."
            checked={false}
            onCheckedChange={() => undefined}
          />
          <div className="py-3">
            <Collapsible>
              <CollapsibleTrigger className="flex items-center gap-1.5 text-[13px] font-medium text-fg">
                <ChevronDown className="size-3.5 text-subtle" aria-hidden />
                Advanced delivery options
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-2">
                <Label className="text-subtle">Quiet hours</Label>
                <p className="mt-1 text-xs text-muted">
                  Nothing but security alerts are delivered between 20:00 and 08:00 CET.
                </p>
              </CollapsibleContent>
            </Collapsible>
          </div>
        </Card>
      ) : null}

      {section === 'Security' ? (
        <Card className="flex flex-col gap-1 p-4">
          <SwitchField
            label="Two-factor authentication"
            description="Require a one-time code from your authenticator app."
            checked={twoFactor}
            onCheckedChange={onTwoFactor}
          />
          <Separator />
          <div className="flex flex-wrap items-center gap-3 py-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-success/15 text-success">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-fg">Recovery codes</p>
              <p className="truncate text-[11px] text-subtle">8 of 10 remaining</p>
            </div>
            <Button size="xs" variant="outline" className="ml-auto shrink-0">
              Regenerate
            </Button>
          </div>
          <Separator />
          <div className="flex flex-wrap items-center gap-3 py-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-subtle">
              <Clock className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-fg">Active sessions</p>
              <p className="truncate text-[11px] text-subtle">Chrome on macOS · current session</p>
            </div>
            <Button size="xs" variant="ghost" className="ml-auto shrink-0 text-danger">
              Sign out
            </Button>
          </div>
        </Card>
      ) : null}

      {section === 'API keys' ? (
        <Card className="p-4">
          <ul className="flex flex-col gap-3">
            {[
              { name: 'CI pipeline', scope: 'tokens:read', at: 'used 4 min ago' },
              { name: 'Local development', scope: 'tokens:write', at: 'used 2 h ago' },
            ].map((key) => (
              <li key={key.name} className="flex flex-wrap items-center gap-2">
                <Key className="size-4 shrink-0 text-subtle" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] text-fg">{key.name}</span>
                  <span className="block truncate font-mono text-[11px] text-subtle">
                    atlas_{key.scope.replace(':', '_')}···9f2c · {key.at}
                  </span>
                </span>
                <Button size="xs" variant="ghost" className="ml-auto shrink-0" aria-label={`Revoke ${key.name}`}>
                  <Trash className="size-3.5" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
          <Separator className="my-3" />
          <Button size="sm" variant="secondary">
            <Plus className="size-4" aria-hidden />
            Create key
          </Button>
        </Card>
      ) : null}

      {section === 'Workspace' ? (
        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Workspace name">
              <Input defaultValue="Northwind Design System" />
            </Field>
            <Field label="Default branch">
              <Select
                value={branch}
                onValueChange={(value) => {
                  setBranch(value)
                  onDirty()
                }}
                options={[
                  { value: 'main', label: 'main' },
                  { value: 'motion', label: 'motion' },
                  { value: 'release', label: 'release/2.4' },
                ]}
              />
            </Field>
          </div>
          <Separator className="my-3" />
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary" size="sm">
              Public tokens
            </Badge>
            <Badge tone="neutral" size="sm">
              Strict review
            </Badge>
            <Badge tone="neutral" size="sm">
              Squash merges
            </Badge>
          </div>
        </Card>
      ) : null}

      {section === 'Billing' ? (
        <Alert tone="info" title="Billing is handled in the console">
          Open the console to change plan, seats or payment method. Settings here only mirrors the
          current state.
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-[11px] text-subtle">Autosave is off for this section.</span>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={onDiscard} disabled={!dirty}>
            Discard
          </Button>
          <Button size="sm" disabled={!dirty}>
            Save changes
          </Button>
        </div>
      </div>

      <Dialog modal={false}>
        <DialogTrigger asChild>
          <Button size="sm" variant="ghost" className="self-start text-danger">
            <Trash className="size-4" aria-hidden />
            Delete this workspace
          </Button>
        </DialogTrigger>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold text-fg">
              Delete this workspace?
            </DialogTitle>
            <DialogDescription>
              {copy.title} settings, shared tokens and 42 archived components are removed
              immediately. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button size="sm" variant="secondary">
                Keep it
              </Button>
            </DialogClose>
            <Button size="sm" variant="danger">
              Delete workspace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SettingsPage(): ReactElement {
  const [section, setSection] = useState('Profile')
  const [displayName, setDisplayName] = useState('Nadia Roussel')
  const [role, setRole] = useState('design')
  const [density, setDensity] = useState('comfortable')
  const [weeklyDigest, setWeeklyDigest] = useState(true)
  const [twoFactor, setTwoFactor] = useState(false)
  const [dirty, setDirty] = useState(false)

  const mark = (): void => setDirty(true)

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellTopBar title="Settings" subtitle="Northwind Design System" search="Search settings…" />
      <div className="flex flex-col gap-3 lg:flex-row">
        <ShellNav
          items={SETTINGS_NAV}
          value={section}
          onChange={(value) => {
            setSection(value)
            setDirty(false)
          }}
          footer={
            <Card className="hidden gap-1.5 p-3 sm:flex">
              <p className="text-[11px] font-medium text-fg">Need a hand?</p>
              <p className="text-[11px] leading-relaxed text-subtle">
                Settings inherit from the workspace owner. Ask an owner to change locked fields.
              </p>
            </Card>
          }
        />
        <SettingsSection
          section={section}
          displayName={displayName}
          onDisplayName={setDisplayName}
          role={role}
          onRole={setRole}
          density={density}
          onDensity={setDensity}
          weeklyDigest={weeklyDigest}
          onWeeklyDigest={setWeeklyDigest}
          twoFactor={twoFactor}
          onTwoFactor={setTwoFactor}
          onDirty={mark}
          dirty={dirty}
          onDiscard={() => {
            setDisplayName('Nadia Roussel')
            setDensity('comfortable')
            setWeeklyDigest(true)
            setTwoFactor(false)
            setDirty(false)
          }}
        />
      </div>
      <span className="sr-only">Editing the {section} section</span>
    </div>
  )
}

interface MailMessage {
  id: string
  sender: string
  initials: string
  role: string
  subject: string
  snippet: string
  time: string
  unread: boolean
  starred: boolean
  body: string[]
  attachments: { name: string; size: string }[]
}

const MESSAGES: MailMessage[] = [
  {
    id: 'm-1',
    sender: 'Tomas Ekwueme',
    initials: 'TE',
    role: 'Principal Engineer · Northwind',
    subject: 'Token rename landed — one follow-up',
    snippet:
      'The oklch scale is merged. Two recipes still reference the old --atlas-accent-2 name and will warn on the next build.',
    time: '09:24',
    unread: true,
    starred: true,
    body: [
      'The oklch scale is merged as of this morning. Every semantic name survived, so nothing outside the token file should move.',
      'Two recipes still reference --atlas-accent-2, which no longer resolves. They will warn on the next build and fall back to the accent token, so nothing looks broken yet.',
      'I left the migration as a follow-up PR rather than folding it into the rename so review stays readable.',
    ],
    attachments: [
      { name: 'token-diff.pdf', size: '284 KB' },
      { name: 'follow-up.tsx', size: '3 KB' },
    ],
  },
  {
    id: 'm-2',
    sender: 'Iris Vandenberg',
    initials: 'IV',
    role: 'Motion Lead · Northwind',
    subject: 'Easing scale review notes',
    snippet:
      'Six curves is one too many. I would keep the four that read as intentional and fold the rest into emphasis.',
    time: '08:41',
    unread: true,
    starred: false,
    body: [
      'Six curves is one too many for a product this size. Anything a user cannot describe after a glance is not carrying meaning.',
      'I would keep enter, exit, emphasis and continuous, then map the other two onto emphasis so nothing breaks.',
      'Numbers and a short rationale are in the deck if you want to push back in review.',
    ],
    attachments: [{ name: 'easing-scale.pdf', size: '1.2 MB' }],
  },
  {
    id: 'm-3',
    sender: 'Sunil Rao',
    initials: 'SR',
    role: 'Research Lead · Northwind',
    subject: 'Session replay findings, week 11',
    snippet:
      'People pause on the pricing table for 19 seconds on average. The yearly toggle is the most re-read control on the page.',
    time: 'Yesterday',
    unread: false,
    starred: true,
    body: [
      'Across 240 replays the pricing table is the single longest pause on the marketing site, at 19 seconds on average.',
      'The yearly toggle is the most re-read control, which suggests the saving is not obvious enough at a glance.',
      'I would test moving the saving into the price rather than the toggle label.',
    ],
    attachments: [],
  },
  {
    id: 'm-4',
    sender: 'Kofi Mensah',
    initials: 'KM',
    role: 'Product Designer · Northwind',
    subject: 'Draft: onboarding checklist empty state',
    snippet: 'Wrote three options. The second one avoids a bare list and shows what completing it unlocks.',
    time: 'Yesterday',
    unread: false,
    starred: false,
    body: [
      'Three options for the onboarding checklist when nothing is done yet. The second avoids a bare list and shows what completing it unlocks.',
      'Happy to be wrong — the empty list is honest and fast.',
    ],
    attachments: [{ name: 'empty-states.fig', size: '4.8 MB' }],
  },
]

const MAIL_FOLDERS: NavEntry[] = [
  { icon: Inbox, label: 'All mail', count: 128 },
  { icon: Mail, label: 'Unread', count: 2 },
  { icon: Star, label: 'Starred', count: 2 },
  { icon: Clock, label: 'Snoozed', count: 1 },
  { icon: Send, label: 'Sent', count: 41 },
  { icon: Pencil, label: 'Drafts', count: 3 },
]

function InboxApp(): ReactElement {
  const [folder, setFolder] = useState('All mail')
  const [selectedId, setSelectedId] = useState('m-1')
  const [readIds, setReadIds] = useState<string[]>([])
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [reply, setReply] = useState('')
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const openMessage = (id: string): void => {
    setPendingId(id)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setPendingId(null)
      setSelectedId(id)
      setReadIds((previous) => (previous.includes(id) ? previous : [...previous, id]))
    }, 340)
  }

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return MESSAGES.filter((message) => {
      if (folder === 'Unread' && (readIds.includes(message.id) || !message.unread)) return false
      if (folder === 'Starred' && !message.starred) return false
      if (folder === 'Drafts' || folder === 'Sent' || folder === 'Snoozed') return false
      if (needle.length === 0) return true
      return `${message.sender} ${message.subject} ${message.snippet}`.toLowerCase().includes(needle)
    })
  }, [folder, query, readIds])

  const selected = MESSAGES.find((message) => message.id === selectedId) ?? MESSAGES[0]
  const isUnread = selected.unread && !readIds.includes(selected.id)

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellTopBar title="Inbox" subtitle="nadia@northwind.dev" search="Search mail…" />
      <div className="flex flex-col gap-3 lg:flex-row">
        <ShellNav
          items={MAIL_FOLDERS.map((entry) =>
            entry.label === 'Unread'
              ? { ...entry, count: MESSAGES.filter((m) => m.unread && !readIds.includes(m.id)).length }
              : entry,
          )}
          value={folder}
          onChange={setFolder}
          footer={
            <Button size="sm" block className="hidden sm:flex">
              <Pencil className="size-4" aria-hidden />
              Compose
            </Button>
          }
        />
        <div className="flex w-full flex-col gap-3 lg:flex-row">
          <Card className="flex w-full shrink-0 flex-col overflow-hidden lg:w-64">
            <div className="border-b border-line p-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
                  aria-hidden
                />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Filter messages"
                  className="h-8 pl-8 text-[13px]"
                />
              </div>
            </div>
            <ScrollArea className="h-72 lg:h-[22rem]">
              {visible.length === 0 ? (
                <EmptyState
                  className="py-10"
                  icon={<Inbox className="size-5" aria-hidden />}
                  title={`Nothing in ${folder.toLowerCase()}`}
                  description="Try another folder, or clear the filter above."
                />
              ) : (
                <ul className="flex flex-col">
                  {visible.map((message) => {
                  const unread = message.unread && !readIds.includes(message.id)
                  return (
                    <li key={message.id}>
                      <HoverCard>
                        <HoverCardTrigger asChild>
                          <button
                            type="button"
                            onClick={() => openMessage(message.id)}
                            className={cn(
                              'flex w-full flex-col gap-1 border-b border-line px-3 py-2.5 text-left transition-colors',
                              message.id === selectedId ? 'bg-primary-soft/60' : 'hover:bg-surface-2/60',
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <Avatar fallback={message.initials} size={22} />
                              <span className="min-w-0 flex-1 truncate text-[13px] text-fg">
                                {message.sender}
                              </span>
                              {message.starred ? (
                                <Star className="size-3 shrink-0 fill-warning text-warning" aria-hidden />
                              ) : null}
                              <span className="shrink-0 text-[10px] text-subtle">{message.time}</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              {unread ? (
                                <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                              ) : (
                                <span className="size-1.5 shrink-0" aria-hidden />
                              )}
                              <span
                                className={cn(
                                  'min-w-0 flex-1 truncate text-[12px]',
                                  unread ? 'font-medium text-fg' : 'text-muted',
                                )}
                              >
                                {message.subject}
                              </span>
                            </span>
                            <span className="line-clamp-2 text-[11px] leading-snug text-subtle">
                              {message.snippet}
                            </span>
                          </button>
                        </HoverCardTrigger>
                        <HoverCardContent>
                          <p className="font-display text-[13px] font-semibold text-fg">{message.sender}</p>
                          <p className="mt-0.5 text-xs text-subtle">{message.role}</p>
                          <p className="mt-2 text-xs text-muted">
                            Usually replies within a few hours on Tuesdays.
                          </p>
                        </HoverCardContent>
                      </HoverCard>
                    </li>
                  )
                  })}
                </ul>
              )}
            </ScrollArea>
          </Card>
          <Card className="flex min-w-0 flex-1 flex-col overflow-hidden">
            {pendingId !== null ? (
              <div className="flex flex-1 flex-col gap-3 p-4">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start gap-2 border-b border-line p-3">
                  <Avatar fallback={selected.initials} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-fg">
                      {selected.sender}
                      {isUnread ? <Badge tone="primary" size="sm" className="ml-2">New</Badge> : null}
                    </p>
                    <p className="truncate text-[11px] text-subtle">{selected.role}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button size="icon-sm" variant="ghost" aria-label="Archive">
                          <Folder className="size-4" aria-hidden />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Archive</TooltipContent>
                    </Tooltip>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon-sm" variant="ghost" aria-label="More">
                          <span className="font-mono text-sm leading-none">···</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Message</DropdownMenuLabel>
                        <DropdownMenuItem>Mark as unread</DropdownMenuItem>
                        <DropdownMenuItem>Add to snooze</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem destructive>Report spam</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                <div className="flex flex-col gap-3 border-b border-line px-3 py-2.5">
                  <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
                    {selected.subject}
                  </h3>
                  {selected.attachments.length > 0 ? (
                    <ul className="flex flex-wrap gap-2">
                      {selected.attachments.map((file) => (
                        <li
                          key={file.name}
                          className="flex items-center gap-1.5 rounded-md border border-line bg-surface-2/60 px-2 py-1 text-[11px] text-muted"
                        >
                          <Paperclip className="size-3 shrink-0" aria-hidden />
                          <span className="font-mono">{file.name}</span>
                          <span className="text-subtle">{file.size}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col gap-3 p-3">
                  {selected.body.map((paragraph) => (
                    <p key={paragraph.slice(0, 24)} className="text-[13px] leading-relaxed text-muted">
                      {paragraph}
                    </p>
                  ))}
                </div>
                <div className="border-t border-line p-3">
                  <Textarea
                    rows={2}
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    placeholder={`Reply to ${selected.sender.split(' ')[0]}…`}
                  />
                  <div className="mt-2 flex items-center justify-end gap-2">
                    <span className="mr-auto inline-flex items-center gap-1.5 text-[11px] text-subtle">
                      <Lock className="size-3" aria-hidden />
                      Visible to the workspace only
                    </span>
                    <Button size="xs" variant="ghost" onClick={() => setReply('')} disabled={reply.length === 0}>
                      Discard
                    </Button>
                    <Button size="xs" disabled={reply.trim().length === 0}>
                      <Send className="size-3.5" aria-hidden />
                      Send
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

interface BoardCard {
  id: string
  title: string
  tag: string
  tone: 'primary' | 'accent' | 'warning' | 'success'
  owner: string
  points: number
}

interface BoardColumnState {
  id: string
  label: string
  cards: BoardCard[]
}

const BOARD_TONE: Record<BoardCard['tone'], 'primary' | 'accent' | 'warning' | 'success'> = {
  primary: 'primary',
  accent: 'accent',
  warning: 'warning',
  success: 'success',
}

const BOARD_NAV: NavEntry[] = [
  { icon: LayoutDashboard, label: 'Board' },
  { icon: List, label: 'Backlog', count: 14 },
  { icon: Calendar, label: 'Sprint 24' },
]

const BOARD_VIEWS: Record<string, { heading: string; hint: string }> = {
  Board: {
    heading: 'Sprint 24 board',
    hint: 'Drag is emulated — use the card menu to move work between columns',
  },
  Backlog: {
    heading: 'Backlog',
    hint: 'Not yet pulled into a sprint · 14 unscheduled items',
  },
  'Sprint 24': {
    heading: 'Sprint 24',
    hint: 'Six days left · 26 points committed, 18 done',
  },
}

const INITIAL_BOARD: BoardColumnState[] = [
  {
    id: 'backlog',
    label: 'Backlog',
    cards: [
      { id: 'c-1', title: 'Audit focus rings on dark surfaces', tag: 'a11y', tone: 'warning', owner: 'KM', points: 3 },
      { id: 'c-2', title: 'Export presets as JSON', tag: 'tokens', tone: 'primary', owner: 'TE', points: 5 },
    ],
  },
  {
    id: 'progress',
    label: 'In progress',
    cards: [
      { id: 'c-3', title: 'Timeline scrubber for keyframes', tag: 'motion', tone: 'primary', owner: 'IV', points: 8 },
      { id: 'c-4', title: 'Rewrite the reduced-motion path', tag: 'motion', tone: 'accent', owner: 'SR', points: 5 },
    ],
  },
  {
    id: 'review',
    label: 'In review',
    cards: [{ id: 'c-5', title: 'Replace the last hardcoded hex values', tag: 'tokens', tone: 'success', owner: 'LB', points: 2 }],
  },
  { id: 'done', label: 'Done', cards: [{ id: 'c-6', title: 'Publish easing scale v2', tag: 'motion', tone: 'success', owner: 'NR', points: 3 }] },
]

function KanbanBoard(): ReactElement {
  const [section, setSection] = useState('Board')
  const [columns, setColumns] = useState<BoardColumnState[]>(INITIAL_BOARD)
  const nextCardId = useRef(20)

  const moveCard = (cardId: string, toColumn: string): void => {
    setColumns((previous) => {
      const source = previous.find((column) => column.cards.some((card) => card.id === cardId))
      const moving = source?.cards.find((card) => card.id === cardId)
      if (!moving) return previous
      return previous.map((column) => {
        const remaining = column.cards.filter((card) => card.id !== cardId)
        return {
          ...column,
          cards: column.id === toColumn ? [...remaining, moving] : remaining,
        }
      })
    })
  }

  const addCard = (columnId: string): void => {
    const card: BoardCard = {
      id: `c-${nextCardId.current}`,
      title: 'Untitled task from the planning board',
      tag: 'triage',
      tone: 'warning',
      owner: 'NR',
      points: 2,
    }
    nextCardId.current += 1
    setColumns((previous) =>
      previous.map((column) =>
        column.id === columnId ? { ...column, cards: [...column.cards, card] } : column,
      ),
    )
  }

  const total = columns.reduce((sum, column) => sum + column.cards.length, 0)

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellTopBar
        title="Sprint 24"
        subtitle="Atlas Core · Motion"
        search="Search tasks…"
        actions={
          <Badge tone="primary" size="sm">
            {total} tasks
          </Badge>
        }
      />
      <div className="flex flex-col gap-3 lg:flex-row">
        <ShellNav items={BOARD_NAV} value={section} onChange={setSection} />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-sm font-semibold tracking-tight text-fg">
              {BOARD_VIEWS[section].heading}
            </h2>
            <span className="text-[11px] text-subtle">{BOARD_VIEWS[section].hint}</span>
            <Button size="xs" variant="secondary" className="ml-auto">
              <Plus className="size-3.5" aria-hidden />
              Add task
            </Button>
          </div>
          <div className="no-scrollbar grid auto-cols-[minmax(12.5rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-1">
            {columns.map((column) => (
              <section key={column.id} className="flex min-w-0 flex-col gap-2">
                <header className="flex items-center gap-2">
                  <h3 className="truncate text-[13px] font-medium text-fg">{column.label}</h3>
                  <Badge tone="neutral" size="sm">
                    {column.cards.length}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => addCard(column.id)}
                    className="ml-auto rounded-xs p-0.5 text-subtle transition-colors hover:text-fg"
                    aria-label={`Add a card to ${column.label}`}
                  >
                    <Plus className="size-4" aria-hidden />
                  </button>
                </header>
                <div className="flex min-h-24 flex-col gap-2 rounded-lg border border-line bg-bg-alt/60 p-2">
                  {column.cards.length === 0 ? (
                    <EmptyState
                      className="px-2 py-6"
                      icon={<Circle className="size-5" aria-hidden />}
                      title="Nothing here"
                      description="Add a card or move one in from another column."
                    />
                  ) : (
                    column.cards.map((card) => (
                      <ContextMenu>
                        <ContextMenuTrigger asChild>
                          <article className="atlas-panel group flex cursor-grab flex-col gap-2 p-2.5 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-line-strong">
                            <div className="flex items-start gap-2">
                              <h4 className="min-w-0 flex-1 text-[13px] leading-snug text-fg">{card.title}</h4>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button
                                    type="button"
                                    className="rounded-xs p-0.5 text-subtle opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                                    aria-label={`Move ${card.title}`}
                                  >
                                    <span className="font-mono text-xs leading-none">···</span>
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Move to</DropdownMenuLabel>
                                  {columns
                                    .filter((target) => target.id !== column.id)
                                    .map((target) => (
                                      <DropdownMenuItem
                                        key={target.id}
                                        onSelect={() => moveCard(card.id, target.id)}
                                      >
                                        {target.label}
                                      </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge tone={BOARD_TONE[card.tone]} size="sm">
                                {card.tag}
                              </Badge>
                              <span className="font-mono text-[10px] text-subtle">{card.points} pts</span>
                              <Avatar fallback={card.owner} size={20} className="ml-auto" />
                            </div>
                          </article>
                        </ContextMenuTrigger>
                        <ContextMenuContent>
                          <ContextMenuItem>Open in editor</ContextMenuItem>
                          <ContextMenuItem>Copy link</ContextMenuItem>
                          <ContextMenuItem destructive>Delete task</ContextMenuItem>
                        </ContextMenuContent>
                      </ContextMenu>
                    ))
                  )}
                </div>
              </section>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-subtle">
            <span className="inline-flex items-center gap-1.5">
              <Gauge className="size-3.5" aria-hidden />
              26 points committed · 18 done
            </span>
            <Progress value={69} className="h-1.5 w-40" />
          </div>
        </div>
      </div>
    </div>
  )
}

const MONTHS = [
  { id: 'mar', label: 'March 2026', firstWeekday: 0, days: 31 },
  { id: 'apr', label: 'April 2026', firstWeekday: 2, days: 30 },
  { id: 'may', label: 'May 2026', firstWeekday: 4, days: 31 },
]

type EventTone = 'primary' | 'accent' | 'success' | 'warning'

const CAL_EVENTS: Record<string, { title: string; time: string; tone: EventTone }[]> = {
  'mar-3': [{ title: 'Motion review', time: '10:00', tone: 'primary' }],
  'mar-5': [{ title: 'Design crit', time: '14:00', tone: 'accent' }],
  'mar-10': [
    { title: 'Token freeze', time: '09:30', tone: 'warning' },
    { title: '1:1 with Lena', time: '16:00', tone: 'primary' },
  ],
  'mar-12': [{ title: 'Release 2.4', time: 'All day', tone: 'success' }],
  'mar-17': [{ title: 'Accessibility audit', time: '11:00', tone: 'accent' }],
  'mar-24': [{ title: 'Community office hours', time: '15:30', tone: 'primary' }],
  'mar-31': [{ title: 'Quarterly planning', time: '09:00', tone: 'warning' }],
  'apr-2': [{ title: 'Usability sessions', time: '10:00', tone: 'accent' }],
  'apr-9': [{ title: 'Easing scale workshop', time: '13:00', tone: 'primary' }],
  'apr-21': [{ title: 'Release 2.5', time: 'All day', tone: 'success' }],
  'may-6': [{ title: 'Team offsite', time: 'All day', tone: 'warning' }],
  'may-14': [{ title: 'Docs sprint', time: '09:30', tone: 'primary' }],
  'may-27': [{ title: 'Release 2.6', time: 'All day', tone: 'success' }],
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const TONE_FILL: Record<EventTone, string> = {
  primary: 'bg-primary/20 text-primary',
  accent: 'bg-accent/20 text-accent',
  success: 'bg-success/20 text-success',
  warning: 'bg-warning/20 text-warning',
}

function CalendarMonth(): ReactElement {
  const [monthIndex, setMonthIndex] = useState(0)
  const month = MONTHS[monthIndex]
  const [selectedDay, setSelectedDay] = useState('mar-10')
  const monthEvents = useMemo(
    () => Object.entries(CAL_EVENTS).filter(([key]) => key.startsWith(`${month.id}-`)),
    [month.id],
  )

  const cells = Array.from({ length: 42 }, (_, index) => {
    const day = index - month.firstWeekday + 1
    return day >= 1 && day <= month.days ? day : 0
  })

  const selectedEvents = CAL_EVENTS[`${month.id}-${selectedDay}`] ?? []

  const goToMonth = (delta: number): void => {
    const nextIndex = (monthIndex + delta + MONTHS.length) % MONTHS.length
    const target = MONTHS[nextIndex]
    const firstEvent = Object.keys(CAL_EVENTS).find((key) => key.startsWith(`${target.id}-`))
    setMonthIndex(nextIndex)
    setSelectedDay(firstEvent ?? `${target.id}-1`)
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellTopBar
        title="Calendar"
        subtitle="Northwind Design System"
        search="Search events…"
        actions={
          <Button size="sm" className="h-8" variant="secondary">
            <Plus className="size-4" aria-hidden />
            New event
          </Button>
        }
      />
      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="icon-sm"
              variant="outline"
              onClick={() => goToMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </Button>
            <h2 className="font-display text-sm font-semibold tracking-tight text-fg">{month.label}</h2>
            <Button
              size="icon-sm"
              variant="outline"
              onClick={() => goToMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight className="size-4" aria-hidden />
            </Button>
            <Button
              size="xs"
              variant="ghost"
              className="ml-auto"
              onClick={() => {
                setMonthIndex(0)
                setSelectedDay('mar-10')
              }}
            >
              Today
            </Button>
          </div>
          <Card className="overflow-hidden">
            <div className="grid grid-cols-7 border-b border-line bg-surface-2/50">
              {WEEKDAYS.map((day) => (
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
                const key = day === 0 ? `blank-${index}` : `${month.id}-${day}`
                const events = day === 0 ? [] : (CAL_EVENTS[key] ?? [])
                const active = day !== 0 && selectedDay === key
                const today = key === 'mar-10'
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={day === 0}
                    onClick={() => setSelectedDay(key)}
                    className={cn(
                      'flex aspect-square min-h-12 flex-col items-start gap-0.5 border-r border-b border-line p-1 text-left transition-colors',
                      index % 7 === 6 && 'border-r-0',
                      day === 0 && 'bg-bg-alt/40',
                      day !== 0 && 'hover:bg-surface-2/60',
                      active && 'bg-primary-soft/50',
                    )}
                  >
                    {day === 0 ? null : (
                      <>
                        <span
                          className={cn(
                            'flex size-4 items-center justify-center rounded-full text-[10px]',
                            today ? 'bg-primary font-semibold text-primary-fg' : 'text-muted',
                          )}
                        >
                          {day}
                        </span>
                        {events.slice(0, 2).map((event) => (
                          <span
                            key={event.title}
                            className={cn(
                              'block w-full truncate rounded-xs px-1 text-[9px] leading-4',
                              TONE_FILL[event.tone],
                            )}
                          >
                            {event.title}
                          </span>
                        ))}
                        {events.length > 2 ? (
                          <span className="text-[9px] text-subtle">+{events.length - 2} more</span>
                        ) : null}
                      </>
                    )}
                  </button>
                )
              })}
            </div>
          </Card>
        </div>
        <Card className="flex w-full shrink-0 flex-col gap-2 p-3 lg:w-56">
          <h3 className="flex items-center gap-1.5 text-[13px] font-medium text-fg">
            <CalendarClock className="size-4 text-subtle" aria-hidden />
            {month.label}
          </h3>
          <Separator />
          {selectedEvents.length === 0 ? (
            <EmptyState
              className="px-2 py-6"
              icon={<Calendar className="size-5" aria-hidden />}
              title="Nothing scheduled"
              description="Pick a highlighted day or create an event."
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {selectedEvents.map((event) => (
                <li key={event.title} className="flex flex-col gap-1">
                  <span className={cn('w-fit rounded-pill px-1.5 py-0.5 text-[10px]', TONE_FILL[event.tone])}>
                    {event.time}
                  </span>
                  <span className="text-[13px] leading-snug text-fg">{event.title}</span>
                </li>
              ))}
            </ul>
          )}
          <Separator />
          <div className="flex flex-col gap-1.5">
            <p className="text-[11px] tracking-wide text-subtle uppercase">This month</p>
            <p className="text-[13px] text-fg">{monthEvents.length} events scheduled</p>
            <p className="text-[11px] text-subtle">4 focus blocks · 11 h 30 m</p>
          </div>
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
  starred: boolean
  tags: string[]
}

const PROJECTS: Project[] = [
  { id: 'p-1', name: 'Checkout redesign', client: 'Meridian Group', initials: 'MG', status: 'On track', progress: 68, due: '28 Mar', starred: true, tags: ['product', 'q2'] },
  { id: 'p-2', name: 'Design token migration', client: 'Northwind Labs', initials: 'NL', status: 'At risk', progress: 42, due: '04 Apr', starred: true, tags: ['system'] },
  { id: 'p-3', name: 'Onboarding checklist', client: 'Vela Systems', initials: 'VS', status: 'On track', progress: 81, due: '21 Mar', starred: false, tags: ['growth'] },
  { id: 'p-4', name: 'Billing invoices v2', client: 'Halcyon Studio', initials: 'HS', status: 'Blocked', progress: 24, due: '11 Apr', starred: false, tags: ['commerce'] },
  { id: 'p-5', name: 'Mobile nav audit', client: 'Pinewood Retail', initials: 'PR', status: 'Shipped', progress: 100, due: '06 Mar', starred: false, tags: ['a11y'] },
]

const STATUS_BADGE: Record<Project['status'], 'success' | 'warning' | 'danger' | 'neutral'> = {
  'On track': 'success',
  'At risk': 'warning',
  Blocked: 'danger',
  Shipped: 'neutral',
}

function ProjectList(): ReactElement {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [view, setView] = useState<'cards' | 'table'>('cards')
  const [starredOnly, setStarredOnly] = useState(false)
  const [minProgress, setMinProgress] = useState([0])

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const floor = minProgress[0] ?? 0
    return PROJECTS.filter((project) => {
      if (status !== 'all' && project.status !== status) return false
      if (starredOnly && !project.starred) return false
      if (project.progress < floor) return false
      if (needle.length === 0) return true
      return `${project.name} ${project.client}`.toLowerCase().includes(needle)
    })
  }, [query, status, starredOnly, minProgress])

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
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={STATUS_BADGE[row.status]} size="sm">
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (row) => (
        <span className="flex items-center gap-2">
          <Progress value={row.progress} className="h-1.5 w-20" />
          <span className="font-mono text-[11px] text-subtle">{row.progress}%</span>
        </span>
      ),
    },
    { key: 'due', header: 'Due', align: 'right', render: (row) => <span className="text-xs text-subtle">{row.due}</span> },
  ]

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellTopBar title="Projects" subtitle="Atlas Studio · 5 projects" search="Search projects…" />
      <Card className="flex flex-wrap items-center gap-2 p-2.5">
        <div className="relative min-w-40 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by project or client"
            className="h-8 pl-8 text-[13px]"
          />
        </div>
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
        <Toggle
          pressed={starredOnly}
          onPressedChange={setStarredOnly}
          tone="accent"
          aria-label="Show starred only"
        />
        <Popover modal={false}>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline">
              <Gauge className="size-4" aria-hidden />
              Progress
              <span className="font-mono text-[11px] text-subtle">≥{minProgress[0] ?? 0}%</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64">
            <p className="text-[13px] font-medium text-fg">Minimum progress</p>
            <p className="mt-0.5 text-xs text-subtle">Hide anything that has barely started.</p>
            <Slider
              className="mt-3"
              min={0}
              max={100}
              step={5}
              value={minProgress}
              onValueChange={setMinProgress}
            />
            <div className="mt-2 flex items-center justify-between text-[11px] text-subtle">
              <span>0%</span>
              <span className="font-mono text-fg">{minProgress[0] ?? 0}%</span>
              <span>100%</span>
            </div>
          </PopoverContent>
        </Popover>
        <Segmented<'cards' | 'table'>
          size="sm"
          value={view}
          onChange={setView}
          options={[
            { value: 'cards', label: <Rows3 className="size-3.5" aria-hidden /> },
            { value: 'table', label: <Table2 className="size-3.5" aria-hidden /> },
          ]}
        />
        <Sheet modal={false}>
          <SheetTrigger asChild>
            <Button size="sm" variant="outline" className="sm:hidden">
              Filters
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle className="font-display text-sm font-semibold text-fg">Filters</SheetTitle>
            </SheetHeader>
            <SheetBody className="flex flex-col gap-3">
              <Label>Status</Label>
              <Select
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
              <Label>Starred only</Label>
              <Switch checked={starredOnly} onCheckedChange={setStarredOnly} tone="accent" />
            </SheetBody>
            <SheetFooter>
              <Button size="sm" block onClick={() => setStatus('all')}>
                Reset filters
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </Card>
      <p className="text-[11px] text-subtle">
        {rows.length} of {PROJECTS.length} projects
      </p>
      {view === 'cards' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((project) => (
            <ContextMenu key={project.id}>
              <ContextMenuTrigger asChild>
                <Card interactive className="flex flex-col gap-3 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <Avatar fallback={project.initials} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-fg">{project.name}</p>
                      <p className="truncate text-[11px] text-subtle">{project.client}</p>
                    </div>
                    {project.starred ? (
                      <Star className="size-3.5 shrink-0 fill-warning text-warning" aria-hidden />
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={STATUS_BADGE[project.status]} size="sm">
                        {project.status}
                      </Badge>
                      <span className="font-mono text-[11px] text-subtle">Due {project.due}</span>
                    </div>
                    <Progress
                      value={project.progress}
                      tone={project.status === 'Blocked' ? 'danger' : project.status === 'At risk' ? 'warning' : 'primary'}
                    />
                  </div>
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    {project.tags.map((tag) => (
                      <Badge key={tag} tone="neutral" size="sm">
                        {tag}
                      </Badge>
                    ))}
                    <Button size="xs" variant="ghost" className="ml-auto h-6 px-1.5">
                      Open
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </Button>
                  </div>
                </Card>
              </ContextMenuTrigger>
              <ContextMenuContent>
                <ContextMenuItem>Open project</ContextMenuItem>
                <ContextMenuItem>Duplicate</ContextMenuItem>
                <ContextMenuItem>Move to archive</ContextMenuItem>
                <ContextMenuItem destructive>Delete project</ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          ))}
        </div>
      ) : (
        <DataTable columns={columns} rows={rows} />
      )}
    </div>
  )
}

function ProfilePage(): ReactElement {
  const [following, setFollowing] = useState(true)
  const [strength, setStrength] = useState(72)

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellTopBar title="Profile" subtitle="@nadia" search="Search people…" />
      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Avatar fallback="NR" size={64} ring className="shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-semibold tracking-tight text-fg">Nadia Roussel</h2>
              <Badge tone="primary" size="sm">
                Design systems
              </Badge>
            </div>
            <p className="max-w-lg text-[13px] leading-relaxed text-balance text-muted">
              I keep the Northwind design system honest. Currently rewriting the reduced-motion path
              and arguing, politely, about a 220ms transition.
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
              onClick={() => {
                setFollowing((value) => !value)
                setStrength((value) => (following ? Math.max(20, value - 8) : Math.min(100, value + 8)))
              }}
            >
              {following ? 'Following' : 'Follow'}
            </Button>
            <Button size="sm" variant="outline">
              <Pencil className="size-4" aria-hidden />
              Edit
            </Button>
          </div>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Components shipped', value: '214' },
            { label: 'Recipes authored', value: '38' },
            { label: 'Open reviews', value: '6' },
            { label: 'Profile strength', value: `${strength}%` },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col gap-0.5">
              <span className="font-display text-base font-semibold tracking-tight text-fg">
                {stat.value}
              </span>
              <span className="text-[11px] text-subtle">{stat.label}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-subtle">Profile strength</span>
            <span className="font-mono text-subtle">{strength}%</span>
          </div>
          <Progress value={strength} tone={strength > 80 ? 'success' : 'accent'} />
          <p className="text-[11px] text-subtle">
            Add a short bio and two recent project links to reach 100%.
          </p>
        </div>
      </Card>
      <Tabs defaultValue="overview">
        <TabsList className="max-w-full flex-wrap justify-start rounded-none border-0 border-b border-line bg-transparent p-0 pb-px">
          <TabsTrigger value="overview" className="rounded-sm">
            Overview
          </TabsTrigger>
          <TabsTrigger value="activity" className="rounded-sm">
            Activity
          </TabsTrigger>
          <TabsTrigger value="work" className="rounded-sm">
            Work
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-3">
          <div className="grid gap-3 lg:grid-cols-2">
            <Card className="p-4">
              <h3 className="text-[13px] font-medium text-fg">Focus right now</h3>
              <ul className="mt-2.5 flex flex-col gap-2">
                {[
                  'Rewrite the reduced-motion path across 38 recipes',
                  'Ship easing scale v2 to the shared token file',
                  'Review the Meridian checkout migration',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[13px] text-muted">
                    <Circle className="mt-1 size-2 shrink-0 fill-line-strong text-line-strong" aria-hidden />
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-4">
              <h3 className="text-[13px] font-medium text-fg">Skills</h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {['Design systems', 'Motion', 'Accessibility', 'Tokens', 'Prototyping', 'Figma'].map(
                  (skill) => (
                    <Badge key={skill} tone="neutral" size="sm">
                      {skill}
                    </Badge>
                  ),
                )}
              </div>
              <Separator className="my-3" />
              <p className="text-[11px] text-subtle">
                Endorsed by 48 teammates · 3 endorsements this quarter
              </p>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="activity" className="mt-3">
          <Card className="p-4">
            <Timeline
              items={[
                { time: '2h ago', title: 'Merged easing scale v2', description: 'pull/482 into the motion branch' },
                { time: 'yesterday', title: 'Reviewed the token rename', description: 'Approved with one comment' },
                { time: '3 days ago', title: 'Authored 4 recipes', description: 'Pricing table, FAQ, stats band, footer' },
                { time: 'last week', title: 'Joined the accessibility guild', description: '6 members' },
              ]}
            />
          </Card>
        </TabsContent>
        <TabsContent value="work" className="mt-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {PROJECTS.slice(0, 4).map((project) => (
              <Card key={project.id} interactive className="flex items-center gap-3 p-3">
                <Avatar fallback={project.initials} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] text-fg">{project.name}</p>
                  <p className="truncate text-[11px] text-subtle">{project.client}</p>
                </div>
                <Badge tone={STATUS_BADGE[project.status]} size="sm">
                  {project.status}
                </Badge>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

interface Invoice {
  id: string
  number: string
  plan: string
  seats: number
  total: string
  status: 'Paid' | 'Due' | 'Void'
}

const INVOICES: Invoice[] = [
  { id: 'inv-1', number: 'INV-1041', plan: 'Team · annual', seats: 12, total: '$2,736.00', status: 'Paid' },
  { id: 'inv-2', number: 'INV-1028', plan: 'Team · annual', seats: 10, total: '$2,280.00', status: 'Paid' },
  { id: 'inv-3', number: 'INV-1015', plan: 'Team · annual', seats: 10, total: '$2,280.00', status: 'Paid' },
  { id: 'inv-4', number: 'INV-1002', plan: 'Starter', seats: 3, total: '$0.00', status: 'Void' },
]

const INVOICE_TONE: Record<Invoice['status'], 'success' | 'warning' | 'neutral'> = {
  Paid: 'success',
  Due: 'warning',
  Void: 'neutral',
}

function BillingPage(): ReactElement {
  const [seats, setSeats] = useState([16])
  const [annual, setAnnual] = useState(true)
  const extraSeats = Math.max(0, seats[0] - 12)
  const monthly = annual ? 19 : 24
  const seatCost = extraSeats * monthly

  const columns: Column<Invoice>[] = [
    { key: 'number', header: 'Invoice', render: (row) => <span className="font-mono text-xs text-fg">{row.number}</span> },
    { key: 'plan', header: 'Plan', render: (row) => <span className="text-[13px] text-muted">{row.plan}</span> },
    { key: 'seats', header: 'Seats', align: 'right', render: (row) => <span className="font-mono text-xs text-muted">{row.seats}</span> },
    { key: 'total', header: 'Total', align: 'right', render: (row) => <span className="font-mono text-xs text-fg">{row.total}</span> },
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
      key: 'actions',
      header: '',
      align: 'right',
      render: () => (
        <Button size="xs" variant="ghost" aria-label="Download invoice">
          <Download className="size-3.5" aria-hidden />
        </Button>
      ),
    },
  ]

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellTopBar title="Billing" subtitle="Northwind Labs" search="Search invoices…" />
      <div className="grid gap-3 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="flex flex-col gap-4 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-semibold tracking-tight text-fg">Team</h2>
                <Badge tone="success" size="sm">
                  Active
                </Badge>
              </div>
              <p className="text-xs text-muted">Renews 12 April 2026 · Visa ending 4242</p>
            </div>
            <p className="text-right">
              <span className="block font-display text-xl font-semibold tracking-tight text-fg">
                ${monthly * 12}
              </span>
              <span className="block text-[11px] text-subtle">per month, billed yearly</span>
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
            <div className="flex items-center justify-between gap-2">
              <Label>Seats after this change</Label>
              <span className="font-mono text-xs text-fg">{seats[0]}</span>
            </div>
            <Slider min={12} max={40} step={1} value={seats} onValueChange={setSeats} />
            <p className="text-[11px] text-subtle">
              {extraSeats} extra seat{extraSeats === 1 ? '' : 's'} · ${seatCost} per month, prorated
              from today
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">Confirm seats</Button>
            <Button size="sm" variant="secondary">
              Switch to {annual ? 'monthly' : 'yearly'}
            </Button>
            <label className="ml-auto flex cursor-pointer items-center gap-2 text-[11px] text-muted">
              <Switch checked={annual} onCheckedChange={setAnnual} tone="accent" />
              Bill yearly
            </label>
          </div>
        </Card>
        <div className="flex flex-col gap-3">
          <Card className="p-4">
            <h3 className="text-[13px] font-medium text-fg">Payment method</h3>
            <div className="mt-2.5 flex items-center gap-3">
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
          </Card>
          <Card className="flex flex-col gap-2.5 p-4">
            <h3 className="text-[13px] font-medium text-fg">Usage this cycle</h3>
            {[
              { label: 'Animated sessions', value: 78 },
              { label: 'Storage', value: 42 },
              { label: 'Review links', value: 91 },
            ].map((meter) => (
              <div key={meter.label} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-subtle">{meter.label}</span>
                  <span className="font-mono text-subtle">{meter.value}%</span>
                </div>
                <Progress
                  value={meter.value}
                  tone={meter.value > 85 ? 'warning' : 'primary'}
                  className="h-1.5"
                />
              </div>
            ))}
          </Card>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-medium text-fg">Invoices</h3>
          <Button variant="link" size="xs" className="h-auto p-0">
            Billing portal
            <ExternalLink className="size-3.5" aria-hidden />
          </Button>
        </div>
        <DataTable columns={columns} rows={INVOICES} />
      </div>
    </div>
  )
}

interface Member {
  id: string
  name: string
  initials: string
  email: string
  role: 'Owner' | 'Admin' | 'Editor' | 'Viewer'
  status: 'Active' | 'Invited' | 'Suspended'
  lastActive: string
}

const INITIAL_MEMBERS: Member[] = [
  { id: 'm-1', name: 'Nadia Roussel', initials: 'NR', email: 'nadia@northwind.dev', role: 'Owner', status: 'Active', lastActive: 'Just now' },
  { id: 'm-2', name: 'Tomas Ekwueme', initials: 'TE', email: 'tomas@northwind.dev', role: 'Admin', status: 'Active', lastActive: '9 min ago' },
  { id: 'm-3', name: 'Iris Vandenberg', initials: 'IV', email: 'iris@northwind.dev', role: 'Editor', status: 'Active', lastActive: '2 h ago' },
  { id: 'm-4', name: 'Kofi Mensah', initials: 'KM', email: 'kofi@northwind.dev', role: 'Editor', status: 'Active', lastActive: 'Yesterday' },
  { id: 'm-5', name: 'Sunil Rao', initials: 'SR', email: 'sunil@northwind.dev', role: 'Viewer', status: 'Invited', lastActive: '—' },
  { id: 'm-6', name: 'Lena Brandt', initials: 'LB', email: 'lena@northwind.dev', role: 'Viewer', status: 'Suspended', lastActive: '12 days ago' },
]

const ROLE_TONE: Record<Member['role'], 'primary' | 'accent' | 'neutral'> = {
  Owner: 'primary',
  Admin: 'accent',
  Editor: 'neutral',
  Viewer: 'neutral',
}

const MEMBER_TONE: Record<Member['status'], 'success' | 'warning' | 'danger'> = {
  Active: 'success',
  Invited: 'warning',
  Suspended: 'danger',
}

function TeamMembers(): ReactElement {
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS)
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [page, setPage] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<Member['role']>('Editor')

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return members.filter((member) => {
      if (role !== 'all' && member.role !== role) return false
      if (needle.length === 0) return true
      return `${member.name} ${member.email}`.toLowerCase().includes(needle)
    })
  }, [members, query, role])

  const selected = members.find((member) => member.id === selectedId)

  const addInvite = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const trimmed = inviteEmail.trim()
    if (trimmed.length === 0) return
    const name = trimmed.split('@')[0]
    const member: Member = {
      id: `m-${members.length + 1}`,
      name: name.charAt(0).toUpperCase() + name.slice(1),
      initials: name.slice(0, 2).toUpperCase(),
      email: trimmed,
      role: inviteRole,
      status: 'Invited',
      lastActive: '—',
    }
    setMembers((previous) => [member, ...previous])
    setInviteEmail('')
    setInviteOpen(false)
    setPage(0)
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
        <Badge tone={ROLE_TONE[row.role]} size="sm">
          {row.role}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={MEMBER_TONE[row.status]} size="sm">
          {row.status}
        </Badge>
      ),
    },
    { key: 'lastActive', header: 'Last active', align: 'right', render: (row) => <span className="text-xs text-subtle">{row.lastActive}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={`Actions for ${row.name}`}>
              <span className="font-mono text-sm leading-none">···</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{row.name}</DropdownMenuLabel>
            <DropdownMenuItem>Change role</DropdownMenuItem>
            <DropdownMenuItem>Copy email</DropdownMenuItem>
            <DropdownMenuItem>View activity</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              destructive
              onSelect={() => setMembers((previous) => previous.filter((item) => item.id !== row.id))}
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
      <ShellTopBar
        title="Team"
        subtitle={`${members.length} members · 12 of 16 seats used`}
        search="Search people…"
        actions={
          <Dialog modal={false} open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-8">
                <UserPlus className="size-4" aria-hidden />
                Invite
              </Button>
            </DialogTrigger>
            <DialogContent size="sm">
              <form onSubmit={addInvite}>
                <DialogHeader>
                  <DialogTitle>Invite a teammate</DialogTitle>
                  <DialogDescription>
                    They get comment access first. Promote them from the table once they accept.
                  </DialogDescription>
                </DialogHeader>
                <DialogBody className="flex flex-col gap-3">
                  <Field label="Work email">
                    <Input
                      type="email"
                      value={inviteEmail}
                      onChange={(event) => setInviteEmail(event.target.value)}
                      placeholder="name@northwind.dev"
                      required
                    />
                  </Field>
                  <Field label="Role">
                    <Select
                      value={inviteRole}
                      onValueChange={(value) => {
                        if (value === 'Admin' || value === 'Editor' || value === 'Viewer') {
                          setInviteRole(value)
                        }
                      }}
                      options={[
                        { value: 'Admin', label: 'Admin' },
                        { value: 'Editor', label: 'Editor' },
                        { value: 'Viewer', label: 'Viewer' },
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
        <div className="relative min-w-40 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(0)
            }}
            placeholder="Search by name or email"
            className="h-8 pl-8 text-[13px]"
          />
        </div>
        <Select
          className="w-36"
          size="sm"
          value={role}
          onValueChange={(value) => {
            setRole(value)
            setPage(0)
          }}
          options={[
            { value: 'all', label: 'All roles' },
            { value: 'Owner', label: 'Owner' },
            { value: 'Admin', label: 'Admin' },
            { value: 'Editor', label: 'Editor' },
            { value: 'Viewer', label: 'Viewer' },
          ]}
        />
        <Button size="sm" variant="outline">
          <Download className="size-4" aria-hidden />
          CSV
        </Button>
      </Card>
      <DataTable
        columns={columns}
        rows={filtered}
        onRowClick={(row) => setSelectedId(row.id)}
        empty="No member matches those filters."
      />
      <div className="flex flex-wrap items-center gap-3">
        <Pagination page={page} pageCount={Math.max(1, filtered.length > 5 ? 2 : 1)} onChange={setPage} />
        <span className="ml-auto text-[11px] text-subtle">{filtered.length} shown</span>
      </div>
      {selected ? (
        <Card className="flex flex-wrap items-center gap-3 p-3">
          <Avatar fallback={selected.initials} size={36} ring />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-fg">{selected.name}</p>
            <p className="truncate text-[11px] text-subtle">
              {selected.email} · last active {selected.lastActive}
            </p>
          </div>
          <Badge tone={ROLE_TONE[selected.role]} size="sm">
            {selected.role}
          </Badge>
          <Button size="xs" variant="ghost" onClick={() => setSelectedId(null)}>
            Close
          </Button>
        </Card>
      ) : null}
    </div>
  )
}

const NOTIFICATION_GROUPS = [
  {
    title: 'Activity',
    description: 'What happens inside the workspace you are part of.',
    items: [
      { id: 'n-1', label: 'Mentions and replies', copy: 'A direct @-mention, or a reply to your comment.', on: true },
      { id: 'n-2', label: 'Review requests', copy: 'Somebody asks you to approve a change.', on: true },
      { id: 'n-3', label: 'Component published', copy: 'A recipe you follow ships to the shared library.', on: false },
      { id: 'n-4', label: 'Token changes', copy: 'Any edit to the shared colour or easing scale.', on: true },
    ],
  },
  {
    title: 'Delivery',
    description: 'Where and how quickly these reach you.',
    items: [
      { id: 'n-5', label: 'Push notifications', copy: 'Only while the Atlas app is open.', on: false },
      { id: 'n-6', label: 'Email digest', copy: 'One summary instead of individual emails.', on: true },
      { id: 'n-7', label: 'Desktop notifications', copy: 'Requires the desktop app to be installed.', on: false },
    ],
  },
]

function NotificationsSettings(): ReactElement {
  const [items, setItems] = useState<Record<string, boolean>>({
    'n-1': true,
    'n-2': true,
    'n-3': false,
    'n-4': true,
    'n-5': false,
    'n-6': true,
    'n-7': false,
  })
  const [digest, setDigest] = useState('daily')
  const [quiet, setQuiet] = useState(true)
  const [testing, setTesting] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const enabledCount = Object.values(items).filter(Boolean).length

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellTopBar title="Notifications" subtitle="Per-workspace preferences" search="Search settings…" />
      <Card className="flex flex-wrap items-center gap-3 p-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
          <Bell className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-fg">{enabledCount} channels enabled</p>
          <p className="truncate text-[11px] text-subtle">Changes apply immediately to this workspace only</p>
        </div>
        <Button
          size="xs"
          variant="secondary"
          loading={testing}
          onClick={() => {
            setTesting(true)
            if (timer.current !== null) window.clearTimeout(timer.current)
            timer.current = window.setTimeout(() => setTesting(false), 900)
          }}
        >
          Send test
        </Button>
      </Card>
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="unread">
            Unread <span className="ml-1 rounded-pill bg-surface-2 px-1.5 text-[10px] text-subtle">12</span>
          </TabsTrigger>
          <TabsTrigger value="mentions">Mentions</TabsTrigger>
        </TabsList>
        <TabsContent value="all">
          <div className="flex flex-col gap-3">
            {NOTIFICATION_GROUPS.map((group) => (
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
                      checked={items[item.id]}
                      onCheckedChange={(value) => setItems((previous) => ({ ...previous, [item.id]: value }))}
                    />
                    <Separator />
                  </div>
                ))}
              </Card>
            ))}
            <Card className="flex flex-col gap-3 p-4">
              <div className="flex flex-col gap-1">
                <h3 className="text-[13px] font-medium text-fg">Digest frequency</h3>
                <p className="text-[11px] text-subtle">Applies to every channel that uses a digest.</p>
              </div>
              <RadioGroup value={digest} onValueChange={setDigest} className="grid gap-2 sm:grid-cols-4">
                <RadioItem value="live">Live</RadioItem>
                <RadioItem value="daily">Daily</RadioItem>
                <RadioItem value="weekly">Weekly</RadioItem>
                <RadioItem value="off">Off</RadioItem>
              </RadioGroup>
              <Separator />
              <SwitchField
                label="Quiet hours"
                description="Hold everything except security alerts between 20:00 and 08:00."
                checked={quiet}
                onCheckedChange={setQuiet}
              />
              {quiet ? (
                <Alert tone="info" icon={<BellOff className="size-4 shrink-0 text-info" aria-hidden />}>
                  Held notifications arrive as one summary at 08:00 local time.
                </Alert>
              ) : null}
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="unread">
          <Card>
            <EmptyState
              icon={<Bell className="size-5" aria-hidden />}
              title="12 unread notifications"
              description="Mark them all as read from the bell icon in the top bar."
              action={
                <Button size="sm" variant="secondary">
                  <Check className="size-4" aria-hidden />
                  Mark all as read
                </Button>
              }
            />
          </Card>
        </TabsContent>
        <TabsContent value="mentions">
          <Card>
            <EmptyState
              icon={<MessageSquare className="size-5" aria-hidden />}
              title="Nothing mentions you"
              description="Mentions appear here the moment somebody uses your name."
            />
          </Card>
        </TabsContent>
      </Tabs>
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

const COMMANDS: Command[] = [
  { id: 'goto-dash', label: 'Go to dashboard', hint: 'Overview of revenue and activity', group: 'Navigate', icon: LayoutDashboard, shortcut: 'G D' },
  { id: 'goto-projects', label: 'Go to projects', hint: 'Every workspace you can open', group: 'Navigate', icon: Folder, shortcut: 'G P' },
  { id: 'goto-team', label: 'Go to team', hint: 'Members, roles and pending invites', group: 'Navigate', icon: Users },
  { id: 'goto-billing', label: 'Go to billing', hint: 'Plan, seats and invoices', group: 'Navigate', icon: CreditCard },
  { id: 'new-recipe', label: 'New recipe', hint: 'Start from a blank page section', group: 'Create', icon: Plus, shortcut: 'N R' },
  { id: 'new-token', label: 'New token set', hint: 'Define a primitive layer for a theme', group: 'Create', icon: Sparkles },
  { id: 'invite', label: 'Invite teammate', hint: 'Send a role-scoped invite by email', group: 'Create', icon: UserPlus, shortcut: 'I' },
  { id: 'toggle-theme', label: 'Toggle light and dark', hint: 'Only affects this browser', group: 'Preferences', icon: Zap, shortcut: 'T' },
  { id: 'density', label: 'Interface density', hint: 'Comfortable or compact spacing', group: 'Preferences', icon: Rows3 },
  { id: 'shortcuts', label: 'Keyboard shortcuts', hint: 'Full reference for this shell', group: 'Preferences', icon: Code, shortcut: '?' },
]

function CommandSwitcher(): ReactElement {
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
    if (needle.length === 0) return COMMANDS
    return COMMANDS.filter((command) =>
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
      setActiveIndex((value) => (results.length === 0 ? 0 : (value - 1 + results.length) % results.length))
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
      <ShellTopBar title="Atlas Console" subtitle="Quick switcher" search="Type a command or a destination…" />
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
            className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-subtle"
            aria-label="Command search"
          />
          <Kbd>Esc</Kbd>
        </div>
        <ScrollArea className="h-64">
          <div className="flex flex-col gap-3 p-2">
            {groups.length === 0 ? (
              <EmptyState
                className="py-10"
                icon={<Search className="size-5" aria-hidden />}
                title="No matching command"
                description="Try a page name, an action, or a teammate."
              />
            ) : (
              groups.map(([group, commands]) => (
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
              ))
            )}
          </div>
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
      <div className="mt-3 flex flex-wrap gap-1.5">
        {['Open', 'Recent', 'Starred', 'Shared with me'].map((chip) => (
          <Badge key={chip} tone="neutral" size="md">
            {chip}
          </Badge>
        ))}
      </div>
      <span className="sr-only">Press the up and down arrows to move through results.</span>
    </div>
  )
}

const CHECKLIST = [
  { id: 'k-1', title: 'Create your workspace', copy: 'One workspace per product surface keeps tokens clean.', cta: 'Create workspace' },
  { id: 'k-2', title: 'Connect a repository', copy: 'Easy to Find reads your token file and flags drift.', cta: 'Connect repo' },
  { id: 'k-3', title: 'Invite two teammates', copy: 'Motion is reviewed by a second pair of eyes by default.', cta: 'Invite people' },
  { id: 'k-4', title: 'Publish your first recipe', copy: 'Pick a section, swap the copy, ship it behind a flag.', cta: 'Open recipe' },
  { id: 'k-5', title: 'Set a review requirement', copy: 'Motion changes need one approval before they merge.', cta: 'Set rule' },
  { id: 'k-6', title: 'Invite your design partner', copy: 'Get a second opinion on the easing scale.', cta: 'Send invite' },
]

function OnboardingChecklist(): ReactElement {
  const [done, setDone] = useState<Record<string, boolean>>({
    'k-1': true,
    'k-2': true,
    'k-3': false,
    'k-4': false,
    'k-5': true,
    'k-6': false,
  })
  const complete = CHECKLIST.filter((item) => done[item.id]).length
  const percent = Math.round((complete / CHECKLIST.length) * 100)
  const next = CHECKLIST.find((item) => !done[item.id])

  return (
    <div className="flex w-full flex-col gap-3">
      <ShellTopBar title="Get started" subtitle="Northwind Design System · 4 of 6 complete" search="Search setup steps…" />
      <div className="flex flex-col gap-3 lg:flex-row">
        <Card className="flex flex-col gap-4 p-4 lg:w-72">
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
                {complete} of {CHECKLIST.length} steps complete
              </p>
            </div>
          </div>
          <Progress value={percent} tone={percent === 100 ? 'success' : 'primary'} />
          {next ? (
            <Button size="sm" block>
              {next.cta}
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          ) : (
            <Button size="sm" block variant="secondary">
              <Check className="size-4" aria-hidden />
              Everything is done
            </Button>
          )}
          <Separator />
          <Steps steps={['Account', 'Project', 'Publish']} current={percent === 100 ? 3 : percent > 60 ? 2 : 1} />
          <Separator />
          <Card className="flex flex-col gap-2 border-dashed bg-bg-alt/60 p-3">
            <p className="text-[11px] font-medium text-fg">Unlocked at 100%</p>
            <p className="text-[11px] leading-relaxed text-subtle">
              Early access to the theme generator, Figma variables export and the community review
              channel.
            </p>
            <Badge tone={percent === 100 ? 'success' : 'neutral'} size="sm" className="w-fit">
              {percent === 100 ? 'Unlocked' : `${100 - percent}% to go`}
            </Badge>
          </Card>
        </Card>
        <Card className="flex min-w-0 flex-1 flex-col">
          <ul className="flex flex-col">
            {CHECKLIST.map((item) => {
              const checked = done[item.id]
              return (
                <li key={item.id} className="flex items-start gap-3 border-b border-line p-3 last:border-b-0">
                  <Checkbox
                    id={`shell-onboarding-${item.id}`}
                    checked={checked}
                    onCheckedChange={(value) =>
                      setDone((previous) => ({ ...previous, [item.id]: value === true }))
                    }
                    className="mt-0.5"
                  />
                  <label htmlFor={`shell-onboarding-${item.id}`} className="min-w-0 flex-1 cursor-pointer">
                    <span
                      className={cn(
                        'flex flex-wrap items-center gap-2 text-[13px] font-medium',
                        checked ? 'text-subtle line-through' : 'text-fg',
                      )}
                    >
                      {item.title}
                      {checked ? (
                        <Badge tone="success" size="sm">
                          Done
                        </Badge>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-subtle">{item.copy}</span>
                  </label>
                  {!checked ? (
                    <Button size="xs" variant="outline" className="shrink-0">
                      {item.cta}
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </Button>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </Card>
      </div>
      <Alert tone="info" icon={<Sparkles className="size-4 shrink-0 text-info" aria-hidden />}>
        Setup takes about fifteen minutes. You can revisit any step later — nothing here blocks
        writing your first recipe.
      </Alert>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'shell-admin-dashboard',
    name: { zh: '管理后台', en: 'Admin Dashboard' },
    description: {
      zh: '侧边导航、顶部搜索栏、四张指标卡与活动表格组成的完整后台外壳',
      en: 'Sidebar, top bar, four metric cards and an activity table in one admin shell',
    },
    category: 'app-shell',
    tags: ['dashboard', 'table', 'navigation'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: AdminDashboard,
  },
  {
    id: 'shell-settings-page',
    name: { zh: '设置页', en: 'Settings Page' },
    description: {
      zh: '分节导航加表单行、开关分组、危险区确认弹窗与未保存提示',
      en: 'A sectioned settings page with form rows, switch groups, a danger zone and dirty state',
    },
    category: 'app-shell',
    tags: ['settings', 'form', 'navigation'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: SettingsPage,
  },
  {
    id: 'shell-inbox',
    name: { zh: '收件箱', en: 'Inbox' },
    description: {
      zh: '文件夹列表、消息列表与阅读面板三栏结构，含骨架加载与已读状态',
      en: 'Folder rail, message list and reading pane with skeleton loading and read state',
    },
    category: 'app-shell',
    tags: ['inbox', 'list', 'workspace'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: InboxApp,
  },
  {
    id: 'shell-kanban-board',
    name: { zh: '看板', en: 'Kanban Board' },
    description: {
      zh: '可横向滚动的四列看板，卡片可通过菜单移动并新增任务',
      en: 'A four-column board that scrolls sideways, with menu-driven card moves and card creation',
    },
    category: 'app-shell',
    tags: ['kanban', 'board', 'workspace'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: KanbanBoard,
  },
  {
    id: 'shell-calendar-month',
    name: { zh: '月历视图', en: 'Calendar Month' },
    description: {
      zh: '月视图网格加事件色块，左右切换月份并在侧栏显示当日议程',
      en: 'A month grid with toned event chips, month paging and a day agenda panel',
    },
    category: 'app-shell',
    tags: ['calendar', 'data-view', 'schedule'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: CalendarMonth,
  },
  {
    id: 'shell-project-list',
    name: { zh: '项目列表', en: 'Project List' },
    description: {
      zh: '带搜索、状态筛选、收藏开关与卡片/表格切换的项目列表',
      en: 'A project list with search, status filter, starred toggle and a card/table switch',
    },
    category: 'app-shell',
    tags: ['list', 'filter', 'data-view'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: ProjectList,
  },
  {
    id: 'shell-profile-page',
    name: { zh: '个人主页', en: 'Profile Page' },
    description: {
      zh: '带头像、简介、关注按钮、四项统计与标签页内容的个人页',
      en: 'A profile header with avatar, bio, follow action, four stats and tabbed content',
    },
    category: 'app-shell',
    tags: ['profile', 'tabs', 'content'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: ProfilePage,
  },
  {
    id: 'shell-billing-page',
    name: { zh: '账单页', en: 'Billing Page' },
    description: {
      zh: '套餐卡、座位滑块、付款方式、用量条与发票表格组成的账单外壳',
      en: 'Plan card, seat slider, payment method, usage meters and an invoice table',
    },
    category: 'app-shell',
    tags: ['billing', 'table', 'data-view'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: BillingPage,
  },
  {
    id: 'shell-team-members',
    name: { zh: '成员管理', en: 'Team Members' },
    description: {
      zh: '成员表格配角色筛选、邀请弹窗、行操作菜单与选中详情条',
      en: 'A member table with role filter, invite dialog, row menus and a selection detail bar',
    },
    category: 'app-shell',
    tags: ['table', 'team', 'form'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: TeamMembers,
  },
  {
    id: 'shell-notifications',
    name: { zh: '通知设置', en: 'Notifications Settings' },
    description: {
      zh: '按分组排列的通知开关、单选频率设置与静默时段提示',
      en: 'Grouped notification switches, a radio digest cadence and a quiet-hours notice',
    },
    category: 'app-shell',
    tags: ['settings', 'notifications', 'forms'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: NotificationsSettings,
  },
  {
    id: 'shell-command-switcher',
    name: { zh: '快捷切换器', en: 'Quick Switcher' },
    description: {
      zh: '带键盘导航、分组结果、快捷键提示与执行中状态的命令面板',
      en: 'A command palette with keyboard navigation, grouped results, shortcut hints and run state',
    },
    category: 'app-shell',
    tags: ['navigation', 'search', 'keyboard'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: CommandSwitcher,
  },
  {
    id: 'shell-onboarding-checklist',
    name: { zh: '上手清单', en: 'Onboarding Checklist' },
    description: {
      zh: '带进度环、步骤条、解锁奖励与可勾选任务的上手引导外壳',
      en: 'An onboarding shell with a progress ring, step bar, unlock reward and checkable tasks',
    },
    category: 'app-shell',
    tags: ['onboarding', 'progress', 'checklist'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: OnboardingChecklist,
  },
]

export default entries