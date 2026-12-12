import { useEffect, useMemo, useState, type ReactElement } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleDot,
  ClipboardCheck,
  Clock,
  Gauge,
  MessageSquare,
  Minus,
  Octagon,
  Pencil,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Siren,
  Square,
  Target,
  TrendingUp,
  Users,
  Wrench,
  Zap,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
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
  Progress,
  Segmented,
  Separator,
  Spinner,
} from '@/components/ui/primitives'
import { Checkbox, Field, Input, Label, Select, Textarea } from '@/components/ui/inputs'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DataTable,
  EmptyState,
  Timeline,
  type Column,
} from '@/components/ui/data'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/overlays'
import { useInterval } from '@/lib/hooks'
import { cn } from '@/lib/utils'

function StagePill({ stage }: { stage: string }): ReactElement {
  const tone =
    stage === 'Done'
      ? 'success'
      : stage === 'Review'
        ? 'warning'
        : stage === 'Blocked'
          ? 'danger'
          : stage === 'In progress'
            ? 'info'
            : 'neutral'
  return (
    <Badge tone={tone} size="sm">
      {stage}
    </Badge>
  )
}

function SectionRule({ label }: { label: string }): ReactElement {
  return <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">{label}</span>
}

interface Card2 {
  id: string
  title: string
  owner: string
  story: number
  points: number
  stage: string
  blocked?: string
}

const BOARD_CARDS: Card2[] = [
  { id: 'c1', title: 'Split the token pipeline into two stages', owner: 'Priya Raman', story: 412, points: 5, stage: 'Done' },
  { id: 'c2', title: 'Migrate icon set v4 to Lucide', owner: 'Tomás Silva', story: 418, points: 3, stage: 'In progress' },
  { id: 'c3', title: 'Backfill audit log for Q1', owner: 'Dev Rao', story: 421, points: 8, stage: 'In progress' },
  { id: 'c4', title: 'Design review: pricing table', owner: 'Lena Ortiz', story: 424, points: 2, stage: 'Review' },
  { id: 'c5', title: 'Rotate staging credentials', owner: 'Sam Whitfield', story: 427, points: 1, stage: 'Todo' },
  { id: 'c6', title: 'Localisation pass on empty states', owner: 'Lin Okafor', story: 431, points: 3, stage: 'Todo' },
  { id: 'c7', title: 'Webhook replay tool', owner: 'Dev Rao', story: 402, points: 5, stage: 'Blocked', blocked: 'Waiting on infra capacity' },
]

const BOARD_STAGES = ['Todo', 'In progress', 'Review', 'Blocked', 'Done']

const BOARD_LANES = [
  { id: 'mira', label: 'Mira Chen', initials: 'MC', capacity: 11 },
  { id: 'priya', label: 'Priya Raman', initials: 'PR', capacity: 8 },
  { id: 'dev', label: 'Dev Rao', initials: 'DR', capacity: 13 },
]

function SprintSwimlaneBoard() {
  const [cards, setCards] = useState<Card2[]>(BOARD_CARDS)
  const [mode, setMode] = useState<'owner' | 'story'>('owner')
  const [moved, setMoved] = useState('')

  const lanes =
    mode === 'owner'
      ? BOARD_LANES.map((lane) => ({
          id: lane.id,
          label: lane.label,
          initials: lane.initials,
          capacity: lane.capacity,
        }))
      : [402, 412, 418, 421].map((story) => ({ id: String(story), label: `Story ${story}`, initials: '', capacity: 0 }))

  const lanesWithCards = lanes.map((lane) => {
    const owned =
      mode === 'owner' ? cards.filter((card) => card.owner === lane.label) : cards.filter((card) => card.story === Number(lane.id))
    return { ...lane, cards: owned, points: owned.reduce((sum, card) => sum + card.points, 0) }
  })

  const overCapacity = lanesWithCards.filter((lane) => lane.points > lane.capacity)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Sprint 24 — Atlas Core</CardTitle>
              <CardDescription className="text-[13px]">
                1 Mar – 14 Mar · 31 of 38 points placed, 3 days left.
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={mode}
              onChange={setMode}
              label="Group by"
              options={[
                { value: 'owner', label: 'By owner' },
                { value: 'story', label: 'By story' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 p-4 pt-0">
          <div className="atlas-scroll-x flex gap-2 overflow-x-auto pb-1">
            {lanesWithCards.map((lane) => (
              <section
                key={lane.id}
                className="flex w-56 shrink-0 flex-col gap-2 rounded-md border border-line bg-surface-2/30 p-2.5"
                aria-label={`${lane.label}, ${lane.cards.length} cards`}
              >
                <header className="flex items-center gap-2">
                  {lane.initials.length > 0 ? <Avatar fallback={lane.initials} size={22} /> : null}
                  <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-fg">{lane.label}</span>
                  <span
                    className={cn(
                      'font-mono text-[10px] tabular-nums',
                      lane.capacity > 0 && lane.points > lane.capacity ? 'text-danger' : 'text-subtle',
                    )}
                  >
                    {lane.points}/{lane.capacity > 0 ? lane.capacity : '–'}
                  </span>
                </header>

                {lane.points > 0 && lane.capacity > 0 ? (
                  <Progress
                    value={(lane.points / lane.capacity) * 100}
                    tone={lane.points > lane.capacity ? 'danger' : lane.points === lane.capacity ? 'warning' : 'primary'}
                    className="h-1"
                  />
                ) : null}

                <ul className="space-y-1.5">
                  {lane.cards.length === 0 ? (
                    <li className="rounded-sm border border-dashed border-line px-2 py-3 text-center text-[11px] text-subtle">
                      Nothing placed
                    </li>
                  ) : (
                    lane.cards.map((card) => (
                      <li
                        key={card.id}
                        className="rounded-sm border border-line bg-surface px-2 py-2 transition-colors hover:border-line-strong"
                      >
                        <p className="text-[12px] leading-snug font-medium text-fg">{card.title}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <StagePill stage={card.stage} />
                          <span className="font-mono text-[10px] text-subtle">#{card.story}</span>
                          <span className="ml-auto font-mono text-[10px] text-subtle tabular-nums">
                            {card.points}p
                          </span>
                        </div>
                        {card.blocked ? (
                          <p className="mt-1 flex items-start gap-1 text-[10px] text-danger">
                            <AlertTriangle className="mt-0.5 size-2.5 shrink-0" />
                            {card.blocked}
                          </p>
                        ) : null}
                        <div className="mt-1.5">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                aria-label={`Move ${card.title}`}
                                className="inline-flex w-full cursor-pointer items-center justify-between rounded-xs border border-line px-1.5 py-1 text-[10px] text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
                              >
                                Move to
                                <ChevronDown className="size-3" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                              <DropdownMenuLabel>Set stage</DropdownMenuLabel>
                              {BOARD_STAGES.map((stage) => (
                                <DropdownMenuItem
                                  key={stage}
                                  disabled={stage === card.stage}
                                  onSelect={() => {
                                    setCards((prev) =>
                                      prev.map((item) => (item.id === card.id ? { ...item, stage } : item)),
                                    )
                                    setMoved(`${card.id} → ${stage}`)
                                  }}
                                >
                                  <CircleDot className="size-3.5" />
                                  {stage}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </li>
                    ))
                  )}
                </ul>
              </section>
            ))}
          </div>

          {moved.length > 0 ? (
            <p className="flex items-center gap-1.5 text-[11px] text-success">
              <CircleCheck className="size-3.5" />
              Moved {moved}.
            </p>
          ) : null}

          {overCapacity.length > 0 ? (
            <Alert tone="warning" title={`${overCapacity.length} lane over capacity`} icon={<Gauge className="mt-0.5 size-4 text-warning" />}>
              {overCapacity.map((lane) => lane.label).join(', ')} carry more points than planned. Move work or add a
              pair.
            </Alert>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

interface Issue {
  id: string
  title: string
  reporter: string
  status: string
  priority: string
}

const ISSUE_STATUSES = ['Triage', 'Open', 'In progress', 'In review', 'Done']
const INITIAL_ISSUES: Issue[] = [
  { id: 'ATL-512', title: 'CSV export drops the last row on large projects', reporter: 'Ana Duarte', status: 'Open', priority: 'High' },
  { id: 'ATL-509', title: 'Timezone shown in local time on the audit page', reporter: 'Dev Rao', status: 'In progress', priority: 'Medium' },
  { id: 'ATL-505', title: 'Keyboard focus is lost after closing a dialog', reporter: 'Lin Okafor', status: 'In review', priority: 'High' },
  { id: 'ATL-501', title: 'Docs: token namespacing is undocumented', reporter: 'Priya Raman', status: 'Triage', priority: 'Low' },
  { id: 'ATL-498', title: 'Session replay sampling rate is configurable', reporter: 'Sam Whitfield', status: 'Done', priority: 'Medium' },
]

function IssueInlineStatus() {
  const [issues, setIssues] = useState<Issue[]>(INITIAL_ISSUES)
  const [dirty, setDirty] = useState<string[]>([])
  const [saved, setSaved] = useState('')

  const columns: Column<Issue>[] = [
    {
      key: 'title',
      header: 'Issue',
      render: (issue) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-fg">{issue.title}</p>
          <p className="text-[11px] text-subtle">
            {issue.id} · {issue.reporter}
          </p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      className: 'hidden sm:table-cell',
      render: (issue) => (
        <Badge
          tone={issue.priority === 'High' ? 'danger' : issue.priority === 'Medium' ? 'warning' : 'neutral'}
          size="sm"
        >
          {issue.priority}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (issue) => (
        <Select
          size="sm"
          className="w-32"
          value={issue.status}
          onValueChange={(value) => {
            setIssues((prev) => prev.map((item) => (item.id === issue.id ? { ...item, status: value } : item)))
            setDirty((prev) => (prev.includes(issue.id) ? prev : [...prev, issue.id]))
            setSaved('')
          }}
          options={ISSUE_STATUSES.map((status) => ({ value: status, label: status }))}
        />
      ),
    },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Issue inbox</CardTitle>
              <CardDescription className="text-[13px]">
                Edit status straight in the row. Changes queue until you save.
              </CardDescription>
            </div>
            <Badge tone={dirty.length > 0 ? 'warning' : 'neutral'} size="sm">
              {dirty.length > 0 ? `${dirty.length} unsaved` : 'in sync'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <DataTable columns={columns} rows={issues} emptyLabel="No issues" empty="No issues match." />

          {saved.length > 0 ? (
            <p className="flex items-center gap-1.5 text-[11px] text-success">
              <CircleCheck className="size-3.5" />
              {saved}
            </p>
          ) : null}
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <p className="text-[11px] text-subtle">
            Statuses are append-only in the audit log — each change records the author.
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" disabled={dirty.length === 0} onClick={() => {
              setIssues(INITIAL_ISSUES)
              setDirty([])
            }}>
              Revert
            </Button>
            <Button
              size="sm"
              disabled={dirty.length === 0}
              onClick={() => {
                setSaved(`${dirty.length} status change${dirty.length === 1 ? '' : 's'} saved`)
                setDirty([])
              }}
            >
              Save changes
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

interface DiffFile {
  name: string
  added: number
  removed: number
  note: string
}

const PR_FILES: DiffFile[] = [
  { name: 'src/tokens/pipeline.ts', added: 84, removed: 31, note: 'Extraction logic moved behind a pure function.' },
  { name: 'src/tokens/__tests__/pipeline.test.ts', added: 122, removed: 0, note: 'Covers the five new failure modes.' },
  { name: 'docs/tokens/naming.md', added: 26, removed: 4, note: 'Namespace table added.' },
  { name: 'package.json', added: 2, removed: 1, note: 'Drops the runtime zod dependency.' },
]

function PullRequestDiffPanel() {
  const [files, setFiles] = useState<DiffFile[]>(PR_FILES)
  const [decision, setDecision] = useState<'none' | 'approved' | 'changes'>('none')
  const [comment, setComment] = useState('')
  const [posted, setPosted] = useState<string[]>([])

  const added = files.reduce((sum, file) => sum + file.added, 0)
  const removed = files.reduce((sum, file) => sum + file.removed, 0)
  const busFactor = Math.max(...files.map((file) => file.added + file.removed))
  const canComment = comment.trim().length >= 3

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="truncate text-[15px]">Extract the token pipeline</CardTitle>
              <CardDescription className="text-[13px]">
                <span className="font-mono text-[11px]">ATL-421</span> opened by Priya Raman · 3 reviews ·
                checks green
              </CardDescription>
            </div>
            <Badge tone={decision === 'approved' ? 'success' : decision === 'changes' ? 'warning' : 'neutral'} size="sm">
              {decision === 'approved' ? 'Approved' : decision === 'changes' ? 'Changes requested' : 'Awaiting review'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ['Files', String(files.length)],
              ['Additions', `+${added}`],
              ['Deletions', `−${removed}`],
              ['Bus factor', String(busFactor)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md border border-line bg-surface-2/40 px-2.5 py-2">
                <p className="text-[10px] tracking-wide text-subtle uppercase">{label}</p>
                <p className="font-mono text-[15px] font-medium text-fg tabular-nums">{value}</p>
              </div>
            ))}
          </div>

          <Progress value={(added / (added + removed)) * 100} tone="primary" className="h-1.5" />
          <p className="text-[11px] text-subtle">
            {Math.round((added / (added + removed)) * 100)}% additions. Biggest file:{' '}
            {files.reduce((best, file) => (file.added + file.removed > best.added + best.removed ? file : best), files[0]).name}.
          </p>

          <Separator />

          <ul className="space-y-1.5">
            {files.map((file) => (
              <li key={file.name} className="rounded-md border border-line px-2.5 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-fg">{file.name}</code>
                  <span className="font-mono text-[11px] text-success tabular-nums">+{file.added}</span>
                  <span className="font-mono text-[11px] text-danger tabular-nums">−{file.removed}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name} from the diff`}
                    onClick={() => setFiles((prev) => prev.filter((item) => item.name !== file.name))}
                    className="cursor-pointer rounded-xs p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-danger"
                  >
                    <Minus className="size-3" />
                  </button>
                </div>
                <div className="mt-1.5 flex gap-0.5" aria-hidden>
                  {Array.from({ length: Math.min(16, Math.max(file.added, file.removed)) }).map((_, index) => (
                    <span
                      key={index}
                      className={cn(
                        'h-3 w-1 rounded-[1px]',
                        index < Math.min(4, Math.round(file.added / 8)) ? 'bg-success/70' : 'bg-danger/70',
                      )}
                    />
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-subtle">{file.note}</p>
              </li>
            ))}
          </ul>

          {files.length === 0 ? (
            <p className="rounded-md border border-dashed border-line px-3 py-4 text-center text-[11px] text-subtle">
              Every file was dropped from the diff.
            </p>
          ) : null}

          <Separator label="leave a review" />

          <div className="space-y-2">
            <Textarea
              rows={3}
              value={comment}
              aria-label="Review comment"
              placeholder="Leave an inline note for the author…"
              onChange={(event) => setComment(event.target.value)}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="xs"
                disabled={!canComment}
                onClick={() => {
                  setPosted((prev) => [...prev, comment.trim()])
                  setComment('')
                }}
              >
                <MessageSquare className="size-3.5" />
                Add review note
              </Button>
              <Button
                size="xs"
                variant="secondary"
                onClick={() => setDecision(decision === 'approved' ? 'none' : 'approved')}
              >
                <Check className="size-3.5" />
                {decision === 'approved' ? 'Withdraw approval' : 'Approve'}
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => setDecision(decision === 'changes' ? 'none' : 'changes')}
              >
                <CircleAlert className="size-3.5" />
                {decision === 'changes' ? 'Withdraw request' : 'Request changes'}
              </Button>
            </div>
            {posted.length > 0 ? (
              <ul className="space-y-1.5">
                {posted.map((note, index) => (
                  <li key={`${note}-${index}`} className="flex items-start gap-2 rounded-md border border-line px-2.5 py-2">
                    <MessageSquare className="mt-0.5 size-3 shrink-0 text-subtle" />
                    <span className="min-w-0 flex-1 text-[11px] leading-relaxed text-muted">{note}</span>
                    <span className="shrink-0 font-mono text-[10px] text-subtle">
                      {posted.length - index + 1} min ago
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

interface CheckItem {
  id: string
  group: string
  label: string
  detail: string
  done: boolean
  blocking: boolean
}

const INITIAL_CHECKS: CheckItem[] = [
  { id: 'k1', group: 'Tests', label: 'Unit tests cover the new branch', detail: 'pipeline.spec.ts has 4 new cases', done: true, blocking: true },
  { id: 'k2', group: 'Tests', label: 'Snapshot for the token graph updated', detail: 'Reviewed by Dev Rao', done: true, blocking: false },
  { id: 'k3', group: 'Tests', label: 'No test depends on wall-clock time', detail: 'Flaky on CI twice last month', done: false, blocking: true },
  { id: 'k4', group: 'Accessibility', label: 'Focus order is unchanged', detail: 'Verified with a keyboard walkthrough', done: true, blocking: false },
  { id: 'k5', group: 'Accessibility', label: 'Contrast of the new badge passes AA', detail: 'Needs a design token decision', done: false, blocking: true },
  { id: 'k6', group: 'Docs', label: 'Naming table matches the code', detail: 'One alias is still undocumented', done: false, blocking: false },
]

function CodeReviewChecklist() {
  const [items, setItems] = useState<CheckItem[]>(INITIAL_CHECKS)
  const [note, setNote] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const groups = useMemo(() => {
    const map = new Map<string, CheckItem[]>()
    for (const item of items) {
      const list = map.get(item.group) ?? []
      list.push(item)
      map.set(item.group, list)
    }
    return [...map.entries()]
  }, [items])

  const total = items.length
  const done = items.filter((item) => item.done).length
  const blockingLeft = items.filter((item) => item.blocking && !item.done).length
  const canSubmit = blockingLeft === 0

  useEffect(() => {
    if (!submitting) return
    const timer = window.setTimeout(() => setSubmitting(false), 1100)
    return () => window.clearTimeout(timer)
  }, [submitting])

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Review checklist · ATL-421</CardTitle>
              <CardDescription className="text-[13px]">
                Blocking items must pass before the review can be approved.
              </CardDescription>
            </div>
            <Badge tone={blockingLeft > 0 ? 'danger' : 'success'} size="sm">
              {done}/{total} done
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <Progress value={(done / total) * 100} tone={blockingLeft > 0 ? 'warning' : 'success'} />

          <div className="space-y-3">
            {groups.map(([group, list]) => (
              <section key={group} className="rounded-md border border-line">
                <header className="flex items-center justify-between gap-2 border-b border-line bg-surface-2/50 px-3 py-2">
                  <SectionRule label={group} />
                  <span className="font-mono text-[11px] text-subtle tabular-nums">
                    {list.filter((item) => item.done).length}/{list.length}
                  </span>
                </header>
                <ul className="divide-y divide-line">
                  {list.map((item) => (
                    <li key={item.id} className="px-3 py-2.5">
                      <div className="flex items-start gap-2.5">
                        <Checkbox
                          checked={item.done}
                          className="mt-0.5"
                          aria-label={item.label}
                          onCheckedChange={(value) =>
                            setItems((prev) =>
                              prev.map((entry) =>
                                entry.id === item.id ? { ...entry, done: value === true } : entry,
                              ),
                            )
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              'flex flex-wrap items-center gap-1.5 text-[13px]',
                              item.done ? 'text-subtle line-through' : 'text-fg',
                            )}
                          >
                            {item.label}
                            {item.blocking ? (
                              <Badge tone={item.done ? 'success' : 'danger'} size="sm">
                                blocking
                              </Badge>
                            ) : null}
                          </p>
                          <p className="mt-0.5 text-[11px] text-subtle">{item.detail}</p>
                        </div>
                      </div>
                      {!item.done ? (
                        <div className="mt-2 pl-6">
                          <Input
                            className="h-7 text-[11px]"
                            value={note[item.id] ?? ''}
                            placeholder="Note for the author…"
                            aria-label={`Note for ${item.label}`}
                            onChange={(event) =>
                              setNote((prev) => ({ ...prev, [item.id]: event.target.value }))
                            }
                          />
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {blockingLeft > 0 ? (
            <Alert tone="danger" title={`${blockingLeft} blocking item${blockingLeft === 1 ? '' : 's'} left`} icon={<Octagon className="mt-0.5 size-4 text-danger" />}>
              Clear them, or ask the author for an explicit override.
            </Alert>
          ) : null}
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <p className="text-[11px] text-subtle">
            {Object.keys(note).filter((id) => (note[id] ?? '').length > 0).length} notes attached.
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => setItems(INITIAL_CHECKS)}>
              Reset
            </Button>
            <Button size="sm" disabled={!canSubmit} loading={submitting} onClick={() => setSubmitting(true)}>
              <ClipboardCheck className="size-4" />
              Approve review
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

interface ReleaseTask {
  id: string
  label: string
  owner: string
  done: boolean
  hard: boolean
}

const INITIAL_RELEASE: ReleaseTask[] = [
  { id: 'rl1', label: 'Changelog written and dated', owner: 'Lin Okafor', done: true, hard: false },
  { id: 'rl2', label: 'Migration script dry-run on staging', owner: 'Dev Rao', done: true, hard: true },
  { id: 'rl3', label: 'Rollback plan signed off by on-call', owner: 'Sam Whitfield', done: true, hard: true },
  { id: 'rl4', label: 'Support macros updated', owner: 'Ana Duarte', done: false, hard: false },
  { id: 'rl5', label: 'Load test at 2× peak traffic', owner: 'Dev Rao', done: false, hard: true },
  { id: 'rl6', label: 'Marketing blog scheduled', owner: 'Tomás Silva', done: true, hard: false },
  { id: 'rl7', label: 'Deprecation notice sent to API users', owner: 'Mira Chen', done: false, hard: true },
]

function ReleaseChecklist() {
  const [tasks, setTasks] = useState<ReleaseTask[]>(INITIAL_RELEASE)
  const [window, setWindow] = useState('thu-18')
  const [holdOpen, setHoldOpen] = useState(false)
  const [held, setHeld] = useState(false)

  const done = tasks.filter((task) => task.done).length
  const hardLeft = tasks.filter((task) => task.hard && !task.done).length
  const ready = hardLeft === 0 && !held
  const percent = Math.round((done / tasks.length) * 100)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Release v2.8.0</CardTitle>
              <CardDescription className="text-[13px]">
                Token migration · ships Thursday 18 March at 16:00 CET.
              </CardDescription>
            </div>
            <Badge tone={ready ? 'success' : 'warning'} size="sm">
              {ready ? 'Cleared for release' : `${hardLeft} hard block${hardLeft === 1 ? '' : 's'}`}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex items-end justify-between gap-3">
            <span className="font-display text-2xl font-semibold text-fg tabular-nums">{percent}%</span>
            <span className="text-[11px] text-subtle">
              {done} of {tasks.length} tasks · owner on call: Sam Whitfield
            </span>
          </div>
          <Progress value={percent} tone={ready ? 'success' : 'warning'} />

          <ul className="divide-y divide-line rounded-md border border-line">
            {tasks.map((task) => (
              <li key={task.id} className="flex items-start gap-2.5 px-3 py-2.5">
                <Checkbox
                  checked={task.done}
                  className="mt-0.5"
                  aria-label={task.label}
                  onCheckedChange={(value) =>
                    setTasks((prev) =>
                      prev.map((entry) => (entry.id === task.id ? { ...entry, done: value === true } : entry)),
                    )
                  }
                />
                <div className="min-w-0 flex-1">
                  <p className={cn('flex flex-wrap items-center gap-1.5 text-[13px]', task.done ? 'text-subtle line-through' : 'text-fg')}>
                    {task.label}
                    {task.hard ? (
                      <Badge tone={task.done ? 'success' : 'danger'} size="sm">
                        required
                      </Badge>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[11px] text-subtle">{task.owner}</p>
                </div>
              </li>
            ))}
          </ul>

          <Field label="Release window" htmlFor="ws3-release-window">
            <Select
              value={window}
              onValueChange={setWindow}
              options={[
                { value: 'thu-18', label: 'Thu 18 March, 16:00 CET' },
                { value: 'fri-19', label: 'Fri 19 March, 09:00 CET' },
                { value: 'mon-22', label: 'Mon 22 March, 09:00 CET' },
              ]}
            />
          </Field>

          {held ? (
            <Alert tone="warning" title="Release held" icon={<Clock className="mt-0.5 size-4 text-warning" />}>
              Sam Whitfield is holding the release. Cancel the hold to resume.
            </Alert>
          ) : null}
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <Button size="sm" variant="ghost" disabled={!held} onClick={() => setHeld(false)}>
            Lift hold
          </Button>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={hardLeft > 0} onClick={() => setHoldOpen(true)}>
              <Clock className="size-4" />
              Hold release
            </Button>
            <Button
              size="sm"
              disabled={!ready}
              onClick={() => setHoldOpen(false)}
            >
              <Zap className="size-4" />
              Ship v2.8.0
            </Button>
          </div>
        </CardFooter>
      </Card>

      <AlertDialog open={holdOpen} onOpenChange={setHoldOpen}>
        <AlertDialogContent>
          <div className="space-y-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-warning/15 text-warning">
              <Clock className="size-4" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-fg">Hold v2.8.0?</h2>
              <p className="text-[13px] leading-relaxed text-muted">
                The migration notice already went out to API users. A hold means a second announcement.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => setHeld(true)}>Hold release</AlertDialogAction>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

interface StandupPerson {
  id: string
  name: string
  initials: string
  yesterday: string
  today: string
  blocked: boolean
  blocker: string
}

const STANDUP_TEAM: StandupPerson[] = [
  { id: 's1', name: 'Priya Raman', initials: 'PR', yesterday: 'Shipped the pipeline extraction', today: 'Backfill audit log', blocked: false, blocker: '' },
  { id: 's2', name: 'Dev Rao', initials: 'DR', yesterday: 'Load test harness', today: 'Replay the staging migration', blocked: true, blocker: 'Needs a read-only prod replica' },
  { id: 's3', name: 'Lin Okafor', initials: 'LO', yesterday: 'Empty state copy pass', today: 'Changelog for 2.8.0', blocked: false, blocker: '' },
  { id: 's4', name: 'Tomás Silva', initials: 'TS', yesterday: 'Icon migration, 14 of 22 files', today: 'Finish icons and update the gallery', blocked: false, blocker: '' },
]

function StandupBlockers() {
  const [team, setTeam] = useState<StandupPerson[]>(STANDUP_TEAM)
  const [openId, setOpenId] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(true)
  const [wrapUp, setWrapUp] = useState(false)

  useInterval(() => setElapsed((value) => value + 1), running && !wrapUp ? 1000 : null)

  const blockers = team.filter((person) => person.blocked)
  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Daily standup</CardTitle>
              <CardDescription className="text-[13px]">
                Thursday · 09:30 CET · Platform squad. Async notes are read before the call.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[13px] text-fg tabular-nums">{clock}</span>
              <Button size="xs" variant="ghost" onClick={() => setRunning((value) => !value)}>
                {running ? <Square className="size-3" /> : <Play className="size-3" />}
                {running ? 'Pause' : 'Resume'}
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 p-4 pt-0">
          <ul className="space-y-1.5">
            {team.map((person) => (
              <li key={person.id} className="rounded-md border border-line px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Avatar fallback={person.initials} size={26} />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-fg">{person.name}</span>
                  {person.blocked ? (
                    <Badge tone="danger" size="sm">
                      <AlertTriangle className="size-3" />
                      blocked
                    </Badge>
                  ) : (
                    <Badge tone="success" size="sm">
                      clear
                    </Badge>
                  )}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                  <span className="text-subtle">Yesterday:</span> {person.yesterday}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  <span className="text-subtle">Today:</span> {person.today}
                </p>
                {person.blocked ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2 rounded-sm border border-danger/30 bg-danger/10 px-2.5 py-2">
                    <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-fg">
                      <span className="text-danger">Blocker:</span> {person.blocker}
                    </p>
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => {
                        setTeam((prev) =>
                          prev.map((entry) =>
                            entry.id === person.id ? { ...entry, blocked: false, blocker: '' } : entry,
                          ),
                        )
                        setOpenId('')
                      }}
                    >
                      <Check className="size-3" />
                      Clear
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-subtle">
              {blockers.length === 0
                ? 'No blockers. Carry on.'
                : `${blockers.length} blocker${blockers.length === 1 ? '' : 's'} need an owner before 11:00.`}
            </p>
            <Button size="xs" variant="outline" onClick={() => setWrapUp(true)}>
              <MessageSquare className="size-3.5" />
              Post to #standup
            </Button>
          </div>

          {wrapUp ? (
            <Alert tone="success" title="Posted to #standup" icon={<Check className="mt-0.5 size-4 text-success" />}>
              Four updates and {blockers.length} blocker{blockers.length === 1 ? '' : 's'} shared with Platform.
            </Alert>
          ) : null}
          {openId.length > 0 ? <span className="sr-only">Blocker panel {openId} open</span> : null}
        </CardContent>
      </Card>
    </div>
  )
}

const ONO_AGENDA = [
  'Career direction for H2',
  'Load during the platform migration',
  'Time off in April',
]

const ONO_ACTIONS = [
  { id: 'a1', text: 'Book two skip-level conversations', owner: 'Marcus Webb', done: true },
  { id: 'a2', text: 'Reassign the on-call rotation for April', owner: 'Marcus Webb', done: false },
  { id: 'a3', text: 'Share the comp bands doc', owner: 'Priya Raman', done: false },
]

function OneOnOneNotes() {
  const [mood, setMood] = useState('steady')
  const [notes, setNotes] = useState(
    'Priya wants to lead the token team rather than stay individual-contributor. Career conversation is due in April.',
  )
  const [actions, setActions] = useState(ONO_ACTIONS)
  const [agenda, setAgenda] = useState(ONO_AGENDA)
  const [savedAt, setSavedAt] = useState('')
  const [privateNote, setPrivateNote] = useState('')

  const openActions = actions.filter((action) => !action.done).length

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">1:1 · Priya Raman</CardTitle>
              <CardDescription className="text-[13px]">
                28 Feb 2026, 30 min · shared with Priya after the call.
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={mood}
              onChange={setMood}
              label="Energy"
              options={[
                { value: 'low', label: 'Low' },
                { value: 'steady', label: 'Steady' },
                { value: 'high', label: 'High' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5 p-4 pt-0">
          <div className="flex items-center gap-2.5 rounded-md border border-line bg-surface-2/40 px-3 py-2.5">
            <Avatar fallback="PR" size={34} ring />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-fg">Priya Raman</p>
              <p className="truncate text-[11px] text-subtle">Staff Engineer · Platform · 4 years at Atlas</p>
            </div>
            <Badge tone={mood === 'high' ? 'success' : mood === 'low' ? 'warning' : 'neutral'} size="sm">
              {mood}
            </Badge>
          </div>

          <div className="space-y-2">
            <SectionRule label="agenda" />
            <ul className="space-y-1.5">
              {agenda.map((item) => (
                <li key={item} className="flex items-center gap-2 rounded-md border border-line px-2.5 py-2">
                  <span className="min-w-0 flex-1 text-[12px] text-muted">{item}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${item} from the agenda`}
                    onClick={() => setAgenda((prev) => prev.filter((entry) => entry !== item))}
                    className="cursor-pointer rounded-xs p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-danger"
                  >
                    <Minus className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
            <Button
              size="xs"
              variant="outline"
              onClick={() => setAgenda((prev) => [...prev, `Topic ${prev.length + 1}`])}
            >
              <Plus className="size-3.5" />
              Add topic
            </Button>
          </div>

          <Field label="Notes" htmlFor="ws3-ono-notes" hint="Visible to both of you.">
            <Textarea
              id="ws3-ono-notes"
              rows={4}
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value)
                setSavedAt('')
              }}
            />
          </Field>

          <Separator label="action items" />

          <ul className="space-y-1.5">
            {actions.map((action) => (
              <li key={action.id} className="flex items-center gap-2.5 rounded-md border border-line px-2.5 py-2">
                <Checkbox
                  checked={action.done}
                  aria-label={action.text}
                  onCheckedChange={(value) =>
                    setActions((prev) =>
                      prev.map((entry) =>
                        entry.id === action.id ? { ...entry, done: value === true } : entry,
                      ),
                    )
                  }
                />
                <span className={cn('min-w-0 flex-1 text-[12px]', action.done ? 'text-subtle line-through' : 'text-fg')}>
                  {action.text}
                </span>
                <span className="shrink-0 text-[11px] text-subtle">{action.owner}</span>
              </li>
            ))}
          </ul>

          <Field label="Private note" htmlFor="ws3-ono-private" hint="Only visible to you. Never shared with Priya.">
            <Textarea
              id="ws3-ono-private"
              rows={2}
              className="border-dashed"
              value={privateNote}
              placeholder="Coaching thoughts, risk flags…"
              onChange={(event) => setPrivateNote(event.target.value)}
            />
          </Field>

          {savedAt.length > 0 ? (
            <p className="flex items-center gap-1.5 text-[11px] text-success">
              <CircleCheck className="size-3.5" />
              {savedAt}
            </p>
          ) : null}
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <p className="text-[11px] text-subtle">
            {openActions} open action{openActions === 1 ? '' : 's'} · last edited 2 days ago
          </p>
          <Button size="sm" onClick={() => setSavedAt('Notes shared with Priya and the notes digest.')}>
            Share notes
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

interface Objective {
  id: string
  title: string
  owner: string
  progress: number
  confidence: 'low' | 'medium' | 'high'
  krs: { label: string; current: number; target: number }[]
}

const OKRS: Objective[] = [
  {
    id: 'o1',
    title: 'Make onboarding self-serve',
    owner: 'Marcus Webb',
    progress: 68,
    confidence: 'high',
    krs: [
      { label: 'Time to first project', current: 14, target: 10 },
      { label: 'Activation rate', current: 62, target: 75 },
    ],
  },
  {
    id: 'o2',
    title: 'Cut infrastructure spend',
    owner: 'Sam Whitfield',
    progress: 41,
    confidence: 'medium',
    krs: [
      { label: 'Monthly EUR', current: 18400, target: 15000 },
      { label: 'Idle reserved capacity', current: 23, target: 10 },
    ],
  },
  {
    id: 'o3',
    title: 'Close three enterprise logos',
    owner: 'Lena Ortiz',
    progress: 33,
    confidence: 'low',
    krs: [
      { label: 'Signed contracts', current: 1, target: 3 },
      { label: 'Qualified pipeline', current: 7, target: 10 },
    ],
  },
]

function OkrTracker() {
  const [objectives, setObjectives] = useState<Objective[]>(OKRS)
  const [period, setPeriod] = useState('q1')
  const [editing, setEditing] = useState('')

  const derive = (kr: { current: number; target: number }): number =>
    Math.min(100, Math.round((kr.current / kr.target) * 100))

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Objectives and key results</CardTitle>
              <CardDescription className="text-[13px]">
                Progress is read from the key results, never typed in by hand.
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'q1', label: 'Q1 2026' },
                { value: 'q2', label: 'Q2 2026' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="space-y-2.5">
            {objectives.map((objective) => {
              const open = editing === objective.id
              return (
                <section key={objective.id} className="rounded-md border border-line">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setEditing(open ? '' : objective.id)}
                    className="flex w-full cursor-pointer items-start gap-3 px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
                  >
                    <Target className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[13px] font-medium text-fg">{objective.title}</span>
                        <Badge
                          tone={
                            objective.confidence === 'high'
                              ? 'success'
                              : objective.confidence === 'medium'
                                ? 'warning'
                                : 'danger'
                          }
                          size="sm"
                        >
                          {objective.confidence} confidence
                        </Badge>
                      </span>
                      <span className="mt-1 block text-[11px] text-subtle">{objective.owner}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-mono text-[13px] text-fg tabular-nums">{objective.progress}%</span>
                      <ChevronRight
                        className={cn(
                          'ml-auto mt-1 size-3.5 text-subtle transition-transform duration-200',
                          open && 'rotate-90',
                        )}
                      />
                    </span>
                  </button>

                  <Progress
                    value={objective.progress}
                    tone={objective.progress >= 70 ? 'success' : objective.progress >= 40 ? 'primary' : 'warning'}
                    className="mx-3 mb-1 h-1.5"
                  />

                  {open ? (
                    <div className="space-y-2 border-t border-line px-3 py-2.5">
                      {objective.krs.map((kr) => (
                        <div key={kr.label} className="space-y-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <Label className="text-[12px] text-muted">{kr.label}</Label>
                            <span className="font-mono text-[11px] text-subtle tabular-nums">
                              {kr.current} / {kr.target} · {derive(kr)}%
                            </span>
                          </div>
                          <Progress value={derive(kr)} tone="primary" className="h-1" />
                          <input
                            type="range"
                            min={0}
                            max={Math.round(kr.target * 1.2)}
                            step={1}
                            value={kr.current}
                            aria-label={`${kr.label} current value`}
                            onChange={(event) => {
                              const next = Number(event.target.value)
                              setObjectives((prev) =>
                                prev.map((entry) => {
                                  if (entry.id !== objective.id) return entry
                                  const krs = entry.krs.map((item) =>
                                    item.label === kr.label ? { ...item, current: next } : item,
                                  )
                                  const average = Math.round(
                                    krs.reduce((sum, item) => sum + derive(item), 0) / krs.length,
                                  )
                                  return { ...entry, krs, progress: average }
                                }),
                              )
                            }}
                            className="w-full cursor-pointer accent-[var(--atlas-primary)]"
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </section>
              )
            })}
          </div>

          <p className="text-[11px] text-subtle">
            {period === 'q1'
              ? 'Q1 closes 31 March. Two objectives need a confidence update this week.'
              : 'Q2 planning opens in April. Objectives carry over at their current progress.'}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

const QUARTERS = ['Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026']
const CURRENT_QUARTER = 0

const ROADMAP_ROWS = [
  {
    id: 'rm1',
    theme: 'Tokens',
    tone: 'primary' as const,
    items: [
      { quarter: 0, label: 'Pipeline v2', state: 'shipped' },
      { quarter: 1, label: 'Multi-brand themes', state: 'building' },
      { quarter: 2, label: 'Per-tenant overrides', state: 'planned' },
    ],
  },
  {
    id: 'rm2',
    theme: 'Platform',
    tone: 'accent' as const,
    items: [
      { quarter: 0, label: 'Audit log v2', state: 'shipped' },
      { quarter: 1, label: 'SCIM provisioning', state: 'building' },
      { quarter: 2, label: 'Regional failover', state: 'planned' },
      { quarter: 3, label: 'Private runners', state: 'planned' },
    ],
  },
  {
    id: 'rm3',
    theme: 'Growth',
    tone: 'success' as const,
    items: [
      { quarter: 1, label: 'Trial templates', state: 'planned' },
      { quarter: 2, label: 'In-product upgrade', state: 'planned' },
    ],
  },
]

function RoadmapTimeline() {
  const [theme, setTheme] = useState('all')
  const [hovered, setHovered] = useState('')

  const rows = theme === 'all' ? ROADMAP_ROWS : ROADMAP_ROWS.filter((row) => row.id === theme)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Product roadmap</CardTitle>
              <CardDescription className="text-[13px]">
                One row per theme. The current quarter is marked.
              </CardDescription>
            </div>
            <Select
              size="sm"
              className="w-40"
              value={theme}
              onValueChange={setTheme}
              options={[
                { value: 'all', label: 'All themes' },
                ...ROADMAP_ROWS.map((row) => ({ value: row.id, label: row.theme })),
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 p-4 pt-0">
          <div className="grid grid-cols-[6rem_repeat(4,minmax(0,1fr))] gap-1.5 text-[10px] tracking-wide text-subtle uppercase">
            <span>Theme</span>
            {QUARTERS.map((quarter, index) => (
              <span key={quarter} className={cn('text-center', index === CURRENT_QUARTER && 'text-primary')}>
                {quarter}
              </span>
            ))}
          </div>

          {rows.map((row) => (
            <div key={row.id} className="grid grid-cols-[6rem_repeat(4,minmax(0,1fr))] items-center gap-1.5">
              <span className="truncate text-[12px] font-medium text-fg">{row.theme}</span>
              {QUARTERS.map((quarter, index) => {
                const item = row.items.find((entry) => entry.quarter === index)
                return (
                  <div key={quarter} className="flex justify-center">
                    {index === CURRENT_QUARTER ? (
                      <span className="absolute" aria-hidden />
                    ) : null}
                    {item ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            aria-label={`${item.label} in ${quarter}`}
                            onMouseEnter={() => setHovered(item.label)}
                            onFocus={() => setHovered(item.label)}
                            onMouseLeave={() => setHovered('')}
                            onBlur={() => setHovered('')}
                            className={cn(
                              'w-full cursor-pointer rounded-sm border px-1.5 py-1.5 text-left text-[10px] leading-tight transition-colors',
                              item.state === 'shipped'
                                ? 'border-success/40 bg-success/10 text-success'
                                : item.state === 'building'
                                  ? 'border-warning/40 bg-warning/10 text-warning'
                                  : 'border-line bg-surface-2/40 text-muted hover:border-line-strong',
                            )}
                          >
                            {item.label}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          {item.label} · {item.state} · {quarter}
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <span className="h-[1.9rem] w-full rounded-sm border border-dashed border-line/60" aria-hidden />
                    )}
                  </div>
                )
              })}
            </div>
          ))}

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-subtle">
            {(['shipped', 'building', 'planned'] as const).map((state) => (
              <span key={state} className="flex items-center gap-1.5">
                <span
                  className={cn(
                    'size-2 rounded-full',
                    state === 'shipped' && 'bg-success',
                    state === 'building' && 'bg-warning',
                    state === 'planned' && 'bg-line-strong',
                  )}
                  aria-hidden
                />
                {state}
              </span>
            ))}
            <span className="ml-auto">{hovered.length > 0 ? hovered : 'Hover a bar for detail'}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

interface Allocation {
  id: string
  person: string
  initials: string
  project: string
  allocated: number
}

const INITIAL_ALLOCATIONS: Allocation[] = [
  { id: 'w1', person: 'Priya Raman', initials: 'PR', project: 'Token pipeline', allocated: 80 },
  { id: 'w2', person: 'Priya Raman', initials: 'PR', project: 'Incident response', allocated: 30 },
  { id: 'w3', person: 'Dev Rao', initials: 'DR', project: 'Token pipeline', allocated: 70 },
  { id: 'w4', person: 'Dev Rao', initials: 'DR', project: 'Platform migration', allocated: 50 },
  { id: 'w5', person: 'Lin Okafor', initials: 'LO', project: 'Docs and changelog', allocated: 55 },
  { id: 'w6', person: 'Tomás Silva', initials: 'TS', project: 'Brand refresh', allocated: 90 },
]

function WorkloadAllocation() {
  const [rows, setRows] = useState<Allocation[]>(INITIAL_ALLOCATIONS)

  const totals = rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.person] = (acc[row.person] ?? 0) + row.allocated
    return acc
  }, {})

  const over = Object.entries(totals).filter(([, value]) => value > 100)
  const idle = Object.entries(totals).filter(([, value]) => value < 60)

  const columns: Column<Allocation>[] = [
    {
      key: 'person',
      header: 'Person',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Avatar fallback={row.initials} size={24} />
          <span className="min-w-0 truncate text-[13px] text-fg">{row.person}</span>
        </div>
      ),
    },
    {
      key: 'project',
      header: 'Project',
      className: 'hidden sm:table-cell',
      render: (row) => <span className="text-[12px] text-muted">{row.project}</span>,
    },
    {
      key: 'allocated',
      header: 'Allocation',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <span className="hidden w-20 sm:block">
            <Progress
              value={row.allocated}
              tone={row.allocated > 60 ? 'warning' : 'primary'}
              className="h-1.5"
            />
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={row.allocated}
            aria-label={`${row.person} on ${row.project}`}
            onChange={(event) => {
              const next = Number(event.target.value)
              setRows((prev) =>
                prev.map((item) => (item.id === row.id ? { ...item, allocated: next } : item)),
              )
            }}
            className="w-24 cursor-pointer accent-[var(--atlas-primary)]"
          />
          <span className="w-10 shrink-0 text-right font-mono text-[11px] text-fg tabular-nums">
            {row.allocated}%
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <Button
          size="xs"
          variant="ghost"
          aria-label={`Remove ${row.person} from ${row.project}`}
          onClick={() => setRows((prev) => prev.filter((item) => item.id !== row.id))}
        >
          <Minus className="size-3.5" />
        </Button>
      ),
    },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Workload · Q1</CardTitle>
              <CardDescription className="text-[13px]">
                Everyone sums to 100%. Anything above is unbooked over-commitment.
              </CardDescription>
            </div>
            <Badge tone={over.length > 0 ? 'danger' : 'success'} size="sm">
              {over.length} over
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <DataTable
            columns={columns}
            rows={rows}
            emptyLabel="No allocations"
            empty={
              <EmptyState
                className="py-8"
                icon={<Users className="size-5" />}
                title="Nobody allocated"
                description="Assign someone to a project to start balancing the quarter."
              />
            }
          />

          {over.length > 0 ? (
            <Alert tone="danger" title="Over-allocated" icon={<AlertTriangle className="mt-0.5 size-4 text-danger" />}>
              {over.map(([person, value]) => `${person} at ${value}%`).join(' · ')}. Move scope or negotiate the date.
            </Alert>
          ) : null}

          {idle.length > 0 ? (
            <p className="text-[11px] text-subtle">
              Under-loaded: {idle.map(([person, value]) => `${person} at ${value}%`).join(' · ')}.
            </p>
          ) : null}
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <p className="text-[11px] text-subtle">Drag the sliders — the totals recompute immediately.</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setRows((prev) => [
                ...prev,
                {
                  id: `w${prev.length + 1}`,
                  person: 'Sam Whitfield',
                  initials: 'SW',
                  project: 'Cost review',
                  allocated: 20,
                },
              ])
            }
          >
            <Plus className="size-3.5" />
            Add allocation
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

interface Candidate {
  id: string
  name: string
  initials: string
  role: string
  stage: string
  days: number
}

const PIPELINE_STAGES = ['Applied', 'Screen', 'Interview', 'Offer']

const INITIAL_CANDIDATES: Candidate[] = [
  { id: 'cd1', name: 'Ana Ferreira', initials: 'AF', role: 'Product designer', stage: 'Interview', days: 6 },
  { id: 'cd2', name: 'Rui Marques', initials: 'RM', role: 'Design engineer', stage: 'Screen', days: 3 },
  { id: 'cd3', name: 'Hana Kobayashi', initials: 'HK', role: 'UX researcher', stage: 'Offer', days: 12 },
  { id: 'cd4', name: 'Ben Osei', initials: 'BO', role: 'Product designer', stage: 'Applied', days: 1 },
  { id: 'cd5', name: 'Clara Nowak', initials: 'CN', role: 'Brand designer', stage: 'Interview', days: 8 },
  { id: 'cd6', name: 'Diego Alvarez', initials: 'DA', role: 'Design engineer', stage: 'Offer', days: 15 },
]

function CandidatePipeline() {
  const [candidates, setCandidates] = useState<Candidate[]>(INITIAL_CANDIDATES)
  const [role, setRole] = useState('all')
  const [advanced, setAdvanced] = useState('')

  const visible =
    role === 'all' ? candidates : candidates.filter((candidate) => candidate.role === role)
  const roles = [...new Set(candidates.map((candidate) => candidate.role))]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Hiring pipeline</CardTitle>
              <CardDescription className="text-[13px]">
                Stages advance left to right. Two offers have been out over 10 days.
              </CardDescription>
            </div>
            <Select
              size="sm"
              className="w-44"
              value={role}
              onValueChange={setRole}
              options={[
                { value: 'all', label: 'All roles' },
                ...roles.map((entry) => ({ value: entry, label: entry })),
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 p-4 pt-0">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STAGES.map((stage, index) => {
              const inStage = visible.filter((candidate) => candidate.stage === stage)
              return (
                <section key={stage} className="flex flex-col gap-1.5 rounded-md border border-line bg-surface-2/30 p-2">
                  <header className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">{stage}</span>
                    <Badge tone={inStage.length > 0 ? 'primary' : 'neutral'} size="sm">
                      {inStage.length}
                    </Badge>
                  </header>
                  {inStage.length === 0 ? (
                    <p className="rounded-sm border border-dashed border-line px-2 py-3 text-center text-[10px] text-subtle">
                      Empty
                    </p>
                  ) : (
                    inStage.map((candidate) => (
                      <div key={candidate.id} className="rounded-sm border border-line bg-surface px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          <Avatar fallback={candidate.initials} size={20} />
                          <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-fg">
                            {candidate.name}
                          </span>
                          <button
                            type="button"
                            aria-label={`Archive ${candidate.name}`}
                            onClick={() => setCandidates((prev) => prev.filter((item) => item.id !== candidate.id))}
                            className="cursor-pointer rounded-xs p-0.5 text-subtle transition-colors hover:bg-surface-2 hover:text-danger"
                          >
                            <Minus className="size-3" />
                          </button>
                        </div>
                        <p className="mt-1 truncate text-[10px] text-subtle">{candidate.role}</p>
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <span
                            className={cn(
                              'text-[10px]',
                              candidate.days > 10 ? 'text-warning' : 'text-subtle',
                            )}
                          >
                            {candidate.days}d in stage
                          </span>
                          {index < PIPELINE_STAGES.length - 1 ? (
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => {
                                setCandidates((prev) =>
                                  prev.map((item) =>
                                    item.id === candidate.id
                                      ? { ...item, stage: PIPELINE_STAGES[index + 1], days: 0 }
                                      : item,
                                  ),
                                )
                                setAdvanced(`${candidate.name} → ${PIPELINE_STAGES[index + 1]}`)
                              }}
                            >
                              <ArrowRight className="size-3" />
                              Advance
                            </Button>
                          ) : (
                            <Badge tone="success" size="sm">
                              final
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </section>
              )
            })}
          </div>

          {advanced.length > 0 ? (
            <p className="flex items-center gap-1.5 text-[11px] text-success">
              <CircleCheck className="size-3.5" />
              {advanced}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

const SCORECARD_ROUNDS = [
  { id: 'r1', label: 'Portfolio review', score: 4, by: 'Lena Ortiz' },
  { id: 'r2', label: 'Systems exercise', score: 5, by: 'Priya Raman' },
  { id: 'r3', label: 'Values conversation', score: 3, by: 'Marcus Webb' },
]

function InterviewScorecard() {
  const [candidate, setCandidate] = useState('Ana Ferreira')
  const [rounds, setRounds] = useState(SCORECARD_ROUNDS)
  const [notes, setNotes] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const average = rounds.reduce((sum, round) => sum + round.score, 0) / rounds.length
  const hire = average >= 4
  const noHire = average < 3
  const canSubmit = notes.trim().length >= 5

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Interview scorecard</CardTitle>
              <CardDescription className="text-[13px]">
                Scores stay private until every interviewer has submitted.
              </CardDescription>
            </div>
            <Badge tone={submitted ? 'success' : 'warning'} size="sm">
              {submitted ? 'Submitted' : '1 of 2 pending'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <Field label="Candidate" htmlFor="ws3-scorecard-candidate">
            <Select
              value={candidate}
              onValueChange={setCandidate}
              options={[
                { value: 'Ana Ferreira', label: 'Ana Ferreira · Product designer' },
                { value: 'Clara Nowak', label: 'Clara Nowak · Brand designer' },
                { value: 'Rui Marques', label: 'Rui Marques · Design engineer' },
              ]}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-surface-2/40 px-3 py-2.5">
            <CalendarDays className="size-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-fg">Tue 3 March, 14:00 CET · 45 min</p>
              <p className="truncate text-[11px] text-subtle">Panel: Lena Ortiz, Priya Raman, Marcus Webb</p>
            </div>
            <Badge tone={hire ? 'success' : noHire ? 'danger' : 'warning'} size="sm">
              avg {average.toFixed(1)}
            </Badge>
          </div>

          <ul className="space-y-1.5">
            {rounds.map((round) => (
              <li key={round.id} className="flex flex-wrap items-center gap-2 rounded-md border border-line px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-fg">{round.label}</p>
                  <p className="truncate text-[11px] text-subtle">{round.by}</p>
                </div>
                <div className="flex items-center gap-0.5" role="radiogroup" aria-label={`Score for ${round.label}`}>
                  {[1, 2, 3, 4, 5].map((score) => (
                    <button
                      key={score}
                      type="button"
                      role="radio"
                      aria-checked={round.score === score}
                      aria-label={`${score} out of 5`}
                      onClick={() =>
                        setRounds((prev) =>
                          prev.map((item) => (item.id === round.id ? { ...item, score } : item)),
                        )
                      }
                      className={cn(
                        'flex size-6 cursor-pointer items-center justify-center rounded-sm border text-[11px] font-medium transition-colors',
                        score <= round.score
                          ? 'border-primary bg-primary-soft text-primary'
                          : 'border-line text-subtle hover:border-line-strong',
                      )}
                    >
                      {score}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-2">
            <Label htmlFor="ws3-scorecard-notes">Evidence</Label>
            <Textarea
              id="ws3-scorecard-notes"
              rows={3}
              value={notes}
              placeholder="Cite the moment that justifies each score…"
              onChange={(event) => setNotes(event.target.value)}
            />
            <p className="text-[11px] text-subtle">
              Scores without evidence are ignored in the debrief. {notes.trim().length}/5 characters minimum.
            </p>
          </div>

          <Button
            block
            disabled={!canSubmit}
            onClick={() => setSubmitted(true)}
          >
            {submitted ? <Check className="size-4" /> : <CircleCheck className="size-4" />}
            {submitted ? 'Scorecard submitted' : 'Submit scorecard'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function HealthDial({ score }: { score: number }): ReactElement {
  const tone = score >= 70 ? 'success' : score >= 45 ? 'warning' : 'danger'
  const label = score >= 70 ? 'Healthy' : score >= 45 ? 'At risk' : 'Critical'
  return (
    <div className="flex items-center gap-3">
      <span
        className={cn(
          'flex size-12 shrink-0 items-center justify-center rounded-full border-2 text-[13px] font-semibold tabular-nums',
          tone === 'success' && 'border-success/50 text-success',
          tone === 'warning' && 'border-warning/50 text-warning',
          tone === 'danger' && 'border-danger/50 text-danger',
        )}
      >
        {score}
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-fg">{label}</span>
        <span className="block text-[11px] text-subtle">Health score, weighted across 6 signals</span>
      </span>
    </div>
  )
}

function CustomerSuccessAccount() {
  const [score, setScore] = useState(58)
  const [renewalOpen, setRenewalOpen] = useState(false)
  const [term, setTerm] = useState('12')
  const [notes, setNotes] = useState('')

  const signals = [
    { label: 'Weekly active seats', value: '38 / 42', trend: 'stable', tone: 'neutral' as const },
    { label: 'API calls, 30 days', value: '1.2M', trend: '+18%', tone: 'success' as const },
    { label: 'Support tickets', value: '6 open', trend: '+3', tone: 'danger' as const },
    { label: 'Executive sponsor', value: 'Unchanged since Jan', trend: 'risk', tone: 'warning' as const },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Helio Logistics</CardTitle>
              <CardDescription className="text-[13px]">
                Scale plan · 42 seats · renews 30 April 2026 · €28.1k ARR.
              </CardDescription>
            </div>
            <Button size="xs" variant="outline" onClick={() => setRenewalOpen(true)}>
              <RefreshCw className="size-3.5" />
              Start renewal
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5 p-4 pt-0">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface-2/40 px-3 py-2.5">
            <HealthDial score={score} />
            <div className="flex items-center gap-2">
              <Button size="xs" variant="ghost" onClick={() => setScore((value) => Math.max(0, value - 5))}>
                <Minus className="size-3.5" />
              </Button>
              <Button size="xs" variant="ghost" onClick={() => setScore((value) => Math.min(100, value + 5))}>
                <Plus className="size-3.5" />
              </Button>
            </div>
          </div>

          <ul className="divide-y divide-line rounded-md border border-line">
            {signals.map((signal) => (
              <li key={signal.label} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="min-w-0 truncate text-[12px] text-muted">{signal.label}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-[12px] text-fg">{signal.value}</span>
                  <Badge tone={signal.tone} size="sm">
                    {signal.trend}
                  </Badge>
                </span>
              </li>
            ))}
          </ul>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <SectionRule label="contacts" />
              <ul className="space-y-1.5">
                {[
                  ['Tomas Beck', 'CPO · champion'],
                  ['Yara Haddad', 'Head of Platform · decision maker'],
                  ['Nils Aalto', 'Engineer · power user'],
                ].map(([name, role]) => (
                  <li key={name} className="flex items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[10px] text-muted">
                      {name
                        .split(' ')
                        .map((part) => part.charAt(0))
                        .join('')}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] text-fg">{name}</span>
                      <span className="block truncate text-[10px] text-subtle">{role}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <Field label="CSM note" htmlFor="ws3-cs-note">
              <Textarea
                id="ws3-cs-note"
                rows={4}
                value={notes}
                placeholder="Latest from the 26 Feb check-in…"
                onChange={(event) => setNotes(event.target.value)}
              />
            </Field>
          </div>

          {notes.trim().length > 0 ? (
            <p className="text-[11px] text-subtle">
              Note saved to the account timeline · {notes.trim().split(/\s+/).length} words.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Dialog open={renewalOpen} onOpenChange={setRenewalOpen} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">Renew Helio Logistics</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <Field label="Term" htmlFor="ws3-renew-term">
              <Select
                value={term}
                onValueChange={setTerm}
                options={[
                  { value: '12', label: '12 months · €28.1k' },
                  { value: '24', label: '24 months · €52.4k, 10% off' },
                  { value: '36', label: '36 months · €74.6k, 15% off' },
                ]}
              />
            </Field>
            <Alert tone="warning" title="Two risks to raise on the call">
              Support volume is up 3 tickets since January, and the executive sponsor has not joined a review since
              December.
            </Alert>
            <p className="text-[13px] leading-relaxed">
              Health is {score}. Renewal desk flags anything under 60 for a save plan before the quote goes out.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button size="sm" variant="ghost" onClick={() => setRenewalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => setRenewalOpen(false)}>
              Create renewal plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface EscalationStep {
  time: string
  title: string
  description: string
}

function SupportEscalation() {
  const [severity, setSeverity] = useState('SEV-2')
  const [steps, setSteps] = useState<EscalationStep[]>([
    { time: '09:04', title: 'Ticket opened by support', description: 'Customer reports exports hanging at 99%.' },
    { time: '09:31', title: 'Triaged to SEV-2', description: 'Two other accounts reported the same symptom.' },
    { time: '10:02', title: 'Engineering paged', description: 'Dev Rao and Priya Raman joined the bridge.' },
    { time: '11:15', title: 'Root cause identified', description: 'A queue consumer was OOM-killed after the 08:00 deploy.' },
  ])
  const [escalateOpen, setEscalateOpen] = useState(false)
  const [note, setNote] = useState('')

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">SUP-4821 · Export stuck at 99%</CardTitle>
              <CardDescription className="text-[13px]">
                Helio Logistics and 2 others · open 4h 12m · first response 27 min.
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={severity}
              onChange={setSeverity}
              options={[
                { value: 'SEV-1', label: 'SEV-1' },
                { value: 'SEV-2', label: 'SEV-2' },
                { value: 'SEV-3', label: 'SEV-3' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5 p-4 pt-0">
          <Alert
            tone={severity === 'SEV-1' ? 'danger' : severity === 'SEV-2' ? 'warning' : 'info'}
            title={`${severity} · ${severity === 'SEV-1' ? '15' : severity === 'SEV-2' ? '30' : '120'} minute response target`}
            icon={<Siren className="mt-0.5 size-4" />}
          >
            {severity === 'SEV-1'
              ? 'Escalated to the incident commander. Executive updates every 30 minutes.'
              : severity === 'SEV-2'
                ? 'On-call is engaged and the bridge is open. Next customer update in 46 minutes.'
                : 'Handled during business hours with no paging required.'}
          </Alert>

          <Timeline items={steps} />

          <div className="space-y-2">
            <Label htmlFor="ws3-escalation-note">Add a timeline entry</Label>
            <Input
              id="ws3-escalation-note"
              value={note}
              placeholder="Rollback started, queue draining…"
              onChange={(event) => setNote(event.target.value)}
            />
            <div className="flex items-center gap-2">
              <Button
                size="xs"
                disabled={note.trim().length < 4}
                onClick={() => {
                  const now = new Date()
                  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
                  setSteps((prev) => [
                    ...prev,
                    { time, title: 'Update from support', description: note.trim() },
                  ])
                  setNote('')
                }}
              >
                <Plus className="size-3.5" />
                Add entry
              </Button>
              <span className="text-[11px] text-subtle">Entries are timestamped automatically.</span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <p className="text-[11px] text-subtle">{steps.length} entries · last update 8 minutes ago.</p>
          <Button size="sm" variant="secondary" onClick={() => setEscalateOpen(true)}>
            <TrendingUp className="size-4" />
            Escalate
          </Button>
        </CardFooter>
      </Card>

      <AlertDialog open={escalateOpen} onOpenChange={setEscalateOpen}>
        <AlertDialogContent>
          <div className="space-y-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-danger/15 text-danger">
              <Siren className="size-4" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-fg">Escalate to SEV-1?</h2>
              <p className="text-[13px] leading-relaxed text-muted">
                The incident commander is paged, support stops replying on this ticket, and all customer comms switch
                to the SEV-1 template.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <AlertDialogCancel>Stay at {severity}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setSeverity('SEV-1')
                  setEscalateOpen(false)
                  setSteps((prev) => [
                    ...prev,
                    { time: 'now', title: 'Escalated to SEV-1', description: 'Incident commander Ana Duarte paged.' },
                  ])
                }}
              >
                Escalate to SEV-1
              </AlertDialogAction>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function Sparkline({ points, tone = 'primary' }: { points: number[]; tone?: 'primary' | 'warning' | 'success' }): ReactElement {
  const max = Math.max(...points)
  const min = Math.min(...points)
  const span = max - min === 0 ? 1 : max - min
  const path = points
    .map((value, index) => {
      const x = (index / (points.length - 1)) * 100
      const y = 28 - ((value - min) / span) * 24
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-8 w-full" role="img" aria-label="trend">
      <path
        d={path}
        fill="none"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn(
          'stroke-current',
          tone === 'primary' && 'text-primary',
          tone === 'warning' && 'text-warning',
          tone === 'success' && 'text-success',
        )}
      />
    </svg>
  )
}

function IncidentDashboard() {
  const [range, setRange] = useState('24h')
  const [commander, setCommander] = useState('')

  const metrics = [
    { label: 'Open incidents', value: '3', delta: '−2', tone: 'success' as const, points: [5, 6, 4, 5, 3, 4, 3] },
    { label: 'Mean time to acknowledge', value: '4m 12s', delta: '+38s', tone: 'warning' as const, points: [2, 2, 3, 4, 4, 5, 6] },
    { label: 'Mean time to resolve', value: '1h 48m', delta: '−12m', tone: 'success' as const, points: [7, 6, 6, 5, 4, 4, 3] },
    { label: 'Error budget left', value: '71%', delta: '+3%', tone: 'success' as const, points: [6, 6, 5, 5, 5, 6, 6] },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Incident response</CardTitle>
              <CardDescription className="text-[13px]">
                SLO burn, response times, and what is still open right now.
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={range}
              onChange={setRange}
              options={[
                { value: '24h', label: '24h' },
                { value: '7d', label: '7 days' },
                { value: '30d', label: '30 days' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label} className="rounded-md border border-line bg-surface-2/40 px-3 py-2">
                <p className="text-[10px] tracking-wide text-subtle uppercase">{metric.label}</p>
                <p className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono text-[15px] font-medium text-fg tabular-nums">{metric.value}</span>
                  <Badge tone={metric.tone} size="sm">
                    {metric.delta}
                  </Badge>
                </p>
                <div className="mt-1.5">
                  <Sparkline points={metric.points} tone={metric.tone === 'warning' ? 'warning' : metric.tone === 'success' ? 'success' : 'primary'} />
                </div>
              </div>
            ))}
          </div>

          <Separator label="open now" />

          <ul className="space-y-1.5">
            {[
              { id: 'i1', title: 'Exports stuck at 99%', sev: 'SEV-2', owner: 'Dev Rao', age: '4h 12m' },
              { id: 'i2', title: 'EU login latency above SLO', sev: 'SEV-3', owner: 'Sam Whitfield', age: '11h' },
              { id: 'i3', title: 'Webhook retries doubled', sev: 'SEV-3', owner: 'Priya Raman', age: '2d 3h' },
            ].map((incident) => (
              <li key={incident.id} className="flex flex-wrap items-center gap-2 rounded-md border border-line px-3 py-2">
                <Radio
                  className={cn(
                    'size-3.5 shrink-0',
                    incident.sev === 'SEV-2' ? 'text-warning' : 'text-subtle',
                  )}
                />
                <span className="min-w-0 flex-1 truncate text-[12px] text-fg">{incident.title}</span>
                <Badge tone={incident.sev === 'SEV-2' ? 'warning' : 'neutral'} size="sm">
                  {incident.sev}
                </Badge>
                <span className="shrink-0 text-[11px] text-subtle">{incident.owner}</span>
                <span className="w-14 shrink-0 text-right font-mono text-[11px] text-subtle tabular-nums">
                  {incident.age}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-2/40 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-fg">
                {commander.length > 0 ? `${commander} is incident commander` : 'No incident commander assigned'}
              </p>
              <p className="mt-0.5 text-[11px] text-subtle">
                {commander.length > 0
                  ? 'Driving the bridge until the incident closes.'
                  : 'One is required for any SEV-1 or SEV-2.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-40">
                <Select
                  size="sm"
                  value={commander}
                  onValueChange={setCommander}
                  options={[
                    { value: '', label: 'Unassigned' },
                    { value: 'Ana Duarte', label: 'Ana Duarte' },
                    { value: 'Marcus Webb', label: 'Marcus Webb' },
                  ]}
                />
              </div>
              <Button
                size="xs"
                variant="secondary"
                disabled={commander.length === 0}
                onClick={() => setCommander('')}
              >
                Clear
              </Button>
            </div>
          </div>

          <p className="text-[11px] text-subtle">
            Figures cover {range === '24h' ? 'the last 24 hours' : `the last ${range === '7d' ? '7 days' : '30 days'}`},
            excluding the 12 March data-centre maintenance window.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

interface RunbookStep {
  id: string
  command: string
  description: string
  done: boolean
  manual: boolean
}

const INITIAL_RUNBOOK: RunbookStep[] = [
  { id: 'rb1', command: 'atlasctl status --region eu', description: 'Confirm the region is serving traffic.', done: false, manual: false },
  { id: 'rb2', command: 'atlasctl drain --queue exports --wait', description: 'Stop new export jobs before touching consumers.', done: false, manual: false },
  { id: 'rb3', command: 'restart exports-consumer-2', description: 'OOM-killed worker. The restart is safe to repeat.', done: false, manual: false },
  { id: 'rb4', command: 'Confirm queue depth under 1k', description: 'Watch for 5 minutes. Depth should fall steadily.', done: false, manual: true },
  { id: 'rb5', command: 'atlasctl undrain --queue exports', description: 'Return capacity. Announce recovery in #ops.', done: false, manual: false },
]

function RunbookSteps() {
  const [steps, setSteps] = useState<RunbookStep[]>(INITIAL_RUNBOOK)
  const [running, setRunning] = useState(false)
  const [cursor, setCursor] = useState(0)
  const [log, setLog] = useState<string[]>([])

  useEffect(() => {
    if (!running) return
    if (cursor >= steps.length) {
      const finish = window.setTimeout(() => setRunning(false), 400)
      return () => window.clearTimeout(finish)
    }
    const step = steps[cursor]
    const timer = window.setTimeout(() => {
      setSteps((prev) =>
        prev.map((item) => (item.id === step.id ? { ...item, done: true } : item)),
      )
      setLog((prev) => [...prev, step.manual ? `✔ ${step.command} (manual)` : `$ ${step.command}`])
      setCursor((value) => value + 1)
    }, step.manual ? 900 : 700)
    return () => window.clearTimeout(timer)
  }, [running, cursor, steps])

  const done = steps.filter((step) => step.done).length
  const complete = done === steps.length

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Runbook · export consumer OOM</CardTitle>
              <CardDescription className="text-[13px]">
                Linked to SUP-4821 · owned by Platform · last run 28 Feb by Dev Rao.
              </CardDescription>
            </div>
            <Badge tone={complete ? 'success' : running ? 'warning' : 'neutral'} size="sm">
              {complete ? 'complete' : running ? 'running' : `${done}/${steps.length}`}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <Progress value={(done / steps.length) * 100} tone={complete ? 'success' : 'primary'} />

          <ol className="space-y-1.5">
            {steps.map((step, index) => (
              <li
                key={step.id}
                className={cn(
                  'flex items-start gap-2.5 rounded-md border px-3 py-2',
                  step.done ? 'border-success/30 bg-success/5' : 'border-line',
                  running && index === cursor && !step.done ? 'border-primary bg-primary-soft/40' : '',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                    step.done ? 'bg-success/20 text-success' : 'bg-surface-2 text-subtle',
                  )}
                >
                  {step.done ? <Check className="size-3" /> : index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5">
                    <code className="font-mono text-[11px] text-fg">{step.command}</code>
                    {step.manual ? (
                      <Badge tone="info" size="sm">
                        manual
                      </Badge>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[11px] text-subtle">{step.description}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Mark ${step.command} as ${step.done ? 'not done' : 'done'}`}
                  onClick={() => {
                    setSteps((prev) =>
                      prev.map((item) => (item.id === step.id ? { ...item, done: !item.done } : item)),
                    )
                    setCursor(0)
                  }}
                  className="cursor-pointer rounded-xs p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  <Pencil className="size-3.5" />
                </button>
              </li>
            ))}
          </ol>

          {log.length > 0 ? (
            <div className="rounded-md border border-line bg-bg-alt/70 p-2.5">
              <pre className="atlas-code overflow-x-auto text-[11px] text-muted">
                {log.join('\n')}
              </pre>
            </div>
          ) : null}

          <Collapsible className="rounded-md border border-line">
            <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-muted transition-colors hover:text-fg">
              Before you start
              <ChevronDown className="size-3.5 text-subtle" />
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-1.5 px-3 pb-2.5 text-[11px] leading-relaxed text-subtle">
              <p>
                You need write access to the exports namespace and the on-call bridge to be open. The drain step
                blocks new jobs but does not stop in-flight ones — wait for the queue to empty first.
              </p>
              <p>If depth does not fall within 5 minutes, page the Platform lead instead of restarting again.</p>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <p className="text-[11px] text-subtle">
            {complete ? 'Every step confirmed. Post the outcome to SUP-4821.' : 'Running a step marks it done automatically.'}
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => { setSteps(INITIAL_RUNBOOK); setCursor(0); setLog([]) }}>
              Reset
            </Button>
            <Button size="sm" disabled={running || complete} onClick={() => setRunning(true)}>
              {running ? <Spinner className="text-primary" /> : <Wrench className="size-4" />}
              {running ? 'Running…' : 'Run runbook'}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'ws3-sprint-swimlanes',
    name: { zh: '冲刺看板泳道', en: 'Sprint Board With Swimlanes' },
    description: { zh: '按人或故事分组的看板泳道，标注每条泳道的点数负载', en: 'A board grouped into owner or story lanes with per-lane point load' },
    category: 'workspace',
    tags: ['board', 'planning', 'lanes'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-avatar', '@radix-ui/react-dropdown-menu', '@radix-ui/react-progress'],
    demo: SprintSwimlaneBoard,
  },
  {
    id: 'ws3-issue-inline-status',
    name: { zh: '问题列表内联状态', en: 'Issue List With Inline Status' },
    description: { zh: '表格内直接改状态，脏数据计数后统一保存或回滚', en: 'Status edited inside the row, counted as dirty, then saved or reverted' },
    category: 'workspace',
    tags: ['table', 'issues', 'inline-edit'],
    engines: ['radix'],
    deps: ['@radix-ui/react-select'],
    demo: IssueInlineStatus,
  },
  {
    id: 'ws3-pr-diff-summary',
    name: { zh: '合并请求差异面板', en: 'Pull Request Diff Summary' },
    description: { zh: '按文件汇总增删与体积，附带评审意见与批准动作', en: 'Per-file additions, deletions and bus factor with review notes and a decision' },
    category: 'workspace',
    tags: ['review', 'diff', 'pull-request'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-tooltip'],
    demo: PullRequestDiffPanel,
  },
  {
    id: 'ws3-review-checklist',
    name: { zh: '代码评审清单', en: 'Code Review Checklist' },
    description: { zh: '分组清单带阻断项，未通过阻断项无法批准', en: 'A grouped checklist whose blocking items gate the approve action' },
    category: 'workspace',
    tags: ['review', 'checklist', 'gating'],
    engines: ['radix'],
    deps: ['@radix-ui/react-checkbox', '@radix-ui/react-progress'],
    demo: CodeReviewChecklist,
  },
  {
    id: 'ws3-release-checklist',
    name: { zh: '发布清单与进度', en: 'Release Checklist With Progress' },
    description: { zh: '发布进度百分比、必过项与发布窗口，可挂起发布', en: 'Release progress with required items, a release window, and a hold action' },
    category: 'workspace',
    tags: ['release', 'checklist', 'progress'],
    engines: ['radix'],
    deps: ['@radix-ui/react-checkbox', '@radix-ui/react-alert-dialog', '@radix-ui/react-select'],
    demo: ReleaseChecklist,
  },
  {
    id: 'ws3-standup-blockers',
    name: { zh: '站会阻塞项', en: 'Standup Notes With Blockers' },
    description: { zh: '逐人昨日今日记录，阻塞项可当场清除并统计', en: 'Yesterday and today per person, with blockers cleared inline and counted' },
    category: 'workspace',
    tags: ['standup', 'team', 'blockers'],
    engines: ['radix'],
    deps: ['@radix-ui/react-avatar'],
    demo: StandupBlockers,
  },
  {
    id: 'ws3-one-on-one-notes',
    name: { zh: '一对一见面记录', en: 'One On One Notes' },
    description: { zh: '议程、共享笔记、私密笔记与行动项分离的双层记录', en: 'Agenda, shared notes, a private note and action items kept separate' },
    category: 'workspace',
    tags: ['notes', '1on1', 'team'],
    engines: ['radix'],
    deps: ['@radix-ui/react-checkbox', '@radix-ui/react-collapsible'],
    demo: OneOnOneNotes,
  },
  {
    id: 'ws3-okr-tracker',
    name: { zh: 'OKR 进度追踪', en: 'OKR Tracker' },
    description: { zh: '进度由关键结果推导，滑杆调整后自动重算百分比', en: 'Progress derived from key results and recomputed as the sliders move' },
    category: 'workspace',
    tags: ['okr', 'progress', 'goals'],
    engines: ['radix'],
    deps: ['@radix-ui/react-progress', '@radix-ui/react-collapsible'],
    demo: OkrTracker,
  },
  {
    id: 'ws3-roadmap-timeline',
    name: { zh: '季度路线图', en: 'Roadmap Timeline By Quarter' },
    description: { zh: '按主题分行的季度时间线，标记当前季度与状态色', en: 'A quarter grid per theme with the current quarter marked and status colours' },
    category: 'workspace',
    tags: ['roadmap', 'timeline', 'planning'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-tooltip', '@radix-ui/react-select'],
    demo: RoadmapTimeline,
  },
  {
    id: 'ws3-workload-allocation',
    name: { zh: '人力分配表', en: 'Workload Allocation Table' },
    description: { zh: '滑杆调整分配比例，按人汇总并标出超载与闲载', en: 'Allocation sliders summed per person, flagging over- and under-booked' },
    category: 'workspace',
    tags: ['capacity', 'table', 'planning'],
    engines: ['radix'],
    deps: ['@radix-ui/react-avatar', '@radix-ui/react-progress'],
    demo: WorkloadAllocation,
  },
  {
    id: 'ws3-candidate-pipeline',
    name: { zh: '候选人流程看板', en: 'Candidate Pipeline Board' },
    description: { zh: '按角色过滤的四阶段招聘看板与阶段停留天数', en: 'A four-stage hiring board with role filtering and days-in-stage' },
    category: 'workspace',
    tags: ['hiring', 'board', 'recruiting'],
    engines: ['radix'],
    deps: ['@radix-ui/react-avatar', '@radix-ui/react-select'],
    demo: CandidatePipeline,
  },
  {
    id: 'ws3-interview-scorecard',
    name: { zh: '面试评分卡', en: 'Interview Scorecard' },
    description: { zh: '多轮评分与证据文本齐备后才能提交，提交后锁定', en: 'Multiple scored rounds that unlock submission once evidence is written' },
    category: 'workspace',
    tags: ['hiring', 'scorecard', 'interview'],
    engines: ['radix'],
    deps: ['@radix-ui/react-select'],
    demo: InterviewScorecard,
  },
  {
    id: 'ws3-success-account',
    name: { zh: '客户成功账户页', en: 'Customer Success Account' },
    description: { zh: '健康度分值与信号列表，加上续约周期与风险提示', en: 'A health score with signal breakdown, renewal term and risk flags' },
    category: 'workspace',
    tags: ['customer', 'health', 'renewal'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog', '@radix-ui/react-select'],
    demo: CustomerSuccessAccount,
  },
  {
    id: 'ws3-support-escalation',
    name: { zh: '支持升级时间线', en: 'Support Escalation Timeline' },
    description: { zh: '可切换严重级别的时间线，支持写入升级确认步骤', en: 'A switchable-severity timeline with an escalation confirmation step' },
    category: 'workspace',
    tags: ['support', 'timeline', 'escalation'],
    engines: ['radix'],
    deps: ['@radix-ui/react-alert-dialog'],
    demo: SupportEscalation,
  },
  {
    id: 'ws3-incident-dashboard',
    name: { zh: '事故响应看板', en: 'Incident Response Dashboard' },
    description: { zh: '响应指标与迷你趋势线，开放事故与指挥人分配', en: 'Response metrics with sparklines, open incidents and commander assignment' },
    category: 'workspace',
    tags: ['incident', 'metrics', 'dashboard'],
    engines: ['svg', 'radix'],
    deps: ['@radix-ui/react-progress', '@radix-ui/react-select'],
    demo: IncidentDashboard,
  },
  {
    id: 'ws3-runbook-steps',
    name: { zh: '运行手册步骤', en: 'Runbook Page With Steps' },
    description: { zh: '可逐条执行的命令步骤，运行后写入输出日志', en: 'Ordered command steps that execute one by one and write a run log' },
    category: 'workspace',
    tags: ['runbook', 'ops', 'steps'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-progress', '@radix-ui/react-collapsible'],
    demo: RunbookSteps,
  },
]

export default entries