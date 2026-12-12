import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellDot,
  BellOff,
  Check,
  CheckCheck,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  CloudUpload,
  Command,
  CornerDownLeft,
  FileArchive,
  FileImage,
  FileText,
  FolderKanban,
  GitBranch,
  HardDrive,
  Info,
  Key,
  Layers,
  ListFilter,
  LoaderCircle,
  Lock,
  Megaphone,
  MessageSquare,
  Package,
  Paperclip,
  PanelBottomOpen,
  PanelLeftOpen,
  PanelRightOpen,
  PencilLine,
  Plus,
  RefreshCw,
  Rocket,
  RotateCw,
  Rss,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Trash,
  TriangleAlert,
  Upload,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Kbd,
  Progress,
  Separator,
  Spinner,
} from '@/components/ui/primitives'
import { Field, Input, Label, Select, Slider, SwitchField, Textarea } from '@/components/ui/inputs'
import { Steps } from '@/components/ui/data'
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
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/overlays'

const STAGE = 'flex h-full w-full items-center justify-center'

function OverlayDialogAnatomy() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [visibility, setVisibility] = useState('team')
  const [locked, setLocked] = useState(false)
  const [created, setCreated] = useState<string[]>([])
  const nameId = useId()

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col gap-2 overflow-hidden rounded-lg border border-line bg-surface p-2 shadow-sm">
        <div className="min-w-0 flex-1 overflow-hidden rounded-md border border-line bg-bg-alt">
          {[
            { zone: 'Header', hint: 'title · description · close', icon: PencilLine, tone: 'text-primary' },
            { zone: 'Body', hint: 'fields · scroll region', icon: Layers, tone: 'text-accent' },
            { zone: 'Footer', hint: 'secondary · primary action', icon: Check, tone: 'text-success' },
          ].map((row, index) => {
            const Icon = row.icon
            return (
              <div
                key={row.zone}
                className={cn(
                  'flex h-5 items-center gap-1.5 px-2',
                  index < 2 ? 'border-b border-line' : '',
                )}
              >
                <Icon className={cn('size-3 shrink-0', row.tone)} aria-hidden />
                <span className="text-[11px] font-medium text-fg">{row.zone}</span>
                <span className="ml-auto truncate font-mono text-[9px] text-subtle">{row.hint}</span>
              </div>
            )
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="min-w-0 flex-1 truncate text-[10px] text-subtle">
            {created.length === 0
              ? 'Creates a shared collection'
              : `Created ${created[created.length - 1]}`}
          </span>
          <Dialog modal={false} open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="xs" className="shrink-0">
                <Plus className="size-3.5" aria-hidden />
                New collection
              </Button>
            </DialogTrigger>
            <DialogContent>
            <DialogHeader>
              <DialogTitle>New collection</DialogTitle>
              <DialogDescription>
                Collections group related entries so a workspace can share them in one link.
              </DialogDescription>
            </DialogHeader>
            <DialogBody className="flex flex-col gap-3.5">
              <Field label="Collection name" htmlFor={`overlay-dialog-name-${nameId}`}>
                <Input
                  id={`overlay-dialog-name-${nameId}`}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Motion primitives"
                />
              </Field>
              <Field label="Visibility">
                <Select
                  value={visibility}
                  onValueChange={setVisibility}
                  options={[
                    { value: 'private', label: 'Only me' },
                    { value: 'team', label: 'Workspace team' },
                    { value: 'public', label: 'Anyone with the link' },
                  ]}
                />
              </Field>
              <div className="rounded-md border border-line bg-bg-alt px-3">
                <SwitchField
                  label="Lock collection"
                  description="Only editors can add or remove entries"
                  checked={locked}
                  onCheckedChange={setLocked}
                />
              </div>
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button size="sm" variant="ghost">
                  Cancel
                </Button>
              </DialogClose>
              <Button
                size="sm"
                onClick={() => {
                  const label = name.trim() === '' ? 'Untitled collection' : name.trim()
                  setCreated((current) => [...current, label])
                  setName('')
                  setOpen(false)
                }}
              >
                Create collection
              </Button>
            </DialogFooter>
          </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  )
}

function OverlayConfirmAlert() {
  const [deleted, setDeleted] = useState<string[]>([])

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="flex shrink-0 items-center gap-2 border-b border-line px-2.5 py-1.5">
          <TriangleAlert className="size-3.5 shrink-0 text-danger" aria-hidden />
          <span className="text-[13px] font-medium text-fg">Danger zone</span>
          <Badge tone="danger" size="sm" className="ml-auto">
            irreversible
          </Badge>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2 p-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-fg">Delete Easy to Find</p>
            <p className="flex items-center gap-1 truncate text-[10px] text-subtle">
              <HardDrive className="size-3 shrink-0" aria-hidden />
              {deleted.length === 0
                ? 'Removes 1,240 entries and 3 integrations'
                : `${deleted.length} workspace${deleted.length === 1 ? '' : 's'} removed`}
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="xs" variant="danger">
                <Trash className="size-3.5" aria-hidden />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-danger/15 text-danger">
                    <TriangleAlert className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-base font-semibold text-fg">
                      Delete this workspace?
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      All 1,240 entries, 3 integrations and the audit log are removed. This cannot
                      be undone.
                    </p>
                  </div>
                </div>

                <Alert tone="danger" title="Two teammates will lose access immediately">
                  Exports are generated daily, so the most recent backup is 6 hours old.
                </Alert>

                <div className="flex items-center justify-end gap-2">
                  <AlertDialogCancel>Keep workspace</AlertDialogCancel>
                  <AlertDialogAction onClick={() => setDeleted((current) => [...current, 'Easy to Find'])}>
                    Delete workspace
                  </AlertDialogAction>
                </div>
              </div>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  )
}

const SHEET_FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: 'All entries' },
  { id: 'motion', label: 'Motion' },
  { id: 'components', label: 'Components' },
]

function OverlaySideSheet() {
  const [filter, setFilter] = useState('all')
  const [detailed, setDetailed] = useState(true)

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="relative min-h-0 flex-1 bg-bg-alt p-2">
          <div className="space-y-1">
            <span className="block h-1.5 w-2/5 rounded-pill bg-line" />
            <span className="block h-1.5 w-3/4 rounded-pill bg-line/70" />
            <span className="block h-1.5 w-1/2 rounded-pill bg-line/50" />
          </div>
          <span className="absolute inset-y-0 left-0 w-7 border-r border-dashed border-primary/60 bg-primary/10">
            <span className="absolute top-1 left-1 font-mono text-[8px] text-primary">left</span>
          </span>
          <span className="absolute inset-y-0 right-0 w-7 border-l border-dashed border-accent/60 bg-accent/10">
            <span className="absolute top-1 right-1 font-mono text-[8px] text-accent">right</span>
          </span>
        </div>

        <div className="flex shrink-0 gap-1.5 p-2">
          <Sheet modal={false}>
            <SheetTrigger asChild>
              <Button size="xs" variant="secondary" className="flex-1">
                <PanelLeftOpen className="size-3.5" aria-hidden />
                Left
              </Button>
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle className="font-display text-base font-semibold text-fg">
                  Filters
                </SheetTitle>
                <p className="text-[13px] text-muted">
                  Side sheets share the dialog primitive and slide from the inline axis.
                </p>
              </SheetHeader>
              <SheetBody className="flex flex-col gap-3">
                <Label>Category</Label>
                <div className="flex flex-wrap gap-1.5">
                  {SHEET_FILTERS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilter(item.id)}
                      aria-pressed={filter === item.id}
                      className={cn(
                        'rounded-pill border px-2.5 py-1 text-xs transition-colors',
                        filter === item.id
                          ? 'border-transparent bg-primary text-primary-fg'
                          : 'border-line text-muted hover:border-line-strong hover:text-fg',
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <Separator />
                <SwitchField
                  label="Detailed log"
                  description="Include engine and dependency metadata"
                  checked={detailed}
                  onCheckedChange={setDetailed}
                />
              </SheetBody>
              <SheetFooter className="flex justify-end gap-2">
                <SheetClose asChild>
                  <Button size="sm" variant="ghost">
                    Reset
                  </Button>
                </SheetClose>
                <SheetClose asChild>
                  <Button size="sm">Apply filters</Button>
                </SheetClose>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <Sheet modal={false}>
            <SheetTrigger asChild>
              <Button size="xs" variant="secondary" className="flex-1">
                <PanelRightOpen className="size-3.5" aria-hidden />
                Right
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle className="font-display text-base font-semibold text-fg">
                  Entry inspector
                </SheetTitle>
                <p className="text-[13px] text-muted">
                  The same primitive mirrors its content against the opposite inline axis.
                </p>
              </SheetHeader>
              <SheetBody className="flex flex-col gap-2.5">
                <div className="rounded-md border border-line bg-bg-alt p-2.5">
                  <p className="truncate text-[13px] font-medium text-fg">navigation-core</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    16 entries · radix · motion
                  </p>
                </div>
                <div className="rounded-md border border-line bg-bg-alt p-2.5">
                  <p className="truncate text-[13px] font-medium text-fg">overlay-core</p>
                  <p className="mt-0.5 text-[11px] text-muted">16 entries · radix</p>
                </div>
              </SheetBody>
              <SheetFooter>
                <Button size="sm" block>
                  Open full inspector
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </div>
  )
}

function OverlayBottomSheet() {
  const [sheet, setSheet] = useState<'grid' | 'list'>('grid')

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] items-center justify-center">
        <div className="relative h-full w-[8.5rem] overflow-hidden rounded-lg border border-line bg-bg-alt shadow-md">
          <div className="space-y-1 p-2">
            <span className="block h-1.5 w-1/2 rounded-pill bg-line" />
            <span className="block h-1.5 w-3/4 rounded-pill bg-line/70" />
          </div>
          <div className="absolute inset-x-0 bottom-0 rounded-t-xl border-t border-line bg-surface/90 p-1.5 backdrop-blur-md">
            <span className="mx-auto mb-1 block h-0.5 w-8 rounded-pill bg-line-strong" aria-hidden />
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[10px] font-medium text-fg">Browse library</span>
              <Sheet modal={false}>
                <SheetTrigger asChild>
                  <Button size="xs" className="ml-auto">
                    <PanelBottomOpen className="size-3.5" aria-hidden />
                    Open
                  </Button>
                </SheetTrigger>
                <SheetContent side="bottom" className="rounded-t-xl">
                  <SheetHeader>
                    <div className="mx-auto -mt-4 mb-1 h-1 w-10 rounded-pill bg-line-strong" aria-hidden />
                    <SheetTitle className="font-display text-base font-semibold text-fg">
                      Sort entries
                    </SheetTitle>
                    <p className="text-[13px] text-muted">
                      Bottom sheets reserve the thumb reach on mobile viewports.
                    </p>
                  </SheetHeader>
                  <SheetBody className="flex flex-col gap-3">
                    <div className="flex items-center gap-1.5">
                      {(['grid', 'list'] as const).map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setSheet(value)}
                          aria-pressed={sheet === value}
                          className={cn(
                            'flex-1 rounded-md border px-2 py-1.5 text-xs capitalize transition-colors',
                            sheet === value
                              ? 'border-primary/50 bg-primary-soft text-primary'
                              : 'border-line text-muted hover:border-line-strong hover:text-fg',
                          )}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                    <div className="rounded-md border border-line bg-bg-alt p-2.5">
                      <p className="text-[13px] font-medium text-fg">Sort by</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {sheet === 'grid' ? 'Grouped by category' : 'Flat alphabetical order'}
                      </p>
                    </div>
                  </SheetBody>
                  <SheetFooter className="flex justify-end gap-2">
                    <SheetClose asChild>
                      <Button size="sm" variant="ghost">
                        Cancel
                      </Button>
                    </SheetClose>
                    <SheetClose asChild>
                      <Button size="sm">Apply</Button>
                    </SheetClose>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function OverlayPopoverForm() {
  const [open, setOpen] = useState(false)
  const [branch, setBranch] = useState('main')
  const [width, setWidth] = useState([640])
  const [autofit, setAutofit] = useState(true)
  const branchId = useId()
  const widthId = useId()

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="flex min-h-0 flex-1 items-center gap-2 p-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
            <Wrench className="size-3.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-fg">Build settings</p>
            <p className="truncate text-[10px] text-subtle">main · 640px · autofit</p>
          </div>
          <Popover
            open={open}
            onOpenChange={(next) => {
              setOpen(next)
              if (!next) setBranch('main')
            }}
          >
            <PopoverTrigger asChild>
              <Button size="xs" variant="secondary" className="ml-auto shrink-0">
                Configure
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64">
              <div className="flex flex-col gap-3">
                <div>
                  <p className="font-display text-[13px] font-semibold text-fg">Configure</p>
                  <p className="text-[11px] text-muted">Popovers close on outside press and escape.</p>
                </div>
                <Field label="Branch" htmlFor={`overlay-popover-branch-${branchId}`}>
                  <Select
                    value={branch}
                    onValueChange={setBranch}
                    options={[
                      { value: 'main', label: 'main' },
                      { value: 'preview', label: 'preview/shell' },
                      { value: 'release', label: 'release/2.4' },
                    ]}
                  />
                </Field>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={widthId}>Frame width — {width[0]}px</Label>
                  <Slider
                    id={widthId}
                    value={width}
                    onValueChange={setWidth}
                    min={320}
                    max={1280}
                    step={20}
                  />
                </div>
                <div className="rounded-md border border-line bg-surface-2/60 px-2.5">
                  <SwitchField
                    label="Autofit height"
                    description="Match the content instead of scrolling"
                    checked={autofit}
                    onCheckedChange={setAutofit}
                  />
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <Button size="xs" variant="ghost" onClick={() => setOpen(false)}>
                    Reset
                  </Button>
                  <Button size="xs" onClick={() => setOpen(false)}>
                    <Check className="size-3.5" aria-hidden />
                    Apply
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex shrink-0 items-center gap-2 border-t border-line bg-bg-alt px-2.5 py-1.5">
          <GitBranch className="size-3 shrink-0 text-subtle" aria-hidden />
          <span className="truncate font-mono text-[10px] text-subtle">
            {branch} · {width[0]}px · {autofit ? 'autofit' : 'scroll'}
          </span>
          <Badge tone="primary" size="sm" className="ml-auto shrink-0">
            live
          </Badge>
        </div>
      </div>
    </div>
  )
}

const HOVER_TEAM = [
  { name: 'Mara Reinholt', role: 'Motion lead', initials: 'MR', skill: 'ScrollTrigger' },
  { name: 'Ilan Sørensen', role: 'Design systems', initials: 'IS', skill: 'Radix' },
]

function OverlayHoverCard() {
  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="shrink-0 border-b border-line px-2.5 py-1">
          <p className="text-[10px] font-medium tracking-[0.12em] text-subtle uppercase">
            Contributors
          </p>
        </div>

        <ul className="min-h-0 flex-1 overflow-y-auto">
          {HOVER_TEAM.map((person) => (
            <li key={person.name}>
              <HoverCard>
                <HoverCardTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left transition-colors duration-200 hover:bg-surface-2"
                  >
                    <Avatar fallback={person.initials} size={26} />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-fg">
                        {person.name}
                      </span>
                      <span className="block truncate text-[10px] text-subtle">{person.role}</span>
                    </span>
                    <span className="ml-auto shrink-0 rounded-pill border border-line px-1.5 py-0.5 font-mono text-[9px] text-subtle">
                      {person.skill}
                    </span>
                  </button>
                </HoverCardTrigger>
                <HoverCardContent className="w-64">
                  <div className="flex items-start gap-2.5">
                    <Avatar fallback={person.initials} size={38} ring />
                    <div className="min-w-0">
                      <p className="truncate font-display text-[13px] font-semibold text-fg">
                        {person.name}
                      </p>
                      <p className="truncate text-[11px] text-muted">{person.role}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-muted">
                    Ships scroll choreography, focus traps and the timing scale. Hover cards open on
                    intent so they never steal a click.
                  </p>
                  <div className="mt-2.5 flex items-center gap-3">
                    {[
                      { value: '412', label: 'entries' },
                      { value: '28', label: 'demos' },
                      { value: '96%', label: 'adoption' },
                    ].map((stat) => (
                      <div key={stat.label} className="min-w-0">
                        <p className="font-mono text-[13px] leading-none font-medium text-fg">
                          {stat.value}
                        </p>
                        <p className="mt-0.5 text-[9px] tracking-wide text-subtle uppercase">
                          {stat.label}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-1.5">
                    <Button size="xs" className="flex-1">
                      Follow
                    </Button>
                    <Button size="xs" variant="secondary" aria-label="Message">
                      <MessageSquare className="size-3.5" aria-hidden />
                    </Button>
                  </div>
                </HoverCardContent>
              </HoverCard>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex shrink-0 items-center gap-1.5 border-t border-line bg-bg-alt px-2.5 py-1.5">
          <Clock className="size-3 shrink-0 text-subtle" aria-hidden />
          <span className="truncate text-[10px] text-subtle">Opens on hover intent, not on click</span>
        </div>
      </div>
    </div>
  )
}

function OverlayTooltipVariants() {
  const variants = [
    {
      key: 'default',
      label: 'Instant',
      hint: 'delayDuration 120ms',
      delay: 120,
      arrow: false,
      icon: Zap,
    },
    {
      key: 'delayed',
      label: 'Delayed',
      hint: 'delayDuration 700ms',
      delay: 700,
      arrow: false,
      icon: Clock,
    },
    {
      key: 'arrow',
      label: 'Arrow',
      hint: 'anchored pointer',
      delay: 120,
      arrow: true,
      icon: Target,
    },
  ]

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col items-center justify-center gap-3 overflow-hidden rounded-lg border border-line bg-surface p-2.5 shadow-sm">
        <div className="flex items-center gap-2">
          {variants.map((variant) => {
            const Icon = variant.icon
            return (
              <Tooltip key={variant.key} delayDuration={variant.delay}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="grid size-9 place-items-center rounded-md border border-line bg-bg-alt text-muted transition-colors hover:border-line-strong hover:text-fg"
                  >
                    <Icon className="size-4" aria-hidden />
                    <span className="sr-only">{variant.label}</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  className={cn(variant.arrow && 'relative overflow-visible')}
                >
                  {variant.arrow ? (
                    <svg
                      viewBox="0 0 10 5"
                      aria-hidden
                      className="absolute -bottom-1 left-1/2 size-2.5 -translate-x-1/2 rotate-180 fill-elevated"
                    >
                      <path d="M0 0h10L5 5z" />
                    </svg>
                  ) : null}
                  {variant.label}
                </TooltipContent>
              </Tooltip>
            )
          })}
        </div>

        <div className="grid w-full grid-cols-3 gap-1 text-center">
          {variants.map((variant) => (
            <div key={variant.key} className="min-w-0 rounded-sm border border-line bg-bg-alt px-1 py-1">
              <p className="truncate text-[10px] font-medium text-fg">{variant.label}</p>
              <p className="truncate font-mono text-[8px] text-subtle">{variant.hint}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function OverlayContextMenu() {
  const [lastAction, setLastAction] = useState<string | null>(null)

  const cards = [
    { name: 'entrance-core', tone: 'bg-primary/15 text-primary' },
    { name: 'navigation-core', tone: 'bg-accent/15 text-accent' },
    { name: 'overlay-core', tone: 'bg-surface-2 text-muted' },
    { name: 'recipes-core', tone: 'bg-surface-2 text-muted' },
    { name: 'data-core', tone: 'bg-surface-2 text-muted' },
    { name: 'form-core', tone: 'bg-surface-2 text-muted' },
  ]

  return (
    <div className={STAGE}>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div className="relative h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-bg-alt p-2 shadow-sm">
            <div className="grid grid-cols-3 gap-1.5">
              {cards.map((card) => (
                <div
                  key={card.name}
                  className="flex min-w-0 flex-col gap-1 rounded-md border border-line bg-surface p-1.5"
                >
                  <span className={cn('h-1.5 w-1.5 rounded-sm', card.tone)} aria-hidden />
                  <span className="truncate font-mono text-[9px] text-subtle">{card.name}</span>
                </div>
              ))}
            </div>
            <span className="absolute inset-x-2 bottom-2 flex items-center justify-center gap-1.5 rounded-md border border-dashed border-line-strong bg-bg/70 px-2 py-1 text-[10px] text-muted backdrop-blur-sm">
              <Command className="size-3 shrink-0" aria-hidden />
              {lastAction ?? 'Right-click anywhere in this panel'}
            </span>
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent className="min-w-[13rem]">
          <ContextMenuItem onSelect={() => setLastAction('Opened entry')}>
            <FolderKanban className="size-3.5" aria-hidden />
            Open entry
            <Kbd className="ml-auto">↵</Kbd>
          </ContextMenuItem>
          <ContextMenuItem onSelect={() => setLastAction('Duplicated entry')}>
            <Package className="size-3.5" aria-hidden />
            Duplicate
            <Kbd className="ml-auto">⌘D</Kbd>
          </ContextMenuItem>
          <ContextMenuItem onSelect={() => setLastAction('Copied path')}>
            <Paperclip className="size-3.5" aria-hidden />
            Copy source path
          </ContextMenuItem>
          <ContextMenuItem onSelect={() => setLastAction('Exported demo')}>
            <Upload className="size-3.5" aria-hidden />
            Export as PNG
          </ContextMenuItem>
          <ContextMenuItem onSelect={() => setLastAction('Moved to trash')}>
            <Trash className="size-3.5" aria-hidden />
            Move to trash
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </div>
  )
}

type ToastTone = 'info' | 'success' | 'warning' | 'danger'

const TOAST_TONES: Record<ToastTone, { icon: typeof Info; accent: string; text: string }> = {
  info: { icon: Info, accent: 'bg-info', text: 'text-info' },
  success: { icon: CircleCheck, accent: 'bg-success', text: 'text-success' },
  warning: { icon: TriangleAlert, accent: 'bg-warning', text: 'text-warning' },
  danger: { icon: CircleX, accent: 'bg-danger', text: 'text-danger' },
}

const TOAST_COPY: Record<ToastTone, { title: string; description: string }> = {
  info: { title: 'Deployment queued', description: 'build #2481 is waiting for a runner' },
  success: { title: 'Entry published', description: 'navigation-core is live on the workspace' },
  warning: { title: 'Bundle grew 42 kB', description: 'gsap payload is above the 380 kB budget' },
  danger: { title: 'Focus trap conflict', description: 'a modal dialog opened inside another overlay' },
}

interface ToastItem {
  id: number
  tone: ToastTone
  title: string
  description: string
}

const TOAST_LIFETIME = 4.2

function OverlayToastStack() {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)
  const timers = useRef(new Map<number, number>())

  const dismiss = useCallback((id: number) => {
    const handle = timers.current.get(id)
    if (handle !== undefined) {
      window.clearTimeout(handle)
      timers.current.delete(id)
    }
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const push = useCallback((tone: ToastTone) => {
    const id = nextId.current
    nextId.current += 1
    const copy = TOAST_COPY[tone]
    setToasts((current) => [...current, { id, tone, ...copy }].slice(-2))
    const handle = window.setTimeout(() => {
      timers.current.delete(id)
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, TOAST_LIFETIME * 1000)
    timers.current.set(id, handle)
  }, [])

  useEffect(() => {
    const store = timers.current
    return () => {
      store.forEach((handle) => window.clearTimeout(handle))
      store.clear()
    }
  }, [])

  return (
    <div className={STAGE}>
      <div className="relative h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-bg-alt shadow-sm">
        <div className="space-y-1 p-2">
          <span className="block h-1.5 w-2/5 rounded-pill bg-line" />
          <span className="block h-1.5 w-3/4 rounded-pill bg-line/70" />
        </div>

        <ul className="absolute inset-x-2 top-2 flex flex-col gap-1.5">
          <AnimatePresence initial={false}>
            {toasts.map((toast) => {
              const tone = TOAST_TONES[toast.tone]
              const Icon = tone.icon
              return (
                <motion.li
                  key={toast.id}
                  layout
                  initial={{ opacity: 0, x: 28, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 28, scale: 0.96 }}
                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden rounded-md border border-line bg-elevated shadow-lg"
                >
                  <div className="flex items-start gap-2 p-2">
                    <span
                      className={cn(
                        'mt-0.5 grid size-5 shrink-0 place-items-center rounded-sm bg-surface-2',
                        tone.text,
                      )}
                    >
                      <Icon className="size-3" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-medium text-fg">
                        {toast.title}
                      </span>
                      <span className="block truncate text-[10px] text-subtle">
                        {toast.description}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => dismiss(toast.id)}
                      aria-label="Dismiss notification"
                      className="shrink-0 rounded-xs p-0.5 text-subtle transition-colors hover:text-fg"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  </div>
                  <motion.span
                    className={cn('block h-0.5 origin-left', tone.accent)}
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: TOAST_LIFETIME, ease: 'linear' }}
                  />
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>

        <div className="absolute inset-x-2 bottom-2 flex items-center gap-1.5">
          <Button size="xs" variant="soft" onClick={() => push('success')}>
            Success
          </Button>
          <Button size="xs" variant="secondary" onClick={() => push('warning')}>
            Warning
          </Button>
          <Button size="xs" variant="ghost" onClick={() => push('danger')}>
            Danger
          </Button>
          <span className="ml-auto shrink-0 font-mono text-[9px] text-subtle">auto 4.2s</span>
        </div>
      </div>
    </div>
  )
}

const BANNERS = [
  {
    tone: 'info' as const,
    title: 'Read-only replica',
    body: 'Traffic is mirrored from production every 15 minutes.',
  },
  {
    tone: 'success' as const,
    title: 'Deployment healthy',
    body: 'Build #2481 passed all checks in 2m 14s.',
  },
  {
    tone: 'warning' as const,
    title: 'Bundle budget close',
    body: 'The gsap payload is 8 kB from the configured limit.',
  },
  {
    tone: 'danger' as const,
    title: 'Session expiring',
    body: 'Your refresh token expires in 4 minutes.',
  },
]

function OverlayInlineBanner() {
  const [dismissed, setDismissed] = useState<string[]>([])

  return (
    <div className={STAGE}>
      <div className="grid h-[7.25rem] w-full max-w-[20rem] grid-cols-2 gap-1.5 overflow-hidden rounded-lg border border-line bg-surface p-2 shadow-sm">
        {BANNERS.filter((banner) => !dismissed.includes(banner.tone)).map((banner) => (
          <Alert
            key={banner.tone}
            tone={banner.tone}
            title={banner.title}
            className="p-2 text-[11px]"
          >
            <div className="flex items-start gap-1">
              <span className="min-w-0 flex-1 leading-snug">{banner.body}</span>
              <button
                type="button"
                aria-label={`Dismiss ${banner.title}`}
                onClick={() => setDismissed((current) => [...current, banner.tone])}
                className="shrink-0 rounded-xs p-0.5 text-subtle transition-colors hover:text-fg"
              >
                <X className="size-3" aria-hidden />
              </button>
            </div>
          </Alert>
        ))}
        {dismissed.length === BANNERS.length ? (
          <div className="col-span-2 grid place-items-center text-[11px] text-subtle">
            All banners dismissed
          </div>
        ) : null}
      </div>
    </div>
  )
}

function OverlayLoadingOverlay() {
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!busy) return
    const id = window.setInterval(() => {
      setProgress((current) => Math.min(100, current + 4))
    }, 120)
    return () => window.clearInterval(id)
  }, [busy])

  useEffect(() => {
    if (progress < 100) return
    const id = window.setTimeout(() => {
      setBusy(false)
      setProgress(0)
    }, 420)
    return () => window.clearTimeout(id)
  }, [progress])

  return (
    <div className={STAGE}>
      <div className="relative h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="flex items-center gap-1.5 border-b border-line px-2.5 py-1.5">
          <Rocket className="size-3.5 shrink-0 text-primary" aria-hidden />
          <span className="truncate text-[13px] font-medium text-fg">Reindex search</span>
          <span className="ml-auto shrink-0 font-mono text-[9px] text-subtle">
            {busy ? `${progress}%` : 'idle'}
          </span>
        </div>

        <div className="space-y-1.5 p-2.5">
          <span className="block h-2 w-full rounded-pill bg-surface-2" />
          <span className="block h-2 w-4/5 rounded-pill bg-surface-2" />
          <span className="block h-2 w-3/5 rounded-pill bg-surface-2" />
        </div>

        <div className="absolute inset-x-2.5 bottom-2.5">
          <Button
            size="xs"
            className="w-full"
            disabled={busy}
            onClick={() => {
              setProgress(0)
              setBusy(true)
            }}
          >
            {busy ? <LoaderCircle className="animate-[atlas-spin_0.9s_linear_infinite] size-3.5" aria-hidden /> : (
              <RefreshCw className="size-3.5" aria-hidden />
            )}
            {busy ? 'Reindexing…' : 'Run reindex'}
          </Button>
        </div>

        {busy ? (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-bg/78 backdrop-blur-[2px]"
          >
            <Spinner className="size-5" />
            <p className="text-[13px] font-medium text-fg">Rebuilding the entry index</p>
            <p className="text-[11px] text-muted">Keep this tab open until it finishes.</p>
            <Progress value={progress} className="w-40" />
            <Button size="xs" variant="ghost" onClick={() => setBusy(false)}>
              Cancel
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

interface UploadFile {
  id: number
  name: string
  size: string
  progress: number
  state: 'uploading' | 'done'
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function useUploads() {
  const [files, setFiles] = useState<UploadFile[]>([])
  const nextId = useRef(1)
  const pending = files.some((file) => file.state === 'uploading')

  useEffect(() => {
    if (!pending) return
    const id = window.setInterval(() => {
      setFiles((current) =>
        current.map((file) => {
          if (file.state === 'done') return file
          if (file.progress >= 100) return { ...file, progress: 100, state: 'done' as const }
          return { ...file, progress: Math.min(100, file.progress + 11) }
        }),
      )
    }, 150)
    return () => window.clearInterval(id)
  }, [pending])

  const add = useCallback((incoming: File[]) => {
    if (incoming.length === 0) return
    const added: UploadFile[] = incoming.map((file) => {
      const id = nextId.current
      nextId.current += 1
      return {
        id,
        name: file.name,
        size: formatBytes(file.size),
        progress: 0,
        state: 'uploading' as const,
      }
    })
    setFiles((current) => [...current, ...added])
  }, [])

  const remove = useCallback((id: number) => {
    setFiles((current) => current.filter((file) => file.id !== id))
  }, [])

  return { files, add, remove }
}

function DropSurface({
  onFiles,
  label,
  hint,
  className,
}: {
  onFiles: (files: File[]) => void
  label: string
  hint: string
  className?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
      }}
      onDrop={(event) => {
        event.preventDefault()
        onFiles(Array.from(event.dataTransfer.files))
      }}
      className={cn(
        'flex flex-col items-center justify-center gap-1 rounded-md border border-dashed border-line-strong bg-bg-alt/60 text-center transition-colors hover:border-primary/60 hover:bg-primary-soft/30',
        className,
      )}
    >
      <CloudUpload className="size-4 shrink-0 text-primary" aria-hidden />
      <p className="text-[11px] font-medium text-fg">{label}</p>
      <p className="text-[10px] text-subtle">{hint}</p>
      <Button
        size="xs"
        variant="secondary"
        className="mt-0.5"
        onClick={() => inputRef.current?.click()}
      >
        <FolderKanban className="size-3.5" aria-hidden />
        Browse files
      </Button>
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(event) => {
          onFiles(Array.from(event.target.files ?? []))
          event.target.value = ''
        }}
      />
    </div>
  )
}

function FileGlyph({ name }: { name: string }): React.ReactElement {
  const extension = name.split('.').pop()?.toLowerCase() ?? ''
  const Icon = ['png', 'jpg', 'webp', 'gif', 'svg'].includes(extension)
    ? FileImage
    : ['zip', 'gz', 'tar'].includes(extension)
      ? FileArchive
      : FileText
  return <Icon className="size-3" aria-hidden />
}

function FileRow({ file, onRemove }: { file: UploadFile; onRemove: () => void }) {
  return (
    <li className="flex items-center gap-2 rounded-sm border border-line bg-surface px-2 py-1.5">
      <span className="grid size-5 shrink-0 place-items-center rounded-sm bg-surface-2 text-subtle">
        <FileGlyph name={file.name} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11px] font-medium text-fg">{file.name}</span>
        <Progress value={file.progress} className="mt-1 h-1" tone={file.state === 'done' ? 'success' : 'primary'} />
      </span>
      <span
        className={cn(
          'shrink-0 text-[9px] font-medium',
          file.state === 'done' ? 'text-success' : 'text-primary',
        )}
      >
        {file.state === 'done' ? 'done' : `${file.progress}%`}
      </span>
      <span className="shrink-0 font-mono text-[9px] text-subtle">{file.size}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${file.name}`}
        className="shrink-0 rounded-xs p-0.5 text-subtle transition-colors hover:text-danger"
      >
        <X className="size-3" aria-hidden />
      </button>
    </li>
  )
}

function OverlayFileDropDialog() {
  const inline = useUploads()
  const dialog = useUploads()
  const [open, setOpen] = useState(false)

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="flex shrink-0 items-center gap-1.5 px-2.5 pt-2 pb-1.5">
          <Upload className="size-3.5 shrink-0 text-primary" aria-hidden />
          <span className="truncate text-[13px] font-medium text-fg">Assets</span>
          <span className="ml-auto shrink-0 font-mono text-[9px] text-subtle">
            {inline.files.length} queued
          </span>
          <Dialog modal={false} open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="xs" variant="secondary" className="shrink-0">
                Upload dialog
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Upload demo assets</DialogTitle>
                <DialogDescription>
                  Drop files anywhere in the target zone. Progress is simulated locally.
                </DialogDescription>
              </DialogHeader>
              <DialogBody className="flex flex-col gap-3">
                <DropSurface
                  onFiles={dialog.add}
                  label="Drop files here"
                  hint="PNG, MP4, JSON up to 12 MB each"
                  className="h-28"
                />
                {dialog.files.length > 0 ? (
                  <ul className="flex max-h-40 flex-col gap-1 overflow-y-auto">
                    {dialog.files.map((file) => (
                      <FileRow
                        key={file.id}
                        file={file}
                        onRemove={() => dialog.remove(file.id)}
                      />
                    ))}
                  </ul>
                ) : null}
              </DialogBody>
              <DialogFooter>
                <DialogClose asChild>
                  <Button size="sm" variant="ghost">
                    Cancel
                  </Button>
                </DialogClose>
                <Button size="sm" onClick={() => setOpen(false)}>
                  <CloudUpload className="size-4" aria-hidden />
                  Start upload
                  <span className="font-mono text-[11px] opacity-70">
                    {dialog.files.filter((file) => file.state === 'done').length}/
                    {dialog.files.length}
                  </span>
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          <DropSurface
            onFiles={inline.add}
            label="Drop files or browse"
            hint="Local only — nothing is uploaded"
            className="h-[3.75rem]"
          />

          {inline.files.length > 0 ? (
            <ul className="mt-1.5 flex flex-col gap-1 border-t border-line pt-1.5">
              {inline.files.slice(-2).map((file) => (
                <FileRow key={file.id} file={file} onRemove={() => inline.remove(file.id)} />
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  )
}

const WIZARD_STEPS = ['Source', 'Mapping', 'Publish']

const WIZARD_COPY = [
  {
    title: 'Pick a data source',
    body: 'Connect a hosted sheet or upload a CSV. Nothing leaves your browser.',
  },
  {
    title: 'Map the columns',
    body: 'Confirm which column drives the title, body and thumbnail of each entry.',
  },
  {
    title: 'Review and publish',
    body: 'Preview the generated catalogue, then publish it to the workspace.',
  },
]

function OverlayMultistepDialog() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [done, setDone] = useState(false)

  const reset = (): void => {
    setStep(0)
    setDone(false)
  }

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
          <Progress value={((step + (done ? 1 : 0)) / WIZARD_STEPS.length) * 100} />
          <div className="mt-2 rounded-md border border-line bg-bg-alt p-2">
            <p className="flex items-center gap-1.5 truncate text-[13px] font-medium text-fg">
              {done ? (
                <CircleCheck className="size-3.5 shrink-0 text-success" aria-hidden />
              ) : (
                <LoaderCircle className="size-3.5 shrink-0 text-primary" aria-hidden />
              )}
              {done ? 'Catalogue published' : WIZARD_COPY[step].title}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-muted">
              {done ? 'Three collections are now visible to the whole team.' : WIZARD_COPY[step].body}
            </p>
          </div>
        </div>

        <div className="shrink-0 border-t border-line p-2">
          <Dialog
            modal={false}
            open={open}
            onOpenChange={(next) => {
              setOpen(next)
              if (!next) reset()
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm" className="w-full">
                <Rocket className="size-4" aria-hidden />
                Start import wizard
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <div className="mb-1 flex items-center gap-2">
                  <Badge tone="primary" size="sm">
                    Step {Math.min(step + 1, WIZARD_STEPS.length)} of {WIZARD_STEPS.length}
                  </Badge>
                  {done ? <Badge tone="success" size="sm">complete</Badge> : null}
                </div>
                <DialogTitle>{done ? 'Catalogue published' : WIZARD_COPY[step].title}</DialogTitle>
                <DialogDescription>{done ? 'Your entries are now indexed and searchable.' : WIZARD_COPY[step].body}</DialogDescription>
              </DialogHeader>

              <DialogBody className="flex flex-col gap-3">
                <Steps steps={WIZARD_STEPS} current={done ? WIZARD_STEPS.length : step} />
                <Progress value={((step + (done ? 1 : 0)) / WIZARD_STEPS.length) * 100} />

                {done ? (
                  <Alert tone="success" title="Index rebuilt in 2m 14s">
                    1,240 entries are queryable and the old index was retired.
                  </Alert>
                ) : step === 0 ? (
                  <Field label="Source URL">
                    <Input defaultValue="https://example.com/catalogue.csv" />
                  </Field>
                ) : step === 1 ? (
                  <div className="flex flex-col gap-1.5">
                    {[
                      ['title', 'Title'],
                      ['summary', 'Summary'],
                      ['thumb', 'Thumbnail'],
                    ].map(([key, label]) => (
                      <div
                        key={key}
                        className="flex items-center gap-2 rounded-sm border border-line bg-bg-alt px-2 py-1.5"
                      >
                        <span className="font-mono text-[10px] text-primary">{key}</span>
                        <ChevronRight className="size-3 shrink-0 text-subtle" aria-hidden />
                        <span className="truncate text-[11px] text-muted">{label}</span>
                        <Badge tone="success" size="sm" className="ml-auto shrink-0">
                          mapped
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-md border border-line bg-bg-alt p-3 text-center">
                    <p className="flex items-center justify-center gap-1.5 text-[13px] font-medium text-fg">
                      <Sparkles className="size-3.5 shrink-0 text-accent" aria-hidden />
                      1,240 entries ready
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Estimated publish time 40 seconds.
                    </p>
                  </div>
                )}
              </DialogBody>

              <DialogFooter className="justify-between">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={step === 0 || done}
                  onClick={() => setStep((current) => Math.max(0, current - 1))}
                >
                  <ArrowLeft className="size-4" aria-hidden />
                  Back
                </Button>
                {done ? (
                  <DialogClose asChild>
                    <Button size="sm" onClick={reset}>
                      Start over
                    </Button>
                  </DialogClose>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => {
                      if (step === WIZARD_STEPS.length - 1) setDone(true)
                      else setStep((current) => current + 1)
                    }}
                  >
                    {step === WIZARD_STEPS.length - 1 ? 'Publish' : 'Continue'}
                    <ArrowRight className="size-4" aria-hidden />
                  </Button>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  )
}

interface Notice {
  id: string
  icon: typeof Bell
  tone: 'info' | 'success' | 'warning' | 'danger'
  title: string
  body: string
  time: string
}

const NOTICES: Notice[] = [
  {
    id: 'n1',
    icon: ShieldCheck,
    tone: 'success',
    title: 'Two-factor enabled',
    body: 'Your workspace now requires a hardware key for admins.',
    time: '2m',
  },
  {
    id: 'n2',
    icon: Package,
    tone: 'warning',
    title: '3 dependencies outdated',
    body: 'gsap and recharts have patches available.',
    time: '1h',
  },
  {
    id: 'n3',
    icon: Megaphone,
    tone: 'info',
    title: 'Release 2.4 is out',
    body: 'Six new overlay demos and a faster scroll-spy.',
    time: '4h',
  },
  {
    id: 'n4',
    icon: Lock,
    tone: 'danger',
    title: 'New sign-in from Berlin',
    body: 'Chrome on macOS · if this was not you, revoke the session.',
    time: '1d',
  },
  {
    id: 'n5',
    icon: Rss,
    tone: 'info',
    title: 'Weekly digest ready',
    body: 'Your team opened 312 entries this week.',
    time: '2d',
  },
]

const NOTICE_TONES: Record<Notice['tone'], string> = {
  info: 'bg-info/15 text-info',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/15 text-danger',
}

function OverlayNotificationCenter() {
  const [open, setOpen] = useState(false)
  const [read, setRead] = useState<string[]>(['n4'])
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  const visible = NOTICES.filter((notice) => filter === 'all' || !read.includes(notice.id))
  const unread = NOTICES.length - read.length

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="flex shrink-0 items-center gap-2 border-b border-line px-2.5 py-1.5">
          <Bell className="size-3.5 shrink-0 text-primary" aria-hidden />
          <span className="text-[13px] font-medium text-fg">Notifications</span>
          <Badge tone={unread === 0 ? 'success' : 'danger'} size="sm" className="ml-auto font-mono">
            {unread}
          </Badge>
          <Sheet modal={false} open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button size="xs" variant="secondary" className="shrink-0">
                Open centre
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[min(20rem,92vw)]">
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <SheetTitle className="font-display text-base font-semibold text-fg">
                    Notifications
                  </SheetTitle>
                  <Badge tone={unread === 0 ? 'success' : 'danger'} size="sm" className="font-mono">
                    {unread} new
                  </Badge>
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  {(['all', 'unread'] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setFilter(value)}
                      aria-pressed={filter === value}
                      className={cn(
                        'flex items-center gap-1 rounded-pill border px-2 py-0.5 text-[11px] capitalize transition-colors',
                        filter === value
                          ? 'border-primary/40 bg-primary-soft text-primary'
                          : 'border-line text-muted hover:text-fg',
                      )}
                    >
                      <ListFilter className="size-3" aria-hidden />
                      {value}
                    </button>
                  ))}
                  <Button
                    size="xs"
                    variant="ghost"
                    className="ml-auto"
                    onClick={() => setRead(NOTICES.map((notice) => notice.id))}
                  >
                    <CheckCheck className="size-3.5" aria-hidden />
                    Read all
                  </Button>
                </div>
              </SheetHeader>
              <SheetBody className="flex flex-col gap-1.5">
                {visible.length === 0 ? (
                  <div className="flex flex-col items-center gap-1.5 py-10 text-center">
                    <BellOff className="size-5 text-subtle" aria-hidden />
                    <p className="text-[13px] text-muted">Nothing left to read.</p>
                  </div>
                ) : (
                  visible.map((notice) => {
                    const Icon = notice.icon
                    const isRead = read.includes(notice.id)
                    return (
                      <button
                        key={notice.id}
                        type="button"
                        onClick={() => setRead((current) => [...current, notice.id])}
                        className={cn(
                          'flex items-start gap-2 rounded-md border p-2 text-left transition-colors',
                          isRead
                            ? 'border-line bg-bg-alt'
                            : 'border-primary/30 bg-primary-soft/40',
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 grid size-5 shrink-0 place-items-center rounded-sm',
                            NOTICE_TONES[notice.tone],
                          )}
                        >
                          <Icon className="size-3" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1">
                            <span className="truncate text-[12px] font-medium text-fg">
                              {notice.title}
                            </span>
                            {!isRead ? (
                              <span className="size-1.5 shrink-0 rounded-pill bg-primary" aria-hidden />
                            ) : null}
                          </span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                            {notice.body}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[9px] text-subtle">{notice.time}</span>
                      </button>
                    )
                  })
                )}
              </SheetBody>
              <SheetFooter className="flex items-center justify-between">
                <span className="text-[11px] text-subtle">Retained for 30 days</span>
                <SheetClose asChild>
                  <Button size="sm">Done</Button>
                </SheetClose>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>

        <ul className="min-h-0 flex-1 overflow-y-auto">
          {NOTICES.map((notice) => {
            const Icon = notice.icon
            const isRead = read.includes(notice.id)
            return (
              <li
                key={notice.id}
                className={cn(
                  'flex items-center gap-2 border-b border-line px-2.5 py-1.5 last:border-b-0',
                  isRead ? 'opacity-60' : '',
                )}
              >
                <span
                  className={cn(
                    'grid size-5 shrink-0 place-items-center rounded-sm',
                    NOTICE_TONES[notice.tone],
                  )}
                >
                  <Icon className="size-3" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-fg">
                  {notice.title}
                </span>
                <span className="shrink-0 font-mono text-[9px] text-subtle">{notice.time}</span>
              </li>
            )
          })}
        </ul>

        <div className="mt-auto flex shrink-0 items-center gap-1.5 border-t border-line bg-bg-alt px-2.5 py-1.5">
          <BellDot className="size-3 shrink-0 text-primary" aria-hidden />
          <span className="truncate text-[10px] text-subtle">
            Sheets group by day and keep unread state
          </span>
        </div>
      </div>
    </div>
  )
}

const COMMANDS: { id: string; label: string; group: string; icon: typeof Search; shortcut: string }[] = [
  { id: 'c1', label: 'Copy entry id', group: 'Actions', icon: Paperclip, shortcut: '⌘C' },
  { id: 'c2', label: 'Pin to favourites', group: 'Actions', icon: Target, shortcut: 'F' },
  { id: 'c3', label: 'Jump to engine filters', group: 'Navigate', icon: ListFilter, shortcut: 'G E' },
  { id: 'c4', label: 'Open source on GitHub', group: 'Navigate', icon: GitBranch, shortcut: '⌘O' },
  { id: 'c5', label: 'Regenerate preview', group: 'Run', icon: RotateCw, shortcut: 'R' },
  { id: 'c6', label: 'Export token set', group: 'Run', icon: Key, shortcut: '⌘E' },
]

function OverlayCommandMenu() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const [ran, setRan] = useState<string | null>(null)
  const inputId = useId()

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return COMMANDS
    return COMMANDS.filter(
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
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="flex shrink-0 items-center gap-2 border-b border-line px-2.5 py-1.5">
          <Search className="size-3.5 shrink-0 text-subtle" aria-hidden />
          <span className="truncate text-[11px] text-subtle">
            Type to filter {COMMANDS.length} commands
          </span>
          <Badge tone="primary" size="sm" className="ml-auto shrink-0 font-mono">
            ⌘K
          </Badge>
        </div>

        <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
          {COMMANDS.map((command) => {
            const Icon = command.icon
            return (
              <li
                key={command.id}
                className="flex items-center gap-2 px-2.5 py-1.5 transition-colors hover:bg-surface-2"
              >
                <Icon className="size-3.5 shrink-0 text-subtle" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-[12px] text-fg">{command.label}</span>
                <span className="shrink-0 rounded-pill border border-line px-1.5 py-0.5 font-mono text-[9px] text-subtle">
                  {command.shortcut}
                </span>
              </li>
            )
          })}
        </ul>

        <div className="shrink-0 border-t border-line p-2">
          <Dialog modal={false} open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="w-full">
                <Command className="size-4" aria-hidden />
                Open command menu
              </Button>
            </DialogTrigger>
            <DialogContent size="lg" className="gap-0 overflow-hidden p-0" onKeyDown={onKeyDown}>
              <DialogHeader className="border-b border-line p-3 pr-10">
                <DialogTitle className="sr-only">Command menu</DialogTitle>
                <div className="flex items-center gap-2">
                  <Command className="size-4 shrink-0 text-primary" aria-hidden />
                  <input
                    id={`overlay-command-input-${inputId}`}
                    autoFocus
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Filter commands…"
                    className="h-8 w-full min-w-0 bg-transparent text-sm text-fg outline-none placeholder:text-subtle"
                  />
                  <Kbd>Esc</Kbd>
                </div>
              </DialogHeader>

              <div className="max-h-72 overflow-y-auto p-1.5">
                {filtered.length === 0 ? (
                  <div className="flex flex-col items-center gap-1.5 py-8 text-center">
                    <CircleAlert className="size-5 text-subtle" aria-hidden />
                    <p className="text-[13px] text-muted">No command matches “{query}”.</p>
                  </div>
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
                          'flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left transition-colors',
                          index === cursor ? 'bg-surface-2' : 'hover:bg-surface-2/60',
                        )}
                      >
                        <Icon
                          className={cn(
                            'size-3.5 shrink-0',
                            index === cursor ? 'text-primary' : 'text-subtle',
                          )}
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1 truncate text-[13px] text-fg">
                          {command.label}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-subtle">
                          {command.shortcut}
                        </span>
                        {index === cursor ? (
                          <CornerDownLeft className="size-3.5 shrink-0 text-subtle" aria-hidden />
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
                  <Kbd>↵</Kbd>
                </span>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  )
}

const SAVED_COPY =
  'Publish the catalogue to the workspace so every teammate can browse the generated entries.'

function OverlayUnsavedGuard() {
  const [open, setOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [text, setText] = useState(SAVED_COPY)
  const [saved, setSaved] = useState(SAVED_COPY)
  const textId = useId()

  const dirty = text !== saved

  const requestClose = (): void => {
    if (dirty) setConfirmOpen(true)
    else setOpen(false)
  }

  return (
    <div className={STAGE}>
      <div className="flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface p-2 shadow-sm">
        <div className="flex shrink-0 items-center gap-1.5 pb-1.5">
          <PencilLine className="size-3.5 shrink-0 text-subtle" aria-hidden />
          <span className="truncate text-[13px] font-medium text-fg">Release notes</span>
          {dirty ? (
            <Badge tone="warning" size="sm" className="ml-auto shrink-0">
              unsaved
            </Badge>
          ) : (
            <Badge tone="success" size="sm" className="ml-auto shrink-0">
              saved
            </Badge>
          )}
        </div>

        <Textarea
          id={`overlay-guard-preview-${textId}`}
          value={text}
          rows={3}
          onChange={(event) => setText(event.target.value)}
          className="h-12 resize-none text-[11px]"
        />

        <div className="mt-auto flex shrink-0 gap-1.5">
          <Button size="xs" variant="secondary" onClick={() => setText(SAVED_COPY)} disabled={!dirty}>
            <RotateCw className="size-3.5" aria-hidden />
            Reset
          </Button>

          <Dialog
            modal={false}
            open={open}
            onOpenChange={(next) => {
              if (!next) requestClose()
              else setOpen(true)
            }}
          >
            <DialogTrigger asChild>
              <Button size="xs" className="ml-auto">
                <Save className="size-3.5" aria-hidden />
                Open editor
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit release notes</DialogTitle>
                <DialogDescription>
                  Closing this dialog asks before discarding edits.
                </DialogDescription>
              </DialogHeader>
              <DialogBody>
                <Label htmlFor={`overlay-guard-body-${textId}`}>Copy</Label>
                <Textarea
                  id={`overlay-guard-body-${textId}`}
                  value={text}
                  rows={4}
                  onChange={(event) => setText(event.target.value)}
                  className="mt-1.5 text-[13px]"
                />
              </DialogBody>
              <DialogFooter>
                <Button size="sm" variant="ghost" onClick={requestClose}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setSaved(text)
                    setOpen(false)
                  }}
                >
                  <Save className="size-4" aria-hidden />
                  Save changes
                </Button>
              </DialogFooter>

              <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-warning/15 text-warning">
                        <TriangleAlert className="size-4" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-base font-semibold text-fg">
                          Discard unsaved changes?
                        </p>
                        <p className="mt-1 text-sm text-muted">
                          The release notes were edited but never saved. Closing now loses those
                          edits.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <AlertDialogCancel>Keep editing</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          setText(saved)
                          setConfirmOpen(false)
                          setOpen(false)
                        }}
                      >
                        Discard changes
                      </AlertDialogAction>
                    </div>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'overlay-dialog-anatomy',
    name: { zh: '模态框结构', en: 'Modal Dialog Anatomy' },
    description: {
      zh: '按头部、正文、页脚三段拆解模态框的职责',
      en: 'Splits a modal into header, body and footer responsibilities',
    },
    category: 'overlay',
    tags: ['dialog', 'anatomy', 'form'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: OverlayDialogAnatomy,
  },
  {
    id: 'overlay-confirm-alert',
    name: { zh: '确认对话框', en: 'Confirmation Alert Dialog' },
    description: {
      zh: '不可逆操作前用警示层阻断并复述后果',
      en: 'Blocks an irreversible action and restates its consequences',
    },
    category: 'overlay',
    tags: ['alert-dialog', 'destructive', 'confirmation'],
    engines: ['radix'],
    deps: ['@radix-ui/react-alert-dialog'],
    demo: OverlayConfirmAlert,
  },
  {
    id: 'overlay-side-sheet',
    name: { zh: '左右侧滑面板', en: 'Side Sheet Both Edges' },
    description: {
      zh: '同一原语分别从左右内联边滑出',
      en: 'One primitive slides from either inline edge of the viewport',
    },
    category: 'overlay',
    tags: ['sheet', 'left', 'right'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: OverlaySideSheet,
  },
  {
    id: 'overlay-bottom-sheet',
    name: { zh: '底部抽屉', en: 'Bottom Sheet' },
    description: {
      zh: '从底部滑出的面板带拖拽指示条',
      en: 'A panel rising from the bottom edge with a drag affordance',
    },
    category: 'overlay',
    tags: ['sheet', 'mobile', 'thumb-zone'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: OverlayBottomSheet,
  },
  {
    id: 'overlay-popover-form',
    name: { zh: '表单气泡', en: 'Popover With Form' },
    description: {
      zh: '气泡内嵌表单，外部按下与 Esc 都能关闭',
      en: 'A form lives inside a popover that closes on outside press and escape',
    },
    category: 'overlay',
    tags: ['popover', 'form', 'non-blocking'],
    engines: ['radix'],
    deps: ['@radix-ui/react-popover'],
    demo: OverlayPopoverForm,
  },
  {
    id: 'overlay-hover-card',
    name: { zh: '悬停预览卡', en: 'Hover Card Preview' },
    description: {
      zh: '悬停意图触发的富内容预览卡',
      en: 'A rich preview card opened on hover intent rather than on click',
    },
    category: 'overlay',
    tags: ['hover-card', 'preview', 'intent'],
    engines: ['radix'],
    deps: ['@radix-ui/react-hover-card'],
    demo: OverlayHoverCard,
  },
  {
    id: 'overlay-tooltip-variants',
    name: { zh: '气泡提示变体', en: 'Tooltip Variants' },
    description: {
      zh: '即时、延迟与带箭头三种提示时序',
      en: 'Instant, delayed and arrow-anchored variants of the same timing model',
    },
    category: 'overlay',
    tags: ['tooltip', 'delay', 'arrow'],
    engines: ['radix'],
    deps: ['@radix-ui/react-tooltip'],
    demo: OverlayTooltipVariants,
  },
  {
    id: 'overlay-context-menu',
    name: { zh: '右键上下文菜单', en: 'Context Menu On Right Click' },
    description: {
      zh: '右键触发的上下文菜单携带键盘快捷键',
      en: 'A right-click menu that also advertises its keyboard shortcuts',
    },
    category: 'overlay',
    tags: ['context-menu', 'right-click', 'shortcuts'],
    engines: ['radix'],
    deps: ['@radix-ui/react-context-menu'],
    demo: OverlayContextMenu,
  },
  {
    id: 'overlay-toast-stack',
    name: { zh: '通知堆栈', en: 'Toast Stack With Auto Dismiss' },
    description: {
      zh: '堆叠通知带倒计时进度并在卸载时清理定时器',
      en: 'Stacked toasts count down and clear their timers on unmount',
    },
    category: 'overlay',
    tags: ['toast', 'auto-dismiss', 'stack'],
    engines: ['motion'],
    deps: ['motion'],
    demo: OverlayToastStack,
  },
  {
    id: 'overlay-inline-banner',
    name: { zh: '内联提示条', en: 'Inline Banner Alerts' },
    description: {
      zh: '四种语气的内联提示条，可逐条关闭',
      en: 'Four inline tones that can each be dismissed in place',
    },
    category: 'overlay',
    tags: ['alert', 'inline', 'dismissible'],
    engines: ['css'],
    deps: [],
    demo: OverlayInlineBanner,
  },
  {
    id: 'overlay-loading-overlay',
    name: { zh: '全屏加载遮罩', en: 'Full-Screen Loading Overlay' },
    description: {
      zh: '模糊背景加进度条的阻断式加载遮罩',
      en: 'A blocking overlay that blurs the stage and reports progress',
    },
    category: 'overlay',
    tags: ['loading', 'overlay', 'progress'],
    engines: ['css'],
    deps: [],
    demo: OverlayLoadingOverlay,
  },
  {
    id: 'overlay-file-drop-dialog',
    name: { zh: '拖拽上传对话框', en: 'Drag-And-Drop Upload Dialog' },
    description: {
      zh: '拖放区实时排队文件并逐个推进上传进度',
      en: 'A drop target queues files and advances per-file progress',
    },
    category: 'overlay',
    tags: ['dropzone', 'upload', 'progress'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: OverlayFileDropDialog,
  },
  {
    id: 'overlay-multistep-dialog',
    name: { zh: '多步对话框', en: 'Multi-Step Dialog With Progress' },
    description: {
      zh: '步骤条与进度条同步驱动对话框内容',
      en: 'Steps and a progress bar drive the content of one dialog',
    },
    category: 'overlay',
    tags: ['wizard', 'steps', 'progress'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: OverlayMultistepDialog,
  },
  {
    id: 'overlay-notification-center',
    name: { zh: '通知中心面板', en: 'Notification Centre Panel' },
    description: {
      zh: '侧边面板按未读状态筛选并批量已读',
      en: 'A side panel filters on unread state and marks everything read',
    },
    category: 'overlay',
    tags: ['notifications', 'sheet', 'unread'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: OverlayNotificationCenter,
  },
  {
    id: 'overlay-command-menu',
    name: { zh: '命令菜单对话框', en: 'Command Menu Dialog With Filter' },
    description: {
      zh: '过滤框配方向键高亮的命令对话框',
      en: 'A command dialog whose filter box drives arrow-key highlighting',
    },
    category: 'overlay',
    tags: ['command-menu', 'filter', 'keyboard'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: OverlayCommandMenu,
  },
  {
    id: 'overlay-unsaved-guard',
    name: { zh: '未保存守卫', en: 'Unsaved Changes Guard' },
    description: {
      zh: '拦截关闭动作并二次确认是否丢弃修改',
      en: 'Intercepts the close action and asks before discarding edits',
    },
    category: 'overlay',
    tags: ['guard', 'unsaved', 'alert-dialog'],
    engines: ['radix'],
    deps: ['@radix-ui/react-alert-dialog', '@radix-ui/react-dialog'],
    demo: OverlayUnsavedGuard,
  },
]

export default entries
