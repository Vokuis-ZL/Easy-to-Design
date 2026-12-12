import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Archive,
  ArrowDownUp,
  ArrowRight,
  Bell,
  BellRing,
  Blocks,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleDot,
  CircleUser,
  Columns3,
  Command,
  CornerDownLeft,
  CreditCard,
  Database,
  FileCode,
  Folder,
  FolderOpen,
  FolderTree,
  Gauge,
  Globe,
  GripVertical,
  House,
  Keyboard,
  Languages,
  LayoutGrid,
  LifeBuoy,
  List,
  ListFilter,
  LogOut,
  Mail,
  MapPin,
  Package,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Rocket,
  Rows2,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  SunMoon,
  Table2,
  Terminal,
  Trash,
  TrendingUp,
  Undo2,
  Users,
  Wand,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { useEscapeKey } from '@/lib/hooks'
import { Avatar, Badge, Button, Kbd, Segmented } from '@/components/ui/primitives'
import { Checkbox, Input, Label } from '@/components/ui/inputs'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/data'
import {
  DropdownMenu,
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/overlays'

const STAGE = 'flex h-full w-full items-center justify-center'
const FRAME = 'flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm'

interface MegaLink {
  id: string
  label: string
  hint: string
  icon: LucideIcon
}

interface MegaSection {
  id: string
  label: string
  intro: string
  links: MegaLink[]
}

const MEGA_SECTIONS: MegaSection[] = [
  {
    id: 'motion',
    label: 'Motion',
    intro: 'Every entrance, transition and gesture keyed by the engine that drives it.',
    links: [
      { id: 'entrances', label: 'Entrances', hint: 'Fade, rise, scale', icon: Sparkles },
      { id: 'transitions', label: 'Transitions', hint: 'Page and state swaps', icon: Wand },
      { id: 'gestures', label: 'Gestures', hint: 'Drag, hover, magnify', icon: Zap },
      { id: 'scroll', label: 'Scroll scenes', hint: 'Pinning and parallax', icon: TrendingUp },
    ],
  },
  {
    id: 'components',
    label: 'Components',
    intro: 'Radix primitives wrapped with atlas tokens so behaviour stays consistent.',
    links: [
      { id: 'navigation', label: 'Navigation', hint: 'Rails, trees, tabs', icon: List },
      { id: 'overlays', label: 'Overlays', hint: 'Dialogs, popovers, toasts', icon: Blocks },
      { id: 'inputs', label: 'Inputs', hint: 'Fields, selects, sliders', icon: Keyboard },
      { id: 'data', label: 'Data display', hint: 'Tables, tabs, timelines', icon: Table2 },
    ],
  },
  {
    id: 'recipes',
    label: 'Recipes',
    intro: 'Assembled patterns for shells, commerce, workspaces and feedback states.',
    links: [
      { id: 'shell', label: 'App shells', hint: 'Sidebar plus top bar', icon: PanelLeft },
      { id: 'commerce', label: 'Commerce', hint: 'Cart, pricing, checkout', icon: CreditCard },
      { id: 'workspace', label: 'Workspace', hint: 'Boards and timelines', icon: Users },
      { id: 'feedback', label: 'Feedback', hint: 'Empty, error, loading', icon: CircleCheck },
    ],
  },
]

function Nav2MegaMenu() {
  const [open, setOpen] = useState<string | null>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open === null) return
    const onPointerDown = (event: PointerEvent): void => {
      const node = frameRef.current
      if (!node) return
      const target = event.target
      if (!(target instanceof Node)) return
      if (!node.contains(target)) setOpen(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const close = useCallback(() => setOpen(null), [])
  useEscapeKey(open !== null, close)

  const section = MEGA_SECTIONS.find((item) => item.id === open)

  return (
    <div className={STAGE}>
      <div ref={frameRef} className={cn(FRAME, 'relative')}>
        <div className="flex shrink-0 items-center gap-0.5 border-b border-line px-2 py-1.5">
          <span className="mr-1 flex items-center gap-1 text-[11px] font-semibold tracking-tight text-fg">
            <span className="grid size-4 place-items-center rounded-xs bg-primary text-primary-fg">
              <Rocket className="size-2.5" aria-hidden />
            </span>
            Atlas
          </span>
          {MEGA_SECTIONS.map((item) => {
            const active = item.id === open
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setOpen(active ? null : item.id)}
                aria-expanded={active}
                aria-haspopup="true"
                className={cn(
                  'flex h-6 items-center gap-1 rounded-sm px-2 text-[11px] transition-colors duration-200',
                  active
                    ? 'bg-primary-soft font-medium text-primary'
                    : 'text-muted hover:bg-surface-2 hover:text-fg',
                )}
              >
                {item.label}
                <ChevronDown
                  className={cn(
                    'size-3 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                    active ? 'rotate-180' : 'rotate-0',
                  )}
                  aria-hidden
                />
              </button>
            )
          })}
          <div className="ml-auto flex items-center gap-1">
            <span
              className="grid size-5 place-items-center rounded-sm text-subtle"
              aria-hidden
            >
              <Search className="size-3.5" />
            </span>
            <span className="grid size-5 place-items-center rounded-sm text-subtle" aria-hidden>
              <Bell className="size-3.5" />
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1 p-2.5">
          <p className="text-[13px] font-semibold text-fg">Browse the atlas</p>
          <p className="mt-0.5 text-[10px] text-subtle">
            Open a top-level group to reveal its panels. Escape closes the panel.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {['Registry', 'Playground'].map((chip) => (
              <div key={chip} className="rounded-md border border-line bg-bg-alt px-2 py-1.5">
                <p className="truncate text-[10px] text-muted">{chip}</p>
                <p className="font-mono text-[11px] text-fg">
                  {chip === 'Registry' ? '1,240' : '86'}
                </p>
              </div>
            ))}
          </div>
        </div>

        <AnimatePresence initial={false}>
          {section ? (
            <motion.div
              key={section.id}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-0 top-9 z-10 border-b border-line bg-surface p-2.5 shadow-lg"
            >
              <p className="mb-2 text-[10px] leading-snug text-subtle">{section.intro}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {section.links.map((link) => {
                  const Icon = link.icon
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => setOpen(null)}
                      className="group flex items-start gap-2 rounded-md border border-transparent px-1.5 py-1 text-left transition-colors hover:border-line hover:bg-bg-alt"
                    >
                      <span className="mt-px grid size-5 shrink-0 place-items-center rounded-sm bg-surface-2 text-muted transition-colors group-hover:bg-primary-soft group-hover:text-primary">
                        <Icon className="size-3" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-medium text-fg">
                          {link.label}
                        </span>
                        <span className="block truncate text-[10px] text-subtle">{link.hint}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}

const SEARCH_ITEMS: { id: string; label: string; group: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Overview', group: 'Space', icon: House },
  { id: 'deploys', label: 'Deployments', group: 'Space', icon: Rocket },
  { id: 'analytics', label: 'Analytics', group: 'Space', icon: Gauge },
  { id: 'domains', label: 'Domains', group: 'Network', icon: Globe },
  { id: 'ssl', label: 'Certificates', group: 'Network', icon: ShieldCheck },
  { id: 'logs', label: 'Request logs', group: 'Network', icon: Terminal },
  { id: 'team', label: 'Team members', group: 'Account', icon: Users },
  { id: 'billing', label: 'Billing', group: 'Account', icon: CreditCard },
]

function Nav2SidebarSearch() {
  const [query, setQuery] = useState('')
  const [favourites, setFavourites] = useState<string[]>(['deploys', 'ssl'])
  const [active, setActive] = useState('deploys')

  const needle = query.trim().toLowerCase()
  const results = useMemo(
    () =>
      needle === ''
        ? SEARCH_ITEMS
        : SEARCH_ITEMS.filter((item) => item.label.toLowerCase().includes(needle)),
    [needle],
  )

  const grouped = useMemo(() => {
    const map = new Map<string, typeof SEARCH_ITEMS>()
    for (const item of results) {
      const bucket = map.get(item.group)
      if (bucket) bucket.push(item)
      else map.set(item.group, [item])
    }
    return [...map.entries()]
  }, [results])

  const toggleFavourite = (id: string): void => {
    setFavourites((current) =>
      current.includes(id) ? current.filter((key) => key !== id) : [...current, id],
    )
  }

  const renderRow = (item: (typeof SEARCH_ITEMS)[number]) => {
    const Icon = item.icon
    const isActive = item.id === active
    const isFavourite = favourites.includes(item.id)
    return (
      <div key={item.id} className="group flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => setActive(item.id)}
          aria-current={isActive ? 'page' : undefined}
          className={cn(
            'flex h-5 min-w-0 flex-1 items-center gap-1.5 rounded-sm pr-1 pl-2 text-left text-[11px] transition-colors',
            isActive
              ? 'bg-primary-soft font-medium text-primary'
              : 'text-muted hover:bg-surface-2 hover:text-fg',
          )}
        >
          <Icon className="size-3 shrink-0" aria-hidden />
          <span className="truncate">{item.label}</span>
        </button>
        <button
          type="button"
          onClick={() => toggleFavourite(item.id)}
          aria-pressed={isFavourite}
          aria-label={`${isFavourite ? 'Remove' : 'Add'} ${item.label} ${
            isFavourite ? 'from' : 'to'
          } favourites`}
          className="grid size-5 shrink-0 place-items-center rounded-sm text-subtle opacity-0 transition-[opacity,color] group-hover:opacity-100 hover:text-warning focus-visible:opacity-100 aria-pressed:opacity-100 aria-pressed:text-warning"
        >
          <Star className="size-3" aria-hidden />
        </button>
      </div>
    )
  }

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <nav
          aria-label="Space sections"
          className="flex w-[9.5rem] shrink-0 flex-col border-r border-line bg-bg-alt p-1.5"
        >
          <div className="relative mb-1.5">
            <Search
              className="pointer-events-none absolute top-1/2 left-1.5 size-3 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search sections"
              placeholder="Search…"
              className="h-6 pr-1.5 pl-5 text-[11px]"
            />
          </div>

          {favourites.length > 0 ? (
            <div className="mb-1.5">
              <p className="px-1.5 pb-0.5 text-[9px] font-medium tracking-[0.12em] text-subtle uppercase">
                Favourites
              </p>
              <div className="flex flex-col gap-0.5">
                {SEARCH_ITEMS.filter((item) => favourites.includes(item.id)).map(renderRow)}
              </div>
            </div>
          ) : null}

          <div className="min-h-0 flex-1 overflow-y-auto no-scrollbar">
            {grouped.length === 0 ? (
              <p className="px-1.5 py-3 text-[10px] text-subtle">No match for “{query}”.</p>
            ) : (
              grouped.map(([group, items]) => (
                <div key={group} className="mb-1">
                  <p className="px-1.5 pb-0.5 text-[9px] font-medium tracking-[0.12em] text-subtle uppercase">
                    {group}
                  </p>
                  <div className="flex flex-col gap-0.5">{items.map(renderRow)}</div>
                </div>
              ))
            )}
          </div>
        </nav>

        <div className="min-w-0 flex-1 p-2.5">
          <p className="truncate text-[13px] font-semibold text-fg">
            {SEARCH_ITEMS.find((item) => item.id === active)?.label}
          </p>
          <p className="mt-0.5 text-[10px] text-subtle">
            {results.length} of {SEARCH_ITEMS.length} sections shown
          </p>
          <div className="mt-2 space-y-1">
            {['build-4821', 'build-4820', 'build-4819'].map((build, index) => (
              <div
                key={build}
                className="flex items-center gap-1.5 rounded-sm border border-line bg-bg-alt px-1.5 py-1"
              >
                <span
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    index === 0 ? 'bg-success' : 'bg-line-strong',
                  )}
                  aria-hidden
                />
                <span className="truncate font-mono text-[10px] text-muted">{build}</span>
                <span className="ml-auto font-mono text-[9px] text-subtle">
                  {index === 0 ? 'live' : `${index * 4}m`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const RAIL_ITEMS: { id: string; label: string; icon: LucideIcon; count: number }[] = [
  { id: 'overview', label: 'Overview', icon: Gauge, count: 0 },
  { id: 'deploys', label: 'Deployments', icon: Rocket, count: 3 },
  { id: 'traffic', label: 'Traffic', icon: TrendingUp, count: 0 },
  { id: 'logs', label: 'Logs', icon: Terminal, count: 12 },
  { id: 'domains', label: 'Domains', icon: Globe, count: 1 },
  { id: 'team', label: 'Team', icon: Users, count: 0 },
]

function Nav2SidebarIconRail() {
  const [collapsed, setCollapsed] = useState(false)
  const [active, setActive] = useState('deploys')

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <TooltipProvider delayDuration={180} skipDelayDuration={320}>
          <nav
            aria-label="Workspace"
            className={cn(
              'flex shrink-0 flex-col border-r border-line bg-bg-alt p-1.5 transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
              collapsed ? 'w-11' : 'w-[9.25rem]',
            )}
          >
            <div className="mb-1.5 flex items-center gap-1.5 px-0.5">
              <span className="grid size-5 shrink-0 place-items-center rounded-sm bg-primary/15 text-primary">
                <Rocket className="size-3" aria-hidden />
              </span>
              {collapsed ? null : (
                <span className="truncate text-[11px] font-semibold text-fg">Atlas Cloud</span>
              )}
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-0.5">
              {RAIL_ITEMS.map((item) => {
                const Icon = item.icon
                const isActive = item.id === active
                const button = (
                  <button
                    type="button"
                    onClick={() => setActive(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={item.label}
                    className={cn(
                      'relative flex h-6 items-center gap-2 rounded-sm text-[11px] transition-colors duration-200',
                      collapsed ? 'w-7 justify-center' : 'w-full px-2',
                      isActive
                        ? 'bg-primary-soft font-medium text-primary'
                        : 'text-muted hover:bg-surface-2 hover:text-fg',
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden />
                    {collapsed ? null : <span className="truncate">{item.label}</span>}
                    {collapsed || item.count === 0 ? null : (
                      <span className="ml-auto rounded-pill bg-danger/15 px-1 font-mono text-[9px] text-danger">
                        {item.count}
                      </span>
                    )}
                  </button>
                )
                return collapsed ? (
                  <Tooltip key={item.id}>
                    <TooltipTrigger asChild>{button}</TooltipTrigger>
                    <TooltipContent side="right">
                      {item.label}
                      {item.count > 0 ? ` · ${item.count}` : ''}
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <div key={item.id}>{button}</div>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => setCollapsed((value) => !value)}
              aria-pressed={collapsed}
              className={cn(
                'mt-1 flex h-6 items-center gap-2 rounded-sm text-[10px] text-subtle transition-colors hover:bg-surface-2 hover:text-fg',
                collapsed ? 'justify-center w-7' : 'w-full px-2',
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-3.5" aria-hidden />
              ) : (
                <>
                  <PanelLeftClose className="size-3.5" aria-hidden />
                  <span>Collapse</span>
                </>
              )}
            </button>
          </nav>
        </TooltipProvider>

        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[13px] font-semibold text-fg">
              {RAIL_ITEMS.find((item) => item.id === active)?.label}
            </p>
            <Badge tone={collapsed ? 'neutral' : 'info'} size="sm" className="ml-auto">
              {collapsed ? 'rail' : 'expanded'}
            </Badge>
          </div>
          <p className="mt-0.5 text-[10px] text-subtle">
            Collapsed mode keeps icons and hover tooltips, labels move to accessible names.
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {[
              { label: 'Edge', value: '32' },
              { label: 'Builds', value: '7' },
              { label: 'Errors', value: '0' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-md border border-line bg-bg-alt px-1.5 py-1">
                <p className="truncate text-[9px] tracking-wide text-subtle uppercase">
                  {stat.label}
                </p>
                <p className="font-mono text-[12px] leading-tight text-fg">{stat.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const CRUMBS = [
  { id: 'home', label: 'Home' },
  { id: 'projects', label: 'Projects' },
  { id: 'atlas', label: 'Atlas' },
  { id: 'releases', label: 'Releases' },
]

function Nav2TopbarBreadcrumbs() {
  const [active, setActive] = useState('releases')
  const [trail, setTrail] = useState<string[]>(['releases'])

  const jump = (id: string): void => {
    setActive(id)
    setTrail((current) => {
      const index = CRUMBS.findIndex((crumb) => crumb.id === id)
      return index < 0 ? current : CRUMBS.slice(0, index + 1).map((crumb) => crumb.id)
    })
  }

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <header className="flex shrink-0 items-center gap-2 border-b border-line bg-bg-alt px-2 py-1.5">
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex min-w-0 items-center gap-0.5">
              {CRUMBS.map((crumb, index) => {
                const last = index === CRUMBS.length - 1
                const inTrail = trail.includes(crumb.id)
                return (
                  <li key={crumb.id} className="flex min-w-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => jump(crumb.id)}
                      aria-current={crumb.id === active ? 'page' : undefined}
                      className={cn(
                        'truncate rounded-sm px-1 py-0.5 text-[11px] transition-colors',
                        crumb.id === active
                          ? 'font-medium text-fg'
                          : inTrail
                            ? 'text-muted hover:text-fg'
                            : 'text-subtle hover:text-fg',
                      )}
                    >
                      {crumb.label}
                    </button>
                    {last ? null : (
                      <ChevronRight className="size-3 shrink-0 text-subtle" aria-hidden />
                    )}
                  </li>
                )
              })}
            </ol>
          </nav>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="Search"
              className="grid size-5 place-items-center rounded-sm text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <Search className="size-3.5" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Notifications, 3 unread"
              className="relative grid size-5 place-items-center rounded-sm text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <BellRing className="size-3.5" aria-hidden />
              <span
                className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-danger ring-2 ring-bg-alt"
                aria-hidden
              />
            </button>
            <Avatar fallback="YW" size={20} />
          </div>
        </header>

        <div className="min-w-0 flex-1 p-2.5">
          <p className="truncate text-[13px] font-semibold text-fg">
            {CRUMBS.find((crumb) => crumb.id === active)?.label}
          </p>
          <p className="mt-0.5 text-[10px] text-subtle">
            Depth {trail.length} · ancestors stay clickable and update the path prefix.
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            <Button size="xs" variant="secondary">
              <ArrowRight className="size-3.5" aria-hidden />
              Deploy
            </Button>
            <Button size="xs" variant="ghost">
              Settings
            </Button>
            <span className="ml-auto font-mono text-[9px] text-subtle">
              {trail.map((id) => CRUMBS.find((crumb) => crumb.id === id)?.label).join(' / ')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface TreeNode {
  id: string
  label: string
  kind: 'folder' | 'file'
  meta?: string
  children?: TreeNode[]
}

const TREE: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    kind: 'folder',
    children: [
      {
        id: 'components',
        label: 'components',
        kind: 'folder',
        children: [
          { id: 'nav', label: 'navigation.tsx', kind: 'file', meta: '412' },
          { id: 'overlays', label: 'overlays.tsx', kind: 'file', meta: '638' },
        ],
      },
      {
        id: 'lib',
        label: 'lib',
        kind: 'folder',
        children: [
          { id: 'hooks', label: 'hooks.ts', kind: 'file', meta: '164' },
          { id: 'utils', label: 'utils.ts', kind: 'file', meta: '58' },
        ],
      },
      { id: 'main', label: 'main.tsx', kind: 'file', meta: '19' },
    ],
  },
  {
    id: 'public',
    label: 'public',
    kind: 'folder',
    children: [
      { id: 'favicon', label: 'favicon.svg', kind: 'file', meta: '1.2k' },
      { id: 'og', label: 'og-cover.png', kind: 'file', meta: '48k' },
    ],
  },
  { id: 'package', label: 'package.json', kind: 'file', meta: '2.1k' },
]

function TreeBranch({
  node,
  depth,
  selected,
  onSelect,
}: {
  node: TreeNode
  depth: number
  selected: string
  onSelect: (id: string) => void
}) {
  const [open, setOpen] = useState(depth < 1)
  const hasChildren = node.children !== undefined && node.children.length > 0
  const isFolder = node.kind === 'folder'
  const Icon = isFolder ? (open ? FolderOpen : Folder) : FileCode
  const isSelected = selected === node.id

  return (
    <li>
      <div
        className="flex items-center gap-0.5"
        style={{ paddingLeft: `${depth * 0.55 + 0.2}rem` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={`${open ? 'Collapse' : 'Expand'} ${node.label}`}
            className="grid size-3.5 shrink-0 place-items-center rounded-xs text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <ChevronRight
              className={cn(
                'size-3 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                open ? 'rotate-90' : 'rotate-0',
              )}
              aria-hidden
            />
          </button>
        ) : (
          <span className="size-3.5 shrink-0" aria-hidden />
        )}
        <button
          type="button"
          onClick={() => onSelect(node.id)}
          aria-current={isSelected ? 'true' : undefined}
          className={cn(
            'flex h-5 min-w-0 flex-1 items-center gap-1.5 rounded-sm pr-1.5 pl-1 text-left text-[11px] transition-colors',
            isSelected
              ? 'bg-primary-soft font-medium text-primary'
              : 'text-muted hover:bg-surface-2 hover:text-fg',
          )}
        >
          <Icon
            className={cn('size-3 shrink-0', isFolder ? 'text-accent' : 'text-subtle')}
            aria-hidden
          />
          <span className="truncate">{node.label}</span>
          {node.meta ? (
            <span className="ml-auto shrink-0 font-mono text-[9px] text-subtle">{node.meta}</span>
          ) : null}
        </button>
      </div>
      {hasChildren && open ? (
        <ul className="flex flex-col gap-0.5">
          {node.children?.map((child) => (
            <TreeBranch
              key={child.id}
              node={child}
              depth={depth + 1}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

function Nav2TreeNavigation() {
  const [selected, setSelected] = useState('nav')
  const [filter, setFilter] = useState('')

  const needle = filter.trim().toLowerCase()
  const visible = useMemo(
    () =>
      needle === ''
        ? TREE
        : TREE.filter((node) => JSON.stringify(node).toLowerCase().includes(needle)),
    [needle],
  )

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <nav
          aria-label="Project tree"
          className="flex w-[10rem] shrink-0 flex-col border-r border-line bg-bg-alt p-1.5"
        >
          <div className="mb-1 flex items-center gap-1">
            <FolderTree className="size-3 shrink-0 text-subtle" aria-hidden />
            <span className="truncate font-mono text-[10px] text-subtle">atlas-web</span>
            <span className="ml-auto rounded-pill bg-surface-2 px-1 font-mono text-[9px] text-muted">
              3
            </span>
          </div>
          <Input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter files"
            placeholder="Filter files…"
            className="mb-1.5 h-6 text-[11px]"
          />
          <div className="min-h-0 flex-1 overflow-y-auto no-scrollbar">
            <ul className="flex flex-col gap-0.5">
              {visible.map((node) => (
                <TreeBranch
                  key={node.id}
                  node={node}
                  depth={0}
                  selected={selected}
                  onSelect={setSelected}
                />
              ))}
            </ul>
          </div>
        </nav>

        <div className="min-w-0 flex-1 p-2.5">
          <p className="truncate font-mono text-[11px] font-medium text-fg">
            src/components/{selected}.tsx
          </p>
          <p className="mt-0.5 text-[10px] text-subtle">
            Branches keep their own open state while the selection lives above.
          </p>
          <div className="mt-2 space-y-1">
            {[0.9, 0.72, 0.55].map((ratio, index) => (
              <div key={ratio} className="flex items-center gap-1.5">
                <span className="font-mono text-[9px] text-subtle">
                  {String(index + 12).padStart(2, '0')}
                </span>
                <span className="h-1.5 rounded-pill bg-line" style={{ width: `${ratio * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-1">
            <Button size="xs" variant="ghost">
              <Pencil className="size-3.5" aria-hidden />
              Rename
            </Button>
            <Button size="xs" variant="ghost">
              <Trash className="size-3.5" aria-hidden />
              Delete
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

const VERTICAL_STEPS = [
  { id: 'plan', title: 'Choose a plan', hint: 'Pick the tier that matches your team size.' },
  { id: 'team', title: 'Invite teammates', hint: 'Send invites and set default roles.' },
  { id: 'billing', title: 'Confirm billing', hint: 'Add a card and set the renewal date.' },
  { id: 'review', title: 'Review and launch', hint: 'Confirm the summary before publishing.' },
]

function Nav2VerticalStepper() {
  const [current, setCurrent] = useState(2)

  return (
    <div className={STAGE}>
      <div className={FRAME}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line px-2.5 py-1.5">
          <Rocket className="size-3.5 shrink-0 text-primary" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Upgrade workspace</p>
          <span className="ml-auto font-mono text-[10px] text-subtle">
            {current + 1}/{VERTICAL_STEPS.length}
          </span>
        </div>
        <div className="flex min-h-0 flex-1">
          <nav aria-label="Checkout steps" className="w-[9.5rem] shrink-0 border-r border-line p-1.5">
            <ol className="relative flex flex-col gap-0.5 before:absolute before:top-3 before:bottom-3 before:left-[0.95rem] before:w-px before:bg-line">
              {VERTICAL_STEPS.map((step, index) => {
                const done = index < current
                const active = index === current
                return (
                  <li key={step.id} className="relative">
                    <button
                      type="button"
                      onClick={() => setCurrent(index)}
                      aria-current={active ? 'step' : undefined}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-sm py-1 pr-1.5 pl-0.5 text-left transition-colors',
                        active ? 'bg-primary-soft' : 'hover:bg-surface-2',
                      )}
                    >
                      <span
                        className={cn(
                          'z-[1] grid size-[1.05rem] shrink-0 place-items-center rounded-full border text-[9px] font-semibold transition-colors',
                          done
                            ? 'border-transparent bg-primary text-primary-fg'
                            : active
                              ? 'border-primary bg-bg text-primary'
                              : 'border-line-strong bg-bg text-subtle',
                        )}
                        aria-hidden
                      >
                        {done ? <Check className="size-2.5" /> : index + 1}
                      </span>
                      <span
                        className={cn(
                          'truncate text-[10px]',
                          active ? 'font-medium text-primary' : done ? 'text-fg' : 'text-subtle',
                        )}
                      >
                        {step.title}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>
          <div className="min-w-0 flex-1 p-2">
            <p className="text-[11px] font-medium text-fg">{VERTICAL_STEPS[current].title}</p>
            <p className="mt-0.5 text-[10px] leading-snug text-muted">
              {VERTICAL_STEPS[current].hint}
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              <Button
                size="xs"
                variant="secondary"
                disabled={current === 0}
                onClick={() => setCurrent((value) => Math.max(0, value - 1))}
              >
                Back
              </Button>
              <Button
                size="xs"
                disabled={current === VERTICAL_STEPS.length - 1}
                onClick={() =>
                  setCurrent((value) => Math.min(VERTICAL_STEPS.length - 1, value + 1))
                }
              >
                Next
              </Button>
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-pill bg-surface-2">
              <motion.div
                className="h-full rounded-pill bg-primary"
                animate={{
                  width: `${((current + 1) / VERTICAL_STEPS.length) * 100}%`,
                }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const DOT_TABS = [
  { id: 'all', label: 'All', tone: 'bg-accent', items: 24 },
  { id: 'assigned', label: 'Assigned', tone: 'bg-success', items: 8 },
  { id: 'review', label: 'Review', tone: 'bg-warning', items: 5 },
  { id: 'blocked', label: 'Blocked', tone: 'bg-danger', items: 2 },
]

function Nav2TabbarStatusDots() {
  const [value, setValue] = useState('assigned')

  return (
    <div className={STAGE}>
      <Tabs value={value} onValueChange={setValue} className="w-full max-w-[20rem]">
        <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
          <div className="flex items-center gap-2 border-b border-line bg-bg-alt px-2 py-1.5">
            <span className="truncate text-[11px] font-semibold text-fg">Review queue</span>
            <span className="ml-auto font-mono text-[10px] text-subtle">Sprint 24</span>
          </div>
          <TabsList className="w-full justify-start gap-0 overflow-x-auto rounded-none border-0 border-b border-line bg-transparent p-0 no-scrollbar">
            {DOT_TABS.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="relative h-8 shrink-0 rounded-none border-b-2 border-transparent px-2.5 text-[11px] data-[state=active]:bg-transparent data-[state=active]:text-fg data-[state=active]:shadow-none"
              >
                <span className={cn('size-1.5 rounded-full', tab.tone)} aria-hidden />
                {tab.label}
                <span className="font-mono text-[9px] text-subtle">{tab.items}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          {DOT_TABS.map((tab) => (
            <TabsContent key={tab.id} value={tab.id} className="mt-0 space-y-1 p-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-1.5 rounded-sm border border-line bg-bg-alt px-1.5 py-1"
                >
                  <CircleDot
                    className={cn('size-3 shrink-0', tab.tone.replace('bg-', 'text-'))}
                    aria-hidden
                  />
                  <span className="truncate text-[10px] text-muted">
                    {tab.label} item {index + 1}
                  </span>
                  <span className="ml-auto font-mono text-[9px] text-subtle">
                    #{4821 - index}
                  </span>
                </div>
              ))}
            </TabsContent>
          ))}
        </div>
      </Tabs>
    </div>
  )
}

const PILL_NAV = [
  { id: 'inbox', label: 'Inbox', count: 12 },
  { id: 'assigned', label: 'Assigned', count: 4 },
  { id: 'mentions', label: 'Mentions', count: 3 },
  { id: 'snoozed', label: 'Snoozed', count: 0 },
  { id: 'archive', label: 'Archive', count: 128 },
]

function Nav2PillNavCounts() {
  const [active, setActive] = useState('assigned')

  return (
    <div className={STAGE}>
      <div className={FRAME}>
        <div className="atlas-mask-fade-x shrink-0 border-b border-line bg-bg-alt">
          <div
            role="tablist"
            aria-label="Mailbox"
            className="atlas-scroll-x no-scrollbar flex items-center gap-1 px-2 py-1.5"
          >
            {PILL_NAV.map((pill) => {
              const isActive = pill.id === active
              return (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActive(pill.id)}
                  className={cn(
                    'relative flex h-6 shrink-0 items-center gap-1.5 rounded-pill border px-2.5 text-[11px] transition-colors duration-200',
                    isActive
                      ? 'border-transparent bg-primary text-primary-fg'
                      : 'border-line bg-surface text-muted hover:border-line-strong hover:text-fg',
                  )}
                >
                  {pill.label}
                  <span
                    className={cn(
                      'rounded-pill px-1 font-mono text-[9px]',
                      isActive ? 'bg-primary-fg/20 text-primary-fg' : 'bg-surface-2 text-subtle',
                    )}
                  >
                    {pill.count}
                  </span>
                  {isActive ? (
                    <motion.span
                      layoutId="nav2-pill-halo"
                      className="pointer-events-none absolute inset-0 -z-10 rounded-pill bg-primary/25"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    />
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[13px] font-semibold text-fg">
              {PILL_NAV.find((pill) => pill.id === active)?.label}
            </p>
            <Badge tone="primary" size="sm" className="ml-auto">
              {PILL_NAV.find((pill) => pill.id === active)?.count} items
            </Badge>
          </div>
          <p className="mt-0.5 text-[10px] text-subtle">
            Counts stay legible while the row scrolls horizontally on narrow cards.
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            <Button size="xs" variant="secondary">
              <Archive className="size-3.5" aria-hidden />
              Archive all
            </Button>
            <Button size="xs" variant="ghost">
              <Undo2 className="size-3.5" aria-hidden />
              Undo
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

const LOCALES = [
  { id: 'en-us', label: 'English (US)', flag: 'US' },
  { id: 'zh-cn', label: '简体中文', flag: 'CN' },
  { id: 'ja-jp', label: '日本語', flag: 'JP' },
  { id: 'de-de', label: 'Deutsch', flag: 'DE' },
  { id: 'pt-br', label: 'Português (BR)', flag: 'BR' },
]

const REGIONS = [
  { id: 'na', label: 'North America · Ashburn', code: 'iad' },
  { id: 'eu', label: 'Europe · Frankfurt', code: 'fra' },
  { id: 'ap', label: 'Asia Pacific · Singapore', code: 'sin' },
]

function Nav2LocaleSwitcher() {
  const [locale, setLocale] = useState('en-us')
  const [region, setRegion] = useState('na')

  const current = LOCALES.find((item) => item.id === locale)
  const currentRegion = REGIONS.find((item) => item.id === region)

  return (
    <div className={STAGE}>
      <div className={FRAME}>
        <div className="flex shrink-0 items-center gap-2 border-b border-line px-2 py-1.5">
          <span className="grid size-5 place-items-center rounded-sm bg-surface-2 text-muted">
            <Globe className="size-3" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium text-fg">{current?.label}</p>
            <p className="truncate font-mono text-[9px] text-subtle">{currentRegion?.code}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="xs" variant="secondary" className="ml-auto">
                <Languages className="size-3.5" aria-hidden />
                Change
                <ChevronDown className="size-3.5" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Language</DropdownMenuLabel>
              {LOCALES.map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  onSelect={() => setLocale(item.id)}
                  className="justify-between"
                >
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-subtle">{item.flag}</span>
                    {item.label}
                  </span>
                  {item.id === locale ? (
                    <Check className="size-3.5 text-primary" aria-hidden />
                  ) : null}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Data region</DropdownMenuLabel>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <MapPin className="size-3.5" aria-hidden />
                  {currentRegion?.code}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {REGIONS.map((item) => (
                    <DropdownMenuItem
                      key={item.id}
                      onSelect={() => setRegion(item.id)}
                      className="justify-between"
                    >
                      <span className="truncate">{item.label}</span>
                      {item.id === region ? (
                        <Check className="size-3.5 text-primary" aria-hidden />
                      ) : null}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <p className="text-[13px] font-semibold text-fg">Localisation</p>
          <p className="mt-0.5 text-[10px] text-subtle">
            Language and data residency are independent; the region lives in a submenu so the
            trigger row stays short.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {REGIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRegion(item.id)}
                aria-pressed={item.id === region}
                className={cn(
                  'flex items-center gap-1.5 rounded-md border px-1.5 py-1 text-left transition-colors',
                  item.id === region
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line bg-bg-alt text-muted hover:border-line-strong hover:text-fg',
                )}
              >
                <span className="font-mono text-[10px]">{item.code}</span>
                <span className="ml-auto text-[9px]">
                  {item.id === region ? 'active' : 'idle'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const ACCENTS = [
  { id: 'primary', label: 'Indigo', className: 'bg-primary' },
  { id: 'accent', label: 'Teal', className: 'bg-accent' },
  { id: 'success', label: 'Green', className: 'bg-success' },
  { id: 'warning', label: 'Amber', className: 'bg-warning' },
  { id: 'danger', label: 'Red', className: 'bg-danger' },
  { id: 'info', label: 'Sky', className: 'bg-info' },
]

type ThemeMode = 'light' | 'dark' | 'system'

function Nav2ThemeSwitcherRow() {
  const [mode, setMode] = useState<ThemeMode>('dark')
  const [accent, setAccent] = useState('primary')
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable')

  const active = ACCENTS.find((item) => item.id === accent)

  return (
    <div className={STAGE}>
      <div className={FRAME}>
        <div className="flex shrink-0 items-center gap-2 border-b border-line bg-bg-alt px-2 py-1.5">
          <span className="grid size-5 place-items-center rounded-sm bg-surface-2 text-muted">
            <SunMoon className="size-3" aria-hidden />
          </span>
          <p className="truncate text-[11px] font-semibold text-fg">Appearance</p>
          <Badge tone="info" size="sm" className="ml-auto">
            {mode}
          </Badge>
        </div>

        <div className="min-w-0 flex-1 space-y-2 p-2.5">
          <div className="flex items-center gap-2">
            <Label className="shrink-0 text-[10px] text-subtle">Mode</Label>
            <Segmented
              value={mode}
              onChange={setMode}
              size="sm"
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
                { value: 'system', label: 'System' },
              ]}
            />
          </div>

          <div className="flex items-center gap-2">
            <Label className="shrink-0 text-[10px] text-subtle">Accent</Label>
            <div className="flex flex-wrap items-center gap-1">
              {ACCENTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAccent(item.id)}
                  aria-pressed={item.id === accent}
                  aria-label={`${item.label} accent`}
                  className={cn(
                    'grid size-4 place-items-center rounded-full border transition-transform duration-200 hover:scale-110',
                    item.className,
                    item.id === accent
                      ? 'border-fg ring-2 ring-ring/60'
                      : 'border-transparent',
                  )}
                >
                  {item.id === accent ? (
                    <Check className="size-2.5 text-bg" aria-hidden />
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          <div
            className={cn(
              'flex items-center gap-2 rounded-md border border-line bg-bg-alt px-2 py-1.5',
              density === 'compact' ? 'py-1' : 'py-2',
            )}
            style={{ borderColor: `color-mix(in oklab, var(--atlas-${accent}) 45%, transparent)` }}
          >
            <span className={cn('size-4 rounded-sm', active?.className)} aria-hidden />
            <span className="min-w-0 flex-1 truncate text-[10px] text-muted">
              {active?.label} · {mode} · {density}
            </span>
            <Segmented
              value={density}
              onChange={setDensity}
              size="sm"
              options={[
                { value: 'comfortable', label: 'Roomy' },
                { value: 'compact', label: 'Dense' },
              ]}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function Nav2UserMenu() {
  const [signedIn, setSignedIn] = useState(true)

  if (!signedIn) {
    return (
      <div className={STAGE}>
        <div className={FRAME}>
          <div className="flex shrink-0 items-center gap-2 border-b border-line bg-bg-alt px-2.5 py-2">
            <span className="grid size-6 place-items-center rounded-full bg-surface-2 text-subtle">
              <LogOut className="size-3" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-fg">Signed out</p>
              <p className="truncate text-[10px] text-subtle">Workspace stays selected.</p>
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 p-2.5">
            <p className="text-[10px] leading-snug text-muted">
              The menu item closed the session and the shell fell back to a signed-out state.
            </p>
            <Button size="xs" variant="secondary" className="self-start" onClick={() => setSignedIn(true)}>
              Sign back in
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={STAGE}>
      <div className={FRAME}>
        <div className="flex shrink-0 items-center gap-2 border-b border-line bg-bg-alt px-2 py-1.5">
          <Avatar fallback="YW" size={22} />
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-fg">Yara Wen</p>
            <p className="truncate text-[10px] text-subtle">yara@atlas.design</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                className="ml-auto"
                aria-label="Open account menu"
              >
                <ChevronDown className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="flex items-center gap-2 rounded-sm px-2 py-1.5">
                <Avatar fallback="YW" size={28} />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-fg">Yara Wen</p>
                  <p className="truncate text-[10px] text-subtle">Owner · Pro plan</p>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <CircleUser className="size-3.5" aria-hidden />
                Profile
                <Kbd className="ml-auto">P</Kbd>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <CreditCard className="size-3.5" aria-hidden />
                Billing
                <Kbd className="ml-auto">B</Kbd>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Users className="size-3.5" aria-hidden />
                Team members
              </DropdownMenuItem>
              <DropdownMenuItem>
                <ShieldCheck className="size-3.5" aria-hidden />
                Security
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setSignedIn(false)} destructive>
                <LogOut className="size-3.5" aria-hidden />
                Sign out
                <Kbd className="ml-auto">⇧⌘Q</Kbd>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <p className="text-[13px] font-semibold text-fg">Account</p>
          <p className="mt-0.5 text-[10px] leading-snug text-subtle">
            The header row carries identity, the menu carries actions and a separated destructive
            exit.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge tone="primary" size="sm">
              Pro
            </Badge>
            <Badge tone="success" size="sm">
              2FA on
            </Badge>
            <span className="font-mono text-[9px] text-subtle">last seen 2m ago</span>
          </div>
        </div>
      </div>
    </div>
  )
}

const APPS: { id: string; label: string; icon: LucideIcon; badge?: string }[] = [
  { id: 'console', label: 'Console', icon: Gauge },
  { id: 'studio', label: 'Studio', icon: Wand, badge: 'Beta' },
  { id: 'deploys', label: 'Deploys', icon: Rocket },
  { id: 'analytics', label: 'Analytics', icon: TrendingUp },
  { id: 'storage', label: 'Storage', icon: Database },
  { id: 'terminal', label: 'Shell', icon: Terminal },
  { id: 'registry', label: 'Registry', icon: Package },
  { id: 'support', label: 'Support', icon: LifeBuoy },
  { id: 'store', label: 'Marketplace', icon: Store },
]

function Nav2AppSwitcher() {
  const [app, setApp] = useState('console')
  const [query, setQuery] = useState('')

  const needle = query.trim().toLowerCase()
  const visible = useMemo(
    () =>
      needle === ''
        ? APPS
        : APPS.filter((item) => item.label.toLowerCase().includes(needle)),
    [needle],
  )

  const current = APPS.find((item) => item.id === app)

  return (
    <div className={STAGE}>
      <div className={FRAME}>
        <div className="flex shrink-0 items-center gap-2 border-b border-line bg-bg-alt px-2 py-1.5">
          <span className="grid size-6 place-items-center rounded-sm bg-primary/15 text-primary">
            {current ? <current.icon className="size-3.5" aria-hidden /> : null}
          </span>
          <p className="truncate text-[11px] font-semibold text-fg">{current?.label}</p>
          <Popover
            onOpenChange={(open) => {
              if (!open) setQuery('')
            }}
          >
            <PopoverTrigger asChild>
              <Button size="xs" variant="secondary" className="ml-auto">
                <LayoutGrid className="size-3.5" aria-hidden />
                Apps
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-3">
              <p className="mb-2 text-[11px] font-medium text-fg">Switch app</p>
              <div className="relative mb-2.5">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2 size-3 -translate-y-1/2 text-subtle"
                  aria-hidden
                />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search apps"
                  placeholder="Search apps…"
                  className="h-7 pl-6 text-[11px]"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {visible.map((item) => {
                  const Icon = item.icon
                  const isActive = item.id === app
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setApp(item.id)
                        setQuery('')
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-md border px-1 py-1.5 transition-colors duration-200',
                        isActive
                          ? 'border-primary bg-primary-soft text-primary'
                          : 'border-transparent text-muted hover:border-line hover:bg-surface-2 hover:text-fg',
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden />
                      <span className="w-full truncate text-center text-[9px]">{item.label}</span>
                      {item.badge ? (
                        <span className="rounded-pill bg-accent-soft px-1 text-[8px] text-accent">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>
              {visible.length === 0 ? (
                <p className="py-3 text-center text-[10px] text-subtle">No app matches that.</p>
              ) : null}
            </PopoverContent>
          </Popover>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <p className="text-[13px] font-semibold text-fg">{current?.label}</p>
          <p className="mt-0.5 text-[10px] leading-snug text-subtle">
            A nine-tile switcher keeps navigation one keystroke away; the grid folds to a single
            column on the narrowest card.
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            <Badge tone="neutral" size="sm">
              {visible.length} apps
            </Badge>
            <span className="ml-auto font-mono text-[9px] text-subtle">
              <Kbd>⌘</Kbd>
              <Kbd className="ml-1">K</Kbd>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface FacetGroup {
  id: string
  label: string
  options: { id: string; label: string }[]
}

const FACETS: FacetGroup[] = [
  {
    id: 'status',
    label: 'Status',
    options: [
      { id: 'live', label: 'Live' },
      { id: 'paused', label: 'Paused' },
      { id: 'failed', label: 'Failed' },
    ],
  },
  {
    id: 'region',
    label: 'Region',
    options: [
      { id: 'iad', label: 'Ashburn' },
      { id: 'fra', label: 'Frankfurt' },
      { id: 'sin', label: 'Singapore' },
    ],
  },
]

const FILTER_RESULTS = [
  { id: 'a', label: 'api-gateway', status: 'live', region: 'iad' },
  { id: 'b', label: 'web-edge', status: 'live', region: 'fra' },
  { id: 'c', label: 'worker-pool', status: 'paused', region: 'sin' },
  { id: 'd', label: 'image-cdn', status: 'failed', region: 'iad' },
  { id: 'e', label: 'search-index', status: 'live', region: 'sin' },
]

function Nav2FilterRail() {
  const [selected, setSelected] = useState<string[]>(['live', 'iad'])

  const toggle = (id: string): void => {
    setSelected((current) =>
      current.includes(id) ? current.filter((key) => key !== id) : [...current, id],
    )
  }

  const results = useMemo(
    () =>
      FILTER_RESULTS.filter(
        (item) => selected.includes(item.status) && selected.includes(item.region),
      ),
    [selected],
  )

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <nav
          aria-label="Filter projects"
          className="flex w-[8.5rem] shrink-0 flex-col gap-2 overflow-y-auto border-r border-line bg-bg-alt p-1.5 no-scrollbar"
        >
          <div className="flex items-center gap-1">
            <SlidersHorizontal className="size-3 shrink-0 text-subtle" aria-hidden />
            <span className="truncate text-[10px] font-medium tracking-wide text-subtle uppercase">
              Filters
            </span>
            <span className="ml-auto rounded-pill bg-primary-soft px-1 font-mono text-[9px] text-primary">
              {selected.length}
            </span>
          </div>
          {FACETS.map((group) => (
            <fieldset key={group.id}>
              <legend className="mb-1 text-[9px] font-medium tracking-[0.12em] text-subtle uppercase">
                {group.label}
              </legend>
              <div className="flex flex-col gap-1">
                {group.options.map((option) => {
                  const id = `${group.id}-${option.id}`
                  return (
                    <Label key={option.id} htmlFor={id} className="gap-1.5 text-[11px]">
                      <Checkbox
                        id={id}
                        checked={selected.includes(option.id)}
                        onCheckedChange={() => toggle(option.id)}
                      />
                      <span className="truncate font-normal text-muted">{option.label}</span>
                    </Label>
                  )
                })}
              </div>
            </fieldset>
          ))}
        </nav>

        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[13px] font-semibold text-fg">Projects</p>
            <Badge tone={results.length > 0 ? 'primary' : 'warning'} size="sm" className="ml-auto">
              {results.length}
            </Badge>
          </div>
          <div className="mt-2 space-y-1">
            {results.length === 0 ? (
              <p className="rounded-sm border border-dashed border-line px-2 py-3 text-center text-[10px] text-subtle">
                No project matches this combination.
              </p>
            ) : (
              results.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-1.5 rounded-sm border border-line bg-bg-alt px-1.5 py-1"
                >
                  <span
                    className={cn(
                      'size-1.5 shrink-0 rounded-full',
                      item.status === 'live'
                        ? 'bg-success'
                        : item.status === 'paused'
                          ? 'bg-warning'
                          : 'bg-danger',
                    )}
                    aria-hidden
                  />
                  <span className="truncate font-mono text-[10px] text-muted">{item.label}</span>
                  <span className="ml-auto font-mono text-[9px] text-subtle">{item.region}</span>
                </div>
              ))
            )}
          </div>
          <button
            type="button"
            onClick={() => setSelected([])}
            className="mt-2 text-[10px] text-subtle underline-offset-2 transition-colors hover:text-fg hover:underline"
          >
            Clear all filters
          </button>
        </div>
      </div>
    </div>
  )
}

const ARTICLE_CATEGORIES = [
  { id: 'getting-started', label: 'Getting started', count: 4, minutes: 6 },
  { id: 'theming', label: 'Theming', count: 7, minutes: 11 },
  { id: 'components', label: 'Components', count: 18, minutes: 24 },
  { id: 'motion', label: 'Motion', count: 12, minutes: 15 },
  { id: 'accessibility', label: 'Accessibility', count: 6, minutes: 9 },
  { id: 'migration', label: 'Migration', count: 3, minutes: 5 },
]

function Nav2ArticleCategorySidebar() {
  const [active, setActive] = useState('theming')
  const current = ARTICLE_CATEGORIES.find((item) => item.id === active)
  const position = ARTICLE_CATEGORIES.findIndex((item) => item.id === active)
  const progress = Math.round(((position + 1) / ARTICLE_CATEGORIES.length) * 100)

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <nav
          aria-label="Documentation categories"
          className="flex w-[9.5rem] shrink-0 flex-col border-r border-line bg-bg-alt p-1.5"
        >
          <div className="mb-1.5 flex items-center gap-1.5">
            <BookOpen className="size-3 shrink-0 text-subtle" aria-hidden />
            <span className="truncate text-[10px] font-medium tracking-wide text-subtle uppercase">
              Docs
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto no-scrollbar">
            <ul className="flex flex-col gap-0.5">
              {ARTICLE_CATEGORIES.map((item) => {
                const isActive = item.id === active
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setActive(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex h-5 w-full items-center gap-1.5 rounded-sm pr-1.5 pl-2 text-left text-[11px] transition-colors',
                        isActive
                          ? 'bg-primary-soft font-medium text-primary'
                          : 'text-muted hover:bg-surface-2 hover:text-fg',
                      )}
                    >
                      <span className="truncate">{item.label}</span>
                      <span className="ml-auto shrink-0 font-mono text-[9px] text-subtle">
                        {item.count}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
          <div className="mt-1.5 rounded-sm border border-dashed border-line px-1.5 py-1">
            <div className="flex items-center justify-between text-[9px] text-subtle">
              <span>Reading</span>
              <span className="font-mono">{progress}%</span>
            </div>
            <div className="mt-1 h-1 overflow-hidden rounded-pill bg-surface-2">
              <motion.div
                className="h-full rounded-pill bg-primary"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        </nav>

        <article className="min-w-0 flex-1 p-2.5">
          <p className="truncate text-[13px] font-semibold text-fg">{current?.label}</p>
          <p className="mt-0.5 text-[10px] text-subtle">
            {current?.count} pages · about {current?.minutes} min
          </p>
          <div className="mt-2 space-y-1">
            <div className="h-1.5 w-2/3 rounded-pill bg-line" aria-hidden />
            <div className="h-1.5 w-full rounded-pill bg-line" aria-hidden />
            <div className="h-1.5 w-5/6 rounded-pill bg-line" aria-hidden />
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <Button size="xs" variant="soft">
              Read guide
              <ArrowRight className="size-3.5" aria-hidden />
            </Button>
            <span className="font-mono text-[9px] text-subtle">
              {position + 1} / {ARTICLE_CATEGORIES.length}
            </span>
          </div>
        </article>
      </div>
    </div>
  )
}

function Nav2ResizableSplit() {
  const [ratio, setRatio] = useState(42)
  const [dragging, setDragging] = useState(false)
  const frameRef = useRef<HTMLDivElement>(null)

  const apply = useCallback((clientX: number) => {
    const node = frameRef.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    if (rect.width === 0) return
    const next = ((clientX - rect.left) / rect.width) * 100
    setRatio(Math.min(74, Math.max(24, Math.round(next))))
  }, [])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (!dragging) return
    apply(event.clientX)
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    setDragging(false)
  }

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setRatio((value) => Math.max(24, value - 4))
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      setRatio((value) => Math.min(74, value + 4))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setRatio(24)
    } else if (event.key === 'End') {
      event.preventDefault()
      setRatio(74)
    }
  }

  return (
    <div className={STAGE}>
      <div
        ref={frameRef}
        className="flex h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm"
      >
        <nav
          aria-label="Resizable navigation"
          className="flex shrink-0 flex-col gap-0.5 border-r border-line bg-bg-alt p-1.5"
          style={{ width: `${ratio}%` }}
        >
          {['Overview', 'Deploys', 'Traffic', 'Domains', 'Settings'].map((label, index) => (
            <button
              key={label}
              type="button"
              className={cn(
                'flex h-5 items-center gap-1.5 rounded-sm px-1.5 text-left text-[11px] transition-colors',
                index === 1
                  ? 'bg-primary-soft font-medium text-primary'
                  : 'text-muted hover:bg-surface-2 hover:text-fg',
              )}
            >
              <List className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize navigation"
          aria-valuenow={ratio}
          aria-valuemin={24}
          aria-valuemax={74}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          className={cn(
            'group relative w-1.5 shrink-0 cursor-col-resize touch-none select-none outline-none',
            'focus-visible:ring-2 focus-visible:ring-ring/60',
          )}
        >
          <span
            className={cn(
              'absolute inset-y-0 left-1/2 w-px -translate-x-1/2 transition-colors duration-200',
              dragging ? 'bg-primary' : 'bg-line group-hover:bg-line-strong',
            )}
            aria-hidden
          />
          <span
            className={cn(
              'absolute top-1/2 left-1/2 grid size-3 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-sm border transition-colors',
              dragging
                ? 'border-primary bg-primary text-primary-fg'
                : 'border-line bg-surface text-subtle group-hover:text-fg',
            )}
            aria-hidden
          >
            <GripVertical className="size-2.5" />
          </span>
        </div>

        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[13px] font-semibold text-fg">Deploys</p>
            <Badge tone="primary" size="sm" className="ml-auto font-mono">
              {ratio}%
            </Badge>
          </div>
          <p className="mt-0.5 text-[10px] leading-snug text-subtle">
            Drag the divider or focus it and use the arrow keys; Home and End jump to the clamps.
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            <Button size="xs" variant="secondary">
              <Rows2 className="size-3.5" aria-hidden />
              6 rows
            </Button>
            <Button size="xs" variant="ghost">
              <Columns3 className="size-3.5" aria-hidden />
              Columns
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Nav2StickySubheader() {
  const [stuck, setStuck] = useState(false)
  const scrollerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = scrollerRef.current
    if (!node) return
    const update = (): void => setStuck(node.scrollTop > 6)
    update()
    node.addEventListener('scroll', update, { passive: true })
    return () => node.removeEventListener('scroll', update)
  }, [])

  const SUB_ITEMS = ['Overview', 'Requests', 'Latency', 'Errors']

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <nav
          aria-label="Project navigation"
          className="flex w-[7.5rem] shrink-0 flex-col gap-0.5 border-r border-line bg-bg-alt p-1.5"
        >
          <span className="flex items-center gap-1 px-1 text-[10px] font-medium tracking-wide text-subtle uppercase">
            <FolderTree className="size-3" aria-hidden />
            Edge
          </span>
          {['Overview', 'Analytics', 'Logs', 'Settings'].map((label, index) => (
            <button
              key={label}
              type="button"
              className={cn(
                'flex h-5 items-center gap-1.5 rounded-sm px-1.5 text-left text-[11px] transition-colors',
                index === 0
                  ? 'bg-primary-soft font-medium text-primary'
                  : 'text-muted hover:bg-surface-2 hover:text-fg',
              )}
            >
              <span className="truncate">{label}</span>
            </button>
          ))}
          <span className="mt-auto px-1 text-[9px] text-subtle">Scroll the panel →</span>
        </nav>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative z-10 shrink-0 bg-surface">
            <div
              className={cn(
                'sticky top-0 flex items-center gap-2 px-2 py-1.5 transition-[box-shadow,border-color] duration-300',
                stuck ? 'border-b border-line shadow-sm' : 'border-b border-transparent',
              )}
            >
              <p className="truncate text-[11px] font-semibold text-fg">web-edge</p>
              <span className="rounded-pill bg-success/15 px-1 text-[9px] text-success">live</span>
              <span className="ml-auto font-mono text-[9px] text-subtle">
                {stuck ? 'pinned' : 'scrolled 0px'}
              </span>
            </div>
            <div className="atlas-scroll-x no-scrollbar flex items-center gap-1 px-2 pb-1.5">
              {SUB_ITEMS.map((item, index) => (
                <button
                  key={item}
                  type="button"
                  className={cn(
                    'shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] transition-colors',
                    index === 0 ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg',
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={scrollerRef}
            className="min-h-0 flex-1 overflow-y-auto border-t border-line bg-bg-alt p-2"
          >
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <section key={index}>
                  <h3 className="truncate text-[11px] font-semibold text-fg">
                    Section {index + 1}
                  </h3>
                  <p className="mt-0.5 text-[10px] leading-snug text-muted">
                    Edge requests are sampled at one percent and rolled up per region before the
                    sub-header condenses.
                  </p>
                </section>
              ))}
            </div>
            <div className="h-3" />
          </div>
        </div>
      </div>
    </div>
  )
}

const SORTS = [
  { id: 'recent', label: 'Last updated' },
  { id: 'name', label: 'Name A–Z' },
  { id: 'size', label: 'Largest first' },
]

function Nav2ToolbarViewSort() {
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [sort, setSort] = useState('recent')

  const items = useMemo(() => {
    const rows = [
      { id: 'a', name: 'api-gateway', kind: 'service', size: '12.4k' },
      { id: 'b', name: 'web-edge', kind: 'service', size: '48.1k' },
      { id: 'c', name: 'image-cdn', kind: 'bucket', size: '1.2m' },
      { id: 'd', name: 'worker-pool', kind: 'worker', size: '8.7k' },
    ]
    if (sort === 'name') return [...rows].sort((x, y) => x.name.localeCompare(y.name))
    if (sort === 'size') return [...rows].sort((x, y) => y.size.localeCompare(x.size))
    return rows
  }, [sort])

  const sortLabel = SORTS.find((item) => item.id === sort)?.label

  return (
    <div className={STAGE}>
      <div className={FRAME}>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Segmented
            value={view}
            onChange={setView}
            size="sm"
            options={[
              { value: 'grid', label: <LayoutGrid className="size-3.5" aria-hidden /> },
              { value: 'list', label: <List className="size-3.5" aria-hidden /> },
            ]}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="xs" variant="secondary">
                <ArrowDownUp className="size-3.5" aria-hidden />
                <span className="max-w-20 truncate">{sortLabel}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              {SORTS.map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  onSelect={() => setSort(item.id)}
                  className="justify-between"
                >
                  {item.label}
                  {item.id === sort ? <Check className="size-3.5 text-primary" aria-hidden /> : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="xs" variant="ghost">
            <ListFilter className="size-3.5" aria-hidden />
            Filter
          </Button>
          <span className="ml-auto font-mono text-[9px] text-subtle">{items.length} items</span>
        </div>

        <div
          className={cn(
            'min-w-0 flex-1 p-2',
            view === 'grid' ? 'grid grid-cols-2 gap-1.5 sm:grid-cols-4' : 'flex flex-col gap-1',
          )}
        >
          {items.map((item) => (
            <div
              key={item.id}
              className={cn(
                'rounded-md border border-line bg-bg-alt',
                view === 'grid' ? 'px-1.5 py-1.5' : 'flex items-center gap-1.5 px-1.5 py-1',
              )}
            >
              <div className="flex items-center gap-1">
                <Folder className="size-3 shrink-0 text-accent" aria-hidden />
                <span className="truncate font-mono text-[10px] text-fg">{item.name}</span>
              </div>
              <p className="mt-0.5 truncate text-[9px] text-subtle">
                {item.kind} · {item.size}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const SHORTCUT_COMMANDS = [
  { id: 'new', label: 'New project', icon: Rocket, keys: ['N'] },
  { id: 'invite', label: 'Invite teammate', icon: Mail, keys: ['⇧', 'I'] },
  { id: 'search', label: 'Search everything', icon: Search, keys: ['K'] },
  { id: 'docs', label: 'Open documentation', icon: BookOpen, keys: ['?'] },
]

function Nav2CommandTrigger() {
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(0)
  const [ran, setRan] = useState<string | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const modifier = useMemo(() => {
    if (typeof navigator === 'undefined') return 'Ctrl'
    return /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl'
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() !== 'k') return
      if (!event.metaKey && !event.ctrlKey) return
      event.preventDefault()
      setOpen((value) => !value)
      setCursor(0)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const run = (label: string): void => {
    setRan(label)
    setOpen(false)
    triggerRef.current?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setCursor((value) => Math.min(SHORTCUT_COMMANDS.length - 1, value + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setCursor((value) => Math.max(0, value - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const target = SHORTCUT_COMMANDS[cursor]
      if (target) run(target.label)
    }
  }

  return (
    <div className={STAGE}>
      <div className={FRAME}>
        <div className="flex shrink-0 items-center gap-2 border-b border-line bg-bg-alt px-2 py-1.5">
          <Command className="size-3.5 shrink-0 text-primary" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Commands</p>
          <span className="ml-auto flex shrink-0 items-center gap-0.5">
            <Kbd>{modifier}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </div>

        <div className="shrink-0 p-2">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => {
              setOpen((value) => !value)
              setCursor(0)
            }}
            aria-expanded={open}
            aria-haspopup="listbox"
            className="flex h-7 w-full items-center gap-1.5 rounded-md border border-line bg-surface px-2 text-left text-[11px] text-subtle shadow-xs transition-colors hover:border-line-strong hover:text-muted"
          >
            <Search className="size-3 shrink-0" aria-hidden />
            <span className="truncate">Run a command…</span>
            <span className="ml-auto flex shrink-0 items-center gap-0.5">
              <Kbd>{modifier}</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>
        </div>

        <div className="min-w-0 flex-1 px-2 pb-2">
          {open ? (
            <div
              role="listbox"
              tabIndex={0}
              onKeyDown={onKeyDown}
              aria-label="Command list"
              className="rounded-md border border-line bg-bg-alt p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              {SHORTCUT_COMMANDS.map((command, index) => {
                const Icon = command.icon
                return (
                  <button
                    key={command.id}
                    type="button"
                    role="option"
                    aria-selected={index === cursor}
                    onClick={() => run(command.label)}
                    className={cn(
                      'flex h-6 w-full items-center gap-1.5 rounded-sm px-1.5 text-left text-[11px] transition-colors',
                      index === cursor
                        ? 'bg-surface-2 text-fg'
                        : 'text-muted hover:bg-surface-2/60',
                    )}
                  >
                    <Icon className="size-3 shrink-0 text-subtle" aria-hidden />
                    <span className="truncate">{command.label}</span>
                    <span className="ml-auto flex shrink-0 items-center gap-0.5">
                      {command.keys.map((key) => (
                        <Kbd key={key}>{key}</Kbd>
                      ))}
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="mt-1 text-[10px] leading-snug text-subtle">
              The hint reflects the detected platform and the shortcut works globally while this
              card is mounted.
            </p>
          )}
          <div className="mt-2 flex items-center gap-1.5">
            <CornerDownLeft className="size-3 shrink-0 text-subtle" aria-hidden />
            <span className="truncate text-[10px] text-subtle">
              {ran ? `Ran “${ran}”` : 'Enter runs the highlighted command'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'nav2-mega-menu',
    name: { zh: '巨幕菜单面板', en: 'Mega Menu With Panels' },
    description: {
      zh: '顶层分组展开多列面板并用 Esc 关闭',
      en: 'Top-level groups open multi-column panels that close on Escape',
    },
    category: 'navigation',
    tags: ['mega-menu', 'panels', 'escape'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: Nav2MegaMenu,
  },
  {
    id: 'nav2-sidebar-search-favourites',
    name: { zh: '搜索与收藏侧栏', en: 'Sidebar With Search And Favourites' },
    description: {
      zh: '搜索框实时过滤分组，星星按钮把条目钉到收藏区',
      en: 'A search field filters groups live while star buttons pin items to favourites',
    },
    category: 'navigation',
    tags: ['sidebar', 'search', 'favourites'],
    engines: ['css'],
    deps: [],
    demo: Nav2SidebarSearch,
  },
  {
    id: 'nav2-sidebar-icon-rail',
    name: { zh: '图标收起侧栏', en: 'Sidebar Icon-Only Collapse' },
    description: {
      zh: '宽度过渡收成图标栏，标签转入无障碍名称与提示',
      en: 'A width transition collapses the rail to icons, moving labels into accessible names',
    },
    category: 'navigation',
    tags: ['sidebar', 'collapse', 'tooltips'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-tooltip'],
    demo: Nav2SidebarIconRail,
  },
  {
    id: 'nav2-topbar-breadcrumbs',
    name: { zh: '顶栏与面包屑操作', en: 'Top Bar With Breadcrumbs And Actions' },
    description: {
      zh: '面包屑前缀随跳转更新，右侧聚拢通知与账号操作',
      en: 'Clicking a crumb rewrites the path prefix while actions cluster on the right',
    },
    category: 'navigation',
    tags: ['top-bar', 'breadcrumb', 'actions'],
    engines: ['css'],
    deps: [],
    demo: Nav2TopbarBreadcrumbs,
  },
  {
    id: 'nav2-tree-navigation',
    name: { zh: '树形导航展开收起', en: 'Tree Navigation Expand Collapse' },
    description: {
      zh: '递归分支各自保存展开状态，选择项由上层统一持有',
      en: 'Recursive branches keep independent open state while the selection lives above',
    },
    category: 'navigation',
    tags: ['tree', 'recursive', 'indent'],
    engines: ['css'],
    deps: [],
    demo: Nav2TreeNavigation,
  },
  {
    id: 'nav2-stepper-vertical',
    name: { zh: '垂直步骤导航', en: 'Vertical Stepper Navigation' },
    description: {
      zh: '竖向步骤轨用连接线区分完成、当前与未开始状态',
      en: 'A vertical step rail separates completed, current and pending steps with a connector',
    },
    category: 'navigation',
    tags: ['stepper', 'vertical', 'wizard'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: Nav2VerticalStepper,
  },
  {
    id: 'nav2-tabbar-status-dots',
    name: { zh: '状态点标签栏', en: 'Tab Bar With Status Dots' },
    description: {
      zh: '标签前的小圆点按状态着色，数量与标签同排显示',
      en: 'Dots before each tab carry status colour and counts sit inline with the label',
    },
    category: 'navigation',
    tags: ['tabs', 'status', 'badges'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-tabs'],
    demo: Nav2TabbarStatusDots,
  },
  {
    id: 'nav2-pill-counts',
    name: { zh: '带计数胶囊导航', en: 'Pill Navigation With Counts' },
    description: {
      zh: '胶囊计数随横向滚动保持可读，激活态用共享布局动画',
      en: 'Pill counts stay readable in a horizontal scroller with a shared layout indicator',
    },
    category: 'navigation',
    tags: ['pills', 'counts', 'scroll'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: Nav2PillNavCounts,
  },
  {
    id: 'nav2-locale-switcher',
    name: { zh: '语言与区域切换', en: 'Language And Region Switcher' },
    description: {
      zh: '语言用勾选列表，数据区域收进二级子菜单',
      en: 'Languages use a checked list while the data region moves into a submenu',
    },
    category: 'navigation',
    tags: ['dropdown', 'locale', 'submenu'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dropdown-menu'],
    demo: Nav2LocaleSwitcher,
  },
  {
    id: 'nav2-theme-switcher-row',
    name: { zh: '主题切换行', en: 'Theme Switcher Row' },
    description: {
      zh: '模式、主色与密度三条控件共同决定预览外观',
      en: 'Mode, accent and density controls together drive the live preview swatch',
    },
    category: 'navigation',
    tags: ['theme', 'segmented', 'swatches'],
    engines: ['css'],
    deps: [],
    demo: Nav2ThemeSwitcherRow,
  },
  {
    id: 'nav2-user-menu',
    name: { zh: '用户菜单与退出', en: 'User Menu With Sign Out' },
    description: {
      zh: '菜单头部承载身份，分隔线之下放置破坏性退出项',
      en: 'Identity lives in the menu header and the destructive exit sits below a separator',
    },
    category: 'navigation',
    tags: ['dropdown', 'account', 'destructive'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-dropdown-menu'],
    demo: Nav2UserMenu,
  },
  {
    id: 'nav2-app-switcher',
    name: { zh: '应用切换网格', en: 'App Switcher Grid' },
    description: {
      zh: '九宫格切换应用并支持在浮层内搜索过滤',
      en: 'A nine-tile grid switches apps and filters them from inside the popover',
    },
    category: 'navigation',
    tags: ['popover', 'app-switcher', 'grid'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-popover'],
    demo: Nav2AppSwitcher,
  },
  {
    id: 'nav2-filter-rail',
    name: { zh: '筛选导航栏', en: 'Filter Navigation Rail' },
    description: {
      zh: '左侧筛选栏与右侧结果联动，多选组合即时收敛',
      en: 'A facet rail drives the result pane, and multi-select combinations narrow it live',
    },
    category: 'navigation',
    tags: ['filters', 'rail', 'checkbox'],
    engines: ['css'],
    deps: [],
    demo: Nav2FilterRail,
  },
  {
    id: 'nav2-article-sidebar',
    name: { zh: '文章分类侧栏', en: 'Article Category Sidebar' },
    description: {
      zh: '文档分类栏配阅读进度，正文随分类切换',
      en: 'A documentation category rail pairs with a reading progress that tracks the article',
    },
    category: 'navigation',
    tags: ['sidebar', 'article', 'progress'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: Nav2ArticleCategorySidebar,
  },
  {
    id: 'nav2-resizable-split',
    name: { zh: '可拖拽分栏导航', en: 'Resizable Split Navigation' },
    description: {
      zh: '指针拖拽与方向键共用同一个分隔条状态',
      en: 'Pointer dragging and arrow keys drive the same separator state with clamped bounds',
    },
    category: 'navigation',
    tags: ['split', 'resize', 'separator'],
    engines: ['css'],
    deps: [],
    demo: Nav2ResizableSplit,
  },
  {
    id: 'nav2-sticky-subheader',
    name: { zh: '粘性子导航', en: 'Sticky Sub-Header Navigation' },
    description: {
      zh: '滚动越过阈值后子导航加边框与阴影保持可见',
      en: 'Crossing a scroll threshold gives the sticky sub-header a border and shadow',
    },
    category: 'navigation',
    tags: ['sticky', 'scroll', 'sub-header'],
    engines: ['css'],
    deps: [],
    demo: Nav2StickySubheader,
  },
  {
    id: 'nav2-toolbar-view-sort',
    name: { zh: '视图与排序工具栏', en: 'Toolbar With View Switcher And Sort' },
    description: {
      zh: '视图切换改变密度，排序菜单重排同一批结果',
      en: 'The view switcher changes density while the sort menu reorders the same result set',
    },
    category: 'navigation',
    tags: ['toolbar', 'view-switcher', 'sort'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-dropdown-menu'],
    demo: Nav2ToolbarViewSort,
  },
  {
    id: 'nav2-command-trigger',
    name: { zh: '命令触发按钮', en: 'Command Trigger Button' },
    description: {
      zh: '快捷键提示按平台切换，全局监听驱动命令列表',
      en: 'The shortcut hint switches per platform and a global listener drives the command list',
    },
    category: 'navigation',
    tags: ['command-palette', 'shortcut', 'keyboard'],
    engines: ['radix', 'css'],
    deps: [],
    demo: Nav2CommandTrigger,
  },
]

export default entries