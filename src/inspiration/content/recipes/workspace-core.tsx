import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Archive,
  ArrowRight,
  AtSign,
  Bell,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  CornerDownRight,
  FileText,
  Folder,
  GraduationCap,
  GripVertical,
  Hash,
  Image,
  KeyRound,
  LayoutGrid,
  Link,
  ListTodo,
  Lock,
  Mail,
  MessageCircle,
  Mic,
  MicOff,
  Monitor,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Play,
  Plus,
  Rows3,
  Search,
  Send,
  ShieldCheck,
  Smile,
  Star,
  Timer,
  Upload,
  UserPlus,
  Users,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { useInterval } from '@/lib/hooks'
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
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
  TabsContent,
  TabsList,
  TabsTrigger,
  Timeline,
  type Column,
} from '@/components/ui/data'

function mix(variable: string, percent: number): string {
  return `color-mix(in oklab, var(${variable}) ${percent}%, var(--atlas-surface))`
}

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

interface Card_ {
  id: string
  title: string
  tag: string
  tone: 'neutral' | 'primary' | 'accent' | 'warning' | 'danger'
  assignee: string
  due: string
  comments: number
  points: number
}

interface Column_ {
  id: string
  name: string
  limit: number
}

const BOARD_COLUMNS: Column_[] = [
  { id: 'backlog', name: 'Backlog', limit: 8 },
  { id: 'progress', name: 'In progress', limit: 4 },
  { id: 'review', name: 'Review', limit: 3 },
]

const BOARD_CARDS: Record<string, Card_[]> = {
  backlog: [
    { id: 'k1', title: 'Support row-level security filters', tag: 'Platform', tone: 'accent', assignee: 'Tomas Silva', due: 'Apr 18', comments: 4, points: 5 },
    { id: 'k2', title: 'Migrate audit log to cold storage', tag: 'Infra', tone: 'neutral', assignee: 'Marcus Webb', due: 'Apr 24', comments: 1, points: 3 },
    { id: 'k3', title: 'Add CSV streaming to export API', tag: 'API', tone: 'primary', assignee: 'Priya Raman', due: 'Apr 26', comments: 7, points: 5 },
  ],
  progress: [
    { id: 'k4', title: 'Rewrite permission resolver for speed', tag: 'Platform', tone: 'danger', assignee: 'Marcus Webb', due: 'Mar 21', comments: 12, points: 8 },
    { id: 'k5', title: 'Presence cursor in document editor', tag: 'Editor', tone: 'primary', assignee: 'Lena Ortiz', due: 'Mar 24', comments: 5, points: 5 },
  ],
  review: [
    { id: 'k6', title: 'Usage-based billing preview', tag: 'Billing', tone: 'warning', assignee: 'Dana Kim', due: 'Mar 18', comments: 9, points: 8 },
  ],
}

const TAG_TONE: Record<Card_['tone'], string> = {
  neutral: 'bg-surface-2 text-muted',
  primary: 'bg-primary-soft text-primary',
  accent: 'bg-accent-soft text-accent',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/15 text-danger',
}

function ProjectBoard() {
  const [board, setBoard] = useState(BOARD_CARDS)
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const [view, setView] = useState<'board' | 'list'>('board')
  const [filter, setFilter] = useState('all')

  const total = Object.values(board).reduce((sum, items) => sum + items.length, 0)
  const points = Object.values(board)
    .flat()
    .filter((card) => filter === 'all' || card.tag === filter)

  const move = (cardId: string, target: string): void => {
    setBoard((current) => {
      const source = Object.keys(current).find(
        (key) => current[key].some((card) => card.id === cardId),
      )
      if (!source || source === target) return current
      const card = current[source].find((item) => item.id === cardId)
      if (!card) return current
      return {
        ...current,
        [source]: current[source].filter((item) => item.id !== cardId),
        [target]: [...current[target], card],
      }
    })
  }

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate font-display text-sm font-semibold text-fg">Atlas 4.0</h3>
          <Badge tone="primary" size="sm" className="tabular-nums">
            Sprint 24
          </Badge>
          <span className="flex -space-x-1.5">
            {['Lena Ortiz', 'Marcus Webb', 'Priya Raman'].map((person) => (
              <HoverCard key={person}>
                <HoverCardTrigger>
                  <span className="inline-flex">
                    <Avatar fallback={initials(person)} size={22} ring />
                  </span>
                </HoverCardTrigger>
                <HoverCardContent className="w-56">
                  <p className="text-[13px] font-medium text-fg">{person}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    Active in this sprint · 4 cards assigned
                  </p>
                </HoverCardContent>
              </HoverCard>
            ))}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Select
            size="sm"
            className="w-28"
            value={filter}
            onValueChange={setFilter}
            options={[
              { value: 'all', label: 'All teams' },
              { value: 'Platform', label: 'Platform' },
              { value: 'Billing', label: 'Billing' },
              { value: 'Editor', label: 'Editor' },
            ]}
          />
          <Segmented
            size="sm"
            value={view}
            onChange={setView}
            options={[
              { value: 'board', label: <LayoutGrid className="size-3.5" aria-hidden /> },
              { value: 'list', label: <Rows3 className="size-3.5" aria-hidden /> },
            ]}
          />
        </div>
      </div>

      {view === 'board' ? (
        <div className="grid gap-2 sm:grid-cols-3">
          {BOARD_COLUMNS.map((column) => {
            const items = board[column.id]
            const load = Math.round((items.length / column.limit) * 100)
            return (
              <div
                key={column.id}
                onDragOver={(event) => {
                  event.preventDefault()
                  setOver(column.id)
                }}
                onDragLeave={() => setOver((value) => (value === column.id ? null : value))}
                onDrop={() => {
                  if (dragging) move(dragging, column.id)
                  setDragging(null)
                  setOver(null)
                }}
                className={cn(
                  'flex min-h-40 flex-col gap-1.5 rounded-lg border border-line bg-surface p-2 transition-colors duration-200',
                  over === column.id && 'border-primary bg-primary-soft/40',
                )}
              >
                <div className="flex items-center justify-between gap-1.5 px-0.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-medium text-fg">
                    {column.name}
                    <span className="font-mono text-[10px] text-subtle tabular-nums">{items.length}</span>
                  </span>
                  <Progress
                    value={load}
                    className="h-1 w-10"
                    tone={load > 90 ? 'danger' : load > 70 ? 'warning' : 'primary'}
                  />
                </div>
                <AnimatePresence initial={false}>
                  {items.map((card) => (
                    <motion.article
                      key={card.id}
                      layout
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      draggable
                      onDragStart={() => setDragging(card.id)}
                      onDragEnd={() => {
                        setDragging(null)
                        setOver(null)
                      }}
                      className={cn(
                        'group flex cursor-grab flex-col gap-1.5 rounded-md border border-line bg-surface-2/70 p-2 transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-sm active:cursor-grabbing',
                        dragging === card.id && 'opacity-50',
                      )}
                    >
                      <div className="flex items-start gap-1.5">
                        <GripVertical
                          className="mt-0.5 size-3 shrink-0 text-subtle opacity-0 transition-opacity group-hover:opacity-100"
                          aria-hidden
                        />
                        <p className="min-w-0 flex-1 text-[12px] leading-snug font-medium text-fg">
                          {card.title}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pl-4">
                        <span
                          className={cn(
                            'rounded-xs px-1.5 py-0.5 text-[10px] font-medium',
                            TAG_TONE[card.tone],
                          )}
                        >
                          {card.tag}
                        </span>
                        <span className="flex items-center gap-1 font-mono text-[10px] text-subtle">
                          <MessageCircle className="size-2.5" aria-hidden />
                          {card.comments}
                        </span>
                        <span className="flex items-center gap-1 font-mono text-[10px] text-subtle">
                          <Star className="size-2.5" aria-hidden />
                          {card.points}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1.5 pl-4">
                        <span className="flex items-center gap-1.5">
                          <Avatar fallback={initials(card.assignee)} size={18} />
                          <span className="text-[10px] text-subtle">{card.due}</span>
                        </span>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="size-5 opacity-0 transition-opacity group-hover:opacity-100"
                              aria-label={`Actions for ${card.title}`}
                            >
                              <MoreHorizontal className="size-3" aria-hidden />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>Open card</DropdownMenuItem>
                            <DropdownMenuItem>Move to sprint 25</DropdownMenuItem>
                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger>Priority</DropdownMenuSubTrigger>
                              <DropdownMenuSubContent>
                                <DropdownMenuItem>Highest</DropdownMenuItem>
                                <DropdownMenuItem>High</DropdownMenuItem>
                                <DropdownMenuItem>Normal</DropdownMenuItem>
                              </DropdownMenuSubContent>
                            </DropdownMenuSub>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem destructive>Archive card</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </motion.article>
                  ))}
                </AnimatePresence>
                <Button
                  variant="ghost"
                  size="xs"
                  className="mt-auto justify-start text-subtle"
                  onClick={() =>
                    setBoard((current) => ({
                      ...current,
                      [column.id]: [
                        ...current[column.id],
                        {
                          id: `${column.id}-${current[column.id].length}`,
                          title: 'Untitled card',
                          tag: 'Platform',
                          tone: 'neutral',
                          assignee: 'Lena Ortiz',
                          due: 'Unscheduled',
                          comments: 0,
                          points: 1,
                        },
                      ],
                    }))
                  }
                >
                  <Plus className="size-3" aria-hidden />
                  Add card
                </Button>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          {points.map((card) => (
            <div
              key={card.id}
              className="flex items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-2"
            >
              <Star className="size-3.5 shrink-0 text-subtle" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-[12px] text-fg">{card.title}</span>
              <Badge tone="neutral" size="sm">
                {card.tag}
              </Badge>
              <span className="hidden font-mono text-[10px] text-subtle sm:inline">{card.due}</span>
              <Avatar fallback={initials(card.assignee)} size={20} />
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-[11px] text-subtle">
        <span className="tabular-nums">
          {total} cards · {points.reduce((sum, card) => sum + card.points, 0)} story points
        </span>
        <span className="flex items-center gap-1.5">
          <CalendarDays className="size-3.5" aria-hidden />
          Sprint ends Mar 28
        </span>
      </div>
    </div>
  )
}

interface Task {
  id: string
  title: string
  project: string
  assignee: string
  due: string
  priority: 'P0' | 'P1' | 'P2'
  done: boolean
  overdue: boolean
}

const TASKS: Task[] = [
  { id: 't1', title: 'Re-run backfill for tenant 4471', project: 'Atlas', assignee: 'Dana Kim', due: 'Overdue 2d', priority: 'P0', done: false, overdue: true },
  { id: 't2', title: 'Review PR 2841 · permission resolver', project: 'Atlas', assignee: 'Marcus Webb', due: 'Today', priority: 'P0', done: false, overdue: false },
  { id: 't3', title: 'Draft Q2 pricing one-pager', project: 'Growth', assignee: 'Priya Raman', due: 'Today', priority: 'P1', done: false, overdue: false },
  { id: 't4', title: 'Ship editor presence cursors', project: 'Editor', assignee: 'Lena Ortiz', due: 'Tomorrow', priority: 'P1', done: false, overdue: false },
  { id: 't5', title: 'Rotate staging credentials', project: 'Infra', assignee: 'Tomas Silva', due: 'Mar 22', priority: 'P2', done: false, overdue: false },
  { id: 't6', title: 'Publish SOC2 evidence bundle', project: 'Atlas', assignee: 'Dana Kim', due: 'Mar 19', priority: 'P1', done: true, overdue: false },
  { id: 't7', title: 'Triage 14 inbound support tickets', project: 'Support', assignee: 'Lena Ortiz', due: 'Mar 18', priority: 'P2', done: true, overdue: false },
]

const PRIORITY_TONE: Record<Task['priority'], 'danger' | 'warning' | 'neutral'> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'neutral',
}

function TaskList() {
  const [rows, setRows] = useState(TASKS)
  const [scope, setScope] = useState('mine')
  const [query, setQuery] = useState('')
  const [grouping, setGrouping] = useState('due')
  const [page, setPage] = useState(0)

  const term = query.trim().toLowerCase()
  const visible = rows.filter((task) => {
    if (scope === 'mine' && task.assignee !== 'Lena Ortiz') return false
    if (scope === 'open' && task.done) return false
    return task.title.toLowerCase().includes(term)
  })

  const pageSize = 4
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize))
  const safePage = Math.min(page, pageCount - 1)
  const paged = visible.slice(safePage * pageSize, safePage * pageSize + pageSize)

  const completed = rows.filter((task) => task.done).length
  const progress = Math.round((completed / rows.length) * 100)

  const groups = useMemo(() => {
    const buckets: Record<string, Task[]> = { Overdue: [], Today: [], Upcoming: [], Done: [] }
    for (const task of paged) {
      if (task.done) buckets.Done.push(task)
      else if (task.overdue) buckets.Overdue.push(task)
      else if (task.due === 'Today') buckets.Today.push(task)
      else buckets.Upcoming.push(task)
    }
    return buckets
  }, [paged])

  const toggle = (id: string): void => {
    setRows((current) =>
      current.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    )
  }

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <Segmented
          size="sm"
          value={scope}
          onChange={(value) => {
            setScope(value)
            setPage(0)
          }}
          options={[
            { value: 'mine', label: 'My tasks' },
            { value: 'open', label: 'All open' },
            { value: 'all', label: 'Everything' },
          ]}
        />
        <div className="flex items-center gap-1.5">
          <div className="relative min-w-0">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tasks"
              className="h-8 w-40 pl-8 text-[12px]"
            />
          </div>
          <Select
            size="sm"
            className="w-28"
            value={grouping}
            onValueChange={setGrouping}
            options={[
              { value: 'due', label: 'Group by due' },
              { value: 'project', label: 'Group by project' },
              { value: 'assignee', label: 'Group by owner' },
            ]}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex items-center gap-2 border-b border-line bg-surface-2/50 px-3 py-2">
          <Progress value={progress} className="h-1.5 max-w-40" />
          <span className="font-mono text-[11px] text-muted tabular-nums">
            {completed}/{rows.length} done
          </span>
          <span className="ml-auto text-[11px] text-subtle">
            Press <Kbd>J</Kbd> then <Kbd>K</Kbd> to move
          </span>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="Nothing here"
            description="No task matches the current filter and search."
            action={
              <Button
                size="xs"
                variant="soft"
                onClick={() => {
                  setQuery('')
                  setScope('all')
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          Object.entries(groups).map(([name, items]) =>
            items.length === 0 ? null : (
              <div key={name}>
                <div className="flex items-center gap-2 bg-surface-2/30 px-3 py-1.5">
                  <span
                    className={cn(
                      'text-[10px] font-semibold tracking-[0.12em] uppercase',
                      name === 'Overdue' ? 'text-danger' : 'text-subtle',
                    )}
                  >
                    {name}
                  </span>
                  <span className="font-mono text-[10px] text-subtle tabular-nums">{items.length}</span>
                </div>
                <ul>
                  {items.map((task) => (
                    <li
                      key={task.id}
                      className="group flex items-center gap-2.5 border-b border-line px-3 py-2 transition-colors last:border-b-0 hover:bg-surface-2/60"
                    >
                      <Checkbox
                        checked={task.done}
                        onCheckedChange={() => toggle(task.id)}
                        aria-label={`Mark ${task.title} as done`}
                      />
                      <span
                        className={cn(
                          'min-w-0 flex-1 truncate text-[12px]',
                          task.done ? 'text-subtle line-through' : 'text-fg',
                        )}
                      >
                        {task.title}
                      </span>
                      <Badge tone="neutral" size="sm" className="hidden sm:inline-flex">
                        {task.project}
                      </Badge>
                      <Badge tone={PRIORITY_TONE[task.priority]} size="sm">
                        {task.priority}
                      </Badge>
                      <span
                        className={cn(
                          'hidden w-16 shrink-0 text-right font-mono text-[10px] tabular-nums sm:block',
                          task.overdue && !task.done ? 'text-danger' : 'text-subtle',
                        )}
                      >
                        {task.due}
                      </span>
                      <HoverCard>
                        <HoverCardTrigger>
                          <span className="inline-flex shrink-0">
                            <Avatar fallback={initials(task.assignee)} size={22} />
                          </span>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-52">
                          <p className="text-[13px] font-medium text-fg">{task.assignee}</p>
                          <p className="mt-0.5 text-xs text-muted">
                            Owner of {task.title.toLowerCase()} in {task.project}
                          </p>
                        </HoverCardContent>
                      </HoverCard>
                    </li>
                  ))}
                </ul>
              </div>
            ),
          )
        )}
      </div>

      {visible.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
          <span className="flex items-center gap-1.5 text-[11px] text-subtle">
            <ListTodo className="size-3.5" aria-hidden />
            Grouping: {grouping === 'due' ? 'due date' : grouping}
          </span>
          <Pagination
            page={page}
            pageCount={pageCount}
            onChange={setPage}
            className="text-[11px]"
          />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-subtle">
        <span className="tabular-nums">
          {visible.length} shown of {rows.length} · page {page + 1} of {pageCount}
        </span>
        <span className="flex items-center gap-1.5">
          <UserPlus className="size-3.5" aria-hidden />
          4 active assignees
        </span>
      </div>
    </div>
  )
}

const EDITOR_BLOCKS = [
  { tag: 'h1', text: 'Rolling out row-level security', body: 'Every table in Atlas now supports a policy predicate, evaluated inside the query planner rather than after the scan.' },
  { tag: 'p', text: 'The resolver caches compiled policies for 60 seconds per tenant. A cold cache adds roughly 4 ms to the first statement, which we absorb on the connection handshake.' },
  { tag: 'callout', text: 'Policies are enforced on the read path and on background jobs. Exports inherit the policy of the session that started them, so a CSV can never leak a row the user cannot see.' },
  { tag: 'h2', text: 'Migration notes' },
]

const PRESENCE = [
  { name: 'Marcus Webb', initials: 'MW', slot: 'Resolver' },
  { name: 'Dana Kim', initials: 'DK', slot: 'Policy cache' },
  { name: 'Tomas Silva', initials: 'TS', slot: 'Reviewing' },
]

function DocumentEditor() {
  const [title, setTitle] = useState('Row-level security rollout plan')
  const [body, setBody] = useState(
    'Every table in Atlas now supports a policy predicate, evaluated inside the query planner rather than after the scan.',
  )
  const [active, setActive] = useState('p')
  const [follow, setFollow] = useState(true)
  const [saved, setSaved] = useState(true)
  const [open, setOpen] = useState<string | null>('b2')
  const [zoom, setZoom] = useState(100)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const edit = (setter: (value: string) => void, value: string): void => {
    setter(value)
    setSaved(false)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaved(true), 1100)
  }

  return (
    <div className="w-full overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2/40 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <FileText className="size-3.5 shrink-0 text-subtle" aria-hidden />
          <span className="truncate font-mono text-[11px] text-subtle">docs/atl-142/rollout.md</span>
          <Badge tone={saved ? 'success' : 'warning'} size="sm" className="shrink-0">
            {saved ? 'Saved' : 'Saving…'}
          </Badge>
        </div>
        <div className="flex items-center gap-1.5">
          <SwitchField
            label="Follow"
            checked={follow}
            onCheckedChange={setFollow}
            className="py-0 text-[11px]"
          />
          <span className="flex -space-x-1.5">
            {PRESENCE.map((person) => (
              <Tooltip key={person.initials}>
                <TooltipTrigger>
                  <span className="relative inline-flex">
                    <Avatar fallback={person.initials} size={22} ring />
                    <span className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full border border-surface bg-success" />
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  {person.name} · editing {person.slot}
                </TooltipContent>
              </Tooltip>
            ))}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Document options">
                <MoreHorizontal className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>History</DropdownMenuLabel>
              <DropdownMenuItem>Version history</DropdownMenuItem>
              <DropdownMenuItem>Copy link to section</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked onCheckedChange={() => undefined}>
                Notify followers
              </DropdownMenuCheckboxItem>
              <DropdownMenuItem destructive>Move to archive</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 border-b border-line px-2 py-1.5">
        <div className="flex items-center gap-0.5">
          {[
            { id: 'p', label: 'Body' },
            { id: 'h2', label: 'H2' },
            { id: 'quote', label: 'Quote' },
            { id: 'code', label: 'Code' },
          ].map((block) => (
            <button
              key={block.id}
              type="button"
              onClick={() => setActive(block.id)}
              className={cn(
                'cursor-pointer rounded-sm px-2 py-1 text-[11px] font-medium transition-colors',
                active === block.id
                  ? 'bg-primary-soft text-primary'
                  : 'text-muted hover:bg-surface-2 hover:text-fg',
              )}
            >
              {block.label}
            </button>
          ))}
        </div>
        <Separator orientation="vertical" className="h-4" />
        <Select
          size="sm"
          className="w-24"
          value={String(zoom)}
          onValueChange={(value) => setZoom(Number(value))}
          options={[
            { value: '90', label: '90%' },
            { value: '100', label: '100%' },
            { value: '120', label: '120%' },
          ]}
        />
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="xs">
            <Pencil className="size-3" aria-hidden />
            Suggest
          </Button>
          <Button size="xs" variant="soft">
            <Play className="size-3" aria-hidden />
            Preview
          </Button>
        </div>
      </div>

      <div className="grid gap-0 sm:grid-cols-[1fr_10rem]">
        <div className="min-w-0 p-4">
          <Input
            value={title}
            onChange={(event) => edit(setTitle, event.target.value)}
            className="h-auto border-0 bg-transparent p-0 font-display text-lg font-semibold tracking-tight shadow-none focus:ring-0"
          />
          <div className="mt-2 flex items-center gap-2 text-[11px] text-subtle">
            <Avatar fallback="LO" size={18} />
            <span>Lena Ortiz</span>
            <span aria-hidden>·</span>
            <Clock className="size-3" aria-hidden />
            <span>edited 40s ago</span>
          </div>
          <div className="mt-4 flex flex-col gap-3">
            {EDITOR_BLOCKS.map((block) => {
              if (block.tag === 'h2') {
                return (
                  <h3
                    key={block.text}
                    className="font-display text-sm font-semibold tracking-tight text-fg"
                  >
                    {block.text}
                  </h3>
                )
              }
              if (block.tag === 'callout') {
                return (
                  <div
                    key={block.tag}
                    className="rounded-md border border-info/30 bg-info/10 p-2.5 text-[12px] text-muted"
                  >
                    {block.text}
                  </div>
                )
              }
              return null
            })}
            <Textarea
              value={body}
              onChange={(event) => edit(setBody, event.target.value)}
              rows={4}
              className="resize-none border-0 bg-transparent p-0 text-[13px] leading-relaxed shadow-none focus:ring-0"
            />
          </div>
        </div>

        <aside className="flex flex-col gap-2 border-t border-line bg-surface-2/30 p-3 sm:border-t-0 sm:border-l">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-semibold tracking-[0.12em] text-subtle uppercase">
              Comments
            </span>
            <Badge tone="neutral" size="sm" className="tabular-nums">
              2
            </Badge>
          </div>
          {[
            { id: 'b1', who: 'Dana Kim', text: 'Cache TTL of 60s is fine for us.' },
            { id: 'b2', who: 'Marcus Webb', text: 'Push the migration before the billing freeze on Apr 2.' },
          ].map((comment) => (
            <div
              key={comment.id}
              className={cn(
                'rounded-md border p-2 transition-colors',
                open === comment.id ? 'border-primary bg-primary-soft/40' : 'border-line bg-surface',
              )}
            >
              <button
                type="button"
                onClick={() => setOpen(open === comment.id ? null : comment.id)}
                className="flex w-full cursor-pointer items-center gap-1.5 text-left"
              >
                <Avatar fallback={initials(comment.who)} size={18} />
                <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-fg">
                  {comment.who}
                </span>
                <ChevronDown
                  className={cn(
                    'size-3 shrink-0 text-subtle transition-transform',
                    open === comment.id && 'rotate-180',
                  )}
                  aria-hidden
                />
              </button>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{comment.text}</p>
            </div>
          ))}
          <Button variant="ghost" size="xs" className="justify-start text-subtle">
            <MessageCircle className="size-3" aria-hidden />
            Reply
          </Button>
          <Separator />
          <div className="flex flex-col gap-1.5 text-[11px] text-subtle">
            <span className="flex items-center justify-between">
              <span>Words</span>
              <span className="font-mono tabular-nums">{body.split(' ').length}</span>
            </span>
            <span className="flex items-center justify-between">
              <span>Readers</span>
              <span className="flex -space-x-1.5">
                {['LO', 'MW', 'DK'].map((person) => (
                  <Avatar key={person} fallback={person} size={16} ring />
                ))}
              </span>
            </span>
            <span className="flex items-center justify-between">
              <span>Zoom</span>
              <span className="font-mono tabular-nums">{zoom}%</span>
            </span>
          </div>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-[11px] text-subtle">
        <span className="flex items-center gap-1.5">
          <Users className="size-3.5" aria-hidden />
          3 people editing
        </span>
        <span className="flex items-center gap-1.5">
          <Lock className="size-3" aria-hidden />
          Internal · Northwind only
        </span>
      </div>
    </div>
  )
}

interface Reply {
  id: string
  who: string
  text: string
  at: string
}

interface Comment {
  id: string
  who: string
  anchor: string
  at: string
  text: string
  resolved: boolean
  replies: Reply[]
}

const THREAD: Comment[] = [
  {
    id: 'm1',
    who: 'Dana Kim',
    anchor: '§ Cache invalidation',
    at: '09:12',
    text: 'Sixty seconds feels long when a policy is edited. Can we drop to fifteen and measure the query cost hit?',
    resolved: false,
    replies: [
      { id: 'r1', who: 'Marcus Webb', text: 'Agreed, fifteen is fine below 5k rows.', at: '09:24' },
      { id: 'r2', who: 'Dana Kim', text: 'Benchmarked: 1.8 ms added at p95. Doing it.', at: '09:31' },
    ],
  },
  {
    id: 'm2',
    who: 'Tomas Silva',
    anchor: '§ Export behaviour',
    at: 'Yesterday',
    text: 'Exports should re-check the policy at write time, not just at read time. Filing a follow-up.',
    resolved: true,
    replies: [{ id: 'r3', who: 'Lena Ortiz', text: 'Tracked in ATL-1421.', at: 'Yesterday' }],
  },
  {
    id: 'm3',
    who: 'Priya Raman',
    anchor: '§ Rollout plan',
    at: 'Mar 17',
    text: 'Can we stage the rollout behind a flag per tenant rather than globally?',
    resolved: false,
    replies: [],
  },
]

function CommentThread() {
  const [threads, setThreads] = useState(THREAD)
  const [filter, setFilter] = useState('open')
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState<string | null>('m1')

  const visible = threads.filter((thread) =>
    filter === 'all' ? true : filter === 'open' ? !thread.resolved : thread.resolved,
  )
  const open = threads.filter((thread) => !thread.resolved).length

  const toggleResolve = (id: string): void => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === id ? { ...thread, resolved: !thread.resolved } : thread,
      ),
    )
  }

  const addReply = (id: string): void => {
    const text = draft.trim()
    if (!text) return
    setThreads((current) =>
      current.map((thread) =>
        thread.id === id
          ? {
              ...thread,
              replies: [
                ...thread.replies,
                { id: `${id}-${thread.replies.length}`, who: 'Lena Ortiz', text, at: 'now' },
              ],
            }
          : thread,
      ),
    )
    setDraft('')
  }

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-center justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Comment thread</CardTitle>
          <p className="mt-1 text-[12px] text-muted tabular-nums">
            {open} open · {threads.length - open} resolved
          </p>
        </div>
        <Segmented
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'open', label: 'Open' },
            { value: 'resolved', label: 'Resolved' },
            { value: 'all', label: 'All' },
          ]}
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-4 pb-3">
        {visible.length === 0 ? (
          <EmptyState
            title="Thread is clear"
            description="Every comment in this view is resolved."
            icon={<Check className="size-5" aria-hidden />}
          />
        ) : (
          visible.map((thread) => {
            const isReplying = replyTo === thread.id
            return (
              <div
                key={thread.id}
                className={cn(
                  'rounded-md border p-2.5 transition-colors',
                  thread.resolved ? 'border-line bg-surface-2/30' : 'border-line bg-surface-2/50',
                )}
              >
                <div className="flex items-start gap-2">
                  <Avatar fallback={initials(thread.who)} size={26} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] font-medium text-fg">{thread.who}</span>
                      <span className="font-mono text-[10px] text-subtle">{thread.at}</span>
                      <Badge tone="neutral" size="sm" className="font-mono">
                        {thread.anchor}
                      </Badge>
                      {thread.resolved ? (
                        <Badge tone="success" size="sm">
                          resolved
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">{thread.text}</p>
                  </div>
                  <Toggle
                    tone="primary"
                    aria-label={thread.resolved ? 'Reopen thread' : 'Resolve thread'}
                    pressed={thread.resolved}
                    onPressedChange={() => toggleResolve(thread.id)}
                  />
                </div>

                {thread.replies.length > 0 ? (
                  <Collapsible defaultOpen>
                    <CollapsibleTrigger className="mt-2 flex items-center gap-1 text-[11px] text-muted transition-colors hover:text-primary">
                      <ChevronDown className="size-3" aria-hidden />
                      {thread.replies.length} repl{thread.replies.length > 1 ? 'ies' : 'y'}
                    </CollapsibleTrigger>
                    <CollapsibleContent className="flex flex-col gap-2 pt-2">
                      {thread.replies.map((reply) => (
                        <div key={reply.id} className="flex items-start gap-2 pl-4">
                          <CornerDownRight className="mt-1 size-3 shrink-0 text-subtle" aria-hidden />
                          <Avatar fallback={initials(reply.who)} size={20} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-medium text-fg">{reply.who}</span>
                              <span className="font-mono text-[10px] text-subtle">{reply.at}</span>
                            </div>
                            <p className="text-[11px] leading-relaxed text-muted">{reply.text}</p>
                          </div>
                        </div>
                      ))}
                    </CollapsibleContent>
                  </Collapsible>
                ) : null}

                {isReplying && !thread.resolved ? (
                  <div className="mt-2 flex flex-col gap-1.5">
                    <Textarea
                      rows={2}
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder={`Reply to ${thread.who}…`}
                      className="text-[12px]"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <Button size="xs" variant="ghost" onClick={() => setDraft('')}>
                        Discard
                      </Button>
                      <Button size="xs" onClick={() => addReply(thread.id)}>
                        <Send className="size-3" aria-hidden />
                        Reply
                      </Button>
                    </div>
                  </div>
                ) : null}

                {!isReplying && !thread.resolved ? (
                  <Button
                    variant="ghost"
                    size="xs"
                    className="mt-1.5 -ml-1 text-subtle"
                    onClick={() => setReplyTo(thread.id)}
                  >
                    <CornerDownRight className="size-3" aria-hidden />
                    Reply
                  </Button>
                ) : null}
              </div>
            )
          })
        )}
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="text-[11px] text-subtle">
          Mention with <Kbd>@</Kbd>
        </span>
        <Button variant="soft" size="xs">
          Resolve all
        </Button>
      </CardFooter>
    </Card>
  )
}

type NodeKind = 'folder' | 'doc' | 'sheet' | 'image' | 'figma'

interface FileNode {
  id: string
  name: string
  kind: NodeKind
  size: string
  edited: string
  owner: string
  shared: boolean
}

const NODE_META: Record<NodeKind, { icon: ReactElement; tone: string }> = {
  folder: { icon: <Folder className="size-4" aria-hidden />, tone: 'text-primary' },
  doc: { icon: <FileText className="size-4" aria-hidden />, tone: 'text-info' },
  sheet: { icon: <LayoutGrid className="size-4" aria-hidden />, tone: 'text-success' },
  image: { icon: <Image className="size-4" aria-hidden />, tone: 'text-accent' },
  figma: { icon: <Monitor className="size-4" aria-hidden />, tone: 'text-accent' },
}

const TREE: Record<string, FileNode[]> = {
  'Product': [
    { id: 'd1', name: 'Atlas 4.0 roadmap', kind: 'doc', size: '412 KB', edited: '12 min ago', owner: 'Lena Ortiz', shared: true },
    { id: 'd2', name: 'Design critique notes', kind: 'doc', size: '96 KB', edited: '2 hours ago', owner: 'Tomas Silva', shared: true },
    { id: 'd3', name: 'Q2 funnel targets', kind: 'sheet', size: '1.2 MB', edited: 'Yesterday', owner: 'Priya Raman', shared: false },
  ],
  'Design': [
    { id: 'f1', name: 'Presence cursors', kind: 'figma', size: '8.4 MB', edited: '34 min ago', owner: 'Tomas Silva', shared: true },
    { id: 'f2', name: 'Empty states v3', kind: 'image', size: '3.1 MB', edited: 'Mar 16', owner: 'Dana Kim', shared: true },
    { id: 'f3', name: 'Icon set 2026', kind: 'folder', size: '—', edited: 'Mar 12', owner: 'Tomas Silva', shared: false },
    { id: 'f4', name: 'Spacing audit', kind: 'doc', size: '54 KB', edited: 'Mar 11', owner: 'Lena Ortiz', shared: true },
  ],
  'Engineering': [
    { id: 'e1', name: 'Schema migrations', kind: 'folder', size: '—', edited: '1 hour ago', owner: 'Marcus Webb', shared: true },
    { id: 'e2', name: 'Incident 2026-03-14.md', kind: 'doc', size: '22 KB', edited: 'Mar 14', owner: 'Marcus Webb', shared: true },
    { id: 'e3', name: 'Load test results', kind: 'sheet', size: '4.8 MB', edited: 'Mar 13', owner: 'Dana Kim', shared: false },
    { id: 'e4', name: 'Oncall handover.png', kind: 'image', size: '780 KB', edited: 'Mar 09', owner: 'Lena Ortiz', shared: false },
  ],
}

const STORAGE = { used: 68, total: '250 GB' }

function FileBrowser() {
  const [path, setPath] = useState<string[]>(['Northwind', 'Shared'])
  const [mode, setMode] = useState<'grid' | 'list'>('grid')
  const [selected, setSelected] = useState<string[]>(['f1'])
  const [sort, setSort] = useState('name')
  const [viewing, setViewing] = useState<string | null>(null)

  const nodes = TREE[path[path.length - 1]] ?? []
  const ordered = [...nodes].sort((a, b) => {
    if (sort === 'edited') return a.edited.localeCompare(b.edited)
    if (sort === 'size') return Number.parseFloat(b.size) - Number.parseFloat(a.size)
    return a.name.localeCompare(b.name)
  })
  const crumb = path[path.length - 1]
  const inspected = nodes.find((node) => node.id === viewing)

  const toggle = (id: string): void => {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-2 p-4 pb-3">
        <div className="flex items-center gap-1">
          {path.map((segment, index) => (
            <div key={segment} className="flex min-w-0 items-center gap-1">
              {index > 0 ? (
                <ChevronRight className="size-3 shrink-0 text-subtle" aria-hidden />
              ) : null}
              <button
                type="button"
                onClick={() => setPath(path.slice(0, index + 1))}
                className={cn(
                  'cursor-pointer truncate rounded-sm px-1 py-0.5 text-[12px] transition-colors',
                  index === path.length - 1
                    ? 'font-medium text-fg'
                    : 'text-muted hover:bg-surface-2 hover:text-fg',
                )}
              >
                {segment}
              </button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <Input
              placeholder={`Search in ${crumb}`}
              className="h-8 pl-8 text-[12px]"
              onChange={() => undefined}
            />
          </div>
          <Button variant="secondary" size="sm">
            <Upload className="size-3.5" aria-hidden />
            Upload
          </Button>
          <Segmented
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'grid', label: <LayoutGrid className="size-3.5" aria-hidden /> },
              { value: 'list', label: <ListTodo className="size-3.5" aria-hidden /> },
            ]}
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-4 pb-3">
        <div className="flex items-center gap-2">
          <Checkbox
            checked={selected.length === ordered.length && ordered.length > 0}
            indeterminate={selected.length > 0 && selected.length < ordered.length}
            onCheckedChange={(checked) => setSelected(checked === true ? ordered.map((n) => n.id) : [])}
            aria-label="Select all files"
          />
          <span className="text-[11px] text-subtle tabular-nums">
            {selected.length} of {ordered.length} selected
          </span>
          <Select
            size="sm"
            className="ml-auto w-24"
            value={sort}
            onValueChange={setSort}
            options={[
              { value: 'name', label: 'Name' },
              { value: 'edited', label: 'Edited' },
              { value: 'size', label: 'Size' },
            ]}
          />
          <Sheet modal={false}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="xs"
                disabled={selected.length !== 1}
                onClick={() => setViewing(selected[0] ?? null)}
              >
                Details
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle className="font-display text-sm font-semibold text-fg">
                  {inspected?.name ?? 'File details'}
                </SheetTitle>
                <div className="flex items-center gap-1.5">
                  <Badge tone="neutral" size="sm">
                    {inspected?.size ?? '—'}
                  </Badge>
                  <Badge tone="info" size="sm">
                    {inspected?.kind ?? 'file'}
                  </Badge>
                </div>
              </SheetHeader>
              <SheetBody className="flex flex-col gap-3">
                <Field label="Who has access" hint="Inherited from the Product folder">
                  <div className="flex items-center gap-2 rounded-md border border-line p-2">
                    <span className="flex -space-x-1.5">
                      {['LO', 'MW', 'DK'].map((person) => (
                        <Avatar key={person} fallback={person} size={22} ring />
                      ))}
                    </span>
                    <span className="text-[11px] text-muted">Everyone at Northwind can view</span>
                  </div>
                </Field>
                <Field label="Link expiry">
                  <Select
                    size="sm"
                    value="30"
                    onValueChange={() => undefined}
                    options={[
                      { value: '7', label: '7 days' },
                      { value: '30', label: '30 days' },
                      { value: 'never', label: 'Never' },
                    ]}
                  />
                </Field>
                <Timeline
                  items={[
                    { time: '34 min ago', title: 'Edited by Tomas Silva' },
                    { time: 'Yesterday', title: 'Comment added by Dana Kim' },
                    { time: 'Mar 12', title: 'Created by Lena Ortiz' },
                  ]}
                />
              </SheetBody>
              <SheetFooter className="flex items-center justify-between gap-2">
                <Button variant="secondary" size="sm">
                  <Archive className="size-3.5" aria-hidden />
                  Archive
                </Button>
                <Button size="sm">Download</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>

        {ordered.length === 0 ? (
          <EmptyState
            title="Folder is empty"
            description="Drop files here or upload from your machine."
            icon={<Folder className="size-5" aria-hidden />}
          />
        ) : mode === 'grid' ? (
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {ordered.map((node) => (
              <ContextMenu key={node.id}>
                <ContextMenuTrigger asChild>
                  <button
                    type="button"
                    onClick={() => (node.kind === 'folder' ? setPath([...path, node.name]) : setViewing(node.id))}
                    onDoubleClick={() => toggle(node.id)}
                    className={cn(
                      'flex cursor-pointer flex-col items-start gap-1.5 rounded-md border p-2 text-left transition-[border-color,background-color] duration-200',
                      selected.includes(node.id)
                        ? 'border-primary bg-primary-soft/40'
                        : 'border-line bg-surface-2/40 hover:border-line-strong',
                    )}
                  >
                    <span className={NODE_META[node.kind].tone}>{NODE_META[node.kind].icon}</span>
                    <span className="line-clamp-2 w-full text-[11px] leading-snug font-medium text-fg">
                      {node.name}
                    </span>
                    <span className="flex w-full items-center gap-1">
                      <span className="font-mono text-[10px] text-subtle">{node.size}</span>
                      {node.shared ? (
                        <Users className="ml-auto size-2.5 text-subtle" aria-hidden />
                      ) : null}
                    </span>
                  </button>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <ContextMenuItem onSelect={() => setViewing(node.id)}>Open</ContextMenuItem>
                  <ContextMenuItem>Share link</ContextMenuItem>
                  <ContextMenuItem>Rename</ContextMenuItem>
                  <ContextMenuItem destructive>Move to trash</ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            ))}
          </div>
        ) : (
          <ul className="overflow-hidden rounded-md border border-line">
            {ordered.map((node) => (
              <li
                key={node.id}
                className="flex items-center gap-2 border-b border-line px-2.5 py-2 last:border-b-0 hover:bg-surface-2/60"
              >
                <Checkbox
                  checked={selected.includes(node.id)}
                  onCheckedChange={() => toggle(node.id)}
                  aria-label={`Select ${node.name}`}
                />
                <span className={NODE_META[node.kind].tone}>{NODE_META[node.kind].icon}</span>
                <button
                  type="button"
                  onClick={() => setViewing(node.id)}
                  className="min-w-0 flex-1 cursor-pointer truncate text-left text-[12px] text-fg hover:text-primary"
                >
                  {node.name}
                </button>
                <span className="hidden font-mono text-[10px] text-subtle sm:inline">{node.size}</span>
                <Avatar fallback={initials(node.owner)} size={18} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-2 p-3">
        <div className="flex items-center gap-2">
          <Progress value={STORAGE.used} tone="accent" className="h-1.5" />
          <span className="shrink-0 font-mono text-[10px] text-subtle tabular-nums">
            {STORAGE.used}% of {STORAGE.total}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-subtle">Northwind Design · 42 members</span>
          <Button variant="ghost" size="xs">
            <Plus className="size-3" aria-hidden />
            New folder
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

interface Participant {
  id: string
  name: string
  muted: boolean
  camera: boolean
  speaking: boolean
  pinned: boolean
}

const INITIAL_PARTICIPANTS: Participant[] = [
  { id: 'p1', name: 'Lena Ortiz', muted: false, camera: true, speaking: true, pinned: true },
  { id: 'p2', name: 'Marcus Webb', muted: true, camera: true, speaking: false, pinned: false },
  { id: 'p3', name: 'Dana Kim', muted: false, camera: false, speaking: false, pinned: false },
  { id: 'p4', name: 'Priya Raman', muted: true, camera: true, speaking: false, pinned: false },
  { id: 'p5', name: 'Tomas Silva', muted: false, camera: true, speaking: false, pinned: false },
  { id: 'p6', name: 'You', muted: true, camera: false, speaking: false, pinned: false },
]

function VideoCallPanel() {
  const [people, setPeople] = useState(INITIAL_PARTICIPANTS)
  const [seconds, setSeconds] = useState(1438)
  const [captions, setCaptions] = useState(true)
  const [hand, setHand] = useState(false)
  const [panel, setPanel] = useState<'people' | 'chat'>('people')

  useInterval(() => setSeconds((value) => value + 1), 1000)

  const update = (id: string, patch: Partial<Participant>): void => {
    setPeople((current) =>
      current.map((person) => (person.id === id ? { ...person, ...patch } : person)),
    )
  }

  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  const pinned = people.find((person) => person.pinned) ?? people[0]

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-center justify-between gap-3 p-4 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-danger opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-danger" />
          </span>
          <CardTitle className="truncate text-sm">Atlas 4.0 · daily</CardTitle>
          <Badge tone="neutral" size="sm" className="shrink-0 font-mono tabular-nums">
            {clock}
          </Badge>
        </div>
        <Badge tone="neutral" size="sm" className="shrink-0 tabular-nums">
          {people.length} here
        </Badge>
      </CardHeader>

      <CardContent className="flex flex-col gap-2 px-4 pb-3">
        <div
          className={cn(
            'relative flex h-32 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-lg border border-line',
            pinned && pinned.speaking && 'border-primary',
          )}
          style={{ background: mix('--atlas-primary', pinned && pinned.speaking ? 18 : 8) }}
        >
          {pinned && pinned.speaking ? (
            <motion.span
              className="absolute inset-0 rounded-lg ring-2 ring-primary/40"
              animate={{ opacity: [0.35, 0.9, 0.35] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              aria-hidden
            />
          ) : null}
          <Avatar fallback={initials(pinned?.name ?? 'You')} size={44} />
          <span className="relative text-[12px] font-medium text-fg">{pinned?.name}</span>
          <span className="relative flex items-center gap-1.5 text-[10px] text-subtle">
            {pinned?.muted ? (
              <MicOff className="size-3 text-danger" aria-hidden />
            ) : (
              <Mic className="size-3 text-success" aria-hidden />
            )}
            pinned?.camera ? 'camera on' : 'camera off'
          </span>
          <Badge tone="accent" size="sm" className="absolute top-2 left-2">
            Pinned
          </Badge>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          {people
            .filter((person) => !person.pinned)
            .map((person) => (
              <div
                key={person.id}
                className={cn(
                  'flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-line p-1.5 transition-colors',
                  person.speaking ? 'border-primary' : 'bg-surface-2/40',
                )}
              >
                <Avatar fallback={initials(person.name)} size={24} />
                <span className="w-full truncate text-center text-[9px] text-muted">{person.name}</span>
                <span className="flex items-center gap-1">
                  {person.muted ? (
                    <MicOff className="size-2.5 text-danger" aria-hidden />
                  ) : (
                    <Mic className="size-2.5 text-success" aria-hidden />
                  )}
                  {person.camera ? (
                    <Video className="size-2.5 text-subtle" aria-hidden />
                  ) : (
                    <VideoOff className="size-2.5 text-subtle" aria-hidden />
                  )}
                </span>
              </div>
            ))}
        </div>

        {captions ? (
          <div className="rounded-md border border-line bg-surface-2/60 px-2.5 py-2">
            <div className="flex items-center gap-1.5">
              <Avatar fallback="MW" size={16} />
              <span className="text-[10px] font-medium text-fg">Marcus Webb</span>
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
              the cache warms on the first statement, so we should measure the p95 not the average
            </p>
          </div>
        ) : null}
      </CardContent>

      <CardFooter className="flex-col items-stretch gap-2 p-3">
        <div className="flex items-center justify-center gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={people[5].muted ? 'danger' : 'secondary'}
                size="icon"
                aria-label="Toggle microphone"
                onClick={() => update('p6', { muted: !people[5].muted })}
              >
                {people[5].muted ? (
                  <MicOff className="size-4" aria-hidden />
                ) : (
                  <Mic className="size-4" aria-hidden />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{people[5].muted ? 'Unmute' : 'Mute'}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Toggle camera"
                onClick={() => update('p6', { camera: !people[5].camera })}
              >
                {people[5].camera ? (
                  <Video className="size-4" aria-hidden />
                ) : (
                  <VideoOff className="size-4" aria-hidden />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Camera</TooltipContent>
          </Tooltip>
          <Button
            variant={hand ? 'soft' : 'secondary'}
            size="icon"
            aria-label="Raise hand"
            onClick={() => setHand((value) => !value)}
          >
            <Volume2 className={hand ? 'size-4 text-primary' : 'size-4'} aria-hidden />
          </Button>
          <Button variant="secondary" size="icon" aria-label="Share screen">
            <Monitor className="size-4" aria-hidden />
          </Button>
          <Segmented
            size="sm"
            value={panel}
            onChange={setPanel}
            options={[
              { value: 'people', label: 'People' },
              { value: 'chat', label: 'Chat' },
            ]}
          />
          <Button variant="danger" size="icon" aria-label="Leave call">
            <X className="size-4" aria-hidden />
          </Button>
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-subtle">
          <span>Encrypted · recorded for the async digest</span>
          <button
            type="button"
            onClick={() => setCaptions((value) => !value)}
            className="cursor-pointer transition-colors hover:text-fg"
          >
            {captions ? 'Hide captions' : 'Show captions'}
          </button>
        </div>
      </CardFooter>
    </Card>
  )
}

interface Message {
  id: string
  who: string
  text: string
  at: string
  mine: boolean
  reaction?: string
}

const MESSAGES: Message[] = [
  { id: 'm1', who: 'Lena Ortiz', text: 'pushed the resolver rewrite, p95 is down to 210 ms', at: '09:02', mine: false, reaction: '🚀' },
  { id: 'm2', who: 'You', text: 'nice. did the cache TTL land at 15s?', at: '09:04', mine: true },
  { id: 'm3', who: 'Dana Kim', text: 'yes, 15s with a soft jitter to avoid stampedes', at: '09:05', mine: false },
  { id: 'm4', who: 'Marcus Webb', text: 'I will run the load test after standup, will post the numbers here', at: '09:06', mine: false },
  { id: 'm5', who: 'You', text: 'perfect, ping me when it is up', at: '09:07', mine: true, reaction: '👍' },
]

function ChatPanel() {
  const [messages, setMessages] = useState(MESSAGES)
  const [draft, setDraft] = useState('')
  const [thread, setThread] = useState('m4')
  const [typing, setTyping] = useState(false)

  const send = (): void => {
    const text = draft.trim()
    if (!text) return
    setMessages((current) => [
      ...current,
      { id: `${current.length + 1}`, who: 'You', text, at: 'now', mine: true },
    ])
    setDraft('')
  }

  const threadReplies = messages.filter(
    (message) => message.who === messages.find((item) => item.id === thread)?.who,
  )

  return (
    <div className="w-full overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2/40 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Hash className="size-3.5 shrink-0 text-subtle" aria-hidden />
          <span className="truncate text-[12px] font-medium text-fg">atl-142-rollout</span>
          <Badge tone="primary" size="sm" className="shrink-0">
            6
          </Badge>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="flex -space-x-1.5">
            {['LO', 'DK', 'MW'].map((person) => (
              <Avatar key={person} fallback={person} size={20} ring />
            ))}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Channel options">
                <MoreHorizontal className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Channel</DropdownMenuLabel>
              <DropdownMenuItem>Mark as read</DropdownMenuItem>
              <DropdownMenuItem>Mute notifications</DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem>#platform</DropdownMenuItem>
                  <DropdownMenuItem>#incidents</DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <DropdownMenuItem
                    destructive
                    onSelect={(event) => {
                      event.preventDefault()
                    }}
                  >
                    Leave channel
                  </DropdownMenuItem>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <h3 className="font-display text-base font-semibold text-fg">Leave #atl-142-rollout?</h3>
                  <p className="mt-1.5 text-[13px] text-muted">
                    You will stop receiving notifications for this channel. A rejoin restores the full
                    1,204 message history.
                  </p>
                  <div className="mt-5 flex justify-end gap-2">
                    <AlertDialogCancel>Stay</AlertDialogCancel>
                    <AlertDialogAction>Leave channel</AlertDialogAction>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <ScrollArea className="h-48">
        <div className="flex flex-col gap-2.5 p-3">
          <div className="flex items-center gap-2">
            <Separator className="flex-1" />
            <span className="text-[10px] text-subtle">Today</span>
            <Separator className="flex-1" />
          </div>
          <AnimatePresence initial={false}>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className={cn('group flex items-start gap-2', message.mine && 'flex-row-reverse')}
              >
                <Avatar fallback={initials(message.who)} size={26} />
                <div
                  className={cn(
                    'min-w-0 max-w-[80%] rounded-lg px-2.5 py-1.5',
                    message.mine ? 'bg-primary-soft' : 'bg-surface-2',
                  )}
                >
                  <div className="flex items-baseline gap-1.5">
                    <span className="truncate text-[11px] font-medium text-fg">{message.who}</span>
                    <span className="font-mono text-[9px] text-subtle">{message.at}</span>
                  </div>
                  <p className="text-[12px] leading-relaxed text-muted">{message.text}</p>
                  {message.reaction ? (
                    <span className="mt-1 inline-flex rounded-pill border border-line bg-surface px-1.5 py-0.5 text-[10px]">
                      {message.reaction} 1
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setThread(message.id)}
                  className="shrink-0 cursor-pointer rounded-sm px-1 text-[10px] text-subtle opacity-0 transition-opacity hover:bg-surface-2 hover:text-fg group-hover:opacity-100"
                >
                  reply
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
          {typing ? (
            <div className="flex items-center gap-2">
              <Avatar fallback="PR" size={20} />
              <div className="flex items-center gap-1 rounded-lg bg-surface-2 px-2.5 py-2">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    className="size-1.5 rounded-full bg-subtle"
                    animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                    transition={{ duration: 1.1, repeat: Infinity, delay: dot * 0.16 }}
                  />
                ))}
              </div>
              <span className="text-[10px] text-subtle">Priya is typing</span>
            </div>
          ) : null}
        </div>
      </ScrollArea>

      <div className="border-t border-line p-2">
        {threadReplies.length > 1 ? (
          <div className="mb-1.5 flex items-center justify-between gap-2 rounded-sm bg-surface-2 px-2 py-1">
            <span className="min-w-0 truncate text-[10px] text-subtle">
              Thread: {threadReplies.length} messages with{' '}
              {threadReplies[0].who.split(' ')[0]}
            </span>
            <button
              type="button"
              onClick={() => setThread('')}
              className="cursor-pointer text-[10px] text-muted transition-colors hover:text-fg"
            >
              close
            </button>
          </div>
        ) : null}
        <div className="flex items-end gap-1.5 rounded-lg border border-line bg-surface-2/40 p-1.5">
          <div className="flex items-center gap-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm" className="size-6" aria-label="Attach a file">
                  <Paperclip className="size-3.5" aria-hidden />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Attach</TooltipContent>
            </Tooltip>
            <Button variant="ghost" size="icon-sm" className="size-6" aria-label="Add emoji">
              <Smile className="size-3.5" aria-hidden />
            </Button>
          </div>
          <Textarea
            rows={1}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                send()
              }
            }}
            placeholder="Message #atl-142-rollout"
            className="min-h-7 resize-none border-0 bg-transparent px-1 py-1 text-[12px] shadow-none focus:ring-0"
          />
          <Button size="icon-sm" aria-label="Send message" onClick={send}>
            <Send className="size-3.5" aria-hidden />
          </Button>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-subtle">
          <span className="flex items-center gap-1">
            <AtSign className="size-2.5" aria-hidden />
            mentions ping the channel
          </span>
          <span className="flex items-center gap-1">
            <Kbd>Enter</Kbd> to send
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-1.5 text-[10px] text-subtle">
        <span className="flex items-center gap-1.5">
          <Bell className="size-3" aria-hidden />
          3 unread since standup
        </span>
        <button
          type="button"
          onClick={() => setTyping((value) => !value)}
          className="cursor-pointer transition-colors hover:text-fg"
        >
          {typing ? 'hide typing' : 'simulate typing'}
        </button>
      </div>
    </div>
  )
}

const COLLABORATORS = [
  { name: 'Lena Ortiz', initials: 'LO', role: 'Owner', state: 'editing' },
  { name: 'Marcus Webb', initials: 'MW', role: 'Editor', state: 'editing' },
  { name: 'Dana Kim', initials: 'DK', role: 'Editor', state: 'viewing' },
  { name: 'Priya Raman', initials: 'PR', role: 'Commenter', state: 'idle' },
  { name: 'Tomas Silva', initials: 'TS', role: 'Viewer', state: 'offline' },
]

const STATE_TONE: Record<string, string> = {
  editing: 'bg-success',
  viewing: 'bg-info',
  idle: 'bg-warning',
  offline: 'bg-subtle',
}

function SharedNotes() {
  const [note, setNote] = useState(
    'Ship the resolver behind a per-tenant flag. Watch p95 for 48 hours before opening it to everyone.',
  )
  const [follow, setFollow] = useState(true)
  const [pinned, setPinned] = useState<string[]>(['l2'])
  const [visibility, setVisibility] = useState('team')
  const [saved, setSaved] = useState(true)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const edit = (value: string): void => {
    setNote(value)
    setSaved(false)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaved(true), 1200)
  }

  const togglePin = (id: string): void => {
    setPinned((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Release note · Atlas 4.0</CardTitle>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-subtle">
            <Badge tone={saved ? 'success' : 'warning'} size="sm">
              {saved ? 'Saved' : 'Saving…'}
            </Badge>
            <span>2 minutes ago</span>
          </div>
        </div>
        <Select
          size="sm"
          className="w-28 shrink-0"
          value={visibility}
          onValueChange={setVisibility}
          options={[
            { value: 'team', label: 'Northwind' },
            { value: 'public', label: 'Public link' },
            { value: 'private', label: 'Only me' },
          ]}
        />
      </CardHeader>

      <CardContent className="flex flex-col gap-3 px-4 pb-3">
        <div className="overflow-hidden rounded-md border border-line">
          <div className="flex items-center gap-2 border-b border-line bg-surface-2/50 px-2.5 py-1.5">
            <span className="flex -space-x-1.5">
              {COLLABORATORS.map((person) => (
                <Tooltip key={person.initials}>
                  <TooltipTrigger>
                    <span className="relative inline-flex">
                      <Avatar fallback={person.initials} size={20} ring />
                      <span
                        className={cn(
                          'absolute -right-0.5 -bottom-0.5 size-2 rounded-full border border-surface',
                          STATE_TONE[person.state],
                        )}
                      />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    {person.name} · {person.role} · {person.state}
                  </TooltipContent>
                </Tooltip>
              ))}
            </span>
            <span className="text-[10px] text-subtle">5 collaborators</span>
            <Button variant="ghost" size="icon-sm" className="ml-auto size-6" aria-label="Invite">
              <UserPlus className="size-3" aria-hidden />
            </Button>
          </div>
          <div className="relative">
            <Textarea
              value={note}
              onChange={(event) => edit(event.target.value)}
              rows={5}
              className="resize-none border-0 bg-transparent text-[13px] leading-relaxed shadow-none focus:ring-0"
            />
            {pinned.includes('l2') ? (
              <span className="pointer-events-none absolute top-3 -right-1 flex items-center">
                <span className="h-4 w-0.5 rounded-full bg-accent" />
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-2/40 px-2.5 py-2">
          <SwitchField
            label="Follow changes"
            description="Get a ping when someone edits"
            checked={follow}
            onCheckedChange={setFollow}
            className="py-0"
          />
          <span className="font-mono text-[10px] text-subtle tabular-nums">
            {note.split(' ').length} words
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[10px] font-semibold tracking-[0.12em] text-subtle uppercase">
            Checklist
          </span>
          {[
            { id: 'l1', text: 'Flag default on for internal tenants', done: true },
            { id: 'l2', text: 'Watch p95 for 48 hours', done: false },
            { id: 'l3', text: 'Publish the migration guide', done: false },
          ].map((item) => (
            <div key={item.id} className="flex items-center gap-2">
              <Checkbox
                checked={item.done}
                onCheckedChange={() => togglePin(item.id)}
                aria-label={item.text}
              />
              <span
                className={cn(
                  'min-w-0 flex-1 truncate text-[12px]',
                  item.done ? 'text-subtle line-through' : 'text-fg',
                )}
              >
                {item.text}
              </span>
              {pinned.includes(item.id) ? (
                <Badge tone="accent" size="sm">
                  pinned
                </Badge>
              ) : null}
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          <Link className="size-3.5" aria-hidden />
          {visibility === 'team' ? 'Visible to Northwind' : `Link: ${visibility}`}
        </span>
        <Button size="xs" variant="soft">
          <Bell className="size-3" aria-hidden />
          Notify followers
        </Button>
      </CardFooter>
    </Card>
  )
}

interface CalEvent {
  id: string
  day: number
  start: number
  duration: number
  title: string
  tone: 'primary' | 'accent' | 'warning' | 'danger'
  attendees: number
}

const WEEK: CalEvent[] = [
  { id: 'e1', day: 0, start: 1, duration: 1, title: 'Design crit', tone: 'accent', attendees: 4 },
  { id: 'e2', day: 1, start: 2, duration: 2, title: 'Sprint planning', tone: 'primary', attendees: 8 },
  { id: 'e3', day: 1, start: 6, duration: 1, title: '1:1 Priya', tone: 'accent', attendees: 2 },
  { id: 'e4', day: 2, start: 3, duration: 1, title: 'Support review', tone: 'warning', attendees: 3 },
  { id: 'e5', day: 3, start: 1, duration: 3, title: 'Atlas daily', tone: 'primary', attendees: 6 },
  { id: 'e6', day: 3, start: 7, duration: 2, title: 'Vendor call', tone: 'danger', attendees: 2 },
  { id: 'e7', day: 4, start: 2, duration: 1, title: 'Roadmap sync', tone: 'accent', attendees: 5 },
  { id: 'e8', day: 4, start: 5, duration: 3, title: 'Incident drill', tone: 'danger', attendees: 9 },
]

const CAL_DAYS = [
  { label: 'Mon', date: 16 },
  { label: 'Tue', date: 17 },
  { label: 'Wed', date: 18 },
  { label: 'Thu', date: 19 },
  { label: 'Fri', date: 20 },
  { label: 'Sat', date: 21 },
  { label: 'Sun', date: 22 },
]

const CAL_HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17]
const ROW = 34

const EVENT_TONE: Record<CalEvent['tone'], { bg: string; text: string; border: string }> = {
  primary: { bg: 'bg-primary-soft', text: 'text-primary', border: 'border-primary/40' },
  accent: { bg: 'bg-accent-soft', text: 'text-accent', border: 'border-accent/40' },
  warning: { bg: 'bg-warning/15', text: 'text-warning', border: 'border-warning/40' },
  danger: { bg: 'bg-danger/15', text: 'text-danger', border: 'border-danger/40' },
}

function CalendarWeekView() {
  const [offset, setOffset] = useState(0)
  const [mode, setMode] = useState<'week' | 'agenda'>('week')
  const [declined, setDeclined] = useState<string[]>([])
  const [selected, setSelected] = useState<string | null>('e8')

  const startDate = 16 + offset * 7
  const dayNumber = (date: number) => ((date - 1) % 7) + 1
  const conflicts = WEEK.filter((event) => event.day === 3 && event.start === 7)

  const visible = WEEK.filter((event) => !declined.includes(event.id))
  const event = WEEK.find((item) => item.id === selected)

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-center justify-between gap-2 p-4 pb-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Previous week"
            onClick={() => setOffset((value) => value - 1)}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <span className="truncate font-display text-sm font-semibold text-fg">
            Mar {startDate} – {startDate + 6}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Next week"
            onClick={() => setOffset((value) => value + 1)}
          >
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button size="xs" variant="secondary" onClick={() => setOffset(0)}>
            Today
          </Button>
          <Segmented
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'week', label: 'Week' },
              { value: 'agenda', label: 'Agenda' },
            ]}
          />
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-3">
        {conflicts.length > 1 ? (
          <Alert tone="warning" className="mb-3" icon={<CircleAlert className="size-3.5" aria-hidden />}>
            {conflicts.length} meetings overlap on {CAL_DAYS[3].label} at 16:00 — daily standup and the
            vendor call.
          </Alert>
        ) : null}

        {mode === 'week' ? (
          <div className="overflow-hidden rounded-md border border-line">
            <div className="grid grid-cols-[2.5rem_repeat(7,minmax(0,1fr))] border-b border-line bg-surface-2/50">
              <span />
              {CAL_DAYS.map((day) => (
                <span
                  key={day.label}
                  className="flex flex-col items-center border-l border-line py-1.5 first:border-l-0"
                >
                  <span className="text-[9px] tracking-wide text-subtle uppercase">{day.label}</span>
                  <span
                    className={cn(
                      'font-mono text-[11px] tabular-nums',
                      dayNumber(day.date) === 2 ? 'text-primary' : 'text-fg',
                    )}
                  >
                    {day.date}
                  </span>
                </span>
              ))}
            </div>
            <div className="grid grid-cols-[2.5rem_repeat(7,minmax(0,1fr))]">
              <div className="relative" style={{ height: CAL_HOURS.length * ROW }}>
                {CAL_HOURS.map((hour, index) => (
                  <span
                    key={hour}
                    className="absolute right-1.5 font-mono text-[9px] text-subtle tabular-nums"
                    style={{ top: index * ROW - 5 }}
                  >
                    {hour}:00
                  </span>
                ))}
              </div>
              {CAL_DAYS.map((day) => (
                <div
                  key={day.label}
                  className="relative border-l border-line first:border-l-0"
                  style={{ height: CAL_HOURS.length * ROW }}
                >
                  {CAL_HOURS.map((hour, index) => (
                    <div
                      key={hour}
                      className="absolute inset-x-0 border-t border-line/60"
                      style={{ top: index * ROW }}
                    />
                  ))}
                  {visible
                    .filter((item) => item.day === dayNumber(day.date))
                    .map((item) => {
                      const tone = EVENT_TONE[item.tone]
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelected(item.id)}
                          className={cn(
                            'absolute inset-x-0.5 cursor-pointer overflow-hidden rounded-sm border px-1 py-0.5 text-left transition-transform duration-200 hover:scale-[1.02]',
                            tone.bg,
                            tone.text,
                            tone.border,
                            selected === item.id && 'ring-1 ring-primary',
                          )}
                          style={{
                            top: item.start * ROW,
                            height: item.duration * ROW - 3,
                          }}
                        >
                          <span className="block truncate text-[9px] font-medium">{item.title}</span>
                          <span className="block truncate text-[8px] opacity-80">
                            {item.attendees} attending
                          </span>
                        </button>
                      )
                    })}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {visible
              .slice()
              .sort((a, b) => a.day - b.day || a.start - b.start)
              .map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-2 rounded-md border border-line px-2.5 py-1.5"
                >
                  <span className="w-14 shrink-0 font-mono text-[10px] text-subtle tabular-nums">
                    {CAL_DAYS[item.day].label} {CAL_HOURS[item.start]}:00
                  </span>
                  <span
                    className={cn(
                      'size-2 shrink-0 rounded-full',
                      item.tone === 'primary'
                        ? 'bg-primary'
                        : item.tone === 'accent'
                          ? 'bg-accent'
                          : item.tone === 'warning'
                            ? 'bg-warning'
                            : 'bg-danger',
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate text-[12px] text-fg">{item.title}</span>
                  <Badge tone="neutral" size="sm" className="tabular-nums">
                    {item.attendees}
                  </Badge>
                </li>
              ))}
          </ul>
        )}

        {event ? (
          <div className="mt-3 flex flex-col gap-1.5 rounded-md border border-line bg-surface-2/40 p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] font-medium text-fg">{event.title}</span>
              <Badge
                tone={event.tone === 'danger' ? 'danger' : event.tone === 'warning' ? 'warning' : 'info'}
                size="sm"
              >
                {event.attendees} attending
              </Badge>
            </div>
            <span className="font-mono text-[10px] text-subtle">
              {CAL_DAYS[event.day].label} {CAL_HOURS[event.start]}:00 – {CAL_HOURS[event.start] + event.duration}:00
            </span>
            <div className="flex items-center gap-1.5">
              <span className="flex -space-x-1.5">
                {['LO', 'MW', 'DK'].map((person) => (
                  <Avatar key={person} fallback={person} size={18} ring />
                ))}
              </span>
              <span className="flex-1" />
              <Button
                size="xs"
                variant={declined.includes(event.id) ? 'soft' : 'ghost'}
                onClick={() =>
                  setDeclined((current) =>
                    current.includes(event.id)
                      ? current.filter((id) => id !== event.id)
                      : [...current, event.id],
                  )
                }
              >
                {declined.includes(event.id) ? 'Restore' : 'Decline'}
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="flex items-center gap-1.5 text-[11px] text-subtle tabular-nums">
          <CalendarDays className="size-3.5" aria-hidden />
          {visible.length} events · 2 conflicts
        </span>
        <Button size="xs">
          <CalendarPlus className="size-3" aria-hidden />
          New event
        </Button>
      </CardFooter>
    </Card>
  )
}

const ACTION_ITEMS = [
  { id: 'a1', text: 'Publish the migration runbook', owner: 'Dana Kim', due: 'Mar 21', done: false },
  { id: 'a2', text: 'Load test the resolver at 10k RPS', owner: 'Marcus Webb', due: 'Mar 22', done: false },
  { id: 'a3', text: 'Draft the customer email', owner: 'Priya Raman', due: 'Mar 24', done: true },
  { id: 'a4', text: 'Backfill policies for 12 tenants', owner: 'Tomas Silva', due: 'Mar 26', done: false },
]

function MeetingNotes() {
  const [items, setItems] = useState(ACTION_ITEMS)
  const [tab, setTab] = useState('notes')
  const [agendaOpen, setAgendaOpen] = useState(true)
  const [transcript, setTranscript] = useState(false)
  const [actionOwners, setActionOwners] = useState(true)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const done = items.filter((item) => item.done).length
  const progress = Math.round((done / items.length) * 100)

  const openTranscript = (): void => {
    setTranscript(true)
    setTab('transcript')
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setTranscript(false), 2600)
  }

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Atlas 4.0 · policy rollout sync</CardTitle>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-subtle">
            <Clock className="size-3" aria-hidden />
            Mar 17 · 32 min · recorded
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Popover>
            <PopoverTrigger asChild>
              <Button size="sm" variant="secondary">
                <Users className="size-3.5" aria-hidden />
                5
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64">
              <p className="text-[12px] font-medium text-fg">Attendees</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {[
                  { name: 'Lena Ortiz', role: 'Facilitator' },
                  { name: 'Marcus Webb', role: 'Presenter' },
                  { name: 'Dana Kim', role: 'Presenter' },
                  { name: 'Priya Raman', role: 'Note taker' },
                  { name: 'Tomas Silva', role: 'Observer' },
                ].map((person) => (
                  <li key={person.name} className="flex items-center gap-2">
                    <Avatar fallback={initials(person.name)} size={22} />
                    <span className="min-w-0 flex-1 truncate text-[12px] text-fg">{person.name}</span>
                    <span className="shrink-0 text-[10px] text-subtle">{person.role}</span>
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
          <Switch
            checked={actionOwners}
            onCheckedChange={setActionOwners}
            aria-label="Assign owners automatically"
          />
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-3">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full justify-start">
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="transcript">Transcript</TabsTrigger>
            <TabsTrigger value="decisions">Decisions</TabsTrigger>
          </TabsList>
          <TabsContent value="notes" className="mt-3">
            <div className="flex flex-col gap-3">
              <Collapsible open={agendaOpen} onOpenChange={setAgendaOpen}>
                <CollapsibleTrigger className="flex items-center gap-1 text-[11px] font-medium text-fg transition-colors hover:text-primary">
                  <ChevronDown
                    className={cn('size-3 transition-transform', !agendaOpen && '-rotate-90')}
                    aria-hidden
                  />
                  Agenda
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-1.5">
                  <ol className="flex flex-col gap-1 border-l border-line pl-3">
                    {[
                      'Where the policy rewrite stands',
                      'Cache TTL decision',
                      'Rollout sequencing and flags',
                      'Owner assignments',
                    ].map((item, index) => (
                      <li key={item} className="text-[11px] text-muted">
                        {index + 1}. {item}
                      </li>
                    ))}
                  </ol>
                </CollapsibleContent>
              </Collapsible>

              <Textarea
                rows={4}
                defaultValue={'Resolver rewrite landed behind a per-tenant flag. Cache TTL drops from 60s to 15s with jitter, measured at +1.8 ms p95. Rollout opens to internal tenants Monday, GA once p95 holds for 48 hours.'}
                className="text-[12px] leading-relaxed"
              />

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold tracking-[0.12em] text-subtle uppercase">
                    Action items
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Progress value={progress} className="h-1.5 w-20" />
                    <span className="font-mono text-[10px] text-subtle tabular-nums">
                      {done}/{items.length}
                    </span>
                  </div>
                </div>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 rounded-md border border-line bg-surface-2/40 px-2 py-1.5"
                  >
                    <Checkbox
                      checked={item.done}
                      onCheckedChange={() =>
                        setItems((current) =>
                          current.map((row) =>
                            row.id === item.id ? { ...row, done: !row.done } : row,
                          ),
                        )
                      }
                      aria-label={item.text}
                    />
                    <span
                      className={cn(
                        'min-w-0 flex-1 truncate text-[12px]',
                        item.done ? 'text-subtle line-through' : 'text-fg',
                      )}
                    >
                      {item.text}
                    </span>
                    <span className="hidden font-mono text-[10px] text-subtle sm:inline">
                      {item.due}
                    </span>
                    {actionOwners ? <Avatar fallback={initials(item.owner)} size={20} /> : null}
                  </div>
                ))}
                <p className="text-[10px] text-subtle">
                  {actionOwners
                    ? 'Owners assigned automatically from the transcript.'
                    : 'Owners are unassigned — turn the switch in the header to assign them.'}
                </p>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="transcript" className="mt-3">
            {transcript ? (
              <div className="flex flex-col gap-2.5">
                <span className="flex items-center gap-1.5 text-[11px] text-muted">
                  <Spinner label="transcribing" />
                  Aligning speaker turns…
                </span>
                <Skeleton className="h-2.5 w-full" />
                <Skeleton className="h-2.5 w-4/5" />
                <Skeleton className="h-2.5 w-2/3" />
              </div>
            ) : (
              <ScrollArea className="h-40">
                <div className="flex flex-col gap-2.5 pr-2">
                  {[
                    { who: 'Marcus Webb', at: '00:04', text: 'the resolver rewrite is behind the flag since last night' },
                    { who: 'Dana Kim', at: '00:19', text: 'what did the cache TTL change cost us in the benchmark?' },
                    { who: 'Marcus Webb', at: '00:22', text: 'one point eight milliseconds at p95, negligible' },
                    { who: 'Lena Ortiz', at: '04:41', text: 'let us open it to internal tenants on Monday then' },
                    { who: 'Priya Raman', at: '09:12', text: 'I will draft the customer email once GA is confirmed' },
                  ].map((line) => (
                    <div key={line.at} className="flex items-start gap-2">
                      <span className="w-9 shrink-0 font-mono text-[9px] text-subtle tabular-nums">
                        {line.at}
                      </span>
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium text-fg">{line.who}</span>
                        <p className="text-[11px] leading-relaxed text-muted">{line.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </TabsContent>
          <TabsContent value="decisions" className="mt-3">
            <ul className="flex flex-col gap-2">
              {[
                { decision: 'Cache TTL drops to 15s with 20% jitter', by: 'Marcus Webb', status: 'adopted' },
                { decision: 'Rollout opens per-tenant, not globally', by: 'Lena Ortiz', status: 'adopted' },
                { decision: 'GA gated on 48 hours of stable p95', by: 'Dana Kim', status: 'proposed' },
              ].map((item) => (
                <li key={item.decision} className="rounded-md border border-line p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[12px] font-medium text-fg">{item.decision}</p>
                    <Badge tone={item.status === 'adopted' ? 'success' : 'info'} size="sm">
                      {item.status}
                    </Badge>
                  </div>
                  <span className="mt-1 block text-[11px] text-subtle">decided by {item.by}</span>
                </li>
              ))}
            </ul>
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          <Video className="size-3.5" aria-hidden />
          Recording expires Mar 24
        </span>
        <div className="flex items-center gap-1.5">
          <Button size="xs" variant="ghost" onClick={openTranscript}>
            <Play className="size-3" aria-hidden />
            Transcribe
          </Button>
          <Button size="xs" variant="soft">
            <ArrowRight className="size-3" aria-hidden />
            Share notes
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

const ONBOARDING = [
  { id: 'o1', text: 'Join the #general and #atl-142 channels', owner: 'You', done: true, week: 'Day 1' },
  { id: 'o2', text: 'Set up the local dev environment', owner: 'You', done: true, week: 'Day 1' },
  { id: 'o3', text: 'Ship one merged pull request', owner: 'You', done: false, week: 'Week 1' },
  { id: 'o4', text: 'Shadow a support rotation', owner: 'Dana Kim', done: false, week: 'Week 2' },
  { id: 'o5', text: 'Own a small service end to end', owner: 'You', done: false, week: 'Week 3' },
  { id: 'o6', text: 'Write the design doc for your first project', owner: 'You', done: false, week: 'Week 4' },
]

function OnboardingChecklist() {
  const [items, setItems] = useState(ONBOARDING)
  const [open, setOpen] = useState<string[]>(['Day 1'])

  const done = items.filter((item) => item.done).length
  const progress = Math.round((done / items.length) * 100)
  const currentStep = Math.min(3, Math.floor((done / items.length) * 4))

  const toggle = (id: string): void => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-2 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
              <GraduationCap className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-sm">Welcome, Sam</CardTitle>
              <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                {done} of {items.length} complete · started Mar 10
              </p>
            </div>
          </div>
          <Badge tone="primary" size="sm" className="shrink-0 tabular-nums">
            {progress}%
          </Badge>
        </div>
        <Progress value={progress} className="h-1.5" />
        <Steps steps={['Week 1', 'Week 2', 'Week 4', 'Shipped']} current={currentStep} />
      </CardHeader>

      <CardContent className="px-4 pb-3">
        <Accordion type="multiple" value={open} onValueChange={setOpen}>
          {['Day 1', 'Week 1', 'Week 2', 'Week 3', 'Week 4'].map((week) => {
            const rows = items.filter((item) => item.week === week)
            const complete = rows.filter((row) => row.done).length
            return (
              <AccordionItem key={week} value={week}>
                <AccordionTrigger className="gap-2 py-2.5">
                  <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                    <span className="text-[12px] font-medium text-fg">{week}</span>
                    <span className="text-[10px] text-subtle tabular-nums">
                      {complete}/{rows.length} done
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-2">
                  <ul className="flex flex-col gap-1.5">
                    {rows.map((item) => (
                      <li key={item.id} className="flex items-center gap-2">
                        <Checkbox
                          checked={item.done}
                          onCheckedChange={() => toggle(item.id)}
                          aria-label={item.text}
                        />
                        <span
                          className={cn(
                            'min-w-0 flex-1 text-[12px]',
                            item.done ? 'text-subtle line-through' : 'text-fg',
                          )}
                        >
                          {item.text}
                        </span>
                        <span className="shrink-0 text-[10px] text-subtle">{item.owner}</span>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>

        <div className="mt-3 flex items-center gap-2.5 rounded-md border border-line bg-surface-2/40 p-2.5">
          <Avatar fallback="DK" size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-medium text-fg">Dana Kim</p>
            <p className="truncate text-[11px] text-subtle">Your onboarding buddy · replies in ~10 min</p>
          </div>
          <Button size="xs" variant="soft">
            <MessageCircle className="size-3" aria-hidden />
            Message
          </Button>
        </div>
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          <BookOpen className="size-3.5" aria-hidden />
          Handbook · 42 pages
        </span>
        <Button variant="ghost" size="xs">
          Skip ahead
        </Button>
      </CardFooter>
    </Card>
  )
}

interface Member {
  id: string
  name: string
  role: string
  load: number[]
}

const TEAM: Member[] = [
  { id: 'm1', name: 'Lena Ortiz', role: 'Frontend', load: [82, 74, 91, 68] },
  { id: 'm2', name: 'Marcus Webb', role: 'Platform', load: [64, 88, 96, 79] },
  { id: 'm3', name: 'Priya Raman', role: 'Growth', load: [55, 61, 58, 72] },
  { id: 'm4', name: 'Dana Kim', role: 'Infrastructure', load: [93, 87, 74, 66] },
  { id: 'm5', name: 'Tomas Silva', role: 'Design', load: [48, 52, 44, 58] },
  { id: 'm6', name: 'Ines Duarte', role: 'Support', load: [70, 76, 81, 69] },
]

const CAP_WEEKS = ['Mar 10', 'Mar 17', 'Mar 24', 'Mar 31']

function loadTone(value: number): string {
  if (value >= 90) return 'bg-danger/20 text-danger border-danger/40'
  if (value >= 75) return 'bg-warning/20 text-warning border-warning/40'
  if (value >= 55) return 'bg-primary-soft text-primary border-primary/30'
  return 'bg-surface-2 text-muted border-line'
}

function TeamCapacityHeatmap() {
  const [metric, setMetric] = useState<'load' | 'focus'>('load')
  const [over, setOver] = useState(85)
  const [selected, setSelected] = useState<string | null>('m4')

  const overloaded = TEAM.filter((member) => Math.max(...member.load) >= over)
  const cells = TEAM.flatMap((member) => member.load)
  const average = Math.round(cells.reduce((sum, value) => sum + value, 0) / cells.length)

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Team capacity</CardTitle>
          <p className="mt-1 text-[12px] text-muted tabular-nums">
            Average {average}% booked · {overloaded.length} above {over}%
          </p>
        </div>
        <Segmented
          size="sm"
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'load', label: 'Booked' },
            { value: 'focus', label: 'Focus' },
          ]}
        />
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="grid grid-cols-[6.5rem_repeat(4,minmax(0,1fr))] gap-1">
          <span />
          {CAP_WEEKS.map((week) => (
            <span
              key={week}
              className="pb-1 text-center font-mono text-[9px] text-subtle tabular-nums"
            >
              {week}
            </span>
          ))}
          {TEAM.map((member) => (
            <div key={member.id} className="contents">
              <button
                type="button"
                onClick={() => setSelected(member.id)}
                className={cn(
                  'flex cursor-pointer items-center gap-1.5 rounded-sm pr-1 text-left transition-colors hover:bg-surface-2',
                  selected === member.id && 'bg-surface-2',
                )}
              >
                <Avatar fallback={initials(member.name)} size={18} />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-medium text-fg">{member.name}</span>
                  <span className="block truncate text-[9px] text-subtle">{member.role}</span>
                </span>
              </button>
              {member.load.map((value, index) => {
                const shown = metric === 'load' ? value : Math.max(4, 100 - value)
                return (
                  <Tooltip key={`${member.id}-${index}`}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => setSelected(member.id)}
                        className={cn(
                          'flex h-8 cursor-pointer items-center justify-center rounded-sm border font-mono text-[10px] font-medium tabular-nums transition-transform duration-200 hover:scale-105',
                          loadTone(shown),
                        )}
                      >
                        {shown}%
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {member.name} · {CAP_WEEKS[index]} · {metric === 'load' ? 'booked' : 'free'}{' '}
                      {shown}%
                    </TooltipContent>
                  </Tooltip>
                )
              })}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-subtle">under 55%</span>
            <span className="h-2.5 w-6 rounded-xs border border-line bg-surface-2" />
            <span className="h-2.5 w-6 rounded-xs border border-primary/30 bg-primary-soft" />
            <span className="h-2.5 w-6 rounded-xs border border-warning/40 bg-warning/20" />
            <span className="h-2.5 w-6 rounded-xs border border-danger/40 bg-danger/20" />
            <span className="text-[10px] text-subtle">over 90%</span>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-[10px] text-subtle">Alert above {over}%</Label>
            <Slider
              min={60}
              max={100}
              step={5}
              value={[over]}
              onValueChange={(value) => setOver(value[0] ?? 85)}
              className="w-24"
            />
          </div>
        </div>
      </CardContent>
      <CardFooter className="justify-between p-3">
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          <Timer className="size-3.5" aria-hidden />
          Resynced 20 minutes ago
        </span>
        <span className="text-[11px] text-subtle tabular-nums">
          {overloaded.length} at risk · 2 free
        </span>
      </CardFooter>
    </Card>
  )
}

interface Role {
  id: string
  name: string
  seats: number
  tone: 'primary' | 'accent' | 'neutral'
}

interface PermRow {
  id: string
  resource: string
  group: string
  levels: Record<string, 'full' | 'edit' | 'view' | 'none'>
}

const ROLES: Role[] = [
  { id: 'owner', name: 'Owner', seats: 3, tone: 'primary' },
  { id: 'admin', name: 'Admin', seats: 5, tone: 'accent' },
  { id: 'member', name: 'Member', seats: 28, tone: 'neutral' },
  { id: 'guest', name: 'Guest', seats: 46, tone: 'neutral' },
]

const PERM_ROWS: PermRow[] = [
  { id: 'p1', resource: 'Billing & invoices', group: 'Finance', levels: { owner: 'full', admin: 'view', member: 'none', guest: 'none' } },
  { id: 'p2', resource: 'Member management', group: 'Organisation', levels: { owner: 'full', admin: 'edit', member: 'none', guest: 'none' } },
  { id: 'p3', resource: 'Data exports', group: 'Data', levels: { owner: 'full', admin: 'full', member: 'edit', guest: 'none' } },
  { id: 'p4', resource: 'API keys', group: 'Developer', levels: { owner: 'full', admin: 'edit', member: 'view', guest: 'none' } },
  { id: 'p5', resource: 'Audit log', group: 'Compliance', levels: { owner: 'full', admin: 'view', member: 'none', guest: 'none' } },
  { id: 'p6', resource: 'Workspace settings', group: 'Organisation', levels: { owner: 'full', admin: 'edit', member: 'view', guest: 'view' } },
]

const LEVEL_TONE = {
  full: 'success',
  edit: 'primary',
  view: 'info',
  none: 'neutral',
} as const

const LEVEL_LABEL: Record<PermRow['levels'][string], string> = {
  full: 'Full control',
  edit: 'Can edit',
  view: 'Read only',
  none: 'No access',
}

const LEVEL_OPTIONS = [
  { value: 'full', label: 'Full control' },
  { value: 'edit', label: 'Can edit' },
  { value: 'view', label: 'Read only' },
  { value: 'none', label: 'No access' },
]

function PermissionsMatrix() {
  const [rows, setRows] = useState(PERM_ROWS)
  const [roleFilter, setRoleFilter] = useState('all')
  const [dirty, setDirty] = useState(false)
  const [editing, setEditing] = useState<{ row: string; role: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const visible = rows.filter((row) => roleFilter === 'all' || row.levels[roleFilter] !== 'none')

  const setLevel = (rowId: string, role: string, level: string): void => {
    setRows((current) =>
      current.map((row) =>
        row.id === rowId ? { ...row, levels: { ...row.levels, [role]: level as PermRow['levels'][string] } } : row,
      ),
    )
    setDirty(true)
  }

  const apply = (): void => {
    setSaving(true)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setSaving(false)
      setDirty(false)
    }, 1200)
  }

  const target = rows.find((row) => row.id === editing?.row)

  const columns: Column<PermRow>[] = [
    {
      key: 'resource',
      header: 'Resource',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium text-fg">{row.resource}</p>
          <p className="truncate text-[10px] text-subtle">{row.group}</p>
        </div>
      ),
    },
    ...ROLES.map((role) => ({
      key: role.id,
      header: (
        <span className="flex flex-col items-end gap-0.5">
          <span>{role.name}</span>
          <span className="font-mono text-[9px] normal-case text-subtle">{role.seats} seats</span>
        </span>
      ),
      align: 'right' as const,
      render: (row: PermRow) => {
        const level = row.levels[role.id]
        return (
          <div className="flex justify-end">
            <button
              type="button"
              aria-label={`Change ${row.resource} for ${role.name}`}
              onClick={() => setEditing({ row: row.id, role: role.id })}
              className="cursor-pointer rounded-md border border-transparent px-1.5 py-0.5 transition-colors hover:border-line"
            >
              <Badge tone={LEVEL_TONE[level]} size="sm">
                {LEVEL_LABEL[level]}
              </Badge>
            </button>
          </div>
        )
      },
    })),
  ]

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">Permissions matrix</CardTitle>
          <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted">
            {dirty ? (
              <Badge tone="warning" size="sm">
                Unsaved changes
              </Badge>
            ) : (
              <Badge tone="success" size="sm">
                In sync
              </Badge>
            )}
            <span>4 roles · 82 seats</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Select
            size="sm"
            className="w-28"
            value={roleFilter}
            onValueChange={setRoleFilter}
            options={[
              { value: 'all', label: 'All roles' },
              { value: 'owner', label: 'Owner' },
              { value: 'admin', label: 'Admin' },
              { value: 'member', label: 'Member' },
            ]}
          />
          <Button size="sm" onClick={apply} loading={saving} disabled={!dirty}>
            {saving ? null : <ShieldCheck className="size-3.5" aria-hidden />}
            Apply
          </Button>
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-3">
        <DataTable columns={columns} rows={visible} empty="No resources for this role" />
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {(Object.keys(LEVEL_LABEL) as (keyof typeof LEVEL_LABEL)[]).map((level) => (
            <Badge key={level} tone={LEVEL_TONE[level]} size="sm">
              {LEVEL_LABEL[level]}
            </Badge>
          ))}
        </div>
      </CardContent>

      <CardFooter className="justify-between p-3">
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          <KeyRound className="size-3.5" aria-hidden />
          Changes are written to the audit log
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          {saving ? <Spinner label="applying" /> : null}
          Last applied 2 days ago
        </span>
      </CardFooter>

      <Dialog
        modal={false}
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
      >
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="text-sm">Change permission</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {target && editing ? (
              <div className="flex flex-col gap-3">
                <div className="rounded-md border border-line p-2.5">
                  <p className="text-[12px] font-medium text-fg">{target.resource}</p>
                  <p className="mt-0.5 text-[11px] text-subtle">
                    Role: {ROLES.find((role) => role.id === editing.role)?.name}
                  </p>
                </div>
                <RadioGroup
                  value={target.levels[editing.role]}
                  onValueChange={(value) => setLevel(target.id, editing.role, value)}
                  className="gap-1.5"
                >
                  {LEVEL_OPTIONS.map((option) => (
                    <RadioItem key={option.value} value={option.value} className="text-[12px]">
                      {option.label}
                    </RadioItem>
                  ))}
                </RadioGroup>
                <Alert tone="warning" icon={<CircleAlert className="size-3.5" aria-hidden />}>
                  Removing access takes effect at the next token refresh, within five minutes.
                </Alert>
              </div>
            ) : (
              <p className="text-[12px] text-muted">Pick a cell in the matrix to change it.</p>
            )}
          </DialogBody>
          <DialogFooter className="justify-end">
            <Button size="sm" variant="secondary" onClick={() => setEditing(null)}>
              Close
            </Button>
            <Button size="sm" onClick={() => setEditing(null)}>
              Save role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

const DIGEST_GROUPS = [
  {
    label: 'Shipped',
    tone: 'success' as const,
    items: [
      { who: 'Lena Ortiz', initials: 'LO', text: 'Presence cursors in the document editor', link: 'PR 2841' },
      { who: 'Dana Kim', initials: 'DK', text: 'Warehouse sync now finishes 4 minutes early', link: 'ATL-1398' },
    ],
  },
  {
    label: 'Reviewed',
    tone: 'primary' as const,
    items: [
      { who: 'Marcus Webb', initials: 'MW', text: 'Approved the policy cache design doc', link: 'DOC 88' },
      { who: 'Priya Raman', initials: 'PR', text: 'Signed off on the Q2 pricing sheet', link: 'SHEET 12' },
    ],
  },
  {
    label: 'Discussed',
    tone: 'warning' as const,
    items: [
      { who: 'Tomas Silva', initials: 'TS', text: 'Raised a blocker on the export audit trail', link: 'THR 22' },
      { who: 'Ines Duarte', initials: 'ID', text: 'Shared 6 support transcripts for tagging', link: '6 files' },
    ],
  },
]

function ActivityDigestEmail() {
  const [period, setPeriod] = useState<'weekly' | 'daily'>('weekly')
  const [sections, setSections] = useState<string[]>(['Shipped', 'Reviewed', 'Discussed'])
  const [expanded, setExpanded] = useState<string[]>(['Shipped'])

  const total = DIGEST_GROUPS.reduce((sum, group) => sum + group.items.length, 0)

  return (
    <div className="w-full">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <Segmented
          size="sm"
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'daily', label: 'Daily digest' },
            { value: 'weekly', label: 'Weekly digest' },
          ]}
        />
        <span className="text-[11px] text-subtle">Preview · Mar 10 – Mar 16</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-fg">
              <span className="font-display text-[11px] font-bold">N</span>
            </span>
            <div>
              <p className="text-[12px] font-semibold text-fg">Northwind workspace</p>
              <p className="text-[10px] text-subtle">You are receiving this because you watch Atlas</p>
            </div>
          </div>
          <span className="font-mono text-[10px] text-subtle">10:04 CET</span>
        </div>

        <div className="flex flex-col gap-3 p-4">
          <div>
            <h3 className="font-display text-base font-semibold tracking-tight text-fg">
              {total} updates across Atlas 4.0
            </h3>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              {period === 'weekly'
                ? 'Here is what moved between Mar 10 and Mar 16. Two of your threads were resolved and four files changed hands.'
                : 'Here is what moved in the last 24 hours. One thread needs your input.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Merged PRs', value: 9 },
              { label: 'Comments', value: 34 },
              { label: 'Decisions', value: 5 },
            ].map((stat) => (
              <div key={stat.label} className="rounded-md border border-line p-2 text-center">
                <span className="block font-display text-lg leading-none font-semibold text-fg tabular-nums">
                  {stat.value}
                </span>
                <span className="mt-1 block text-[10px] tracking-wide text-subtle uppercase">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            {DIGEST_GROUPS.map((group) => {
              const isOpen = expanded.includes(group.label)
              return (
                <div key={group.label} className="overflow-hidden rounded-md border border-line">
                  <div className="flex items-center gap-2 bg-surface-2/50 px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((current) =>
                          current.includes(group.label)
                            ? current.filter((label) => label !== group.label)
                            : [...current, group.label],
                        )
                      }
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                    >
                      <ChevronDown
                        className={cn(
                          'size-3 shrink-0 text-subtle transition-transform',
                          !isOpen && '-rotate-90',
                        )}
                        aria-hidden
                      />
                      <span className="truncate text-[11px] font-semibold tracking-wide text-fg uppercase">
                        {group.label}
                      </span>
                      <Badge tone={group.tone} size="sm" className="tabular-nums">
                        {group.items.length}
                      </Badge>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSections((current) =>
                          current.includes(group.label)
                            ? current.filter((label) => label !== group.label)
                            : [...current, group.label],
                        )
                      }
                      className="shrink-0 cursor-pointer text-[10px] text-muted transition-colors hover:text-fg"
                    >
                      {sections.includes(group.label) ? 'hide' : 'show'}
                    </button>
                  </div>
                  {isOpen && sections.includes(group.label) ? (
                    <ul className="flex flex-col gap-2 p-2.5">
                      {group.items.map((item) => (
                        <li key={item.text} className="flex items-start gap-2">
                          <Avatar fallback={item.initials} size={22} />
                          <div className="min-w-0 flex-1">
                            <p className="text-[12px] leading-snug text-fg">{item.text}</p>
                            <p className="text-[10px] text-subtle">
                              {item.who} · {item.link}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              )
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="soft">
              <ArrowRight className="size-3.5" aria-hidden />
              Open workspace
            </Button>
            <Button size="sm" variant="ghost">
              <Mail className="size-3.5" aria-hidden />
              Reply by email
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-line bg-surface-2/30 px-4 py-3">
          <p className="text-[10px] leading-relaxed text-subtle">
            You get this because you watch the Atlas project. Change the frequency in your notification
            settings, or unsubscribe entirely.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] text-subtle">Frequency</span>
            <Select
              size="sm"
              className="w-32"
              value={period}
              onValueChange={(value) => setPeriod(value === 'daily' ? 'daily' : 'weekly')}
              options={[
                { value: 'daily', label: 'Every weekday' },
                { value: 'weekly', label: 'Every Monday' },
              ]}
            />
            <span className="ml-auto flex items-center gap-1.5 text-[10px] text-subtle">
              <AtSign className="size-3" aria-hidden />
              Reply to <span className="font-mono">digest@northwind.dev</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'ws-project-board',
    name: { zh: '项目看板', en: 'Project Board' },
    description: {
      zh: '可拖拽列与卡片的看板，卡片移动后用布局动画重新编排',
      en: 'A board of draggable columns and cards that re-layout with a layout animation after a move',
    },
    category: 'workspace',
    tags: ['board', 'kanban', 'drag'],
    engines: ['motion', 'radix'],
    deps: ['motion'],
    demo: ProjectBoard,
  },
  {
    id: 'ws-task-list-checkboxes',
    name: { zh: '任务清单', en: 'Task List With Checkboxes' },
    description: {
      zh: '按到期日分组的任务行，含复选框、负责人头像与逾期高亮',
      en: 'Task rows grouped by due date with checkboxes, assignee avatars and overdue highlighting',
    },
    category: 'workspace',
    tags: ['tasks', 'checklist', 'grouping'],
    engines: ['radix'],
    deps: [],
    demo: TaskList,
  },
  {
    id: 'ws-document-editor-presence',
    name: { zh: '协作文档编辑器', en: 'Document Editor With Presence' },
    description: {
      zh: '编辑器页面配在线协作者头像、块类型切换与自动保存状态',
      en: 'An editor page with presence avatars, block-type switching and an autosave state',
    },
    category: 'workspace',
    tags: ['editor', 'presence', 'autosave'],
    engines: ['radix'],
    deps: [],
    demo: DocumentEditor,
  },
  {
    id: 'ws-comment-thread-resolve',
    name: { zh: '评论线程与解决', en: 'Comment Thread With Resolve' },
    description: {
      zh: '可折叠回复的评论线程，开关直接切换解决状态并就地回复',
      en: 'Comment threads with collapsible replies, a toggle that resolves, and inline replying',
    },
    category: 'workspace',
    tags: ['comments', 'threads', 'resolve'],
    engines: ['radix'],
    deps: [],
    demo: CommentThread,
  },
  {
    id: 'ws-file-browser-breadcrumbs',
    name: { zh: '文件浏览器', en: 'File Browser With Breadcrumbs' },
    description: {
      zh: '面包屑、网格与列表双视图、多选计数与右侧详情抽屉',
      en: 'Breadcrumbs, grid and list views, a selection count and a right-hand details sheet',
    },
    category: 'workspace',
    tags: ['files', 'breadcrumbs', 'browser'],
    engines: ['radix'],
    deps: [],
    demo: FileBrowser,
  },
  {
    id: 'ws-video-call-panel',
    name: { zh: '视频通话面板', en: 'Video Call Panel' },
    description: {
      zh: '主讲人磁贴带呼吸描边，参与者网格与麦克风摄像头开关',
      en: 'A pinned speaker tile with a breathing ring, a participant grid and mic and camera toggles',
    },
    category: 'workspace',
    tags: ['video', 'call', 'presence'],
    engines: ['motion', 'radix'],
    deps: ['motion'],
    demo: VideoCallPanel,
  },
  {
    id: 'ws-chat-panel',
    name: { zh: '聊天面板', en: 'Chat Panel' },
    description: {
      zh: '频道消息列表带进场动画、输入中指示与线程摘要',
      en: 'A channel message list with entry animation, a typing indicator and a thread summary',
    },
    category: 'workspace',
    tags: ['chat', 'messages', 'thread'],
    engines: ['motion', 'radix'],
    deps: ['motion'],
    demo: ChatPanel,
  },
  {
    id: 'ws-shared-notes-collaborators',
    name: { zh: '共享笔记与协作者', en: 'Shared Notes With Collaborators' },
    description: {
      zh: '协作者状态条用头像圆点表达在线、光标钉选与自动保存',
      en: 'A collaborator strip with avatar status dots, cursor pins and an autosave indicator',
    },
    category: 'workspace',
    tags: ['notes', 'collaborators', 'presence'],
    engines: ['radix'],
    deps: [],
    demo: SharedNotes,
  },
  {
    id: 'ws-calendar-week-view',
    name: { zh: '日历周视图', en: 'Calendar Week View' },
    description: {
      zh: '时间网格中的日程块支持议程视图切换与冲突预警',
      en: 'Event blocks on a time grid with an agenda view and a conflict warning',
    },
    category: 'workspace',
    tags: ['calendar', 'schedule', 'conflicts'],
    engines: ['radix'],
    deps: [],
    demo: CalendarWeekView,
  },
  {
    id: 'ws-meeting-notes-actions',
    name: { zh: '会议纪要与行动项', en: 'Meeting Notes With Action Items' },
    description: {
      zh: '纪要、逐字稿与决策三个标签页，行动项带负责人与完成进度',
      en: 'Notes, transcript and decision tabs with action items carrying owners and progress',
    },
    category: 'workspace',
    tags: ['meeting', 'notes', 'actions'],
    engines: ['radix'],
    deps: [],
    demo: MeetingNotes,
  },
  {
    id: 'ws-onboarding-checklist',
    name: { zh: '新人入职清单', en: 'Onboarding Checklist' },
    description: {
      zh: '按周折叠的入职任务，顶部用步骤条呈现整体进度与结伴人',
      en: 'Onboarding tasks folded by week with a step indicator for progress and a buddy card',
    },
    category: 'workspace',
    tags: ['onboarding', 'checklist', 'progress'],
    engines: ['radix'],
    deps: [],
    demo: OnboardingChecklist,
  },
  {
    id: 'ws-team-capacity-heatmap',
    name: { zh: '团队负载热力图', en: 'Team Capacity Heatmap' },
    description: {
      zh: '人×周的热力网格按阈值着色，滑块实时改变过载判定',
      en: 'A people-by-week heat grid tinted by threshold, with a slider that moves the overload line',
    },
    category: 'workspace',
    tags: ['capacity', 'heatmap', 'team'],
    engines: ['radix'],
    deps: [],
    demo: TeamCapacityHeatmap,
  },
  {
    id: 'ws-permissions-matrix',
    name: { zh: '权限矩阵', en: 'Permissions Matrix' },
    description: {
      zh: '资源与角色交叉的权限表格，点单元格用单选浮层改级并标记未保存',
      en: 'A resource-by-role permission table where a cell opens a radio sheet and flags unsaved edits',
    },
    category: 'workspace',
    tags: ['permissions', 'matrix', 'roles'],
    engines: ['radix'],
    deps: [],
    demo: PermissionsMatrix,
  },
  {
    id: 'ws-activity-digest-email',
    name: { zh: '活动摘要邮件', en: 'Activity Digest Email' },
    description: {
      zh: '邮件正文把动态按分组折叠，配统计卡片与退订频率设置',
      en: 'An email body that folds activity into groups, with stat cards and a frequency control',
    },
    category: 'workspace',
    tags: ['email', 'digest', 'summary'],
    engines: ['radix'],
    deps: [],
    demo: ActivityDigestEmail,
  },
]

export default entries
