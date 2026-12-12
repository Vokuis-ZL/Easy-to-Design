import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  Banknote,
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Globe,
  MapPin,
  Minus,
  PenLine,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Tag,
  TriangleAlert,
  User,
  X,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { Badge, Button, Kbd, Progress, Segmented, Separator, Spinner } from '@/components/ui/primitives'
import { Checkbox, Field, Input, Label, Rating, Select } from '@/components/ui/inputs'
import type { SelectOption } from '@/components/ui/inputs'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/overlays'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Steps } from '@/components/ui/data'
import { useReducedMotion } from '@/lib/hooks'
import { cn } from '@/lib/utils'

const FRAME = 'flex h-full w-full items-center justify-center p-4'
const BODY = 'flex w-full max-w-[19rem] flex-col gap-3'

function LabelledControl({
  label,
  hint,
  error,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  children: ReactNode
}) {
  return (
    <Label className="flex flex-col gap-1.5">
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

const WIZARD_STEPS = ['Account', 'Workspace', 'Review']

interface WizardValues {
  email: string
  workspace: string
  plan: string
}

const WIZARD_PLANS = [
  { value: 'studio', label: 'Studio' },
  { value: 'team', label: 'Team' },
  { value: 'scale', label: 'Scale' },
]

function MultiStepWizard() {
  const reduced = useReducedMotion()
  const [step, setStep] = useState(0)
  const [values, setValues] = useState<WizardValues>({
    email: '',
    workspace: 'atlas',
    plan: 'team',
  })
  const [error, setError] = useState('')

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())
  const workspaceOk = values.workspace.trim().length >= 3
  const planOk = values.plan !== ''
  const canContinue = step === 0 ? emailOk : step === 1 ? workspaceOk && planOk : true

  const goNext = (): void => {
    if (!canContinue) {
      setError(
        step === 0
          ? 'Enter a valid email to continue.'
          : 'Workspace name and plan are required.',
      )
      return
    }
    setError('')
    setStep((previous) => Math.min(WIZARD_STEPS.length - 1, previous + 1))
  }

  const update = (key: keyof WizardValues, value: string): void => {
    setValues((previous) => {
      const next: WizardValues = { ...previous }
      next[key] = value
      return next
    })
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex flex-col gap-2.5">
          <Steps steps={WIZARD_STEPS} current={step} />
          <Progress value={((step + 1) / WIZARD_STEPS.length) * 100} className="h-1" />
        </div>
        <div className="min-h-[8.25rem]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: reduced ? 0 : 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: reduced ? 0 : -12 }}
              transition={{ duration: reduced ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              {step === 0 ? (
                <Field
                  label="Work email"
                  htmlFor="form-wizard-email"
                  hint="The activation link lands here."
                  error={error}
                >
                  <Input
                    id="form-wizard-email"
                    type="email"
                    value={values.email}
                    onChange={(event) => {
                      update('email', event.target.value)
                      setError('')
                    }}
                    placeholder="you@studio.dev"
                  />
                </Field>
              ) : null}
              {step === 1 ? (
                <div className="flex flex-col gap-3">
                  <Field
                    label="Workspace name"
                    htmlFor="form-wizard-workspace"
                    hint="At least 3 characters."
                    error={error}
                  >
                    <Input
                      id="form-wizard-workspace"
                      value={values.workspace}
                      onChange={(event) => {
                        update('workspace', event.target.value)
                        setError('')
                      }}
                    />
                  </Field>
                  <LabelledControl label="Plan">
                    <Segmented
                      className="self-start"
                      size="sm"
                      value={values.plan}
                      onChange={(next) => update('plan', next)}
                      options={WIZARD_PLANS}
                    />
                  </LabelledControl>
                </div>
              ) : null}
              {step === 2 ? (
                <dl className="flex flex-col gap-2 rounded-md border border-line bg-surface p-3 text-[13px]">
                  {[
                    ['Email', values.email],
                    ['Workspace', values.workspace],
                    ['Plan', values.plan.toUpperCase()],
                  ].map(([term, detail]) => (
                    <div key={term} className="flex items-center justify-between gap-3">
                      <dt className="text-subtle">{term}</dt>
                      <dd className="truncate font-medium text-fg">{detail}</dd>
                    </div>
                  ))}
                  <p className="flex items-center gap-1.5 pt-1 text-[11px] text-success">
                    <CircleCheck className="size-3.5 shrink-0" aria-hidden />
                    Ready to create
                  </p>
                </dl>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button
            size="sm"
            variant="ghost"
            disabled={step === 0}
            onClick={() => {
              setError('')
              setStep((previous) => Math.max(0, previous - 1))
            }}
          >
            Back
          </Button>
          {step === WIZARD_STEPS.length - 1 ? (
            <Button
              size="sm"
              onClick={() => {
                setStep(0)
                setValues({ email: '', workspace: 'atlas', plan: 'team' })
                setError('')
              }}
            >
              Start over
            </Button>
          ) : (
            <Button size="sm" variant={canContinue ? 'primary' : 'outline'} onClick={goNext}>
              Continue
              <ArrowRight className="size-3.5" aria-hidden />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

type BlurKey = 'email' | 'username' | 'password'

const BLUR_FIELDS: {
  id: BlurKey
  label: string
  type: string
  placeholder: string
  hint: string
  validate: (value: string) => string | null
}[] = [
  {
    id: 'email',
    label: 'Email',
    type: 'email',
    placeholder: 'you@studio.dev',
    hint: 'Used for sign-in only.',
    validate: (value) => {
      const trimmed = value.trim()
      if (trimmed === '') return 'Email is required.'
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) ? null : 'Enter a valid email address.'
    },
  },
  {
    id: 'username',
    label: 'Username',
    type: 'text',
    placeholder: 'atlas',
    hint: '4–16 characters, letters and digits.',
    validate: (value) => {
      const trimmed = value.trim()
      if (trimmed === '') return 'Pick a username.'
      if (trimmed.length < 4) return 'Use at least 4 characters.'
      return /^[a-z0-9]{4,16}$/i.test(trimmed) ? null : 'Letters and digits only.'
    },
  },
  {
    id: 'password',
    label: 'Password',
    type: 'password',
    placeholder: '••••••••',
    hint: 'At least 8 characters.',
    validate: (value) =>
      value.length === 0 ? 'Password is required.' : value.length < 8 ? 'Use at least 8 characters.' : null,
  },
]

function InlineBlurValidation() {
  const [values, setValues] = useState<Record<BlurKey, string>>({
    email: '',
    username: '',
    password: '',
  })
  const [touched, setTouched] = useState<Record<BlurKey, boolean>>({
    email: false,
    username: false,
    password: false,
  })

  const markTouched = (key: BlurKey): void => {
    setTouched((previous) => {
      const next: Record<BlurKey, boolean> = { ...previous }
      next[key] = true
      return next
    })
  }

  const update = (key: BlurKey, value: string): void => {
    setValues((previous) => {
      const next: Record<BlurKey, string> = { ...previous }
      next[key] = value
      return next
    })
  }

  const validCount = BLUR_FIELDS.filter((field) => field.validate(values[field.id]) === null).length
  const allTouched = BLUR_FIELDS.every((field) => touched[field.id])

  return (
    <div className={FRAME}>
      <div className={BODY}>
        {BLUR_FIELDS.map((field) => {
          const message = field.validate(values[field.id])
          const show = touched[field.id]
          return (
            <Field
              key={field.id}
              label={field.label}
              htmlFor={`form-blur-${field.id}`}
              hint={field.hint}
              error={show && message !== null ? message : undefined}
            >
              <div className="relative">
                <Input
                  id={`form-blur-${field.id}`}
                  type={field.type}
                  value={values[field.id]}
                  placeholder={field.placeholder}
                  aria-invalid={show && message !== null}
                  onChange={(event) => update(field.id, event.target.value)}
                  onBlur={() => markTouched(field.id)}
                  className={cn(
                    show && message === null && 'border-success focus:border-success focus:ring-success/25',
                    'pr-9',
                  )}
                />
                {show && message === null ? (
                  <CircleCheck
                    className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-success"
                    aria-hidden
                  />
                ) : null}
              </div>
            </Field>
          )
        })}
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-subtle">Errors appear after blur</span>
          <Badge tone={allTouched && validCount === BLUR_FIELDS.length ? 'success' : 'neutral'} size="sm">
            {validCount}/{BLUR_FIELDS.length} valid
          </Badge>
        </div>
      </div>
    </div>
  )
}

const DEPENDENT_DATA: Record<string, { country: string; cities: string[]; offset: string }> = {
  jp: { country: 'Japan', cities: ['Tokyo', 'Osaka', 'Kyoto', 'Fukuoka'], offset: 'UTC+9' },
  de: { country: 'Germany', cities: ['Berlin', 'Munich', 'Hamburg', 'Cologne'], offset: 'UTC+1' },
  us: { country: 'United States', cities: ['New York', 'Austin', 'Seattle', 'Chicago'], offset: 'UTC−5' },
}

function DependentDropdown() {
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')

  const data = DEPENDENT_DATA[country]
  const countryOptions: SelectOption[] = Object.keys(DEPENDENT_DATA).map((key) => ({
    value: key,
    label: DEPENDENT_DATA[key]?.country ?? key,
  }))
  const cityOptions: SelectOption[] = (data?.cities ?? []).map((item) => ({ value: item, label: item }))

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl label="Country">
          <Select
            options={countryOptions}
            value={country === '' ? undefined : country}
            placeholder="Choose a country"
            onValueChange={(next) => {
              setCountry(next)
              setCity('')
            }}
          />
        </LabelledControl>
        <LabelledControl
          label="City"
          hint={
            data === undefined
              ? 'Pick a country to load its cities.'
              : city === ''
                ? `${cityOptions.length} cities available`
                : `${city}, ${data.country} · ${data.offset}`
          }
        >
          <Select
            options={cityOptions}
            value={city === '' ? undefined : city}
            placeholder="Choose a city"
            disabled={data === undefined}
            onValueChange={setCity}
          />
        </LabelledControl>
        <div className="flex items-center gap-1.5 text-[11px] text-subtle">
          <Globe className="size-3 shrink-0" aria-hidden />
          Changing the country clears the city
        </div>
      </div>
    </div>
  )
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const WEEKDAY_LABELS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

interface PickedDate {
  year: number
  month: number
  day: number
}

function DatePickerPopover() {
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [picked, setPicked] = useState<PickedDate | null>(null)
  const [focusDay, setFocusDay] = useState(1)
  const dayNodes = useRef<Record<number, HTMLButtonElement | null>>({})
  const today = useMemo(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() }
  }, [])

  const firstWeekday = (new Date(cursor.year, cursor.month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]

  const goToDay = (next: number, focus: boolean): void => {
    const clamped = Math.min(daysInMonth, Math.max(1, next))
    setFocusDay(clamped)
    if (!focus) return
    const node = dayNodes.current[clamped]
    if (node) node.focus()
  }

  const shiftMonth = (delta: number): void => {
    setCursor((previous) => {
      const date = new Date(previous.year, previous.month + delta, 1)
      return { year: date.getFullYear(), month: date.getMonth() }
    })
    setFocusDay(1)
  }

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      goToDay(focusDay + 1, true)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goToDay(focusDay - 1, true)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      goToDay(focusDay + 7, true)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      goToDay(focusDay - 7, true)
    } else if (event.key === 'Home') {
      event.preventDefault()
      goToDay(1, true)
    } else if (event.key === 'End') {
      event.preventDefault()
      goToDay(daysInMonth, true)
    } else if (event.key === 'PageUp') {
      event.preventDefault()
      shiftMonth(-1)
    } else if (event.key === 'PageDown') {
      event.preventDefault()
      shiftMonth(1)
    }
  }

  const label = picked
    ? `${MONTH_NAMES[picked.month] ?? ''} ${picked.day}, ${picked.year}`
    : 'Pick a date'

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl label="Release date" hint="Arrow keys move inside the grid.">
          <Popover modal={false} open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={cn(
                  'flex h-9 w-full items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 text-sm shadow-xs transition-colors outline-none hover:border-line-strong focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25',
                  picked === null ? 'text-subtle' : 'text-fg',
                )}
              >
                <span className="truncate">{label}</span>
                <CalendarDays className="size-4 shrink-0 text-subtle" aria-hidden />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-3">
              <div className="mb-2 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => shiftMonth(-1)}
                  className="flex size-6 items-center justify-center rounded-sm text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                </button>
                <span className="text-[13px] font-medium text-fg">
                  {MONTH_NAMES[cursor.month] ?? ''} {cursor.year}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => shiftMonth(1)}
                  className="flex size-6 items-center justify-center rounded-sm text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  <ChevronRight className="size-4" aria-hidden />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-0.5 text-center" role="group" aria-label="Weekdays">
                {WEEKDAY_LABELS.map((weekday) => (
                  <span key={weekday} className="text-[10px] font-medium text-subtle">
                    {weekday}
                  </span>
                ))}
              </div>
              <div
                role="group"
                aria-label={`${MONTH_NAMES[cursor.month] ?? ''} ${cursor.year}`}
                onKeyDown={onGridKeyDown}
                className="mt-1 grid grid-cols-7 gap-0.5"
              >
                {cells.map((day, index) =>
                  day === null ? (
                    <span key={`blank-${index}`} className="size-7" />
                  ) : (
                    <button
                      key={day}
                      type="button"
                      ref={(node) => {
                        dayNodes.current[day] = node
                      }}
                      aria-label={`${MONTH_NAMES[cursor.month] ?? ''} ${day}, ${cursor.year}`}
                      aria-current={
                        today.year === cursor.year &&
                        today.month === cursor.month &&
                        today.day === day
                          ? 'date'
                          : undefined
                      }
                      onFocus={() => setFocusDay(day)}
                      onClick={() => {
                        setPicked({ year: cursor.year, month: cursor.month, day })
                        setOpen(false)
                      }}
                      className={cn(
                        'size-7 rounded-sm font-mono text-[11px] tabular-nums transition-colors',
                        picked !== null &&
                          picked.year === cursor.year &&
                          picked.month === cursor.month &&
                          picked.day === day
                          ? 'bg-primary font-semibold text-primary-fg'
                          : 'text-muted hover:bg-surface-2 hover:text-fg',
                      )}
                    >
                      {day}
                    </button>
                  ),
                )}
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPicked(today)
                    setCursor({ year: today.year, month: today.month })
                    setFocusDay(today.day)
                    setOpen(false)
                  }}
                  className="text-[11px] font-medium text-primary transition-colors hover:text-primary/80"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setPicked(null)}
                  className="text-[11px] font-medium text-subtle transition-colors hover:text-fg"
                >
                  Clear
                </button>
              </div>
            </PopoverContent>
          </Popover>
        </LabelledControl>
      </div>
    </div>
  )
}

const TIME_PRESETS = [
  { value: 'morning', label: 'Morning', start: '09:00', end: '12:00' },
  { value: 'afternoon', label: 'Afternoon', start: '13:00', end: '17:30' },
  { value: 'evening', label: 'Evening', start: '18:00', end: '21:00' },
]

function toMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (match === null) return null
  const hours = Number(match[1] ?? 0)
  const minutes = Number(match[2] ?? 0)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null
  return hours * 60 + minutes
}

function formatDuration(total: number): string {
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  return `${hours}h ${minutes.toString().padStart(2, '0')}m`
}

function TimeRangeSelector() {
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('12:00')
  const [preset, setPreset] = useState('morning')

  const from = toMinutes(start)
  const to = toMinutes(end)
  const valid = from !== null && to !== null && to > from
  const duration = valid && from !== null && to !== null ? to - from : 0

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="grid grid-cols-2 gap-2">
          <Field label="From" htmlFor="form-time-start">
            <Input
              id="form-time-start"
              type="time"
              step={900}
              value={start}
              onChange={(event) => {
                setStart(event.target.value)
                setPreset('')
              }}
            />
          </Field>
          <Field
            label="To"
            htmlFor="form-time-end"
            error={end !== '' && !valid ? 'Must be after the start' : undefined}
          >
            <Input
              id="form-time-end"
              type="time"
              step={900}
              value={end}
              aria-invalid={end !== '' && !valid}
              onChange={(event) => {
                setEnd(event.target.value)
                setPreset('')
              }}
            />
          </Field>
        </div>
        <Segmented
          className="self-start"
          size="sm"
          value={preset}
          onChange={(next) => {
            setPreset(next)
            const match = TIME_PRESETS.find((item) => item.value === next)
            if (!match) return
            setStart(match.start)
            setEnd(match.end)
          }}
          options={TIME_PRESETS.map((item) => ({ value: item.value, label: item.label }))}
        />
        <div className="flex items-center justify-between rounded-md border border-line bg-surface px-2.5 py-2">
          <span className="flex items-center gap-1.5 text-[11px] text-subtle">
            <Clock className="size-3 shrink-0" aria-hidden />
            Duration
          </span>
          <Badge tone={valid ? 'primary' : 'danger'} size="sm">
            <span className="font-mono tabular-nums">{valid ? formatDuration(duration) : 'invalid'}</span>
          </Badge>
        </div>
      </div>
    </div>
  )
}

const TAG_POOL = ['motion', 'radix', 'tailwind', 'canvas', 'gsap', 'tokens', 'charts', 'a11y']
const MAX_TAGS = 5

function TagInput() {
  const [tags, setTags] = useState<string[]>(['motion', 'radix'])
  const [draft, setDraft] = useState('')
  const [active, setActive] = useState(-1)
  const [rejected, setRejected] = useState('')

  const add = (raw: string): void => {
    const value = raw.trim().toLowerCase().replace(/\s+/g, '-')
    if (value === '') return
    if (tags.includes(value)) {
      setRejected(`${value} is already added`)
      setDraft('')
      return
    }
    if (tags.length >= MAX_TAGS) {
      setRejected(`Up to ${MAX_TAGS} topics`)
      setDraft('')
      return
    }
    setTags((previous) => [...previous, value])
    setDraft('')
    setRejected('')
    setActive(-1)
  }

  const removeAt = (index: number): void => {
    setTags((previous) => previous.filter((_, item) => item !== index))
    setActive(-1)
  }

  const suggestions = TAG_POOL.filter(
    (item) => !tags.includes(item) && item.startsWith(draft.trim().toLowerCase()),
  ).slice(0, 4)

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field
          label="Topics"
          htmlFor="form-tag-input"
          hint={
            <>
              <Kbd>Enter</Kbd> add · <Kbd>←</Kbd> select · <Kbd>⌫</Kbd> remove
            </>
          }
          error={rejected === '' ? undefined : rejected}
        >
          <div
            className={cn(
              'flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border bg-surface px-2 py-1.5 shadow-xs transition-colors',
              rejected === '' ? 'border-line focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25' : 'border-danger',
            )}
          >
            {tags.map((item, index) => (
              <span
                key={item}
                className={cn(
                  'inline-flex items-center gap-1 rounded-pill py-0.5 pr-1 pl-2 text-xs font-medium transition-colors',
                  active === index ? 'bg-primary text-primary-fg' : 'bg-surface-2 text-muted',
                )}
              >
                {item}
                <button
                  type="button"
                  aria-label={`Remove ${item}`}
                  onClick={() => removeAt(index)}
                  className="rounded-pill p-0.5 transition-colors hover:bg-current/15"
                >
                  <X className="size-3" aria-hidden />
                </button>
              </span>
            ))}
            <input
              id="form-tag-input"
              value={draft}
              disabled={tags.length >= MAX_TAGS}
              placeholder={tags.length === 0 ? 'Add a topic…' : ''}
              onChange={(event) => {
                setDraft(event.target.value)
                setRejected('')
                setActive(-1)
              }}
              onPaste={(event) => {
                const text = event.clipboardData.getData('text')
                if (!text.includes(',') && !text.includes('\n')) return
                event.preventDefault()
                const parts = text
                  .split(/[,;\n]/)
                  .map((part) => part.trim().toLowerCase().replace(/\s+/g, '-'))
                  .filter((part) => part !== '')
                setTags((previous) => {
                  const next = [...previous]
                  for (const part of parts) {
                    if (next.length >= MAX_TAGS) break
                    if (next.includes(part)) continue
                    next.push(part)
                  }
                  return next
                })
                setDraft('')
                setRejected('')
                setActive(-1)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ',') {
                  event.preventDefault()
                  add(draft)
                } else if (event.key === 'Backspace' && draft === '') {
                  if (active >= 0) removeAt(active)
                  else if (tags.length > 0) {
                    setActive(tags.length - 1)
                    setDraft(tags[tags.length - 1] ?? '')
                  }
                } else if (event.key === 'ArrowLeft') {
                  event.preventDefault()
                  setActive((previous) => Math.max(0, previous - 1))
                } else if (event.key === 'ArrowRight' || event.key === 'Escape') {
                  event.preventDefault()
                  setActive(-1)
                }
              }}
              className="h-6 min-w-16 flex-1 bg-transparent text-[13px] text-fg outline-none placeholder:text-subtle disabled:cursor-not-allowed"
            />
          </div>
        </Field>
        {suggestions.length > 0 && draft !== '' ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {suggestions.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => add(item)}
                className="inline-flex items-center gap-1 rounded-pill border border-line bg-surface-2 px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-primary hover:text-primary"
              >
                <Plus className="size-3" aria-hidden />
                {item}
              </button>
            ))}
          </div>
        ) : null}
        <p className="flex items-center gap-1.5 text-[11px] text-subtle">
          <Tag className="size-3 shrink-0" aria-hidden />
          {tags.length} of {MAX_TAGS} topics
        </p>
      </div>
    </div>
  )
}

const ADDRESS_COUNTRIES = [
  { value: 'us', label: 'United States', pattern: /^\d{5}(-\d{4})?$/, sample: '94107' },
  { value: 'de', label: 'Germany', pattern: /^\d{5}$/, sample: '10115' },
  { value: 'jp', label: 'Japan', pattern: /^\d{3}-?\d{4}$/, sample: '100-0001' },
]

function AddressFormGroup() {
  const [country, setCountry] = useState('us')
  const [street, setStreet] = useState('1 Ferry Building')
  const [city, setCity] = useState('San Francisco')
  const [postal, setPostal] = useState('94107')
  const [postalTouched, setPostalTouched] = useState(false)

  const active = ADDRESS_COUNTRIES.find((item) => item.value === country)
  const postalError =
    postalTouched && active !== undefined && !active.pattern.test(postal.trim())
      ? `Expected ${active.sample}`
      : undefined

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl label="Country / region">
          <Select
            options={ADDRESS_COUNTRIES.map((item) => ({ value: item.value, label: item.label }))}
            value={country}
            onValueChange={setCountry}
          />
        </LabelledControl>
        <Field label="Street address" htmlFor="form-address-street">
          <Input
            id="form-address-street"
            value={street}
            onChange={(event) => setStreet(event.target.value)}
            autoComplete="address-line1"
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="City" htmlFor="form-address-city">
            <Input
              id="form-address-city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              autoComplete="address-level2"
            />
          </Field>
          <Field
            label="Postal code"
            htmlFor="form-address-postal"
            hint={active === undefined ? undefined : `e.g. ${active.sample}`}
            error={postalError}
          >
            <Input
              id="form-address-postal"
              value={postal}
              aria-invalid={postalError !== undefined}
              onChange={(event) => setPostal(event.target.value)}
              onBlur={() => setPostalTouched(true)}
              className="font-mono"
              autoComplete="postal-code"
            />
          </Field>
        </div>
        <p className="flex items-center gap-1.5 text-[11px] text-subtle">
          <MapPin className="size-3 shrink-0" aria-hidden />
          Pattern follows the selected country
        </p>
      </div>
    </div>
  )
}

const DIAL_CODES = [
  { value: 'us', label: 'US', dial: '+1', digits: 10, mask: 'us' },
  { value: 'cn', label: 'CN', dial: '+86', digits: 11, mask: 'cn' },
  { value: 'jp', label: 'JP', dial: '+81', digits: 10, mask: 'jp' },
]

function maskPhone(digits: string, mask: string): string {
  if (mask === 'us') {
    if (digits.length <= 3) return digits
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
  }
  if (mask === 'cn') {
    if (digits.length <= 3) return digits
    if (digits.length <= 7) return `${digits.slice(0, 3)} ${digits.slice(3)}`
    return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`
  }
  if (digits.length <= 3) return digits
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
}

function MaskedPhoneInput() {
  const [region, setRegion] = useState('us')
  const [digits, setDigits] = useState('4155550134')
  const [touched, setTouched] = useState(false)

  const active = DIAL_CODES.find((item) => item.value === region)
  const expected = active?.digits ?? 10
  const complete = digits.length === expected
  const error = touched && !complete ? `${expected} digits expected` : undefined

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Segmented
          className="self-start"
          size="sm"
          value={region}
          onChange={(next) => {
            setRegion(next)
            setDigits('')
          }}
          options={DIAL_CODES.map((item) => ({ value: item.value, label: item.label }))}
        />
        <Field
          label="Mobile number"
          htmlFor="form-phone"
          hint={
            complete
              ? 'Looks like a valid number.'
              : `${digits.length} of ${expected} digits entered`
          }
          error={error}
        >
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-subtle">
              {active?.dial ?? '+1'}
            </span>
            <Input
              id="form-phone"
              type="tel"
              inputMode="numeric"
              value={maskPhone(digits, active?.mask ?? 'us')}
              aria-invalid={error !== undefined}
              onChange={(event) => {
                const next = event.target.value.replace(/\D/g, '').slice(0, expected)
                setDigits(next)
                setTouched(false)
              }}
              onBlur={() => setTouched(true)}
              className={cn('pl-12 font-mono', complete && 'border-success focus:border-success focus:ring-success/25')}
            />
          </div>
        </Field>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-subtle">Digits are stored, formatting is cosmetic</span>
          {complete ? (
            <span className="flex items-center gap-1 font-medium text-success">
              <CircleCheck className="size-3" aria-hidden />
              Complete
            </span>
          ) : null}
        </div>
      </div>
    </div>
  )
}

const CURRENCIES = [
  { value: 'usd', symbol: '$', code: 'USD' },
  { value: 'eur', symbol: '€', code: 'EUR' },
  { value: 'jpy', symbol: '¥', code: 'JPY' },
]

function groupDigits(value: string): string {
  if (value === '') return ''
  return Number(value).toLocaleString('en-US')
}

function formatCents(cents: number): string {
  return (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function CurrencyInput() {
  const [currency, setCurrency] = useState('usd')
  const [digits, setDigits] = useState('128450')

  const active = CURRENCIES.find((item) => item.value === currency)
  const numeric = digits === '' ? 0 : Number(digits)

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Segmented
          className="self-start"
          size="sm"
          value={currency}
          onChange={setCurrency}
          options={CURRENCIES.map((item) => ({ value: item.value, label: item.code }))}
        />
        <Field label="Amount" htmlFor="form-currency" hint="Groups are applied while you type.">
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-subtle">
              {active?.symbol ?? '$'}
            </span>
            <Input
              id="form-currency"
              type="text"
              inputMode="numeric"
              value={groupDigits(digits)}
              onChange={(event) => setDigits(event.target.value.replace(/\D/g, '').slice(0, 12))}
              className="pl-8 text-right font-mono tabular-nums"
            />
          </div>
        </Field>
        <div className="flex items-center justify-between rounded-md border border-line bg-surface px-2.5 py-2 text-xs">
          <span className="flex items-center gap-1.5 text-subtle">
            <Banknote className="size-3.5 shrink-0" aria-hidden />
            Parsed value
          </span>
          <span className="font-mono font-medium tabular-nums text-fg">
            {numeric.toLocaleString('en-US')} {active?.code ?? 'USD'}
          </span>
        </div>
      </div>
    </div>
  )
}

function AmountTotal() {
  const [quantity, setQuantity] = useState(3)
  const [priceDigits, setPriceDigits] = useState('24900')
  const [tax, setTax] = useState('19')

  const unitCents = priceDigits === '' ? 0 : Number(priceDigits)
  const subtotal = unitCents * quantity
  const rate = Number(tax)
  const taxAmount = Math.round((subtotal * rate) / 100)
  const total = subtotal + taxAmount

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field label="Quantity" htmlFor="form-qty">
          <div className="flex items-center gap-2">
            <Button
              size="icon-sm"
              variant="secondary"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((previous) => Math.max(1, previous - 1))}
            >
              <Minus className="size-4" aria-hidden />
            </Button>
            <Input
              id="form-qty"
              type="number"
              min={1}
              max={99}
              value={quantity}
              onChange={(event) => {
                const next = Number(event.target.value)
                setQuantity(Number.isNaN(next) ? 1 : Math.min(99, Math.max(1, Math.round(next))))
              }}
              className="h-8 w-14 px-0 text-center font-mono tabular-nums"
            />
            <Button
              size="icon-sm"
              variant="secondary"
              aria-label="Increase quantity"
              onClick={() => setQuantity((previous) => Math.min(99, previous + 1))}
            >
              <Plus className="size-4" aria-hidden />
            </Button>
            <span className="ml-auto text-[11px] text-subtle">
              {unitCents > 0 ? `¥${formatCents(unitCents)} each` : 'Set a unit price'}
            </span>
          </div>
        </Field>
        <Field label="Unit price" htmlFor="form-unit-price" hint="Typed as cents, shown as yuan.">
          <Input
            id="form-unit-price"
            inputMode="numeric"
            value={groupDigits(priceDigits)}
            onChange={(event) => setPriceDigits(event.target.value.replace(/\D/g, '').slice(0, 8))}
            className="text-right font-mono tabular-nums"
          />
        </Field>
        <LabelledControl label="Tax rate">
          <Segmented
            className="self-start"
            size="sm"
            value={tax}
            onChange={setTax}
            options={[
              { value: '0', label: '0%' },
              { value: '7', label: '7%' },
              { value: '19', label: '19%' },
              { value: '25', label: '25%' },
            ]}
          />
        </LabelledControl>
        <div className="rounded-md border border-line bg-surface px-3 py-2.5">
          <div className="flex items-center justify-between text-xs text-subtle">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums">¥{formatCents(subtotal)}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-subtle">
            <span>Tax {rate}%</span>
            <span className="font-mono tabular-nums">¥{formatCents(taxAmount)}</span>
          </div>
          <Separator className="my-2" />
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-fg">Total</span>
            <span className="font-mono text-sm font-semibold tabular-nums text-primary">
              ¥{formatCents(total)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface SignaturePoint {
  x: number
  y: number
}

interface SignatureStroke {
  color: string
  points: SignaturePoint[]
}

const INK_COLORS = [
  { id: 'primary', name: 'Primary', cssVar: '--atlas-primary', swatch: 'bg-primary' },
  { id: 'ink', name: 'Ink', cssVar: '--atlas-fg', swatch: 'bg-fg' },
]

function readToken(cssVar: string): string {
  const styles = getComputedStyle(document.documentElement)
  const value = styles.getPropertyValue(cssVar).trim()
  return value === '' ? styles.getPropertyValue('--atlas-fg').trim() : value
}

function SignaturePad() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const strokesRef = useRef<SignatureStroke[]>([])
  const drawingRef = useRef(false)
  const repaintRef = useRef<(() => void) | null>(null)
  const [color, setColor] = useState(INK_COLORS[0])
  const [hasInk, setHasInk] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const host = canvas.parentElement
    if (!host) return

    const repaint = (): void => {
      const rect = host.getBoundingClientRect()
      const width = Math.max(1, Math.round(rect.width))
      const height = Math.max(1, Math.round(rect.height))
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio)
        canvas.height = Math.round(height * ratio)
      }
      const context = canvas.getContext('2d')
      if (!context) return
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.clearRect(0, 0, width, height)
      context.lineCap = 'round'
      context.lineJoin = 'round'
      context.lineWidth = 2.2
      for (const stroke of strokesRef.current) {
        const first = stroke.points[0]
        if (first === undefined) continue
        context.strokeStyle = readToken(stroke.color)
        context.beginPath()
        context.moveTo(first.x * width, first.y * height)
        for (const point of stroke.points.slice(1)) {
          context.lineTo(point.x * width, point.y * height)
        }
        if (stroke.points.length === 1) {
          context.lineTo(first.x * width + 0.6, first.y * height + 0.6)
        }
        context.stroke()
      }
    }

    repaintRef.current = repaint
    repaint()

    const observer = new ResizeObserver(repaint)
    observer.observe(host)
    return () => {
      observer.disconnect()
      repaintRef.current = null
    }
  }, [])

  useEffect(() => {
    const repaint = repaintRef.current
    if (!repaint) return
    repaint()
  }, [color])

  const toPoint = (event: ReactPointerEvent<HTMLCanvasElement>): SignaturePoint | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return null
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    }
  }

  const startStroke = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    const point = toPoint(event)
    if (!point) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drawingRef.current = true
    setHasInk(true)
    setSaved(false)
    strokesRef.current = [...strokesRef.current, { color: color.cssVar, points: [point] }]
    const repaint = repaintRef.current
    if (repaint) repaint()
  }

  const extendStroke = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (!drawingRef.current) return
    const point = toPoint(event)
    if (!point) return
    const strokes = strokesRef.current
    const last = strokes[strokes.length - 1]
    if (!last) return
    strokes[strokes.length - 1] = { color: last.color, points: [...last.points, point] }
    const repaint = repaintRef.current
    if (repaint) repaint()
  }

  const clear = (): void => {
    strokesRef.current = []
    drawingRef.current = false
    setHasInk(false)
    setSaved(false)
    const repaint = repaintRef.current
    if (repaint) repaint()
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <LabelledControl
          label="Signature"
          hint={saved ? 'Signature stored.' : 'Draw with a pointer, mouse or trackpad.'}
        >
          <div className="relative h-28 w-full overflow-hidden rounded-md border border-dashed border-line bg-surface-2/40">
            <canvas
              ref={canvasRef}
              aria-label="Signature canvas"
              className="size-full cursor-crosshair touch-none"
              onPointerDown={startStroke}
              onPointerMove={extendStroke}
              onPointerUp={() => {
                drawingRef.current = false
              }}
              onPointerCancel={() => {
                drawingRef.current = false
              }}
            >
              Draw your signature here.
            </canvas>
            {!hasInk ? (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 text-[11px] text-subtle">
                <PenLine className="size-3.5" aria-hidden />
                Empty signature pad
              </span>
            ) : null}
          </div>
        </LabelledControl>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Ink colour">
            {INK_COLORS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-label={`${item.name} ink`}
                aria-pressed={color.id === item.id}
                onClick={() => setColor(item)}
                className={cn(
                  'size-5 rounded-pill transition-transform duration-150 hover:scale-110',
                  item.swatch,
                  color.id === item.id
                    ? 'ring-2 ring-ring ring-offset-2 ring-offset-[var(--atlas-bg)]'
                    : 'ring-0',
                )}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="ghost" disabled={!hasInk} onClick={clear}>
              <RotateCcw className="size-3.5" aria-hidden />
              Clear
            </Button>
            <Button size="sm" disabled={!hasInk} onClick={() => setSaved(true)}>
              Accept
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

const SURVEY_SIZES = [
  { value: 'solo', label: 'Solo' },
  { value: 'small', label: '2–10' },
  { value: 'large', label: '11+' },
]

function SurveyBlock() {
  const [size, setSize] = useState('')
  const [score, setScore] = useState<number | null>(null)
  const [rating, setRating] = useState(0)

  const answered = [size !== '', score !== null, rating > 0].filter(Boolean).length

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-subtle uppercase">
            <Sparkles className="size-3" aria-hidden />
            Team survey
          </span>
          <Badge tone={answered === 3 ? 'success' : 'neutral'} size="sm">
            {answered}/3
          </Badge>
        </div>
        <Progress value={(answered / 3) * 100} className="h-1" />
        <fieldset className="flex flex-col gap-1.5">
          <legend className="text-[13px] font-medium text-fg">How large is your team?</legend>
          <div className="flex gap-1.5">
            {SURVEY_SIZES.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={size === option.value}
                onClick={() => setSize(option.value)}
                className={cn(
                  'flex-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors',
                  size === option.value
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line bg-surface text-muted hover:border-line-strong hover:text-fg',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="text-[13px] font-medium text-fg">
            How likely are you to recommend it?
          </legend>
          <div className="grid grid-cols-11 gap-0.5">
            {Array.from({ length: 11 }, (_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Score ${index}`}
                aria-pressed={score === index}
                onClick={() => setScore(index)}
                className={cn(
                  'h-6 rounded-xs font-mono text-[10px] tabular-nums transition-colors',
                  score === index
                    ? 'bg-primary font-semibold text-primary-fg'
                    : 'bg-surface-2 text-subtle hover:bg-elevated hover:text-fg',
                )}
              >
                {index}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-fg">Rate the onboarding</span>
          <Rating value={rating} onChange={setRating} />
        </div>
      </div>
    </div>
  )
}

function CollapsibleFormSections() {
  const [open, setOpen] = useState<string[]>(['profile'])
  const [handle, setHandle] = useState('atlas')
  const [digest, setDigest] = useState(true)
  const [twoFactor, setTwoFactor] = useState(false)

  const sections = [
    { id: 'profile', complete: handle.trim().length >= 3 },
    { id: 'digest', complete: digest },
    { id: 'security', complete: twoFactor },
  ]
  const done = sections.filter((section) => section.complete).length

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-fg">Account settings</span>
          <Badge tone={done === sections.length ? 'success' : 'primary'} size="sm">
            {done}/{sections.length} complete
          </Badge>
        </div>
        <Accordion
          type="multiple"
          value={open}
          onValueChange={(value) => setOpen(value)}
          className="overflow-hidden rounded-lg border border-line bg-surface px-3"
        >
          <AccordionItem value="profile">
            <AccordionTrigger className="py-3 text-[13px]">
              <span className="flex items-center gap-2">
                <User className="size-3.5 text-subtle" aria-hidden />
                Profile
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <Field label="Public handle" htmlFor="form-section-handle">
                <Input
                  id="form-section-handle"
                  value={handle}
                  onChange={(event) => setHandle(event.target.value)}
                />
              </Field>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="digest">
            <AccordionTrigger className="py-3 text-[13px]">
              <span className="flex items-center gap-2">
                <Bell className="size-3.5 text-subtle" aria-hidden />
                Notifications
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <label
                htmlFor="form-section-digest"
                className="flex cursor-pointer items-center justify-between gap-3 text-[13px] text-muted"
              >
                Weekly digest
                <Checkbox
                  id="form-section-digest"
                  checked={digest}
                  onCheckedChange={(next) => setDigest(next === true)}
                />
              </label>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="security">
            <AccordionTrigger className="py-3 text-[13px]">
              <span className="flex items-center gap-2">
                <Shield className="size-3.5 text-subtle" aria-hidden />
                Security
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <Field label="Recovery email" htmlFor="form-section-2fa" hint="Required for 2FA.">
                <Input
                  id="form-section-2fa"
                  type="email"
                  value={twoFactor ? 'verified@studio.dev' : ''}
                  placeholder="you@studio.dev"
                  onChange={(event) => setTwoFactor(event.target.value.length > 3)}
                />
              </Field>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  )
}

type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error'

function SaveStateIndicator() {
  const [title, setTitle] = useState('Easy to Find')
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [lastSaved, setLastSaved] = useState<string | null>(null)
  const debounce = useRef<number | null>(null)
  const reset = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (debounce.current !== null) window.clearTimeout(debounce.current)
      if (reset.current !== null) window.clearTimeout(reset.current)
    },
    [],
  )

  useEffect(() => {
    if (status !== 'dirty') return
    if (debounce.current !== null) window.clearTimeout(debounce.current)
    debounce.current = window.setTimeout(() => {
      setStatus('saving')
      debounce.current = window.setTimeout(() => {
        const ok = title.trim().length >= 3
        setStatus(ok ? 'saved' : 'error')
        if (ok) setLastSaved(new Date().toLocaleTimeString('en-GB'))
      }, 650)
    }, 600)
    return () => {
      if (debounce.current !== null) window.clearTimeout(debounce.current)
    }
  }, [status, title])

  useEffect(() => {
    if (status !== 'saved') return
    if (reset.current !== null) window.clearTimeout(reset.current)
    reset.current = window.setTimeout(() => setStatus('idle'), 2200)
    return () => {
      if (reset.current !== null) window.clearTimeout(reset.current)
    }
  }, [status])

  const indicator = {
    idle: { tone: 'neutral' as const, label: 'All changes saved', icon: null },
    dirty: { tone: 'neutral' as const, label: 'Unsaved changes', icon: null },
    saving: { tone: 'primary' as const, label: 'Saving…', icon: null },
    saved: { tone: 'success' as const, label: 'Saved', icon: CircleCheck },
    error: { tone: 'danger' as const, label: 'Title is too short', icon: TriangleAlert },
  }[status]
  const StatusIcon = indicator.icon

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field label="Project name" htmlFor="form-save-title" hint="Autosaves 600ms after typing stops.">
          <Input
            id="form-save-title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              setStatus('dirty')
            }}
          />
        </Field>
        <div
          role="status"
          aria-live="polite"
          className={cn(
            'flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs transition-colors',
            status === 'error'
              ? 'border-danger/30 bg-danger/10'
              : status === 'saved'
                ? 'border-success/30 bg-success/10'
                : 'border-line bg-surface',
          )}
        >
          <span className="flex items-center gap-1.5 text-muted">
            {status === 'saving' ? (
              <Spinner label="saving" />
            ) : StatusIcon ? (
              <StatusIcon
                className={cn(
                  'size-3.5 shrink-0',
                  status === 'saved' ? 'text-success' : 'text-danger',
                )}
                aria-hidden
              />
            ) : (
              <span
                className={cn(
                  'size-2 shrink-0 rounded-pill',
                  status === 'dirty' ? 'bg-warning' : 'bg-line-strong',
                )}
                aria-hidden
              />
            )}
            {indicator.label}
          </span>
          {lastSaved !== null && status !== 'error' ? (
            <span className="font-mono text-[11px] text-subtle">{lastSaved}</span>
          ) : null}
        </div>
        <Button
          size="sm"
          variant="secondary"
          block
          disabled={status === 'saving'}
          onClick={() => setStatus('dirty')}
        >
          {status === 'saving' ? 'Saving…' : 'Save now'}
        </Button>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'form-wizard-validation',
    name: { zh: '分步表单向导', en: 'Multi Step Wizard With Gate' },
    description: {
      zh: '每步独立校验，通过校验才解锁下一步，切换时用滑动淡入衔接',
      en: 'Each step validates on its own and only unlocks the next one, with a sliding fade between panels',
    },
    category: 'form',
    tags: ['wizard', 'validation', 'progress'],
    engines: ['motion', 'radix', 'css'],
    deps: ['motion', 'lucide-react'],
    demo: MultiStepWizard,
  },
  {
    id: 'form-inline-blur-validation',
    name: { zh: '失焦即时校验', en: 'Inline Validation On Blur' },
    description: {
      zh: 'touched 标记区分未触碰与已校验字段，错误只在离开输入框后出现',
      en: 'A touched flag separates untouched from validated fields so errors only appear after blur',
    },
    category: 'form',
    tags: ['validation', 'input', 'state'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: InlineBlurValidation,
  },
  {
    id: 'form-dependent-dropdown',
    name: { zh: '联动下拉选择', en: 'Dependent Country And City' },
    description: {
      zh: '上级选项变化时下级选项集重建，并清空已选的下级值',
      en: 'Changing the parent rebuilds the child option set and clears the stale child value',
    },
    category: 'form',
    tags: ['select', 'dependency', 'state'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: DependentDropdown,
  },
  {
    id: 'form-date-picker-popover',
    name: { zh: '浮层日期选择', en: 'Month Grid Date Picker' },
    description: {
      zh: '浮层里手写月网格，方向键漫游日期，PageUp 与 PageDown 翻月',
      en: 'A hand-built month grid inside a popover, with arrow-key roaming and PageUp/PageDown paging',
    },
    category: 'form',
    tags: ['date', 'popover', 'keyboard'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: DatePickerPopover,
  },
  {
    id: 'form-time-range',
    name: { zh: '时间段选择', en: 'Time Range Selector' },
    description: {
      zh: '两个时间输入解析为分钟数做区间校验，并实时算出时长',
      en: 'Two time inputs parse to minutes for range validation and a live duration readout',
    },
    category: 'form',
    tags: ['time', 'validation', 'numeric'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: TimeRangeSelector,
  },
  {
    id: 'form-tag-input-keyboard',
    name: { zh: '键盘标签输入', en: 'Tag Input With Keyboard Entry' },
    description: {
      zh: '回车与逗号提交、方向键选中、退格删除，并拦截粘贴批量拆分',
      en: 'Enter and comma commit, arrows select, Backspace deletes, and a pasted list is split apart',
    },
    category: 'form',
    tags: ['tags', 'keyboard', 'chips'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: TagInput,
  },
  {
    id: 'form-address-group',
    name: { zh: '地址表单组', en: 'Address Form Group' },
    description: {
      zh: '邮编校验规则随国家切换，示例格式直接写在提示里',
      en: 'The postal pattern swaps with the country and the sample format is surfaced as a hint',
    },
    category: 'form',
    tags: ['address', 'grouping', 'validation'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: AddressFormGroup,
  },
  {
    id: 'form-masked-phone',
    name: { zh: '格式化手机号', en: 'Masked Phone Number Input' },
    description: {
      zh: '只保存数字，格式在渲染层按区号分段拼接，切换区号即重置',
      en: 'Only digits are stored; the mask is composed at render time and resets when the dial code changes',
    },
    category: 'form',
    tags: ['input', 'mask', 'format'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: MaskedPhoneInput,
  },
  {
    id: 'form-currency-input',
    name: { zh: '千分位金额输入', en: 'Currency Input With Grouping' },
    description: {
      zh: '输入层只收数字，千分位与货币符号都在展示层拼接',
      en: 'The input only accepts digits, and grouping plus the symbol are composed at display time',
    },
    category: 'form',
    tags: ['currency', 'format', 'numeric'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: CurrencyInput,
  },
  {
    id: 'form-amount-total',
    name: { zh: '金额合计计算', en: 'Amount Selector With Computed Total' },
    description: {
      zh: '数量步进与税率分段控件共同驱动小计、税额与合计的推导',
      en: 'A quantity stepper and a tax segmented control feed one derivation for subtotal, tax and total',
    },
    category: 'form',
    tags: ['currency', 'numeric', 'computed'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: AmountTotal,
  },
  {
    id: 'form-signature-pad',
    name: { zh: '画布签名板', en: 'Canvas Signature Pad' },
    description: {
      zh: '笔画以归一化坐标保存，ResizeObserver 重算画布后仍能原样重绘',
      en: 'Strokes are stored in normalised coordinates so a ResizeObserver-driven canvas resize replays them intact',
    },
    category: 'form',
    tags: ['canvas', 'pointer', 'drawing'],
    engines: ['canvas', 'css'],
    deps: ['lucide-react'],
    demo: SignaturePad,
  },
  {
    id: 'form-survey-block',
    name: { zh: '问卷题块', en: 'Survey Questionnaire Block' },
    description: {
      zh: '单选、量表与星级共用一份已答计数，进度条由此推导',
      en: 'Chips, an eleven-point scale and a star rating share one answered count that drives the progress bar',
    },
    category: 'form',
    tags: ['survey', 'progress', 'selection'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: SurveyBlock,
  },
  {
    id: 'form-collapsible-sections',
    name: { zh: '可折叠表单分区', en: 'Collapsible Form Sections' },
    description: {
      zh: '手风琴分区各自持有字段状态，标题栏按完成度汇总进度',
      en: 'Each accordion section owns its field state and the header aggregates completion across them',
    },
    category: 'form',
    tags: ['grouping', 'collapse', 'form'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: CollapsibleFormSections,
  },
  {
    id: 'form-save-state-indicator',
    name: { zh: '保存状态指示', en: 'Save State Indicator' },
    description: {
      zh: '防抖后进入保存中再落库，状态色与图标按阶段切换并可自动复位',
      en: 'A debounce moves the field to saving, then to saved, with staged colour and an auto reset',
    },
    category: 'form',
    tags: ['state', 'loading', 'feedback'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: SaveStateIndicator,
  },
]

export default entries