import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, CircleAlert, Lock, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { Alert, Badge, Button, Kbd, Progress, Separator } from '@/components/ui/primitives'
import { Field, Input, Label, RadioGroup, RadioItem, Select, Slider } from '@/components/ui/inputs'
import { Steps, tableVariants } from '@/components/ui/data'
import { cn } from '@/lib/utils'

const FRAME = 'flex h-full w-full justify-center overflow-y-auto p-4'
const BODY = 'my-auto flex w-full max-w-[20rem] flex-col gap-3'
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i

function hexToRgb(hex: string): [number, number, number] | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return null
  const raw = match[1]
  const body = raw.length === 3 ? raw.replace(/[0-9a-f]/gi, (char) => char + char) : raw
  const value = Number.parseInt(body, 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function channelLuminance(channel: number): number {
  const srgb = channel / 255
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map(channelLuminance)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastRatio(a: number, b: number): number {
  const lighter = Math.max(a, b)
  const darker = Math.min(a, b)
  return (lighter + 0.05) / (darker + 0.05)
}

function cssColorToHex(value: string): string {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  const context = canvas.getContext('2d')
  if (!context) return ''
  context.fillStyle = value
  context.fillRect(0, 0, 1, 1)
  const data = context.getImageData(0, 0, 1, 1).data
  const channel = (offset: number): string => data[offset].toString(16).padStart(2, '0')
  return `#${channel(0)}${channel(1)}${channel(2)}`
}

const PALETTE = [
  { id: 'tokens', label: 'Colour tokens', group: 'Foundations' },
  { id: 'motion', label: 'Motion presets', group: 'Foundations' },
  { id: 'grid', label: 'Grid systems', group: 'Foundations' },
  { id: 'icons', label: 'Icon set', group: 'Foundations' },
  { id: 'charts', label: 'Chart themes', group: 'Data' },
  { id: 'tables', label: 'Data tables', group: 'Data' },
  { id: 'shell', label: 'App shell', group: 'Layout' },
  { id: 'overlays', label: 'Overlay kit', group: 'Components' },
]

function SearchShortcutField() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('cha')
  const commandKey =
    typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.userAgent) ? '⌘' : 'Ctrl'

  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      const focused = document.activeElement
      const typingElsewhere =
        focused instanceof HTMLInputElement ||
        focused instanceof HTMLTextAreaElement ||
        (focused instanceof HTMLElement && focused.isContentEditable)
      if (typingElsewhere && event.key !== 'Escape') return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const needle = query.trim().toLowerCase()
  const matches = PALETTE.filter((entry) => entry.label.toLowerCase().includes(needle))

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field
          label="Jump to anything"
          htmlFor="form2-search"
          hint={`${matches.length} of ${PALETTE.length} destinations`}
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <Input
              id="form2-search"
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && query !== '') {
                  event.preventDefault()
                  setQuery('')
                }
              }}
              placeholder="Search the library"
              className="pr-16"
            />
            <span className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-0.5">
              <Kbd>{commandKey}</Kbd>
              <Kbd>K</Kbd>
            </span>
          </div>
        </Field>
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-md border border-line">
          {matches.length === 0 ? (
            <li className="bg-surface px-3 py-4 text-center text-xs text-subtle">
              No destination matches “{query}”
            </li>
          ) : (
            matches.slice(0, 4).map((entry, index) => (
              <li
                key={entry.id}
                className={cn(
                  'flex items-center justify-between gap-3 bg-surface px-3 py-2 text-[13px]',
                  index === 0 && 'bg-primary-soft/40',
                )}
              >
                <span className="truncate text-fg">{entry.label}</span>
                <span className="shrink-0 text-[11px] text-subtle">{entry.group}</span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}

const MAIL_DOMAINS = [
  'atlas.studio',
  'gridfoundry.dev',
  'meridian.design',
  'northlight.co',
  'typeandfield.io',
]

function EmailDomainSuggest() {
  const [value, setValue] = useState('mara@gridf')
  const [touched, setTouched] = useState(false)

  const at = value.indexOf('@')
  const local = at === -1 ? value : value.slice(0, at)
  const domain = at === -1 ? '' : value.slice(at + 1)
  const hasTld = domain.includes('.')
  const valid = EMAIL_PATTERN.test(value)

  const suggestions = useMemo(() => {
    const needle = domain.trim().toLowerCase()
    if (needle === '') return MAIL_DOMAINS
    return MAIL_DOMAINS.filter((item) => item.startsWith(needle))
  }, [domain])

  const showSuggestions = at !== -1 && local.length > 0 && !hasTld && suggestions.length > 0

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field
          label="Billing email"
          htmlFor="form2-email"
          error={touched && !valid ? 'Enter a complete address, including the top-level domain.' : undefined}
          hint={valid ? 'Invoices and dunning notices go here.' : undefined}
        >
          <div className="relative">
            <Input
              id="form2-email"
              type="email"
              inputMode="email"
              value={value}
              aria-invalid={touched && !valid}
              onChange={(event) => setValue(event.target.value)}
              onBlur={() => setTouched(true)}
              placeholder="name@studio.com"
              autoComplete="email"
            />
            {at !== -1 ? (
              <span className="absolute top-1/2 right-2 -translate-y-1/2 rounded-xs bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted">
                {hasTld ? domain : `@${domain || '…'}`}
              </span>
            ) : null}
          </div>
        </Field>

        {showSuggestions ? (
          <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">
            {suggestions.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => {
                    setValue(`${local}@${item}`)
                    setTouched(true)
                  }}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  <span className="font-mono">{item}</span>
                  <span className="text-[11px] text-subtle">known</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex items-center justify-between text-[11px] text-subtle">
          <span>Local part: {local || '—'}</span>
          <span>{valid ? 'Deliverable' : 'Waiting for a domain'}</span>
        </div>
      </div>
    </div>
  )
}

const BLOCKLIST = new Set(['password', 'atlas1234', 'letmein99', 'qwertyui', 'motionatlas'])

const PASSWORD_RULES: { id: string; label: string; test: (value: string) => boolean }[] = [
  { id: 'length', label: 'At least 12 characters', test: (value) => value.length >= 12 },
  { id: 'case', label: 'Upper and lower case', test: (value) => /[a-z]/.test(value) && /[A-Z]/.test(value) },
  { id: 'digit', label: 'At least one digit', test: (value) => /[0-9]/.test(value) },
  { id: 'symbol', label: 'At least one symbol', test: (value) => /[^A-Za-z0-9]/.test(value) },
  { id: 'unique', label: 'Not repeated anywhere', test: (value) => new Set(value).size === value.length },
  { id: 'blocklist', label: 'Not a known breach', test: (value) => !BLOCKLIST.has(value.toLowerCase()) },
]

function PasswordRequirements() {
  const [value, setValue] = useState('Northlight-24')
  const results = PASSWORD_RULES.map((rule) => ({ ...rule, ok: rule.test(value) }))
  const passed = results.filter((rule) => rule.ok).length
  const ratio = Math.round((passed / PASSWORD_RULES.length) * 100)
  const complete = passed === PASSWORD_RULES.length
  const tone = ratio < 40 ? 'danger' : ratio < 80 ? 'warning' : 'success'

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-center justify-between">
          <Label htmlFor="form2-password">New passphrase</Label>
          <Badge tone={complete ? 'success' : 'neutral'} size="sm">
            {passed}/{PASSWORD_RULES.length}
          </Badge>
        </div>
        <Input
          id="form2-password"
          type="password"
          autoComplete="new-password"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="font-mono"
          aria-describedby="form2-password-rules"
        />
        <Progress value={ratio} tone={tone} className="h-1.5" />
        <ul id="form2-password-rules" className="grid gap-1.5 sm:grid-cols-2">
          {results.map((rule) => (
            <li key={rule.id} className="flex items-center gap-1.5 text-[11px]">
              <span
                className={cn(
                  'flex size-3.5 shrink-0 items-center justify-center rounded-full transition-colors',
                  rule.ok ? 'bg-success/20 text-success' : 'bg-surface-2 text-subtle',
                )}
              >
                {rule.ok ? <Check className="size-2.5" aria-hidden /> : <X className="size-2.5" aria-hidden />}
              </span>
              <span className={cn('truncate', rule.ok ? 'text-muted' : 'text-subtle')}>{rule.label}</span>
            </li>
          ))}
        </ul>
        <Button size="sm" block disabled={!complete}>
          {complete ? 'Rotate passphrase' : `${PASSWORD_RULES.length - passed} requirements left`}
        </Button>
      </div>
    </div>
  )
}

const DEMO_PIN = '4815'
const PIN_LENGTH = 4
const RESEND_SECONDS = 30

function PinCodeResend() {
  const [pin, setPin] = useState('')
  const [seconds, setSeconds] = useState(RESEND_SECONDS)
  const [attempts, setAttempts] = useState(3)
  const [status, setStatus] = useState<'idle' | 'checking' | 'error' | 'verified'>('idle')
  const cells = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    if (seconds <= 0) return
    const id = window.setInterval(() => setSeconds((previous) => Math.max(0, previous - 1)), 1000)
    return () => window.clearInterval(id)
  }, [seconds])

  useEffect(() => {
    if (pin.length !== PIN_LENGTH) return
    setStatus('checking')
    const verifyId = window.setTimeout(() => {
      if (pin === DEMO_PIN) {
        setStatus('verified')
        return
      }
      setStatus('error')
      setAttempts((previous) => Math.max(0, previous - 1))
    }, 650)
    const resetId = window.setTimeout(() => {
      setPin((current) => (current === DEMO_PIN ? current : ''))
      setStatus((current) => (current === 'error' ? 'idle' : current))
    }, 1600)
    return () => {
      window.clearTimeout(verifyId)
      window.clearTimeout(resetId)
    }
  }, [pin])

  const focusCell = (index: number): void => {
    const node = cells.current[index]
    if (node) node.focus()
  }

  const writeDigit = (index: number, raw: string): void => {
    const digit = raw.replace(/\D/g, '').slice(-1)
    const next = pin.padEnd(PIN_LENGTH, ' ').split('')
    next[index] = digit === '' ? ' ' : digit
    setPin(next.join('').replace(/\s/g, ''))
    if (digit !== '' && index < PIN_LENGTH - 1) focusCell(index + 1)
  }

  const resend = (): void => {
    setPin('')
    setSeconds(RESEND_SECONDS)
    setAttempts(3)
    setStatus('idle')
    focusCell(0)
  }

  const sweep = ((RESEND_SECONDS - seconds) / RESEND_SECONDS) * 360
  const locked = seconds > 0 || attempts === 0

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-fg">Confirm your number</span>
          <Badge tone={attempts <= 1 ? 'danger' : 'neutral'} size="sm">
            {attempts} attempts
          </Badge>
        </div>

        <div className="flex justify-center gap-2">
          {Array.from({ length: PIN_LENGTH }).map((_, index) => (
            <input
              key={index}
              ref={(node) => {
                cells.current[index] = node
              }}
              aria-label={`Digit ${index + 1}`}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={1}
              value={pin[index] ?? ''}
              onChange={(event) => writeDigit(index, event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Backspace' && !(pin[index] ?? '')) {
                  event.preventDefault()
                  if (index > 0) {
                    setPin(pin.slice(0, -1))
                    focusCell(index - 1)
                  }
                }
                if (event.key === 'ArrowLeft' && index > 0) focusCell(index - 1)
                if (event.key === 'ArrowRight' && index < PIN_LENGTH - 1) focusCell(index + 1)
              }}
              onPaste={(event) => {
                const digits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, PIN_LENGTH)
                if (digits.length === 0) return
                event.preventDefault()
                setPin(digits)
              }}
              className={cn(
                'size-11 rounded-md border bg-surface text-center font-mono text-lg text-fg shadow-xs transition-[border-color,box-shadow] outline-none focus:border-primary focus:ring-2 focus:ring-primary/25',
                status === 'error' ? 'border-danger' : 'border-line',
              )}
            />
          ))}
        </div>

        <p
          role="status"
          className={cn(
            'text-center text-[11px]',
            status === 'verified' ? 'text-success' : status === 'error' ? 'text-danger' : 'text-subtle',
          )}
        >
          {status === 'checking'
            ? 'Checking code…'
            : status === 'verified'
              ? 'Verified. Session resumed.'
              : status === 'error'
                ? 'That code did not match.'
                : `Any 4 digits — try ${DEMO_PIN}`}
        </p>

        <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface-2/60 px-3 py-2">
          <span className="flex items-center gap-2 text-[11px] text-muted">
            <span
              className="flex size-5 items-center justify-center rounded-full text-[9px] font-semibold text-primary-fg"
              style={{ background: `conic-gradient(var(--atlas-primary) ${sweep}deg, var(--atlas-surface-2) 0deg)` }}
              aria-hidden
            />
            {seconds > 0 ? `Resend in ${seconds}s` : 'Code expired'}
          </span>
          <Button
            size="xs"
            variant="outline"
            disabled={locked}
            onClick={resend}
            className="tabular-nums"
          >
            <RefreshCw className={status === 'checking' ? 'animate-[atlas-spin_0.9s_linear_infinite]' : ''} aria-hidden />
            Resend
          </Button>
        </div>
      </div>
    </div>
  )
}

const CURRENCIES = [
  { value: 'USD', label: 'USD — US dollar', rate: 1 },
  { value: 'EUR', label: 'EUR — Euro', rate: 0.92 },
  { value: 'GBP', label: 'GBP — Pound', rate: 0.79 },
  { value: 'JPY', label: 'JPY — Yen', rate: 151.4 },
]
const DEFAULT_CURRENCY = { value: 'USD', label: 'USD — US dollar', rate: 1 }

function AmountCurrencyPrefix() {
  const [currency, setCurrency] = useState('USD')
  const [amount, setAmount] = useState('248')
  const active = CURRENCIES.find((item) => item.value === currency) ?? DEFAULT_CURRENCY
  const parsed = Number.parseFloat(amount)
  const safeAmount = Number.isFinite(parsed) ? parsed : 0
  const outOfRange = safeAmount <= 0 || safeAmount > 100000

  const formatter = useMemo(
    () => new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }),
    [currency],
  )
  const symbol = useMemo(() => {
    const narrow = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
    })
    return narrow.formatToParts(0).find((part) => part.type === 'currency')?.value ?? ''
  }, [currency])

  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field label="Settlement currency" htmlFor="form2-currency">
          <Select
            options={CURRENCIES.map((item) => ({ value: item.value, label: item.label }))}
            value={currency}
            onValueChange={setCurrency}
            size="sm"
          />
        </Field>
        <Field
          label="Invoice total"
          htmlFor="form2-amount"
          error={outOfRange ? 'Enter a value between 0.01 and 100,000.' : undefined}
          hint={outOfRange ? undefined : `Stored as ${formatter.format(safeAmount)}`}
        >
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-subtle">
              {symbol}
            </span>
            <Input
              id="form2-amount"
              inputMode="decimal"
              value={amount}
              aria-invalid={outOfRange}
              onChange={(event) => setAmount(event.target.value.replace(/[^0-9.]/g, ''))}
              className="pl-8 font-mono tabular-nums"
            />
          </div>
        </Field>
        <dl className="grid gap-1.5 rounded-md border border-line bg-surface-2/50 p-3 text-[12px] sm:grid-cols-2">
          <div>
            <dt className="text-subtle">Rate vs USD</dt>
            <dd className="font-mono text-fg tabular-nums">{active.rate.toFixed(2)}</dd>
          </div>
          <div>
            <dt className="text-subtle">Base price</dt>
            <dd className="font-mono text-fg tabular-nums">{usd.format(safeAmount / active.rate)}</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}

const SEAT_POOL = 240

function PercentSliderInput() {
  const [percent, setPercent] = useState(18)

  const clamp = (value: number): number => Math.min(100, Math.max(0, Math.round(value * 2) / 2))
  const seats = Math.round((SEAT_POOL * percent) / 100)

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-end justify-between gap-3">
          <Label htmlFor="form2-percent-number">Rollout share</Label>
          <div className="flex items-center gap-1">
            <Input
              id="form2-percent-number"
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={percent}
              onChange={(event) => {
                const next = Number.parseFloat(event.target.value)
                setPercent(Number.isFinite(next) ? clamp(next) : 0)
              }}
              className="h-8 w-20 text-right font-mono text-[13px] tabular-nums"
            />
            <span className="text-[13px] text-subtle">%</span>
          </div>
        </div>

        <Slider
          value={[percent]}
          min={0}
          max={100}
          step={0.5}
          aria-label="Rollout percentage"
          onValueChange={(next) => setPercent(clamp(next[0] ?? 0))}
        />

        <div className="flex items-center gap-1">
          {[0, 25, 50, 75, 100].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setPercent(preset)}
              className={cn(
                'h-7 flex-1 rounded-sm border text-[11px] font-medium tabular-nums transition-colors',
                percent === preset
                  ? 'border-transparent bg-primary text-primary-fg'
                  : 'border-line bg-surface text-muted hover:border-line-strong hover:text-fg',
              )}
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="rounded-md border border-line bg-surface p-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] text-subtle">Seats released to canary</span>
            <span className="font-mono text-lg text-fg tabular-nums">{seats}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-surface-2">
            <div
              className="h-full rounded-pill bg-primary transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-subtle tabular-nums">
            {SEAT_POOL - seats} seats remain in the stable cohort.
          </p>
        </div>
      </div>
    </div>
  )
}

const COLOR_TOKENS = [
  { token: 'primary', className: 'bg-primary' },
  { token: 'accent', className: 'bg-accent' },
  { token: 'info', className: 'bg-info' },
  { token: 'success', className: 'bg-success' },
  { token: 'warning', className: 'bg-warning' },
  { token: 'danger', className: 'bg-danger' },
  { token: 'fg', className: 'bg-fg' },
  { token: 'surface-2', className: 'bg-surface-2' },
]

function ColorHexField() {
  const probeRef = useRef<HTMLSpanElement>(null)
  const [tokenHex, setTokenHex] = useState('')
  const [hex, setHex] = useState('')

  useEffect(() => {
    const node = probeRef.current
    if (!node) return
    const resolved = cssColorToHex(window.getComputedStyle(node).backgroundColor)
    if (resolved === '') return
    setTokenHex(resolved)
    setHex(resolved)
  }, [])

  const rgb = hexToRgb(hex)
  const wellFormed = rgb !== null
  const pickerValue = wellFormed ? hex.toLowerCase() : tokenHex
  const ratioOnLight = rgb ? contrastRatio(relativeLuminance(rgb), 1) : 0
  const ratioOnDark = rgb ? contrastRatio(relativeLuminance(rgb), 0) : 0
  const lightText = ratioOnLight >= ratioOnDark

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <span ref={probeRef} className="pointer-events-none absolute size-px opacity-0" aria-hidden />

        <Field
          label="Accent token"
          hint="Pick a theme token, then fine-tune its channel value."
        >
          <div className="flex flex-wrap gap-1.5">
            {COLOR_TOKENS.map((item) => (
              <button
                key={item.token}
                type="button"
                title={item.token}
                aria-label={`Use ${item.token}`}
                onClick={() => {
                  const node = probeRef.current
                  if (!node) return
                  node.className = `pointer-events-none absolute size-px opacity-0 ${item.className}`
                  const resolved = cssColorToHex(window.getComputedStyle(node).backgroundColor)
                  if (resolved !== '') setHex(resolved)
                }}
                className={cn(
                  'size-7 rounded-md border border-line shadow-xs transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none',
                  item.className,
                )}
              />
            ))}
          </div>
        </Field>

        <div className="flex items-center gap-3">
          <label className="relative size-12 shrink-0 overflow-hidden rounded-md border border-line shadow-xs">
            <input
              type="color"
              aria-label="Accent colour"
              value={pickerValue}
              onChange={(event) => setHex(event.target.value)}
              className="absolute -inset-2 size-[calc(100%+1rem)] cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <div className="min-w-0 flex-1">
            <Label htmlFor="form2-hex">Hex value</Label>
            <Input
              id="form2-hex"
              value={hex}
              spellCheck={false}
              onChange={(event) => setHex(event.target.value)}
              className={cn('mt-1.5 font-mono text-[13px] uppercase', !wellFormed && 'border-danger')}
              aria-invalid={!wellFormed}
            />
          </div>
        </div>

        {wellFormed ? (
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-md border border-line bg-surface p-2.5">
              <p className="text-subtle">On light</p>
              <p className="font-mono text-fg tabular-nums">{ratioOnLight.toFixed(2)}:1</p>
            </div>
            <div className="rounded-md border border-line bg-surface p-2.5">
              <p className="text-subtle">On dark</p>
              <p className="font-mono text-fg tabular-nums">{ratioOnDark.toFixed(2)}:1</p>
            </div>
            <p className="col-span-2 text-subtle">
              Best paired text is {lightText ? 'dark' : 'light'} ({Math.max(ratioOnLight, ratioOnDark).toFixed(1)}:1).
            </p>
          </div>
        ) : (
          <Alert tone="danger" title="Malformed hex value">
            Expected three or six hexadecimal digits, for example the token default.
          </Alert>
        )}
      </div>
    </div>
  )
}

const GRADIENT_TOKENS = [
  { value: 'var(--atlas-primary)', label: 'Primary' },
  { value: 'var(--atlas-accent)', label: 'Accent' },
  { value: 'var(--atlas-info)', label: 'Info' },
  { value: 'var(--atlas-success)', label: 'Success' },
  { value: 'var(--atlas-warning)', label: 'Warning' },
  { value: 'var(--atlas-danger)', label: 'Danger' },
  { value: 'var(--atlas-fg)', label: 'Foreground' },
  { value: 'var(--atlas-surface-2)', label: 'Surface 2' },
]

function GradientEditor() {
  const [from, setFrom] = useState('var(--atlas-primary)')
  const [to, setTo] = useState('var(--atlas-accent)')
  const [angle, setAngle] = useState(135)
  const [fromPos, setFromPos] = useState(0)
  const [toPos, setToPos] = useState(100)

  const stops = fromPos <= toPos ? [fromPos, toPos] : [toPos, fromPos]
  const css = `linear-gradient(${angle}deg, ${from} ${stops[0]}%, ${to} ${stops[1]}%)`
  const ordered = fromPos <= toPos
    ? `${from} ${stops[0]}%, ${to} ${stops[1]}%`
    : `${to} ${stops[0]}%, ${from} ${stops[1]}%`

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div
          className="h-20 w-full rounded-md border border-line shadow-xs"
          style={{ backgroundImage: css }}
          role="img"
          aria-label={`Gradient preview, ${angle} degrees`}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Stop A" htmlFor="form2-stop-a">
            <Select
              options={GRADIENT_TOKENS.map((token) => ({ value: token.value, label: token.label }))}
              value={from}
              onValueChange={setFrom}
              size="sm"
            />
          </Field>
          <Field label="Stop B" htmlFor="form2-stop-b">
            <Select
              options={GRADIENT_TOKENS.map((token) => ({ value: token.value, label: token.label }))}
              value={to}
              onValueChange={setTo}
              size="sm"
            />
          </Field>
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-subtle">Angle</span>
            <span className="font-mono text-fg tabular-nums">{angle}°</span>
          </div>
          <Slider
            value={[angle]}
            min={0}
            max={360}
            step={15}
            aria-label="Gradient angle"
            onValueChange={(next) => setAngle(next[0] ?? 0)}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="A position" htmlFor="form2-pos-a">
            <Input
              id="form2-pos-a"
              type="number"
              min={0}
              max={100}
              value={fromPos}
              onChange={(event) => {
                const next = Number.parseInt(event.target.value, 10)
                setFromPos(Number.isFinite(next) ? Math.min(100, Math.max(0, next)) : 0)
              }}
              className="h-8 text-right font-mono text-[13px] tabular-nums"
            />
          </Field>
          <Field label="B position" htmlFor="form2-pos-b">
            <Input
              id="form2-pos-b"
              type="number"
              min={0}
              max={100}
              value={toPos}
              onChange={(event) => {
                const next = Number.parseInt(event.target.value, 10)
                setToPos(Number.isFinite(next) ? Math.min(100, Math.max(0, next)) : 100)
              }}
              className="h-8 text-right font-mono text-[13px] tabular-nums"
            />
          </Field>
        </div>
        <pre className="atlas-code overflow-x-auto rounded-md border border-line bg-surface-2/60 p-2.5 font-mono text-[10px] leading-relaxed text-muted">
          <code>{`background: linear-gradient(${angle}deg, ${ordered});`}</code>
        </pre>
      </div>
    </div>
  )
}

const STEP_FIELDS = ['Account', 'Workspace', 'Review'] as const

function StepperForm() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('Easy to Find')
  const [email, setEmail] = useState('ops@atlas.studio')
  const [seats, setSeats] = useState('48')

  const seatCount = Number.parseInt(seats, 10)
  const seatOk = Number.isFinite(seatCount) && seatCount >= 1 && seatCount <= 500
  const gates = [name.trim().length >= 2, EMAIL_PATTERN.test(email) && seatOk, true]
  const gateOpen = gates[step] ?? false

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setStep((previous) => Math.min(STEP_FIELDS.length - 1, previous + 1))
  }

  return (
    <div className={FRAME}>
      <form className={BODY} onSubmit={submit} noValidate>
        <Steps steps={[...STEP_FIELDS]} current={step} />
        <div className="min-h-[9.5rem]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-3"
            >
              {step === 0 ? (
                <Field label="Account name" htmlFor="form2-step-name">
                  <Input
                    id="form2-step-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </Field>
              ) : null}
              {step === 1 ? (
                <>
                  <Field label="Owner email" htmlFor="form2-step-email">
                    <Input
                      id="form2-step-email"
                      type="email"
                      value={email}
                      aria-invalid={!EMAIL_PATTERN.test(email)}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </Field>
                  <Field
                    label="Seats"
                    htmlFor="form2-step-seats"
                    error={seatOk ? undefined : 'Between 1 and 500.'}
                  >
                    <Input
                      id="form2-step-seats"
                      type="number"
                      min={1}
                      max={500}
                      value={seats}
                      onChange={(event) => setSeats(event.target.value)}
                      className="tabular-nums"
                    />
                  </Field>
                </>
              ) : null}
              {step === 2 ? (
                <div className="flex flex-col gap-3">
                  <Alert tone="success" title="Ready to provision">
                    Everything below is derived from the two previous steps.
                  </Alert>
                  <dl className="grid gap-1.5 text-[12px] sm:grid-cols-2">
                    <div>
                      <dt className="text-subtle">Account</dt>
                      <dd className="truncate text-fg">{name || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-subtle">Owner</dt>
                      <dd className="truncate text-fg">{email || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-subtle">Seats</dt>
                      <dd className="font-mono text-fg tabular-nums">{seatOk ? seatCount : '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-subtle">Monthly</dt>
                      <dd className="font-mono text-fg tabular-nums">
                        ${((seatOk ? seatCount : 0) * 24).toFixed(2)}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
        <Separator />
        <div className="flex items-center justify-between gap-2">
          <Button
            size="sm"
            variant="ghost"
            disabled={step === 0}
            onClick={() => setStep((previous) => Math.max(0, previous - 1))}
          >
            Back
          </Button>
          <Button type="submit" size="sm" disabled={!gateOpen}>
            {step === STEP_FIELDS.length - 1 ? 'Create workspace' : 'Continue'}
          </Button>
        </div>
      </form>
    </div>
  )
}

const CYCLES = [
  { value: 'monthly', label: 'Monthly', note: 'Cancel any time. Invoiced on the 1st.', discount: 0 },
  { value: 'quarterly', label: 'Quarterly', note: 'One invoice every 90 days, up front.', discount: 0.05 },
  { value: 'annual', label: 'Annual', note: 'One invoice a year, two months free.', discount: 0.17 },
]

function FieldsetLegendRadio() {
  const [cycle, setCycle] = useState('annual')
  const listPrice = 4800
  const active = CYCLES.find((item) => item.value === cycle) ?? CYCLES[0]
  const term = active.value === 'annual' ? 12 : active.value === 'quarterly' ? 3 : 1
  const payable = Math.round(listPrice * term * (1 - active.discount))

  return (
    <div className={FRAME}>
      <form className={BODY} onSubmit={(event) => event.preventDefault()}>
        <fieldset className="flex flex-col gap-3 rounded-lg border border-line p-3">
          <legend className="px-1.5 text-[11px] font-medium tracking-wide text-subtle uppercase">
            Billing cycle
          </legend>
          <RadioGroup value={cycle} onValueChange={setCycle}>
            {CYCLES.map((item) => (
              <RadioItem key={item.value} value={item.value}>
                <span className="flex w-full items-baseline justify-between gap-3">
                  <span>{item.label}</span>
                  <span className="font-mono text-[11px] text-subtle tabular-nums">
                    −{Math.round(item.discount * 100)}%
                  </span>
                </span>
              </RadioItem>
            ))}
          </RadioGroup>
          <p className="rounded-sm bg-surface-2/60 px-2.5 py-2 text-[11px] text-muted">
            {active.note}
          </p>
        </fieldset>
        <dl className="grid gap-1.5 text-[12px] sm:grid-cols-2">
          <div>
            <dt className="text-subtle">Term</dt>
            <dd className="font-mono text-fg tabular-nums">{term} mo</dd>
          </div>
          <div>
            <dt className="text-subtle">Payable</dt>
            <dd className="font-mono text-fg tabular-nums">${payable.toLocaleString('en-US')}</dd>
          </div>
        </dl>
        <Button size="sm" block>
          Update subscription
        </Button>
      </form>
    </div>
  )
}

type IssueKey = 'workspace' | 'email' | 'seats'
interface Issue {
  field: IssueKey
  message: string
}

function ErrorSummary() {
  const [workspace, setWorkspace] = useState('at')
  const [email, setEmail] = useState('atlas.studio')
  const [seats, setSeats] = useState('900')
  const [issues, setIssues] = useState<Issue[]>([])
  const [attempt, setAttempt] = useState(0)
  const summaryRef = useRef<HTMLDivElement>(null)
  const fieldRefs = useRef<Record<IssueKey, HTMLInputElement | null>>({
    workspace: null,
    email: null,
    seats: null,
  })

  useEffect(() => {
    if (attempt === 0 || issues.length === 0) return
    summaryRef.current?.focus()
  }, [attempt, issues])

  const validate = (): Issue[] => {
    const found: Issue[] = []
    if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(workspace.trim())) {
      found.push({ field: 'workspace', message: 'Workspace slug must be 2–31 lowercase characters.' })
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      found.push({ field: 'email', message: 'Owner email is not a complete address.' })
    }
    const count = Number.parseInt(seats, 10)
    if (!Number.isFinite(count) || count < 1 || count > 500) {
      found.push({ field: 'seats', message: 'Seats must be a whole number between 1 and 500.' })
    }
    return found
  }

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const found = validate()
    setIssues(found)
    setAttempt((previous) => previous + 1)
  }

  const issueFor = (key: IssueKey): string | undefined =>
    issues.find((issue) => issue.field === key)?.message

  const invalid = (key: IssueKey): boolean => issueFor(key) !== undefined

  return (
    <div className={FRAME}>
      <form className={BODY} onSubmit={submit} noValidate>
        <div
          ref={summaryRef}
          tabIndex={-1}
          aria-live="polite"
          className={cn(
            'rounded-md border p-3 outline-none',
            issues.length > 0 ? 'border-danger/40 bg-danger/10' : 'border-transparent',
          )}
        >
          {issues.length > 0 ? (
            <>
              <p className="flex items-center gap-2 text-[13px] font-medium text-fg">
                <CircleAlert className="size-4 text-danger" aria-hidden />
                {issues.length} {issues.length === 1 ? 'problem' : 'problems'} stopped this submission
              </p>
              <ul className="mt-2 flex flex-col gap-1">
                {issues.map((issue) => (
                  <li key={issue.field}>
                    <button
                      type="button"
                      onClick={() => fieldRefs.current[issue.field]?.focus()}
                      className="flex w-full items-start gap-2 rounded-sm text-left text-[12px] text-muted transition-colors hover:bg-danger/10 hover:text-fg"
                    >
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-danger" aria-hidden />
                      {issue.message}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-[12px] text-subtle">
              Fix any field below and the summary stays hidden until the next attempt.
            </p>
          )}
        </div>

        <Field label="Workspace slug" htmlFor="form2-summary-slug" error={issueFor('workspace')}>
          <Input
            id="form2-summary-slug"
            ref={(node) => {
              fieldRefs.current.workspace = node
            }}
            value={workspace}
            aria-invalid={invalid('workspace')}
            onChange={(event) => setWorkspace(event.target.value)}
            className="font-mono"
          />
        </Field>
        <Field label="Owner email" htmlFor="form2-summary-email" error={issueFor('email')}>
          <Input
            id="form2-summary-email"
            ref={(node) => {
              fieldRefs.current.email = node
            }}
            type="email"
            value={email}
            aria-invalid={invalid('email')}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field label="Seats" htmlFor="form2-summary-seats" error={issueFor('seats')}>
          <Input
            id="form2-summary-seats"
            ref={(node) => {
              fieldRefs.current.seats = node
            }}
            type="number"
            value={seats}
            aria-invalid={invalid('seats')}
            onChange={(event) => setSeats(event.target.value)}
            className="tabular-nums"
          />
        </Field>
        <Button type="submit" size="sm" block>
          Create workspace
        </Button>
      </form>
    </div>
  )
}

interface Profile {
  name: string
  slug: string
  seats: number
}

const INITIAL_PROFILE: Profile = { name: 'Easy to Find', slug: 'easy-to-find', seats: 12 }

function UnsavedIndicator() {
  const [draft, setDraft] = useState<Profile>(INITIAL_PROFILE)
  const [saved, setSaved] = useState<Profile>(INITIAL_PROFILE)
  const [state, setState] = useState<'clean' | 'saving' | 'saved'>('clean')
  const timers = useRef<number[]>([])

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id))
      timers.current = []
    },
    [],
  )

  const dirty =
    draft.name !== saved.name || draft.slug !== saved.slug || draft.seats !== saved.seats

  useEffect(() => {
    if (!dirty) return
    const handler = (event: BeforeUnloadEvent): void => {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const commit = (): void => {
    setState('saving')
    timers.current.push(
      window.setTimeout(() => {
        setSaved(draft)
        setState('saved')
      }, 700),
    )
    timers.current.push(
      window.setTimeout(() => setState('clean'), 2400),
    )
  }

  const label = state === 'saving' ? 'Saving…' : state === 'saved' ? 'All changes saved' : dirty ? 'Unsaved changes' : 'Up to date'

  return (
    <div className={FRAME}>
      <form
        className={BODY}
        onSubmit={(event) => {
          event.preventDefault()
          commit()
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-fg">Workspace profile</span>
          <span
            role="status"
            className={cn(
              'flex items-center gap-1.5 text-[11px]',
              dirty && state !== 'saved' ? 'text-warning' : state === 'saved' ? 'text-success' : 'text-subtle',
            )}
          >
            <span
              className={cn(
                'size-1.5 rounded-full',
                dirty && state !== 'saved' ? 'bg-warning' : state === 'saved' ? 'bg-success' : 'bg-line-strong',
              )}
              aria-hidden
            />
            {label}
          </span>
        </div>
        <Field label="Display name" htmlFor="form2-dirty-name">
          <Input
            id="form2-dirty-name"
            value={draft.name}
            onChange={(event) => setDraft((previous) => ({ ...previous, name: event.target.value }))}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-[1fr_5rem]">
          <Field label="Slug" htmlFor="form2-dirty-slug">
            <Input
              id="form2-dirty-slug"
              value={draft.slug}
              onChange={(event) => setDraft((previous) => ({ ...previous, slug: event.target.value }))}
              className="font-mono"
            />
          </Field>
          <Field label="Seats" htmlFor="form2-dirty-seats">
            <Input
              id="form2-dirty-seats"
              type="number"
              min={1}
              value={draft.seats}
              onChange={(event) =>
                setDraft((previous) => ({ ...previous, seats: Number.parseInt(event.target.value, 10) || 0 }))
              }
              className="tabular-nums"
            />
          </Field>
        </div>
        <div className="flex items-center gap-2">
          <Button type="submit" size="sm" disabled={!dirty || state === 'saving'}>
            Save changes
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={!dirty}
            onClick={() => setDraft(saved)}
          >
            Discard
          </Button>
        </div>
      </form>
    </div>
  )
}

function DisabledForm() {
  const [locked, setLocked] = useState(true)
  const [approver, setApprover] = useState('finance')

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Alert
          tone="warning"
          icon={<Lock className="size-4 text-warning" aria-hidden />}
          title={locked ? 'Editing is locked' : 'Editing is unlocked'}
        >
          {locked
            ? 'Billing details freeze while the March invoice is open.'
            : 'Changes post to the ledger immediately.'}
        </Alert>

        <fieldset disabled={locked} className="flex flex-col gap-3">
          <Field label="Cost centre" htmlFor="form2-locked-cc" hint="Read-only while locked.">
            <Input id="form2-locked-cc" defaultValue="CC-4471" className="font-mono" />
          </Field>
          <Field label="Purchase order" htmlFor="form2-locked-po">
            <Input id="form2-locked-po" defaultValue="PO-2026-0318" className="font-mono" />
          </Field>
          <Field label="Approver" htmlFor="form2-locked-approver">
            <Select
              options={[
                { value: 'finance', label: 'Finance ops' },
                { value: 'legal', label: 'Legal' },
              ]}
              value={approver}
              onValueChange={setApprover}
              disabled={locked}
              size="sm"
            />
          </Field>
          <RadioGroup defaultValue="net30" aria-label="Payment terms" disabled>
            <RadioItem value="net30">Net 30</RadioItem>
            <RadioItem value="net60">Net 60</RadioItem>
          </RadioGroup>
          <Button block disabled>
            Save details
          </Button>
        </fieldset>

        <Button
          size="sm"
          variant={locked ? 'secondary' : 'outline'}
          onClick={() => setLocked((previous) => !previous)}
        >
          {locked ? 'Unlock for this demo' : 'Lock again'}
        </Button>
      </div>
    </div>
  )
}

const RECORD = {
  workspace: 'Easy to Find',
  owner: 'ops@atlas.studio',
  region: 'eu-west-1',
  seats: 48,
  retentionDays: 90,
  mrr: 1152,
}

function ReadonlyFormView() {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(RECORD)

  const rows: { label: string; value: string; numeric?: boolean }[] = [
    { label: 'Workspace', value: draft.workspace },
    { label: 'Owner', value: draft.owner },
    { label: 'Region', value: draft.region },
    { label: 'Seats', value: String(draft.seats), numeric: true },
    { label: 'Retention', value: `${draft.retentionDays} days`, numeric: true },
    { label: 'MRR', value: `$${draft.mrr.toLocaleString('en-US')}`, numeric: true },
  ]

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-fg">Billing settings</span>
          <Badge tone={editing ? 'primary' : 'neutral'} size="sm">
            {editing ? 'Editing' : 'Read only'}
          </Badge>
        </div>

        {editing ? (
          <>
            <Field label="Workspace" htmlFor="form2-ro-name">
              <Input
                id="form2-ro-name"
                value={draft.workspace}
                onChange={(event) => setDraft((previous) => ({ ...previous, workspace: event.target.value }))}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Seats" htmlFor="form2-ro-seats">
                <Input
                  id="form2-ro-seats"
                  type="number"
                  min={1}
                  value={draft.seats}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, seats: Number.parseInt(event.target.value, 10) || 0 }))
                  }
                  className="tabular-nums"
                />
              </Field>
              <Field label="Retention" htmlFor="form2-ro-retention">
                <Input
                  id="form2-ro-retention"
                  type="number"
                  min={1}
                  value={draft.retentionDays}
                  onChange={(event) =>
                    setDraft((previous) => ({
                      ...previous,
                      retentionDays: Number.parseInt(event.target.value, 10) || 0,
                    }))
                  }
                  className="tabular-nums"
                />
              </Field>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => setEditing(false)}>
                Apply
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDraft(RECORD)}>
                Reset
              </Button>
            </div>
          </>
        ) : (
          <>
            <dl className="divide-y divide-line overflow-hidden rounded-md border border-line">
              {rows.map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-3 px-3 py-2">
                  <dt className="text-[12px] text-subtle">{row.label}</dt>
                  <dd
                    className={cn(
                      'truncate text-[13px] text-fg',
                      row.numeric && 'font-mono tabular-nums',
                    )}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              Request edit access
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

function InlineFormRow() {
  const [value, setValue] = useState('')
  const [tags, setTags] = useState<string[]>(['design-tokens'])

  const add = (): void => {
    const next = value.trim()
    if (next === '' || tags.includes(next)) return
    setTags((previous) => [...previous, next])
    setValue('')
  }

  return (
    <div className={FRAME}>
      <form
        className="my-auto w-full max-w-[24rem] flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          add()
        }}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <Label htmlFor="form2-inline-tag">Add a filter tag</Label>
            <Input
              id="form2-inline-tag"
              value={value}
              placeholder="e.g. motion-presets"
              onChange={(event) => setValue(event.target.value)}
              className="mt-1.5"
            />
          </div>
          <Button type="submit" size="md" disabled={value.trim() === ''}>
            <Plus aria-hidden />
            Add
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
          <span className="text-[11px] text-subtle">{tags.length} active</span>
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-pill border border-line bg-surface-2 py-0.5 pr-1 pl-2.5 font-mono text-[11px] text-muted"
            >
              {tag}
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                onClick={() => setTags((previous) => previous.filter((item) => item !== tag))}
                className="flex size-4 items-center justify-center rounded-pill text-subtle transition-colors hover:bg-surface hover:text-danger"
              >
                <X className="size-3" aria-hidden />
              </button>
            </span>
          ))}
        </div>
      </form>
    </div>
  )
}

function ConditionalField() {
  const [plan, setPlan] = useState('team')
  const [seats, setSeats] = useState('12')
  const [domain, setDomain] = useState('atlas.studio')
  const [region, setRegion] = useState('eu-west-1')

  const showSeats = plan !== 'starter'
  const showSso = plan === 'enterprise'

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Field label="Plan" htmlFor="form2-plan">
          <Select
            options={[
              { value: 'starter', label: 'Starter — up to 5 seats' },
              { value: 'team', label: 'Team — shared components' },
              { value: 'enterprise', label: 'Enterprise — SSO and audit' },
            ]}
            value={plan}
            onValueChange={setPlan}
          />
        </Field>

        <AnimatePresence initial={false}>
          {showSeats ? (
            <motion.div
              key="seats"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <Field label="Licensed seats" htmlFor="form2-cond-seats" hint="Revealed because the plan is not Starter.">
                <Input
                  id="form2-cond-seats"
                  type="number"
                  min={5}
                  value={seats}
                  onChange={(event) => setSeats(event.target.value)}
                  className="tabular-nums"
                />
              </Field>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {showSso ? (
            <motion.div
              key="sso"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-3 overflow-hidden"
            >
              <Field label="SSO domain" htmlFor="form2-cond-domain">
                <Input
                  id="form2-cond-domain"
                  value={domain}
                  onChange={(event) => setDomain(event.target.value)}
                  className="font-mono"
                />
              </Field>
              <Field label="Data residency" htmlFor="form2-cond-region">
                <Select
                  options={[
                    { value: 'eu-west-1', label: 'Ireland' },
                    { value: 'us-east-1', label: 'Virginia' },
                    { value: 'ap-south-1', label: 'Mumbai' },
                  ]}
                  value={region}
                  onValueChange={setRegion}
                  size="sm"
                />
              </Field>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <p className="text-[11px] text-subtle">
          {showSso
            ? 'Two conditional groups are mounted.'
            : showSeats
              ? 'One conditional group is mounted.'
              : 'No conditional groups are mounted.'}
        </p>
      </div>
    </div>
  )
}

interface Redirect {
  key: number
  from: string
  to: string
}

const SEED_REDIRECTS: Redirect[] = [
  { key: 0, from: '/docs', to: '/library/components' },
  { key: 1, from: '/pricing', to: '/plans' },
  { key: 2, from: '/blog/*', to: '/notes' },
]
const MAX_REDIRECTS = 5

function RepeatingFieldGroup() {
  const [rules, setRules] = useState<Redirect[]>(SEED_REDIRECTS)
  const nextKey = useRef(3)

  const add = (): void => {
    setRules((previous) => {
      if (previous.length >= MAX_REDIRECTS) return previous
      const key = nextKey.current
      nextKey.current += 1
      return [...previous, { key, from: '', to: '' }]
    })
  }

  const update = (key: number, field: 'from' | 'to', value: string): void => {
    setRules((previous) =>
      previous.map((rule) => (rule.key === key ? { ...rule, [field]: value } : rule)),
    )
  }

  const remove = (key: number): void => {
    setRules((previous) => (previous.length <= 1 ? previous : previous.filter((rule) => rule.key !== key)))
  }

  const invalidCount = rules.filter((rule) => rule.from !== '' && !rule.from.startsWith('/')).length

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-fg">Redirect rules</span>
          <Badge tone={rules.length >= MAX_REDIRECTS ? 'warning' : 'neutral'} size="sm">
            {rules.length}/{MAX_REDIRECTS}
          </Badge>
        </div>

        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {rules.map((rule, index) => (
              <motion.li
                key={rule.key}
                layout
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-[1fr_1fr_auto] items-center gap-1.5"
              >
                <Input
                  aria-label={`Source path ${index + 1}`}
                  placeholder="/old-path"
                  value={rule.from}
                  onChange={(event) => update(rule.key, 'from', event.target.value)}
                  className="h-8 font-mono text-[13px]"
                />
                <Input
                  aria-label={`Target path ${index + 1}`}
                  placeholder="/new-path"
                  value={rule.to}
                  onChange={(event) => update(rule.key, 'to', event.target.value)}
                  className="h-8 font-mono text-[13px]"
                />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  disabled={rules.length <= 1}
                  aria-label={`Remove rule ${index + 1}`}
                  onClick={() => remove(rule.key)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        <p className="text-[11px] text-danger">{invalidCount} path must start with a slash.</p>

        <Button size="sm" variant="outline" disabled={rules.length >= MAX_REDIRECTS} onClick={add}>
          <Plus aria-hidden />
          Add rule
        </Button>
      </div>
    </div>
  )
}

interface Member {
  id: string
  name: string
  role: string
  seats: number
}

const SEED_MEMBERS: Member[] = [
  { id: 'm-01', name: 'Design systems', role: 'editor', seats: 12 },
  { id: 'm-02', name: 'Motion library', role: 'editor', seats: 6 },
  { id: 'm-03', name: 'Data platform', role: 'viewer', seats: 24 },
]

const ROLES = [
  { value: 'owner', label: 'Owner' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' },
]

function BulkEditTable() {
  const [baseline, setBaseline] = useState<Member[]>(SEED_MEMBERS)
  const [rows, setRows] = useState<Member[]>(SEED_MEMBERS)
  const [saving, setSaving] = useState(false)
  const timers = useRef<number[]>([])

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id))
      timers.current = []
    },
    [],
  )

  const changed = rows.filter((row) => {
    const before = baseline.find((item) => item.id === row.id)
    return before !== undefined && (before.role !== row.role || before.seats !== row.seats)
  })

  const patch = (id: string, field: 'role' | 'seats', value: string): void => {
    setRows((previous) =>
      previous.map((row) =>
        row.id === id ? { ...row, [field]: field === 'seats' ? Number.parseInt(value, 10) || 0 : value } : row,
      ),
    )
  }

  const save = (): void => {
    setSaving(true)
    timers.current.push(
      window.setTimeout(() => {
        setBaseline(rows)
        setSaving(false)
      }, 700),
    )
  }

  const dirtyIds = new Set(changed.map((row) => row.id))

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="overflow-hidden rounded-md border border-line">
          <table className={tableVariants.base}>
            <thead className="bg-surface-2/70">
              <tr>
                <th scope="col" className={tableVariants.head}>
                  Team
                </th>
                <th scope="col" className={tableVariants.head}>
                  Role
                </th>
                <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                  Seats
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className={cn(tableVariants.row, dirtyIds.has(row.id) && 'bg-primary-soft/40')}>
                  <td className="truncate px-3 py-1.5 text-[13px] text-fg">{row.name}</td>
                  <td className="px-2 py-1.5">
                    <Select
                      options={ROLES}
                      value={row.role}
                      onValueChange={(value) => patch(row.id, 'role', value)}
                      size="sm"
                      className="h-7 min-w-[6.5rem] text-[13px]"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <Input
                      aria-label={`Seats for ${row.name}`}
                      type="number"
                      min={0}
                      value={row.seats}
                      onChange={(event) => patch(row.id, 'seats', event.target.value)}
                      className="ml-auto h-7 w-16 text-right font-mono text-[13px] tabular-nums"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-subtle tabular-nums">
            {changed.length} of {rows.length} rows changed
          </span>
          <div className="flex items-center gap-1.5">
            <Button size="xs" variant="ghost" disabled={changed.length === 0} onClick={() => setRows(baseline)}>
              Revert
            </Button>
            <Button size="xs" loading={saving} disabled={changed.length === 0} onClick={save}>
              Apply
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'form2-search-shortcut',
    name: { zh: '带快捷键的行内搜索', en: 'Inline Search With Global Shortcut' },
    description: {
      zh: '全局 keydown 监听把焦点交给输入框，输入中转义键清空而不失焦',
      en: 'A window-level keydown listener hands focus to the field, and Escape clears the value without blurring',
    },
    category: 'form',
    tags: ['search', 'keyboard', 'shortcut'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: SearchShortcutField,
  },
  {
    id: 'form2-email-domain-suggest',
    name: { zh: '邮箱域名补全', en: 'Email Field With Domain Suggestion' },
    description: {
      zh: '按 @ 切分本地部分与域名，前缀匹配已知域名后合并回完整地址',
      en: 'The value is split on @, known domains are prefix-matched, and the pick is merged back into the address',
    },
    category: 'form',
    tags: ['input', 'suggestion', 'validation'],
    engines: ['css'],
    deps: [],
    demo: EmailDomainSuggest,
  },
  {
    id: 'form2-password-requirements',
    name: { zh: '口令规则清单', en: 'Password Requirements Checklist' },
    description: {
      zh: '每条规则独立求值，进度与提交按钮都由通过条数推导而非手写状态',
      en: 'Each rule evaluates independently and the meter plus submit gate are derived from the pass count',
    },
    category: 'form',
    tags: ['validation', 'checklist', 'password'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: PasswordRequirements,
  },
  {
    id: 'form2-pin-code-resend',
    name: { zh: '验证码输入与重发倒计时', en: 'Pin Entry With Resend Cooldown' },
    description: {
      zh: '倒计时用可清理的 interval 驱动，重发按钮在冷却期与次数耗尽时双重禁用',
      en: 'A cleanable interval drives the cooldown, and the resend button is gated by both the timer and remaining attempts',
    },
    category: 'form',
    tags: ['otp', 'timer', 'input'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: PinCodeResend,
  },
  {
    id: 'form2-amount-currency-prefix',
    name: { zh: '币种前缀金额输入', en: 'Amount Input With Currency Prefix' },
    description: {
      zh: '前缀符号由 Intl 格式化结果反查得到，汇率换算只在渲染期发生',
      en: 'The prefix symbol is recovered from Intl format parts and the rate conversion exists only at render time',
    },
    category: 'form',
    tags: ['numeric', 'currency', 'g11n'],
    engines: ['radix', 'css'],
    deps: [],
    demo: AmountCurrencyPrefix,
  },
  {
    id: 'form2-percent-slider-input',
    name: { zh: '百分比滑块与数值联动', en: 'Percentage Slider Synced With Number Input' },
    description: {
      zh: '滑块与输入框共享一个带吸附与夹取的状态，两侧写入都经过同一归一化函数',
      en: 'Slider and number field share one snapping state and both write paths run the same normaliser',
    },
    category: 'form',
    tags: ['slider', 'numeric', 'sync'],
    engines: ['radix', 'css'],
    deps: [],
    demo: PercentSliderInput,
  },
  {
    id: 'form2-color-hex',
    name: { zh: '主题色与十六进制联动', en: 'Token Colour With Hex Field' },
    description: {
      zh: '令牌色先经计算样式还原为通道值，再反推最合适的对比文字方向',
      en: 'Token colours are resolved through computed style into channel values, then scored against both backgrounds',
    },
    category: 'form',
    tags: ['color', 'token', 'accessibility'],
    engines: ['css'],
    deps: [],
    demo: ColorHexField,
  },
  {
    id: 'form2-gradient-two-stop',
    name: { zh: '双色标渐变编辑器', en: 'Two Stop Gradient Editor' },
    description: {
      zh: '两端颜色只引用变量名，位置交换后按升序重排再拼出可复制的 CSS',
      en: 'Both stops reference variables by name, are re-sorted on swap, and compose a copyable CSS declaration',
    },
    category: 'form',
    tags: ['color', 'gradient', 'editor'],
    engines: ['radix', 'css'],
    deps: [],
    demo: GradientEditor,
  },
  {
    id: 'form2-stepper-form',
    name: { zh: '分步表单与进度指示', en: 'Multi Step Form With Progress Indicator' },
    description: {
      zh: '每步单独持有一个校验门禁，未通过时下一步按钮保持禁用',
      en: 'Each step owns one validation gate and the continue button stays disabled until that gate passes',
    },
    category: 'form',
    tags: ['steps', 'validation', 'motion'],
    engines: ['radix', 'motion', 'css'],
    deps: ['motion'],
    demo: StepperForm,
  },
  {
    id: 'form2-fieldset-legend-radio',
    name: { zh: '带图例的单选字段集', en: 'Fieldset With Legend And Radio Group' },
    description: {
      zh: '原生 fieldset 与 legend 承担语义分组，选项说明与应付金额同源计算',
      en: 'A native fieldset and legend carry the semantic grouping while option notes and totals derive from one value',
    },
    category: 'form',
    tags: ['field', 'radio', 'pricing'],
    engines: ['radix', 'css'],
    deps: [],
    demo: FieldsetLegendRadio,
  },
  {
    id: 'form2-error-summary',
    name: { zh: '表单顶部错误摘要', en: 'Error Summary Above The Form' },
    description: {
      zh: '提交后统一收集错误，焦点移到摘要，每条摘要再把焦点送回对应字段',
      en: 'Errors are collected on submit, focus moves to the summary, and each entry returns focus to its field',
    },
    category: 'form',
    tags: ['validation', 'focus', 'accessibility'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: ErrorSummary,
  },
  {
    id: 'form2-unsaved-indicator',
    name: { zh: '未保存状态指示', en: 'Unsaved Changes Indicator' },
    description: {
      zh: '脏状态由基线快照比较得出，并同时驱动指示点与 beforeunload 守卫',
      en: 'Dirtiness comes from comparing against a baseline snapshot and drives both the dot and a beforeunload guard',
    },
    category: 'form',
    tags: ['state', 'lifecycle', 'indicator'],
    engines: ['css'],
    deps: [],
    demo: UnsavedIndicator,
  },
  {
    id: 'form2-disabled-form',
    name: { zh: '整表禁用状态', en: 'Disabled Form State' },
    description: {
      zh: 'fieldset 一次禁用全部原生控件，端口组件仍需显式传入 disabled',
      en: 'One fieldset disables every native control, while portalled components still need the prop passed explicitly',
    },
    category: 'form',
    tags: ['state', 'disabled', 'form'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: DisabledForm,
  },
  {
    id: 'form2-readonly-form-view',
    name: { zh: '表单只读视图', en: 'Read Only View Of A Form' },
    description: {
      zh: '同一份状态在定义列表与输入控件之间切换，数值列始终使用等宽数字',
      en: 'One state renders either a definition list or inputs, and numeric columns keep tabular figures in both',
    },
    category: 'form',
    tags: ['readonly', 'layout', 'state'],
    engines: ['css'],
    deps: [],
    demo: ReadonlyFormView,
  },
  {
    id: 'form2-inline-form-row',
    name: { zh: '紧凑单行表单', en: 'Compact Inline Form Row' },
    description: {
      zh: '一行内完成标签、输入与提交，窄屏回落为堆叠并保持提交语义',
      en: 'Label, input and submit share one row that collapses on narrow widths while keeping submit semantics',
    },
    category: 'form',
    tags: ['layout', 'inline', 'responsive'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: InlineFormRow,
  },
  {
    id: 'form2-conditional-field',
    name: { zh: '条件字段显隐', en: 'Conditional Field By Selection' },
    description: {
      zh: '派生布尔量决定挂载与否，出场用高度动画避免布局跳变',
      en: 'A derived boolean decides mounting and a height animation absorbs the layout jump',
    },
    category: 'form',
    tags: ['conditional', 'motion', 'select'],
    engines: ['radix', 'motion', 'css'],
    deps: ['motion'],
    demo: ConditionalField,
  },
  {
    id: 'form2-repeating-field-group',
    name: { zh: '可重复字段组', en: 'Repeating Field Group' },
    description: {
      zh: '稳定键配合布局动画增删行，上下限同时约束按钮可用性与校验提示',
      en: 'Stable keys plus a layout animation add and remove rows while upper and lower limits gate both the button and the hint',
    },
    category: 'form',
    tags: ['repeater', 'motion', 'validation'],
    engines: ['motion', 'css'],
    deps: ['motion', 'lucide-react'],
    demo: RepeatingFieldGroup,
  },
  {
    id: 'form2-bulk-edit-table',
    name: { zh: '表内批量编辑', en: 'Bulk Edit Table With Inline Inputs' },
    description: {
      zh: '改动集合由与基线的差分算出，脏行高亮、应用与回滚共用这份差分',
      en: 'The changed set is a diff against the baseline and drives row highlight, apply and revert alike',
    },
    category: 'form',
    tags: ['table', 'diff', 'inline-edit'],
    engines: ['radix', 'css'],
    deps: [],
    demo: BulkEditTable,
  },
]

export default entries