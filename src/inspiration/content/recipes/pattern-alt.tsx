import { useEffect, useMemo, useState, type ReactElement } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  BookMarked,
  Check,
  ChevronRight,
  CircleCheck,
  Cloud,
  CloudOff,
  Copy,
  Download,
  EyeOff,
  FileText,
  Inbox,
  Info,
  Keyboard,
  Link,
  Lock,
  Mail,
  MousePointerClick,
  Plus,
  RefreshCw,
  Search,
  Send,
  Share2,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash,
  TriangleAlert,
  Undo2,
  Upload,
  UserCheck,
  Wifi,
  X,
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
  Kbd,
  Progress,
  Segmented,
  Separator,
  Skeleton,
  Switch,
} from '@/components/ui/primitives'
import { Checkbox, Field, Input, Label, Select, Textarea } from '@/components/ui/inputs'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  EmptyState,
  Pagination,
  ScrollArea,
  tableVariants,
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/overlays'
import { useCopy, useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

function Quiet({ children }: { children: React.ReactNode }): ReactElement {
  return <div className="text-[12px] leading-relaxed text-muted">{children}</div>
}

function DashedNotice({ children }: { children: React.ReactNode }): ReactElement {
  return (
    <p className="rounded-md border border-dashed border-line px-3 py-3 text-center text-[11px] leading-relaxed text-subtle">
      {children}
    </p>
  )
}

function InboxZeroState() {
  const [created, setCreated] = useState<{ id: number; name: string }[]>([])
  const [composing, setComposing] = useState(false)
  const [name, setName] = useState('')
  const [template, setTemplate] = useState('')

  const trimmed = name.trim()
  const valid = trimmed.length >= 3 && !created.some((item) => item.name === trimmed)

  const add = (label: string): void => {
    if (label.trim().length === 0) return
    setCreated((prev) => [{ id: prev.length + 1, name: label.trim() }, ...prev])
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Projects</CardTitle>
              <CardDescription className="text-[13px]">
                Design Systems · 9 members · shared with the whole workspace
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setComposing((value) => !value)}>
              {composing ? <X className="size-4" /> : <Plus className="size-4" />}
              {composing ? 'Cancel' : 'New project'}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          {created.length === 0 && !composing ? (
            <EmptyState
              className="px-2 py-6"
              icon={<Inbox className="size-5" />}
              title="Nothing here yet"
              description="Projects hold libraries, tokens and release history. Start from scratch, or bring in one of three templates."
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button size="sm" onClick={() => setComposing(true)}>
                    <Plus className="size-4" />
                    New project
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => add('Design system')}>
                    <Sparkles className="size-4" />
                    Design system
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => add('Marketing site')}>
                    <Sparkles className="size-4" />
                    Marketing site
                  </Button>
                </div>
              }
            />
          ) : null}

          {composing ? (
            <form
              className="space-y-3 rounded-md border border-line bg-surface-2/50 p-3"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (valid) {
                  add(trimmed)
                  setName('')
                  setComposing(false)
                }
              }}
            >
              <Field
                label="Project name"
                htmlFor="pattern2-empty-name"
                error={trimmed.length >= 3 && created.some((item) => item.name === trimmed) ? 'That name is taken.' : undefined}
                hint="Lowercase words, no spaces."
              >
                <Input
                  id="pattern2-empty-name"
                  autoFocus
                  value={name}
                  placeholder="atlas-tokens"
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" type="submit" disabled={!valid}>
                  Create project
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setComposing(false)}>
                  Cancel
                </Button>
                <span className="text-[11px] text-subtle">You can rename it later.</span>
              </div>
            </form>
          ) : null}

          {created.length > 0 ? (
            <ul className="divide-y divide-line rounded-md border border-line">
              {created.map((item) => (
                <li key={item.id} className="flex items-center gap-2.5 px-3 py-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary">
                    <FileText className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{item.name}</span>
                  <Badge tone="neutral" size="sm">
                    Draft
                  </Badge>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => setCreated((prev) => prev.filter((entry) => entry.id !== item.id))}
                  >
                    <Trash className="size-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}

          {template.length > 0 ? (
            <Alert tone="success" title="Template queued" icon={<Check className="mt-0.5 size-4 text-success" />}>
              Importing the {template} template takes about 30 seconds.
            </Alert>
          ) : null}
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <p className="text-[11px] text-subtle">{created.length} of 10 project slots used.</p>
          <div className="flex items-center gap-2">
            <Select
              size="sm"
              className="w-36"
              value={template}
              onValueChange={setTemplate}
              options={[
                { value: '', label: 'Import template' },
                { value: 'design system', label: 'Design system' },
                { value: 'marketing site', label: 'Marketing site' },
                { value: 'mobile app', label: 'Mobile app' },
              ]}
            />
            <Button size="xs" variant="outline" disabled={template.length === 0} onClick={() => add(template)}>
              <Upload className="size-3.5" />
              Use
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

interface Doc {
  id: string
  title: string
  section: string
  author: string
  updated: string
  words: number
}

const DOCS: Doc[] = [
  { id: 'd1', title: 'Token naming convention', section: 'Design system', author: 'Mira Chen', updated: '12 Mar', words: 1240 },
  { id: 'd2', title: 'Migration guide v2 → v3', section: 'Release', author: 'Priya Raman', updated: '11 Mar', words: 890 },
  { id: 'd3', title: 'Empty state copy guidelines', section: 'Design system', author: 'Lin Okafor', updated: '9 Mar', words: 640 },
  { id: 'd4', title: 'Runbook: regional failover', section: 'Operations', author: 'Sam Whitfield', updated: '8 Mar', words: 2110 },
  { id: 'd5', title: 'Q1 pricing experiments', section: 'Growth', author: 'Marcus Webb', updated: '6 Mar', words: 430 },
  { id: 'd6', title: 'Incident 2026-03-12 postmortem', section: 'Operations', author: 'Dev Rao', updated: '5 Mar', words: 3020 },
  { id: 'd7', title: 'Icon set v4 rationale', section: 'Design system', author: 'Tomás Silva', updated: '4 Mar', words: 780 },
  { id: 'd8', title: 'Audit log retention policy', section: 'Security', author: 'Ana Duarte', updated: '1 Mar', words: 520 },
]

const DOC_SECTIONS = ['Design system', 'Operations', 'Release', 'Security']

function SidebarSearchResults() {
  const [query, setQuery] = useState('')
  const [sections, setSections] = useState<string[]>([])
  const [readOnly, setReadOnly] = useState(false)
  const [minWords, setMinWords] = useState('0')
  const [sort, setSort] = useState('relevance')

  const toggleSection = (section: string): void => {
    setSections((prev) =>
      prev.includes(section) ? prev.filter((item) => item !== section) : [...prev, section],
    )
  }

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const floor = Number(minWords)
    const filtered = DOCS.filter((doc) => {
      const inSection = sections.length === 0 || sections.includes(doc.section)
      const haystack = `${doc.title} ${doc.author} ${doc.section}`.toLowerCase()
      return inSection && doc.words >= floor && (needle.length === 0 || haystack.includes(needle))
    })
    if (sort === 'title') return [...filtered].sort((a, b) => a.title.localeCompare(b.title))
    if (sort === 'longest') return [...filtered].sort((a, b) => b.words - a.words)
    return filtered
  }, [query, sections, minWords, sort])

  return (
    <div className="w-full">
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <aside className="space-y-3 rounded-md border border-line bg-surface-2/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">Sections</span>
                {sections.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSections([])}
                    className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                  >
                    Reset
                  </button>
                ) : null}
              </div>

              <ul className="space-y-1.5">
                {DOC_SECTIONS.map((section) => (
                  <li key={section}>
                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-fg">
                      <Checkbox
                        checked={sections.includes(section)}
                        onCheckedChange={() => toggleSection(section)}
                        aria-label={section}
                      />
                      <span className="min-w-0 flex-1 truncate">{section}</span>
                      <span className="font-mono text-[10px] text-subtle">
                        {DOCS.filter((doc) => doc.section === section).length}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>

              <Separator />

              <label className="flex cursor-pointer items-center gap-2 text-[12px] text-muted">
                <Switch checked={readOnly} onCheckedChange={setReadOnly} />
                Only documents I can edit
              </label>

              <Field label="Minimum length" htmlFor="pattern2-search-min">
                <Select
                  size="sm"
                  value={minWords}
                  onValueChange={setMinWords}
                  options={[
                    { value: '0', label: 'Any length' },
                    { value: '700', label: '700+ words' },
                    { value: '2000', label: '2,000+ words' },
                  ]}
                />
              </Field>

              <Field label="Sort" htmlFor="pattern2-search-sort">
                <Select
                  size="sm"
                  value={sort}
                  onValueChange={setSort}
                  options={[
                    { value: 'relevance', label: 'Relevance' },
                    { value: 'title', label: 'Title A–Z' },
                    { value: 'longest', label: 'Longest first' },
                  ]}
                />
              </Field>
            </aside>

            <div className="min-w-0 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
                <Input
                  value={query}
                  aria-label="Search the knowledge base"
                  placeholder="Search documents…"
                  className="pr-8 pl-9"
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query.length > 0 ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery('')}
                    className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-xs p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-muted">
                  <span className="font-medium text-fg tabular-nums">{results.length}</span> of {DOCS.length} documents
                  {readOnly ? ' you can edit' : ''}
                </p>
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={query.length === 0 && sections.length === 0 && minWords === '0' && !readOnly}
                  onClick={() => {
                    setQuery('')
                    setSections([])
                    setMinWords('0')
                    setReadOnly(false)
                  }}
                >
                  <Undo2 className="size-3.5" />
                  Clear all
                </Button>
              </div>

              <ScrollArea className="h-40 rounded-md border border-line">
                <div className="divide-y divide-line">
                  {results.length === 0 ? (
                    <EmptyState
                      className="px-3 py-6"
                      icon={<Search className="size-5" />}
                      title="No documents match"
                      description="Loosen a section filter or lower the minimum length."
                    />
                  ) : (
                    results.map((doc) => (
                      <div key={doc.id} className="flex items-start gap-2.5 px-3 py-2.5">
                        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-sm bg-surface-2 text-subtle">
                          <FileText className="size-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-fg">{doc.title}</p>
                          <p className="mt-0.5 truncate text-[11px] text-subtle">
                            {doc.section} · {doc.author} · {doc.words.toLocaleString('en-GB')} words
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] text-subtle">{doc.updated}</span>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

const TAG_CHIPS = [
  { id: 'regression', label: 'Regression', count: 9 },
  { id: 'q1-goal', label: 'Q1 goal', count: 14 },
  { id: 'needs-repro', label: 'Needs repro', count: 3 },
  { id: 'mobile', label: 'Mobile', count: 7 },
  { id: 'a11y', label: 'Accessibility', count: 5 },
  { id: 'good-first', label: 'Good first issue', count: 6 },
]

const OPEN_ITEMS = [
  { id: 'p2-1', title: 'Focus ring invisible on dark surfaces', tag: 'regression', size: 'M' },
  { id: 'p2-2', title: 'Breakpoint helper ignores density setting', tag: 'q1-goal', size: 'S' },
  { id: 'p2-3', title: 'Toast never dismisses on iOS Safari', tag: 'regression', size: 'L' },
  { id: 'p2-4', title: 'Docs: explain the focus-visible fallback', tag: 'a11y', size: 'S' },
]

const CLOSED_ITEMS = [
  { id: 'p2-90', title: 'Icon alignment off by one pixel at 16px', tag: 'mobile', size: 'S' },
]

function ChipClearRow() {
  const [active, setActive] = useState<string[]>(['regression', 'a11y'])
  const [assignee, setAssignee] = useState('any')

  const toggle = (id: string): void => {
    setActive((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const matches = [...OPEN_ITEMS, ...CLOSED_ITEMS].filter((item) => active.includes(item.tag))
  const activeTotal = TAG_CHIPS.filter((chip) => active.includes(chip.id)).reduce((sum, chip) => sum + chip.count, 0)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Bug tracker</CardTitle>
              <CardDescription className="text-[13px]">
                Chips stack. “Clear all” only clears the row, never the assignee.
              </CardDescription>
            </div>
            <Badge tone={active.length === 0 ? 'neutral' : 'primary'} size="sm">
              {active.length === 0 ? 'no filters' : `${active.length} active`}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {TAG_CHIPS.map((chip) => {
              const on = active.includes(chip.id)
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(chip.id)}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-medium transition-colors duration-200',
                    on
                      ? 'border-transparent bg-primary text-primary-fg'
                      : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-fg',
                  )}
                >
                  {on ? <X className="size-3" /> : null}
                  {chip.label}
                  <span className={cn('font-mono text-[10px]', on ? 'opacity-70' : 'text-subtle')}>{chip.count}</span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-muted">
              <span className="font-medium text-fg tabular-nums">{matches.length}</span> shown ·{' '}
              <span className="font-mono tabular-nums">{activeTotal}</span> in the wider queue
            </span>
            <Button size="xs" variant="ghost" disabled={active.length === 0} onClick={() => setActive([])}>
              <Undo2 className="size-3.5" />
              Clear all
              <Kbd className="ml-1">Esc</Kbd>
            </Button>
            <div className="ml-auto w-40">
              <Select
                size="sm"
                value={assignee}
                onValueChange={setAssignee}
                options={[
                  { value: 'any', label: 'Anyone' },
                  { value: 'me', label: 'Assigned to me' },
                  { value: 'unassigned', label: 'Unassigned' },
                ]}
              />
            </div>
          </div>

          <Separator />

          <ul className="space-y-1.5">
            {matches.length === 0 ? (
              <DashedNotice>No bug carries every selected label. Remove one to see results.</DashedNotice>
            ) : (
              matches.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-2.5 rounded-md border border-line bg-surface-2/30 px-2.5 py-2"
                >
                  <Badge tone={item.size === 'L' ? 'danger' : item.size === 'M' ? 'warning' : 'neutral'} size="sm">
                    {item.size}
                  </Badge>
                  <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{item.title}</span>
                  <span className="hidden shrink-0 font-mono text-[10px] text-subtle sm:inline">{item.id}</span>
                  <Badge tone="neutral" size="sm">
                    {item.tag}
                  </Badge>
                </li>
              ))
            )}
          </ul>

          <p className="text-[11px] text-subtle">
            {assignee === 'any'
              ? 'Showing every assignee.'
              : assignee === 'me'
                ? 'Filtered to Mira Chen.'
                : 'Filtered to bugs with no assignee yet.'}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

interface Member {
  id: string
  name: string
  initials: string
  role: string
  added: string
}

const INITIAL_MEMBERS: Member[] = [
  { id: 'm1', name: 'Priya Raman', initials: 'PR', role: 'Maintainer', added: '4 Mar' },
  { id: 'm2', name: 'Dev Rao', initials: 'DR', role: 'Maintainer', added: '4 Mar' },
  { id: 'm3', name: 'Lin Okafor', initials: 'LO', role: 'Editor', added: '6 Mar' },
  { id: 'm4', name: 'Tomás Silva', initials: 'TS', role: 'Viewer', added: '9 Mar' },
  { id: 'm5', name: 'Ana Duarte', initials: 'AD', role: 'Viewer', added: '11 Mar' },
]

function SelectionToolbar() {
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS)
  const [selected, setSelected] = useState<string[]>([])
  const [role, setRole] = useState('Editor')
  const [report, setReport] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)
  const reduced = useReducedMotion()

  const allSelected = members.length > 0 && selected.length === members.length
  const someSelected = selected.length > 0 && !allSelected

  const toggle = (id: string): void => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
    setReport('')
  }

  const removeSelected = (): void => {
    const count = selected.length
    setMembers((prev) => prev.filter((member) => !selected.includes(member.id)))
    setSelected([])
    setReport(`${count} ${count === 1 ? 'member' : 'members'} removed from the project`)
    setConfirmRemove(false)
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Project members</CardTitle>
              <CardDescription className="text-[13px]">
                Select rows to reveal the toolbar. Selection survives reordering.
              </CardDescription>
            </div>
            <Badge tone="neutral" size="sm">
              {members.length} people
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 p-4 pt-0">
          <AnimatePresence initial={false}>
            {selected.length > 0 ? (
              <motion.div
                key="toolbar"
                initial={reduced ? false : { opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, height: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap items-center gap-2 rounded-md border border-primary/30 bg-primary-soft/60 px-2.5 py-2">
                  <Badge tone="solid" size="sm">
                    {selected.length} selected
                  </Badge>
                  <Separator orientation="vertical" className="h-5" />
                  <div className="w-32">
                    <Select
                      size="sm"
                      value={role}
                      onValueChange={setRole}
                      options={[
                        { value: 'Editor', label: 'Editor' },
                        { value: 'Viewer', label: 'Viewer' },
                        { value: 'No access', label: 'No access' },
                      ]}
                    />
                  </div>
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => {
                      setMembers((prev) =>
                        prev.map((member) => (selected.includes(member.id) ? { ...member, role } : member)),
                      )
                      setReport(`${selected.length} ${selected.length === 1 ? 'member' : 'members'} set to ${role}`)
                      setSelected([])
                    }}
                  >
                    <UserCheck className="size-3.5" />
                    Apply role
                  </Button>
                  <Button size="xs" variant="secondary" onClick={() => setConfirmRemove(true)}>
                    <Trash className="size-3.5" />
                    Remove
                  </Button>
                  <Button size="xs" variant="ghost" className="ml-auto" onClick={() => setSelected([])}>
                    <X className="size-3.5" />
                    Cancel
                  </Button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="overflow-x-auto rounded-md border border-line">
            <table className={tableVariants.base}>
              <thead className="bg-surface-2/60">
                <tr>
                  <th scope="col" className={cn(tableVariants.head, 'w-10')}>
                    <Checkbox
                      checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                      indeterminate={someSelected}
                      aria-label="Select every member"
                      onCheckedChange={() => setSelected(allSelected ? [] : members.map((member) => member.id))}
                    />
                  </th>
                  <th scope="col" className={tableVariants.head}>
                    Member
                  </th>
                  <th scope="col" className={cn(tableVariants.head, 'hidden sm:table-cell')}>
                    Added
                  </th>
                  <th scope="col" className={tableVariants.head}>
                    Role
                  </th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr
                    key={member.id}
                    data-state={selected.includes(member.id) ? 'selected' : undefined}
                    className={tableVariants.row}
                  >
                    <td className={tableVariants.cell}>
                      <Checkbox
                        checked={selected.includes(member.id)}
                        onCheckedChange={() => toggle(member.id)}
                        aria-label={`Select ${member.name}`}
                      />
                    </td>
                    <td className={tableVariants.cell}>
                      <span className="flex items-center gap-2">
                        <Avatar fallback={member.initials} size={24} />
                        <span className="min-w-0 truncate font-medium text-fg">{member.name}</span>
                      </span>
                    </td>
                    <td className={cn(tableVariants.cell, 'hidden text-muted sm:table-cell')}>{member.added}</td>
                    <td className={tableVariants.cell}>
                      <Badge
                        tone={
                          member.role === 'Maintainer' ? 'primary' : member.role === 'Editor' ? 'info' : 'neutral'
                        }
                        size="sm"
                      >
                        {member.role}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {members.length === 0 ? <DashedNotice>Everyone was removed from this project.</DashedNotice> : null}

          {report.length > 0 ? (
            <p className="flex items-center gap-1.5 text-[11px] text-success">
              <CircleCheck className="size-3.5" />
              {report}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialogContent>
          <div className="space-y-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-danger/15 text-danger">
              <Trash className="size-4" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-fg">
                Remove {selected.length} {selected.length === 1 ? 'member' : 'members'}?
              </h2>
              <p className="text-[13px] leading-relaxed text-muted">
                They lose access immediately. Their comments and history stay in the project.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <AlertDialogCancel>Keep them</AlertDialogCancel>
              <AlertDialogAction onClick={removeSelected}>Remove access</AlertDialogAction>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const LEDGER = [
  { id: 'l1', label: 'Design systems — tokens', amount: 4800, date: '1 Mar' },
  { id: 'l2', label: 'Design systems — seats', amount: 2340, date: '1 Mar' },
  { id: 'l3', label: 'Storage overage, February', amount: 312, date: '4 Mar' },
  { id: 'l4', label: 'Additional editor seats ×4', amount: 960, date: '9 Mar' },
  { id: 'l5', label: 'Priority support uplift', amount: 250, date: '9 Mar' },
  { id: 'l6', label: 'Export credits, 1M rows', amount: 180, date: '12 Mar' },
  { id: 'l7', label: 'Refund — duplicate charge', amount: -960, date: '12 Mar' },
]

function CountPaginationFooter() {
  const [page, setPage] = useState(0)
  const [perPage, setPerPage] = useState('3')
  const [exported, setExported] = useState('')

  const size = Number(perPage)
  const pageCount = Math.max(1, Math.ceil(LEDGER.length / size))
  const current = Math.min(page, pageCount - 1)
  const start = current * size
  const slice = LEDGER.slice(start, start + size)
  const net = LEDGER.reduce((sum, row) => sum + row.amount, 0)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">March statement</CardTitle>
              <CardDescription className="text-[13px]">
                The count, the range and the pager never disagree.
              </CardDescription>
            </div>
            <Badge tone="primary" size="sm">
              net €{net.toLocaleString('en-GB')}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-0">
          <ul className="divide-y divide-line rounded-md border border-line">
            {slice.map((row) => (
              <li key={row.id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{row.label}</span>
                <span className="shrink-0 text-[10px] text-subtle">{row.date}</span>
                <span
                  className={cn(
                    'w-20 shrink-0 text-right font-mono text-[12px] tabular-nums',
                    row.amount < 0 ? 'text-success' : 'text-fg',
                  )}
                >
                  {row.amount < 0 ? '−' : ''}€{Math.abs(row.amount).toLocaleString('en-GB')}
                </span>
              </li>
            ))}
          </ul>

          {exported.length > 0 ? (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-success">
              <CircleCheck className="size-3.5" />
              {exported}
            </p>
          ) : null}
        </CardContent>

        <CardFooter className="flex-col items-stretch gap-3 p-4 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted">
              Showing{' '}
              <span className="font-medium text-fg tabular-nums">
                {slice.length === 0 ? 0 : start + 1}–{start + slice.length}
              </span>{' '}
              of <span className="font-medium text-fg tabular-nums">{LEDGER.length}</span> charges
            </p>
            <div className="flex items-center gap-2">
              <Label htmlFor="pattern2-page-size" className="text-[11px] text-subtle">
                Per page
              </Label>
              <div className="w-20">
                <Select
                  size="sm"
                  value={perPage}
                  onValueChange={(value) => {
                    setPerPage(value)
                    setPage(0)
                  }}
                  options={[
                    { value: '3', label: '3' },
                    { value: '4', label: '4' },
                    { value: '7', label: '7' },
                  ]}
                />
              </div>
              <Button
                size="xs"
                variant="outline"
                onClick={() => setExported(`Exported rows ${start + 1}–${start + slice.length} as CSV`)}
              >
                <Download className="size-3.5" />
                CSV
              </Button>
            </div>
          </div>
          <Pagination
            page={current}
            pageCount={pageCount}
            onChange={setPage}
            getPageLabel={(index) => `Page ${index + 1}`}
          />
        </CardFooter>
      </Card>
    </div>
  )
}

interface FeedItem {
  id: string
  name: string
  initials: string
  action: string
  time: string
}

const FEED: FeedItem[] = [
  { id: 'f1', name: 'Priya Raman', initials: 'PR', action: 'merged Extract the token pipeline', time: '2m' },
  { id: 'f2', name: 'Dev Rao', initials: 'DR', action: 'commented on ATL-509', time: '11m' },
  { id: 'f3', name: 'Lin Okafor', initials: 'LO', action: 'updated the changelog', time: '24m' },
  { id: 'f4', name: 'Sam Whitfield', initials: 'SW', action: 'closed incident 2026-03-12', time: '1h' },
  { id: 'f5', name: 'Tomás Silva', initials: 'TS', action: 'uploaded 6 icon assets', time: '2h' },
]

function LayoutSkeletonFeed() {
  const [loading, setLoading] = useState(true)
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    if (!loading) return
    const timer = window.setTimeout(() => {
      setLoading(false)
      setPhase(1)
    }, 1400)
    return () => window.clearTimeout(timer)
  }, [loading])

  return (
    <div className="w-full">
      <Card>
        <CardContent className="space-y-3.5 p-4">
          <div className="flex items-center justify-between gap-3">
            {loading ? (
              <div className="flex items-center gap-2.5">
                <Skeleton className="size-8 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Avatar fallback="MC" size={32} />
                <div>
                  <p className="text-[13px] font-medium text-fg">Mira Chen</p>
                  <p className="text-[11px] text-subtle">Design Systems · Berlin</p>
                </div>
              </div>
            )}
            <Button
              size="xs"
              variant="outline"
              disabled={loading}
              onClick={() => {
                setLoading(true)
                setPhase(0)
              }}
            >
              {loading ? <RefreshCw className="size-3.5 animate-[atlas-spin_0.9s_linear_infinite]" /> : <RefreshCw className="size-3.5" />}
              {loading ? 'Loading' : 'Reload'}
            </Button>
          </div>

          {loading ? (
            <>
              <div className="space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-10/12" />
                <Skeleton className="h-3 w-8/12" />
              </div>
              <div className="space-y-2 rounded-md border border-line p-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <Skeleton className="size-6 shrink-0 rounded-full" />
                    <Skeleton className="h-2.5 flex-1" />
                    <Skeleton className="h-2.5 w-8 shrink-0" />
                  </div>
                ))}
              </div>
              <Progress indeterminate />
            </>
          ) : (
            <>
              <p className="text-[13px] leading-relaxed text-muted">
                <span className="font-medium text-fg">Aurora</span> shipped to every workspace on Thursday. The
                migration replaces hard-coded radii with the shared token scale and removes four deprecated aliases.
              </p>
              <ul className="divide-y divide-line rounded-md border border-line">
                {FEED.slice(0, phase + 2).map((item) => (
                  <li key={item.id} className="flex items-center gap-2.5 px-3 py-2">
                    <Avatar fallback={item.initials} size={24} />
                    <span className="min-w-0 flex-1 truncate text-[12px] text-muted">
                      <span className="font-medium text-fg">{item.name}</span> {item.action}
                    </span>
                    <span className="shrink-0 text-[10px] text-subtle">{item.time}</span>
                  </li>
                ))}
              </ul>
              {phase === 0 ? (
                <Button size="xs" variant="ghost" onClick={() => setPhase(1)}>
                  Show older activity
                </Button>
              ) : (
                <p className="text-[11px] text-subtle">That is everything from the last 24 hours.</p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function RetryableError() {
  const [phase, setPhase] = useState<'error' | 'retrying' | 'ok'>('error')
  const [attempt, setAttempt] = useState(0)
  const [showTrace, setShowTrace] = useState(false)

  useEffect(() => {
    if (phase !== 'retrying') return
    const timer = window.setTimeout(() => setPhase('ok'), 950)
    return () => window.clearTimeout(timer)
  }, [phase])

  if (phase === 'ok') {
    return (
      <div className="w-full">
        <Card>
          <CardHeader className="p-4 pb-3">
            <CardTitle className="text-[15px]">Usage report</CardTitle>
            <CardDescription className="text-[13px]">
              Loaded after {attempt} retr{attempt === 1 ? 'y' : 'ies'}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 p-4 pt-0">
            <Alert tone="success" title="Upstream healthy">
              The reporting service answered in 210 ms this time.
            </Alert>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                ['Rows processed', '412k'],
                ['Last event', '00:41'],
                ['Cost', '€38.20'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md border border-line bg-surface-2/40 px-3 py-2">
                  <p className="text-[10px] tracking-wide text-subtle uppercase">{label}</p>
                  <p className="font-mono text-[15px] font-medium text-fg tabular-nums">{value}</p>
                </div>
              ))}
            </div>
            <Button size="sm" variant="outline" onClick={() => { setPhase('error'); setAttempt(0) }}>
              Break it again
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Usage report</CardTitle>
              <CardDescription className="text-[13px]">
                The trace id is kept so support can find the exact request.
              </CardDescription>
            </div>
            <Badge tone="danger" size="sm">
              502
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <Alert tone="danger" title="We couldn't load your usage" icon={<TriangleAlert className="mt-0.5 size-4 text-danger" />}>
            The reporting gateway returned a bad response. Nothing on your side changed.
          </Alert>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" loading={phase === 'retrying'} onClick={() => setPhase('retrying')}>
              Try again
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setAttempt((value) => value + 1)
                setPhase('retrying')
              }}
            >
              <RefreshCw className="size-4" />
              Retry with backoff
            </Button>
            <span className="ml-auto font-mono text-[11px] text-subtle">trace_9f2b7c{attempt > 0 ? `-${attempt}` : ''}</span>
          </div>

          <Collapsible className="rounded-md border border-line" open={showTrace} onOpenChange={setShowTrace}>
            <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-muted transition-colors hover:text-fg">
              <span className="flex items-center gap-1.5">
                <Info className="size-3.5" />
                Technical details
              </span>
              <ChevronRight className={cn('size-3.5 text-subtle transition-transform', showTrace && 'rotate-90')} />
            </CollapsibleTrigger>
            <CollapsibleContent className="px-3 pb-2.5">
              <pre className="atlas-code overflow-x-auto rounded-sm bg-bg-alt p-2.5 text-[11px] text-muted">
{`GET /v1/reports/usage?month=2026-03
gateway: reporting-eu-1 (502)
upstream: warehouse-primary (timeout)
retry-after: 20s`}
              </pre>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>
    </div>
  )
}

function PermissionGate() {
  const [requested, setRequested] = useState(false)
  const [scopeOpen, setScopeOpen] = useState(false)
  const [scope, setScope] = useState('projects:read')

  const scopes = [
    ['projects:read', 'Read project metadata', true],
    ['projects:write', 'Create and edit projects', false],
    ['billing:admin', 'Read invoices and change the card', false],
    ['members:invite', 'Invite and remove members', false],
  ] as const

  return (
    <div className="w-full">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-warning/15 text-warning">
            <ShieldAlert className="size-5" />
          </span>
          <div className="space-y-1">
            <p className="font-display text-[15px] font-semibold text-fg">Billing is restricted</p>
            <p className="mx-auto max-w-[24rem] text-[13px] leading-relaxed text-muted">
              Your role is <span className="font-mono text-xs text-fg">member</span>. Billing needs{' '}
              <span className="font-mono text-xs text-fg">billing:admin</span>, granted by a workspace owner.
            </p>
          </div>

          {requested ? (
            <div className="w-full space-y-2">
              <Alert tone="info" title="Request sent to 3 owners" icon={<CircleCheck className="mt-0.5 size-4 text-info" />}>
                You will get an email the moment access is granted.
              </Alert>
              <Button size="xs" variant="ghost" onClick={() => setRequested(false)}>
                Withdraw request
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button size="sm" onClick={() => setRequested(true)}>
                <Send className="size-4" />
                Ask for access
              </Button>
              <Button size="sm" variant="outline" onClick={() => setScopeOpen(true)}>
                <EyeOff className="size-4" />
                What would I see?
              </Button>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <div className="flex -space-x-2">
              {['MC', 'DR', 'LO'].map((initials) => (
                <Avatar key={initials} fallback={initials} size={26} className="ring-2 ring-surface" />
              ))}
            </div>
            <p className="text-[11px] text-subtle">Ana Duarte and 2 others hold billing:admin</p>
          </div>
        </CardContent>
      </Card>

      <Dialog open={scopeOpen} onOpenChange={setScopeOpen} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">If you had access</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <ul className="space-y-1.5">
              {scopes.map(([key, label, granted]) => (
                <li key={key} className="flex items-center gap-2 rounded-md border border-line px-2.5 py-2">
                  {granted ? (
                    <Check className="size-3.5 shrink-0 text-success" />
                  ) : (
                    <Lock className="size-3.5 shrink-0 text-subtle" />
                  )}
                  <code className="font-mono text-[11px] text-fg">{key}</code>
                  <span className="ml-auto text-[11px] text-muted">{label}</span>
                </li>
              ))}
            </ul>
            <Field label="Preview a scope" htmlFor="pattern2-perm-scope">
              <Select value={scope} onValueChange={setScope} options={scopes.map(([key]) => ({ value: key, label: key }))} />
            </Field>
            <p className="text-[13px] leading-relaxed">
              You currently hold{' '}
              <span className="font-mono text-xs text-fg">projects:read</span>. Switching the preview does not change
              your role — it only shows what the screen would contain.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button size="sm" variant="secondary" onClick={() => setScopeOpen(false)}>
              Close preview
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const QUEUED_WRITES = [
  'Rename project to Aurora',
  'Add 3 members to Design Systems',
  'Archive token alias “space.2”',
]

function OfflineState() {
  const [simulated, setSimulated] = useState(true)
  const [flushed, setFlushed] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [queuedNote, setQueuedNote] = useState('')

  useEffect(() => {
    if (simulated || flushed.length >= QUEUED_WRITES.length) return
    const timer = window.setTimeout(() => {
      setFlushed((prev) => [...prev, QUEUED_WRITES[prev.length]])
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [simulated, flushed.length])

  const offline = simulated
  const pending = QUEUED_WRITES.filter((write) => !flushed.includes(write))

  return (
    <div className="w-full">
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {offline ? (
              <Alert tone="warning" title="You're offline" icon={<Wifi className="mt-0.5 size-4 text-warning" />}>
                Writes are held locally and replayed when you reconnect.
              </Alert>
            ) : (
              <Alert tone="success" title="Back online" icon={<CircleCheck className="mt-0.5 size-4 text-success" />}>
                {pending.length === 0 ? 'Everything synced. Nothing was lost.' : `Syncing ${pending.length} changes.`}
              </Alert>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-muted">
              <Switch checked={simulated} onCheckedChange={setSimulated} />
              Simulate offline
            </label>
          </div>

          {pending.length > 0 ? (
            <Progress value={(flushed.length / QUEUED_WRITES.length) * 100} tone="warning" className="h-1.5" />
          ) : null}

          <Field
            label="Note to the team"
            htmlFor="pattern2-offline-note"
            hint={offline ? 'Saving while offline queues the note locally.' : 'Saving while online sends immediately.'}
          >
            <Textarea
              id="pattern2-offline-note"
              rows={2}
              value={note}
              placeholder="Following up on the export request…"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              disabled={note.trim().length < 3}
              onClick={() => {
                if (offline) setQueuedNote(note.trim())
                setNote('')
              }}
            >
              {offline ? <CloudOff className="size-4" /> : <Cloud className="size-4" />}
              {offline ? 'Queue note' : 'Save note'}
            </Button>
            <Button size="sm" variant="ghost" disabled={!offline} onClick={() => setSimulated(false)}>
              <RefreshCw className="size-4" />
              Reconnect
            </Button>
            {queuedNote.length > 0 ? (
              <span className="text-[11px] text-subtle">Queued: “{queuedNote}”</span>
            ) : null}
          </div>

          <ul className="space-y-1.5">
            {QUEUED_WRITES.map((write) => {
              const done = flushed.includes(write)
              return (
                <li
                  key={write}
                  className={cn(
                    'flex items-center gap-2 rounded-md border px-2.5 py-2',
                    done ? 'border-line bg-surface-2/20' : 'border-line bg-surface-2/40',
                  )}
                >
                  {done ? (
                    <CircleCheck className="size-3.5 shrink-0 text-success" />
                  ) : (
                    <RefreshCw className="size-3.5 shrink-0 text-warning" />
                  )}
                  <span className={cn('min-w-0 flex-1 truncate text-[12px]', done ? 'text-subtle line-through' : 'text-fg')}>
                    {write}
                  </span>
                  <Badge tone={done ? 'success' : 'warning'} size="sm">
                    {done ? 'synced' : 'queued'}
                  </Badge>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

interface DraftShape {
  title: string
  owner: string
  schedule: string
}

const SAVED: DraftShape = {
  title: 'Weekly usage digest',
  owner: 'Ana Duarte',
  schedule: 'Mondays at 08:00',
}

function UnsavedGuard() {
  const [draft, setDraft] = useState<DraftShape>(SAVED)
  const [guard, setGuard] = useState<'' | 'close' | 'reload'>('')
  const [saved, setSaved] = useState(false)

  const dirty = draft.title !== SAVED.title || draft.owner !== SAVED.owner || draft.schedule !== SAVED.schedule

  const discard = (): void => {
    setDraft(SAVED)
    setGuard('')
    setSaved(false)
  }

  const persist = (): void => {
    setDraft({ ...draft })
    setSaved(true)
    setGuard('')
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="text-[15px]">Digest settings</CardTitle>
              <CardDescription className="text-[13px]">
                Both the close button and the reload button run the same guard.
              </CardDescription>
            </div>
            <Badge tone={dirty ? 'warning' : saved ? 'success' : 'neutral'} size="sm">
              {dirty ? 'Unsaved changes' : saved ? 'Saved just now' : 'No changes'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Report name" htmlFor="pattern2-guard-title">
              <Input
                id="pattern2-guard-title"
                value={draft.title}
                onChange={(event) => {
                  setDraft((prev) => ({ ...prev, title: event.target.value }))
                  setSaved(false)
                }}
              />
            </Field>
            <Field label="Owner" htmlFor="pattern2-guard-owner">
              <Select
                value={draft.owner}
                onValueChange={(value) => {
                  setDraft((prev) => ({ ...prev, owner: value }))
                  setSaved(false)
                }}
                options={[
                  { value: 'Ana Duarte', label: 'Ana Duarte' },
                  { value: 'Dev Rao', label: 'Dev Rao' },
                  { value: 'Lin Okafor', label: 'Lin Okafor' },
                ]}
              />
            </Field>
          </div>
          <Field label="Delivery" htmlFor="pattern2-guard-schedule">
            <Input
              id="pattern2-guard-schedule"
              value={draft.schedule}
              onChange={(event) => {
                setDraft((prev) => ({ ...prev, schedule: event.target.value }))
                setSaved(false)
              }}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={!dirty} onClick={persist}>
              <Check className="size-4" />
              Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => (dirty ? setGuard('close') : discard())}>
              <X className="size-4" />
              Close editor
            </Button>
            <Button size="sm" variant="ghost" onClick={() => (dirty ? setGuard('reload') : setSaved(false))}>
              <RefreshCw className="size-4" />
              Reload from server
            </Button>
            <span className="ml-auto text-[11px] text-subtle">
              {dirty ? '2 unsaved edits held in memory' : 'Everything matches the server'}
            </span>
          </div>
        </CardContent>
      </Card>

      <Dialog open={guard.length > 0} onOpenChange={(value) => { if (!value) setGuard('') }} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              {guard === 'reload' ? 'Discard and reload?' : 'Close without saving?'}
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <p className="text-[13px] leading-relaxed">
              {guard === 'reload'
                ? 'Reloading pulls the last version from the server. Your local edits are lost.'
                : 'These edits live only in this browser tab. Closing discards them permanently.'}
            </p>
            <div className="space-y-1.5 rounded-md border border-line bg-surface-2/40 p-2.5">
              {(Object.keys(draft) as (keyof DraftShape)[])
                .filter((key) => draft[key] !== SAVED[key])
                .map((key) => (
                  <p key={key} className="text-[11px] leading-relaxed">
                    <span className="text-subtle">{key}: </span>
                    <span className="text-subtle line-through">{SAVED[key]}</span>
                    <span className="text-fg"> → {draft[key]}</span>
                  </p>
                ))}
              {Object.keys(draft).every((key) => draft[key as keyof DraftShape] === SAVED[key as keyof DraftShape]) ? (
                <p className="text-[11px] text-subtle">Nothing differs from the saved version.</p>
              ) : null}
            </div>
          </DialogBody>
          <DialogFooter className="flex-wrap">
            <Button size="sm" variant="ghost" onClick={() => setGuard('')}>
              Keep editing
            </Button>
            <Button size="sm" variant="secondary" onClick={discard}>
              Discard
            </Button>
            <Button size="sm" onClick={persist}>
              Save and {guard === 'reload' ? 'reload' : 'close'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const COPY_TARGETS = [
  { key: 'install', label: 'Install command', value: 'pnpm add @atlas/tokens', tone: 'neutral' as const },
  { key: 'project', label: 'Project id', value: 'prj_7f2a91c4', tone: 'neutral' as const },
  { key: 'token', label: 'Publish token', value: 'atlas_pat_9c1de4b7aa03', tone: 'warning' as const },
]

function CopyFeedbackField() {
  const { copied, copy } = useCopy()
  const [lastKey, setLastKey] = useState('')
  const [failed, setFailed] = useState('')
  const [reveal, setReal] = useState(false)
  const [token, setToken] = useState(COPY_TARGETS[2].value)

  const run = (key: string, value: string): void => {
    setFailed('')
    setLastKey(key)
    void copy(value).then((ok) => {
      if (!ok) setFailed(key)
    })
  }

  const targets = COPY_TARGETS.map((item) => (item.key === 'token' ? { ...item, value: token } : item))

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Credentials</CardTitle>
              <CardDescription className="text-[13px]">
                Each copy confirms inline and reverts after 1.8 seconds.
              </CardDescription>
            </div>
            <Badge tone="warning" size="sm">
              Treat as secret
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5 p-4 pt-0">
          <ul className="space-y-3">
            {targets.map((item) => {
              const active = copied && lastKey === item.key
              const broken = failed === item.key
              const masked = item.tone === 'warning' && !reveal
              return (
                <li key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={`pattern2-copy-${item.key}`} className="text-[12px]">
                      {item.label}
                    </Label>
                    {item.tone === 'warning' ? (
                      <button
                        type="button"
                        onClick={() => setReal((value) => !value)}
                        className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                      >
                        {reveal ? 'Hide' : 'Reveal'}
                      </button>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <code
                      className={cn(
                        'min-w-0 flex-1 truncate rounded-md border px-2.5 py-2 font-mono text-[11px]',
                        broken ? 'border-danger/40 text-danger' : 'border-line bg-surface-2/40 text-fg',
                      )}
                    >
                      {masked ? '••••••••••••••••••••' : item.value}
                    </code>
                    <Button
                      size="sm"
                      variant={active ? 'soft' : 'secondary'}
                      className="w-24 shrink-0"
                      onClick={() => run(item.key, item.value)}
                    >
                      {active ? <CircleCheck className="size-4" /> : <Copy className="size-4" />}
                      {active ? 'Copied' : 'Copy'}
                    </Button>
                  </div>
                  <p className="text-[11px]">
                    {broken ? (
                      <span className="text-danger">Clipboard blocked — allow access and copy again.</span>
                    ) : active ? (
                      <span className="text-success">Copied to your clipboard.</span>
                    ) : (
                      <span className="text-subtle">
                        {item.tone === 'warning'
                          ? 'Server-side only. Never expose this in a browser bundle.'
                          : 'Safe to paste anywhere in your setup.'}
                      </span>
                    )}
                  </p>
                </li>
              )
            })}
          </ul>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="xs"
              variant="outline"
              onClick={() => setToken(`atlas_pat_${Math.random().toString(36).slice(2, 14)}`)}
            >
              <RefreshCw className="size-3.5" />
              Rotate publish token
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                void copy(targets.map((item) => `${item.label}: ${item.value}`).join('\n'))
                setLastKey('install')
              }}
            >
              <Copy className="size-3.5" />
              Copy all
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function LinkShareMenu() {
  const { copied, copy } = useCopy()
  const [access, setAccess] = useState('team')
  const [expiry, setExpiry] = useState('30d')
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState('')

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Q3 research synthesis</CardTitle>
              <CardDescription className="text-[13px]">18 interviews · owned by Lin Okafor</CardDescription>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm">
                  <Share2 className="size-4" />
                  Share
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Q3 research synthesis</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => void copy('https://atlas.design/s/r3s-9f2b')}>
                  <Link className="size-4" />
                  Copy share link
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setSent('Emailed the link to 3 reviewers')}>
                  <Mail className="size-4" />
                  Email the link
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setSent('Posted the link to #research')}>
                  <Send className="size-4" />
                  Send to Slack
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onSelect={() => setSent('Share link revoked')}>
                  <Trash className="size-4" />
                  Revoke link
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex items-center gap-2 rounded-md border border-line bg-surface-2/50 px-2.5 py-2">
            <Link className="size-3.5 shrink-0 text-subtle" />
            <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted">
              atlas.design/s/r3s-9f2b
            </code>
            <Button size="xs" variant="secondary" className="shrink-0" onClick={() => void copy('https://atlas.design/s/r3s-9f2b')}>
              {copied ? <CircleCheck className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? 'Copied' : 'Copy link'}
            </Button>
          </div>

          {sent.length > 0 ? (
            <p className="flex items-center gap-1.5 text-[11px] text-success">
              <CircleCheck className="size-3.5" />
              {sent}
            </p>
          ) : null}

          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button size="sm" variant="outline" block>
                <SlidersHorizontal className="size-4" />
                Link settings
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64">
              <div className="space-y-3">
                <p className="text-[13px] font-medium text-fg">Who can open it</p>
                <Field label="Access" htmlFor="pattern2-share-access">
                  <Select
                    size="sm"
                    value={access}
                    onValueChange={setAccess}
                    options={[
                      { value: 'restricted', label: 'Only invited people' },
                      { value: 'team', label: 'Anyone in Design Systems' },
                      { value: 'public', label: 'Anyone with the link' },
                    ]}
                  />
                </Field>
                <Field label="Expires" htmlFor="pattern2-share-expiry">
                  <Select
                    size="sm"
                    value={expiry}
                    onValueChange={setExpiry}
                    options={[
                      { value: 'never', label: 'Never' },
                      { value: '7d', label: 'In 7 days' },
                      { value: '30d', label: 'In 30 days' },
                    ]}
                  />
                </Field>
                <p className="text-[11px] leading-relaxed text-subtle">
                  {access === 'public'
                    ? 'A public link is indexed if the document is marked searchable.'
                    : access === 'team'
                      ? 'Signed-in workspace members can open it without an invite.'
                      : 'Only the three people below can open it.'}
                </p>
              </div>
            </PopoverContent>
          </Popover>

          <div className="space-y-1.5">
            <SectionRow label="People with access" />
            <ul className="divide-y divide-line rounded-md border border-line">
              {[
                ['Lin Okafor', 'Owner'],
                ['Mira Chen', 'Can edit'],
                ['Dev Rao', 'Can view'],
              ].map(([name, role]) => (
                <li key={name} className="flex items-center gap-2.5 px-3 py-2">
                  <Avatar fallback={name.slice(0, 2)} size={26} />
                  <span className="min-w-0 flex-1 truncate text-[12px] text-fg">{name}</span>
                  <Badge tone={role === 'Owner' ? 'primary' : 'neutral'} size="sm">
                    {role}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function SectionRow({ label }: { label: string }): ReactElement {
  return (
    <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">{label}</p>
  )
}

interface ToastNote {
  id: number
  tone: 'success' | 'warning' | 'info'
  title: string
  detail: string
  left: number
}

const TOAST_TTL = 6

const STACK_RING = {
  success: 'border-success/40',
  warning: 'border-warning/40',
  info: 'border-info/40',
}

function StackingToastQueue() {
  const [toasts, setToasts] = useState<ToastNote[]>([
    { id: 1, tone: 'info', title: 'Pull request merged', detail: 'ATL-421 · Priya Raman', left: 6 },
    { id: 2, tone: 'warning', title: 'Cache purge failed', detail: 'Retry 2 of 3 in 40s', left: 4 },
  ])
  const [counter, setCounter] = useState(2)
  const [paused, setPaused] = useState(false)
  const [running, setRunning] = useState(true)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!running || paused || toasts.length === 0) return
    const timer = window.setTimeout(() => {
      setToasts((prev) =>
        prev
          .map((toast) => ({ ...toast, left: toast.left - 1 }))
          .filter((toast) => toast.left > 0),
      )
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [toasts, running, paused])

  const push = (): void => {
    const id = counter + 1
    setCounter(id)
    setToasts((prev) => [
      { id, tone: 'success', title: 'Export finished', detail: 'usage-2026-03.csv · 412k rows', left: TOAST_TTL },
      ...prev,
    ])
  }

  const top = toasts[0]
  const rest = toasts.slice(1)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Notification centre</CardTitle>
              <CardDescription className="text-[13px]">
                One toast reads clearly; the rest stack behind it and shrink.
              </CardDescription>
            </div>
            <Button size="xs" onClick={push}>
              <BellRing className="size-3.5" />
              Notify me
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-muted">
              <Switch checked={paused} onCheckedChange={setPaused} />
              Hover to pause
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-muted">
              <Switch checked={running} onCheckedChange={setRunning} />
              Auto-dismiss
            </label>
            <Button
              size="xs"
              variant="ghost"
              className="ml-auto"
              disabled={toasts.length === 0}
              onClick={() => setToasts([])}
            >
              Clear all
            </Button>
          </div>

          <div
            className="relative min-h-40 rounded-md border border-line bg-bg-alt/60 p-3"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {toasts.length === 0 ? (
              <p className="absolute inset-0 flex items-center justify-center text-[11px] text-subtle">
                Nothing left to read.
              </p>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <AnimatePresence initial={false}>
                  {top ? (
                    <motion.div
                      key={top.id}
                      layout
                      initial={reduced ? false : { opacity: 0, y: -12, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                      className={cn(
                        'w-full rounded-md border bg-elevated px-3 py-2.5 shadow-md',
                        STACK_RING[top.tone],
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        {top.tone === 'success' ? (
                          <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" />
                        ) : top.tone === 'warning' ? (
                          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
                        ) : (
                          <Info className="mt-0.5 size-4 shrink-0 text-info" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-medium text-fg">{top.title}</p>
                          <p className="mt-0.5 truncate text-[11px] text-muted">{top.detail}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono text-[10px] text-subtle tabular-nums">
                            {running && !paused ? `${top.left}s` : 'held'}
                          </span>
                          <button
                            type="button"
                            aria-label={`Dismiss ${top.title}`}
                            onClick={() => setToasts((prev) => prev.filter((toast) => toast.id !== top.id))}
                            className="cursor-pointer rounded-xs p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
                          >
                            <X className="size-3.5" />
                          </button>
                        </div>
                      </div>
                      <Progress
                        value={(top.left / TOAST_TTL) * 100}
                        tone={top.tone === 'warning' ? 'warning' : top.tone === 'info' ? 'accent' : 'success'}
                        className="mt-2 h-1"
                      />
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {rest.length > 0 ? (
                  <div className="flex w-full items-center gap-2">
                    <div className="flex -space-x-2">
                      {rest.slice(0, 3).map((toast) => (
                        <span
                          key={toast.id}
                          className={cn(
                            'flex size-6 items-center justify-center rounded-full border bg-elevated text-[9px] font-medium text-muted',
                            STACK_RING[toast.tone],
                          )}
                        >
                          {toast.title.slice(0, 1)}
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-subtle">
                      {rest.length} more {rest.length === 1 ? 'notification' : 'notifications'} waiting
                    </p>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

const TOUR_STEPS = [
  {
    title: 'Everything starts as a project',
    body: 'Projects hold your libraries, tokens and release history. Nothing is global by default.',
    target: 'Projects in the sidebar',
  },
  {
    title: 'Filter everything from one row',
    body: 'Chips stack, so two labels narrow to the intersection rather than widening the list.',
    target: 'Filter chips',
  },
  {
    title: 'Select rows, act in bulk',
    body: 'A toolbar appears as soon as one row is selected. It counts what it will change.',
    target: 'Bulk toolbar',
  },
  {
    title: 'Publish with confidence',
    body: 'Releases need their required checklist items cleared before they can ship.',
    target: 'Release checklist',
  },
]

function TourOverlay() {
  const [step, setStep] = useState(0)
  const [spotlight, setSpotlight] = useState(true)
  const [done, setDone] = useState(false)

  const active = TOUR_STEPS[step]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Guided tour</CardTitle>
              <CardDescription className="text-[13px]">
                Four steps, keyboard accessible, dismissible at any point.
              </CardDescription>
            </div>
            <Button size="xs" variant="ghost" onClick={() => setDone(true)}>
              Skip tour
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          {done ? (
            <div className="space-y-3">
              <Alert tone="success" title="Tour skipped" icon={<CircleCheck className="mt-0.5 size-4 text-success" />}>
                You can restart it any time from Help → Product tour.
              </Alert>
              <Button size="sm" variant="outline" onClick={() => { setDone(false); setStep(0) }}>
                Restart the tour
              </Button>
            </div>
          ) : (
            <>
              <div className="relative h-40 overflow-hidden rounded-md border border-line bg-bg-alt/60">
                <div className="flex h-full items-stretch gap-2 p-3">
                  <div className="w-24 shrink-0 rounded-sm border border-line bg-surface-2/40 p-2">
                    <p className="text-[10px] tracking-wide text-subtle uppercase">Sidebar</p>
                    <div className="mt-2 space-y-1.5">
                      {['Projects', 'Members', 'Releases'].map((label, index) => (
                        <div
                          key={label}
                          className={cn(
                            'rounded-xs px-1.5 py-1 text-[10px]',
                            index === 0 ? 'bg-primary-soft text-primary' : 'text-subtle',
                          )}
                        >
                          {label}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="relative min-w-0 flex-1 rounded-sm border border-line bg-surface-2/40 p-2">
                    <p className="text-[10px] tracking-wide text-subtle uppercase">Main</p>
                    <div className="mt-2 space-y-1.5">
                      <div className="h-4 rounded-xs bg-surface" />
                      <div className="h-4 w-4/5 rounded-xs bg-surface" />
                      <div className="h-4 w-3/5 rounded-xs bg-surface" />
                    </div>
                    {spotlight ? (
                      <motion.div
                        key={active.target}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        className="pointer-events-none absolute inset-2 rounded-sm border-2 border-primary shadow-glow"
                      >
                        <span className="absolute -top-2 left-2 rounded-xs bg-primary px-1.5 py-0.5 text-[9px] font-medium text-primary-fg">
                          {active.target}
                        </span>
                      </motion.div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-subtle uppercase">
                  <MousePointerClick className="size-3" />
                  Step {step + 1} of {TOUR_STEPS.length}
                </p>
                <p className="text-[13px] font-medium text-fg">{active.title}</p>
                <Quiet>{active.body}</Quiet>
              </div>

              <div className="flex items-center gap-1.5">
                {TOUR_STEPS.map((entry, index) => (
                  <button
                    key={entry.title}
                    type="button"
                    aria-label={`Go to step ${index + 1}`}
                    aria-current={index === step}
                    onClick={() => setStep(index)}
                    className={cn(
                      'h-1.5 cursor-pointer rounded-pill transition-all duration-300',
                      index === step ? 'w-6 bg-primary' : 'w-3 bg-line-strong',
                    )}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button size="xs" variant="ghost" disabled={step === 0} onClick={() => setStep((value) => Math.max(0, value - 1))}>
                  <ArrowLeft className="size-3.5" />
                  Back
                </Button>
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => setSpotlight((value) => !value)}
                >
                  <EyeOff className="size-3.5" />
                  {spotlight ? 'Hide spotlight' : 'Show spotlight'}
                </Button>
                {step === TOUR_STEPS.length - 1 ? (
                  <Button size="xs" className="ml-auto" onClick={() => setDone(true)}>
                    <Check className="size-3.5" />
                    Finish
                  </Button>
                ) : (
                  <Button size="xs" className="ml-auto" onClick={() => setStep((value) => value + 1)}>
                    Next
                    <ArrowRight className="size-3.5" />
                  </Button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

const SHORTCUT_GROUPS = [
  {
    id: 'global',
    label: 'Global',
    items: [
      { keys: ['⌘', 'K'], action: 'Open the command palette' },
      { keys: ['?'], action: 'Show this cheat sheet' },
      { keys: ['G', 'then', 'B'], action: 'Go to the board' },
      { keys: ['Esc'], action: 'Close the topmost overlay' },
    ],
  },
  {
    id: 'issues',
    label: 'Issues',
    items: [
      { keys: ['I'], action: 'Create an issue' },
      { keys: ['J', 'K'], action: 'Move the row cursor' },
      { keys: ['X'], action: 'Toggle the row selection' },
      { keys: ['E'], action: 'Edit the focused issue' },
    ],
  },
  {
    id: 'editor',
    label: 'Editor',
    items: [
      { keys: ['⌘', 'S'], action: 'Save the current file' },
      { keys: ['⌘', '⇧', 'P'], action: 'Run the command palette' },
      { keys: ['⌘', '⇧', 'F'], action: 'Search inside the library' },
    ],
  },
]

function ShortcutSheet() {
  const [group, setGroup] = useState('global')
  const [query, setQuery] = useState('')
  const [remembered, setRemembered] = useState(false)

  const visible = SHORTCUT_GROUPS.filter((entry) => entry.id === group).filter((entry) =>
    entry.items.some((item) => item.action.toLowerCase().includes(query.trim().toLowerCase())),
  )

  const total = SHORTCUT_GROUPS.reduce((sum, entry) => sum + entry.items.length, 0)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-[15px]">
                <Keyboard className="size-4 text-primary" />
                Keyboard shortcuts
              </CardTitle>
              <CardDescription className="text-[13px]">{total} bindings, grouped by surface.</CardDescription>
            </div>
            <Button size="xs" variant="ghost" onClick={() => setRemembered((value) => !value)}>
              <BookMarked className="size-3.5" />
              {remembered ? 'Remove cheat sheet' : 'Add to favourites'}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              size="sm"
              value={group}
              onChange={setGroup}
              options={SHORTCUT_GROUPS.map((entry) => ({ value: entry.id, label: entry.label }))}
            />
            <div className="relative min-w-40 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter actions…"
                aria-label="Filter shortcut actions"
                className="h-8 w-full rounded-md border border-line bg-surface pr-2 pl-8 text-[12px] text-fg outline-none placeholder:text-subtle focus:border-primary focus:ring-2 focus:ring-primary/25"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {visible.length === 0 ? (
              <DashedNotice>No action in {group} matches “{query.trim()}”.</DashedNotice>
            ) : (
              visible.map((entry) => (
                <section key={entry.id}>
                  <SectionRow label={entry.label} />
                  <ul className="mt-1.5 divide-y divide-line rounded-md border border-line">
                    {entry.items
                      .filter((item) => item.action.toLowerCase().includes(query.trim().toLowerCase()))
                      .map((item) => (
                        <li key={item.action} className="flex items-center gap-3 px-3 py-2">
                          <span className="min-w-0 flex-1 truncate text-[12px] text-muted">{item.action}</span>
                          <span className="flex shrink-0 items-center gap-1">
                            {item.keys.map((key) => (
                              <Kbd key={key}>{key}</Kbd>
                            ))}
                          </span>
                        </li>
                      ))}
                  </ul>
                </section>
              ))
            )}
          </div>

          {remembered ? (
            <p className="flex items-center gap-1.5 text-[11px] text-success">
              <CircleCheck className="size-3.5" />
              Pinned to Help → Shortcuts. It opens with <Kbd>?</Kbd>.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

const CONFIRM_WORD = 'delete'
const TARGET_NAME = 'aurora-tokens'

function TypeToConfirm() {
  const [typed, setTyped] = useState('')
  const [open, setOpen] = useState(false)
  const [deleted, setDeleted] = useState(false)

  const matches = typed.trim().toLowerCase() === CONFIRM_WORD
  const partial = typed.length > 0 && !matches

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Danger zone</CardTitle>
              <CardDescription className="text-[13px]">
                Deletion needs the exact word typed, not just a click.
              </CardDescription>
            </div>
            <Badge tone="danger" size="sm">
              Irreversible
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          {deleted ? (
            <div className="space-y-3">
              <Alert tone="success" title="Project deleted" icon={<CircleCheck className="mt-0.5 size-4 text-success" />}>
                <span className="font-mono text-xs">{TARGET_NAME}</span> and its 14 libraries are gone.
              </Alert>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setDeleted(false)
                  setTyped('')
                }}
              >
                Restore the demo state
              </Button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-danger/30 bg-danger/10 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-fg">Delete {TARGET_NAME}</p>
                  <p className="mt-0.5 text-[11px] text-subtle">
                    Removes the project, its 14 libraries and 2,318 versions. Snapshots are kept 7 days.
                  </p>
                </div>
                <Button size="sm" variant="danger" onClick={() => setOpen(true)}>
                  <Trash className="size-4" />
                  Delete
                </Button>
              </div>

              <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-subtle">
                <Info className="mt-0.5 size-3 shrink-0" />
                Two owners must confirm. This demo stops at the first one.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              Type <span className="font-mono text-primary">{CONFIRM_WORD}</span> to confirm
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <p className="text-[13px] leading-relaxed">
              This permanently removes <span className="font-mono text-xs text-fg">{TARGET_NAME}</span> and everything
              inside it. Snapshots stay for 7 days, then they are purged.
            </p>
            <Field
              label={`Confirmation word`}
              htmlFor="pattern2-confirm-input"
              error={partial ? `Type “${CONFIRM_WORD}” exactly — capital letters are fine.` : undefined}
              hint="Case-insensitive."
            >
              <Input
                id="pattern2-confirm-input"
                autoComplete="off"
                spellCheck={false}
                placeholder={CONFIRM_WORD}
                value={typed}
                aria-invalid={partial}
                onChange={(event) => setTyped(event.target.value)}
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={!matches}
              onClick={() => {
                setDeleted(true)
                setOpen(false)
                setTyped('')
              }}
            >
              <Trash className="size-4" />
              Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'pattern2-empty-actions',
    name: { zh: '空态双操作', en: 'Empty State With Two Actions' },
    description: { zh: '空态提供主次两条路径，并用表单接管新建流程', en: 'An empty state offering a primary and secondary path, with a form takeover' },
    category: 'pattern',
    tags: ['empty-state', 'onboarding', 'actions'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-select'],
    demo: InboxZeroState,
  },
  {
    id: 'pattern2-search-sidebar-filters',
    name: { zh: '搜索与侧栏筛选', en: 'Search With Filters Sidebar' },
    description: { zh: '侧栏承载分组、布尔与最小长度筛选，结果实时收敛', en: 'A sidebar carrying group, boolean and length filters that narrow results live' },
    category: 'pattern',
    tags: ['search', 'filters', 'sidebar'],
    engines: ['radix'],
    deps: ['@radix-ui/react-checkbox', '@radix-ui/react-switch', '@radix-ui/react-select'],
    demo: SidebarSearchResults,
  },
  {
    id: 'pattern2-chip-clear-all',
    name: { zh: '筛选标签清空', en: 'Filter Chip Row With Clear All' },
    description: { zh: '可叠加的筛选标签行，空标签交集给出明确空态提示', en: 'A stacking chip row with a scoped clear-all and an explicit empty intersection' },
    category: 'pattern',
    tags: ['filters', 'chips', 'toolbar'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-select'],
    demo: ChipClearRow,
  },
  {
    id: 'pattern2-selection-toolbar',
    name: { zh: '批量操作工具条', en: 'Bulk Selection Toolbar' },
    description: { zh: '选中即出现工具条，批量改角色与删除都带确认', en: 'A toolbar that appears on selection, with bulk role change and a confirmed delete' },
    category: 'pattern',
    tags: ['bulk', 'selection', 'table'],
    engines: ['motion', 'radix'],
    deps: ['@radix-ui/react-checkbox', '@radix-ui/react-alert-dialog', '@radix-ui/react-select'],
    demo: SelectionToolbar,
  },
  {
    id: 'pattern2-counted-pagination',
    name: { zh: '计数分页页脚', en: 'Pagination With Result Count' },
    description: { zh: '每页条数、区间计数与页码同步，并可导出当前页', en: 'Page size, range count and pager stay in sync, with per-page export' },
    category: 'pattern',
    tags: ['pagination', 'table', 'count'],
    engines: ['radix'],
    deps: ['@radix-ui/react-select'],
    demo: CountPaginationFooter,
  },
  {
    id: 'pattern2-layout-skeleton',
    name: { zh: '结构化骨架屏', en: 'Layout Skeleton' },
    description: { zh: '骨架屏按真实布局占位，加载完成后保留同一结构', en: 'A skeleton matching the real layout so the swap costs nothing visually' },
    category: 'pattern',
    tags: ['skeleton', 'loading', 'layout'],
    engines: ['radix'],
    deps: ['@radix-ui/react-progress', '@radix-ui/react-avatar'],
    demo: LayoutSkeletonFeed,
  },
  {
    id: 'pattern2-retryable-error',
    name: { zh: '可重试错误态', en: 'Error State With Retry' },
    description: { zh: '错误态保留追踪标识与退避重试，成功后回到真实数据', en: 'An error state that keeps the trace id, retries with backoff, then shows real data' },
    category: 'pattern',
    tags: ['error', 'retry', 'states'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-collapsible'],
    demo: RetryableError,
  },
  {
    id: 'pattern2-permission-gate',
    name: { zh: '权限受限态', en: 'Permission Denied With Scope Preview' },
    description: { zh: '说明缺少的权限范围，并允许预览将会看到什么', en: 'Names the missing scope and lets the user preview what access would reveal' },
    category: 'pattern',
    tags: ['permission', 'states', 'access'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog', '@radix-ui/react-select'],
    demo: PermissionGate,
  },
  {
    id: 'pattern2-offline-queue',
    name: { zh: '离线写入队列', en: 'Offline Banner And Queue' },
    description: { zh: '离线时排队写入并在恢复后逐条冲刷，状态可见', en: 'Writes queue while offline and flush one by one on reconnect, visibly' },
    category: 'pattern',
    tags: ['offline', 'queue', 'states'],
    engines: ['radix'],
    deps: ['@radix-ui/react-switch', '@radix-ui/react-progress'],
    demo: OfflineState,
  },
  {
    id: 'pattern2-unsaved-guard',
    name: { zh: '未保存拦截', en: 'Unsaved Changes Guard' },
    description: { zh: '关闭与重载共用同一拦截，并逐字段列出差异', en: 'Close and reload share one guard that lists every changed field' },
    category: 'pattern',
    tags: ['guard', 'dialog', 'forms'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog', '@radix-ui/react-select'],
    demo: UnsavedGuard,
  },
  {
    id: 'pattern2-copy-feedback',
    name: { zh: '复制反馈字段', en: 'Copy Field With Feedback' },
    description: { zh: '每个字段独立确认复制结果，失败时提示放行剪贴板', en: 'Each field confirms its own copy and explains a blocked clipboard' },
    category: 'pattern',
    tags: ['copy', 'feedback', 'secrets'],
    engines: ['radix'],
    deps: ['@radix-ui/react-switch'],
    demo: CopyFeedbackField,
  },
  {
    id: 'pattern2-link-share-menu',
    name: { zh: '链接分享菜单', en: 'Share Menu With Link Copy' },
    description: { zh: '分享菜单复制链接并可调整访问范围与有效期', en: 'A share menu that copies the link and adjusts scope and expiry' },
    category: 'pattern',
    tags: ['share', 'menu', 'link'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dropdown-menu', '@radix-ui/react-popover', '@radix-ui/react-select'],
    demo: LinkShareMenu,
  },
  {
    id: 'pattern2-toast-stack',
    name: { zh: '堆叠通知', en: 'Toast Stack With Stacking' },
    description: { zh: '主通知清晰可读，其余缩为叠层并各自自动消失', en: 'One readable toast with the rest collapsed into a stack that expires' },
    category: 'pattern',
    tags: ['toast', 'stack', 'feedback'],
    engines: ['motion', 'radix'],
    deps: ['@radix-ui/react-switch', '@radix-ui/react-progress'],
    demo: StackingToastQueue,
  },
  {
    id: 'pattern2-onboarding-tour',
    name: { zh: '新手引导浮层', en: 'Onboarding Tour Overlay' },
    description: { zh: '带聚光框的分步引导，可跳过、重启与单独开关聚光', en: 'A stepped tour with a spotlight, skippable, restartable and spotlight-toggleable' },
    category: 'pattern',
    tags: ['onboarding', 'tour', 'overlay'],
    engines: ['motion', 'css'],
    deps: [],
    demo: TourOverlay,
  },
  {
    id: 'pattern2-shortcut-sheet',
    name: { zh: '快捷键速查', en: 'Shortcut Cheat Sheet' },
    description: { zh: '分组速查表，可按动作过滤并固定到帮助菜单', en: 'A grouped cheat sheet filterable by action and pinnable to the help menu' },
    category: 'pattern',
    tags: ['shortcuts', 'keyboard', 'help'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-switch'],
    demo: ShortcutSheet,
  },
  {
    id: 'pattern2-type-to-confirm',
    name: { zh: '输入确认的破坏操作', en: 'Destructive Confirm With Type To Confirm' },
    description: { zh: '删除需精确输入确认词，部分输入即时报错并禁用', en: 'Deletion requires typing the exact word; partial input errors and disables' },
    category: 'pattern',
    tags: ['destructive', 'validation', 'dialog'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: TypeToConfirm,
  },
]

export default entries