import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  CircleCheck,
  Clock,
  Command,
  Copy,
  CornerDownLeft,
  CreditCard,
  Ellipsis,
  FileCode,
  Folder,
  FolderKanban,
  Gauge,
  GitBranch,
  Globe,
  House,
  Inbox,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  ListFilter,
  Milestone,
  Plus,
  Rocket,
  Rows3,
  Search,
  Settings,
  Share2,
  Sparkles,
  Star,
  Table2,
  Terminal,
  User,
  Users,
  Workflow,
  Wrench,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { useReducedMotion } from '@/lib/hooks'
import {
  Avatar,
  Badge,
  Button,
  Kbd,
  Segmented,
  Separator,
} from '@/components/ui/primitives'
import { Select } from '@/components/ui/inputs'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Pagination,
  Steps,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/data'
import {
  Dialog,
  DialogContent,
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
} from '@/components/ui/overlays'

const STAGE = 'flex h-full w-full items-center justify-center'

interface NavLink {
  id: string
  label: string
  icon: LucideIcon
  badge?: string
}

const SIDEBAR_LINKS: NavLink[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'traffic', label: 'Traffic', icon: Gauge, badge: '3' },
  { id: 'audience', label: 'Audience', icon: Users },
  { id: 'billing', label: 'Billing', icon: CreditCard },
]

function NavSidebarBasic() {
  const [active, setActive] = useState('traffic')

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <nav
          aria-label="Workspace sections"
          className="flex w-[7.5rem] shrink-0 flex-col gap-0.5 border-r border-line bg-bg-alt p-1"
        >
          {SIDEBAR_LINKS.map((link) => {
            const Icon = link.icon
            const isActive = link.id === active
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => setActive(link.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'group relative flex h-6 items-center gap-2 rounded-sm pr-1.5 pl-2 text-left text-xs transition-colors duration-200',
                  isActive
                    ? 'bg-primary-soft font-medium text-primary'
                    : 'text-muted hover:bg-surface-2 hover:text-fg',
                )}
              >
                <span
                  className={cn(
                    'absolute top-1 bottom-1 left-0 w-0.5 rounded-pill bg-primary transition-opacity duration-200',
                    isActive ? 'opacity-100' : 'opacity-0',
                  )}
                />
                <Icon className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">{link.label}</span>
                {link.badge ? (
                  <span className="ml-auto rounded-pill bg-danger/15 px-1 text-[10px] font-medium text-danger">
                    {link.badge}
                  </span>
                ) : null}
              </button>
            )
          })}
          <div className="mt-auto rounded-sm border border-dashed border-line px-2 py-1 text-[10px] leading-tight text-subtle">
            Plan limit
            <span className="mt-0.5 block h-1 w-full overflow-hidden rounded-pill bg-surface-2">
              <span className="block h-full w-3/5 rounded-pill bg-accent" />
            </span>
          </div>
        </nav>

        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded-sm bg-primary/15 text-primary">
              <Gauge className="size-3" aria-hidden />
            </span>
            <span className="truncate text-[13px] font-semibold text-fg">
              {SIDEBAR_LINKS.find((link) => link.id === active)?.label ?? 'Overview'}
            </span>
            <Badge tone="success" size="sm" className="ml-auto">
              Live
            </Badge>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {[
              { label: 'Sessions', value: '48.2k', delta: '+12%' },
              { label: 'Bounce', value: '31%', delta: '-4%' },
              { label: 'Revenue', value: '$9.4k', delta: '+8%' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-md border border-line bg-bg-alt px-2 py-1.5">
                <p className="truncate text-[10px] tracking-wide text-subtle uppercase">{stat.label}</p>
                <p className="font-mono text-[13px] leading-tight font-medium text-fg">{stat.value}</p>
                <p className="text-[10px] text-success">{stat.delta}</p>
              </div>
            ))}
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-subtle">
            <Clock className="size-3" aria-hidden />
            <span>Updated 2 minutes ago</span>
            <span className="ml-auto flex items-center gap-1 text-success">
              <CircleCheck className="size-3" aria-hidden />
              Synced
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

const SIDEBAR_SECTIONS: { id: string; label: string; items: NavLink[] }[] = [
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      { id: 'projects', label: 'Projects', icon: FolderKanban },
      { id: 'tasks', label: 'Tasks', icon: Check, badge: '8' },
    ],
  },
  {
    id: 'insights',
    label: 'Insights',
    items: [
      { id: 'reports', label: 'Reports', icon: Rows3 },
      { id: 'funnels', label: 'Funnels', icon: Milestone },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      { id: 'integrations', label: 'Integrations', icon: Workflow },
      { id: 'preferences', label: 'Preferences', icon: Wrench },
    ],
  },
]

function NavSidebarCollapsible() {
  const [open, setOpen] = useState<string[]>(['workspace'])
  const [active, setActive] = useState('tasks')

  const toggle = (id: string): void => {
    setOpen((current) =>
      current.includes(id) ? current.filter((key) => key !== id) : [...current, id],
    )
  }

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] gap-2 overflow-hidden">
        <nav
          aria-label="Grouped sections"
          className="flex w-[8.25rem] shrink-0 flex-col gap-0.5 overflow-hidden rounded-lg border border-line bg-surface p-1 shadow-sm"
        >
          {SIDEBAR_SECTIONS.map((section) => {
            const expanded = open.includes(section.id)
            return (
              <Collapsible
                key={section.id}
                open={expanded}
                onOpenChange={() => toggle(section.id)}
              >
                <CollapsibleTrigger className="flex h-5 w-full items-center gap-1.5 rounded-sm px-1.5 text-[10px] font-medium tracking-[0.12em] text-subtle uppercase transition-colors hover:text-fg">
                  <ChevronDown
                    className={cn(
                      'size-3 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                      expanded ? 'rotate-0' : '-rotate-90',
                    )}
                    aria-hidden
                  />
                  <span className="truncate">{section.label}</span>
                  <span className="ml-auto font-mono text-[9px] text-subtle/70">
                    {section.items.length}
                  </span>
                </CollapsibleTrigger>
                <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-[atlas-acc-up_0.2s_ease-in-out] data-[state=open]:animate-[atlas-acc-down_0.24s_ease-out]">
                  <div className="flex flex-col gap-0.5 pt-0.5 pb-0.5">
                    {section.items.map((item) => {
                      const Icon = item.icon
                      const isActive = item.id === active
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActive(item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={cn(
                            'flex h-5 items-center gap-1.5 rounded-sm pr-1.5 pl-3 text-left text-[11px] transition-colors',
                            isActive
                              ? 'bg-primary-soft font-medium text-primary'
                              : 'text-muted hover:bg-surface-2 hover:text-fg',
                          )}
                        >
                          <Icon className="size-3 shrink-0" aria-hidden />
                          <span className="truncate">{item.label}</span>
                          {item.badge ? (
                            <span className="ml-auto rounded-pill bg-surface-2 px-1 font-mono text-[9px] text-muted">
                              {item.badge}
                            </span>
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )
          })}
        </nav>

        <div className="flex min-w-0 flex-1 flex-col rounded-lg border border-line bg-bg-alt p-2.5">
          <p className="truncate text-[13px] font-semibold text-fg">Sprint 24 board</p>
          <p className="mt-0.5 text-[10px] text-subtle">6 of 18 tasks closed</p>
          <div className="mt-2 space-y-1">
            {[
              { name: 'Ship navigation primitives', state: 'doing' },
              { name: 'Audit overlay focus traps', state: 'todo' },
              { name: 'Publish release notes', state: 'done' },
            ].map((task) => (
              <div
                key={task.name}
                className="flex items-center gap-1.5 rounded-sm border border-line bg-surface px-1.5 py-1"
              >
                <span
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    task.state === 'done'
                      ? 'bg-success'
                      : task.state === 'doing'
                        ? 'bg-accent'
                        : 'bg-line-strong',
                  )}
                  aria-hidden
                />
                <span className="truncate text-[10px] text-muted">{task.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const TOP_LINKS: { id: string; label: string; meta: string }[] = [
  { id: 'library', label: 'Library', meta: '1,240' },
  { id: 'motion', label: 'Motion', meta: '186' },
  { id: 'components', label: 'Components', meta: '312' },
  { id: 'recipes', label: 'Recipes', meta: '74' },
  { id: 'changelog', label: 'Changelog', meta: '12' },
]

function NavTopbarUnderline() {
  const [active, setActive] = useState('components')

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="atlas-scroll-x no-scrollbar flex items-center gap-1 border-b border-line px-2">
          {TOP_LINKS.map((link) => {
            const isActive = link.id === active
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => setActive(link.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative shrink-0 px-2.5 py-2 text-[13px] whitespace-nowrap transition-colors duration-200',
                  isActive ? 'font-medium text-fg' : 'text-muted hover:text-fg',
                )}
              >
                {link.label}
                <span className="ml-1 font-mono text-[9px] text-subtle">{link.meta}</span>
                {isActive ? (
                  <motion.span
                    layoutId="nav-topbar-active-underline"
                    className="absolute inset-x-1 -bottom-px h-0.5 rounded-pill bg-primary"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                ) : null}
              </button>
            )
          })}
        </div>

        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[13px] font-semibold text-fg">
              {TOP_LINKS.find((link) => link.id === active)?.label} index
            </span>
            <Badge tone="primary" size="sm" className="ml-auto">
              v2.4
            </Badge>
          </div>
          <div className="mt-2 space-y-1.5">
            {[0.94, 0.78, 0.6].map((ratio, index) => (
              <div key={ratio} className="flex items-center gap-2">
                <span
                  className={cn(
                    'h-1.5 shrink-0 rounded-pill',
                    index === 0 ? 'bg-primary/70' : 'bg-line',
                  )}
                  style={{ width: `${Math.round(ratio * 100)}%` }}
                />
                <span className="ml-auto font-mono text-[9px] text-subtle">
                  {index === 0 ? 'new' : `0${index + 1}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function NavBreadcrumb() {
  const [depth, setDepth] = useState<'full' | 'collapsed'>('full')
  const trail =
    depth === 'full'
      ? ['Workspace', 'Projects', 'Easy to Find', 'content', 'navigation-core.tsx']
      : ['Workspace', 'Projects', '…', 'navigation-core.tsx']

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col gap-2 overflow-hidden rounded-lg border border-line bg-surface p-2.5 shadow-sm">
        <div className="flex items-center gap-2">
          <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">Breadcrumb</p>
          <Segmented
            size="sm"
            className="ml-auto"
            value={depth}
            onChange={setDepth}
            options={[
              { value: 'full', label: 'Full' },
              { value: 'collapsed', label: 'Collapsed' },
            ]}
          />
        </div>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex min-w-0 items-center gap-1 overflow-hidden">
            {trail.map((crumb, index) => {
              const last = index === trail.length - 1
              return (
                <li key={crumb} className="flex min-w-0 items-center gap-1">
                  {index > 0 ? (
                    <ChevronRight className="size-3 shrink-0 text-subtle" aria-hidden />
                  ) : null}
                  {last ? (
                    <span
                      aria-current="page"
                      className="truncate font-mono text-[11px] font-medium text-primary"
                    >
                      {crumb}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="truncate rounded-xs px-0.5 text-[11px] text-muted transition-colors hover:text-primary"
                    >
                      {crumb}
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>

        <Separator label="Ancestors" />

        <div className="flex items-center gap-2 text-[10px] text-subtle">
          <Folder className="size-3 shrink-0" aria-hidden />
          <span className="truncate font-mono">src/content/components</span>
          <Badge tone="neutral" size="sm" className="ml-auto">
            depth 5
          </Badge>
        </div>
      </div>
    </div>
  )
}

const ICON_TABS = [
  { value: 'overview', label: 'Overview', icon: House },
  { value: 'charts', label: 'Charts', icon: Rows3 },
  { value: 'team', label: 'Team', icon: Users },
]

function NavTabsIcon() {
  const panels: Record<string, { title: string; lines: string[] }> = {
    overview: { title: 'Overview', lines: ['Rolling 7-day retention', 'Trial → paid conversion'] },
    charts: { title: 'Charts', lines: ['Cohort retention curve', 'Funnel drop-off by step'] },
    team: { title: 'Team', lines: ['3 pending invites', 'Roles and permissions'] },
  }

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col items-center overflow-hidden rounded-lg border border-line bg-surface p-2.5 shadow-sm">
        <Tabs defaultValue="overview" className="w-full min-w-0">
          <TabsList className="atlas-scroll-x no-scrollbar max-w-full">
            {ICON_TABS.map((tab) => {
              const Icon = tab.icon
              return (
                <TabsTrigger key={tab.value} value={tab.value} className="shrink-0">
                  <Icon className="size-3.5" aria-hidden />
                  {tab.label}
                </TabsTrigger>
              )
            })}
          </TabsList>
          {ICON_TABS.map((tab) => (
            <TabsContent key={tab.value} value={tab.value} className="mt-3">
              <div className="rounded-md border border-line bg-bg-alt p-2">
                <p className="text-[11px] font-medium text-fg">{panels[tab.value].title}</p>
                <ul className="mt-1 space-y-0.5">
                  {panels[tab.value].lines.map((line) => (
                    <li key={line} className="flex items-center gap-1.5 text-[10px] text-muted">
                      <ChevronRight className="size-2.5 shrink-0 text-primary" aria-hidden />
                      <span className="truncate">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  )
}

const FILTERS: { id: string; label: string; count: number }[] = [
  { id: 'all', label: 'All entries', count: 1240 },
  { id: 'motion', label: 'Motion', count: 186 },
  { id: 'components', label: 'Components', count: 312 },
  { id: 'recipes', label: 'Recipes', count: 74 },
]

const SORTS = [
  { id: 'recent', label: 'Recently added', icon: Clock },
  { id: 'popular', label: 'Most used', icon: Star },
  { id: 'stable', label: 'Stable first', icon: CircleCheck },
]

function NavPillsFilter() {
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('recent')

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col gap-2 overflow-hidden rounded-lg border border-line bg-surface p-2.5 shadow-sm">
        <div className="flex items-center gap-1.5">
          <ListFilter className="size-3.5 shrink-0 text-subtle" aria-hidden />
          <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">Filter</p>
          <Badge tone="primary" size="sm" className="ml-auto font-mono">
            {FILTERS.find((item) => item.id === filter)?.count ?? 0}
          </Badge>
        </div>

        <div className="atlas-scroll-x no-scrollbar atlas-mask-fade-x -mx-0.5 flex gap-1 px-0.5">
          {FILTERS.map((item) => {
            const isActive = item.id === filter
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                aria-pressed={isActive}
                className={cn(
                  'flex h-6 shrink-0 items-center gap-1.5 rounded-pill border px-2.5 text-[11px] whitespace-nowrap transition-[background-color,border-color,color,transform] duration-200',
                  isActive
                    ? 'border-transparent bg-primary text-primary-fg shadow-xs'
                    : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-fg',
                )}
              >
                {item.label}
                <span
                  className={cn(
                    'font-mono text-[9px]',
                    isActive ? 'text-primary-fg/70' : 'text-subtle',
                  )}
                >
                  {item.count}
                </span>
              </button>
            )
          })}
        </div>

        <Separator />

        <div className="flex min-w-0 items-center gap-1.5">
          <p className="shrink-0 text-[10px] tracking-wide text-subtle uppercase">Sort</p>
          <div className="atlas-scroll-x no-scrollbar flex min-w-0 gap-1">
            {SORTS.map((item) => {
              const Icon = item.icon
              const isActive = item.id === sort
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSort(item.id)}
                  aria-pressed={isActive}
                  className={cn(
                    'flex h-6 shrink-0 items-center gap-1 rounded-sm border px-2 text-[10px] whitespace-nowrap transition-colors duration-200',
                    isActive
                      ? 'border-primary/40 bg-primary-soft text-primary'
                      : 'border-transparent text-muted hover:bg-surface-2 hover:text-fg',
                  )}
                >
                  <Icon className="size-3" aria-hidden />
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

const DOCK_ITEMS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'build', label: 'Build', icon: Rocket },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'profile', label: 'Profile', icon: User },
]

function NavDockBottom() {
  const [hovered, setHovered] = useState<number | null>(null)
  const [active, setActive] = useState('build')
  const reduced = useReducedMotion()

  return (
    <div className={STAGE}>
      <div className="atlas-grid-bg relative flex h-[7.25rem] w-full max-w-[20rem] items-end justify-center overflow-hidden rounded-lg border border-line bg-bg-alt pb-2.5">
        <div className="pointer-events-none absolute inset-x-6 top-3 flex flex-col items-center gap-1">
          <span className="h-1 w-2/5 rounded-pill bg-line" />
          <span className="h-1 w-1/3 rounded-pill bg-line/70" />
        </div>

        <nav
          aria-label="Dock"
          onMouseLeave={() => setHovered(null)}
          className="pointer-events-auto flex items-end gap-1.5 rounded-xl border border-line bg-surface/90 p-1.5 shadow-lg backdrop-blur-md"
        >
          {DOCK_ITEMS.map((item, index) => {
            const Icon = item.icon
            const isActive = item.id === active
            const distance = hovered === null ? 3 : Math.abs(hovered - index)
            const lift = reduced || hovered === null ? 0 : Math.max(0, 3 - distance) * 3
            const scale = reduced || hovered === null ? 1 : 1 + Math.max(0, 2 - distance) * 0.08
            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => setActive(item.id)}
                onMouseEnter={() => setHovered(index)}
                onFocus={() => setHovered(index)}
                onBlur={() => setHovered(null)}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                animate={{ y: -lift, scale }}
                transition={{ type: 'spring', stiffness: 380, damping: 22, mass: 0.6 }}
                className="relative grid size-9 origin-bottom place-items-center rounded-lg text-muted transition-colors duration-200 hover:text-fg"
              >
                <Icon className="size-[18px]" aria-hidden />
                {isActive ? (
                  <motion.span
                    layoutId="nav-dock-active-dot"
                    className="absolute -bottom-1 size-1 rounded-pill bg-primary"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  />
                ) : null}
              </motion.button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}

const PALETTE_COMMANDS: { id: string; label: string; group: string; icon: LucideIcon }[] = [
  { id: 'new-project', label: 'Create new project', group: 'Actions', icon: Plus },
  { id: 'invite', label: 'Invite a teammate', group: 'Actions', icon: Users },
  { id: 'open-settings', label: 'Open workspace settings', group: 'Navigate', icon: Settings },
  { id: 'open-billing', label: 'Open billing', group: 'Navigate', icon: CreditCard },
  { id: 'run-build', label: 'Run production build', group: 'Run', icon: Terminal },
  { id: 'view-logs', label: 'View deployment logs', group: 'Run', icon: FileCode },
]

function NavCommandTrigger() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const [ran, setRan] = useState<string | null>(null)
  const inputId = useId()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() !== 'k') return
      if (!event.shiftKey || (!event.metaKey && !event.ctrlKey)) return
      event.preventDefault()
      setOpen(true)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return PALETTE_COMMANDS
    return PALETTE_COMMANDS.filter(
      (command) =>
        command.label.toLowerCase().includes(needle) ||
        command.group.toLowerCase().includes(needle),
    )
  }, [query])

  useEffect(() => {
    setCursor(0)
  }, [query])

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setCursor((current) => Math.min(filtered.length - 1, current + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setCursor((current) => Math.max(0, current - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const target = filtered[cursor]
      if (target) setRan(target.label)
    }
  }

  return (
    <div className={STAGE}>
      <Dialog
        modal={false}
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) {
            setQuery('')
            setRan(null)
          }
        }}
      >
        <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col gap-2 overflow-hidden rounded-lg border border-line bg-surface p-2.5 shadow-sm">
          <div className="flex items-center gap-1.5">
            <Command className="size-3.5 shrink-0 text-primary" aria-hidden />
            <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">
              Command bar
            </p>
            <Kbd className="ml-auto">⇧</Kbd>
            <Kbd>K</Kbd>
          </div>

          <DialogTrigger asChild>
            <button
              type="button"
              className="flex h-9 w-full items-center gap-2 rounded-md border border-line bg-bg-alt px-2.5 text-left text-[13px] text-subtle shadow-xs transition-colors hover:border-line-strong hover:text-muted"
            >
              <Search className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">Search entries, engines and recipes…</span>
              <span className="ml-auto flex shrink-0 items-center gap-0.5">
                <Kbd>⌘</Kbd>
                <Kbd>⇧</Kbd>
                <Kbd>K</Kbd>
              </span>
            </button>
          </DialogTrigger>

          <div className="flex items-center gap-1.5">
            <span className="grid size-6 place-items-center rounded-md bg-primary-soft text-primary">
              <Sparkles className="size-3" aria-hidden />
            </span>
            <span className="min-w-0 text-[10px] text-muted">
              Fuzzy matched, keyboard driven, portal rendered.
            </span>
          </div>
        </div>

        <DialogContent size="md" className="p-0" onKeyDown={onKeyDown}>
          <DialogHeader className="border-b border-line p-3 pr-10">
            <DialogTitle className="sr-only">Command palette</DialogTitle>
            <div className="flex items-center gap-2">
              <Search className="size-4 shrink-0 text-subtle" aria-hidden />
              <input
                id={`nav-command-input-${inputId}`}
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Type a command…"
                className="h-8 w-full min-w-0 bg-transparent text-sm text-fg outline-none placeholder:text-subtle"
              />
              <Kbd>Esc</Kbd>
            </div>
          </DialogHeader>
          <div className="max-h-64 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <p className="px-2 py-6 text-center text-[13px] text-subtle">
                No command matches “{query}”.
              </p>
            ) : (
              filtered.map((command, index) => {
                const Icon = command.icon
                return (
                  <button
                    key={command.id}
                    type="button"
                    onMouseEnter={() => setCursor(index)}
                    onClick={() => setRan(command.label)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-sm px-2 py-2 text-left transition-colors',
                      index === cursor ? 'bg-surface-2' : 'hover:bg-surface-2/60',
                    )}
                  >
                    <Icon
                      className={cn('size-4 shrink-0', index === cursor ? 'text-primary' : 'text-subtle')}
                      aria-hidden
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] text-fg">{command.label}</span>
                      <span className="block text-[10px] tracking-wide text-subtle uppercase">
                        {command.group}
                      </span>
                    </span>
                    {index === cursor ? (
                      <CornerDownLeft className="ml-auto size-3.5 shrink-0 text-subtle" aria-hidden />
                    ) : null}
                  </button>
                )
              })
            )}
          </div>
          <div className="flex items-center gap-2 border-t border-line px-3 py-2 text-[11px] text-subtle">
            <span className="truncate">
              {ran ? `Ran “${ran}”` : 'Arrow keys to move · Enter to run'}
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function NavPaginationSize() {
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState('24')
  const total = 96
  const perPage = Number(pageSize)
  const pageCount = Math.max(1, Math.ceil(total / perPage))
  const from = page * perPage + 1
  const to = Math.min(total, (page + 1) * perPage)

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col gap-2 overflow-hidden rounded-lg border border-line bg-surface p-2.5 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">Results</p>
            <p className="truncate font-mono text-[11px] text-muted">
              {from}–{to} of {total}
            </p>
          </div>
          <div className="ml-auto w-[6.5rem] shrink-0">
            <Select
              size="sm"
              value={pageSize}
              onValueChange={(value) => {
                setPageSize(value)
                setPage(0)
              }}
              options={[
                { value: '12', label: '12 / page' },
                { value: '24', label: '24 / page' },
                { value: '48', label: '48 / page' },
              ]}
            />
          </div>
        </div>

        <Separator />

        <Pagination
          page={page}
          pageCount={pageCount}
          onChange={setPage}
          className="gap-2 [&>div]:gap-1 [&>button]:px-2"
        />
      </div>
    </div>
  )
}

const STEP_LABELS = ['Workspace', 'Dataset', 'Review', 'Publish']

const STEP_COPY = [
  { title: 'Name the workspace', body: 'Pick a slug. It becomes the URL prefix for every entry.' },
  { title: 'Connect a dataset', body: 'Rows are streamed read-only. Nothing leaves the browser.' },
  { title: 'Review the mapping', body: 'Confirm column types before the first index is built.' },
  { title: 'Publish to the team', body: 'Everyone with the workspace link can now open entries.' },
]

function NavStepper() {
  const [current, setCurrent] = useState(1)
  const done = current >= STEP_LABELS.length
  const safeCurrent = Math.min(current, STEP_LABELS.length - 1)

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col gap-2 overflow-hidden rounded-lg border border-line bg-surface p-2.5 shadow-sm">
        <Steps steps={STEP_LABELS} current={safeCurrent} />
        <div className="min-w-0 rounded-md border border-line bg-bg-alt p-2">
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-fg">
            {done ? <CircleCheck className="size-3 text-success" aria-hidden /> : null}
            {STEP_COPY[safeCurrent].title}
          </p>
          <p className="mt-0.5 text-[10px] leading-snug text-subtle">{STEP_COPY[safeCurrent].body}</p>
        </div>
        <div className="mt-auto flex items-center gap-1.5">
          <Button
            size="xs"
            variant="ghost"
            disabled={current === 0}
            onClick={() => setCurrent((value) => Math.max(0, value - 1))}
          >
            Back
          </Button>
          <Button
            size="xs"
            className="ml-auto"
            onClick={() => setCurrent((value) => (done ? 0 : Math.min(STEP_LABELS.length, value + 1)))}
          >
            {done ? 'Restart' : 'Continue'}
            <ArrowRight className="size-3" aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  )
}

type ViewMode = 'grid' | 'table' | 'board'

function NavSegmentedIcon() {
  const [view, setView] = useState<ViewMode>('grid')
  const [density, setDensity] = useState<'cosy' | 'compact'>('cosy')

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col gap-2 overflow-hidden rounded-lg border border-line bg-surface p-2.5 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">View</span>
          <Segmented
            className="ml-auto"
            value={view}
            onChange={setView}
            options={[
              {
                value: 'grid',
                label: (
                  <span className="flex items-center gap-1.5">
                    <LayoutGrid className="size-3.5" aria-hidden />
                    Grid
                  </span>
                ),
              },
              {
                value: 'table',
                label: (
                  <span className="flex items-center gap-1.5">
                    <Table2 className="size-3.5" aria-hidden />
                    Table
                  </span>
                ),
              },
              {
                value: 'board',
                label: (
                  <span className="flex items-center gap-1.5">
                    <Layers className="size-3.5" aria-hidden />
                    Board
                  </span>
                ),
              },
            ]}
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">Density</span>
          <Segmented
            size="sm"
            className="ml-auto"
            value={density}
            onChange={setDensity}
            options={[
              { value: 'cosy', label: 'Cosy' },
              { value: 'compact', label: 'Compact' },
            ]}
          />
        </div>

        <Separator />

        <div
          className={cn(
            'grid min-w-0 gap-1.5',
            view === 'grid' ? 'grid-cols-3' : view === 'table' ? 'grid-cols-1' : 'grid-cols-2',
          )}
        >
          {[0, 1, 2, 3, 4, 5].map((cell) => (
            <span
              key={cell}
              className={cn(
                'rounded-sm border border-line bg-bg-alt',
                density === 'cosy' ? 'h-5' : 'h-3.5',
                view === 'board' && cell % 2 === 1 && 'border-accent/40 bg-accent-soft',
              )}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function NavDropdownMenu() {
  const [compact, setCompact] = useState(true)
  const [shared, setShared] = useState(false)

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col gap-2 overflow-hidden rounded-lg border border-line bg-surface p-2.5 shadow-sm">
        <div className="flex items-center gap-1.5 rounded-md border border-line bg-bg-alt px-2 py-1.5">
          <FileCode className="size-3.5 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 truncate font-mono text-[11px] text-fg">navigation-core.tsx</span>
          <Badge tone="neutral" size="sm" className="ml-auto shrink-0">
            16
          </Badge>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Row actions"
                className="grid size-6 shrink-0 place-items-center rounded-sm text-muted transition-colors hover:bg-surface-2 hover:text-fg"
              >
                <Ellipsis className="size-4" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[13rem]">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem>
                <Copy className="size-3.5" aria-hidden />
                Duplicate entry
                <Kbd className="ml-auto">⌘D</Kbd>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Share2 className="size-3.5" aria-hidden />
                Copy share link
                <Kbd className="ml-auto">⌘L</Kbd>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Star className="size-3.5" aria-hidden />
                Add to favourites
                <Kbd className="ml-auto">F</Kbd>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={compact}
                onCheckedChange={(value) => setCompact(value === true)}
              >
                Compact preview
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={shared}
                onCheckedChange={(value) => setShared(value === true)}
              >
                Shared with the team
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-subtle">
          <span className="rounded-pill border border-line px-1.5 py-0.5">icons</span>
          <span className="rounded-pill border border-line px-1.5 py-0.5">shortcuts</span>
          <span className="rounded-pill border border-line px-1.5 py-0.5">checkbox</span>
          <span className="rounded-pill border border-line px-1.5 py-0.5">separator</span>
          <span
            className={cn(
              'ml-auto rounded-pill px-1.5 py-0.5',
              compact ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-muted',
            )}
          >
            {compact ? 'compact on' : 'compact off'}
          </span>
        </div>
      </div>
    </div>
  )
}

const MEGA_LINKS: { id: string; label: string; icon: LucideIcon; description: string }[] = [
  { id: 'library', label: 'Library', icon: LayoutGrid, description: 'Browse 1,240 patterns' },
  { id: 'motion', label: 'Motion', icon: Zap, description: 'Entrance, exit, scroll' },
  { id: 'components', label: 'Components', icon: Layers, description: 'Forms, nav, overlays' },
]

function NavNestedMenu() {
  const [active, setActive] = useState('components')

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <nav
          aria-label="Primary"
          className="flex items-center gap-1 border-b border-line px-2 py-1.5"
        >
          <span className="mr-1 grid size-6 shrink-0 place-items-center rounded-md bg-primary text-primary-fg">
            <Command className="size-3.5" aria-hidden />
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex h-7 items-center gap-1 rounded-sm px-2 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
              >
                Platform
                <ChevronDown className="size-3.5 text-subtle" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={10} className="min-w-[15rem] p-1.5">
              {MEGA_LINKS.map((link) => (
                <DropdownMenuSub key={link.id}>
                  <DropdownMenuSubTrigger className="gap-2.5 py-2">
                    <span className="grid size-6 shrink-0 place-items-center rounded-sm bg-surface-2 text-primary">
                      <link.icon className="size-3.5" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] text-fg">{link.label}</span>
                      <span className="block truncate text-[10px] font-normal text-subtle">
                        {link.description}
                      </span>
                    </span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="min-w-[12rem]">
                    <DropdownMenuLabel>{link.label}</DropdownMenuLabel>
                    {link.id === 'components' ? (
                      <>
                        <DropdownMenuItem onSelect={() => setActive('components')}>
                          <Layers className="size-3.5" aria-hidden />
                          Navigation
                          <span className="ml-auto font-mono text-[10px] text-subtle">16</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setActive('components')}>
                          <Sparkles className="size-3.5" aria-hidden />
                          Overlays
                          <span className="ml-auto font-mono text-[10px] text-subtle">16</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => setActive('components')}>
                          <Plus className="size-3.5" aria-hidden />
                          Everything else
                        </DropdownMenuItem>
                      </>
                    ) : (
                      <>
                        <DropdownMenuItem onSelect={() => setActive(link.id)}>
                          <Gauge className="size-3.5" aria-hidden />
                          Overview
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setActive(link.id)}>
                          <Folder className="size-3.5" aria-hidden />
                          Collections
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <Globe className="size-3.5" aria-hidden />
                Public site
                <ChevronsUpDown className="ml-auto size-3.5 text-subtle" aria-hidden />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            className="hidden h-7 items-center rounded-sm px-2 text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-fg sm:inline-flex"
          >
            Docs
          </button>
          <button
            type="button"
            className="hidden h-7 items-center rounded-sm px-2 text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-fg sm:inline-flex"
          >
            Pricing
          </button>
          <Avatar fallback="ZL" size={26} className="ml-auto" />
        </nav>

        <div className="min-w-0 flex-1 p-2.5">
          <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">Section</p>
          <div className="mt-1.5 flex items-center gap-1.5">
            <Badge tone="primary">{active}</Badge>
            <span className="truncate text-[11px] text-muted">
              One open submenu per level, keyboard navigable.
            </span>
          </div>
          <Separator className="my-2" />
          <div className="flex items-center gap-1.5">
            <GitBranch className="size-3 shrink-0 text-subtle" aria-hidden />
            <span className="truncate font-mono text-[10px] text-subtle">
              main · 3 submenu branches
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-0.5">
              <Kbd>↑</Kbd>
              <Kbd>→</Kbd>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

const FOOTER_COLUMNS: { id: string; title: string; links: string[] }[] = [
  { id: 'product', title: 'Product', links: ['Components', 'Motion', 'Recipes'] },
  { id: 'resources', title: 'Resources', links: ['Docs', 'Changelog', 'Status'] },
  { id: 'company', title: 'Company', links: ['About', 'Careers', 'Contact'] },
]

function NavFooterColumns() {
  return (
    <div className={STAGE}>
      <footer className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface p-2.5 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary text-primary-fg">
            <Command className="size-3.5" aria-hidden />
          </span>
          <span className="truncate font-display text-[13px] font-semibold text-fg">Easy to Find</span>
          <span className="ml-auto hidden shrink-0 items-center gap-1 text-[10px] text-success sm:flex">
            <CircleCheck className="size-3" aria-hidden />
            All systems normal
          </span>
        </div>

        <Separator className="my-2" />

        <div className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.id} className="min-w-0">
              <p className="text-[10px] font-medium tracking-[0.1em] text-subtle uppercase">
                {column.title}
              </p>
              <ul className="mt-1 space-y-0.5">
                {column.links.map((link) => (
                  <li key={link}>
                    <button
                      type="button"
                      className="block max-w-full truncate text-left text-[11px] text-muted transition-colors hover:text-primary"
                    >
                      {link}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-1.5 pt-1 text-[10px] text-subtle">
          <span>© 2026 Easy to Find</span>
          <button type="button" className="transition-colors hover:text-fg">
            Privacy
          </button>
          <button type="button" className="transition-colors hover:text-fg">
            Terms
          </button>
          <Bell className="ml-auto size-3" aria-hidden />
        </div>
      </footer>
    </div>
  )
}

const TAB_BAR: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', icon: House },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'create', label: 'Create', icon: Plus },
  { id: 'activity', label: 'Activity', icon: Zap },
  { id: 'profile', label: 'You', icon: User },
]

function NavMobileTabbar() {
  const [active, setActive] = useState('today')

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] items-center justify-center">
        <div className="flex h-full w-[10.5rem] flex-col overflow-hidden rounded-xl border border-line bg-bg-alt shadow-md">
          <div className="flex items-center justify-between px-2.5 pt-1.5 pb-1 text-[9px] text-subtle">
            <span className="font-mono">9:41</span>
            <span className="flex items-center gap-1">
              <span className="h-1 w-2.5 rounded-pill bg-line-strong" aria-hidden />
              <span className="h-1 w-3 rounded-pill bg-line-strong" aria-hidden />
            </span>
          </div>

          <div className="min-w-0 flex-1 px-2.5 pb-1">
            <p className="truncate text-[11px] font-semibold text-fg">Today</p>
            <div className="mt-1 space-y-1">
              {[0.9, 0.7].map((ratio) => (
                <span
                  key={ratio}
                  className="block h-1.5 rounded-pill bg-line"
                  style={{ width: `${Math.round(ratio * 100)}%` }}
                />
              ))}
            </div>
          </div>

          <nav
            aria-label="Mobile"
            className="flex shrink-0 items-stretch gap-0.5 border-t border-line bg-surface/80 px-1 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] backdrop-blur-md"
          >
            {TAB_BAR.map((item) => {
              const Icon = item.icon
              const isActive = item.id === active
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActive(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-md px-0.5 py-1 transition-colors duration-200',
                    isActive ? 'text-primary' : 'text-subtle hover:text-fg',
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span
                    className={cn(
                      'w-full truncate text-center text-[8px]',
                      isActive ? 'font-semibold' : 'font-medium',
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              )
            })}
          </nav>

          <div className="flex h-1.5 shrink-0 items-center justify-center bg-surface/80 pb-0.5">
            <span className="h-1 w-16 rounded-pill bg-line-strong" aria-hidden />
          </div>
        </div>
      </div>
    </div>
  )
}

const SPY_SECTIONS = [
  { id: 'intro', title: 'Intro', body: 'Why navigation is the first thing to get right.' },
  { id: 'anatomy', title: 'Anatomy', body: 'Every pattern exposes state, not just pixels.' },
  { id: 'states', title: 'States', body: 'Hover, focus, active and current are distinct.' },
  { id: 'density', title: 'Density', body: 'Compact rails survive a 320 pixel viewport.' },
]

function NavScrollspy() {
  const [active, setActive] = useState(SPY_SECTIONS[0].id)
  const scrollerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const update = (): void => {
      let current = SPY_SECTIONS[0].id
      for (const section of SPY_SECTIONS) {
        const node = scroller.querySelector<HTMLElement>(`[data-spy="${section.id}"]`)
        if (node && node.offsetTop - scroller.scrollTop <= 28) current = section.id
      }
      setActive(current)
    }
    update()
    scroller.addEventListener('scroll', update, { passive: true })
    return () => scroller.removeEventListener('scroll', update)
  }, [])

  const jump = (id: string): void => {
    const scroller = scrollerRef.current
    const node = scroller?.querySelector<HTMLElement>(`[data-spy="${id}"]`)
    if (!scroller || !node) return
    scroller.scrollTo({ top: Math.max(0, node.offsetTop - 12), behavior: 'smooth' })
  }

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] gap-2 overflow-hidden rounded-lg border border-line bg-surface p-2 shadow-sm">
        <nav aria-label="On this page" className="flex w-[4.75rem] shrink-0 flex-col gap-0.5">
          {SPY_SECTIONS.map((section) => {
            const isActive = section.id === active
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => jump(section.id)}
                aria-current={isActive ? 'location' : undefined}
                className={cn(
                  'relative flex h-6 items-center rounded-sm pl-2.5 text-left text-[10px] transition-colors duration-200',
                  isActive ? 'font-medium text-primary' : 'text-subtle hover:text-fg',
                )}
              >
                <span
                  className={cn(
                    'absolute top-1 bottom-1 left-0 w-0.5 rounded-pill bg-primary transition-opacity duration-200',
                    isActive ? 'opacity-100' : 'opacity-0',
                  )}
                />
                <span className="truncate">{section.title}</span>
              </button>
            )
          })}
        </nav>

        <div
          ref={scrollerRef}
          className="no-scrollbar relative h-full min-w-0 flex-1 overflow-y-auto rounded-md border border-line bg-bg-alt p-2"
        >
          <div className="space-y-2.5">
            {SPY_SECTIONS.map((section) => (
              <section key={section.id} data-spy={section.id} className="min-w-0">
                <h3 className="truncate text-[11px] font-semibold text-fg">{section.title}</h3>
                <p className="mt-0.5 text-[10px] leading-snug text-muted">{section.body}</p>
                <span className="mt-1 block h-1 w-1/3 rounded-pill bg-line" aria-hidden />
              </section>
            ))}
          </div>
          <div className="h-2" />
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'nav-sidebar-basic',
    name: { zh: '垂直侧边栏导航', en: 'Vertical Sidebar Nav' },
    description: {
      zh: '用左侧指示条与底色区分当前项的垂直导航',
      en: 'Vertical navigation that separates the current item with an accent bar',
    },
    category: 'navigation',
    tags: ['sidebar', 'active-state', 'icons'],
    engines: ['css'],
    deps: [],
    demo: NavSidebarBasic,
  },
  {
    id: 'nav-sidebar-collapsible',
    name: { zh: '可折叠分组侧栏', en: 'Collapsible Sidebar' },
    description: {
      zh: '用 Collapsible 把侧栏拆成分组并逐级展开收起',
      en: 'Collapsible primitives group a sidebar and expand each section independently',
    },
    category: 'navigation',
    tags: ['sidebar', 'collapsible', 'grouping'],
    engines: ['radix'],
    deps: ['@radix-ui/react-collapsible'],
    demo: NavSidebarCollapsible,
  },
  {
    id: 'nav-topbar-underline',
    name: { zh: '顶部导航活动下划线', en: 'Top Nav Active Underline' },
    description: {
      zh: '共享布局动画让活动下划线在标签之间滑动',
      en: 'A shared layout animation slides the active underline between top-level tabs',
    },
    category: 'navigation',
    tags: ['top-nav', 'layout-animation', 'active-state'],
    engines: ['motion'],
    deps: ['motion'],
    demo: NavTopbarUnderline,
  },
  {
    id: 'nav-breadcrumb',
    name: { zh: '面包屑路径', en: 'Breadcrumb Trail' },
    description: {
      zh: '路径层级在折叠与完整模式之间切换',
      en: 'A path hierarchy that switches between full and collapsed depth',
    },
    category: 'navigation',
    tags: ['breadcrumb', 'hierarchy', 'overflow'],
    engines: ['css'],
    deps: [],
    demo: NavBreadcrumb,
  },
  {
    id: 'nav-tabs-icon',
    name: { zh: '图标标签页', en: 'Tabs With Icons' },
    description: {
      zh: '图标加文字的标签页，激活态由 data 属性驱动',
      en: 'Icon-and-label tabs whose active state is driven by data attributes',
    },
    category: 'navigation',
    tags: ['tabs', 'icons', 'switcher'],
    engines: ['radix'],
    deps: ['@radix-ui/react-tabs'],
    demo: NavTabsIcon,
  },
  {
    id: 'nav-pills-filter',
    name: { zh: '胶囊筛选栏', en: 'Pills Filter Bar' },
    description: {
      zh: '带计数的胶囊筛选条与排序切换横向排列',
      en: 'Counted pill filters sit beside a horizontally scrolling sort row',
    },
    category: 'navigation',
    tags: ['pills', 'filter', 'scroll'],
    engines: ['css'],
    deps: [],
    demo: NavPillsFilter,
  },
  {
    id: 'nav-dock-bottom',
    name: { zh: 'Dock 停靠栏', en: 'Dock-Style Bottom Bar' },
    description: {
      zh: '指针临近时图标弹起缩放，并在减动效下关闭',
      en: 'Icons lift and scale as the pointer nears, disabled under reduced motion',
    },
    category: 'navigation',
    tags: ['dock', 'magnify', 'reduced-motion'],
    engines: ['motion'],
    deps: ['motion'],
    demo: NavDockBottom,
  },
  {
    id: 'nav-command-trigger',
    name: { zh: '命令面板触发器', en: 'Command Palette Trigger' },
    description: {
      zh: '搜索式触发器加方向键导航的命令面板',
      en: 'A search-shaped trigger opening a palette driven by arrow keys',
    },
    category: 'navigation',
    tags: ['command-palette', 'keyboard', 'search'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: NavCommandTrigger,
  },
  {
    id: 'nav-pagination-size',
    name: { zh: '分页与页容量', en: 'Pagination With Page Size' },
    description: {
      zh: '页码切换与每页条数联动并同步结果区间',
      en: 'Page buttons recompute from the page-size control and update the result range',
    },
    category: 'navigation',
    tags: ['pagination', 'page-size', 'range'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-select'],
    demo: NavPaginationSize,
  },
  {
    id: 'nav-stepper',
    name: { zh: '步骤指示器', en: 'Stepper Indicator' },
    description: {
      zh: '步骤条联动说明文案与前进后退按钮',
      en: 'A step rail drives the copy panel and the forward and back controls',
    },
    category: 'navigation',
    tags: ['steps', 'progress', 'wizard'],
    engines: ['css'],
    deps: [],
    demo: NavStepper,
  },
  {
    id: 'nav-segmented-icon',
    name: { zh: '图标分段控件', en: 'Segmented Control With Icons' },
    description: {
      zh: '图标加文字的分段控件实时改变下方网格密度',
      en: 'Icon-and-label segments change the density of the grid preview below',
    },
    category: 'navigation',
    tags: ['segmented', 'view-mode', 'icons'],
    engines: ['css'],
    deps: [],
    demo: NavSegmentedIcon,
  },
  {
    id: 'nav-dropdown-menu',
    name: { zh: '带快捷键的下拉菜单', en: 'Dropdown Menu With Shortcuts' },
    description: {
      zh: '菜单项组合图标、快捷键与勾选状态',
      en: 'Menu rows combine icons, keyboard shortcuts and checked items',
    },
    category: 'navigation',
    tags: ['dropdown', 'shortcuts', 'checkbox'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dropdown-menu'],
    demo: NavDropdownMenu,
  },
  {
    id: 'nav-nested-menu',
    name: { zh: '多级导航菜单', en: 'Nested Navigation Menu' },
    description: {
      zh: '主导航展开二级分组菜单并回传选中项',
      en: 'Primary navigation opens a second level of grouped submenus',
    },
    category: 'navigation',
    tags: ['nested', 'submenu', 'mega-menu'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dropdown-menu'],
    demo: NavNestedMenu,
  },
  {
    id: 'nav-footer-columns',
    name: { zh: '页脚链接分栏', en: 'Footer Link Columns' },
    description: {
      zh: '品牌区加分栏链接，窄屏自动折成两列',
      en: 'A brand row plus link columns that fold to two tracks on narrow cards',
    },
    category: 'navigation',
    tags: ['footer', 'columns', 'responsive'],
    engines: ['css'],
    deps: [],
    demo: NavFooterColumns,
  },
  {
    id: 'nav-mobile-tabbar',
    name: { zh: '移动端底部标签栏', en: 'Mobile Bottom Tab Bar' },
    description: {
      zh: '底部标签栏用 env() 变量预留安全区',
      en: 'A bottom tab bar reserves the safe area with an env() inset',
    },
    category: 'navigation',
    tags: ['mobile', 'tab-bar', 'safe-area'],
    engines: ['css'],
    deps: [],
    demo: NavMobileTabbar,
  },
  {
    id: 'nav-scrollspy',
    name: { zh: '滚动定位导航', en: 'Scroll-Spy Navigation' },
    description: {
      zh: '监听滚动位置高亮当前可见区块',
      en: 'A scroll listener highlights whichever section is currently in view',
    },
    category: 'navigation',
    tags: ['scroll-spy', 'observer', 'rail'],
    engines: ['css'],
    deps: [],
    demo: NavScrollspy,
  },
]

export default entries
