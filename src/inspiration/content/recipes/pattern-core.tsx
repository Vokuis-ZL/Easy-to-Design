import { useEffect, useMemo, useState, type ReactElement } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Clock,
  Command,
  Copy,
  Ellipsis,
  Eye,
  Folder,
  FolderOpen,
  Globe,
  KeyRound,
  Link,
  ListFilter,
  Lock,
  Mail,
  Pencil,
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
  User,
  WifiOff,
  X,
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
  Kbd,
  Progress,
  Segmented,
  Separator,
  Skeleton,
  Spinner,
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
  Steps,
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
  DialogTrigger,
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/overlays'
import { useCopy, useInterval, useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

interface ProjectRecord {
  id: string
  name: string
  updated: string
}

function ProjectEmptyState() {
  const [projects, setProjects] = useState<ProjectRecord[]>([])
  const [drafting, setDrafting] = useState(false)
  const [name, setName] = useState('')
  const trimmed = name.trim()

  const create = (label: string): void => {
    setProjects((prev) => [{ id: `p-${prev.length + 1}`, name: label, updated: 'just now' }, ...prev])
    setName('')
    setDrafting(false)
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="text-[15px]">Projects</CardTitle>
              <CardDescription className="text-xs">
                Shared with the design-systems team · 6 members
              </CardDescription>
            </div>
            <Badge tone="neutral" size="sm">
              Free
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-0">
          {projects.length === 0 && !drafting ? (
            <EmptyState
              className="px-2 py-8"
              icon={<FolderOpen className="size-5" />}
              title="No projects yet"
              description="Create your first project to start tracking releases, or start from a template."
              action={
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                  <Button size="sm" onClick={() => setDrafting(true)}>
                    <Plus className="size-4" />
                    New project
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => create('Release template')}>
                    <Upload className="size-4" />
                    Import template
                  </Button>
                </div>
              }
            />
          ) : null}

          {drafting ? (
            <form
              className="space-y-3 rounded-md border border-line bg-surface-2/50 p-3"
              onSubmit={(event) => {
                event.preventDefault()
                if (trimmed) create(trimmed)
              }}
            >
              <Field label="Project name" htmlFor="pattern-empty-name" hint="Lowercase words, no spaces.">
                <Input
                  id="pattern-empty-name"
                  autoFocus
                  value={name}
                  placeholder="atlas-tokens"
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              <div className="flex items-center gap-2">
                <Button size="sm" type="submit" disabled={trimmed.length === 0}>
                  Create project
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setDrafting(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : null}

          {projects.length > 0 ? (
            <ul className="divide-y divide-line">
              {projects.map((project) => (
                <li key={project.id} className="flex items-center gap-2.5 py-2 first:pt-0 last:pb-0">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary">
                    <Folder className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-fg">{project.name}</p>
                    <p className="text-[11px] text-subtle">Updated {project.updated}</p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon-sm" variant="ghost" aria-label={`Actions for ${project.name}`}>
                        <Ellipsis className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => create(`${project.name}-copy`)}>
                        <Copy className="size-4" />
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setDrafting(true)}>
                        <Pencil className="size-4" />
                        Create another
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        destructive
                        onSelect={() =>
                          setProjects((prev) => prev.filter((item) => item.id !== project.id))
                        }
                      >
                        <Trash className="size-4" />
                        Delete project
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>

        <CardFooter className="p-4 pt-3">
          <Badge tone="info" size="sm">
            {projects.length} of 10 slots used
          </Badge>
          <Button size="xs" variant="ghost" className="ml-auto" onClick={() => setDrafting(true)}>
            <Plus className="size-3.5" />
            New project
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

interface SearchRecord {
  id: string
  title: string
  kind: string
  owner: string
  updated: string
  tags: string[]
}

const SEARCH_RECORDS: SearchRecord[] = [
  { id: 's1', title: 'Aurora design tokens', kind: 'Library', owner: 'Mira Chen', updated: '2h ago', tags: ['design', 'tokens'] },
  { id: 's2', title: 'Billing webhook retries', kind: 'Incident', owner: 'Dev Rao', updated: '5h ago', tags: ['billing', 'backend'] },
  { id: 's3', title: 'Onboarding drop-off study', kind: 'Research', owner: 'Lin Okafor', updated: '1d ago', tags: ['growth'] },
  { id: 's4', title: 'Edge cache purge playbook', kind: 'Runbook', owner: 'Sam Whitfield', updated: '2d ago', tags: ['infra', 'backend'] },
  { id: 's5', title: 'Icon set v4 migration', kind: 'Project', owner: 'Mira Chen', updated: '3d ago', tags: ['design'] },
  { id: 's6', title: 'Q3 retention dashboard', kind: 'Dashboard', owner: 'Ana Duarte', updated: '4d ago', tags: ['growth', 'tokens'] },
  { id: 's7', title: 'Session replay sampling', kind: 'Project', owner: 'Dev Rao', updated: '6d ago', tags: ['infra'] },
  { id: 's8', title: 'Empty state copy guidelines', kind: 'Guide', owner: 'Lin Okafor', updated: '1w ago', tags: ['design', 'growth'] },
]

const SEARCH_KINDS = ['Library', 'Incident', 'Project']

function SearchWithFilterRail() {
  const [query, setQuery] = useState('')
  const [kinds, setKinds] = useState<string[]>([])
  const [sort, setSort] = useState('relevance')
  const [opened, setOpened] = useState('')

  const toggleKind = (kind: string): void => {
    setKinds((prev) => (prev.includes(kind) ? prev.filter((item) => item !== kind) : [...prev, kind]))
  }

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = SEARCH_RECORDS.filter((record) => {
      const matchesKind = kinds.length === 0 || kinds.includes(record.kind)
      const haystack = `${record.title} ${record.owner} ${record.tags.join(' ')}`.toLowerCase()
      return matchesKind && (needle.length === 0 || haystack.includes(needle))
    })
    if (sort === 'name') return [...filtered].sort((a, b) => a.title.localeCompare(b.title))
    if (sort === 'oldest') return [...filtered].sort((a, b) => a.updated.localeCompare(b.updated))
    return filtered
  }, [query, kinds, sort])

  const hasFilters = kinds.length > 0

  return (
    <div className="w-full">
      <Card>
        <CardContent className="space-y-3 p-4">
          <Field htmlFor="pattern-search-query" label="Search workspace">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
              <Input
                id="pattern-search-query"
                value={query}
                placeholder="Search docs, incidents, dashboards…"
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
          </Field>

          <div className="grid gap-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <aside className="space-y-2.5 rounded-md border border-line bg-surface-2/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">Filters</p>
                {hasFilters ? (
                  <button
                    type="button"
                    onClick={() => setKinds([])}
                    className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
              <div className="space-y-2">
                {SEARCH_KINDS.map((kind) => (
                  <label key={kind} className="flex cursor-pointer items-center gap-2 text-[13px] text-fg">
                    <Checkbox
                      checked={kinds.includes(kind)}
                      onCheckedChange={() => toggleKind(kind)}
                      aria-label={kind}
                    />
                    <span className="truncate">{kind}</span>
                    <span className="ml-auto font-mono text-[11px] text-subtle">
                      {SEARCH_RECORDS.filter((record) => record.kind === kind).length}
                    </span>
                  </label>
                ))}
              </div>
              <Separator />
              <div className="space-y-1.5">
                <Label className="text-[11px] text-subtle">Sort by</Label>
                <Select
                  size="sm"
                  value={sort}
                  onValueChange={setSort}
                  options={[
                    { value: 'relevance', label: 'Relevance' },
                    { value: 'name', label: 'Name A–Z' },
                    { value: 'oldest', label: 'Oldest first' },
                  ]}
                />
              </div>
            </aside>

            <div className="min-w-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted">
                  <span className="font-medium text-fg tabular-nums">{results.length}</span> result
                  {results.length === 1 ? '' : 's'}
                  {hasFilters ? ' after filters' : ''}
                </p>
                <Button size="xs" variant="ghost" onClick={() => setKinds([])} disabled={!hasFilters}>
                  Clear all
                </Button>
              </div>

              <ScrollArea className="h-44 rounded-md border border-line">
                <div className="p-1.5">
                  {results.length === 0 ? (
                    <EmptyState
                      className="px-3 py-8"
                      icon={<Search className="size-5" />}
                      title="No matching results"
                      description={`Nothing matches “${query.trim()}”. Try a shorter term or clear the filters.`}
                      action={
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setQuery('')
                            setKinds([])
                          }}
                        >
                          Reset search
                        </Button>
                      }
                    />
                  ) : (
                    results.map((record) => {
                      const open = opened === record.id
                      return (
                        <div key={record.id} className="mb-1 rounded-sm">
                          <button
                            type="button"
                            aria-expanded={open}
                            onClick={() => setOpened(open ? '' : record.id)}
                            className="flex w-full cursor-pointer items-start gap-2.5 rounded-sm p-2 text-left transition-colors hover:bg-surface-2"
                          >
                            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-sm bg-surface-2 text-subtle">
                              <FileGlyph kind={record.kind} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-medium text-fg">
                                {record.title}
                              </span>
                              <span className="mt-0.5 block truncate text-[11px] text-subtle">
                                {record.owner} · {record.updated}
                              </span>
                            </span>
                            <Badge tone={record.kind === 'Incident' ? 'danger' : 'neutral'} size="sm">
                              {record.kind}
                            </Badge>
                          </button>
                          {open ? (
                            <div className="ml-8 mt-1 space-y-1.5 rounded-sm border border-line bg-surface-2/40 px-2.5 py-2">
                              <p className="text-[11px] leading-relaxed text-muted">
                                Owned by {record.owner}. Tags:{' '}
                                <span className="font-mono text-fg">{record.tags.join(', ')}</span>.
                              </p>
                              <p className="text-[11px] text-subtle">
                                Opening navigates away from the list and clears the current query.
                              </p>
                              <div className="flex items-center gap-2">
                                <Button
                                  size="xs"
                                  variant="secondary"
                                  onClick={() => {
                                    setOpened('')
                                    setQuery('')
                                  }}
                                >
                                  Open
                                </Button>
                                <Button size="xs" variant="ghost" onClick={() => setOpened('')}>
                                  Close
                                </Button>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      )
                    })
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

function FileGlyph({ kind }: { kind: string }): ReactElement {
  const icon = kind === 'Incident' ? <TriangleAlert className="size-3.5" /> : <ListFilter className="size-3.5" />
  return <span aria-hidden>{icon}</span>
}

const CHIP_GROUPS = [
  { id: 'mine', label: 'Assigned to me', count: 12 },
  { id: 'open', label: 'Open', count: 7 },
  { id: 'urgent', label: 'Urgent', count: 2 },
  { id: 'design', label: 'Design review', count: 5 },
  { id: 'infra', label: 'Infrastructure', count: 3 },
]

const ACTIVE_ISSUES = [
  'Cache purge waits on a stuck deploy',
  'Token namespacing is undocumented',
  'Empty states need icons',
]
const ARCHIVED_ISSUES = ['Legacy export worker', 'v1 webhook contract']

function FilterChipRow() {
  const [active, setActive] = useState<string[]>(['mine', 'open'])
  const [archived, setArchived] = useState(false)

  const toggle = (id: string): void => {
    setActive((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const matched = CHIP_GROUPS.filter((chip) => active.includes(chip.id)).reduce(
    (sum, chip) => sum + chip.count,
    0,
  )

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Issue inbox</CardTitle>
              <CardDescription className="text-xs">Filters stack — every chip narrows the same query.</CardDescription>
            </div>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Reset all filters"
              title="Reset all filters"
              onClick={() => {
                setActive([])
                setArchived(false)
              }}
            >
              <SlidersHorizontal className="size-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {CHIP_GROUPS.map((chip) => {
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
                  <span className={cn('font-mono text-[10px]', on ? 'opacity-70' : 'text-subtle')}>
                    {chip.count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <ListFilter className="size-3.5 text-subtle" />
              <span className="font-medium text-fg tabular-nums">{matched}</span> issues match
            </span>
            {active.length > 0 ? (
              <Button size="xs" variant="ghost" onClick={() => setActive([])}>
                <Undo2 className="size-3.5" />
                Clear all
                <Kbd className="ml-1">Esc</Kbd>
              </Button>
            ) : null}
            <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-xs text-muted">
              <Switch checked={archived} onCheckedChange={setArchived} />
              Include archived
            </label>
          </div>

          <Separator />

          <ul className="space-y-1.5">
            {[...ACTIVE_ISSUES, ...(archived ? ARCHIVED_ISSUES : [])].map((title, index) => (
              <li
                key={title}
                className={cn(
                  'flex items-center gap-2.5 rounded-md border px-2.5 py-2',
                  index >= ACTIVE_ISSUES.length
                    ? 'border-dashed border-line bg-surface-2/20 opacity-70'
                    : 'border-line bg-surface-2/30',
                )}
              >
                <Badge tone={index === 0 ? 'danger' : index === 1 ? 'warning' : 'info'} size="sm">
                  {index === 0 ? 'P0' : index === 1 ? 'P1' : 'P2'}
                </Badge>
                <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{title}</span>
                <span className="font-mono text-[11px] text-subtle">#{412 - index * 7}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

interface BulkRow {
  id: string
  name: string
  kind: string
  owner: string
  status: 'Synced' | 'Review' | 'Draft'
}

const BULK_ROWS: BulkRow[] = [
  { id: 'b1', name: 'invoices-2026-03.pdf', kind: 'Document', owner: 'Mira Chen', status: 'Synced' },
  { id: 'b2', name: 'usage-export.csv', kind: 'Export', owner: 'Dev Rao', status: 'Review' },
  { id: 'b3', name: 'brand-assets.zip', kind: 'Archive', owner: 'Lin Okafor', status: 'Draft' },
  { id: 'b4', name: 'audit-log-2026.jsonl', kind: 'Log', owner: 'Ana Duarte', status: 'Synced' },
]

function BulkSelectionToolbar() {
  const [rows, setRows] = useState<BulkRow[]>(BULK_ROWS)
  const [selected, setSelected] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  const reduced = useReducedMotion()

  const toggleRow = (id: string): void => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const allSelected = rows.length > 0 && selected.length === rows.length
  const someSelected = selected.length > 0 && !allSelected

  const archiveSelected = (): void => {
    const count = selected.length
    setRows((prev) => prev.filter((row) => !selected.includes(row.id)))
    setSelected([])
    setNotice(`${count} ${count === 1 ? 'item' : 'items'} archived`)
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Storage</CardTitle>
              <CardDescription className="text-xs">Select rows to reveal the bulk toolbar.</CardDescription>
            </div>
            <Badge tone="neutral" size="sm">
              {rows.length} items
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 p-4 pt-0">
          <AnimatePresence initial={false}>
            {selected.length > 0 ? (
              <motion.div
                key="bulk-toolbar"
                initial={reduced ? false : { opacity: 0, y: -6, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, height: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap items-center gap-2 rounded-md border border-primary/30 bg-primary-soft/60 px-2.5 py-2">
                  <Badge tone="solid" size="sm">
                    {selected.length} selected
                  </Badge>
                  <Separator orientation="vertical" className="h-5" />
                  <Button size="xs" variant="secondary" onClick={archiveSelected}>
                    <Archive className="size-3.5" />
                    Archive
                  </Button>
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => setNotice(`${selected.length} items marked approved`)}
                  >
                    <Check className="size-3.5" />
                    Approve
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="xs" variant="secondary">
                        <Upload className="size-3.5" />
                        Export
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuLabel>Export selected</DropdownMenuLabel>
                      <DropdownMenuItem onSelect={() => setNotice(`${selected.length} items exported as CSV`)}>
                        <FileGlyph kind="Export" /> CSV
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setNotice(`${selected.length} items exported as JSON`)}>
                        <FileGlyph kind="Export" /> JSON
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button
                    size="xs"
                    variant="ghost"
                    className="ml-auto"
                    onClick={() => setSelected([])}
                  >
                    <X className="size-3.5" />
                    Clear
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
                      aria-label="Select all rows"
                      onCheckedChange={() => setSelected(allSelected ? [] : rows.map((row) => row.id))}
                    />
                  </th>
                  <th scope="col" className={tableVariants.head}>
                    File
                  </th>
                  <th scope="col" className={cn(tableVariants.head, 'hidden sm:table-cell')}>
                    Owner
                  </th>
                  <th scope="col" className={tableVariants.head}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    data-state={selected.includes(row.id) ? 'selected' : undefined}
                    className={tableVariants.row}
                  >
                    <td className={tableVariants.cell}>
                      <Checkbox
                        checked={selected.includes(row.id)}
                        onCheckedChange={() => toggleRow(row.id)}
                        aria-label={`Select ${row.name}`}
                      />
                    </td>
                    <td className={tableVariants.cell}>
                      <span className="block max-w-[10rem] truncate font-medium text-fg">{row.name}</span>
                      <span className="block text-[11px] text-subtle">{row.kind}</span>
                    </td>
                    <td className={cn(tableVariants.cell, 'hidden text-muted sm:table-cell')}>{row.owner}</td>
                    <td className={tableVariants.cell}>
                      <Badge
                        tone={row.status === 'Synced' ? 'success' : row.status === 'Review' ? 'warning' : 'neutral'}
                        size="sm"
                      >
                        {row.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {rows.length === 0 ? (
            <p className="rounded-md border border-dashed border-line px-3 py-4 text-center text-xs text-subtle">
              Everything is archived.
            </p>
          ) : null}

          {notice ? (
            <p className="flex items-center gap-1.5 text-[11px] text-muted">
              <CircleCheck className="size-3.5 text-success" />
              {notice}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

const PAGE_ITEMS = [
  'Usage — January',
  'Usage — February',
  'Usage — March',
  'Ledger export 0042',
  'Ledger export 0043',
  'Ledger export 0044',
  'Audit — week 09',
  'Audit — week 10',
  'Audit — week 11',
  'Tax report 2025',
  'Tax report 2026',
  'Annual statement',
]

function PaginationFooter() {
  const [pageSize, setPageSize] = useState('6')
  const [page, setPage] = useState(0)

  const perPage = Number(pageSize)
  const pageCount = Math.max(1, Math.ceil(PAGE_ITEMS.length / perPage))
  const current = Math.min(page, pageCount - 1)
  const start = current * perPage
  const slice = PAGE_ITEMS.slice(start, start + perPage)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Statements</CardTitle>
              <CardDescription className="text-xs">Footer keeps the count and the pager in sync.</CardDescription>
            </div>
            <Badge tone="primary" size="sm">
              {PAGE_ITEMS.length} total
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-0">
          <ul className="divide-y divide-line rounded-md border border-line">
            {slice.map((item, index) => (
              <li key={item} className="flex items-center gap-3 px-3 py-2.5">
                <FileGlyph kind="Export" />
                <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{item}</span>
                <span className="font-mono text-[11px] text-subtle">
                  {String(start + index + 1).padStart(2, '0')}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>

        <CardFooter className="flex-col items-stretch gap-3 p-4 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">
              Showing{' '}
              <span className="font-medium text-fg tabular-nums">
                {slice.length === 0 ? 0 : start + 1}–{start + slice.length}
              </span>{' '}
              of <span className="font-medium text-fg tabular-nums">{PAGE_ITEMS.length}</span>
            </p>
            <div className="flex items-center gap-2">
              <Label htmlFor="pattern-page-size" className="text-xs text-subtle">
                Rows
              </Label>
              <Select
                className="w-20"
                size="sm"
                value={pageSize}
                onValueChange={(value) => {
                  setPageSize(value)
                  setPage(0)
                }}
                options={[
                  { value: '6', label: '6' },
                  { value: '8', label: '8' },
                  { value: '12', label: '12' },
                ]}
              />
            </div>
          </div>
          <Pagination page={current} pageCount={pageCount} onChange={setPage} className="justify-between" />
        </CardFooter>
      </Card>
    </div>
  )
}

function LayoutSkeleton() {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!loading) return
    const timer = window.setTimeout(() => setLoading(false), 1500)
    return () => window.clearTimeout(timer)
  }, [loading])

  return (
    <div className="w-full">
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex items-center justify-between gap-3">
            {loading ? (
              <div className="flex items-center gap-2.5">
                <Skeleton className="size-9 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Avatar fallback="MC" size={36} />
                <div>
                  <p className="text-[13px] font-medium text-fg">Mira Chen</p>
                  <p className="text-[11px] text-subtle">Platform team</p>
                </div>
              </div>
            )}
            <Button size="xs" variant="outline" onClick={() => setLoading(true)} disabled={loading}>
              {loading ? <Spinner className="text-primary" /> : <RefreshCw className="size-3.5" />}
              {loading ? 'Loading' : 'Reload'}
            </Button>
          </div>

          {loading ? (
            <>
              <div className="space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-11/12" />
                <Skeleton className="h-3 w-7/12" />
              </div>
              <div className="space-y-2.5 rounded-md border border-line p-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <Skeleton className="size-6 shrink-0 rounded-sm" />
                    <Skeleton className="h-2.5 flex-1" />
                    <Skeleton className="h-2.5 w-12" />
                  </div>
                ))}
              </div>
              <Progress indeterminate />
            </>
          ) : (
            <>
              <p className="text-[13px] leading-relaxed text-muted">
                <span className="font-medium text-fg">Aurora</span> rolls out to every workspace on Thursday. The
                migration replaces hard-coded radii with the shared token scale and removes four deprecated aliases.
              </p>
              <div className="space-y-2.5 rounded-md border border-line p-3">
                {[
                  ['Token migration', 'ready'],
                  ['Deprecated aliases', 'ready'],
                  ['Docs update', 'in review'],
                ].map(([title, status]) => (
                  <div key={title} className="flex items-center gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-surface-2 text-subtle">
                      <ListFilter className="size-3.5" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{title}</span>
                    <Badge tone={status === 'ready' ? 'success' : 'warning'} size="sm">
                      {status}
                    </Badge>
                  </div>
                ))}
              </div>
              <Progress value={72} tone="success" />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ErrorRetryState() {
  const [phase, setPhase] = useState<'error' | 'retrying' | 'ok'>('error')
  const [attempts, setAttempts] = useState(0)

  useEffect(() => {
    if (phase !== 'retrying') return
    const timer = window.setTimeout(() => setPhase('ok'), 1000)
    return () => window.clearTimeout(timer)
  }, [phase])

  if (phase === 'ok') {
    return (
      <div className="w-full">
        <Card>
          <CardHeader className="p-4 pb-3">
            <CardTitle className="text-[15px]">Analytics service</CardTitle>
            <CardDescription className="text-xs">Recovered after {attempts} retr{attempts === 1 ? 'y' : 'ies'}.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 p-4 pt-0">
            <Alert tone="success" title="Connection restored">
              The latest 24 hours of event data finished syncing a moment ago.
            </Alert>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ['Events ingested', '1.28M'],
                ['Ingest lag', '42 s'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md border border-line bg-surface-2/40 px-3 py-2.5">
                  <p className="text-[11px] text-subtle">{label}</p>
                  <p className="font-display text-base font-semibold text-fg tabular-nums">{value}</p>
                </div>
              ))}
            </div>
            <Button size="sm" variant="outline" onClick={() => setPhase('error')}>
              Simulate failure again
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
              <CardTitle className="text-[15px]">Analytics service</CardTitle>
              <CardDescription className="text-xs">Error states keep the request id so support can trace it.</CardDescription>
            </div>
            <Badge tone="danger" size="sm">
              503
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <Alert tone="danger" title="We couldn't load your dashboard" icon={<TriangleAlert className="mt-0.5 size-4 text-danger" />}>
            The upstream service did not respond in time. Nothing was changed on your side.
          </Alert>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" loading={phase === 'retrying'} onClick={() => setPhase('retrying')}>
              Retry
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setAttempts((value) => value + 1)
                setPhase('retrying')
              }}
            >
              Retry with backoff
            </Button>
            <span className="ml-auto font-mono text-[11px] text-subtle">
              req_8fa2c1{attempts > 0 ? `-${attempts}` : ''}
            </span>
          </div>

          <Collapsible className="rounded-md border border-line">
            <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-muted transition-colors hover:text-fg">
              Technical details
              <ChevronRight className="size-3.5 text-subtle" />
            </CollapsibleTrigger>
            <CollapsibleContent className="px-3 pb-2">
              <pre className="atlas-code overflow-x-auto rounded-sm bg-bg-alt p-2.5 text-[11px] text-muted">
{`GET /v1/analytics/summary
upstream: ingest-eu-2 (503)
retry-after: 30s`}
              </pre>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>
    </div>
  )
}

function PermissionDeniedState() {
  const [requested, setRequested] = useState(false)
  const [policyOpen, setPolicyOpen] = useState(false)

  return (
    <div className="w-full">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-warning/15 text-warning">
            <ShieldAlert className="size-5" />
          </span>
          <div className="space-y-1">
            <p className="font-display text-[15px] font-semibold text-fg">You don't have access to Billing</p>
            <p className="mx-auto max-w-[22rem] text-[13px] leading-relaxed text-muted">
              Billing is limited to workspace owners and finance members. Ask an owner to grant you the{' '}
              <span className="font-mono text-xs text-fg">billing:admin</span> role.
            </p>
          </div>

          {requested ? (
            <Alert tone="info" className="w-full text-left" title="Request sent">
              Owners usually respond within one business day. We'll email you when access is granted.
            </Alert>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button size="sm" onClick={() => setRequested(true)}>
                <Send className="size-4" />
                Request access
              </Button>
              <Button size="sm" variant="outline" onClick={() => setPolicyOpen(true)}>
                <Eye className="size-4" />
                View access policy
              </Button>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <div className="flex -space-x-2">
              {['MC', 'DR', 'LO'].map((initials) => (
                <Avatar key={initials} fallback={initials} size={26} className="ring-2 ring-bg" />
              ))}
            </div>
            <p className="text-[11px] text-subtle">3 people on your team have this role</p>
          </div>
        </CardContent>
      </Card>

      <Dialog open={policyOpen} onOpenChange={setPolicyOpen} modal={false}>
        <DialogContent size="sm" className="text-left">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">Access policy</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <p className="text-[13px] leading-relaxed">
              Roles are inherited from the workspace directory. Billing access is granted explicitly and audited
              quarterly.
            </p>
            <ul className="space-y-2">
              {[
                ['Owner', 'Full access, including billing', 'text-success'],
                ['Finance member', 'Billing read and write', 'text-info'],
                ['Member', 'No billing access', 'text-subtle'],
              ].map(([role, scope, tone]) => (
                <li key={role} className="flex items-center gap-2 rounded-md border border-line px-2.5 py-2">
                  <Lock className="size-3.5 text-subtle" />
                  <span className="text-[13px] font-medium text-fg">{role}</span>
                  <span className="ml-auto text-[11px] text-muted">{scope}</span>
                  <span className={cn('size-1.5 rounded-full bg-current', tone)} aria-hidden />
                </li>
              ))}
            </ul>
          </DialogBody>
          <DialogFooter>
            <Button size="sm" variant="secondary" onClick={() => setPolicyOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const QUEUED_CHANGES = [
  'Rename “Invoice #2291”',
  'Add note to Aurora migration',
  'Update retention to 90 days',
]

function OfflineBanner() {
  const [browserOnline, setBrowserOnline] = useState(true)
  const [simulated, setSimulated] = useState(true)
  const [resolved, setResolved] = useState<string[]>([])
  const [noteSaved, setNoteSaved] = useState(false)

  useEffect(() => {
    const goOnline = (): void => setBrowserOnline(true)
    const goOffline = (): void => setBrowserOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  useEffect(() => {
    if (browserOnline || resolved.length >= QUEUED_CHANGES.length) return
    const timer = window.setTimeout(() => {
      setResolved((prev) => [...prev, QUEUED_CHANGES[prev.length]])
    }, 1600)
    return () => window.clearTimeout(timer)
  }, [browserOnline, resolved.length])

  const offline = !browserOnline || simulated
  const pending = QUEUED_CHANGES.slice(resolved.length)

  return (
    <div className="w-full">
      <Card>
        <CardContent className="space-y-3 p-4">
          {offline ? (
            <Alert
              tone="warning"
              icon={<WifiOff className="mt-0.5 size-4 text-warning" />}
              title="You're offline"
            >
              Changes are queued locally and will sync as soon as the connection returns.
            </Alert>
          ) : (
            <Alert tone="success" title="Back online" icon={<CircleCheck className="mt-0.5 size-4 text-success" />}>
              Everything is synced. Nothing was lost.
            </Alert>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted">
              <Switch checked={simulated} onCheckedChange={setSimulated} />
              Simulate offline
            </label>
            <Badge tone={pending.length === 0 ? 'success' : 'warning'} size="sm">
              {pending.length} queued
            </Badge>
          </div>

          {pending.length > 0 ? <Progress value={(resolved.length / QUEUED_CHANGES.length) * 100} tone="warning" /> : null}

          <Field label="Note to customer" htmlFor="pattern-offline-note">
            <Input
              id="pattern-offline-note"
              disabled={offline}
              placeholder={offline ? 'Disabled while offline' : 'Add an internal note…'}
              defaultValue="Following up on the export request"
            />
          </Field>

          <div className="flex items-center gap-2">
            <Button size="sm" disabled={offline} onClick={() => setNoteSaved(true)}>
              {noteSaved ? <CircleCheck className="size-4" /> : null}
              {noteSaved ? 'Saved' : 'Save note'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSimulated(false)} disabled={!simulated}>
              <RefreshCw className="size-4" />
              Reconnect
            </Button>
          </div>

          <ul className="space-y-1.5">
            {QUEUED_CHANGES.map((change, index) => {
              const done = index < resolved.length
              return (
                <li
                  key={change}
                  className="flex items-center gap-2 rounded-md border border-line bg-surface-2/30 px-2.5 py-2"
                >
                  {done ? (
                    <CircleCheck className="size-3.5 shrink-0 text-success" />
                  ) : (
                    <Clock className="size-3.5 shrink-0 text-subtle" />
                  )}
                  <span className={cn('min-w-0 flex-1 truncate text-[13px]', done ? 'text-subtle line-through' : 'text-fg')}>
                    {change}
                  </span>
                  {!done ? <Badge tone="neutral" size="sm">Queued</Badge> : null}
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

interface DraftState {
  title: string
  owner: string
  notes: string
}

function UnsavedChangesGuard() {
  const [saved, setSaved] = useState<DraftState>({
    title: 'Q3 retention dashboard',
    owner: 'Ana Duarte',
    notes: 'Cohorts are week-aligned, timezone UTC.',
  })
  const [draft, setDraft] = useState<DraftState>(saved)
  const [guardOpen, setGuardOpen] = useState(false)

  const dirty =
    draft.title !== saved.title || draft.owner !== saved.owner || draft.notes !== saved.notes

  const discard = (): void => {
    setDraft(saved)
    setGuardOpen(false)
  }

  const save = (): void => {
    setSaved(draft)
    setGuardOpen(false)
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-[15px]">
                Dashboard settings
                {dirty ? (
                  <Badge tone="warning" size="sm">
                    Unsaved
                  </Badge>
                ) : (
                  <Badge tone="success" size="sm">
                    Saved
                  </Badge>
                )}
              </CardTitle>
              <CardDescription className="text-xs">The guard intercepts any exit while edits are pending.</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title" htmlFor="pattern-guard-title">
              <Input
                id="pattern-guard-title"
                value={draft.title}
                onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
              />
            </Field>
            <Field label="Owner" htmlFor="pattern-guard-owner">
              <Input
                id="pattern-guard-owner"
                value={draft.owner}
                onChange={(event) => setDraft((prev) => ({ ...prev, owner: event.target.value }))}
              />
            </Field>
          </div>
          <Field label="Notes" htmlFor="pattern-guard-notes">
            <Textarea
              id="pattern-guard-notes"
              rows={3}
              value={draft.notes}
              onChange={(event) => setDraft((prev) => ({ ...prev, notes: event.target.value }))}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={!dirty} onClick={save}>
              <Check className="size-4" />
              Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => (dirty ? setGuardOpen(true) : discard())}>
              Close editor
            </Button>
            <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-subtle">
              <Kbd>Esc</Kbd> closes
            </span>
          </div>
        </CardContent>
      </Card>

      <Dialog open={guardOpen} onOpenChange={setGuardOpen} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              Leave without saving?
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <p className="text-[13px] leading-relaxed">
              Your edits to this dashboard are stored locally. Closing now discards them permanently.
            </p>
            <div className="flex items-center gap-2 rounded-md border border-line bg-surface-2/40 px-2.5 py-2 text-[12px]">
              <CircleAlert className="size-3.5 text-warning" />
              <span className="text-muted">Last saved 12 minutes ago by you.</span>
            </div>
          </DialogBody>
          <DialogFooter className="flex-wrap">
            <Button size="sm" variant="ghost" onClick={() => setGuardOpen(false)}>
              Keep editing
            </Button>
            <Button size="sm" variant="secondary" onClick={discard}>
              Discard
            </Button>
            <Button size="sm" onClick={save}>
              Save and close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function CopyToClipboardField() {
  const { copied, copy } = useCopy()
  const [lastKey, setLastKey] = useState('')
  const [secret, setSecret] = useState('whsec_4c1f9a2be7d84f0aa631')

  const run = (key: string, value: string): void => {
    setLastKey(key)
    void copy(value)
  }

  const fields = [
    { key: 'workspace', label: 'Workspace ID', value: 'ws_9f2b7c41d8e5', tone: 'neutral' as const },
    { key: 'secret', label: 'Webhook signing secret', value: secret, tone: 'warning' as const },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">API credentials</CardTitle>
              <CardDescription className="text-xs">Copy confirms inline, then reverts after 1.8s.</CardDescription>
            </div>
            <Badge tone="info" size="sm">
              Test mode
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5 p-4 pt-0">
          {fields.map((field) => {
            const active = copied && lastKey === field.key
            return (
              <Field key={field.key} label={field.label} htmlFor={`pattern-copy-${field.key}`}>
                <div className="flex items-center gap-2">
                  <Input
                    id={`pattern-copy-${field.key}`}
                    readOnly
                    value={field.value}
                    className="font-mono text-xs"
                  />
                  <Button
                    size="sm"
                    variant={active ? 'soft' : 'secondary'}
                    onClick={() => run(field.key, field.value)}
                    className="w-24 shrink-0"
                  >
                    {active ? <CircleCheck className="size-4" /> : <Copy className="size-4" />}
                    {active ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </Field>
            )
          })}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="xs"
              variant="outline"
              onClick={() => setSecret(`whsec_${Math.random().toString(36).slice(2, 18)}`)}
            >
              <RefreshCw className="size-3.5" />
              Rotate secret
            </Button>
            <p className="text-[11px] text-subtle">
              Rotating invalidates the previous secret after 24 hours.
            </p>
          </div>

          <Alert tone="info" icon={<KeyRound className="mt-0.5 size-4 text-info" />}>
            Never paste a signing secret into a client-side bundle. Keep it in your server environment.
          </Alert>
        </CardContent>
      </Card>
    </div>
  )
}

function ShareMenu() {
  const { copied, copy } = useCopy()
  const [linkOpen, setLinkOpen] = useState(false)
  const [permission, setPermission] = useState('view')
  const [expires, setExpires] = useState('never')
  const [invited, setInvited] = useState(false)
  const [members, setMembers] = useState([
    { id: 'm1', name: 'Mira Chen', initials: 'MC', role: 'Editor' },
    { id: 'm2', name: 'Dev Rao', initials: 'DR', role: 'Viewer' },
  ])

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Aurora research</CardTitle>
              <CardDescription className="text-xs">Invite teammates or publish a link.</CardDescription>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm">
                  <Share2 className="size-4" />
                  Share
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Share “Aurora research”</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => setLinkOpen(true)}>
                  <Link className="size-4" />
                  Copy link
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void copy('mira@atlas.design')}>
                  <Mail className="size-4" />
                  Email a copy
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void copy('Share this: Aurora research')}>
                  <Send className="size-4" />
                  Send to chat
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>
                    <Lock className="size-4" />
                    Link access
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuCheckboxItem
                      checked={permission === 'restricted'}
                      onCheckedChange={() => setPermission('restricted')}
                    >
                      Restricted
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      checked={permission === 'team'}
                      onCheckedChange={() => setPermission('team')}
                    >
                      Anyone in the team
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      checked={permission === 'public'}
                      onCheckedChange={() => setPermission('public')}
                    >
                      Public link
                    </DropdownMenuCheckboxItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <ul className="space-y-2">
            {members.map((member) => (
              <li key={member.id} className="flex items-center gap-2.5">
                <Avatar fallback={member.initials} size={30} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-fg">{member.name}</p>
                  <p className="text-[11px] text-subtle">{member.role}</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon-sm" variant="ghost" aria-label={`Remove ${member.name}`}>
                      <Ellipsis className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setMembers((prev) => [...prev, { id: `${member.id}-new`, name: 'Lin Okafor', initials: 'LO', role: 'Editor' }])}>
                      <User className="size-4" />
                      Duplicate access
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      destructive
                      onSelect={() => setMembers((prev) => prev.filter((item) => item.id !== member.id))}
                    >
                      <Trash className="size-4" />
                      Remove access
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ))}
          </ul>

          <Separator label="or invite by email" />

          <Field label="Email address" htmlFor="pattern-share-email">
            <div className="flex items-center gap-2">
              <Input id="pattern-share-email" type="email" placeholder="teammate@atlas.design" />
              <Button size="sm" variant="secondary" className="shrink-0" onClick={() => setInvited(true)}>
                <Send className="size-4" />
                Invite
              </Button>
            </div>
            {invited ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-success">
                <CircleCheck className="size-3.5" />
                Invitation sent — the row above turns into a member once accepted.
              </p>
            ) : null}
          </Field>

          <Popover open={linkOpen} onOpenChange={setLinkOpen}>
            <PopoverTrigger asChild>
              <Button size="sm" variant="outline" block>
                <Link className="size-4" />
                Link settings
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64">
              <div className="space-y-3">
                <p className="text-[13px] font-medium text-fg">Share link</p>
                <div className="flex items-center gap-2 rounded-md border border-line bg-surface-2/60 px-2 py-1.5">
                  <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted">
                    atlas.design/s/aurora-9f2b
                  </code>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => void copy('https://atlas.design/s/aurora-9f2b')}
                  >
                    {copied ? <CircleCheck className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                <Field label="Access">
                  <Select
                    size="sm"
                    value={permission}
                    onValueChange={setPermission}
                    options={[
                      { value: 'restricted', label: 'Restricted' },
                      { value: 'team', label: 'Team members' },
                      { value: 'public', label: 'Anyone with the link' },
                    ]}
                  />
                </Field>
                <Field label="Expires">
                  <Select
                    size="sm"
                    value={expires}
                    onValueChange={setExpires}
                    options={[
                      { value: 'never', label: 'Never' },
                      { value: '7d', label: 'In 7 days' },
                      { value: '30d', label: 'In 30 days' },
                    ]}
                  />
                </Field>
              </div>
            </PopoverContent>
          </Popover>
        </CardContent>
      </Card>
    </div>
  )
}

interface ToastItem {
  id: number
  tone: 'success' | 'info' | 'warning'
  title: string
  detail: string
  left: number
}

const TOAST_TTL = 5

const TOAST_SEEDS = [
  { tone: 'success' as const, title: 'Deployed to production', detail: 'v2.8.0 · 41s ago', left: 5 },
  { tone: 'info' as const, title: 'New comment on Aurora', detail: 'Lin Okafor: “token names look good”', left: 4 },
]

function ToastStack() {
  const [toasts, setToasts] = useState<ToastItem[]>(
    TOAST_SEEDS.map((seed, index) => ({ ...seed, id: index + 1 })),
  )
  const [paused, setPaused] = useState(false)
  const [counter, setCounter] = useState(TOAST_SEEDS.length)
  const [visible, setVisible] = useState(true)
  const reduced = useReducedMotion()

  useInterval(() => {
    setToasts((prev) =>
      prev
        .map((toast) => ({ ...toast, left: toast.left - 1 }))
        .filter((toast) => toast.left > 0),
    )
  }, visible && !paused ? 1000 : null)

  const dismiss = (id: number): void => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }

  const push = (): void => {
    const id = counter + 1
    setCounter(id)
    setToasts((prev) => [
      ...prev,
      {
        id,
        tone: 'warning',
        title: 'Sync queued',
        detail: '3 changes waiting for the connection',
        left: TOAST_TTL,
      },
    ])
  }

  const toneRing = {
    success: 'border-success/40',
    info: 'border-info/40',
    warning: 'border-warning/40',
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Notifications</CardTitle>
              <CardDescription className="text-xs">Newest on top, older toasts recede and expire on their own.</CardDescription>
            </div>
            <Button size="xs" variant="secondary" onClick={push}>
              <Plus className="size-3.5" />
              Push
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted">
              <Switch checked={paused} onCheckedChange={setPaused} />
              Pause timers
            </label>
            <Button size="xs" variant="ghost" onClick={() => setVisible((value) => !value)}>
              {visible ? 'Hide stack' : 'Show stack'}
            </Button>
          </div>

          <div className="relative h-44 overflow-hidden rounded-md border border-line bg-bg-alt/60 p-2">
            {visible ? (
              <AnimatePresence initial={false}>
                {toasts.length === 0 ? (
                  <motion.p
                    key="empty"
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex h-full items-center justify-center text-center text-xs text-subtle"
                  >
                    All caught up — new notifications appear here.
                  </motion.p>
                ) : (
                  toasts.map((toast, index) => {
                    const depth = toasts.length - 1 - index
                    return (
                      <motion.div
                        key={toast.id}
                        layout
                        initial={reduced ? false : { opacity: 0, y: -16, scale: 0.96 }}
                        animate={{
                          opacity: 1 - depth * 0.28,
                          y: depth * -6,
                          scale: 1 - depth * 0.03,
                        }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, x: 24 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className={cn(
                          'pointer-events-auto mb-1.5 w-full origin-top overflow-hidden rounded-md border bg-surface shadow-sm',
                          toneRing[toast.tone],
                        )}
                      >
                        <div
                          className="flex items-start gap-2 px-2.5 py-2"
                          onMouseEnter={() => setPaused(true)}
                          onMouseLeave={() => setPaused(false)}
                        >
                          <span
                            className={cn(
                              'mt-1 size-1.5 shrink-0 rounded-full',
                              toast.tone === 'success' && 'bg-success',
                              toast.tone === 'info' && 'bg-info',
                              toast.tone === 'warning' && 'bg-warning',
                            )}
                            aria-hidden
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-medium text-fg">{toast.title}</p>
                            <p className="truncate text-[11px] text-subtle">{toast.detail}</p>
                          </div>
                          <button
                            type="button"
                            aria-label={`Dismiss ${toast.title}`}
                            onClick={() => dismiss(toast.id)}
                            className="cursor-pointer rounded-xs p-0.5 text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                        <div className="h-0.5 w-full bg-line">
                          <div
                            className={cn(
                              'h-full transition-[width] duration-1000 ease-linear',
                              toast.tone === 'success' && 'bg-success',
                              toast.tone === 'info' && 'bg-info',
                              toast.tone === 'warning' && 'bg-warning',
                            )}
                            style={{ width: `${(toast.left / TOAST_TTL) * 100}%` }}
                          />
                        </div>
                      </motion.div>
                    )
                  })
                )}
              </AnimatePresence>
            ) : (
              <p className="flex h-full items-center justify-center text-center text-xs text-subtle">
                Stack hidden.
              </p>
            )}
          </div>

          <p className="text-[11px] text-subtle">
            {toasts.length} active · auto-dismiss {TOAST_TTL}s · hover a toast to pause its timer
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

const TOUR_STEPS = [
  { title: 'Your workspace', body: 'Everything you create lives in one place. Switch spaces from the top bar.', hint: 'Filter' },
  { title: 'The command bar', body: 'Press the shortcut to search records, run actions, or jump to a project.', hint: 'Search' },
  { title: 'Invite your team', body: 'Share a read-only link first, then promote teammates to editor when they need it.', hint: 'People' },
]

function OnboardingTour() {
  const [step, setStep] = useState(0)
  const [running, setRunning] = useState(true)
  const reduced = useReducedMotion()

  const active = TOUR_STEPS[step]
  const last = step === TOUR_STEPS.length - 1

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Product tour</CardTitle>
              <CardDescription className="text-xs">A spotlight card anchored to the highlighted region.</CardDescription>
            </div>
            <Button size="xs" variant="ghost" onClick={() => { setStep(0); setRunning(true) }}>
              <Sparkles className="size-3.5" />
              Replay
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="relative rounded-md border border-line bg-bg-alt/60 p-3">
            <div className="flex items-center gap-2 pb-3">
              <Globe className="size-4 text-subtle" />
              <span className="text-[12px] font-medium text-fg">Atlas Design</span>
              <div className="ml-auto flex items-center gap-1.5">
                <Kbd className="h-4 text-[10px]">⌘K</Kbd>
                <Avatar fallback="MC" size={22} />
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-md border border-dashed border-line p-3 text-[11px] text-subtle">
                Recent projects
              </div>
              <div
                className={cn(
                  'rounded-md border p-3 text-[11px] transition-[border-color,box-shadow] duration-300',
                  running && step === 1
                    ? 'border-primary shadow-glow'
                    : 'border-dashed border-line text-subtle',
                )}
              >
                Search everything
              </div>
              <div
                className={cn(
                  'rounded-md border p-3 text-[11px] transition-[border-color,box-shadow] duration-300',
                  running && step === 0
                    ? 'border-primary shadow-glow'
                    : 'border-dashed border-line text-subtle',
                )}
              >
                Workspace switcher
              </div>
              <div
                className={cn(
                  'rounded-md border p-3 text-[11px] transition-[border-color,box-shadow] duration-300',
                  running && step === 2
                    ? 'border-primary shadow-glow'
                    : 'border-dashed border-line text-subtle',
                )}
              >
                People & access
              </div>
            </div>

            {running ? (
              <motion.div
                key={step}
                initial={reduced ? false : { opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                className="mt-3 rounded-lg border border-primary/40 bg-surface p-3 shadow-lg"
              >
                <div className="flex items-start gap-2.5">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-fg">
                    {step + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[13px] font-semibold text-fg">{active.title}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{active.body}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] text-subtle">
                    <Zap className="size-3" />
                    {active.hint}
                  </span>
                  <Button
                    size="xs"
                    variant="ghost"
                    className="ml-auto"
                    onClick={() => setRunning(false)}
                  >
                    Skip
                  </Button>
                  {step > 0 ? (
                    <Button size="xs" variant="outline" onClick={() => setStep((value) => value - 1)}>
                      <ArrowLeft className="size-3.5" />
                      Back
                    </Button>
                  ) : null}
                  <Button
                    size="xs"
                    onClick={() => (last ? setRunning(false) : setStep((value) => value + 1))}
                  >
                    {last ? 'Finish' : 'Next'}
                    {!last ? <ArrowRight className="size-3.5" /> : <Check className="size-3.5" />}
                  </Button>
                </div>
              </motion.div>
            ) : (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-dashed border-line px-3 py-4 text-[12px] text-subtle">
                <CircleCheck className="size-4 text-success" />
                Tour finished. Replay it any time from the header.
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Steps steps={TOUR_STEPS.map((item) => item.title)} current={running ? step : TOUR_STEPS.length} />
            <Progress
              value={running ? ((step + 1) / TOUR_STEPS.length) * 100 : 100}
              tone={running ? 'primary' : 'success'}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

const SHORTCUT_GROUPS: { group: string; items: { keys: string[]; label: string }[] }[] = [
  {
    group: 'General',
    items: [
      { keys: ['⌘', 'K'], label: 'Open the command bar' },
      { keys: ['?'], label: 'Show keyboard shortcuts' },
      { keys: ['G', 'D'], label: 'Go to dashboard' },
      { keys: ['G', 'P'], label: 'Go to projects' },
    ],
  },
  {
    group: 'Editing',
    items: [
      { keys: ['⌘', 'S'], label: 'Save current document' },
      { keys: ['⌘', '⇧', 'K'], label: 'Delete the selected row' },
      { keys: ['⌘', 'Z'], label: 'Undo the last change' },
    ],
  },
  {
    group: 'Navigation',
    items: [
      { keys: ['J'], label: 'Next issue' },
      { keys: ['K'], label: 'Previous issue' },
      { keys: ['X'], label: 'Toggle selection' },
      { keys: ['E'], label: 'Archive selection' },
    ],
  },
]

function ShortcutCheatSheet() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('all')

  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      const target = event.target
      if (target instanceof HTMLElement) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable) return
      }
      if (event.key === '?' || (event.key === '/' && event.shiftKey)) {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const needle = query.trim().toLowerCase()
  const groups = SHORTCUT_GROUPS.filter(
    (entry) =>
      (group === 'all' || entry.group === group) &&
      (needle.length === 0 || entry.items.some((item) => item.label.toLowerCase().includes(needle))),
  )

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Keyboard</CardTitle>
              <CardDescription className="text-xs">Press “?” anywhere on the page, or use the button.</CardDescription>
            </div>
            <Dialog open={open} onOpenChange={setOpen} modal={false}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Command className="size-4" />
                  Shortcuts
                </Button>
              </DialogTrigger>
              <DialogContent size="lg">
                <DialogHeader>
                  <DialogTitle className="font-display text-base font-semibold">
                    Keyboard shortcuts
                  </DialogTitle>
                </DialogHeader>
                <DialogBody className="space-y-3">
                  <Field label="Filter shortcuts" htmlFor="pattern-shortcut-query">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
                      <Input
                        id="pattern-shortcut-query"
                        value={query}
                        placeholder="Search actions…"
                        className="pl-9"
                        onChange={(event) => setQuery(event.target.value)}
                      />
                    </div>
                  </Field>

                  <Segmented
                    size="sm"
                    value={group}
                    onChange={setGroup}
                    options={[
                      { value: 'all', label: 'All' },
                      { value: 'General', label: 'General' },
                      { value: 'Editing', label: 'Editing' },
                      { value: 'Navigation', label: 'Navigation' },
                    ]}
                  />

                  <div className="max-h-64 space-y-4 overflow-y-auto pr-1">
                    {groups.length === 0 ? (
                      <p className="py-6 text-center text-xs text-subtle">
                        No shortcut matches “{query.trim()}”.
                      </p>
                    ) : (
                      groups.map((entry) => (
                        <div key={entry.group} className="space-y-1.5">
                          <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">
                            {entry.group}
                          </p>
                          <ul className="divide-y divide-line rounded-md border border-line">
                            {entry.items
                              .filter((item) => needle.length === 0 || item.label.toLowerCase().includes(needle))
                              .map((item) => (
                                <li
                                  key={item.label}
                                  className="flex items-center justify-between gap-3 px-3 py-2"
                                >
                                  <span className="truncate text-[13px] text-fg">{item.label}</span>
                                  <span className="flex shrink-0 items-center gap-1">
                                    {item.keys.map((key) => (
                                      <Kbd key={key}>{key}</Kbd>
                                    ))}
                                  </span>
                                </li>
                              ))}
                          </ul>
                        </div>
                      ))
                    )}
                  </div>
                </DialogBody>
                <DialogFooter>
                  <span className="mr-auto text-[11px] text-subtle">
                    Shortcuts are disabled while typing in a field.
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
                    Close
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ['⌘K', 'Command bar'],
              ['G', 'Go to…'],
              ['X', 'Select row'],
              ['E', 'Archive'],
            ].map(([key, label]) => (
              <div
                key={key}
                className="flex items-center gap-2 rounded-md border border-line bg-surface-2/40 px-2.5 py-2"
              >
                <Kbd className="h-5 min-w-6 px-1.5">{key}</Kbd>
                <span className="truncate text-[12px] text-muted">{label}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-subtle">
            Tip: press <Kbd>?</Kbd> to toggle the full sheet from anywhere in the app.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

function ConfirmAndSuspend() {
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [revokeSessions, setRevokeSessions] = useState(true)
  const [suspended, setSuspended] = useState(false)

  const target = 'aurora-research'
  const matches = confirmation.trim() === target

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Project access</CardTitle>
              <CardDescription className="text-xs">Destructive confirmations ask for the exact name.</CardDescription>
            </div>
            {suspended ? (
              <Badge tone="warning" size="sm">
                Suspended
              </Badge>
            ) : (
              <Badge tone="success" size="sm">
                Active
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          {suspended ? (
            <>
              <Alert
                tone="warning"
                title="Project suspended"
                icon={<Lock className="mt-0.5 size-4 text-warning" />}
              >
                Every member sees a read-only notice. Data and history are preserved for 30 days.
              </Alert>
              <div className="rounded-md border border-line">
                <div className="flex items-center gap-2.5 px-3 py-2.5">
                  <Avatar fallback="AR" size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-fg">{target}</p>
                    <p className="text-[11px] text-subtle">Suspended just now by you</p>
                  </div>
                  <Button size="xs" variant="secondary" onClick={() => setSuspended(false)}>
                    <Undo2 className="size-3.5" />
                    Restore
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-subtle">
                <Clock className="size-3.5" />
                Auto-deletion starts in 30 days unless restored.
              </div>
            </>
          ) : (
            <>
              <div className="rounded-md border border-line">
                <div className="flex items-center gap-2.5 px-3 py-2.5">
                  <Avatar fallback="AR" size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-[13px] font-medium text-fg">{target}</p>
                    <p className="text-[11px] text-subtle">14 members · 62 documents</p>
                  </div>
                  <Button size="xs" variant="danger" onClick={() => setOpen(true)}>
                    <TriangleAlert className="size-3.5" />
                    Suspend
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] text-subtle">
                <ShieldAlert className="size-3.5" />
                Suspension is reversible. Deletion is not offered here on purpose.
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value)
          if (!value) setConfirmation('')
        }}
      >
        <AlertDialogContent>
          <div className="space-y-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-danger/15 text-danger">
              <TriangleAlert className="size-4" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-fg">Suspend this project?</h2>
              <p className="text-[13px] leading-relaxed text-muted">
                All 14 members lose write access immediately. Nothing is deleted today.
              </p>
            </div>

            <Field
              label={`Type ${target} to confirm`}
              htmlFor="pattern-suspend-confirm"
              error={confirmation.length > 0 && !matches ? 'The name does not match.' : undefined}
            >
              <Input
                id="pattern-suspend-confirm"
                autoComplete="off"
                spellCheck={false}
                value={confirmation}
                placeholder={target}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </Field>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface-2/40 px-2.5 py-2">
              <Checkbox
                checked={revokeSessions}
                onCheckedChange={(value) => setRevokeSessions(value === true)}
                className="mt-0.5"
              />
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-fg">Also sign everyone out</span>
                <span className="block text-[11px] text-subtle">
                  Members must sign in again to see the suspension notice.
                </span>
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <AlertDialogCancel>Keep active</AlertDialogCancel>
              <AlertDialogAction
                disabled={!matches}
                onClick={() => {
                  setSuspended(true)
                  setConfirmation('')
                }}
              >
                Suspend project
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
    id: 'pattern-empty-state',
    name: { zh: '空状态与新建引导', en: 'Empty State With Dual Actions' },
    description: { zh: '空列表加主次两个动作，主动作就地展开创建表单', en: 'An empty list with a primary and secondary action, where the primary expands an inline create form' },
    category: 'pattern',
    tags: ['empty-state', 'onboarding', 'card'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dropdown-menu'],
    demo: ProjectEmptyState,
  },
  {
    id: 'pattern-search-filter-rail',
    name: { zh: '搜索结果与筛选侧栏', en: 'Search Results With Filter Rail' },
    description: { zh: '左侧复选筛选、右侧结果列表与排序联动', en: 'A checkbox filter rail driving a result list with sorting and reset' },
    category: 'pattern',
    tags: ['search', 'filters', 'list'],
    engines: ['radix'],
    deps: ['@radix-ui/react-select'],
    demo: SearchWithFilterRail,
  },
  {
    id: 'pattern-filter-chip-row',
    name: { zh: '筛选标签行', en: 'Filter Chip Row' },
    description: { zh: '可叠加的筛选标签与一键清空，显示命中数量', en: 'Stackable filter chips with a clear-all affordance and a live match count' },
    category: 'pattern',
    tags: ['filters', 'chips', 'toolbar'],
    engines: ['radix'],
    deps: ['@radix-ui/react-switch'],
    demo: FilterChipRow,
  },
  {
    id: 'pattern-bulk-selection-toolbar',
    name: { zh: '批量选择工具条', en: 'Bulk Selection Toolbar' },
    description: { zh: '选中行后从上方滑入的批量操作工具条', en: 'A bulk action toolbar that slides in once rows are selected' },
    category: 'pattern',
    tags: ['table', 'selection', 'motion'],
    engines: ['radix', 'motion'],
    deps: ['@radix-ui/react-checkbox', '@radix-ui/react-dropdown-menu', 'motion'],
    demo: BulkSelectionToolbar,
  },
  {
    id: 'pattern-pagination-footer',
    name: { zh: '分页与结果计数', en: 'Pagination And Result Count' },
    description: { zh: '底部分页器与结果范围、每页条数保持同步', en: 'A footer pager kept in sync with the result range and rows-per-page control' },
    category: 'pattern',
    tags: ['pagination', 'table', 'footer'],
    engines: ['radix'],
    deps: ['@radix-ui/react-select'],
    demo: PaginationFooter,
  },
  {
    id: 'pattern-loading-skeleton',
    name: { zh: '骨架屏匹配布局', en: 'Layout Matching Skeleton' },
    description: { zh: '骨架块尺寸与真实内容一一对应，加载完成无缝替换', en: 'Skeleton blocks sized to match the real layout so loading swaps without a jump' },
    category: 'pattern',
    tags: ['skeleton', 'loading', 'layout'],
    engines: ['css'],
    deps: [],
    demo: LayoutSkeleton,
  },
  {
    id: 'pattern-error-retry',
    name: { zh: '错误状态与重试', en: 'Error State With Retry' },
    description: { zh: '保留请求 ID 的错误面板、可展开技术细节与重试', en: 'An error panel that keeps the request id, expands technical detail, and retries' },
    category: 'pattern',
    tags: ['error', 'retry', 'details'],
    engines: ['radix'],
    deps: ['@radix-ui/react-collapsible'],
    demo: ErrorRetryState,
  },
  {
    id: 'pattern-permission-denied',
    name: { zh: '无权限状态', en: 'Permission Denied State' },
    description: { zh: '说明缺失角色并提供申请权限与策略说明', en: 'Explains the missing role and offers both an access request and the policy' },
    category: 'pattern',
    tags: ['permission', 'empty-state', 'dialog'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: PermissionDeniedState,
  },
  {
    id: 'pattern-offline-banner',
    name: { zh: '离线横幅与队列', en: 'Offline Banner And Queue' },
    description: { zh: '监听浏览器在线状态并展示待同步队列进度', en: 'Listens to browser connectivity and shows the queued-change sync progress' },
    category: 'pattern',
    tags: ['offline', 'banner', 'sync'],
    engines: ['css'],
    deps: [],
    demo: OfflineBanner,
  },
  {
    id: 'pattern-unsaved-changes-guard',
    name: { zh: '未保存拦截', en: 'Unsaved Changes Guard' },
    description: { zh: '脏状态检测后在关闭前拦截并提供三种出口', en: 'Dirty-state detection that intercepts closing and offers discard, keep, or save' },
    category: 'pattern',
    tags: ['form', 'dialog', 'guard'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: UnsavedChangesGuard,
  },
  {
    id: 'pattern-copy-field',
    name: { zh: '复制字段反馈', en: 'Copy Field With Feedback' },
    description: { zh: '只读字段一键复制，按钮就地切换为已复制状态', en: 'A read-only field copies on click and the button flips to a copied state' },
    category: 'pattern',
    tags: ['clipboard', 'form', 'feedback'],
    engines: ['css'],
    deps: [],
    demo: CopyToClipboardField,
  },
  {
    id: 'pattern-share-menu',
    name: { zh: '分享菜单', en: 'Share Menu' },
    description: { zh: '下拉分享动作加浮层里的链接权限与有效期设置', en: 'A dropdown of share actions plus a popover for link permission and expiry' },
    category: 'pattern',
    tags: ['share', 'menu', 'popover'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dropdown-menu', '@radix-ui/react-popover', '@radix-ui/react-select'],
    demo: ShareMenu,
  },
  {
    id: 'pattern-toast-stack',
    name: { zh: '堆叠吐司', en: 'Stacked Toast Notifications' },
    description: { zh: '新吐司置顶、旧吐司后退缩放并各自自动消失', en: 'New toasts stack on top while older ones recede, shrink, and auto-dismiss' },
    category: 'pattern',
    tags: ['toast', 'stack', 'motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: ToastStack,
  },
  {
    id: 'pattern-onboarding-tour',
    name: { zh: '新手引导浮层', en: 'Onboarding Tour Overlay' },
    description: { zh: '聚光高亮目标区域并用带步骤的气泡卡片推进', en: 'Spotlights the target region and advances a stepper-driven callout card' },
    category: 'pattern',
    tags: ['onboarding', 'tour', 'motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: OnboardingTour,
  },
  {
    id: 'pattern-shortcut-cheat-sheet',
    name: { zh: '快捷键速查', en: 'Shortcut Cheat Sheet' },
    description: { zh: '全局按键唤起的可搜索快捷键分组对话框', en: 'A searchable, grouped shortcut dialog opened by a global keypress' },
    category: 'pattern',
    tags: ['dialog', 'keyboard', 'search'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: ShortcutCheatSheet,
  },
  {
    id: 'pattern-confirm-suspend',
    name: { zh: '危险操作确认', en: 'Confirm And Suspend' },
    description: { zh: '输入精确名称才解锁的破坏性确认，并附带撤销会话选项', en: 'A destructive confirm unlocked only by typing the exact name, with a revoke-sessions option' },
    category: 'pattern',
    tags: ['destructive', 'confirm', 'alert'],
    engines: ['radix'],
    deps: ['@radix-ui/react-alert-dialog', '@radix-ui/react-checkbox'],
    demo: ConfirmAndSuspend,
  },
]

export default entries