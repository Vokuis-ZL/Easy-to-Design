import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowUp,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Inbox,
  LifeBuoy,
  Megaphone,
  MessageSquare,
  Paperclip,
  Rocket,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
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
} from '@/components/ui/primitives'
import {
  Checkbox,
  Field,
  Input,
  RadioGroup,
  RadioItem,
  Rating,
  Select,
  SwitchField,
  Textarea,
} from '@/components/ui/inputs'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  TabsContent,
  TabsList,
  TabsTrigger,
  Timeline,
  type Column,
} from '@/components/ui/data'

type FbTone = 'success' | 'warning' | 'danger'

const FB_BAR: Record<FbTone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

const FB_UPTIME_DAYS: { day: string; height: number; tone: FbTone }[] = [
  { day: 'Feb 18', height: 100, tone: 'success' },
  { day: 'Feb 19', height: 96, tone: 'success' },
  { day: 'Feb 20', height: 100, tone: 'success' },
  { day: 'Feb 21', height: 84, tone: 'warning' },
  { day: 'Feb 22', height: 100, tone: 'success' },
  { day: 'Feb 23', height: 100, tone: 'success' },
  { day: 'Feb 24', height: 60, tone: 'warning' },
  { day: 'Feb 25', height: 100, tone: 'success' },
  { day: 'Feb 26', height: 100, tone: 'success' },
  { day: 'Feb 27', height: 42, tone: 'danger' },
  { day: 'Feb 28', height: 72, tone: 'warning' },
  { day: 'Mar 01', height: 100, tone: 'success' },
  { day: 'Mar 02', height: 100, tone: 'success' },
  { day: 'Mar 03', height: 68, tone: 'warning' },
  { day: 'Mar 04', height: 100, tone: 'success' },
  { day: 'Mar 05', height: 100, tone: 'success' },
  { day: 'Mar 06', height: 100, tone: 'success' },
  { day: 'Mar 07', height: 100, tone: 'success' },
  { day: 'Mar 08', height: 100, tone: 'success' },
  { day: 'Mar 09', height: 100, tone: 'success' },
  { day: 'Mar 10', height: 100, tone: 'success' },
  { day: 'Mar 11', height: 100, tone: 'success' },
  { day: 'Mar 12', height: 100, tone: 'success' },
  { day: 'Mar 13', height: 100, tone: 'success' },
  { day: 'Mar 14', height: 100, tone: 'success' },
  { day: 'Mar 15', height: 100, tone: 'success' },
  { day: 'Mar 16', height: 100, tone: 'success' },
  { day: 'Mar 17', height: 100, tone: 'success' },
]

const FB_SERVICES: { name: string; uptime: number; latency: number; tone: FbTone }[] = [
  { name: 'Edge CDN', uptime: 99.99, latency: 42, tone: 'success' },
  { name: 'Realtime Sync', uptime: 99.21, latency: 118, tone: 'warning' },
  { name: 'Media Pipeline', uptime: 100, latency: 61, tone: 'success' },
  { name: 'Identity & SSO', uptime: 99.87, latency: 88, tone: 'success' },
  { name: 'Billing', uptime: 99.94, latency: 73, tone: 'success' },
]

const FB_INCIDENTS = [
  {
    time: 'Today 09:12',
    title: 'Elevated latency on Realtime Sync',
    description: 'p99 reached 4.2s in eu-west for 38 minutes. No data loss.',
  },
  {
    time: 'Mar 03',
    title: 'Media transcode queue backlog',
    description: 'Queues drained after 1h 12m. Zero failed jobs reported.',
  },
  {
    time: 'Feb 27',
    title: 'SSO certificate rotation',
    description: 'Planned 4-minute interruption, finished inside the window.',
  },
]

type FbRange = '24h' | '7d' | '30d'

const FB_RANGES: { value: FbRange; label: string }[] = [
  { value: '24h', label: '24h' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
]

function FbStatusPage() {
  const [range, setRange] = useState<FbRange>('7d')

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="success" size="sm">
            <CheckCircle2 className="size-3" aria-hidden />
            All systems operational
          </Badge>
          <span className="font-mono text-[11px] text-subtle">refreshed 34s ago</span>
        </div>
        <CardTitle className="text-lg">Service status</CardTitle>
        <CardDescription>
          Availability measured from 41 edge points. Degraded windows stay on the chart for 30 days.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-end gap-4 rounded-md border border-line bg-bg-alt p-3.5">
          <span className="font-display text-3xl leading-none font-semibold tabular-nums text-fg">
            99.98
            <span className="text-base text-subtle">%</span>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[11px] text-subtle">
              <span>30-day rolling average</span>
              <span className="tabular-nums">SLO 99.9%</span>
            </div>
            <Progress value={99.98} tone="success" className="mt-2 h-1.5" />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">Daily uptime</p>
            <Segmented value={range} onChange={setRange} options={FB_RANGES} size="sm" />
          </div>
          <div className="flex h-14 items-end gap-[3px]">
            {FB_UPTIME_DAYS.map((day) => (
              <Tooltip key={day.day}>
                <TooltipTrigger asChild>
                  <span
                    className={cn(
                      'min-w-0 flex-1 rounded-xs transition-[filter,opacity] hover:opacity-80',
                      FB_BAR[day.tone],
                    )}
                    style={{ height: `${day.height}%` }}
                  />
                </TooltipTrigger>
                <TooltipContent>
                  {day.day} · {day.height}%
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-subtle">
            <span>Feb 18</span>
            <span>Mar 17</span>
          </div>
        </div>

        <ul className="flex flex-col gap-3">
          {FB_SERVICES.map((service) => (
            <li key={service.name} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-xs">
                <span className={cn('size-1.5 shrink-0 rounded-full', FB_BAR[service.tone])} aria-hidden />
                <span className="min-w-0 flex-1 truncate text-fg">{service.name}</span>
                <span className="shrink-0 font-mono text-[11px] text-subtle">{service.latency}ms</span>
                <span className="w-14 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">
                  {service.uptime.toFixed(2)}%
                </span>
              </div>
              <Progress value={service.uptime} tone={service.tone} className="h-1" />
            </li>
          ))}
        </ul>

        <Separator label="Recent incidents" />

        <Timeline items={FB_INCIDENTS} className="space-y-4" />

        <Button variant="secondary" size="sm" block>
          <Bell className="size-4" aria-hidden />
          Subscribe to incident emails
        </Button>
      </CardContent>
    </Card>
  )
}

const FB_MAINTENANCE_WINDOW = 2 * 60 * 60 * 1000

const FB_MAINTENANCE_TARGETS = [
  'Realtime write path',
  'Project autosave',
  'Asset export queue',
]

function FbMaintenanceNotice() {
  const startedAt = useRef<number>(Date.now()).current
  const [now, setNow] = useState<number>(startedAt)
  const [remind, setRemind] = useState(true)

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const elapsedMs = Math.max(0, now - startedAt)
  const remaining = Math.max(0, FB_MAINTENANCE_WINDOW - elapsedMs)
  const hours = Math.floor(remaining / 3_600_000)
  const minutes = Math.floor((remaining % 3_600_000) / 60_000)
  const seconds = Math.floor((remaining % 60_000) / 1000)
  const progress = Math.min(100, (elapsedMs / FB_MAINTENANCE_WINDOW) * 100)

  const cells: { value: string; label: string }[] = [
    { value: String(hours).padStart(2, '0'), label: 'hours' },
    { value: String(minutes).padStart(2, '0'), label: 'minutes' },
    { value: String(seconds).padStart(2, '0'), label: 'seconds' },
  ]

  return (
    <Card className="w-full">
      <CardHeader className="gap-2">
        <div className="flex items-center gap-2">
          <Badge tone="warning" size="sm">
            <Wrench className="size-3" aria-hidden />
            Maintenance
          </Badge>
          <span className="font-mono text-[11px] text-subtle">MNT-2291</span>
        </div>
        <CardTitle className="text-lg">Scheduled write-path migration</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Alert tone="warning" title="Expect up to 90 seconds of read-only mode">
          We are moving the realtime write path to the new sharded store. Reads stay online the whole
          time; saves queue locally and replay on completion.
        </Alert>

        <div className="rounded-md border border-line bg-bg-alt p-3.5">
          <div className="flex items-center justify-between text-[11px] text-subtle">
            <span>Window opens 02:00 UTC</span>
            <span className="tabular-nums">{Math.round(progress)}% elapsed</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {cells.map((cell) => (
              <div
                key={cell.label}
                className="rounded-sm border border-line bg-surface px-2 py-2.5 text-center"
              >
                <p className="font-display text-2xl leading-none font-semibold tabular-nums text-fg">
                  {cell.value}
                </p>
                <p className="mt-1.5 text-[10px] tracking-wide text-subtle uppercase">{cell.label}</p>
              </div>
            ))}
          </div>
          <Progress value={progress} tone="warning" className="mt-3.5 h-1" />
        </div>

        <div>
          <p className="mb-2 text-[11px] font-medium tracking-wide text-subtle uppercase">Affected</p>
          <div className="flex flex-wrap gap-1.5">
            {FB_MAINTENANCE_TARGETS.map((target) => (
              <Badge key={target} tone="neutral" size="sm">
                {target}
              </Badge>
            ))}
          </div>
        </div>

        <Separator />
        <SwitchField
          label="Ping me 10 minutes before"
          description="Sent to your account email, not the team channel."
          checked={remind}
          onCheckedChange={setRemind}
        />
      </CardContent>
      <CardFooter>
        <Button variant="secondary" size="sm" block>
          View maintenance history
        </Button>
      </CardFooter>
    </Card>
  )
}

const FB_CHANGELOG_GROUPS = [
  {
    id: 'added',
    label: 'Added',
    count: 4,
    items: [
      'Per-clip loudness normalisation with a 0.5s lookahead window.',
      'Marker lanes can now be filtered by colour and locked against nudges.',
      'Nested folders inherit colour from their parent until overridden.',
      'Export presets gained a ProRes 422 HQ option for 10-bit timelines.',
    ],
  },
  {
    id: 'changed',
    label: 'Changed',
    count: 3,
    items: [
      'The timeline now snaps on a 1/3-frame grid above 120fps.',
      'Cache writes moved to a background queue, cutting stalls by roughly a third.',
      'Undo history grew from 50 to 200 steps for sequence-level edits.',
    ],
  },
  {
    id: 'fixed',
    label: 'Fixed',
    count: 5,
    items: [
      'Rotating a compound clip dropped its nested audio crossfade.',
      'Proxies regenerated on every relink when the drive name contained a colon.',
      'Waveform peaks rendered 1px short on HiDPI displays.',
      'Collapse-to-nest lost the tail handle of the parent clip.',
      'Copying a compound clip duplicated its markers.',
    ],
  },
]

function FbChangelogEntry() {
  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="primary" size="sm">
            v4.12.0
          </Badge>
          <Badge tone="success" size="sm">
            <Sparkles className="size-3" aria-hidden />
            Latest
          </Badge>
          <span className="font-mono text-[11px] text-subtle">released Mar 18, 2026</span>
        </div>
        <CardTitle className="text-balance text-lg">
          Adaptive audio ducking, 200-step undo, and a faster proxy cache
        </CardTitle>
        <div className="flex items-center gap-2 pt-1">
          <div className="flex -space-x-1.5">
            <Avatar fallback="RK" size={24} className="ring-2 ring-bg" />
            <Avatar fallback="AO" size={24} className="ring-2 ring-bg" />
            <Avatar fallback="MT" size={24} className="ring-2 ring-bg" />
          </div>
          <p className="text-xs text-subtle">Rina Kwan, Amara Osei and Marek Telecky</p>
        </div>
      </CardHeader>
      <CardContent className="px-0 pb-2">
        <Accordion type="multiple" defaultValue={['added']} className="px-5">
          {FB_CHANGELOG_GROUPS.map((group) => (
            <AccordionItem key={group.id} value={group.id}>
              <AccordionTrigger>
                <span className="flex items-center gap-2">
                  {group.label}
                  <Badge tone="neutral" size="sm">
                    {group.count}
                  </Badge>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <ul className="flex flex-col gap-2">
                  {group.items.map((item) => (
                    <li key={item} className="flex gap-2 text-[13px] leading-relaxed text-muted">
                      <Check className="mt-1 size-3.5 shrink-0 text-success" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </CardContent>
      <CardFooter className="justify-between">
        <p className="text-[11px] text-subtle">8 min read · 3 contributors</p>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm">
            <Send className="size-4" aria-hidden />
            Share
          </Button>
          <Button variant="secondary" size="sm">
            Full changelog
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

type FbRequestStatus = 'review' | 'planned' | 'shipped'

interface FbRequest {
  id: string
  title: string
  author: string
  summary: string
  votes: number
  status: FbRequestStatus
  tags: string[]
}

const FB_REQUESTS: FbRequest[] = [
  {
    id: 'req-412',
    title: 'Per-clip gain automation with keyframe easing',
    author: 'Devi Ramachandran',
    summary: 'Draw a gain curve per clip instead of nudging the fader. Needs bezier handles and a copy-to-range action.',
    votes: 428,
    status: 'planned',
    tags: ['audio', 'automation'],
  },
  {
    id: 'req-389',
    title: 'Offline proxy queue with bandwidth ceiling',
    author: 'Tobias Lindqvist',
    summary: 'Limit proxy generation to a fixed MB/s so shared office links stay usable during batch imports.',
    votes: 371,
    status: 'review',
    tags: ['proxies', 'network'],
  },
  {
    id: 'req-377',
    title: 'Rename markers in bulk with a pattern',
    author: 'Ines Ferreira',
    summary: 'Prefix or suffix every marker matching a regex. Very useful when importing from Premiere markers.',
    votes: 296,
    status: 'shipped',
    tags: ['markers', 'batch'],
  },
  {
    id: 'req-361',
    title: 'Sidechain compression in the channel strip',
    author: 'Yusuf Bayram',
    summary: 'Add a keyed compressor with an external sidechain so dialogue stays consistent across a scene.',
    votes: 244,
    status: 'review',
    tags: ['audio', 'mixing'],
  },
  {
    id: 'req-344',
    title: 'Timeline minimap for hour-long sequences',
    author: 'Petra Novakova',
    summary: 'A scrollable density strip showing cuts and gaps, so panning a two-hour timeline stops being guesswork.',
    votes: 189,
    status: 'planned',
    tags: ['timeline', 'navigation'],
  },
]

const FB_STATUS_TONE: Record<FbRequestStatus, 'info' | 'primary' | 'success'> = {
  review: 'info',
  planned: 'primary',
  shipped: 'success',
}

const FB_STATUS_LABEL: Record<FbRequestStatus, string> = {
  review: 'Under review',
  planned: 'Planned',
  shipped: 'Shipped',
}

type FbSort = 'top' | 'newest'

const FB_SORTS: { value: FbSort; label: string }[] = [
  { value: 'top', label: 'Top voted' },
  { value: 'newest', label: 'Newest' },
]

function FbFeatureBoard() {
  const [status, setStatus] = useState<'all' | FbRequestStatus>('all')
  const [sort, setSort] = useState<FbSort>('top')
  const [voted, setVoted] = useState<Record<string, boolean>>({})
  const [note, setNote] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const top = 428
  const visible = useMemo(() => {
    const list = FB_REQUESTS.filter((request) => status === 'all' || request.status === status)
    if (sort === 'top') return [...list].sort((a, b) => b.votes - a.votes)
    return [...list].reverse()
  }, [status, sort])

  const toggleVote = (id: string): void => {
    setVoted((current) => ({ ...current, [id]: !current[id] }))
  }

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Segmented
          value={sort}
          onChange={setSort}
          options={FB_SORTS}
          size="sm"
        />
        <Dialog modal={false}>
          <DialogTrigger asChild>
            <Button size="sm" variant="secondary">
              Suggest a feature
            </Button>
          </DialogTrigger>
          <DialogContent size="sm">
            <DialogHeader>
              <DialogTitle className="font-display text-base font-semibold text-fg">
                Suggest a feature
              </DialogTitle>
            </DialogHeader>
            <DialogBody className="flex flex-col gap-3">
              <Field label="Title" htmlFor="fb-feature-title">
                <Input id="fb-feature-title" placeholder="Short, outcome first" />
              </Field>
              <Field
                label="Why it matters"
                htmlFor="fb-feature-note"
                hint="Describe the workflow it unlocks, not the UI you imagine."
              >
                <Textarea
                  id="fb-feature-note"
                  rows={3}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button
                size="sm"
                disabled={note.trim().length < 8}
                onClick={() => setSubmitted(true)}
              >
                {submitted ? 'Queued for triage' : 'Submit request'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={status} onValueChange={(value) => setStatus(value as 'all' | FbRequestStatus)}>
        <TabsList className="w-full justify-start overflow-x-auto no-scrollbar">
          <TabsTrigger value="all">All 5</TabsTrigger>
          <TabsTrigger value="review">Review 2</TabsTrigger>
          <TabsTrigger value="planned">Planned 2</TabsTrigger>
          <TabsTrigger value="shipped">Shipped 1</TabsTrigger>
        </TabsList>
        {(['all', 'review', 'planned', 'shipped'] as const).map((key) => (
          <TabsContent key={key} value={key} className="flex flex-col gap-2.5">
            {visible.length === 0 ? (
              <EmptyState
                title="Nothing in this lane yet"
                description="Requests land here once a maintainer picks them up."
              />
            ) : null}
            {visible.map((request) => {
              const active = voted[request.id] === true
              const votes = request.votes + (active ? 1 : 0)
              return (
                <Card key={request.id} className="w-full" interactive>
                  <div className="flex gap-3 p-3.5">
                    <button
                      type="button"
                      onClick={() => toggleVote(request.id)}
                      aria-pressed={active}
                      className={cn(
                        'flex h-14 w-11 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md border text-[11px] font-medium transition-all duration-200',
                        active
                          ? 'border-transparent bg-primary text-primary-fg shadow-xs'
                          : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-fg',
                      )}
                      title={`${active ? 'Remove vote from' : 'Vote for'} this request`}
                    >
                      <ArrowUp className="size-3.5" aria-hidden />
                      <span className="tabular-nums">{votes}</span>
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={FB_STATUS_TONE[request.status]} size="sm">
                          {FB_STATUS_LABEL[request.status]}
                        </Badge>
                        {request.tags.map((tag) => (
                          <Badge key={tag} tone="neutral" size="sm">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <p className="mt-1.5 text-[13px] leading-snug font-medium text-fg">
                        {request.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-subtle">
                        {request.summary}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <Avatar fallback={request.author.slice(0, 2).toUpperCase()} size={18} />
                        <span className="min-w-0 truncate text-[11px] text-subtle">
                          {request.author}
                        </span>
                        <Progress
                          value={(votes / top) * 100}
                          tone="accent"
                          className="ml-auto h-1 w-16 shrink-0"
                        />
                      </div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

const FB_SEVERITIES = [
  { value: 'blocker', label: 'Blocker — unusable' },
  { value: 'major', label: 'Major — workaround exists' },
  { value: 'minor', label: 'Minor — cosmetic or rare' },
]

const FB_REPRO = [
  { value: 'always', label: 'Every time' },
  { value: 'sometimes', label: 'Roughly half the time' },
  { value: 'rarely', label: 'Only after a specific action' },
]

function FbBugReportForm() {
  const [summary, setSummary] = useState('')
  const [details, setDetails] = useState('')
  const [severity, setSeverity] = useState('major')
  const [repro, setRepro] = useState('sometimes')
  const [attachLogs, setAttachLogs] = useState(true)
  const [uploading, setUploading] = useState(0)
  const [ticket, setTicket] = useState<string | null>(null)

  useEffect(() => {
    if (uploading <= 0) return
    const id = window.setTimeout(() => setUploading((value) => Math.max(0, value - 18)), 140)
    return () => window.clearTimeout(id)
  }, [uploading])

  const ready = summary.trim().length > 4 && details.trim().length > 10

  return (
    <Card className="w-full">
      <CardHeader className="gap-2">
        <div className="flex items-center gap-2">
          <Badge tone="danger" size="sm">
            <ShieldCheck className="size-3" aria-hidden />
            Secure intake
          </Badge>
          <span className="font-mono text-[11px] text-subtle">repro capture on</span>
        </div>
        <CardTitle className="text-lg">Report a bug</CardTitle>
        <CardDescription>
          Reproducible reports reach a maintainer within one working day.
        </CardDescription>
        <Steps
          className="pt-2"
          steps={['Reported', 'Triaged', 'Scheduled']}
          current={ticket ? 1 : 0}
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {ticket ? (
          <Alert tone="success" title={`Filed as ${ticket}`}>
            A maintainer will reply in the thread. We attached your diagnostics automatically.
          </Alert>
        ) : null}

        <Field label="Summary" htmlFor="fb-bug-summary" hint="One line, no error jargon yet.">
          <Input
            id="fb-bug-summary"
            placeholder="Timeline drops the last marker on relink"
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
          />
        </Field>

        <Field label="What happened?" htmlFor="fb-bug-details">
          <Textarea
            id="fb-bug-details"
            rows={3}
            placeholder="Steps, expected result, actual result."
            value={details}
            onChange={(event) => setDetails(event.target.value)}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Severity">
            <Select
              size="sm"
              options={FB_SEVERITIES}
              value={severity}
              onValueChange={setSeverity}
            />
          </Field>
          <Field label="Attachments" htmlFor="fb-bug-logs">
            <Button
              id="fb-bug-logs"
              variant="outline"
              size="sm"
              block
              onClick={() => setUploading(100)}
            >
              <Paperclip className="size-4" aria-hidden />
              {uploading > 0 ? `Uploading ${uploading}%` : 'recording.har (2.4 MB)'}
            </Button>
          </Field>
        </div>

        {uploading > 0 ? <Progress value={100 - uploading} tone="accent" className="h-1" /> : null}

        <Field label="How often?">
          <RadioGroup value={repro} onValueChange={setRepro} className="gap-2.5">
            {FB_REPRO.map((option) => (
              <RadioItem key={option.value} value={option.value}>
                {option.label}
              </RadioItem>
            ))}
          </RadioGroup>
        </Field>

        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-muted">
          <Checkbox
            checked={attachLogs}
            onCheckedChange={(value) => setAttachLogs(value === true)}
          />
          Attach console log and the last 15 minutes of telemetry
        </label>
      </CardContent>
      <CardFooter className="justify-end">
        <Button variant="ghost" size="sm">
          Save as draft
        </Button>
        <Button size="sm" disabled={!ready} onClick={() => setTicket('BUG-4471')}>
          Submit report
        </Button>
      </CardFooter>
    </Card>
  )
}

const FB_FEEDBACK_CATEGORIES: { value: string; label: string }[] = [
  { value: 'idea', label: 'Idea' },
  { value: 'bug', label: 'Bug' },
  { value: 'praise', label: 'Praise' },
]

function FbFeedbackWidget() {
  const [stars, setStars] = useState(0)
  const [category, setCategory] = useState('idea')
  const [detail, setDetail] = useState('')
  const [sent, setSent] = useState(false)

  return (
    <div className="relative w-full">
      <Card className="w-full">
        <CardHeader className="gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="accent" size="sm">
              <Sparkles className="size-3" aria-hidden />
              v4.12 in review
            </Badge>
            <span className="font-mono text-[11px] text-subtle">312 responses</span>
          </div>
          <CardTitle className="text-lg">Cut list, take three</CardTitle>
          <CardDescription>
            Nested compound clips now keep their audio crossfades through a rotate or a nest change.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Separator label="Recent on this page" />
          <div className="grid grid-cols-3 gap-1.5">
            {['audio', 'effects', 'markers'].map((tag) => (
              <span
                key={tag}
                className="rounded-sm border border-line bg-surface-2 px-2 py-1.5 text-center font-mono text-[11px] text-muted"
              >
                {tag}
              </span>
            ))}
          </div>
        </CardContent>
        <CardFooter>
          <p className="text-[11px] text-subtle">Feedback is public unless marked private.</p>
        </CardFooter>
      </Card>

      <Sheet modal={false}>
        <SheetTrigger asChild>
          <Button
            variant="primary"
            size="icon-lg"
            className="absolute right-3 bottom-3 shadow-lg"
            aria-label="Open feedback panel"
          >
            <MessageSquare className="size-5" aria-hidden />
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="font-display text-base font-semibold text-fg">
              How are we doing?
            </SheetTitle>
            <p className="text-[13px] text-muted">
              Every note lands in the same inbox as GitHub issues. Median reply: 6 hours.
            </p>
          </SheetHeader>
          <SheetBody className="flex flex-col gap-4">
            {sent ? (
              <Alert tone="success" title="Thanks — that is in the queue">
                We will follow up by email if we need more detail.
              </Alert>
            ) : null}

            <Field label="Overall">
              <div className="flex items-center gap-3">
                <Rating value={stars} onChange={setStars} />
                <span className="text-xs text-muted">
                  {stars === 0 ? 'Not rated' : `${stars} of 5`}
                </span>
              </div>
            </Field>

            <Field label="Type">
              <Segmented
                value={category}
                onChange={setCategory}
                options={FB_FEEDBACK_CATEGORIES}
                size="sm"
              />
            </Field>

            <Field label="Anything else?" htmlFor="fb-widget-detail">
              <Textarea
                id="fb-widget-detail"
                rows={3}
                placeholder="A sentence is plenty."
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
              />
            </Field>
          </SheetBody>
          <SheetFooter className="flex items-center justify-between">
            <Badge tone="neutral" size="sm">
              avg 4.2 / 5
            </Badge>
            <Button size="sm" disabled={stars === 0} onClick={() => setSent(true)}>
              <Send className="size-4" aria-hidden />
              Send feedback
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}

const FB_NPS_REASONS = [
  { value: 'early', label: 'Too early to tell' },
  { value: 'missing', label: 'Missing what I need' },
  { value: 'complex', label: 'Hard to get value from' },
  { value: 'great', label: 'Works exactly as expected' },
]

const FB_NPS_DISTRIBUTION = [
  { band: 'Detractors 0-6', value: 18 },
  { band: 'Passives 7-8', value: 31 },
  { band: 'Promoters 9-10', value: 51 },
]

function FbNpsSurvey() {
  const [score, setScore] = useState<number | null>(null)
  const [reason, setReason] = useState('')
  const [done, setDone] = useState(false)

  const scores = Array.from({ length: 11 }, (_, index) => index)

  return (
    <Card className="w-full">
      <CardHeader className="gap-2">
        <div className="flex items-center gap-2">
          <Badge tone="primary" size="sm">
            NPS 42
          </Badge>
          <span className="font-mono text-[11px] text-subtle">1,204 responses</span>
        </div>
        <CardTitle className="text-balance text-lg">
          How likely are you to recommend Easy to Find to a colleague?
        </CardTitle>
        <CardDescription>One question, about eleven seconds. We read every answer.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {done ? (
          <Alert tone="success" title="Recorded — thank you">
            Your score moved the rolling 30-day NPS from 40 to 42.
          </Alert>
        ) : null}

        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-11">
          {scores.map((value) => {
            const active = score === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => setScore(value)}
                aria-pressed={active}
                className={cn(
                  'h-8 cursor-pointer rounded-md border font-mono text-xs tabular-nums transition-all duration-200',
                  active
                    ? 'border-transparent bg-primary text-primary-fg shadow-xs'
                    : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-fg',
                )}
              >
                {value}
              </button>
            )
          })}
        </div>
        <div className="flex justify-between text-[11px] text-subtle">
          <span>Not at all likely</span>
          <span>Extremely likely</span>
        </div>

        {score !== null ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-3"
          >
            <Separator />
            <Field label="What is driving that score?">
              <RadioGroup value={reason} onValueChange={setReason}>
                {FB_NPS_REASONS.map((option) => (
                  <RadioItem key={option.value} value={option.value}>
                    {option.label}
                  </RadioItem>
                ))}
              </RadioGroup>
            </Field>
            <Field label="Anything you want to attach?" htmlFor="fb-nps-note">
              <Textarea id="fb-nps-note" rows={2} placeholder="Optional, but gold." />
            </Field>
            <Button size="sm" className="self-start" onClick={() => setDone(true)}>
              Submit answer
            </Button>
          </motion.div>
        ) : null}

        <Separator label="How the fleet answered" />
        <ul className="flex flex-col gap-2.5">
          {FB_NPS_DISTRIBUTION.map((band) => (
            <li key={band.band} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted">{band.band}</span>
                <span className="font-mono tabular-nums text-subtle">{band.value}%</span>
              </div>
              <Progress
                value={band.value}
                tone={band.value > 40 ? 'success' : band.value > 25 ? 'primary' : 'warning'}
                className="h-1"
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

const FB_RATING_WORDS = ['', 'Not good', 'Could improve', 'Solid', 'Great', 'Exactly what I needed']

const FB_RATING_QUESTIONS: Record<number, string> = {
  1: 'What went wrong? We would rather hear the rough version.',
  2: 'What would have made this a three?',
  3: 'Thanks. What is the one thing holding it back?',
  4: 'Good to hear. What should we double down on?',
  5: 'Wonderful. Would you mind leaving two sentences for other buyers?',
}

function FbRatingRequest() {
  const [stars, setStars] = useState(0)
  const [text, setText] = useState('')
  const [done, setDone] = useState(false)

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex items-center gap-2">
          <Badge tone="success" size="sm">
            <CheckCircle2 className="size-3" aria-hidden />
            Delivered Mar 16
          </Badge>
          <span className="font-mono text-[11px] text-subtle">#AT-88214</span>
        </div>
        <CardTitle className="text-balance text-lg">
          How did Nocturne Desk Mat, Slate 900 × 400 go?
        </CardTitle>
        <div className="flex items-center gap-2.5 pt-1">
          <Avatar fallback="KS" size={32} />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-fg">Kestrel Supply Co.</p>
            <p className="text-[11px] text-subtle">4.8 average · ships from Rotterdam</p>
          </div>
          <span className="ml-auto font-mono text-sm text-fg">€68.00</span>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {done ? (
          <Alert tone="success" title="Review published">
            Thanks — it is live on the product page and we will send a discount code for your next
            order.
          </Alert>
        ) : null}

        <div className="flex flex-col items-center gap-2 rounded-md border border-line bg-bg-alt p-4">
          <Rating value={stars} onChange={setStars} count={5} />
          <p className="text-[13px] font-medium text-fg">
            {stars === 0 ? 'Tap a star' : FB_RATING_WORDS[stars]}
          </p>
          <p className="max-w-[22rem] text-center text-[11px] text-subtle">
            Verified purchase. Only ratings 1-5 are published, never the order contents.
          </p>
        </div>

        {stars > 0 ? (
          <Field label={FB_RATING_QUESTIONS[stars]} htmlFor="fb-rating-text">
            <Textarea
              id="fb-rating-text"
              rows={3}
              placeholder="Optional, but it helps other studios."
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </Field>
        ) : null}
      </CardContent>
      <CardFooter className="justify-between">
        <Button variant="ghost" size="sm">
          Maybe later
        </Button>
        <Button size="sm" disabled={stars === 0} onClick={() => setDone(true)}>
          Submit rating
        </Button>
      </CardFooter>
    </Card>
  )
}

type FbPriority = 'Urgent' | 'High' | 'Normal' | 'Low'
type FbTicketStatus = 'Open' | 'Waiting' | 'Resolved'

interface FbTicket {
  id: string
  subject: string
  priority: FbPriority
  status: FbTicketStatus
  channel: string
  owner: string
  updated: string
  thread: { time: string; title: string; description?: string }[]
}

const FB_TICKETS: FbTicket[] = [
  {
    id: 'HD-2291',
    subject: 'Timeline reopens at 00:00 after a crash',
    priority: 'Urgent',
    status: 'Open',
    channel: 'In-app',
    owner: 'Rina Kwan',
    updated: '12 min ago',
    thread: [
      {
        time: '09:04',
        title: 'Rina Kwan opened the ticket',
        description: 'Attached a 42 MB repro capture.',
      },
      {
        time: '09:31',
        title: 'Escalated to timeline team',
        description: 'Playhead restore path suspected.',
      },
      { time: '10:02', title: 'Patch candidate 4.12.1-rc2' },
    ],
  },
  {
    id: 'HD-2284',
    subject: 'SAML metadata rejects our expiring certificate',
    priority: 'High',
    status: 'Waiting',
    channel: 'Email',
    owner: 'Amara Osei',
    updated: '1 h ago',
    thread: [
      { time: 'Yesterday', title: 'Amara Osei asked for the new metadata' },
      {
        time: '08:20',
        title: 'Waiting on your IdP export',
        description: 'A PEM bundle is enough.',
      },
    ],
  },
  {
    id: 'HD-2267',
    subject: 'Proxy files regenerate on every relink',
    priority: 'High',
    status: 'Open',
    channel: 'Chat',
    owner: 'Marek Telecky',
    updated: '3 h ago',
    thread: [
      { time: '06:45', title: 'Marek Telecky reproduced it on Windows' },
      { time: '07:10', title: 'Colon in the drive name is the trigger' },
    ],
  },
  {
    id: 'HD-2250',
    subject: 'Invoice PDF missing the VAT line',
    priority: 'Normal',
    status: 'Resolved',
    channel: 'Email',
    owner: 'Support',
    updated: '2 days ago',
    thread: [
      { time: 'Mar 15', title: 'Invoice reissued with the VAT breakdown' },
      { time: 'Mar 15', title: 'Closed by you' },
    ],
  },
  {
    id: 'HD-2233',
    subject: 'Keyboard shortcut for marker navigation',
    priority: 'Low',
    status: 'Open',
    channel: 'In-app',
    owner: 'Product',
    updated: '4 days ago',
    thread: [{ time: 'Mar 14', title: 'Logged as a feature request, see FB-377' }],
  },
  {
    id: 'HD-2219',
    subject: 'Waveform peaks blurry on a 5K display',
    priority: 'Normal',
    status: 'Waiting',
    channel: 'Email',
    owner: 'Marek Telecky',
    updated: '6 days ago',
    thread: [{ time: 'Mar 12', title: 'Needs a screenshot at 200% to confirm DPI handling' }],
  },
]

const FB_PRIORITY_TONE: Record<FbPriority, 'danger' | 'warning' | 'info' | 'neutral'> = {
  Urgent: 'danger',
  High: 'warning',
  Normal: 'info',
  Low: 'neutral',
}

const FB_STATUS_BADGE: Record<FbTicketStatus, 'info' | 'warning' | 'success'> = {
  Open: 'info',
  Waiting: 'warning',
  Resolved: 'success',
}

type FbTicketFilter = 'all' | FbTicketStatus

const FB_TICKET_FILTERS: { value: FbTicketFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'Open', label: 'Open' },
  { value: 'Waiting', label: 'Waiting' },
  { value: 'Resolved', label: 'Resolved' },
]

const FB_PAGE_SIZE = 3

function FbTicketList() {
  const [filter, setFilter] = useState<FbTicketFilter>('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<string>(FB_TICKETS[0]?.id ?? '')

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return FB_TICKETS.filter((ticket) => {
      const byFilter = filter === 'all' || ticket.status === filter
      const byQuery =
        needle === '' ||
        ticket.subject.toLowerCase().includes(needle) ||
        ticket.id.toLowerCase().includes(needle)
      return byFilter && byQuery
    })
  }, [filter, query])

  const pageCount = Math.max(1, Math.ceil(visible.length / FB_PAGE_SIZE))
  const current = Math.min(page, pageCount - 1)
  const rows = visible.slice(current * FB_PAGE_SIZE, current * FB_PAGE_SIZE + FB_PAGE_SIZE)
  const active = FB_TICKETS.find((ticket) => ticket.id === selected) ?? visible[0] ?? null

  const columns: Column<FbTicket>[] = [
    {
      key: 'subject',
      header: 'Ticket',
      render: (ticket) => (
        <span className="flex min-w-[11rem] flex-col gap-0.5">
          <span className="truncate font-medium text-fg">{ticket.subject}</span>
          <span className="font-mono text-[11px] text-subtle">
            {ticket.id} · {ticket.channel}
          </span>
        </span>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (ticket) => (
        <Badge tone={FB_PRIORITY_TONE[ticket.priority]} size="sm">
          {ticket.priority}
        </Badge>
      ),
    },
    {
      key: 'updated',
      header: 'Updated',
      align: 'right',
      render: (ticket) => <span className="text-[11px] whitespace-nowrap text-subtle">{ticket.updated}</span>,
    },
  ]

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex items-center gap-2">
          <Badge tone="accent" size="sm">
            <Inbox className="size-3" aria-hidden />
            Support desk
          </Badge>
          <span className="font-mono text-[11px] text-subtle">median first reply 38 min</span>
        </div>
        <CardTitle className="text-lg">Your tickets</CardTitle>
        <Input
          className="h-8 text-[13px]"
          placeholder="Search subject or ticket id"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(0)
          }}
        />
        <Segmented
          value={filter}
          onChange={(value) => {
            setFilter(value)
            setPage(0)
          }}
          options={FB_TICKET_FILTERS}
          size="sm"
          className="self-start"
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {rows.length === 0 ? (
          <EmptyState
            icon={<LifeBuoy className="size-5" />}
            title="No tickets match that filter"
            description="Try clearing the search, or open a new request and we will pick it up."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setQuery('')
                  setFilter('all')
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            onRowClick={(ticket) => setSelected(ticket.id)}
          />
        )}

        <Pagination page={current} pageCount={pageCount} onChange={setPage} />

        {active ? (
          <>
            <Separator label={`${active.id} thread`} />
            <div className="flex items-center gap-2">
              <Avatar fallback={active.owner.slice(0, 2).toUpperCase()} size={26} />
              <p className="min-w-0 flex-1 truncate text-xs text-muted">{active.subject}</p>
              <Badge tone={FB_STATUS_BADGE[active.status]} size="sm">
                {active.status}
              </Badge>
            </div>
            <Timeline items={active.thread} className="space-y-4" />
          </>
        ) : null}
      </CardContent>
      <CardFooter className="justify-between">
        <p className="text-[11px] text-subtle">{visible.length} of {FB_TICKETS.length} shown</p>
        <Button size="sm" variant="secondary">
          <Send className="size-4" aria-hidden />
          New request
        </Button>
      </CardFooter>
    </Card>
  )
}

const FB_ARTICLES = [
  { id: 'a1', title: 'Recover a sequence after a crash', cat: 'Getting started', reads: '12.4k' },
  { id: 'a2', title: 'Set up SAML with Okta', cat: 'Identity', reads: '8.1k' },
  { id: 'a3', title: 'Move a project to a shared drive', cat: 'Storage', reads: '6.7k' },
  { id: 'a4', title: 'Interpret the proxy status icons', cat: 'Media', reads: '4.2k' },
  { id: 'a5', title: 'Export a review-ready H.264', cat: 'Delivery', reads: '3.9k' },
]

const FB_CATEGORIES = [
  { label: 'Getting started', count: 34, icon: Rocket },
  { label: 'Identity', count: 18, icon: ShieldCheck },
  { label: 'Storage', count: 26, icon: Inbox },
  { label: 'Delivery', count: 12, icon: Send },
]

function FbHelpSearch() {
  const [query, setQuery] = useState('')
  const [askOpen, setAskOpen] = useState(false)

  const needle = query.trim().toLowerCase()
  const results = FB_ARTICLES.filter(
    (article) =>
      needle === '' ||
      article.title.toLowerCase().includes(needle) ||
      article.cat.toLowerCase().includes(needle),
  )

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <Badge tone="primary" size="sm">
          <LifeBuoy className="size-3" aria-hidden />
          Help centre
        </Badge>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            className="pl-9"
            placeholder="Search guides, shortcuts and billing"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Kbd className="absolute top-1/2 right-2.5 -translate-y-1/2">/</Kbd>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {FB_CATEGORIES.map((category) => {
            const Icon = category.icon
            return (
              <button
                key={category.label}
                type="button"
                onClick={() => setQuery(category.label)}
                className="flex cursor-pointer flex-col items-start gap-1.5 rounded-md border border-line bg-surface-2 p-2.5 text-left transition-colors hover:border-line-strong hover:bg-elevated"
              >
                <Icon className="size-4 text-primary" aria-hidden />
                <span className="text-[11px] leading-tight font-medium text-fg">{category.label}</span>
                <span className="font-mono text-[10px] text-subtle">{category.count} guides</span>
              </button>
            )
          })}
        </div>

        <Separator label={needle === '' ? 'Popular this week' : `${results.length} matches`} />

        {results.length === 0 ? (
          <EmptyState
            icon={<Search className="size-5" />}
            title={`Nothing matches “${query.trim()}”`}
            description="Our writers have not covered that yet. A human can answer in about four minutes."
            action={
              <Button size="sm" onClick={() => setAskOpen(true)}>
                Ask a question
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col">
            {results.map((article, index) => (
              <li key={article.id} className={cn(index > 0 && 'border-t border-line')}>
                <button
                  type="button"
                  className="flex w-full cursor-pointer items-center gap-2 py-2.5 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-fg">{article.title}</span>
                    <span className="mt-0.5 block text-[11px] text-subtle">
                      {article.cat} · {article.reads} reads
                    </span>
                  </span>
                  <Badge tone="neutral" size="sm">
                    Guide
                  </Badge>
                  <ChevronRight className="size-4 shrink-0 text-subtle" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        {askOpen ? (
          <Alert tone="info" title="A specialist is joining the thread">
            We opened HD-2302 in the support desk and tagged it for the identity team.
            <Button variant="link" size="xs" className="mt-1 px-0" onClick={() => setAskOpen(false)}>
              Dismiss
            </Button>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  )
}

interface FbToast {
  id: number
  tone: 'success' | 'info' | 'warning' | 'danger'
  title: string
  body: string
}

const FB_TOAST_SEED: FbToast[] = [
  {
    id: 1,
    tone: 'success',
    title: 'Proxy batch finished',
    body: '38 of 38 clips converted, 1.4 GB written to the cache.',
  },
  {
    id: 2,
    tone: 'warning',
    title: 'Storage almost full',
    body: 'Project cache is at 94%. Old proxies will be pruned on Friday.',
  },
]

const FB_TOAST_TONE_BG: Record<FbToast['tone'], string> = {
  success: 'bg-success',
  info: 'bg-info',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

function FbToastItem({
  toast,
  autoDismiss,
  onDismiss,
}: {
  toast: FbToast
  autoDismiss: boolean
  onDismiss: (id: number) => void
}) {
  const { id } = toast
  const [paused, setPaused] = useState(false)
  const [left, setLeft] = useState(100)

  useEffect(() => {
    if (!autoDismiss || paused) return
    const handle = window.setInterval(() => setLeft((value) => value - 4), 120)
    return () => window.clearInterval(handle)
  }, [autoDismiss, paused])

  useEffect(() => {
    if (autoDismiss && left <= 0) onDismiss(id)
  }, [autoDismiss, left, onDismiss, id])

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.98 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-md border border-line bg-elevated p-3 shadow-md"
    >
      <div className="flex items-start gap-2.5">
        <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', FB_TOAST_TONE_BG[toast.tone])} aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-fg">{toast.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.body}</p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          className="size-6 shrink-0"
          aria-label={`Dismiss ${toast.title}`}
          onClick={() => onDismiss(id)}
        >
          <X className="size-3.5" aria-hidden />
        </Button>
      </div>
      {autoDismiss ? (
        <Progress
          value={Math.max(0, left)}
          tone={
            toast.tone === 'danger' ? 'danger' : toast.tone === 'warning' ? 'warning' : 'primary'
          }
          className="absolute inset-x-0 bottom-0 h-0.5 rounded-none"
        />
      ) : null}
    </motion.div>
  )
}

const FB_TOAST_TEMPLATES: FbToast[] = [
  {
    id: 0,
    tone: 'info',
    title: 'Comment on your review',
    body: 'Priya from the platform team replied to your proxy article.',
  },
  {
    id: 0,
    tone: 'danger',
    title: 'Export failed',
    body: 'Two clips fell outside the render range. Nothing was written.',
  },
  {
    id: 0,
    tone: 'success',
    title: 'Timeline autosaved',
    body: 'Sequence “Night Exterior” is safe on the server.',
  },
]

function FbToastStack() {
  const [toasts, setToasts] = useState<FbToast[]>(FB_TOAST_SEED)
  const [autoDismiss, setAutoDismiss] = useState(true)
  const nextId = useRef<number>(100)

  const remove = useCallback((id: number): void => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const push = (template: FbToast): void => {
    nextId.current += 1
    setToasts((current) => [{ ...template, id: nextId.current }, ...current].slice(0, 4))
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex items-center gap-2">
          <Badge tone="accent" size="sm">
            {toasts.length} queued
          </Badge>
          <span className="font-mono text-[11px] text-subtle">4s dwell · hover to hold</span>
        </div>
        <CardTitle className="text-lg">Notification system</CardTitle>
        <div className="flex flex-wrap gap-1.5">
          {FB_TOAST_TEMPLATES.map((template) => (
            <Button
              key={template.title}
              size="xs"
              variant="outline"
              onClick={() => push(template)}
            >
              {template.tone}
            </Button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-muted">
          <Switch checked={autoDismiss} onCheckedChange={setAutoDismiss} />
          Auto-dismiss after the dwell time
        </label>
      </CardHeader>
      <CardContent>
        <div className="flex min-h-[9rem] flex-col gap-2 rounded-md border border-dashed border-line bg-bg-alt p-2.5">
          <AnimatePresence initial={false}>
            {toasts.map((toast) => (
              <FbToastItem
                key={toast.id}
                toast={toast}
                autoDismiss={autoDismiss}
                onDismiss={remove}
              />
            ))}
          </AnimatePresence>
          {toasts.length === 0 ? (
            <EmptyState
              className="py-10"
              icon={<Bell className="size-5" />}
              title="All clear"
              description="Nothing queued. Fire one of the tones above."
            />
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

interface FbAnnouncement {
  id: string
  title: string
  excerpt: string
  channel: 'Product' | 'Community' | 'Billing'
  date: string
  author: string
}

const FB_ANNOUNCEMENTS: FbAnnouncement[] = [
  {
    id: 'an-1',
    title: 'Proxy generation moves to a background queue',
    excerpt: 'Exports no longer block the timeline. First batch lands in 4.13.',
    channel: 'Product',
    date: 'Mar 18',
    author: 'Rina Kwan',
  },
  {
    id: 'an-2',
    title: 'Meet us at Frame.io Connect, booth D14',
    excerpt: 'Live proxying of a 40-minute interview on Thursday at 16:00.',
    channel: 'Community',
    date: 'Mar 15',
    author: 'Amara Osei',
  },
  {
    id: 'an-3',
    title: 'Invoice PDFs now itemise VAT by region',
    excerpt: 'Back to your billing portal, everything issued after Mar 12 is updated.',
    channel: 'Billing',
    date: 'Mar 13',
    author: 'Support',
  },
  {
    id: 'an-4',
    title: 'Shortcut sheet, revised for 4.12',
    excerpt: 'Marker navigation and nested clip grips are new in the printable PDF.',
    channel: 'Product',
    date: 'Mar 09',
    author: 'Marek Telecky',
  },
]

type FbChannelFilter = 'All' | FbAnnouncement['channel']

const FB_CHANNEL_FILTERS: { value: FbChannelFilter; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Product', label: 'Product' },
  { value: 'Community', label: 'Community' },
  { value: 'Billing', label: 'Billing' },
]

const FB_CHANNEL_TONE: Record<FbAnnouncement['channel'], 'primary' | 'accent' | 'info'> = {
  Product: 'primary',
  Community: 'accent',
  Billing: 'info',
}

function FbAnnouncementCentre() {
  const [read, setRead] = useState<string[]>(['an-2'])
  const [channel, setChannel] = useState<FbChannelFilter>('All')

  const visible = FB_ANNOUNCEMENTS.filter(
    (item) => channel === 'All' || item.channel === channel,
  )
  const unread = FB_ANNOUNCEMENTS.filter((item) => !read.includes(item.id)).length

  const toggle = (id: string): void => {
    setRead((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex items-center justify-between gap-2">
          <Badge tone={unread > 0 ? 'accent' : 'neutral'} size="sm">
            <Megaphone className="size-3" aria-hidden />
            {unread > 0 ? `${unread} unread` : 'All caught up'}
          </Badge>
          <Button
            variant="ghost"
            size="xs"
            disabled={unread === 0}
            onClick={() => setRead(FB_ANNOUNCEMENTS.map((item) => item.id))}
          >
            Mark all read
          </Button>
        </div>
        <CardTitle className="text-lg">Announcements</CardTitle>
        <Tabs value={channel} onValueChange={(value) => setChannel(value as FbChannelFilter)}>
          <TabsList className="w-full justify-start overflow-x-auto no-scrollbar">
            {FB_CHANNEL_FILTERS.map((option) => (
              <TabsTrigger key={option.value} value={option.value}>
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="px-0">
        <ScrollArea className="h-64">
          <ul className="flex flex-col">
            {visible.length === 0 ? (
              <li>
                <EmptyState
                  className="py-12"
                  title="Nothing in this channel"
                  description="Switch to All to see the other three."
                />
              </li>
            ) : null}
            {visible.map((item, index) => {
              const isRead = read.includes(item.id)
              return (
                <li key={item.id} className={cn(index > 0 && 'border-t border-line')}>
                  <button
                    type="button"
                    onClick={() => toggle(item.id)}
                    className="flex w-full cursor-pointer items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-surface-2/60"
                  >
                    <Avatar
                      fallback={item.author.slice(0, 2).toUpperCase()}
                      size={30}
                      className={cn(isRead && 'opacity-60')}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        {!isRead ? (
                          <span
                            className="size-1.5 shrink-0 rounded-full bg-accent"
                            aria-label="unread"
                          />
                        ) : null}
                        <span
                          className={cn(
                            'min-w-0 truncate text-[13px]',
                            isRead ? 'text-muted' : 'font-medium text-fg',
                          )}
                        >
                          {item.title}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-subtle">
                        {item.excerpt}
                      </span>
                      <span className="mt-1.5 flex items-center gap-1.5">
                        <Badge tone={FB_CHANNEL_TONE[item.channel]} size="sm">
                          {item.channel}
                        </Badge>
                        <span className="font-mono text-[10px] text-subtle">{item.date}</span>
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

const FB_RELEASE_HIGHLIGHTS = [
  { kind: 'Added', label: 'Timeline proxy scrubbing at half resolution', tone: 'primary' as const },
  { kind: 'Added', label: 'Per-clip gain automation lanes', tone: 'primary' as const },
  { kind: 'Improved', label: 'Cache writes moved off the main thread', tone: 'accent' as const },
  { kind: 'Improved', label: 'Marker search matches descriptions', tone: 'accent' as const },
  { kind: 'Fixed', label: 'Collapse-to-nest kept the tail handle', tone: 'success' as const },
  { kind: 'Fixed', label: 'Colons in drive names forced re-proxies', tone: 'success' as const },
]

const FB_RELEASE_CHANGELOG = [
  'Compound clip rotation now preserves nested crossfades.',
  'Undo history raised from 50 to 200 steps.',
  'Waveform peaks render correctly on HiDPI displays.',
  'Snap grid switches to thirds above 120fps.',
  'Relinked projects no longer invalidate the proxy manifest.',
]

function FbReleaseSummary() {
  const [open, setOpen] = useState(false)

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="primary" size="sm">
            v4.12.0
          </Badge>
          <Badge tone="success" size="sm">
            Stable
          </Badge>
          <span className="font-mono text-[11px] text-subtle">Mar 18, 2026</span>
        </div>
        <CardTitle className="text-balance text-lg">
          Faster scrubbing, deeper undo, and a proxy cache that stays out of your way
        </CardTitle>
        <CardDescription>
          Three weeks of work from seven contributors, shipped in one release.
        </CardDescription>
        <Steps
          className="pt-1"
          steps={['Canary 5%', 'Staging 25%', 'Everyone']}
          current={2}
        />
        <div className="flex items-center gap-2">
          <Progress value={100} tone="success" className="h-1 flex-1" />
          <span className="font-mono text-[11px] text-subtle">rollout 100%</span>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {FB_RELEASE_HIGHLIGHTS.map((item) => (
            <li key={item.label} className="flex items-start gap-2">
              <Badge tone={item.tone} size="sm" className="mt-0.5 shrink-0">
                {item.kind}
              </Badge>
              <span className="text-xs leading-relaxed text-muted">{item.label}</span>
            </li>
          ))}
        </ul>
        <Separator />
        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-3 text-left">
            <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">
              Everything else
            </span>
            <Badge tone="neutral" size="sm">
              {FB_RELEASE_CHANGELOG.length} items
            </Badge>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="flex flex-col gap-1.5">
              {FB_RELEASE_CHANGELOG.map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <TrendingUp className="mt-0.5 size-3.5 shrink-0 text-subtle" aria-hidden />
                  <span className="text-xs leading-relaxed text-muted">{line}</span>
                </li>
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
      <CardFooter className="justify-between">
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          <Avatar fallback="RK" size={20} />
          shipped by Rina Kwan
        </span>
        <Button size="sm" variant="secondary">
          Read full notes
        </Button>
      </CardFooter>
    </Card>
  )
}

type FbScoreRange = '30d' | '90d' | '12m'

const FB_SCORE_RANGES: { value: FbScoreRange; label: string }[] = [
  { value: '30d', label: '30d' },
  { value: '90d', label: '90d' },
  { value: '12m', label: '12m' },
]

const FB_BREAKDOWN = [
  { area: 'Playback stability', score: 4.8, answers: 842, tone: 'success' as const },
  { area: 'Export fidelity', score: 4.6, answers: 610, tone: 'primary' as const },
  { area: 'Onboarding clarity', score: 4.1, answers: 429, tone: 'primary' as const },
  { area: 'Keyboard shortcuts', score: 3.8, answers: 388, tone: 'warning' as const },
  { area: 'Support response', score: 4.5, answers: 297, tone: 'success' as const },
]

const FB_QUOTES = [
  {
    name: 'Hanne Voss',
    role: 'Sound designer',
    quote: 'Two weeks in and nothing has crashed. Rare.',
  },
  {
    name: 'Leo Marchetti',
    role: 'Documentary editor',
    quote: 'The export presets alone paid for it.',
  },
]

function FbSatisfactionSummary() {
  const [range, setRange] = useState<FbScoreRange>('30d')

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="success" size="sm">
            <TrendingUp className="size-3" aria-hidden />
            +0.3 vs last period
          </Badge>
          <Segmented value={range} onChange={setRange} options={FB_SCORE_RANGES} size="sm" />
        </div>
        <CardTitle className="text-lg">Customer satisfaction</CardTitle>
        <div className="flex items-end gap-3">
          <span className="font-display text-4xl leading-none font-semibold tabular-nums text-fg">4.6</span>
          <div className="min-w-0 pb-0.5">
            <Rating value={4} onChange={() => setRange(range)} count={5} />
            <p className="mt-0.5 text-[11px] text-subtle">2,566 verified answers</p>
          </div>
        </div>
        <Progress value={92} tone="success" className="h-1" />
        <p className="text-[11px] text-subtle">92% would recommend to another studio</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Separator label="By area" />
        <ul className="flex flex-col gap-2.5">
          {FB_BREAKDOWN.map((row) => (
            <li key={row.area} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="min-w-0 truncate text-muted">{row.area}</span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span className="font-mono text-[11px] text-subtle">{row.answers}</span>
                  <span className="font-mono tabular-nums text-fg">{row.score.toFixed(1)}</span>
                </span>
              </div>
              <Progress value={(row.score / 5) * 100} tone={row.tone} className="h-1" />
            </li>
          ))}
        </ul>

        <Separator label="In their words" />
        <ul className="flex flex-col gap-2.5">
          {FB_QUOTES.map((quote) => (
            <li key={quote.name} className="rounded-md border border-line bg-bg-alt p-3">
              <p className="text-xs leading-relaxed text-muted">
                “{quote.quote}”
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Avatar fallback={quote.name.slice(0, 2).toUpperCase()} size={20} />
                <p className="text-[11px] text-subtle">
                  {quote.name} · {quote.role}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <Alert tone="info">
          Sample size dips in August. Anything under 300 answers is greyed out in the export.
        </Alert>
      </CardContent>
      <CardFooter className="justify-between">
        <p className="font-mono text-[11px] text-subtle">updated nightly 03:00 UTC</p>
        <Button size="sm" variant="secondary">
          Export CSV
        </Button>
      </CardFooter>
    </Card>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'fb-status-page',
    name: { zh: '服务状态页', en: 'Service Status Page' },
    description: {
      zh: '把整体可用率、每日柱状图、事件时间线与订阅入口组合成一块状态面板',
      en: 'Composes overall availability, daily bars, an incident timeline and a subscribe action',
    },
    category: 'feedback-view',
    tags: ['status', 'uptime', 'incident'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbStatusPage,
  },
  {
    id: 'fb-maintenance-notice',
    name: { zh: '维护倒计时', en: 'Maintenance Notice' },
    description: {
      zh: '用每秒递减的本地计时器驱动时、分、秒三格倒计时与进度条',
      en:
        'A local one-second timer drives the hours, minutes and seconds cells plus a progress bar',
    },
    category: 'feedback-view',
    tags: ['maintenance', 'countdown', 'timer'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbMaintenanceNotice,
  },
  {
    id: 'fb-changelog-entry',
    name: { zh: '更新日志条目', en: 'Changelog Entry' },
    description: {
      zh: '按新增、调整、修复分组的手风琴，配版本徽标与贡献者头像',
      en:
        'An accordion grouped by added, changed and fixed, with version badges and contributor avatars',
    },
    category: 'feedback-view',
    tags: ['changelog', 'release', 'accordion'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbChangelogEntry,
  },
  {
    id: 'fb-feature-board',
    name: { zh: '功能需求看板', en: 'Feature Request Board' },
    description: {
      zh: '标签页切换状态、可切换的投票按钮与相对票数进度条',
      en: 'Status tabs, a toggleable vote button and a relative vote-share progress bar',
    },
    category: 'feedback-view',
    tags: ['voting', 'board', 'tabs'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbFeatureBoard,
  },
  {
    id: 'fb-bug-report',
    name: { zh: '缺陷上报表单', en: 'Bug Report Form' },
    description: {
      zh: '带严重度下拉、单选频率、附件上传进度与提交后受理号确认',
      en: 'Severity select, frequency radios, an attachment upload bar and a ticket confirmation',
    },
    category: 'feedback-view',
    tags: ['form', 'severity', 'upload'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbBugReportForm,
  },
  {
    id: 'fb-feedback-widget',
    name: { zh: '反馈浮标面板', en: 'Feedback Widget Panel' },
    description: {
      zh: '悬浮按钮唤起底部抽屉，用星级、分类与文字框收集反馈',
      en:
        'A floating launcher opens a bottom sheet with stars, a category segmented control and notes',
    },
    category: 'feedback-view',
    tags: ['widget', 'sheet', 'rating'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbFeedbackWidget,
  },
  {
    id: 'fb-nps-survey',
    name: { zh: 'NPS 评分卡', en: 'NPS Survey Card' },
    description: {
      zh: '0 到 10 的量表选择后展开追问，选完再给出人群分布',
      en: 'Picking a 0 to 10 score reveals follow-up questions, then the population breakdown',
    },
    category: 'feedback-view',
    tags: ['survey', 'nps', 'motion'],
    engines: ['motion', 'radix'],
    deps: ['motion'],
    demo: FbNpsSurvey,
  },
  {
    id: 'fb-rating-request',
    name: { zh: '购买后评价', en: 'Post-purchase Rating' },
    description: {
      zh: '订单摘要加星级选择，分数决定追问文案与提交后的回执',
      en: 'An order summary plus a star rating whose value picks the follow-up copy and receipt',
    },
    category: 'feedback-view',
    tags: ['rating', 'review', 'order'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbRatingRequest,
  },
  {
    id: 'fb-ticket-list',
    name: { zh: '工单列表', en: 'Support Ticket List' },
    description: {
      zh: '可搜索、可筛选、可分页的工单表格，选中后在下方展开处理时间线',
      en: 'A searchable, filterable, paginated table that reveals a handling timeline below',
    },
    category: 'feedback-view',
    tags: ['table', 'tickets', 'filter'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbTicketList,
  },
  {
    id: 'fb-help-search',
    name: { zh: '帮助中心搜索', en: 'Help Centre Search' },
    description: {
      zh: '实时过滤文章列表，无结果时切换为空状态并给出转人工入口',
      en: 'Live article filtering that swaps to an empty state with a route to a human',
    },
    category: 'feedback-view',
    tags: ['search', 'help', 'empty-state'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbHelpSearch,
  },
  {
    id: 'fb-toast-stack',
    name: { zh: '消息通知栈', en: 'Toast Notification Stack' },
    description: {
      zh: '可堆叠、可关闭、悬停暂停退场计时的通知队列预览',
      en: 'A stackable, dismissible notification queue with a hover-to-pause dwell timer',
    },
    category: 'feedback-view',
    tags: ['toast', 'motion', 'queue'],
    engines: ['motion', 'radix'],
    deps: ['motion'],
    demo: FbToastStack,
  },
  {
    id: 'fb-announcement-centre',
    name: { zh: '公告中心', en: 'Announcement Centre' },
    description: {
      zh: '按渠道分组的公告滚动列表，未读点与一键已读共享同一份状态',
      en: 'A channel-grouped scrolling list where the unread dot and mark-all share one state',
    },
    category: 'feedback-view',
    tags: ['announcement', 'read-state', 'scroll'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbAnnouncementCentre,
  },
  {
    id: 'fb-release-summary',
    name: { zh: '版本摘要卡', en: 'Release Summary Card' },
    description: {
      zh: '灰度发布步骤条加要点网格，长清单用可折叠区域展开',
      en: 'A rollout stepper, a highlights grid and a collapsible long-tail change list',
    },
    category: 'feedback-view',
    tags: ['release', 'rollout', 'expand'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbReleaseSummary,
  },
  {
    id: 'fb-satisfaction-summary',
    name: { zh: '满意度汇总', en: 'Satisfaction Summary' },
    description: {
      zh: '总分、分项进度条与用户原话并置，区间切换只改变统计口径',
      en: 'An overall score, per-area bars and verbatim quotes, with a range switch for the period',
    },
    category: 'feedback-view',
    tags: ['summary', 'breakdown', 'scores'],
    engines: ['css', 'radix'],
    deps: [],
    demo: FbSatisfactionSummary,
  },
]

export default entries
