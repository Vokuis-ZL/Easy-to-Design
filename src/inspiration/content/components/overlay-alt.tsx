import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import * as ContextMenuPrimitive from '@radix-ui/react-context-menu'
import {
  Archive,
  ArrowRight,
  Ban,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleDot,
  CircleX,
  Clipboard,
  Copy,
  CreditCard,
  Cpu,
  Droplet,
  ExternalLink,
  FileText,
  Folder,
  Hourglass,
  Image,
  Keyboard,
  Maximize2,
  MousePointerClick,
  Package,
  Palette,
  Pencil,
  RefreshCw,
  Rocket,
  Scissors,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trash,
  TriangleAlert,
  X,
  Zap,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { useEscapeKey, useInterval } from '@/lib/hooks'
import { Badge, Button, Kbd, Progress, Segmented, Spinner } from '@/components/ui/primitives'
import { Field, Input, Select, Textarea } from '@/components/ui/inputs'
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
  DropdownMenuTrigger,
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
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/overlays'

const STAGE = 'flex h-full w-full items-center justify-center'
const SHELL = 'flex h-[7.25rem] w-full max-w-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm'

const NESTED_STEPS = ['Repository', 'Access', 'Review']

function Overlay2NestedDialogStepper() {
  const [step, setStep] = useState(0)
  const [published, setPublished] = useState<string | null>(null)

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Share2 className="size-3.5 shrink-0 text-primary" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Publish repository</p>
          <Badge tone="primary" size="sm" className="ml-auto">
            {step + 1}/{NESTED_STEPS.length}
          </Badge>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <Steps steps={NESTED_STEPS} current={step} />
          <p className="mt-2.5 text-[10px] leading-snug text-muted">
            {step === 0
              ? 'Pick the repository that should become public.'
              : step === 1
                ? 'Choose who may read the history before it is published.'
                : 'Confirm the settings, the nested dialog verifies once more.'}
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            <Button
              size="xs"
              variant="secondary"
              disabled={step === 0}
              onClick={() => setStep((value) => Math.max(0, value - 1))}
            >
              Back
            </Button>
            {step < NESTED_STEPS.length - 1 ? (
              <Button
                size="xs"
                onClick={() => setStep((value) => Math.min(NESTED_STEPS.length - 1, value + 1))}
              >
                Continue
                <ArrowRight className="size-3.5" aria-hidden />
              </Button>
            ) : (
              <Dialog modal={false}>
                <DialogTrigger asChild>
                  <Button size="xs">Publish…</Button>
                </DialogTrigger>
                <DialogContent size="sm">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 font-display text-base font-semibold text-fg">
                      <CircleAlert className="size-4 text-warning" aria-hidden />
                      Publish as public?
                    </DialogTitle>
                  </DialogHeader>
                  <DialogBody>
                    The nested dialog runs non-modal so the outer stepper keeps focus context.
                  </DialogBody>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button size="sm" variant="outline">
                        Cancel
                      </Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button size="sm" onClick={() => setPublished('atlas-web')}>
                        Publish
                      </Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
          <p className="mt-2 truncate text-[10px] text-subtle">
            {published ? `Published ${published}` : 'Nothing published yet'}
          </p>
        </div>
      </div>
    </div>
  )
}

function Overlay2DrawerForm() {
  const [name, setName] = useState('Edge runtime')
  const [plan, setPlan] = useState('team')
  const [note, setNote] = useState('Roll out to 10% of traffic first.')
  const [saved, setSaved] = useState<string | null>(null)

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Pencil className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Function settings</p>
          <Badge tone={saved ? 'success' : 'warning'} size="sm" className="ml-auto">
            {saved ? 'saved' : 'dirty'}
          </Badge>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <div className="space-y-1.5">
            {[
              { label: 'name', value: name },
              { label: 'plan', value: plan },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-1.5">
                <span className="w-10 shrink-0 font-mono text-[9px] text-subtle">{row.label}</span>
                <span className="truncate text-[10px] text-muted">{row.value}</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5">
              <span className="w-10 shrink-0 font-mono text-[9px] text-subtle">note</span>
              <span className="truncate text-[10px] text-muted">{note}</span>
            </div>
          </div>
          <Sheet modal={false}>
            <SheetTrigger asChild>
              <Button size="xs" variant="secondary" className="mt-2">
                <Pencil className="size-3.5" aria-hidden />
                Edit in drawer
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle className="font-display text-base font-semibold text-fg">
                  Function settings
                </SheetTitle>
                <p className="text-xs text-muted">Changes apply on the next cold start.</p>
              </SheetHeader>
              <SheetBody className="space-y-3">
                <Field label="Function name" htmlFor="drawer-name">
                  <Input
                    id="drawer-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </Field>
                <Field label="Plan" htmlFor="drawer-plan">
                  <Select
                    value={plan}
                    onValueChange={setPlan}
                    options={[
                      { value: 'free', label: 'Free' },
                      { value: 'team', label: 'Team' },
                      { value: 'scale', label: 'Scale' },
                    ]}
                  />
                </Field>
                <Field label="Deploy note" htmlFor="drawer-note" hint="Visible in the audit log.">
                  <Textarea
                    id="drawer-note"
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </Field>
              </SheetBody>
              <SheetFooter className="sticky bottom-0 flex items-center gap-2 bg-surface">
                <SheetClose asChild>
                  <Button size="sm" variant="ghost">
                    Cancel
                  </Button>
                </SheetClose>
                <Button
                  size="sm"
                  onClick={() => {
                    setSaved(`${name} · ${plan}`)
                  }}
                >
                  <Check className="size-4" aria-hidden />
                  Save
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </div>
  )
}

const TOKEN_SWATCHES = [
  { id: 'primary', label: 'Primary', soft: 'bg-primary-soft', solid: 'bg-primary' },
  { id: 'accent', label: 'Accent', soft: 'bg-accent-soft', solid: 'bg-accent' },
  { id: 'success', label: 'Success', soft: 'bg-success/20', solid: 'bg-success' },
  { id: 'warning', label: 'Warning', soft: 'bg-warning/20', solid: 'bg-warning' },
  { id: 'danger', label: 'Danger', soft: 'bg-danger/20', solid: 'bg-danger' },
  { id: 'info', label: 'Info', soft: 'bg-info/20', solid: 'bg-info' },
]

const TOKEN_STEPS = [
  { id: 'soft', label: 'Soft', weight: '20', ink: 'text-fg' },
  { id: 'mid', label: 'Mid', weight: '55', ink: 'text-fg' },
  { id: 'strong', label: 'Strong', weight: '100', ink: 'text-primary-fg' },
]

function Overlay2PopoverColor() {
  const [token, setToken] = useState('accent')
  const [step, setStep] = useState('soft')
  const active = TOKEN_SWATCHES.find((item) => item.id === token)
  const activeStep = TOKEN_STEPS.find((item) => item.id === step)
  const weight = activeStep?.weight ?? '20'
  const ink = activeStep?.ink ?? 'text-fg'

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Palette className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Accent token</p>
          <Popover>
            <PopoverTrigger asChild>
              <Button size="xs" variant="secondary" className="ml-auto">
                <span className={cn('size-2 rounded-full', active?.soft)} aria-hidden />
                <Droplet className="size-3.5" aria-hidden />
                {active?.label}
                <ChevronDown className="size-3.5" aria-hidden />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-3">
              <p className="text-[11px] font-medium text-fg">Theme colour</p>
              <p className="mt-0.5 text-[10px] text-subtle">
                Every swatch is a design token, so the palette follows the active theme.
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {TOKEN_SWATCHES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setToken(item.id)}
                    aria-pressed={item.id === token}
                    className={cn(
                      'flex flex-col gap-1 rounded-md border p-1 transition-colors',
                      item.id === token
                        ? 'border-primary bg-primary-soft/40'
                        : 'border-line hover:border-line-strong',
                    )}
                  >
                    <span className={cn('h-6 w-full rounded-sm', item.solid)} aria-hidden />
                    <span className="flex items-center gap-1 text-[9px] text-muted">
                      <span className="truncate">{item.label}</span>
                      {item.id === token ? (
                        <Check className="ml-auto size-2.5 shrink-0 text-primary" aria-hidden />
                      ) : null}
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 mb-1.5 text-[10px] font-medium tracking-wide text-subtle uppercase">
                Strength
              </p>
              <div className="flex gap-1">
                {TOKEN_STEPS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStep(item.id)}
                    aria-pressed={item.id === step}
                    className={cn(
                      'flex-1 rounded-sm border px-1 py-1 text-[10px] transition-colors',
                      item.id === step
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-line text-muted hover:bg-surface-2 hover:text-fg',
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className={cn('mt-2.5 rounded-md p-2', active?.solid, ink)}>
                <p className="truncate text-[10px] font-medium">Fill</p>
                <p className="truncate font-mono text-[9px] opacity-80">
                  --atlas-{active?.id} · {weight}%
                </p>
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex h-10 items-center gap-2 rounded-md border border-line bg-bg-alt px-2">
            <span
              className={cn('size-4 shrink-0 rounded-sm border border-line', active?.solid)}
              style={{ opacity: Number(weight) / 100 }}
              aria-hidden
            />
            <span className="truncate font-mono text-[10px] text-fg">
              {active?.label.toLowerCase()} · {activeStep?.label.toLowerCase()}
            </span>
          </div>
          <p className="mt-2 text-[10px] leading-snug text-subtle">
            The preview applies both the token and the strength so the choice is visible before it
            reaches the stylesheet.
          </p>
        </div>
      </div>
    </div>
  )
}

const MONTHS = [
  { id: 0, name: 'January', days: 31, offset: 3 },
  { id: 1, name: 'February', days: 29, offset: 0 },
  { id: 2, name: 'March', days: 31, offset: 3 },
]

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function Overlay2PopoverDate() {
  const [month, setMonth] = useState(1)
  const [from, setFrom] = useState(12)
  const [to, setTo] = useState(16)
  const [picking, setPicking] = useState<'from' | 'to'>('from')

  const data = MONTHS[month]
  const cells = data
    ? [
        ...Array.from({ length: data.offset }, (_, index) => index),
        ...Array.from({ length: data.days }, (_, index) => index + 1),
      ]
    : []
  const pads = data ? data.offset : 0

  const pick = (day: number): void => {
    if (picking === 'from') {
      setFrom(day)
      setTo(Math.max(day, to))
      setPicking('to')
    } else {
      setTo(Math.max(from, day))
      setPicking('from')
    }
  }

  const inRange = (day: number): boolean => picking === 'to' && day >= from && day <= to

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Calendar className="size-3.5 shrink-0 text-muted" aria-hidden />
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-fg">Retention window</p>
            <p className="truncate font-mono text-[9px] text-subtle">
              {data?.name.slice(0, 3)} {from} → {data?.name.slice(0, 3)} {to}
            </p>
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button size="xs" variant="secondary" className="ml-auto">
                <Calendar className="size-3.5" aria-hidden />
                Pick
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-60 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-fg">{data?.name}</p>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setMonth((value) => Math.max(0, value - 1))}
                    disabled={month === 0}
                    aria-label="Previous month"
                    className="grid size-5 place-items-center rounded-sm text-subtle transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-40"
                  >
                    <ChevronLeft className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMonth((value) => Math.min(MONTHS.length - 1, value + 1))}
                    disabled={month === MONTHS.length - 1}
                    aria-label="Next month"
                    className="grid size-5 place-items-center rounded-sm text-subtle transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-40"
                  >
                    <ChevronRight className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>
              <p className="mt-1 text-[10px] text-subtle">
                {picking === 'from' ? 'Select the start day' : 'Select the end day'}
              </p>
              <div className="mt-2 grid grid-cols-7 gap-0.5">
                {WEEKDAYS.map((label, index) => (
                  <span
                    key={`${label}-${index}`}
                    className="grid h-5 place-items-center text-[9px] text-subtle"
                  >
                    {label}
                  </span>
                ))}
                {cells.map((day, index) => {
                  if (index < pads) {
                    return <span key={`pad-${index}`} />
                  }
                  const isStart = day === from
                  const isEnd = day === to
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => pick(day)}
                      aria-pressed={isStart || isEnd}
                      className={cn(
                        'grid h-6 place-items-center rounded-sm text-[10px] transition-colors',
                        isStart || isEnd
                          ? 'bg-primary font-medium text-primary-fg'
                          : inRange(day)
                            ? 'bg-primary-soft text-primary'
                            : 'text-muted hover:bg-surface-2 hover:text-fg',
                      )}
                    >
                      {day}
                    </button>
                  )
                })}
              </div>
              <div className="mt-2 flex items-center gap-1.5 border-t border-line pt-2">
                <Badge tone="primary" size="sm">
                  {to - from + 1} days
                </Badge>
                <button
                  type="button"
                  onClick={() => {
                    setFrom(1)
                    setTo(7)
                    setPicking('from')
                  }}
                  className="ml-auto text-[10px] text-subtle underline-offset-2 transition-colors hover:text-fg hover:underline"
                >
                  Last 7 days
                </button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[13px] font-semibold text-fg">Logs retained</p>
            <span className="ml-auto font-mono text-[10px] text-subtle">
              {data?.days} days available
            </span>
          </div>
          <p className="mt-0.5 text-[10px] text-subtle">
            The first click sets the range start, the second closes it. Escape closes the popover.
          </p>
          <div className="mt-2 flex gap-0.5">
            {Array.from({ length: 20 }).map((_, index) => (
              <span
                key={index}
                className={cn(
                  'h-4 flex-1 rounded-xs',
                  index >= 8 && index <= 16 ? 'bg-primary/70' : 'bg-surface-2',
                )}
                aria-hidden
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const PRODUCT_ROWS = [
  { id: 'a', name: 'Atlas Pen', price: '$89', stock: 42, rating: 4.8, tone: 'bg-primary/15' },
  { id: 'b', name: 'Atlas Desk', price: '$249', stock: 7, rating: 4.6, tone: 'bg-accent/15' },
  { id: 'c', name: 'Atlas Lamp', price: '$64', stock: 0, rating: 4.4, tone: 'bg-warning/15' },
]

function Overlay2HovercardProduct() {
  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <ShoppingBag className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Catalogue</p>
          <Badge tone="neutral" size="sm" className="ml-auto">
            hover a row
          </Badge>
        </div>
        <ul className="min-w-0 flex-1 divide-y divide-line p-1.5">
          {PRODUCT_ROWS.map((row) => (
            <li key={row.id}>
              <HoverCard openDelay={120} closeDelay={80}>
                <HoverCardTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-sm px-1.5 py-1.5 text-left transition-colors hover:bg-surface-2"
                  >
                    <span
                      className={cn(
                        'grid size-6 shrink-0 place-items-center rounded-sm text-muted',
                        row.tone,
                      )}
                      aria-hidden
                    >
                      <Package className="size-3" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[11px] text-fg">{row.name}</span>
                      <span className="block font-mono text-[9px] text-subtle">{row.price}</span>
                    </span>
                    <span className="ml-auto flex shrink-0 items-center gap-0.5 text-[10px] text-warning">
                      <Star className="size-2.5 fill-current" aria-hidden />
                      {row.rating}
                    </span>
                  </button>
                </HoverCardTrigger>
                <HoverCardContent align="start" className="w-64 p-3">
                  <div
                    className={cn(
                      'atlas-dots-bg grid h-14 place-items-center rounded-md text-muted',
                      row.tone,
                    )}
                    aria-hidden
                  >
                    <Package className="size-5" />
                  </div>
                  <p className="mt-2 text-[13px] font-semibold text-fg">{row.name}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-muted">
                    Machined aluminium, two-year warranty and free returns within 30 days.
                  </p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <Badge tone={row.stock > 0 ? 'success' : 'danger'} size="sm">
                      {row.stock > 0 ? `${row.stock} in stock` : 'Sold out'}
                    </Badge>
                    <span className="font-mono text-[10px] text-fg">{row.price}</span>
                  </div>
                </HoverCardContent>
              </HoverCard>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const TOOLTIP_BUTTONS = [
  { id: 'save', label: 'Save snapshot', icon: Copy, keys: ['⌘', 'S'] },
  { id: 'share', label: 'Share preview', icon: Share2, keys: ['⇧', '⌘', 'S'] },
  { id: 'archive', label: 'Archive entry', icon: Archive, keys: ['⌘', '⌫'] },
]

function Overlay2TooltipShortcut() {
  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Keyboard className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Quick actions</p>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-center gap-1.5">
            {TOOLTIP_BUTTONS.map((item) => {
              const Icon = item.icon
              return (
                <TooltipProvider key={item.id} delayDuration={120} skipDelayDuration={320}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon-sm" variant="secondary" aria-label={item.label}>
                        <Icon className="size-4" aria-hidden />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="flex items-center gap-1.5">
                      <span>{item.label}</span>
                      <span className="flex items-center gap-0.5">
                        {item.keys.map((key) => (
                          <Kbd key={key}>{key}</Kbd>
                        ))}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )
            })}
          </div>
          <p className="mt-2.5 text-[10px] leading-snug text-subtle">
            The hint sits inside the tooltip so the visible row stays quiet; focus alone opens it
            for keyboard users.
          </p>
          <div className="mt-2 flex items-center gap-1.5 rounded-sm border border-line bg-bg-alt px-1.5 py-1">
            <CircleDot className="size-3 shrink-0 text-success" aria-hidden />
            <span className="truncate text-[10px] text-muted">autosave on</span>
            <span className="ml-auto font-mono text-[9px] text-subtle">12s ago</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function Overlay2ContextSubmenu() {
  const [action, setAction] = useState<string | null>(null)

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <MousePointerClick className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Canvas</p>
          <span className="ml-auto font-mono text-[9px] text-subtle">right-click</span>
        </div>
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <div
              tabIndex={0}
              role="img"
              aria-label="Canvas area. Right click or press Shift F10 for the context menu."
              className="atlas-dots-bg min-h-0 flex-1 p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <div className="grid h-full grid-cols-3 gap-1.5">
                {['hero', 'feature', 'cta', 'quote', 'grid', 'footer'].map((name, index) => (
                  <div
                    key={name}
                    className={cn(
                      'flex flex-col justify-end rounded-sm border border-line bg-surface/80 p-1',
                      index === 0 ? 'border-primary/60' : '',
                    )}
                  >
                    <span className="truncate font-mono text-[9px] text-muted">{name}</span>
                  </div>
                ))}
              </div>
            </div>
          </ContextMenuTrigger>
          <ContextMenuContent className="w-52">
            <ContextMenuItem onSelect={() => setAction('Opened hero block')}>
              <ExternalLink className="size-3.5" aria-hidden />
              Open in editor
            </ContextMenuItem>
            <ContextMenuItem onSelect={() => setAction('Duplicated block')}>
              <Clipboard className="size-3.5" aria-hidden />
              Duplicate
              <Kbd className="ml-auto">⌘D</Kbd>
            </ContextMenuItem>
            <ContextMenuPrimitive.Sub>
              <ContextMenuPrimitive.SubTrigger className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-muted outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg">
                <Scissors className="size-3.5" aria-hidden />
                Insert
                <ChevronRight className="ml-auto size-3.5" aria-hidden />
              </ContextMenuPrimitive.SubTrigger>
              <ContextMenuPrimitive.Portal>
                <ContextMenuPrimitive.SubContent className="atlas-glass z-50 min-w-[9rem] rounded-lg p-1.5 shadow-lg">
                  <ContextMenuPrimitive.Item
                    onSelect={() => setAction('Inserted image')}
                    className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-muted outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg"
                  >
                    <Image className="size-3.5" aria-hidden />
                    Image
                  </ContextMenuPrimitive.Item>
                  <ContextMenuPrimitive.Item
                    onSelect={() => setAction('Inserted video embed')}
                    className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-muted outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg"
                  >
                    <Zap className="size-3.5" aria-hidden />
                    Embed
                  </ContextMenuPrimitive.Item>
                  <ContextMenuPrimitive.Item
                    onSelect={() => setAction('Inserted code block')}
                    className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-muted outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg"
                  >
                    <FileText className="size-3.5" aria-hidden />
                    Code block
                  </ContextMenuPrimitive.Item>
                </ContextMenuPrimitive.SubContent>
              </ContextMenuPrimitive.Portal>
            </ContextMenuPrimitive.Sub>
            <ContextMenuPrimitive.Separator className="-mx-1 my-1 h-px bg-line" />
            <ContextMenuItem destructive onSelect={() => setAction('Block deleted')}>
              <Trash className="size-3.5" aria-hidden />
              Delete block
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
        <p className="shrink-0 truncate border-t border-line px-2 py-1 font-mono text-[9px] text-subtle">
          {action ?? 'no action yet'}
        </p>
      </div>
    </div>
  )
}

const FILE_FILTERS = [
  { id: 'tsx', label: 'TypeScript' },
  { id: 'css', label: 'Stylesheets' },
  { id: 'md', label: 'Markdown' },
  { id: 'json', label: 'Config' },
]

function Overlay2DropdownCheckbox() {
  const [types, setTypes] = useState<string[]>(['tsx', 'md'])
  const [scope, setScope] = useState('all')
  const allSelected = FILE_FILTERS.every((item) => types.includes(item.id))

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Folder className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">atlas-web</p>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="xs" variant="secondary" className="ml-auto">
                Filter
                <span className="rounded-pill bg-primary-soft px-1 font-mono text-[9px] text-primary">
                  {types.length}
                </span>
                <ChevronDown className="size-3.5" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>File type</DropdownMenuLabel>
              {FILE_FILTERS.map((item) => (
                <DropdownMenuCheckboxItem
                  key={item.id}
                  checked={types.includes(item.id)}
                  onCheckedChange={() =>
                    setTypes((current) =>
                      current.includes(item.id)
                        ? current.filter((key) => key !== item.id)
                        : [...current, item.id],
                    )
                  }
                  onSelect={(event) => event.preventDefault()}
                >
                  {item.label}
                </DropdownMenuCheckboxItem>
              ))}
              <DropdownMenuSeparator />
              <div className="flex items-center gap-1 px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => setTypes(FILE_FILTERS.map((item) => item.id))}
                  className={cn(
                    'text-[11px] underline-offset-2 hover:underline',
                    allSelected ? 'text-subtle' : 'text-primary',
                  )}
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={() => setTypes([])}
                  disabled={types.length === 0}
                  className="ml-auto text-[11px] text-subtle underline-offset-2 hover:text-fg hover:underline disabled:pointer-events-none disabled:opacity-40"
                >
                  Clear
                </button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <Segmented
            size="sm"
            value={scope}
            onChange={setScope}
            options={[
              { value: 'all', label: 'Everything' },
              { value: 'src', label: 'src' },
              { value: 'docs', label: 'docs' },
            ]}
          />
          <div className="mt-2 space-y-1">
            {FILE_FILTERS.filter((item) => types.includes(item.id)).map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-1.5 rounded-sm border border-line bg-bg-alt px-1.5 py-1"
              >
                <FileText className="size-3 shrink-0 text-subtle" aria-hidden />
                <span className="truncate font-mono text-[10px] text-muted">{item.label}</span>
                <span className="ml-auto font-mono text-[9px] text-subtle">{scope}</span>
              </div>
            ))}
            {types.length === 0 ? (
              <p className="rounded-sm border border-dashed border-line px-2 py-3 text-center text-[10px] text-subtle">
                Every file type is filtered out.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

function Overlay2DropdownDestructive() {
  const [status, setStatus] = useState<string | null>(null)

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <span className="grid size-5 place-items-center rounded-sm bg-primary/15 text-[9px] font-semibold text-primary">
            E
          </span>
          <p className="truncate text-[11px] font-semibold text-fg">edge-runtime</p>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-sm" variant="ghost" className="ml-auto" aria-label="Project actions">
                <ChevronDown className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onSelect={() => setStatus('Opened settings')}>
                <Pencil className="size-3.5" aria-hidden />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setStatus('Shared invite link')}>
                <Share2 className="size-3.5" aria-hidden />
                Share…
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setStatus('Forked to workspace')}>
                <Copy className="size-3.5" aria-hidden />
                Fork project
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setStatus('Archived project')}>
                <Package className="size-3.5" aria-hidden />
                Archive
              </DropdownMenuItem>
              <DropdownMenuItem destructive onSelect={() => setStatus('Deleted project')}>
                <Trash className="size-3.5" aria-hidden />
                Delete project
                <Kbd className="ml-auto">⌫</Kbd>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-center gap-1.5">
            <Badge tone="danger" size="sm">
              danger zone
            </Badge>
            <span className="ml-auto font-mono text-[9px] text-subtle">7 actions</span>
          </div>
          <p className="mt-2 text-[10px] leading-snug text-subtle">
            Destructive entries are grouped below a separator so the destructive tone never sits
            next to an everyday action.
          </p>
          <p className="mt-2 truncate font-mono text-[10px] text-muted">
            {status ?? 'last action: none'}
          </p>
        </div>
      </div>
    </div>
  )
}

interface ToastItem {
  id: number
  title: string
  body: string
  tone: 'info' | 'success'
}

function Overlay2ToastAction() {
  const [toast, setToast] = useState<ToastItem | null>(null)
  const [deleted, setDeleted] = useState<string[]>(['payments-api'])
  const timer = useRef<number | null>(null)

  const dismiss = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    setToast(null)
  }, [])

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  useEscapeKey(toast !== null, dismiss)

  const arm = useCallback((delay: number) => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), delay)
  }, [])

  const open = (label: string): void => {
    setToast({ id: Date.now(), title: 'Deployment archived', body: label, tone: 'info' })
    arm(6000)
  }

  const undo = (): void => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    setDeleted([])
    setToast(null)
  }

  const pause = (): void => {
    if (timer.current !== null) window.clearTimeout(timer.current)
  }

  const resume = (): void => {
    if (toast) arm(1800)
  }

  return (
    <div className={STAGE}>
      <div className={cn(SHELL, 'relative')}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <CircleCheck className="size-3.5 shrink-0 text-success" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Deployments</p>
          <Badge tone="warning" size="sm" className="ml-auto">
            {deleted.length} archived
          </Badge>
        </div>
        <ul className="min-w-0 flex-1 divide-y divide-line p-1.5">
          {['payments-api', 'edge-router', 'search-index', 'image-resizer'].map((name) => (
            <li key={name} className="flex items-center gap-1.5 px-1.5 py-1.5">
              <span className="truncate font-mono text-[10px] text-muted">{name}</span>
              <Button
                size="xs"
                variant="ghost"
                className="ml-auto"
                onClick={() => {
                  setDeleted((current) => (current.includes(name) ? current : [...current, name]))
                  open(name)
                }}
              >
                <Trash className="size-3.5" aria-hidden />
                Archive
              </Button>
            </li>
          ))}
          {deleted.length === 0 ? (
            <li className="px-1.5 py-3 text-center text-[10px] text-success">Nothing archived</li>
          ) : null}
        </ul>

        <AnimatePresence>
          {toast ? (
            <motion.div
              key={toast.id}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="atlas-glass absolute inset-x-1.5 bottom-1.5 flex items-center gap-2 rounded-md p-2 shadow-lg"
              onMouseEnter={pause}
              onMouseLeave={resume}
              onFocus={pause}
              onBlur={resume}
            >
              <span className="grid size-5 shrink-0 place-items-center rounded-sm bg-info/20 text-info">
                <Package className="size-3" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-medium text-fg">{toast.title}</span>
                <span className="block truncate text-[10px] text-subtle">{toast.body}</span>
              </span>
              <button
                type="button"
                onClick={undo}
                className="shrink-0 rounded-sm px-1.5 py-1 text-[10px] font-medium text-primary transition-colors hover:bg-primary-soft"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Dismiss notification"
                className="shrink-0 rounded-sm p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-3" aria-hidden />
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}

type PromiseState = 'idle' | 'loading' | 'success' | 'error'

function Overlay2ToastPromise() {
  const [state, setState] = useState<PromiseState>('idle')
  const [message, setMessage] = useState('Choose an outcome to replay the promise toast.')
  const [attempt, setAttempt] = useState(0)
  const loadingTimer = useRef<number | null>(null)
  const resetTimer = useRef<number | null>(null)

  const clearTimers = useCallback(() => {
    if (loadingTimer.current !== null) window.clearTimeout(loadingTimer.current)
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
  }, [])

  useEffect(() => clearTimers, [clearTimers])
  useEscapeKey(state !== 'idle', () => {
    clearTimers()
    setState('idle')
  })

  const publish = (outcome: 'success' | 'error'): void => {
    clearTimers()
    setAttempt((value) => value + 1)
    setState('loading')
    setMessage('Uploading release bundle…')
    loadingTimer.current = window.setTimeout(() => {
      if (outcome === 'success') {
        setState('success')
        setMessage('Published atlas-web@2.4.0 to production.')
      } else {
        setState('error')
        setMessage('Deploy rejected: build step exited with code 1.')
      }
      resetTimer.current = window.setTimeout(() => setState('idle'), 4200)
    }, 1200)
  }

  const tone = {
    idle: 'bg-surface-2 text-subtle',
    loading: 'bg-info/20 text-info',
    success: 'bg-success/20 text-success',
    error: 'bg-danger/20 text-danger',
  }[state]

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Rocket className="size-3.5 shrink-0 text-primary" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Release</p>
          <Badge tone="neutral" size="sm" className="ml-auto font-mono">
            attempt {attempt}
          </Badge>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-center gap-1.5">
            <Button
              size="xs"
              loading={state === 'loading'}
              onClick={() => publish('success')}
            >
              Publish
            </Button>
            <Button size="xs" variant="outline" onClick={() => publish('error')}>
              Publish (fail)
            </Button>
          </div>

          <div
            role="status"
            aria-live="polite"
            className="mt-2.5 flex items-start gap-2 rounded-md border border-line bg-bg-alt p-2"
          >
            <span className={cn('mt-px grid size-5 shrink-0 place-items-center rounded-sm', tone)}>
              {state === 'loading' ? (
                <Spinner className="[&_svg]:size-3" label="publishing" />
              ) : state === 'success' ? (
                <CircleCheck className="size-3" aria-hidden />
              ) : state === 'error' ? (
                <CircleX className="size-3" aria-hidden />
              ) : (
                <Hourglass className="size-3" aria-hidden />
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-medium text-fg">
                {state === 'loading'
                  ? 'Deploying…'
                  : state === 'success'
                    ? 'Deployed'
                    : state === 'error'
                      ? 'Deploy failed'
                      : 'Ready'}
              </span>
              <span className="block text-[10px] leading-snug text-subtle">{message}</span>
            </span>
          </div>
          {state !== 'idle' && state !== 'loading' ? (
            <Progress
              value={state === 'success' ? 100 : 62}
              tone={state === 'success' ? 'success' : 'danger'}
              className="mt-2 h-1"
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}

function Overlay2AlertIcon() {
  const [state, setState] = useState<'idle' | 'revoked' | 'kept'>('idle')

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <ShieldCheck className="size-3.5 shrink-0 text-success" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">API keys</p>
          <Badge
            tone={state === 'revoked' ? 'danger' : 'success'}
            size="sm"
            className="ml-auto"
          >
            {state === 'revoked' ? 'revoked' : 'active'}
          </Badge>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 p-2.5">
          <div className="flex items-center gap-1.5 rounded-sm border border-line bg-bg-alt px-1.5 py-1">
            <CreditCard className="size-3 shrink-0 text-subtle" aria-hidden />
            <span className="truncate font-mono text-[10px] text-muted">sk_live_4f2a…</span>
            <span className="ml-auto font-mono text-[9px] text-subtle">used 2m ago</span>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="xs" variant="outline" className="self-start">
                <TriangleAlert className="size-3.5" aria-hidden />
                Revoke key
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <div className="flex items-start gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-warning/15 text-warning">
                  <TriangleAlert className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-semibold text-fg">Revoke this key?</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    Requests signed with <span className="font-mono">sk_live_4f2a</span> start
                    failing immediately. Two CI pipelines still use it.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <AlertDialogCancel asChild>
                  <Button size="sm" variant="outline">
                    Keep key
                  </Button>
                </AlertDialogCancel>
                <AlertDialogAction asChild>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setState('revoked')}
                  >
                    Revoke key
                  </Button>
                </AlertDialogAction>
              </div>
            </AlertDialogContent>
          </AlertDialog>
          <p className="truncate text-[10px] text-subtle">
            {state === 'kept' ? 'Key kept active' : 'Confirmation is modal and blocks Escape'}
          </p>
        </div>
      </div>
    </div>
  )
}

function Overlay2FullscreenModal() {
  const [tab, setTab] = useState('preview')

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Maximize2 className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Presentation</p>
          <Dialog modal={false}>
            <DialogTrigger asChild>
              <Button size="xs" variant="secondary" className="ml-auto">
                Open fullscreen
              </Button>
            </DialogTrigger>
            <DialogContent
              hideClose
              size="xl"
              style={{ animation: 'atlas-fade-up 0.26s cubic-bezier(0.16,1,0.3,1)' }}
              className="inset-0 top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col rounded-none border-0 p-0"
            >
              <header className="flex shrink-0 items-center gap-2 border-b border-line px-4 py-3">
                <span className="grid size-6 place-items-center rounded-sm bg-primary/15 text-primary">
                  <Sparkles className="size-3.5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-fg">Easy to Find</p>
                  <p className="truncate text-xs text-subtle">Fullscreen presentation</p>
                </div>
                <DialogClose asChild>
                  <Button size="sm" variant="secondary" className="ml-auto" aria-label="Close">
                    <X className="size-4" aria-hidden />
                    Close
                  </Button>
                </DialogClose>
              </header>

              <div className="flex shrink-0 gap-1 border-b border-line px-4 py-2">
                {['preview', 'code', 'notes'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTab(item)}
                    aria-pressed={item === tab}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-[13px] font-medium capitalize transition-colors',
                      item === tab
                        ? 'bg-primary-soft text-primary'
                        : 'text-muted hover:bg-surface-2 hover:text-fg',
                    )}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="flex min-h-0 flex-1 items-center justify-center p-6">
                <div className="w-full max-w-xl rounded-lg border border-line bg-bg-alt p-6 text-center">
                  <p className="font-display text-2xl font-semibold text-fg">
                    {tab === 'preview' ? 'Slide 04 · Overlays' : tab === 'code' ? 'Slide 05 · Source' : 'Slide 06 · Notes'}
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    The modal spans the viewport and keeps its own close affordance in the header.
                  </p>
                  <Button size="sm" variant="ghost" className="mt-4">
                    Advance
                    <ArrowRight className="size-4" aria-hidden />
                  </Button>
                </div>
              </div>

              <footer className="flex shrink-0 items-center justify-between border-t border-line px-4 py-2">
                <span className="font-mono text-xs text-subtle">04 / 12</span>
                <span className="text-xs text-subtle">Escape also closes</span>
              </footer>
            </DialogContent>
          </Dialog>
        </div>
        <div className="min-w-0 flex-1 p-2.5">
          <p className="text-[13px] font-semibold text-fg">Deck preview</p>
          <p className="mt-0.5 text-[10px] leading-snug text-subtle">
            The card shows the launcher only; the overlay fills the viewport above it.
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {['01', '02', '03'].map((n) => (
              <div key={n} className="rounded-md border border-line bg-bg-alt px-1.5 py-1">
                <p className="font-mono text-[9px] text-subtle">{n}</p>
                <div className="mt-1 h-1 w-2/3 rounded-pill bg-line" aria-hidden />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const CHANGED_FIELDS = [
  { field: 'Display name', before: 'edge-runtime', after: 'edge-runtime-eu' },
  { field: 'Region', before: 'Ashburn', after: 'Frankfurt' },
  { field: 'Runtime', before: 'Node 20', after: 'Node 22' },
]

function Overlay2UnsavedChanges() {
  const [title, setTitle] = useState('edge-runtime')
  const [dirty, setDirty] = useState(false)
  const [confirm, setConfirm] = useState(false)

  useEscapeKey(confirm, () => setConfirm(false))

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Pencil className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Project settings</p>
          <Badge tone={dirty ? 'warning' : 'neutral'} size="sm" className="ml-auto">
            {dirty ? 'unsaved' : 'saved'}
          </Badge>
        </div>
        <div className="min-w-0 flex-1 space-y-2 p-2.5">
          <Field label="Display name" htmlFor="unsaved-name">
            <Input
              id="unsaved-name"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                setDirty(true)
              }}
            />
          </Field>
          <div className="flex items-center gap-1.5">
            <Button
              size="xs"
              onClick={() => setDirty(false)}
              disabled={!dirty}
            >
              Save
            </Button>
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                if (dirty) setConfirm(true)
              }}
            >
              <X className="size-3.5" aria-hidden />
              Leave editor
            </Button>
          </div>
          <p className="truncate text-[10px] text-subtle">
            Leaving with unsaved edits opens the review dialog instead of discarding silently.
          </p>
        </div>
      </div>

      <Dialog modal={false} open={confirm} onOpenChange={setConfirm}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-base font-semibold text-fg">
              <TriangleAlert className="size-4 text-warning" aria-hidden />
              Discard unsaved changes?
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-1.5">
            <p>{CHANGED_FIELDS.length} fields differ from the last saved revision.</p>
            <ul className="space-y-1">
              {CHANGED_FIELDS.map((row) => (
                <li
                  key={row.field}
                  className="flex items-center gap-1.5 rounded-sm bg-bg-alt px-1.5 py-1 text-[11px]"
                >
                  <span className="w-20 shrink-0 text-subtle">{row.field}</span>
                  <span className="truncate font-mono text-subtle line-through">{row.before}</span>
                  <ArrowRight className="size-3 shrink-0 text-subtle" aria-hidden />
                  <span className="truncate font-mono text-fg">{row.after}</span>
                </li>
              ))}
            </ul>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button size="sm" variant="ghost">
                Keep editing
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  setTitle('edge-runtime')
                  setDirty(false)
                }}
              >
                Discard
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Overlay2SessionTimeout() {
  const [state, setState] = useState<'active' | 'warning' | 'ended'>('active')
  const [remaining, setRemaining] = useState(90)

  useEffect(() => {
    if (state !== 'active') setRemaining(90)
  }, [state])

  useInterval(
    () => {
      setRemaining((value) => {
        if (value <= 1) {
          setState('ended')
          return 0
        }
        return value - 1
      })
    },
    state === 'warning' ? 1000 : null,
  )

  const extend = (): void => {
    setRemaining(90)
    setState('active')
  }

  const urgency = remaining <= 20 ? 'danger' : 'warning'
  const elapsed = ((90 - remaining) / 90) * 100

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Hourglass className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Session</p>
          <Badge
            tone={state === 'ended' ? 'danger' : state === 'warning' ? 'warning' : 'success'}
            size="sm"
            className="ml-auto font-mono"
          >
            {state === 'ended' ? 'ended' : `${remaining}s`}
          </Badge>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 p-2.5">
          <div className="flex items-center gap-1.5">
            <Button size="xs" variant="secondary" onClick={() => setState('warning')}>
              Start idle timer
            </Button>
            <span className="truncate text-[10px] text-subtle">
              {state === 'active' ? 'session healthy' : state === 'warning' ? 'idle detected' : 'signed out'}
            </span>
          </div>
          <Progress
            value={elapsed}
            tone={urgency}
            className="h-1"
            aria-label="Idle time elapsed"
          />
          <p className="text-[10px] leading-snug text-subtle">
            The timer only runs while the warning is open and the interval stops on unmount.
          </p>
        </div>
      </div>

      <Dialog
        modal={false}
        open={state === 'warning'}
        onOpenChange={(open) => {
          if (!open) extend()
        }}
      >
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-base font-semibold text-fg">
              <Hourglass className="size-4 text-warning" aria-hidden />
              Still working?
            </DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p>
              For your security the session closes after 90 seconds of inactivity. Unsaved drafts
              are kept locally.
            </p>
            <p className="mt-2 flex items-center gap-2">
              <Progress value={elapsed} tone={urgency} className="h-1" />
              <span className="shrink-0 font-mono text-[13px] text-fg">{remaining}s</span>
            </p>
          </DialogBody>
          <DialogFooter>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setState('ended')}
            >
              Sign out now
            </Button>
            <Button size="sm" onClick={extend}>
              Stay signed in
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const TASK_PHASES = [
  { at: 0, label: 'Queued' },
  { at: 20, label: 'Collecting sources' },
  { at: 45, label: 'Rendering frames' },
  { at: 72, label: 'Uploading artefacts' },
]

function Overlay2ProgressDialog() {
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState(0)
  const [outcome, setOutcome] = useState<'idle' | 'done' | 'cancelled'>('idle')

  useInterval(
    () => {
      setProgress((value) => {
        const next = value + 4 + Math.round(value / 22)
        if (next >= 100) {
          setOutcome('done')
          return 100
        }
        return next
      })
    },
    open && outcome === 'idle' ? 260 : null,
  )

  const start = (): void => {
    setProgress(0)
    setOutcome('idle')
    setOpen(true)
  }

  const phase = TASK_PHASES.reduce(
    (current, item) => (progress >= item.at ? item.label : current),
    TASK_PHASES[0].label,
  )

  const cancel = (): void => {
    setOpen(false)
    setOutcome('cancelled')
  }

  const finish = (): void => {
    setOpen(false)
  }

  return (
    <div className={STAGE}>
      <div className={SHELL}>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <RefreshCw className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Export</p>
          <Badge
            tone={outcome === 'done' ? 'success' : outcome === 'cancelled' ? 'warning' : 'neutral'}
            size="sm"
            className="ml-auto"
          >
            {outcome === 'done' ? 'ready' : outcome === 'cancelled' ? 'cancelled' : 'idle'}
          </Badge>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 p-2.5">
          <p className="text-[10px] leading-snug text-subtle">
            The progress dialog keeps running while the card stays interactive underneath it.
          </p>
          <div className="flex items-center gap-1.5">
            <Button size="xs" onClick={start}>
              Start export
            </Button>
            <Button size="xs" variant="ghost" onClick={cancel}>
              <Ban className="size-3.5" aria-hidden />
              Cancel
            </Button>
          </div>
        </div>
      </div>

      <Dialog
        modal={false}
        open={open}
        onOpenChange={(next) => {
          if (!next) cancel()
        }}
      >
        <DialogContent
          size="sm"
          onEscapeKeyDown={outcome === 'done' ? finish : cancel}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-base font-semibold text-fg">
              {outcome === 'done' ? (
                <CircleCheck className="size-4 text-success" aria-hidden />
              ) : (
                <RefreshCw className="size-4 text-primary" aria-hidden />
              )}
              {outcome === 'done' ? 'Export ready' : 'Exporting frames'}
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-2">
            <Progress
              value={progress}
              tone={outcome === 'done' ? 'success' : 'primary'}
              aria-label="Export progress"
            />
            <div className="flex items-center gap-2">
              <span className="truncate text-[13px] text-muted">
                {outcome === 'done' ? '12 frames written to ./out' : phase}
              </span>
              <span className="ml-auto shrink-0 font-mono text-[13px] text-fg">{progress}%</span>
            </div>
            <p className="text-[11px] text-subtle">
              Clicking outside is ignored; Escape or the button closes the dialog.
            </p>
          </DialogBody>
          <DialogFooter>
            {outcome === 'done' ? (
              <Button size="sm" onClick={finish}>
                Close
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={cancel}>
                <Ban className="size-4" aria-hidden />
                Cancel export
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const SPOTLIGHT_STEPS = [
  {
    id: 'search',
    title: 'Find anything',
    body: 'Search entries, engines and tokens from one field.',
    box: 'left-2 top-2 h-7 w-[52%]',
  },
  {
    id: 'filters',
    title: 'Narrow the list',
    body: 'Filters stack with the category rail and update counts live.',
    box: 'left-[58%] top-2 h-7 w-[38%]',
  },
  {
    id: 'open',
    title: 'Open an entry',
    body: 'Any card opens the detail overlay with code and preview tabs.',
    box: 'left-2 top-12 h-8 w-[46%]',
  },
]

function Overlay2Spotlight() {
  const [index, setIndex] = useState(-1)
  const step = index >= 0 ? SPOTLIGHT_STEPS[index] : null
  const active = index >= 0

  const close = useCallback(() => setIndex(-1), [])
  useEscapeKey(active, close)

  return (
    <div className={STAGE}>
      <div className="relative h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="flex items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Search className="size-3 shrink-0 text-subtle" aria-hidden />
          <span className="truncate text-[10px] text-subtle">Search the atlas…</span>
        </div>
        <div className="flex gap-1.5 p-2">
          <div className="w-12 shrink-0 space-y-1">
            {['Motion', 'UI', 'Recipes'].map((label, i) => (
              <div
                key={label}
                className={cn(
                  'rounded-sm px-1 py-0.5 text-[9px]',
                  i === 0 ? 'bg-primary-soft text-primary' : 'text-subtle',
                )}
              >
                {label}
              </div>
            ))}
          </div>
          <div className="grid flex-1 grid-cols-2 gap-1.5">
            {['Fade up', 'Mega menu', 'Toast', 'Stepper'].map((label) => (
              <div key={label} className="rounded-sm border border-line bg-bg-alt px-1.5 py-1">
                <p className="truncate text-[9px] text-muted">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {step ? (
          <div className="absolute inset-0 z-10">
            <span className="absolute inset-0 bg-bg/78 backdrop-blur-[1px]" aria-hidden />
            <motion.span
              layout
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className={cn(
                'absolute rounded-md border-2 border-primary shadow-glow',
                step.box,
              )}
              aria-hidden
            />
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="atlas-glass absolute inset-x-2 bottom-2 rounded-md p-2 shadow-lg"
            >
              <p className="truncate text-[11px] font-medium text-fg">{step.title}</p>
              <p className="mt-0.5 text-[10px] leading-snug text-subtle">{step.body}</p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span className="flex items-center gap-0.5">
                  {SPOTLIGHT_STEPS.map((item, dotIndex) => (
                    <span
                      key={item.id}
                      className={cn(
                        'size-1.5 rounded-full transition-colors',
                        dotIndex === index ? 'bg-primary' : 'bg-line-strong',
                      )}
                      aria-hidden
                    />
                  ))}
                </span>
                <Button
                  size="xs"
                  variant="ghost"
                  className="ml-auto"
                  onClick={close}
                >
                  Skip
                </Button>
                <Button
                  size="xs"
                  onClick={() =>
                    setIndex((value) => (value + 1) % SPOTLIGHT_STEPS.length)
                  }
                >
                  Next
                  <ArrowRight className="size-3.5" aria-hidden />
                </Button>
              </div>
            </motion.div>
          </div>
        ) : null}

        <div className="flex items-center gap-1.5 border-t border-line px-2 py-1.5">
          <p className="truncate text-[10px] text-subtle">
            {active
              ? 'Click Next to move the highlight, Skip or Escape to end.'
              : 'A three step tour walks the toolbar, the filters and a card.'}
          </p>
          <span className="ml-auto shrink-0 font-mono text-[9px] text-subtle">
            {active ? `${index + 1}/${SPOTLIGHT_STEPS.length}` : 'idle'}
          </span>
          {active ? null : (
            <Button size="xs" variant="secondary" onClick={() => setIndex(0)}>
              <MousePointerClick className="size-3.5" aria-hidden />
              Start tour
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function Overlay2BlockingOverlay() {
  const [blocked, setBlocked] = useState(true)
  const [message, setMessage] = useState('Rebuilding the preview bundle…')

  const close = useCallback(() => setBlocked(false), [])
  useEscapeKey(blocked, close)

  return (
    <div className={STAGE}>
      <div className="relative h-[7.25rem] w-full max-w-[20rem] overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="flex items-center gap-1.5 border-b border-line bg-bg-alt px-2 py-1.5">
          <Cpu className="size-3.5 shrink-0 text-muted" aria-hidden />
          <p className="truncate text-[11px] font-semibold text-fg">Preview runtime</p>
          <Badge tone={blocked ? 'info' : 'success'} size="sm" className="ml-auto">
            {blocked ? 'busy' : 'idle'}
          </Badge>
        </div>

        <div className="min-w-0 flex-1 p-2.5" aria-hidden={blocked}>
          <div className="space-y-1">
            {['Entrances', 'Transitions', 'Overlays'].map((label) => (
              <div
                key={label}
                className="flex items-center gap-1.5 rounded-sm border border-line bg-bg-alt px-1.5 py-1"
              >
                <CircleDot className="size-3 shrink-0 text-subtle" aria-hidden />
                <span className="truncate text-[10px] text-muted">{label}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-snug text-subtle">
            Controls below the scrim stay mounted but cannot receive clicks while blocked.
          </p>
        </div>

        <div className="flex items-center gap-1.5 border-t border-line px-2 py-1.5">
          {blocked ? (
            <span className="truncate text-[10px] text-subtle">
              Press Escape or use Stop and dismiss to release the scrim.
            </span>
          ) : (
            <>
              <CircleCheck className="size-3 shrink-0 text-success" aria-hidden />
              <span className="truncate text-[10px] text-muted">Preview is interactive again</span>
            </>
          )}
          <Button
            size="xs"
            variant="ghost"
            className="ml-auto shrink-0"
            onClick={() => {
              setMessage('Rebuilding the preview bundle…')
              setBlocked(true)
            }}
          >
            <RefreshCw className="size-3.5" aria-hidden />
            Rebuild
          </Button>
        </div>

        {blocked ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-bg/85 px-4 text-center backdrop-blur-[2px]"
          >
            <Spinner className="[&_svg]:size-5" label="blocking" />
            <p className="text-[13px] font-medium text-fg">{message}</p>
            <Button size="xs" variant="outline" onClick={close} autoFocus>
              Stop and dismiss
            </Button>
          </motion.div>
        ) : null}
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'overlay2-dialog-stepper',
    name: { zh: '带步骤条的嵌套对话框', en: 'Nested Dialog With Stepper' },
    description: {
      zh: '外层步骤流程在确认时打开非模态的内层对话框',
      en: 'An outer step flow opens a non-modal inner dialog for the final confirmation',
    },
    category: 'overlay',
    tags: ['dialog', 'stepper', 'nested'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-dialog'],
    demo: Overlay2NestedDialogStepper,
  },
  {
    id: 'overlay2-drawer-form',
    name: { zh: '带粘性页脚的抽屉表单', en: 'Drawer With Form And Sticky Footer' },
    description: {
      zh: '右侧抽屉收集表单字段，页脚固定操作并回填摘要',
      en: 'A right drawer collects fields while a sticky footer commits and writes back a summary',
    },
    category: 'overlay',
    tags: ['drawer', 'form', 'sticky-footer'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-dialog'],
    demo: Overlay2DrawerForm,
  },
  {
    id: 'overlay2-popover-color',
    name: { zh: '主题色选择浮层', en: 'Popover With Colour Picker' },
    description: {
      zh: '浮层里挑选设计令牌色与强度，预览即时跟随',
      en: 'A popover picks a design token plus strength and the preview follows immediately',
    },
    category: 'overlay',
    tags: ['popover', 'colour', 'tokens'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-popover'],
    demo: Overlay2PopoverColor,
  },
  {
    id: 'overlay2-popover-date',
    name: { zh: '日期区间选择浮层', en: 'Popover With Date Picker' },
    description: {
      zh: '两次点击分别设定区间起止，中间区间高亮',
      en: 'Two clicks set the range start and end with the span between them highlighted',
    },
    category: 'overlay',
    tags: ['popover', 'date-picker', 'range'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-popover'],
    demo: Overlay2PopoverDate,
  },
  {
    id: 'overlay2-hovercard-product',
    name: { zh: '商品预览悬停卡', en: 'Hover Card With Product Preview' },
    description: {
      zh: '列表行悬停或聚焦时展开带库存与评分的预览卡',
      en: 'A list row opens a preview card with stock and rating on hover or focus',
    },
    category: 'overlay',
    tags: ['hover-card', 'preview', 'catalogue'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-hover-card'],
    demo: Overlay2HovercardProduct,
  },
  {
    id: 'overlay2-tooltip-shortcut',
    name: { zh: '带快捷键提示的提示框', en: 'Tooltip With Keyboard Hint' },
    description: {
      zh: '提示框内联显示快捷键，键盘聚焦同样可触发',
      en: 'Shortcut keys sit inline inside the tooltip, which focus alone also triggers',
    },
    category: 'overlay',
    tags: ['tooltip', 'shortcut', 'focus'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-tooltip'],
    demo: Overlay2TooltipShortcut,
  },
  {
    id: 'overlay2-context-submenu',
    name: { zh: '带子菜单的右键菜单', en: 'Context Menu With Submenu' },
    description: {
      zh: '画布右键菜单展开插入子菜单，破坏性项以分隔线隔离',
      en: 'A canvas context menu opens an insert submenu with destructive items below a divider',
    },
    category: 'overlay',
    tags: ['context-menu', 'submenu', 'canvas'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-context-menu'],
    demo: Overlay2ContextSubmenu,
  },
  {
    id: 'overlay2-dropdown-checkboxes',
    name: { zh: '复选筛选下拉菜单', en: 'Dropdown With Checkbox Filters' },
    description: {
      zh: '下拉菜单内多选文件类型，全选与清空留在菜单底部',
      en: 'Checkbox filters stack in the dropdown with select all and clear pinned to its footer',
    },
    category: 'overlay',
    tags: ['dropdown', 'checkbox', 'filters'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-dropdown-menu'],
    demo: Overlay2DropdownCheckbox,
  },
  {
    id: 'overlay2-dropdown-destructive',
    name: { zh: '分区危险操作菜单', en: 'Dropdown With Destructive Actions Separated' },
    description: {
      zh: '日常操作与归档在上，分隔线之下才是删除',
      en: 'Everyday actions and archiving sit above a separator with deletion kept last',
    },
    category: 'overlay',
    tags: ['dropdown', 'destructive', 'hierarchy'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-dropdown-menu'],
    demo: Overlay2DropdownDestructive,
  },
  {
    id: 'overlay2-toast-action',
    name: { zh: '带撤销的提示条', en: 'Toast With Action Button' },
    description: {
      zh: '自动消失的提示条提供撤销操作，Esc 可立即关闭',
      en: 'An auto-dismissing toast offers an undo action and closes immediately on Escape',
    },
    category: 'overlay',
    tags: ['toast', 'undo', 'auto-dismiss'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: Overlay2ToastAction,
  },
  {
    id: 'overlay2-toast-promise',
    name: { zh: 'Promise 状态提示条', en: 'Toast Promise Variants' },
    description: {
      zh: '加载、成功与失败三态由同一个异步任务驱动',
      en: 'Loading, success and failure states all come from the same asynchronous task',
    },
    category: 'overlay',
    tags: ['toast', 'promise', 'states'],
    engines: ['radix', 'css'],
    deps: [],
    demo: Overlay2ToastPromise,
  },
  {
    id: 'overlay2-alert-icon',
    name: { zh: '带图标的警示对话框', en: 'Alert Dialog With Icon And Copy' },
    description: {
      zh: '警示对话框用图标、影响范围说明和两个明确动作',
      en: 'An alert dialog pairs an icon with the blast radius and two explicit actions',
    },
    category: 'overlay',
    tags: ['alert-dialog', 'danger', 'copy'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-alert-dialog'],
    demo: Overlay2AlertIcon,
  },
  {
    id: 'overlay2-fullscreen-modal',
    name: { zh: '全屏模态窗口', en: 'Fullscreen Modal With Close Affordance' },
    description: {
      zh: '模态铺满视口并在页眉提供关闭入口与页脚进度',
      en: 'The modal fills the viewport with a header close affordance and a footer progress note',
    },
    category: 'overlay',
    tags: ['modal', 'fullscreen', 'presentation'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-dialog'],
    demo: Overlay2FullscreenModal,
  },
  {
    id: 'overlay2-unsaved-changes',
    name: { zh: '未保存修改确认', en: 'Unsaved Changes Dialog' },
    description: {
      zh: '离开编辑前逐字段列出差异，由用户决定保留或丢弃',
      en: 'Leaving the editor lists every changed field so the user decides to keep or discard',
    },
    category: 'overlay',
    tags: ['dialog', 'diff', 'guard'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-dialog'],
    demo: Overlay2UnsavedChanges,
  },
  {
    id: 'overlay2-session-timeout',
    name: { zh: '会话超时警告', en: 'Session Timeout Warning Dialog' },
    description: {
      zh: '倒计时只在对话框打开时运行，结束即清理',
      en: 'The countdown only runs while the dialog is open and clears on teardown',
    },
    category: 'overlay',
    tags: ['dialog', 'timeout', 'countdown'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-dialog'],
    demo: Overlay2SessionTimeout,
  },
  {
    id: 'overlay2-progress-dialog',
    name: { zh: '长任务进度对话框', en: 'Progress Dialog For A Long Task' },
    description: {
      zh: '进度对话框屏蔽外部点击，仅允许取消长任务',
      en: 'The progress dialog blocks outside interaction and offers only a way to cancel the task',
    },
    category: 'overlay',
    tags: ['dialog', 'progress', 'cancel'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-dialog'],
    demo: Overlay2ProgressDialog,
  },
  {
    id: 'overlay2-spotlight',
    name: { zh: '新手引导聚光灯', en: 'Onboarding Spotlight Overlay' },
    description: {
      zh: '遮罩挖出高亮区域并按步骤移动，支持 Esc 退出',
      en: 'A scrim cuts a highlighted window that moves per step and closes on Escape',
    },
    category: 'overlay',
    tags: ['onboarding', 'spotlight', 'tour'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: Overlay2Spotlight,
  },
  {
    id: 'overlay2-blocking-overlay',
    name: { zh: '阻塞式遮罩', en: 'Blocking Overlay With Spinner' },
    description: {
      zh: '遮罩吞掉下层点击并显示进度文案，Esc 释放交互',
      en: 'A scrim swallows clicks underneath, shows progress copy and releases on Escape',
    },
    category: 'overlay',
    tags: ['overlay', 'blocking', 'spinner'],
    engines: ['motion', 'css'],
    deps: ['motion'],
    demo: Overlay2BlockingOverlay,
  },
]

export default entries