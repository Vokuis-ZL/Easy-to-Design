import { useEffect, useMemo, useRef, useState } from 'react'
import type { ClipboardEvent, KeyboardEvent, ReactNode } from 'react'
import * as SelectPrimitive from '@radix-ui/react-select'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import * as SliderPrimitive from '@radix-ui/react-slider'
import { Check, ChevronDown, Eye, EyeOff, FileText, Search, X } from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { Badge, Button, Segmented, Spinner } from '@/components/ui/primitives'
import { Checkbox, Field, Input, Label, Slider, SwitchField, Textarea } from '@/components/ui/inputs'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/overlays'
import { cn } from '@/lib/utils'

const FRAME = 'flex h-full w-full items-center justify-center p-4'
const BODY = 'flex w-full max-w-[19rem] flex-col gap-3'

function LabelledControl({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <Label className={cn('flex flex-col gap-1.5', className)}>
      <span>{label}</span>
      {children}
      {error ? (
        <span className="text-xs font-normal text-danger">{error}</span>
      ) : hint ? (
        <span className="text-xs font-normal text-subtle">{hint}</span>
      ) : null}
    </Label>
  )
}

function FieldHintError() {
  const [value, setValue] = useState('atlas-ui')
  const [status, setStatus] = useState<'idle' | 'error' | 'valid'>('idle')

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field
          label="Workspace handle"
          htmlFor="form-handle"
          error={status === 'error' ? 'Use 3–24 lowercase letters, digits or dashes.' : undefined}
          hint={status === 'valid' ? 'That handle is available.' : 'Appears in your public profile URL.'}
        >
          <Input
            id="form-handle"
            value={value}
            aria-invalid={status === 'error'}
            onChange={(event) => {
              setValue(event.target.value)
              setStatus('idle')
            }}
          />
        </Field>
        <Segmented
          className="self-start"
          size="sm"
          value={status}
          onChange={(next) => setStatus(next)}
          options={[
            { value: 'idle', label: 'Idle' },
            { value: 'error', label: 'Error' },
            { value: 'valid', label: 'Valid' },
          ]}
        />
      </div>
    </div>
  )
}

function PasswordToggle() {
  const [value, setValue] = useState('Atlas')
  const [visible, setVisible] = useState(false)

  const checks = [
    { label: '8+ chars', ok: value.length >= 8 },
    { label: 'Mixed case', ok: /[a-z]/.test(value) && /[A-Z]/.test(value) },
    { label: 'Number', ok: /[0-9]/.test(value) },
  ]
  const score = checks.filter((check) => check.ok).length
  const strength = ['Too short', 'Weak', 'Fair', 'Strong'][score]
  const barTone = ['bg-line', 'bg-danger', 'bg-warning', 'bg-success'][score]
  const textTone = ['text-subtle', 'text-danger', 'text-warning', 'text-success'][score]

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field label="New password" htmlFor="form-password" hint="Never reused across sites.">
          <div className="relative">
            <Input
              id="form-password"
              type={visible ? 'text' : 'password'}
              autoComplete="new-password"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              className="pr-10 font-mono"
            />
            <button
              type="button"
              aria-pressed={visible}
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible((previous) => !previous)}
              className="absolute top-1/2 right-1 -translate-y-1/2 rounded-sm p-1.5 text-subtle transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              {visible ? (
                <EyeOff className="size-4" aria-hidden />
              ) : (
                <Eye className="size-4" aria-hidden />
              )}
            </button>
          </div>
        </Field>
        <div className="flex items-center gap-2">
          <div className="flex flex-1 gap-1" aria-hidden>
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                className={cn('h-1 flex-1 rounded-pill transition-colors duration-300', index < score ? barTone : 'bg-line')}
              />
            ))}
          </div>
          <span className={cn('text-xs font-medium', textTone)}>{strength}</span>
        </div>
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {checks.map((check) => (
            <li
              key={check.label}
              className={cn('flex items-center gap-1 text-[11px]', check.ok ? 'text-success' : 'text-subtle')}
            >
              <Check className="size-3" aria-hidden />
              {check.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const SEARCH_ITEMS = [
  'Easy to Find',
  'Token Studio',
  'Theme Foundry',
  'Chart Kitchen',
  'Layer Manager',
  'Cursor Studio',
  'Grid Systems',
  'Overlay Kit',
]

function SearchInputState() {
  const [query, setQuery] = useState('token')
  const [loading, setLoading] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    if (query.length === 0) {
      setLoading(false)
      return
    }
    setLoading(true)
    timer.current = window.setTimeout(() => setLoading(false), 700)
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [query])

  const matches = SEARCH_ITEMS.filter((item) =>
    item.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field label="Search components" htmlFor="form-search">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <Input
              id="form-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Type to filter…"
              className="px-8 [&::-webkit-search-cancel-button]:hidden"
            />
            <span className="absolute top-1/2 right-1.5 -translate-y-1/2">
              {loading ? (
                <Spinner label="searching" />
              ) : query.length > 0 ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                  className="flex size-6 items-center justify-center rounded-sm text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              ) : null}
            </span>
          </div>
        </Field>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-subtle" role="status">
              {loading ? 'Searching…' : `${matches.length} of ${SEARCH_ITEMS.length} matches`}
            </span>
            {!loading && matches.length > 0 ? (
              <span className="text-subtle">Enter to open</span>
            ) : null}
          </div>
          <ul className="flex flex-col gap-0.5">
            {matches.slice(0, 2).map((item) => (
              <li
                key={item}
                className="flex animate-[atlas-fade-up_0.2s_ease-out] items-center justify-between gap-2 rounded-sm bg-surface-2/70 px-2 py-1 text-[12px] text-muted"
              >
                <span className="truncate">{item}</span>
                <Search className="size-3 shrink-0 text-subtle" aria-hidden />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

function TextareaCounter() {
  const limit = 120
  const [value, setValue] = useState('Ships the token pipeline and refreshes every preset.')

  const remaining = limit - value.length
  const tone = remaining === 0 ? 'text-danger' : remaining <= 24 ? 'text-warning' : 'text-subtle'

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field label="Release note" htmlFor="form-note" hint="Markdown is supported.">
          <Textarea
            id="form-note"
            rows={3}
            maxLength={limit}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="resize-none leading-relaxed"
          />
        </Field>
        <div className="flex items-center justify-between text-xs">
          <span className={cn('tabular-nums transition-colors', tone)} role="status">
            {remaining} characters left
          </span>
          <button
            type="button"
            onClick={() => setValue('')}
            className="font-medium text-primary transition-colors hover:text-primary/80"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  )
}

interface RegionGroup {
  group: string
  options: { value: string; label: string }[]
}

const REGION_GROUPS: RegionGroup[] = [
  {
    group: 'Americas',
    options: [
      { value: 'us-ca', label: 'United States' },
      { value: 'ca-qc', label: 'Canada' },
      { value: 'br-sp', label: 'Brazil' },
    ],
  },
  {
    group: 'Europe',
    options: [
      { value: 'eu-de', label: 'Germany' },
      { value: 'eu-nl', label: 'Netherlands' },
      { value: 'eu-pt', label: 'Portugal' },
    ],
  },
  {
    group: 'Asia Pacific',
    options: [
      { value: 'ap-jp', label: 'Japan' },
      { value: 'ap-sg', label: 'Singapore' },
      { value: 'ap-au', label: 'Australia' },
    ],
  },
]

function SelectGrouped() {
  const [value, setValue] = useState('')
  const picked = REGION_GROUPS.flatMap((group) => group.options).find(
    (option) => option.value === value,
  )

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl
          label="Billing region"
          hint={
            picked
              ? `Invoices are issued in ${picked.label}.`
              : 'Invoices are issued in the region you pick.'
          }
        >
          <SelectPrimitive.Root value={value} onValueChange={setValue}>
            <SelectPrimitive.Trigger
              aria-label="Billing region"
              className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 text-sm text-fg shadow-xs transition-colors outline-none hover:border-line-strong focus:border-primary focus:ring-2 focus:ring-primary/25 data-[placeholder]:text-subtle"
            >
              <span className="truncate">
                <SelectPrimitive.Value placeholder="Select a region" />
              </span>
              <SelectPrimitive.Icon asChild>
                <ChevronDown className="size-4 shrink-0 text-subtle" aria-hidden />
              </SelectPrimitive.Icon>
            </SelectPrimitive.Trigger>
            <SelectPrimitive.Portal>
              <SelectPrimitive.Content
                position="popper"
                sideOffset={6}
                className="atlas-glass z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md shadow-lg"
              >
                <SelectPrimitive.Viewport className="p-1">
                  {REGION_GROUPS.map((group) => (
                    <SelectPrimitive.Group key={group.group}>
                      <SelectPrimitive.Label className="px-2 py-1.5 text-[11px] font-medium tracking-wide text-subtle uppercase">
                        {group.group}
                      </SelectPrimitive.Label>
                      {group.options.map((option) => (
                        <SelectPrimitive.Item
                          key={option.value}
                          value={option.value}
                          className="relative flex cursor-pointer items-center rounded-sm py-1.5 pr-8 pl-2.5 text-sm text-muted outline-none select-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg"
                        >
                          <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                          <SelectPrimitive.ItemIndicator className="absolute right-2 flex items-center">
                            <Check className="size-3.5 text-primary" aria-hidden />
                          </SelectPrimitive.ItemIndicator>
                        </SelectPrimitive.Item>
                      ))}
                    </SelectPrimitive.Group>
                  ))}
                </SelectPrimitive.Viewport>
              </SelectPrimitive.Content>
            </SelectPrimitive.Portal>
          </SelectPrimitive.Root>
        </LabelledControl>
      </div>
    </div>
  )
}

const COMBO_ITEMS = [
  'Motion',
  'GSAP',
  'Radix UI',
  'Tailwind CSS',
  'Recharts',
  'ECharts',
  'Three.js',
  'React Aria',
  'Zustand',
  'D3',
]

function ComboboxFilter() {
  const [query, setQuery] = useState('ta')
  const [open, setOpen] = useState(true)
  const [active, setActive] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (needle === '') return COMBO_ITEMS
    return COMBO_ITEMS.filter((item) => item.toLowerCase().includes(needle))
  }, [query])

  useEffect(() => {
    setActive((previous) => (previous < matches.length ? previous : 0))
  }, [matches])

  const commit = (item: string): void => {
    setPicked(item)
    setQuery(item)
    setOpen(false)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      setActive((previous) => {
        if (matches.length === 0) return 0
        const delta = event.key === 'ArrowDown' ? 1 : -1
        return (previous + delta + matches.length) % matches.length
      })
      return
    }
    if (event.key === 'Enter') {
      if (!open) return
      event.preventDefault()
      const item = matches[active]
      if (item === undefined) return
      commit(item)
      return
    }
    if (event.key === 'Escape') setOpen(false)
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl
          label="Stack"
          hint={picked ? `Resolved to ${picked}.` : 'Type to filter, arrows to move, Enter to pick.'}
        >
          <div className="relative">
            <Input
              id="form-combobox"
              role="combobox"
              autoComplete="off"
              aria-expanded={open}
              aria-controls="form-combobox-list"
              aria-autocomplete="list"
              aria-activedescendant={
                open && matches[active] !== undefined ? `form-combobox-opt-${active}` : undefined
              }
              value={query}
              placeholder="Search libraries"
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
                setOpen(true)
              }}
              onKeyDown={onKeyDown}
              onFocus={() => setOpen(true)}
            />
            {open ? (
              <div
                id="form-combobox-list"
                role="listbox"
                aria-label="Stack suggestions"
                onMouseDown={(event) => event.preventDefault()}
                className="atlas-glass absolute inset-x-0 top-[calc(100%+4px)] z-30 max-h-40 overflow-y-auto rounded-md p-1 shadow-lg"
              >
                {matches.length === 0 ? (
                  <p className="px-2 py-3 text-center text-xs text-subtle" role="status">
                    No library matches “{query}”
                  </p>
                ) : (
                  <ul className="flex flex-col">
                    {matches.map((item, index) => (
                      <li key={item}>
                        <button
                          id={`form-combobox-opt-${index}`}
                          type="button"
                          role="option"
                          aria-selected={picked === item}
                          onMouseEnter={() => setActive(index)}
                          onClick={() => commit(item)}
                          className={cn(
                            'flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition-colors',
                            index === active
                              ? 'bg-primary-soft text-primary'
                              : 'text-muted hover:bg-surface-2 hover:text-fg',
                          )}
                        >
                          <span className="truncate">{item}</span>
                          {picked === item ? <Check className="size-3.5 shrink-0" aria-hidden /> : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>
        </LabelledControl>
      </div>
    </div>
  )
}

const ROLE_OPTIONS = ['Design', 'Engineering', 'Research', 'Marketing', 'Support', 'Finance']

function MultiSelectChips() {
  const [selected, setSelected] = useState<string[]>(['Design', 'Engineering'])
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(false)

  const toggle = (role: string): void => {
    setSelected((previous) =>
      previous.includes(role) ? previous.filter((item) => item !== role) : [...previous, role],
    )
  }

  const addDraft = (): void => {
    const value = draft.trim()
    setDraft('')
    if (value === '' || selected.includes(value)) return
    setSelected((previous) => [...previous, value])
  }

  const removeLast = (): void => {
    setSelected((previous) => previous.slice(0, -1))
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl label="Team roles">
          <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-1.5 shadow-xs transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25">
            {selected.map((role) => (
              <span
                key={role}
                className="inline-flex animate-[atlas-pop-in_0.18s_ease-out] items-center gap-1 rounded-pill border border-transparent bg-primary-soft py-0.5 pr-1 pl-2 text-xs font-medium text-primary"
              >
                {role}
                <button
                  type="button"
                  aria-label={`Remove ${role}`}
                  onClick={() => toggle(role)}
                  className="rounded-pill p-0.5 transition-colors hover:bg-primary/25"
                >
                  <X className="size-3" aria-hidden />
                </button>
              </span>
            ))}
            <input
              id="form-multi-draft"
              value={draft}
              placeholder={selected.length === 0 ? 'Add a role…' : ''}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addDraft()
                } else if (event.key === 'Backspace' && draft === '') {
                  removeLast()
                }
              }}
              className="h-6 min-w-20 flex-1 bg-transparent text-[13px] text-fg outline-none placeholder:text-subtle"
            />
          </div>
        </LabelledControl>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-subtle">{selected.length} selected</span>
          <Popover modal={false} open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button size="sm" variant="secondary">
                Browse roles
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-60 p-3">
              <p className="mb-2 text-[11px] font-medium tracking-wide text-subtle uppercase">
                Available roles
              </p>
              <ul className="flex flex-col gap-0.5">
                {ROLE_OPTIONS.map((role, index) => (
                  <li key={role}>
                    <label
                      htmlFor={`form-role-${index}`}
                      className="flex cursor-pointer items-center gap-2.5 rounded-sm px-1.5 py-1 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                    >
                      <Checkbox
                        id={`form-role-${index}`}
                        checked={selected.includes(role)}
                        onCheckedChange={() => toggle(role)}
                      />
                      {role}
                    </label>
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  )
}

const PERMISSIONS = ['View dashboards', 'Export data', 'Manage members', 'Billing', 'Delete workspace']

function CheckboxGroup() {
  const [selected, setSelected] = useState<string[]>(PERMISSIONS.slice(0, 2))
  const all = selected.length === PERMISSIONS.length
  const partial = selected.length > 0 && !all

  const toggle = (label: string): void => {
    setSelected((previous) =>
      previous.includes(label) ? previous.filter((item) => item !== label) : [...previous, label],
    )
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl label="Workspace permissions" hint={`${selected.length} of ${PERMISSIONS.length} granted`}>
          <ul className="flex flex-col divide-y divide-line rounded-md border border-line bg-surface">
            <li>
              <label
                htmlFor="form-perm-all"
                className="flex cursor-pointer items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
              >
                <Checkbox
                  id="form-perm-all"
                  indeterminate={partial}
                  checked={all}
                  onCheckedChange={() => setSelected(all ? [] : [...PERMISSIONS])}
                />
                Select all
              </label>
            </li>
            {PERMISSIONS.map((label, index) => (
              <li key={label}>
                <label
                  htmlFor={`form-perm-${index}`}
                  className="flex cursor-pointer items-center gap-2.5 px-2.5 py-1.5 text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  <Checkbox
                    id={`form-perm-${index}`}
                    checked={selected.includes(label)}
                    onCheckedChange={() => toggle(label)}
                  />
                  {label}
                </label>
              </li>
            ))}
          </ul>
        </LabelledControl>
      </div>
    </div>
  )
}

const PLANS = [
  { id: 'studio', name: 'Studio', detail: '1 seat · shared library', price: '$0' },
  { id: 'team', name: 'Team', detail: '5 seats · approvals', price: '$24' },
  { id: 'scale', name: 'Scale', detail: 'Unlimited · SSO', price: '$68' },
]

function RadioCardGroup() {
  const [value, setValue] = useState('team')
  const current = PLANS.find((plan) => plan.id === value)

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <RadioGroupPrimitive.Root
          value={value}
          onValueChange={setValue}
          aria-label="Plan"
          className="flex flex-col gap-1.5"
        >
          {PLANS.map((plan) => {
            const checked = plan.id === value
            return (
              <label
                key={plan.id}
                className={cn(
                  'flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 transition-[border-color,background-color,box-shadow] duration-200',
                  checked
                    ? 'border-primary bg-primary-soft/50 shadow-xs'
                    : 'border-line bg-surface hover:border-line-strong',
                )}
              >
                <RadioGroupPrimitive.Item
                  value={plan.id}
                  aria-label={`${plan.name} plan`}
                  className="flex size-4 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface transition-colors outline-none hover:border-primary data-[state=checked]:border-primary"
                >
                  <RadioGroupPrimitive.Indicator className="size-1.5 rounded-full bg-primary" />
                </RadioGroupPrimitive.Item>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium text-fg">{plan.name}</span>
                  <span className="block text-[11px] text-subtle">{plan.detail}</span>
                </span>
                <span
                  className={cn(
                    'shrink-0 font-mono text-[13px] font-medium tabular-nums',
                    checked ? 'text-primary' : 'text-muted',
                  )}
                >
                  {plan.price}
                </span>
              </label>
            )
          })}
        </RadioGroupPrimitive.Root>
        <p className="text-xs text-subtle" role="status">
          {current ? `${current.name} — ${current.price} per month` : 'No plan selected'}
        </p>
      </div>
    </div>
  )
}

const QUALITY_MARKS = [0, 25, 50, 75, 100]

function SliderValueBubble() {
  const [value, setValue] = useState<number[]>([42])
  const current = value[0] ?? 0

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl
          label="Export quality"
          hint={current >= 75 ? 'Lossless, larger files' : current >= 40 ? 'Balanced for web' : 'Fastest, lossy'}
        >
          <div className="pt-5">
            <div className="relative">
              <span
                aria-hidden
                className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 -translate-y-full rounded-xs bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary-fg shadow-sm transition-[left] duration-150"
                style={{ left: `${current}%` }}
              >
                {current}
              </span>
              <Slider
                aria-label="Export quality"
                min={0}
                max={100}
                step={1}
                value={value}
                onValueChange={setValue}
              />
            </div>
            <div className="relative mt-1.5 h-3" aria-hidden>
              {QUALITY_MARKS.map((mark) => (
                <span
                  key={mark}
                  style={{ left: `${mark}%` }}
                  className={cn(
                    'absolute top-0 h-2 w-px -translate-x-1/2 rounded-pill transition-colors',
                    mark <= current ? 'bg-primary/70' : 'bg-line',
                  )}
                />
              ))}
            </div>
            <div className="relative mt-0.5 h-3 text-[10px] text-subtle" aria-hidden>
              {QUALITY_MARKS.map((mark) => (
                <span
                  key={mark}
                  style={{ left: `${mark}%` }}
                  className={cn(
                    'absolute -translate-x-1/2 tabular-nums',
                    mark === 0 && 'translate-x-0',
                    mark === 100 && '-translate-x-full',
                  )}
                >
                  {mark}
                </span>
              ))}
            </div>
          </div>
        </LabelledControl>
      </div>
    </div>
  )
}

const RANGE_BINS = [14, 26, 38, 30, 46, 40, 54, 42, 28, 18]

function DualRangeSlider() {
  const [range, setRange] = useState<[number, number]>([30, 70])

  const onValueChange = (next: number[]): void => {
    if (next.length < 2) return
    setRange([next[0] ?? 0, next[1] ?? 100])
  }

  const [low, high] = range

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl
          label="Nightly rate"
          hint={`¥${low * 12} – ¥${high * 12} per night`}
        >
          <div className="flex h-10 items-end gap-1" aria-hidden>
            {RANGE_BINS.map((bin, index) => {
              const inRange = index >= 2 && index <= 7
              return (
                <span
                  key={index}
                  style={{ height: `${bin * 2}px` }}
                  className={cn(
                    'flex-1 rounded-t-xs transition-colors duration-300',
                    inRange ? 'bg-primary' : 'bg-surface-2',
                  )}
                />
              )
            })}
          </div>
          <div className="pt-3">
            <SliderPrimitive.Root
              aria-label="Nightly rate range"
              min={0}
              max={100}
              step={5}
              minStepsBetweenThumbs={2}
              value={range}
              onValueChange={onValueChange}
              className="relative flex h-5 w-full touch-none items-center select-none outline-none"
            >
              <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-pill bg-surface-2">
                <SliderPrimitive.Range className="absolute h-full bg-primary" />
              </SliderPrimitive.Track>
              {range.map((_thumb, index) => (
                <SliderPrimitive.Thumb
                  key={index}
                  aria-label={index === 0 ? 'Minimum rate' : 'Maximum rate'}
                  className="block size-4 rounded-full border-2 border-primary bg-bg shadow-sm transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                />
              ))}
            </SliderPrimitive.Root>
          </div>
        </LabelledControl>
      </div>
    </div>
  )
}

function OtpCodeInput() {
  const length = 6
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<'idle' | 'verifying' | 'verified'>('idle')
  const cells = useRef<Array<HTMLInputElement | null>>([])
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    if (code.length !== length) {
      setStatus('idle')
      return
    }
    setStatus('verifying')
    timer.current = window.setTimeout(() => setStatus('verified'), 900)
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [code, length])

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const setDigit = (index: number, digit: string): void => {
    setCode((previous) => {
      const chars = previous.split('')
      while (chars.length < length) chars.push('')
      if (index < 0 || index >= length) return previous
      chars[index] = digit
      return chars.join('')
    })
  }

  const focusCell = (index: number): void => {
    if (index < 0 || index >= length) return
    const cell = cells.current[index]
    if (!cell) return
    cell.focus()
    cell.select()
  }

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Backspace') {
      event.preventDefault()
      if (code[index] !== undefined && code[index] !== '') {
        setDigit(index, '')
        return
      }
      setDigit(index - 1, '')
      focusCell(index - 1)
      return
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusCell(index - 1)
      return
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusCell(index + 1)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      focusCell(index + 1)
    }
  }

  const onPaste = (event: ClipboardEvent<HTMLInputElement>): void => {
    event.preventDefault()
    const digits = event.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, length)
    setCode(digits)
    focusCell(digits.length)
  }

  const verified = status === 'verified'

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl
          label="Verification code"
          hint={
            verified
              ? 'Code accepted.'
              : status === 'verifying'
                ? 'Checking code…'
                : 'Paste the six digits from your email.'
          }
        >
          <div className="flex gap-1.5">
            {Array.from({ length }).map((_, index) => (
              <Input
                key={index}
                ref={(node) => {
                  cells.current[index] = node
                }}
                aria-label={`Digit ${index + 1} of ${length}`}
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                maxLength={1}
                value={code[index] ?? ''}
                onChange={(event) => {
                  const digit = event.target.value.replace(/\D/g, '').slice(-1)
                  setDigit(index, digit)
                  if (digit !== '') focusCell(index + 1)
                }}
                onKeyDown={(event) => onKeyDown(index, event)}
                onPaste={onPaste}
                onFocus={(event) => event.currentTarget.select()}
                className={cn(
                  'h-11 flex-1 px-0 text-center font-mono text-base',
                  verified && 'border-success focus:border-success focus:ring-success/25',
                )}
              />
            ))}
          </div>
        </LabelledControl>
        <div className="flex items-center justify-between text-xs">
          <span className="text-subtle">Expires in 09:41</span>
          {status === 'verifying' ? (
            <Spinner label="verifying code" />
          ) : verified ? (
            <Badge tone="success" size="sm">
              Verified
            </Badge>
          ) : (
            <button
              type="button"
              onClick={() => setCode('')}
              className="font-medium text-primary transition-colors hover:text-primary/80"
            >
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

const RATING_WORDS = ['Poor', 'Fair', 'Good', 'Great', 'Excellent']

function StarRatingHover() {
  const [value, setValue] = useState(3)
  const [preview, setPreview] = useState<number | null>(null)
  const shown = preview ?? value

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      setValue((previous) => Math.min(5, previous + 1))
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault()
      setValue((previous) => Math.max(1, previous - 1))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setValue(1)
    } else if (event.key === 'End') {
      event.preventDefault()
      setValue(5)
    }
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl label="Rate this update" hint="Arrow keys adjust the rating.">
          <div
            role="radiogroup"
            aria-label="Rating"
            tabIndex={0}
            onKeyDown={onKeyDown}
            onMouseLeave={() => setPreview(null)}
            className="flex w-fit items-center gap-1 rounded-md border border-line bg-surface px-2 py-1.5 shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= shown
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={value === star}
                  aria-label={`${star} star${star === 1 ? '' : 's'}`}
                  tabIndex={-1}
                  onClick={() => setValue(star)}
                  onMouseEnter={() => setPreview(star)}
                  onFocus={() => setPreview(star)}
                  onBlur={() => setPreview(null)}
                  className="rounded-xs p-0.5 transition-transform duration-200 hover:scale-110"
                >
                  <svg
                    viewBox="0 0 20 20"
                    className={cn(
                      'size-6 transition-colors duration-150',
                      filled ? 'fill-warning text-warning' : 'fill-transparent text-line-strong',
                      preview !== null && star <= shown && 'scale-110',
                    )}
                  >
                    <path d="M10 1.6l2.47 5.34 5.83.72-4.26 4.02 1.09 5.76L10 14.78l-5.13 2.66 1.09-5.76L1.7 7.66l5.83-.72z" />
                  </svg>
                </button>
              )
            })}
          </div>
        </LabelledControl>
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-fg" role="status">
            {RATING_WORDS[shown - 1] ?? ''}
            <span className="ml-1.5 font-mono text-subtle">{shown}/5</span>
          </span>
          <Badge tone={preview === null ? 'neutral' : 'warning'} size="sm">
            {preview === null ? 'Saved' : 'Preview'}
          </Badge>
        </div>
      </div>
    </div>
  )
}

const SETTING_ROWS = [
  { id: 'digest', label: 'Weekly digest', description: 'Usage summary every Monday.' },
  { id: 'mentions', label: 'Mentions', description: 'Notify when someone @mentions you.' },
  { id: 'releases', label: 'Release notes', description: 'Changelog and migration guides.' },
  { id: 'tips', label: 'Research invites', description: 'Occasional usability studies.' },
]

function SwitchSettingsGroup() {
  const [enabled, setEnabled] = useState<string[]>(['digest', 'mentions'])

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="w-full overflow-hidden rounded-lg border border-line bg-surface shadow-xs">
          <div className="flex items-center justify-between border-b border-line bg-surface-2/60 px-3 py-2">
            <span className="text-[13px] font-medium text-fg">Notifications</span>
            <Badge tone="primary" size="sm">
              {enabled.length} on
            </Badge>
          </div>
          <div className="divide-y divide-line">
            {SETTING_ROWS.map((row) => (
              <SwitchField
                key={row.id}
                className="px-3 py-2.5"
                label={row.label}
                description={row.description}
                checked={enabled.includes(row.id)}
                onCheckedChange={(next: boolean) => {
                  setEnabled((previous: string[]) =>
                    next
                      ? [...previous, row.id].filter((id, index, all) => all.indexOf(id) === index)
                      : previous.filter((id) => id !== row.id),
                  )
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const SWATCHES = [
  { id: 'primary', name: 'Primary', cssVar: '--atlas-primary', swatch: 'bg-primary' },
  { id: 'accent', name: 'Accent', cssVar: '--atlas-accent', swatch: 'bg-accent' },
  { id: 'info', name: 'Info', cssVar: '--atlas-info', swatch: 'bg-info' },
  { id: 'success', name: 'Success', cssVar: '--atlas-success', swatch: 'bg-success' },
  { id: 'warning', name: 'Warning', cssVar: '--atlas-warning', swatch: 'bg-warning' },
  { id: 'danger', name: 'Danger', cssVar: '--atlas-danger', swatch: 'bg-danger' },
  { id: 'neutral', name: 'Neutral', cssVar: '--atlas-border-strong', swatch: 'bg-line-strong' },
  { id: 'surface', name: 'Surface', cssVar: '--atlas-surface-2', swatch: 'bg-surface-2 ring-1 ring-line-strong ring-inset' },
]

function ColorSwatchPicker() {
  const [selected, setSelected] = useState(SWATCHES[1])
  const [opacity, setOpacity] = useState<number[]>([80])

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl
          label="Accent colour"
          hint={`var(${selected.cssVar})`}
        >
          <div className="grid grid-cols-4 gap-2">
            {SWATCHES.map((swatch) => {
              const active = swatch.id === selected.id
              return (
                <button
                  key={swatch.id}
                  type="button"
                  aria-label={swatch.name}
                  aria-pressed={active}
                  onClick={() => setSelected(swatch)}
                  className={cn(
                    'group flex flex-col items-center gap-1 rounded-md p-1 transition-colors hover:bg-surface-2',
                    active && 'bg-primary-soft/60',
                  )}
                >
                  <span
                    className={cn(
                      'size-7 rounded-md shadow-xs ring-offset-2 ring-offset-[var(--atlas-bg)] transition-all duration-200',
                      swatch.swatch,
                      active ? 'ring-2 ring-primary' : 'ring-0 group-hover:scale-105',
                    )}
                  />
                  <span
                    className={cn(
                      'max-w-full truncate text-[10px]',
                      active ? 'font-medium text-primary' : 'text-subtle',
                    )}
                  >
                    {swatch.name}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="mt-3 flex items-center gap-3 rounded-md border border-line bg-surface p-2">
            <span
              aria-hidden
              style={{
                backgroundColor: `var(${selected.cssVar})`,
                opacity: (opacity[0] ?? 100) / 100,
              }}
              className="size-10 shrink-0 rounded-md shadow-xs ring-1 ring-line ring-inset"
            />
            <div className="min-w-0 flex-1">
              <Slider
                aria-label={`${selected.name} opacity`}
                min={10}
                max={100}
                step={5}
                value={opacity}
                onValueChange={setOpacity}
              />
              <p className="mt-1.5 font-mono text-[11px] text-subtle">
                alpha {opacity[0] ?? 100}%
              </p>
            </div>
          </div>
        </LabelledControl>
      </div>
    </div>
  )
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const MAX_FILES = 4

function FileDropzone() {
  const [over, setOver] = useState(false)
  const [files, setFiles] = useState<File[]>([])

  const addFiles = (incoming: FileList | null): void => {
    if (!incoming) return
    setFiles((previous) => {
      const next = [...previous]
      for (const file of Array.from(incoming)) {
        if (next.length >= MAX_FILES) break
        if (next.some((existing) => existing.name === file.name && existing.size === file.size)) {
          continue
        }
        next.push(file)
      }
      return next
    })
  }

  const total = files.reduce((sum, file) => sum + file.size, 0)
  const full = files.length >= MAX_FILES

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <label
          htmlFor="form-file-input"
          onDragOver={(event) => {
            event.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault()
            setOver(false)
            addFiles(event.dataTransfer.files)
          }}
          className={cn(
            'flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed px-3 py-4 text-center transition-colors duration-200',
            over
              ? 'border-primary bg-primary-soft/60'
              : 'border-line bg-surface-2/40 hover:border-line-strong hover:bg-surface-2',
            'focus-within:border-primary focus-within:bg-primary-soft/40',
          )}
        >
          <input
            id="form-file-input"
            type="file"
            multiple
            accept="image/*,.pdf,.json"
            className="sr-only"
            onChange={(event) => addFiles(event.target.files)}
          />
          <span
            className={cn(
              'flex size-8 items-center justify-center rounded-full transition-colors',
              over ? 'bg-primary text-primary-fg' : 'bg-surface-2 text-subtle',
            )}
            aria-hidden
          >
            <FileText className="size-4" />
          </span>
          <span className="text-[13px] font-medium text-fg">
            {over ? 'Release to attach' : 'Drop files or browse'}
          </span>
          <span className="text-[11px] text-subtle">
            Images, PDF or JSON · up to {MAX_FILES} files
          </span>
        </label>
        {files.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${file.size}`}
                className="flex animate-[atlas-rise_0.22s_ease-out] items-center gap-2 rounded-md border border-line bg-surface px-2 py-1.5"
              >
                <FileText className="size-4 shrink-0 text-subtle" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-fg">{file.name}</span>
                  <span className="block text-[11px] text-subtle">{formatBytes(file.size)}</span>
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  onClick={() =>
                    setFiles((previous) => previous.filter((_, item) => item !== index))
                  }
                  className="rounded-sm p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-danger"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-subtle">
            {files.length} of {MAX_FILES} · {formatBytes(total)}
          </span>
          {full ? (
            <span className="font-medium text-warning">Limit reached</span>
          ) : files.length > 0 ? (
            <button
              type="button"
              onClick={() => setFiles([])}
              className="font-medium text-primary transition-colors hover:text-primary/80"
            >
              Remove all
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'form-field-hint-error',
    name: { zh: '标签输入与提示错误', en: 'Labelled Field With Hint And Error' },
    description: {
      zh: '用 Field 统一标签、提示与错误三态，错误出现时自动接管提示位置',
      en: 'A single Field slot that swaps hint text for an error message and keeps aria-invalid in sync',
    },
    category: 'form',
    tags: ['input', 'validation', 'field'],
    engines: ['radix', 'css'],
    deps: [],
    demo: FieldHintError,
  },
  {
    id: 'form-password-toggle',
    name: { zh: '密码显示切换', en: 'Password With Visibility Toggle' },
    description: {
      zh: '同一输入框切换明文与密文，并按规则实时计算强度分段',
      en: 'One input flips between masked and plain text while a rule set drives a live strength meter',
    },
    category: 'form',
    tags: ['input', 'state', 'password'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: PasswordToggle,
  },
  {
    id: 'form-search-input',
    name: { zh: '搜索框加载态', en: 'Search Input With Clear And Loading' },
    description: {
      zh: '防抖计时器驱动加载指示器，尾槽在清空按钮与旋转图标间切换',
      en: 'A debounced timer drives the trailing slot, which swaps between a clear button and a spinner',
    },
    category: 'form',
    tags: ['input', 'loading', 'filter'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: SearchInputState,
  },
  {
    id: 'form-textarea-counter',
    name: { zh: '字数统计文本域', en: 'Textarea With Live Counter' },
    description: {
      zh: '用 maxLength 兜底并在剩余字数逼近阈值时改变语义色',
      en: 'maxLength caps the value while the remaining budget shifts semantic colour near the limit',
    },
    category: 'form',
    tags: ['input', 'validation', 'counter'],
    engines: ['radix', 'css'],
    deps: [],
    demo: TextareaCounter,
  },
  {
    id: 'form-select-grouped',
    name: { zh: '分组下拉选择', en: 'Grouped Select' },
    description: {
      zh: '用 SelectGroup 与 SelectLabel 把长选项列表切成带标题的语义分组',
      en: 'SelectGroup and SelectLabel cut a long option list into titled semantic sections',
    },
    category: 'form',
    tags: ['select', 'grouping', 'popover'],
    engines: ['radix'],
    deps: ['@radix-ui/react-select', 'lucide-react'],
    demo: SelectGrouped,
  },
  {
    id: 'form-combobox-filter',
    name: { zh: '可搜索组合框', en: 'Filtering Combobox' },
    description: {
      zh: '组合框用 aria-activedescendant 做焦点漫游，方向键与回车完成选择',
      en: 'aria-activedescendant keeps DOM focus in the input while arrows and Enter drive the option list',
    },
    category: 'form',
    tags: ['combobox', 'filter', 'keyboard'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: ComboboxFilter,
  },
  {
    id: 'form-multi-select-chips',
    name: { zh: '多选标签组', en: 'Multi Select With Removable Chips' },
    description: {
      zh: '选中项渲染为可删标签，回车新增、退格删除末项，并可从浮层批量勾选',
      en: 'Selected values render as removable chips; Enter adds, Backspace drops the last, and a popover bulk-selects',
    },
    category: 'form',
    tags: ['selection', 'chips', 'keyboard'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: MultiSelectChips,
  },
  {
    id: 'form-checkbox-group',
    name: { zh: '复选框分组全选', en: 'Checkbox Group With Select All' },
    description: {
      zh: '父项在部分选中时进入 indeterminate 三态，全选只是批量写回状态',
      en: 'The parent enters the indeterminate state when partially selected, and select-all is a single bulk state write',
    },
    category: 'form',
    tags: ['selection', 'checkbox', 'grouping'],
    engines: ['radix', 'css'],
    deps: [],
    demo: CheckboxGroup,
  },
  {
    id: 'form-radio-card-group',
    name: { zh: '卡片式单选', en: 'Radio Group As Selectable Cards' },
    description: {
      zh: '把 radio 项拉伸成整卡可点区域，选中态由 data-state 直接驱动样式',
      en: 'Radio items are stretched into whole-card hit areas with data-state driving the selected styling',
    },
    category: 'form',
    tags: ['selection', 'radio', 'card'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-radio-group'],
    demo: RadioCardGroup,
  },
  {
    id: 'form-slider-value-bubble',
    name: { zh: '滑块气泡与刻度', en: 'Slider With Value Bubble And Marks' },
    description: {
      zh: '气泡用百分比绝对定位跟随滑块，刻度在轨道下方对齐同一坐标系',
      en: 'A percentage-positioned bubble tracks the thumb while ticks share the same coordinate system',
    },
    category: 'form',
    tags: ['slider', 'positioning', 'numeric'],
    engines: ['radix', 'css'],
    deps: [],
    demo: SliderValueBubble,
  },
  {
    id: 'form-range-dual-handle',
    name: { zh: '双端范围滑块', en: 'Dual Handle Range Slider' },
    description: {
      zh: '两个滑块共享一条区间轨道，并用 minStepsBetweenThumbs 保证最小间隔',
      en: 'Two thumbs share one range track, with minStepsBetweenThumbs enforcing a minimum gap',
    },
    category: 'form',
    tags: ['slider', 'range', 'numeric'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-slider'],
    demo: DualRangeSlider,
  },
  {
    id: 'form-otp-code',
    name: { zh: '验证码输入', en: 'One Time Code Input' },
    description: {
      zh: '分散的单元格自动前移焦点，粘贴自动分发数字，填满即触发校验',
      en: 'Split cells advance focus automatically, paste distributes digits, and a full code triggers verification',
    },
    category: 'form',
    tags: ['input', 'keyboard', 'validation'],
    engines: ['radix', 'css'],
    deps: [],
    demo: OtpCodeInput,
  },
  {
    id: 'form-star-rating',
    name: { zh: '悬停预览星级', en: 'Star Rating With Hover Preview' },
    description: {
      zh: '悬停值与已提交值分离，方向键在 radiogroup 内逐步调整评分',
      en: 'Preview value is kept separate from the committed value, with arrow keys stepping inside the radiogroup',
    },
    category: 'form',
    tags: ['rating', 'keyboard', 'svg'],
    engines: ['css', 'svg'],
    deps: [],
    demo: StarRatingHover,
  },
  {
    id: 'form-switch-settings',
    name: { zh: '开关设置组', en: 'Switch Settings Group' },
    description: {
      zh: '整行标签包裹开关，点击文字即可切换，标题栏汇总启用数量',
      en: 'Each row label wraps its switch so the text is the hit area, with the header counting enabled rows',
    },
    category: 'form',
    tags: ['switch', 'grouping', 'settings'],
    engines: ['radix', 'css'],
    deps: [],
    demo: SwitchSettingsGroup,
  },
  {
    id: 'form-color-swatch',
    name: { zh: '色板选择器', en: 'Token Colour Swatch Picker' },
    description: {
      zh: '色板只引用主题变量，并用独立滑块叠加透明度预览',
      en: 'Swatches only reference theme variables, and a separate slider previews the alpha layer',
    },
    category: 'form',
    tags: ['color', 'token', 'picker'],
    engines: ['css'],
    deps: [],
    demo: ColorSwatchPicker,
  },
  {
    id: 'form-file-dropzone',
    name: { zh: '文件拖放上传', en: 'File Upload Dropzone' },
    description: {
      zh: '拖放高亮由 dragover 状态驱动，重复文件按名称与体积去重',
      en: 'Drag-over state paints the zone while duplicates are rejected by name and size',
    },
    category: 'form',
    tags: ['upload', 'drag', 'state'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: FileDropzone,
  },
]

export default entries