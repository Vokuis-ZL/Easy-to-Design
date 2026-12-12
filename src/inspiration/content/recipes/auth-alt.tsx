import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactElement } from 'react'
import {
  AtSign,
  BadgeCheck,
  BellRing,
  Building2,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Clock,
  Copy,
  Crown,
  CreditCard,
  Ellipsis,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Laptop,
  Loader,
  Lock,
  Mail,
  Monitor,
  Plus,
  RefreshCw,
  ScanFace,
  Search,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash,
  TriangleAlert,
  Upload,
  UserRound,
  X,
  Zap,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Segmented,
  Separator,
  Spinner,
  Switch,
} from '@/components/ui/primitives'
import {
  Checkbox,
  Field,
  Input,
  Label,
  OtpInput,
  Select,
  Slider,
  SwitchField,
  Textarea,
} from '@/components/ui/inputs'
import {
  DataTable,
  EmptyState,
  Steps,
  tableVariants,
  type Column,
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
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/overlays'
import { useCopy } from '@/lib/hooks'
import { cn } from '@/lib/utils'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function RuleLine({ label, passed }: { label: string; passed: boolean }): ReactElement {
  return (
    <li className={cn('flex items-center gap-1.5 text-[11px]', passed ? 'text-success' : 'text-subtle')}>
      {passed ? (
        <CircleCheck className="size-3 shrink-0" />
      ) : (
        <span className="size-3 shrink-0 rounded-full border border-current" aria-hidden />
      )}
      {label}
    </li>
  )
}

function OrRule({ label }: { label: string }): ReactElement {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-line" aria-hidden />
      <span className="text-[11px] tracking-wide text-subtle uppercase">{label}</span>
      <span className="h-px flex-1 bg-line" aria-hidden />
    </div>
  )
}

function RevealButton({
  open,
  onToggle,
}: {
  open: boolean
  onToggle: () => void
}): ReactElement {
  return (
    <button
      type="button"
      aria-label={open ? 'Hide password' : 'Show password'}
      aria-pressed={open}
      onClick={onToggle}
      className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-xs p-1.5 text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
    >
      {open ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
    </button>
  )
}

function SignInSplitPanel() {
  const [email, setEmail] = useState('mira.chen@northwind.co')
  const [password, setPassword] = useState('')
  const [reveal, setReveal] = useState(false)
  const [remember, setRemember] = useState(true)
  const [attempted, setAttempted] = useState(false)
  const [phase, setPhase] = useState<'idle' | 'busy' | 'done'>('idle')

  const emailOk = EMAIL_PATTERN.test(email)
  const emailError =
    attempted && email.length > 0 && !emailOk ? 'That address is missing a domain.' : ''
  const passwordError = attempted && password.length === 0 ? 'Enter your password.' : ''
  const canSubmit = emailOk && password.length >= 8

  useEffect(() => {
    if (phase !== 'busy') return
    const timer = window.setTimeout(() => setPhase('done'), 1100)
    return () => window.clearTimeout(timer)
  }, [phase])

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setAttempted(true)
    if (!canSubmit) return
    setPhase('busy')
  }

  return (
    <div className="w-full">
      <Card className="w-full">
        <div className="grid sm:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="p-5">
            {phase === 'done' ? (
              <div className="space-y-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-success/15 text-success">
                  <BadgeCheck className="size-4" />
                </span>
                <div className="space-y-1">
                  <p className="font-display text-[15px] font-semibold text-fg">Signed in</p>
                  <p className="text-[13px] leading-relaxed text-muted">
                    Loading Northwind Design as Mira Chen. Workspace provisioning is mocked in this demo.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPhase('idle')
                    setPassword('')
                    setAttempted(false)
                  }}
                >
                  Back to the form
                </Button>
              </div>
            ) : (
              <form className="space-y-3.5" noValidate onSubmit={submit}>
                <div className="space-y-1">
                  <p className="font-display text-base font-semibold text-fg">Welcome back</p>
                  <p className="text-[13px] text-muted">Northwind Design uses Atlas for its design system.</p>
                </div>

                <Field label="Work email" htmlFor="auth2-signin-email" error={emailError}>
                  <Input
                    id="auth2-signin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    aria-invalid={emailError.length > 0}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </Field>

                <Field
                  label="Password"
                  htmlFor="auth2-signin-password"
                  error={passwordError}
                  hint={passwordError.length === 0 ? 'At least 8 characters.' : undefined}
                >
                  <div className="relative">
                    <Input
                      id="auth2-signin-password"
                      type={reveal ? 'text' : 'password'}
                      autoComplete="current-password"
                      className="pr-10"
                      value={password}
                      aria-invalid={passwordError.length > 0}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <RevealButton open={reveal} onToggle={() => setReveal((value) => !value)} />
                  </div>
                </Field>

                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-muted">
                  <Checkbox
                    checked={remember}
                    onCheckedChange={(value) => setRemember(value === true)}
                  />
                  Keep me signed in for 30 days
                </label>

                <Button type="submit" block loading={phase === 'busy'} disabled={!canSubmit}>
                  {phase === 'busy' ? null : <Lock className="size-4" />}
                  Sign in
                </Button>
              </form>
            )}
          </div>

          <aside className="hidden flex-col justify-between gap-4 border-l border-line bg-surface-2/50 p-5 sm:flex">
            <div className="space-y-3">
              <span className="flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary">
                <Sparkles className="size-4" />
              </span>
              <div className="space-y-1.5">
                <p className="font-display text-[15px] font-semibold text-fg">Northwind Design</p>
                <p className="text-[13px] leading-relaxed text-muted">
                  42 editors, 6 libraries, one shared token pipeline.
                </p>
              </div>
            </div>
            <ul className="space-y-2 text-[11px] text-subtle">
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-success" />
                SAML enforced for this domain
              </li>
              <li className="flex items-center gap-1.5">
                <Globe className="size-3.5" />
                Data hosted in eu-central-1
              </li>
            </ul>
          </aside>
        </div>
      </Card>
    </div>
  )
}

interface Rule {
  id: string
  label: string
  test: (value: string, name: string) => boolean
}

const COMMON_FRAGMENTS = ['atlas', 'password', 'qwerty', '123456', 'letmein']

const SIGNUP_RULES: Rule[] = [
  { id: 'length', label: '12 characters or more', test: (value) => value.length >= 12 },
  {
    id: 'variety',
    label: 'Three character classes',
    test: (value) => [/[a-z]/, /[A-Z]/, /\d/, /[^\w\s]/].filter((re) => re.test(value)).length >= 3,
  },
  { id: 'repeat', label: 'No character three times in a row', test: (value) => !/(\w)\1\1/.test(value) },
  {
    id: 'fragment',
    label: 'No common word in it',
    test: (value) => !COMMON_FRAGMENTS.some((word) => value.toLowerCase().includes(word)),
  },
  {
    id: 'name',
    label: 'Does not contain your name',
    test: (value, name) => {
      const first = name.trim().split(' ')[0] ?? ''
      return first.length < 3 || !value.toLowerCase().includes(first.toLowerCase())
    },
  },
]

function StrengthBars({ score, total }: { score: number; total: number }): ReactElement {
  const tone = score <= 1 ? 'bg-danger' : score <= 2 ? 'bg-warning' : score >= 4 ? 'bg-success' : 'bg-primary'
  return (
    <span className="flex gap-1" aria-hidden>
      {Array.from({ length: total }).map((_, index) => (
        <span
          key={index}
          className={cn(
            'h-1.5 flex-1 rounded-pill transition-colors duration-300',
            index < score ? tone : 'bg-surface-2',
          )}
        />
      ))}
    </span>
  )
}

function SignUpRuleMeter() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [legal, setLegal] = useState(false)
  const [phase, setPhase] = useState<'idle' | 'busy' | 'sent'>('idle')

  const passed = useMemo(
    () => SIGNUP_RULES.map((rule) => ({ ...rule, ok: rule.test(password, name) })),
    [password, name],
  )
  const score = passed.filter((rule) => rule.ok).length

  const nameError = name.length > 0 && name.trim().split(' ').length < 2 ? 'Use first and last name.' : ''
  const emailError = email.length > 0 && !EMAIL_PATTERN.test(email) ? 'Check the domain spelling.' : ''
  const mismatch = confirm.length > 0 && confirm !== password
  const canSubmit =
    name.trim().split(' ').length >= 2 &&
    EMAIL_PATTERN.test(email) &&
    score >= 4 &&
    confirm.length > 0 &&
    !mismatch &&
    legal

  useEffect(() => {
    if (phase !== 'busy') return
    const timer = window.setTimeout(() => setPhase('sent'), 1200)
    return () => window.clearTimeout(timer)
  }, [phase])

  const verdict =
    score === 0
      ? 'Start typing to see the rules.'
      : score <= 2
        ? 'Too easy to guess.'
        : score <= 3
          ? 'Acceptable for a demo account.'
          : score === 4
            ? 'Strong.'
            : 'Excellent.'

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="p-5 pb-3">
          <CardTitle className="text-base">Create your Atlas account</CardTitle>
          <CardDescription className="text-[13px]">
            Five independent rules run against every keystroke. Four must pass.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {phase === 'sent' ? (
            <div className="space-y-3">
              <Alert tone="success" title="Verify your address" icon={<Mail className="mt-0.5 size-4 text-success" />}>
                We sent a link to {email || 'your inbox'}. It expires in 24 hours.
              </Alert>
              <Button size="sm" variant="outline" block onClick={() => setPhase('idle')}>
                Use a different address
              </Button>
            </div>
          ) : (
            <form
              className="space-y-3.5"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (canSubmit) setPhase('busy')
              }}
            >
              <Field label="Full name" htmlFor="auth2-signup-name" error={nameError}>
                <Input
                  id="auth2-signup-name"
                  autoComplete="name"
                  placeholder="Mira Chen"
                  value={name}
                  aria-invalid={nameError.length > 0}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>

              <Field label="Work email" htmlFor="auth2-signup-email" error={emailError}>
                <Input
                  id="auth2-signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder="mira@northwind.co"
                  value={email}
                  aria-invalid={emailError.length > 0}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>

              <Field label="Password" htmlFor="auth2-signup-password">
                <Input
                  id="auth2-signup-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="A passphrase you can recall"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </Field>

              <div className="space-y-2 rounded-md border border-line bg-surface-2/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-subtle">Strength</span>
                  <span
                    className={cn(
                      'text-[11px] font-medium',
                      score <= 1 && 'text-danger',
                      score === 2 && 'text-warning',
                      score === 3 && 'text-primary',
                      score >= 4 && 'text-success',
                    )}
                  >
                    {score}/{SIGNUP_RULES.length} · {verdict}
                  </span>
                </div>
                <StrengthBars score={score} total={SIGNUP_RULES.length} />
                <ul className="grid gap-1 sm:grid-cols-2">
                  {passed.map((rule) => (
                    <RuleLine key={rule.id} label={rule.label} passed={rule.ok} />
                  ))}
                </ul>
              </div>

              <Field
                label="Confirm password"
                htmlFor="auth2-signup-confirm"
                error={mismatch ? 'The two entries do not match.' : undefined}
              >
                <Input
                  id="auth2-signup-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  aria-invalid={mismatch}
                  onChange={(event) => setConfirm(event.target.value)}
                />
              </Field>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface-2/40 px-2.5 py-2">
                <Checkbox
                  checked={legal}
                  onCheckedChange={(value) => setLegal(value === true)}
                  className="mt-0.5"
                />
                <span className="min-w-0 text-[12px] leading-relaxed text-muted">
                  I accept the <span className="text-primary">Terms</span> and the{' '}
                  <span className="text-primary">Data Processing Addendum</span>.
                </span>
              </label>

              <Button type="submit" block loading={phase === 'busy'} disabled={!canSubmit}>
                {phase === 'busy' ? null : <UserRound className="size-4" />}
                Create account
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ForgotPasswordRecovery() {
  const [email, setEmail] = useState('')
  const [stage, setStage] = useState<'form' | 'sending' | 'sent'>('form')
  const [cooldown, setCooldown] = useState(0)
  const [attempts, setAttempts] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const valid = EMAIL_PATTERN.test(email)

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="p-5 pb-3">
          <CardTitle className="text-base">Locked out?</CardTitle>
          <CardDescription className="text-[13px]">
            Three recovery paths. We never confirm whether an account exists.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3.5 p-5 pt-0">
          {stage === 'sent' ? (
            <div className="space-y-3">
              <Alert tone="success" title="Check your inbox" icon={<Mail className="mt-0.5 size-4 text-success" />}>
                If {email || 'that address'} matches an account, a link arrives within 60 seconds.
              </Alert>
              <div className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface-2/40 px-3 py-2.5">
                <span className="text-[12px] text-muted">
                  {cooldown > 0 ? `Resend available in ${cooldown}s` : 'You can request another link.'}
                </span>
                <Button
                  size="xs"
                  variant="outline"
                  disabled={cooldown > 0}
                  onClick={() => {
                    setCooldown(30)
                    setAttempts((value) => value + 1)
                  }}
                >
                  {cooldown > 0 ? (
                    <>
                      <Loader className="size-3.5 animate-[atlas-spin_0.9s_linear_infinite]" />
                      {cooldown}s
                    </>
                  ) : (
                    <>
                      <RefreshCw className="size-3.5" />
                      Resend
                    </>
                  )}
                </Button>
              </div>
              <p className="text-[11px] text-subtle">
                {attempts} additional link{attempts === 1 ? '' : 's'} sent from this browser.
              </p>
              <Button size="sm" variant="ghost" block onClick={() => setStage('form')}>
                Try a different address
              </Button>
            </div>
          ) : (
            <form
              className="space-y-3.5"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (valid) setStage('sending')
              }}
            >
              <Field
                label="Account email"
                htmlFor="auth2-forgot-email"
                error={email.length > 0 && !valid ? 'Include a full domain, e.g. northwind.co.' : undefined}
              >
                <Input
                  id="auth2-forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="mira@northwind.co"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
              <Button type="submit" block loading={stage === 'sending'} disabled={!valid}>
                {stage === 'sending' ? null : <Mail className="size-4" />}
                Email a reset link
              </Button>
            </form>
          )}

          <OrRule label="or" />

          <ul className="space-y-2">
            <li className="flex items-start gap-2.5 rounded-md border border-line px-3 py-2.5">
              <Shield className="mt-0.5 size-4 shrink-0 text-primary" />
              <span className="min-w-0 text-[12px] leading-relaxed text-muted">
                Use a{' '}
                <span className="text-fg">passkey or security key</span> — it replaces the password entirely.
              </span>
            </li>
            <li className="flex items-start gap-2.5 rounded-md border border-line px-3 py-2.5">
              <Building2 className="mt-0.5 size-4 shrink-0 text-primary" />
              <span className="min-w-0 text-[12px] leading-relaxed text-muted">
                Ask your workspace owner to{' '}
                <span className="text-fg">reset your sign-in method</span> from the admin console.
              </span>
            </li>
            <li className="flex items-start gap-2.5 rounded-md border border-line px-3 py-2.5">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
              <span className="min-w-0 text-[12px] leading-relaxed text-muted">
                Support can verify identity by phone. Expect a 4-hour{' '}
                <span className="text-fg">proof of address</span> step.
              </span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

const RESET_RULES = [
  { id: 'len', label: '10+ characters', test: (value: string) => value.length >= 10 },
  { id: 'mix', label: 'Mixed case', test: (value: string) => /[a-z]/.test(value) && /[A-Z]/.test(value) },
  { id: 'sym', label: 'A symbol or number', test: (value: string) => /[^\w\s]/.test(value) || /\d/.test(value) },
]

function ResetPasswordMatch() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [reveal, setReveal] = useState(false)
  const [seconds, setSeconds] = useState(754)
  const [phase, setPhase] = useState<'idle' | 'busy' | 'done'>('idle')

  const passed = RESET_RULES.filter((rule) => rule.test(password))
  const score = passed.length
  const expired = seconds === 0
  const mismatch = confirm.length > 0 && confirm !== password
  const canSubmit = score === RESET_RULES.length && confirm.length > 0 && !mismatch && !expired

  useEffect(() => {
    if (seconds <= 0) return
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [seconds])

  useEffect(() => {
    if (phase !== 'busy') return
    const timer = window.setTimeout(() => setPhase('done'), 1100)
    return () => window.clearTimeout(timer)
  }, [phase])

  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="p-5 pb-3">
          <div className="flex items-center justify-between gap-2">
            <Badge tone={expired ? 'danger' : seconds < 120 ? 'warning' : 'info'} size="sm">
              <Clock className="size-3" />
              {expired ? 'Link expired' : clock}
            </Badge>
            <span className="font-mono text-[11px] text-subtle">t=a41f9c</span>
          </div>
          <CardTitle className="mt-2 text-base">Set a new password</CardTitle>
          <CardDescription className="text-[13px]">
            Changing this signs out 3 other devices and revokes the old one.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {phase === 'done' ? (
            <div className="space-y-3">
              <Alert tone="success" title="Password updated" icon={<Check className="mt-0.5 size-4 text-success" />}>
                Use the new password next time you sign in on this device.
              </Alert>
              <Button size="sm" variant="outline" block onClick={() => setPhase('idle')}>
                Reset another account
              </Button>
            </div>
          ) : (
            <form
              className="space-y-3.5"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (canSubmit) setPhase('busy')
              }}
            >
              <Field label="New password" htmlFor="auth2-reset-password">
                <div className="relative">
                  <Input
                    id="auth2-reset-password"
                    type={reveal ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="pr-10"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <RevealButton open={reveal} onToggle={() => setReveal((value) => !value)} />
                </div>
              </Field>

              <div className="space-y-1.5">
                <StrengthBars score={score} total={RESET_RULES.length} />
                <ul className="grid gap-1 sm:grid-cols-3">
                  {RESET_RULES.map((rule) => (
                    <RuleLine key={rule.id} label={rule.label} passed={rule.test(password)} />
                  ))}
                </ul>
              </div>

              <Field
                label="Repeat it"
                htmlFor="auth2-reset-confirm"
                error={mismatch ? 'The second entry does not match yet.' : undefined}
                hint={mismatch ? undefined : 'Case and spacing must be identical.'}
              >
                <Input
                  id="auth2-reset-confirm"
                  type={reveal ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirm}
                  aria-invalid={mismatch}
                  onChange={(event) => setConfirm(event.target.value)}
                />
              </Field>

              {expired ? (
                <Alert tone="danger" title="This link has expired">
                  Request a fresh one — links stay valid for 30 minutes after they are issued.
                </Alert>
              ) : null}

              <Button type="submit" block loading={phase === 'busy'} disabled={!canSubmit}>
                {phase === 'busy' ? null : <Lock className="size-4" />}
                Update password
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function MagicLinkRequest() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [ttl, setTtl] = useState(0)
  const [openedElsewhere, setOpenedElsewhere] = useState(false)
  const [handoff, setHandoff] = useState('')

  const valid = EMAIL_PATTERN.test(email)

  useEffect(() => {
    if (!busy) return
    const timer = window.setTimeout(() => {
      setBusy(false)
      setSent(true)
      setTtl(180)
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [busy])

  useEffect(() => {
    if (ttl <= 0) return
    const timer = window.setTimeout(() => setTtl((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [ttl])

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="p-5 pb-3">
          <span className="flex size-9 items-center justify-center rounded-md bg-accent-soft text-accent">
            <Zap className="size-4" />
          </span>
          <CardTitle className="text-base">Email me a sign-in link</CardTitle>
          <CardDescription className="text-[13px]">
            The link opens a single-use session for 12 hours.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {!sent ? (
            <form
              className="space-y-3.5"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (valid) setBusy(true)
              }}
            >
              <Field
                label="Email address"
                htmlFor="auth2-magic-email"
                error={email.length > 0 && !valid ? 'That address will not receive mail.' : undefined}
              >
                <Input
                  id="auth2-magic-email"
                  type="email"
                  autoComplete="email"
                  placeholder="mira@northwind.co"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
              <Button type="submit" block loading={busy} disabled={!valid}>
                {busy ? null : <Mail className="size-4" />}
                Send the link
              </Button>
            </form>
          ) : (
            <div className="space-y-3">
              <Alert
                tone={ttl === 0 ? 'danger' : 'info'}
                title={ttl === 0 ? 'Link expired' : 'Link sent'}
                icon={<Mail className="mt-0.5 size-4 text-info" />}
              >
                {ttl === 0
                  ? 'Request a new one — we do not keep old links alive.'
                  : `Valid for ${Math.floor(ttl / 60)}m ${ttl % 60}s. It works once.`}
              </Alert>

              <div className="rounded-md border border-line bg-surface-2/40 p-3">
                <p className="text-[12px] font-medium text-fg">Opened on another device?</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-subtle">
                  Links are device-bound. Open this one here, or ask for a 6-digit code instead.
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => setOpenedElsewhere((value) => !value)}
                  >
                    {openedElsewhere ? 'Cancel handoff' : 'I opened it on my phone'}
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => setBusy(true)}>
                    <RefreshCw className="size-3.5" />
                    Send again
                  </Button>
                </div>
              </div>

              {openedElsewhere ? (
                <div className="space-y-2">
                  <Label htmlFor="auth2-magic-handoff">6-digit code from that email</Label>
                  <OtpInput value={handoff} onChange={setHandoff} />
                  <Button size="sm" block disabled={handoff.length !== 6} onClick={() => setSent(false)}>
                    Confirm and sign in here
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function TwoFactorCooldown() {
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<'idle' | 'busy' | 'error' | 'done'>('idle')
  const [cooldown, setCooldown] = useState(0)
  const [attempts, setAttempts] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  useEffect(() => {
    if (status !== 'busy') return
    const timer = window.setTimeout(() => {
      setStatus(code === '000000' ? 'error' : 'done')
    }, 900)
    return () => window.clearTimeout(timer)
  }, [status, code])

  const locked = attempts >= 4

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="items-center p-5 pb-3 text-center">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary">
            <ShieldCheck className="size-4" />
          </span>
          <CardTitle className="text-base">Two-step verification</CardTitle>
          <CardDescription className="text-[13px]">
            Six digits from 1Password or Authy. Hint for this demo: 314159.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {status === 'done' ? (
            <div className="space-y-3">
              <Alert tone="success" title="Verified" icon={<BadgeCheck className="mt-0.5 size-4 text-success" />}>
                {attempts === 0
                  ? 'Verified on the first try. Nice.'
                  : `Verified after ${attempts} rejected attempt${attempts === 1 ? '' : 's'}.`}
              </Alert>
              <Button size="sm" variant="outline" block onClick={() => { setCode(''); setStatus('idle'); setAttempts(0) }}>
                Try again
              </Button>
            </div>
          ) : (
            <form
              className="space-y-4"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (code.length === 6 && !locked) setStatus('busy')
              }}
            >
              <div className="space-y-2">
                <Label>Authenticator code</Label>
                <OtpInput
                  value={code}
                  onChange={(value) => {
                    setCode(value)
                    if (status === 'error') setStatus('idle')
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-subtle">Code rotates every 30s.</span>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={cooldown > 0}
                    onClick={() => setCooldown(30)}
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Send a code instead'}
                  </Button>
                </div>
              </div>

              {status === 'error' ? (
                <Alert
                  tone="danger"
                  title={`Rejected — ${attempts} of 4 attempts used`}
                  icon={<TriangleAlert className="mt-0.5 size-4 text-danger" />}
                >
                  Codes expire quickly. Wait for the next one in your authenticator.
                </Alert>
              ) : null}

              {locked ? (
                <Alert tone="danger" title="Locked for 10 minutes" icon={<Lock className="mt-0.5 size-4 text-danger" />}>
                  Too many rejections. A hardware key or passkey bypasses the lock.
                </Alert>
              ) : null}

              <Button
                type="submit"
                block
                loading={status === 'busy'}
                disabled={code.length !== 6 || locked}
              >
                {status === 'busy' ? null : <Shield className="size-4" />}
                Confirm code
              </Button>

              {status === 'error' ? (
                <Button
                  size="xs"
                  variant="link"
                  className="text-xs"
                  onClick={() => {
                    setAttempts((value) => value + 1)
                    setStatus('idle')
                    setCode('')
                  }}
                >
                  That did not work — try again
                </Button>
              ) : null}
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

const ALT_PROVIDERS = [
  { id: 'saml', label: 'Company SSO', hint: 'SAML 2.0 · northwind.co', icon: <Shield className="size-4" /> },
  { id: 'passkey', label: 'Passkey', hint: 'Face ID, Touch ID, Windows Hello', icon: <Fingerprint className="size-4" /> },
  { id: 'device', label: 'Device code', hint: 'Type a code from another screen', icon: <AtSign className="size-4" /> },
  { id: 'email', label: 'Email OTP', hint: 'Six digits, no password', icon: <Mail className="size-4" /> },
]

function AltSocialGrid() {
  const [pending, setPending] = useState('')
  const [result, setResult] = useState('')
  const [email, setEmail] = useState('')

  useEffect(() => {
    if (pending.length === 0) return
    const timer = window.setTimeout(() => {
      setResult(`${pending} returned. The identity provider handoff is stubbed here.`)
      setPending('')
    }, 1300)
    return () => window.clearTimeout(timer)
  }, [pending])

  const emailOk = EMAIL_PATTERN.test(email)

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="p-5 pb-3">
          <CardTitle className="text-base">Sign in to Atlas</CardTitle>
          <CardDescription className="text-[13px]">
            Four ways in. None of them are a password typed into this page.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3.5 p-5 pt-0">
          <div className="grid gap-2 sm:grid-cols-2">
            {ALT_PROVIDERS.map((provider) => (
              <button
                key={provider.id}
                type="button"
                disabled={pending.length > 0}
                onClick={() => {
                  setResult('')
                  setPending(provider.label)
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-md border border-line bg-surface-2/40 px-2.5 py-2 text-left transition-colors hover:border-line-strong hover:bg-elevated disabled:opacity-60"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-surface-2 text-muted">
                  {provider.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium text-fg">
                    {pending === provider.label ? 'Working…' : provider.label}
                  </span>
                  <span className="block truncate text-[10px] text-subtle">{provider.hint}</span>
                </span>
              </button>
            ))}
          </div>

          {result.length > 0 ? (
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
              {pending.length > 0 ? <Spinner className="mt-0.5" /> : <CircleCheck className="mt-0.5 size-3.5 text-success" />}
              {result}
            </p>
          ) : null}

          <OrRule label="or with email" />

          <form
            className="space-y-3"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              if (emailOk) setResult(`A six-digit code is on its way to ${email}.`)
            }}
          >
            <Field
              label="Work email"
              htmlFor="auth2-social-email"
              error={email.length > 0 && !emailOk ? 'Try name@company.com' : undefined}
            >
              <Input
                id="auth2-social-email"
                type="email"
                autoComplete="email"
                placeholder="mira@northwind.co"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <Button size="sm" variant="outline" type="submit" block disabled={!emailOk}>
              Email me a code
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

interface PickedFile {
  name: string
  size: number
}

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function AccountAvatarUpload() {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [file, setFile] = useState<PickedFile | null>(null)
  const [displayName, setDisplayName] = useState('Mira Chen')
  const [role, setRole] = useState('designer')
  const [saved, setSaved] = useState(false)

  const tooBig = file !== null && file.size > 2 * 1024 * 1024
  const notImage = file !== null && !/\.(png|jpe?g|webp)$/i.test(file.name)
  const rejected = tooBig || notImage
  const dirty = displayName !== 'Mira Chen' || role !== 'designer' || (!rejected && file !== null)

  const clear = (): void => {
    setFile(null)
    setSaved(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Your profile</CardTitle>
              <CardDescription className="text-[13px]">
                A photo is optional. Initials are the fallback everywhere.
              </CardDescription>
            </div>
            {saved ? (
              <Badge tone="success" size="sm">
                <Check className="size-3" />
                Saved
              </Badge>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-4 pt-0">
          <div className="flex flex-wrap items-center gap-4">
            <span className="relative">
              <span
                className={cn(
                  'flex size-16 items-center justify-center rounded-full border border-line bg-gradient-to-br from-primary-soft via-surface-2 to-accent-soft text-lg font-medium text-fg',
                )}
              >
                {file !== null && !rejected ? <ImageIcon className="size-5 text-accent" /> : 'MC'}
              </span>
              <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-bg bg-primary text-primary-fg">
                <Upload className="size-2.5" />
              </span>
            </span>

            <div className="min-w-0 flex-1 space-y-2">
              <input
                ref={inputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                aria-label="Upload a profile photo"
                onChange={(event) => {
                  const picked = event.target.files?.[0]
                  setSaved(false)
                  setFile(picked ? { name: picked.name, size: picked.size } : null)
                }}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button size="xs" variant="secondary" onClick={() => inputRef.current?.click()}>
                  <Upload className="size-3.5" />
                  Choose file
                </Button>
                <Button size="xs" variant="ghost" disabled={file === null} onClick={clear}>
                  Remove
                </Button>
                <span className="text-[11px] text-subtle">PNG, JPG or WebP · max 2 MB</span>
              </div>

              {file !== null ? (
                rejected ? (
                  <p className="flex items-center gap-1.5 text-[11px] text-danger">
                    <CircleAlert className="size-3.5 shrink-0" />
                    {tooBig
                      ? `${file.name} is ${formatBytes(file.size)} — the limit is 2 MB.`
                      : `${file.name} is not a PNG, JPG or WebP file.`}
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 text-[11px] text-success">
                    <CircleCheck className="size-3.5 shrink-0" />
                    {file.name} · {formatBytes(file.size)} · cropped to 1:1 on upload
                  </p>
                )
              ) : (
                <p className="text-[11px] text-subtle">No file chosen. Initials are used instead.</p>
              )}
            </div>
          </div>

          <Separator />

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Display name" htmlFor="auth2-account-name">
              <Input
                id="auth2-account-name"
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value)
                  setSaved(false)
                }}
              />
            </Field>
            <Field label="Role" htmlFor="auth2-account-role">
              <Select
                value={role}
                onValueChange={(value) => {
                  setRole(value)
                  setSaved(false)
                }}
                options={[
                  { value: 'designer', label: 'Product designer' },
                  { value: 'engineer', label: 'Design engineer' },
                  { value: 'researcher', label: 'UX researcher' },
                  { value: 'lead', label: 'Design lead' },
                ]}
              />
            </Field>
          </div>
        </CardContent>

        <CardFooter className="justify-end p-4 pt-3">
          <Button size="sm" disabled={!dirty || rejected} onClick={() => setSaved(true)}>
            Save profile
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

const BIO_BUDGET = 140

function ProfileBioBudget() {
  const [bio, setBio] = useState('Design systems lead. Quiet interfaces, sharp type, boring infrastructure.')
  const [savedBio, setSavedBio] = useState('Design systems lead. Quiet interfaces, sharp type, boring infrastructure.')
  const [tone, setTone] = useState<'plain' | 'warm'>('plain')

  const over = bio.length - BIO_BUDGET
  const dirty = bio !== savedBio || tone === 'warm'

  const suggestions = [
    'Currently rebuilding our token pipeline.',
    'Open to mentoring design engineers.',
    'Previously at Figma, Miro and a two-person startup.',
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Profile summary</CardTitle>
              <CardDescription className="text-[13px]">
                You have a {BIO_BUDGET}-character budget. Overflow is blocked, not just warned about.
              </CardDescription>
            </div>
            <Badge tone={over > 0 ? 'danger' : bio.length > BIO_BUDGET - 20 ? 'warning' : 'neutral'} size="sm">
              {bio.length}/{BIO_BUDGET}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5 p-4 pt-0">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="auth2-profile-bio">Summary</Label>
              <Segmented
                size="sm"
                value={tone}
                onChange={setTone}
                label="Tone"
                options={[
                  { value: 'plain', label: 'Plain' },
                  { value: 'warm', label: 'Warm' },
                ]}
              />
            </div>
            <Textarea
              id="auth2-profile-bio"
              rows={4}
              value={bio}
              aria-describedby="auth2-profile-count"
              onChange={(event) => setBio(event.target.value.slice(0, BIO_BUDGET + 30))}
            />
            <p
              id="auth2-profile-count"
              className={cn(
                'text-[11px]',
                over > 0 ? 'text-danger' : over > -20 ? 'text-warning' : 'text-subtle',
              )}
            >
              {over > 0
                ? `${over} characters over the budget. Trim before publishing.`
                : over > -20
                  ? `${-over} characters left before the hard limit.`
                  : `${-over} characters left.`}
            </p>
          </div>

          <Separator label="suggestions" />

          <ul className="space-y-1.5">
            {suggestions.map((line) => {
              const blocked = bio.length + line.length + 1 > BIO_BUDGET
              return (
                <li key={line} className="flex items-center gap-2 rounded-md border border-line px-2.5 py-2">
                  <span className={cn('min-w-0 flex-1 text-[12px]', blocked ? 'text-subtle' : 'text-muted')}>
                    {line}
                  </span>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={blocked}
                    aria-label={`Add suggestion: ${line}`}
                    onClick={() => setBio((value) => `${value.trim()} ${line}`.slice(0, BIO_BUDGET + 30))}
                  >
                    <Plus className="size-3.5" />
                    Add
                  </Button>
                </li>
              )
            })}
          </ul>
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <p className="text-[11px] text-subtle">
            {tone === 'warm' ? 'Warm tone adds a greeting line in previews.' : 'Plain tone is used verbatim.'}
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              disabled={!dirty}
              onClick={() => {
                setBio(savedBio)
                setTone('plain')
              }}
            >
              Revert
            </Button>
            <Button
              size="sm"
              disabled={over > 0}
              onClick={() => setSavedBio(bio.slice(0, BIO_BUDGET))}
            >
              Publish summary
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

type SecondFactor = 'app' | 'key' | 'sms'

function SecurityFactorRows() {
  const [factor, setFactor] = useState<SecondFactor>('app')
  const [alerts, setAlerts] = useState(true)
  const [sessionTimeout, setSessionTimeout] = useState('7d')
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [saved, setSaved] = useState(false)

  const mismatch = confirm.length > 0 && confirm !== next
  const strongEnough = next.length >= 12 && /\d/.test(next) && /[^\w\s]/.test(next)
  const canSubmit = current.length > 0 && strongEnough && confirm.length > 0 && !mismatch

  const factorRows: { id: SecondFactor; label: string; detail: string }[] = [
    { id: 'app', label: 'Authenticator app', detail: 'TOTP, added 4 March 2026' },
    { id: 'key', label: 'Security key', detail: 'YubiKey 5C NFC · not added' },
    { id: 'sms', label: 'SMS fallback', detail: 'Only if no other method exists' },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Sign-in security</CardTitle>
              <CardDescription className="text-[13px]">One active second factor, plus session policy.</CardDescription>
            </div>
            <Badge tone="success" size="sm">
              <ShieldCheck className="size-3" />
              Protected
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-4 pt-0">
          <ul className="divide-y divide-line rounded-md border border-line px-3">
            <li className="flex flex-wrap items-start gap-3 py-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
                <KeyRound className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-fg">Password</p>
                <p className="mt-0.5 text-[11px] text-subtle">Last changed 12 March 2026 · 214 days old.</p>
              </div>
              <Button size="xs" variant="secondary" onClick={() => setPasswordOpen(true)}>
                Change
              </Button>
            </li>

            <li className="flex flex-wrap items-start gap-3 py-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
                <ScanFace className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-fg">Second factor</p>
                <p className="mt-0.5 text-[11px] text-subtle">
                  Active: {factorRows.find((row) => row.id === factor)?.label}.
                </p>
              </div>
              <Badge tone="success" size="sm">
                On
              </Badge>
            </li>

            <li className="flex flex-wrap items-start gap-3 py-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
                <BellRing className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-fg">New-device alerts</p>
                <p className="mt-0.5 text-[11px] text-subtle">Email plus a push notification.</p>
              </div>
              <Switch checked={alerts} onCheckedChange={setAlerts} />
            </li>

            <li className="flex flex-wrap items-center gap-3 py-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
                <Clock className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-fg">Session lifetime</p>
              </div>
              <div className="w-40">
                <Select
                  size="sm"
                  value={sessionTimeout}
                  onValueChange={setSessionTimeout}
                  options={[
                    { value: '12h', label: '12 hours' },
                    { value: '7d', label: '7 days' },
                    { value: '30d', label: '30 days' },
                    { value: 'never', label: 'Never expire' },
                  ]}
                />
              </div>
            </li>
          </ul>

          <div className="space-y-2">
            <Label>Choose the factor you sign in with</Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {factorRows.map((row) => {
                const active = row.id === factor
                return (
                  <button
                    key={row.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFactor(row.id)}
                    className={cn(
                      'cursor-pointer rounded-md border px-2.5 py-2 text-left transition-colors',
                      active ? 'border-primary bg-primary-soft/50' : 'border-line bg-surface-2/30 hover:border-line-strong',
                    )}
                  >
                    <span className="block text-[12px] font-medium text-fg">{row.label}</span>
                    <span className="mt-0.5 block text-[10px] text-subtle">{row.detail}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </CardContent>

        <CardFooter className="justify-end p-4 pt-3">
          <Button size="sm" onClick={() => setSheetOpen(true)}>
            <Shield className="size-4" />
            Review recovery codes
          </Button>
        </CardFooter>
      </Card>

      <Dialog open={passwordOpen} onOpenChange={setPasswordOpen} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">Change your password</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <Field label="Current password" htmlFor="auth2-sec-current">
              <Input
                id="auth2-sec-current"
                type="password"
                autoComplete="current-password"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
              />
            </Field>
            <Field
              label="New password"
              htmlFor="auth2-sec-next"
              hint="12 characters, with a number and a symbol."
              error={next.length > 0 && !strongEnough ? 'Not strong enough yet.' : undefined}
            >
              <Input
                id="auth2-sec-next"
                type="password"
                autoComplete="new-password"
                value={next}
                aria-invalid={next.length > 0 && !strongEnough}
                onChange={(event) => setNext(event.target.value)}
              />
            </Field>
            <Field
              label="Repeat new password"
              htmlFor="auth2-sec-confirm"
              error={mismatch ? 'The two entries differ.' : undefined}
            >
              <Input
                id="auth2-sec-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                aria-invalid={mismatch}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button size="sm" variant="ghost" onClick={() => setPasswordOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!canSubmit}
              onClick={() => {
                setSaved(true)
                setPasswordOpen(false)
                setCurrent('')
                setNext('')
                setConfirm('')
              }}
            >
              Update password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen} modal={false}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle className="font-display text-base font-semibold text-fg">Recovery codes</SheetTitle>
            <p className="text-[11px] text-subtle">Eight unused codes. Each one works exactly once.</p>
          </SheetHeader>
          <SheetBody>
            <ul className="grid grid-cols-2 gap-2">
              {['7K2M-4QW9', 'B3XF-8PLD', 'T5RN-2HJC', 'Y8VD-6KSA', 'Q1WZ-9MTE', 'H4JC-3XNB', 'D6KS-1YQP', 'P9WL-5RFT'].map(
                (code) => (
                  <li
                    key={code}
                    className="rounded-sm border border-line bg-bg-alt/60 px-2.5 py-2 font-mono text-[12px] tracking-wider text-fg"
                  >
                    {code}
                  </li>
                ),
              )}
            </ul>
            {saved ? (
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-success">
                <Check className="size-3.5" />
                Password updated. Your recovery codes were regenerated.
              </p>
            ) : null}
          </SheetBody>
          <SheetFooter className="flex gap-2">
            <Button size="sm" variant="secondary" className="flex-1" onClick={() => setSheetOpen(false)}>
              Done
            </Button>
            <Button size="sm" className="flex-1" onClick={() => setSheetOpen(false)}>
              <RefreshCw className="size-4" />
              Regenerate
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}

interface PrefBundle {
  id: string
  label: string
  items: { id: string; label: string; detail: string }[]
}

const ALT_PREF_BUNDLES: PrefBundle[] = [
  {
    id: 'work',
    label: 'Work',
    items: [
      { id: 'assign', label: 'Issue assigned to me', detail: 'Push, always' },
      { id: 'review', label: 'Review requested', detail: 'Push, always' },
      { id: 'summary', label: 'Weekly digest', detail: 'Email, Monday 08:00' },
    ],
  },
  {
    id: 'alerts',
    label: 'Alerts',
    items: [
      { id: 'downtime', label: 'Service downtime', detail: 'Email and SMS, cannot be disabled' },
      { id: 'spend', label: 'Spend over 80%', detail: 'Email, monthly owners' },
      { id: 'audit', label: 'Audit log export ready', detail: 'Email when the file lands' },
    ],
  },
  {
    id: 'social',
    label: 'Social',
    items: [
      { id: 'follow', label: 'New follower', detail: 'Nothing, quiet by default' },
      { id: 'mention', label: 'Mentioned in a thread', detail: 'Email, off' },
      { id: 'invite', label: 'Invited to a project', detail: 'Push, on' },
    ],
  },
]

function NotificationGroupMatrix() {
  const [on, setOn] = useState<Record<string, boolean>>({
    assign: true,
    review: true,
    summary: false,
    downtime: true,
    spend: true,
    audit: false,
    follow: false,
    mention: false,
    invite: true,
  })
  const [bundle, setBundle] = useState('work')

  const total = Object.values(on).filter(Boolean).length
  const current = ALT_PREF_BUNDLES.find((item) => item.id === bundle) ?? ALT_PREF_BUNDLES[0]
  const locked = new Set(['downtime'])

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Where Atlas interrupts you</CardTitle>
              <CardDescription className="text-[13px]">
                Every switch is independent. Downtime is the only one you cannot turn off.
              </CardDescription>
            </div>
            <Badge tone="primary" size="sm">
              {total}/9 on
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="grid gap-3 sm:grid-cols-3">
            {ALT_PREF_BUNDLES.map((group) => {
              const active = group.id === bundle
              const groupCount = group.items.filter((item) => on[item.id]).length
              return (
                <button
                  key={group.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBundle(group.id)}
                  className={cn(
                    'cursor-pointer rounded-md border px-3 py-2.5 text-left transition-colors',
                    active ? 'border-primary bg-primary-soft/50' : 'border-line bg-surface-2/30 hover:border-line-strong',
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-fg">{group.label}</span>
                    <span className="font-mono text-[11px] text-subtle tabular-nums">
                      {groupCount}/{group.items.length}
                    </span>
                  </span>
                  <span className="mt-1 block text-[11px] text-subtle">
                    {active ? 'Editing below' : 'Select to edit'}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="divide-y divide-line rounded-md border border-line px-3">
            {current.items.map((item) => {
              const isLocked = locked.has(item.id)
              return (
                <SwitchField
                  key={item.id}
                  label={
                    <span className="flex items-center gap-1.5">
                      {item.label}
                      {isLocked ? <Lock className="size-3 text-subtle" /> : null}
                    </span>
                  }
                  description={isLocked ? `${item.detail} · required for compliance` : item.detail}
                  checked={on[item.id] ?? false}
                  onCheckedChange={(value) => {
                    if (isLocked) return
                    setOn((prev) => ({ ...prev, [item.id]: value }))
                  }}
                />
              )
            })}
          </div>

          <Steps steps={['Account', 'Notifications', 'Review']} current={1} />
        </CardContent>
      </Card>
    </div>
  )
}

interface AccessKey {
  id: string
  label: string
  token: string
  scope: 'read' | 'write' | 'admin'
  expires: string
  lastUsed: string
}

const INITIAL_ACCESS_KEYS: AccessKey[] = [
  { id: 'ak1', label: 'Figma importer', token: 'atl_live_a4f19c', scope: 'write', expires: 'never', lastUsed: '4 min ago' },
  { id: 'ak2', label: 'Grafana alerts', token: 'atl_live_77bd2', scope: 'read', expires: '1 Jul 2026', lastUsed: '2 hours ago' },
  { id: 'ak3', label: 'Deploy bot', token: 'atl_test_0e5a3', scope: 'admin', expires: '14 Apr 2026', lastUsed: 'never' },
]

function AccessKeyTable() {
  const { copied, copy } = useCopy()
  const [keys, setKeys] = useState<AccessKey[]>(INITIAL_ACCESS_KEYS)
  const [issued, setIssued] = useState('')
  const [creating, setCreating] = useState(false)
  const [label, setLabel] = useState('')
  const [scope, setScope] = useState<'read' | 'write' | 'admin'>('read')
  const [days, setDays] = useState('30')
  const [revokeTarget, setRevokeTarget] = useState<AccessKey | null>(null)

  const columns: Column<AccessKey>[] = [
    {
      key: 'label',
      header: 'Name',
      render: (key) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-fg">{key.label}</p>
          <code className="font-mono text-[11px] text-subtle">{key.token}…</code>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope',
      render: (key) => (
        <Badge tone={key.scope === 'admin' ? 'danger' : key.scope === 'write' ? 'warning' : 'neutral'} size="sm">
          {key.scope}
        </Badge>
      ),
    },
    {
      key: 'expires',
      header: 'Expires',
      className: 'hidden sm:table-cell',
      render: (key) => <span className="text-[11px] text-muted">{key.expires}</span>,
    },
    {
      key: 'lastUsed',
      header: 'Last used',
      align: 'right',
      render: (key) => <span className="text-[11px] text-subtle">{key.lastUsed}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (key) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={`Actions for ${key.label}`}>
              <Ellipsis className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{key.label}</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => void copy(`${key.token}…`)}>
              <Copy className="size-4" />
              Copy prefix
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                setKeys((prev) =>
                  prev.map((item) =>
                    item.id === key.id ? { ...item, token: `atl_live_${Math.random().toString(36).slice(2, 7)}` } : item,
                  ),
                )
              }
            >
              <RefreshCw className="size-4" />
              Rotate token
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={() => setRevokeTarget(key)}>
              <Trash className="size-4" />
              Revoke
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Machine access</CardTitle>
              <CardDescription className="text-[13px]">
                Each key gets an expiry on creation, so nothing lives forever by accident.
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus className="size-4" />
              New key
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          {issued.length > 0 ? (
            <Alert tone="warning" title="Shown once">
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-xs bg-bg/60 px-2 py-1 font-mono text-[11px] text-fg">
                  {issued}
                </code>
                <Button size="xs" variant="secondary" onClick={() => void copy(issued)}>
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
                <Button size="xs" variant="ghost" aria-label="Dismiss secret" onClick={() => setIssued('')}>
                  <X className="size-3.5" />
                </Button>
              </div>
            </Alert>
          ) : null}

          <DataTable
            columns={columns}
            rows={keys}
            emptyLabel="No keys"
            empty={
              <EmptyState
                className="py-8"
                icon={<KeyRound className="size-5" />}
                title="No keys left"
                description="Every key was revoked. Create one to let a script talk to Atlas."
              />
            }
          />
        </CardContent>
      </Card>

      <Dialog open={creating} onOpenChange={setCreating} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">Create a key</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3.5">
            <Field
              label="What is it for?"
              htmlFor="auth2-key-label"
              hint="Name it after the integration so revoking is obvious later."
            >
              <Input
                id="auth2-key-label"
                placeholder="Zapier triggers"
                value={label}
                onChange={(event) => setLabel(event.target.value)}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Scope" htmlFor="auth2-key-scope">
                <Select
                  value={scope}
                  onValueChange={(value) => setScope(value as 'read' | 'write' | 'admin')}
                  options={[
                    { value: 'read', label: 'Read only' },
                    { value: 'write', label: 'Read and write' },
                    { value: 'admin', label: 'Admin' },
                  ]}
                />
              </Field>
              <Field label="Expires after" htmlFor="auth2-key-days">
                <Select
                  value={days}
                  onValueChange={setDays}
                  options={[
                    { value: '7', label: '7 days' },
                    { value: '30', label: '30 days' },
                    { value: '90', label: '90 days' },
                  ]}
                />
              </Field>
            </div>
            <Alert tone="info" icon={<ShieldCheck className="mt-0.5 size-4 text-info" />}>
              The secret is displayed once. Store it in your secret manager before closing.
            </Alert>
          </DialogBody>
          <DialogFooter>
            <Button size="sm" variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={label.trim().length < 3}
              onClick={() => {
                const prefix = `atl_live_${Math.random().toString(36).slice(2, 7)}`
                setKeys((prev) => [
                  {
                    id: `ak${prev.length + 1}`,
                    label: label.trim(),
                    token: prefix,
                    scope,
                    expires: days === '7' ? 'in 7 days' : days === '30' ? 'in 30 days' : 'in 90 days',
                    lastUsed: 'never',
                  },
                  ...prev,
                ])
                setIssued(`${prefix}_${Math.random().toString(36).slice(2, 16)}`)
                setLabel('')
                setScope('read')
                setCreating(false)
              }}
            >
              Create key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={revokeTarget !== null}
        onOpenChange={(value) => {
          if (!value) setRevokeTarget(null)
        }}
      >
        <AlertDialogContent>
          <div className="space-y-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-danger/15 text-danger">
              <Trash className="size-4" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-fg">
                Revoke “{revokeTarget?.label ?? ''}”?
              </h2>
              <p className="text-[13px] leading-relaxed text-muted">
                Anything using it gets <code className="font-mono text-xs">401</code> on its next call. Revocation
                cannot be undone.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (revokeTarget) setKeys((prev) => prev.filter((item) => item.id !== revokeTarget.id))
                  setRevokeTarget(null)
                }}
              >
                Revoke key
              </AlertDialogAction>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

interface DeviceSession {
  id: string
  device: string
  agent: string
  place: string
  seen: string
  mine: boolean
}

const INITIAL_DEVICES: DeviceSession[] = [
  { id: 'd1', device: 'MacBook Pro 16”', agent: 'Chrome 141 · macOS 16', place: 'Berlin, DE · office IP', seen: 'Active now', mine: true },
  { id: 'd2', device: 'iPhone 17 Pro', agent: 'Atlas iOS 4.2 · iOS 19', place: 'Berlin, DE · cellular', seen: '22 min ago', mine: false },
  { id: 'd3', device: 'Framework 13', agent: 'Firefox 133 · Ubuntu', place: 'Porto, PT · home IP', seen: '9 days ago', mine: false },
]

function deviceIcon(device: string): ReactElement {
  if (device.startsWith('iPhone')) return <Smartphone className="size-4" />
  if (device.startsWith('Mac')) return <Laptop className="size-4" />
  return <Monitor className="size-4" />
}

function SessionDeviceList() {
  const [devices, setDevices] = useState<DeviceSession[]>(INITIAL_DEVICES)
  const [openId, setOpenId] = useState('')
  const [signOutAll, setSignOutAll] = useState(false)
  const [signedOut, setSignedOut] = useState('')

  const others = devices.filter((device) => !device.mine).length
  const open = devices.find((device) => device.id === openId)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Signed-in devices</CardTitle>
              <CardDescription className="text-[13px]">
                Anything unfamiliar? End the session and change your password.
              </CardDescription>
            </div>
            <Badge tone="neutral" size="sm">
              {devices.length} active
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <ul className="divide-y divide-line rounded-md border border-line">
            {devices.map((device) => (
              <li key={device.id} className="flex items-start gap-3 px-3 py-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
                  {deviceIcon(device.device)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-[13px] font-medium text-fg">{device.device}</p>
                    {device.mine ? (
                      <Badge tone="success" size="sm">
                        This device
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-subtle">{device.agent}</p>
                  <p className="mt-0.5 truncate text-[11px] text-subtle">{device.place}</p>
                  <p className="mt-1 text-[11px] text-muted">{device.seen}</p>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setOpenId(openId === device.id ? '' : device.id)}
                  >
                    {openId === device.id ? 'Hide' : 'Details'}
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={device.mine}
                    onClick={() => setSignedOut(device.device)}
                  >
                    Sign out
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {devices.length === 1 ? (
            <p className="rounded-md border border-dashed border-line px-3 py-3 text-center text-[11px] text-subtle">
              Every other device has been signed out.
            </p>
          ) : null}

          {signedOut.length > 0 ? (
            <p className="flex items-center gap-1.5 text-[11px] text-success">
              <CircleCheck className="size-3.5" />
              Signed out of {signedOut}.
            </p>
          ) : null}

          {open ? (
            <div className="space-y-1.5 rounded-md border border-line bg-surface-2/40 p-3 text-[11px]">
              <p className="font-mono text-fg">tok_{open.id}a94c7e2b</p>
              <p className="text-subtle">
                Issued {open.seen === 'Active now' ? 'today at 09:12' : 'on 12 March'} · refreshes every 24 hours ·
                IP 82.14.{open.id}d1.09
              </p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-subtle">Signing out everywhere also revokes your API keys.</p>
            <Button size="xs" variant="secondary" disabled={others === 0} onClick={() => setSignOutAll(true)}>
              Sign out {others} other{others === 1 ? '' : 's'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={signOutAll} onOpenChange={setSignOutAll}>
        <AlertDialogContent>
          <div className="space-y-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-warning/15 text-warning">
              <TriangleAlert className="size-4" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-fg">End all other sessions?</h2>
              <p className="text-[13px] leading-relaxed text-muted">
                {others} {others === 1 ? 'device' : 'devices'} will have to sign in again. This device stays active.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <AlertDialogCancel>Leave them</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setDevices((prev) => prev.filter((device) => device.mine))
                  setSignedOut('every other device')
                }}
              >
                End sessions
              </AlertDialogAction>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const PLAN_MATRIX = [
  { id: 'starter', name: 'Starter', seat: 12, projects: '3 projects', sso: false, ssoLabel: '—', audit: '7 days', sla: 'None' },
  { id: 'team', name: 'Team', seat: 26, projects: 'Unlimited', sso: true, ssoLabel: 'Google, Okta', audit: '90 days', sla: '99.5%' },
  { id: 'scale', name: 'Scale', seat: 54, projects: 'Unlimited', sso: true, ssoLabel: 'SAML 2.0', audit: '2 years', sla: '99.9%' },
]

function PlanUpgradeMatrix() {
  const [plan, setPlan] = useState('team')
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('annual')
  const [seats, setSeats] = useState(18)
  const [confirmPlan, setConfirmPlan] = useState('')
  const [applied, setApplied] = useState('')

  const selected = PLAN_MATRIX.find((entry) => entry.id === plan) ?? PLAN_MATRIX[1]
  const target = PLAN_MATRIX.find((entry) => entry.id === confirmPlan)
  const total = selected.seat * seats
  const order = PLAN_MATRIX.map((entry) => entry.id)
  const isDowngrade = confirmPlan.length > 0 && order.indexOf(confirmPlan) < order.indexOf(plan)

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Plan and seats</CardTitle>
              <CardDescription className="text-[13px]">
                Seats bill per head. Changing plan prorates to the day.
              </CardDescription>
            </div>
            <Segmented
              size="sm"
              value={cycle}
              onChange={setCycle}
              options={[
                { value: 'monthly', label: 'Monthly' },
                { value: 'annual', label: 'Annual −20%' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5 p-4 pt-0">
          {applied.length > 0 ? (
            <Alert tone="success" title="Subscription updated" icon={<Crown className="mt-0.5 size-4 text-success" />}>
              You are on {applied}. The next invoice reflects it immediately.
            </Alert>
          ) : null}

          <div className="overflow-x-auto rounded-md border border-line">
            <table className={tableVariants.base}>
              <thead className="bg-surface-2/60">
                <tr>
                  <th scope="col" className={tableVariants.head}>
                    Plan
                  </th>
                  <th scope="col" className={tableVariants.head}>
                    Per seat
                  </th>
                  <th scope="col" className={cn(tableVariants.head, 'hidden sm:table-cell')}>
                    SSO
                  </th>
                  <th scope="col" className={cn(tableVariants.head, 'hidden sm:table-cell')}>
                    Audit log
                  </th>
                  <th scope="col" className={tableVariants.head}>
                    SLA
                  </th>
                  <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                    Choose
                  </th>
                </tr>
              </thead>
              <tbody>
                {PLAN_MATRIX.map((entry) => {
                  const active = entry.id === plan
                  return (
                    <tr key={entry.id} className={cn(tableVariants.row, active && 'bg-primary-soft/40')}>
                      <td className={tableVariants.cell}>
                        <span className="flex items-center gap-1.5 font-medium text-fg">
                          {entry.name}
                          {applied === entry.name ? <Check className="size-3.5 text-success" /> : null}
                        </span>
                        <span className="text-[11px] text-subtle">{entry.projects}</span>
                      </td>
                      <td className={cn(tableVariants.cell, 'font-mono text-[13px] text-fg tabular-nums')}>
                        ${cycle === 'annual' ? Math.round(entry.seat * 0.8) : entry.seat}
                      </td>
                      <td className={cn(tableVariants.cell, 'hidden text-muted sm:table-cell')}>
                        {entry.sso ? entry.ssoLabel : '—'}
                      </td>
                      <td className={cn(tableVariants.cell, 'hidden text-muted sm:table-cell')}>{entry.audit}</td>
                      <td className={cn(tableVariants.cell, 'text-muted')}>{entry.sla}</td>
                      <td className={cn(tableVariants.cell, 'text-right')}>
                        <Button
                          size="xs"
                          variant={active ? 'secondary' : 'outline'}
                          disabled={active}
                          onClick={() => setConfirmPlan(entry.id)}
                        >
                          {active ? 'Current' : 'Switch'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="auth2-plan-seats">Seats</Label>
              <span className="font-mono text-[11px] text-subtle tabular-nums">
                {seats} × ${cycle === 'annual' ? Math.round(selected.seat * 0.8) : selected.seat} = ${total}/
                {cycle === 'annual' ? 'yr' : 'mo'}
              </span>
            </div>
            <Slider
              id="auth2-plan-seats"
              value={[seats]}
              min={3}
              max={80}
              step={1}
              aria-label="Seats"
              onValueChange={(values) => {
                const next = values[0]
                if (typeof next === 'number') setSeats(next)
              }}
            />
            <div className="flex justify-between text-[10px] text-subtle">
              <span>3</span>
              <span>80</span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <p className="flex items-center gap-1.5 text-[11px] text-subtle">
            <CreditCard className="size-3.5" />
            Visa ending 8813 · renews 1 April 2026
          </p>
          <Button size="sm" onClick={() => setConfirmPlan(plan === 'team' ? 'scale' : 'team')}>
            {plan === 'team' ? 'Upgrade to Scale' : 'Downgrade to Team'}
          </Button>
        </CardFooter>
      </Card>

      <Dialog open={confirmPlan.length > 0} onOpenChange={(value) => { if (!value) setConfirmPlan('') }} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              {isDowngrade ? 'Downgrade' : 'Upgrade'} to {target?.name}
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <dl className="space-y-2 rounded-md border border-line bg-surface-2/40 p-3 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">{target?.name} × {seats} seats</dt>
                <dd className="font-medium text-fg tabular-nums">
                  ${(target?.seat ?? 0) * seats}/{cycle === 'annual' ? 'yr' : 'mo'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Unused Starter time</dt>
                <dd className="font-medium text-success tabular-nums">−$41</dd>
              </div>
              <Separator className="my-1" />
              <div className="flex items-center justify-between gap-3">
                <dt className="font-medium text-fg">Due today</dt>
                <dd className="font-display text-base font-semibold text-fg tabular-nums">
                  ${isDowngrade ? 0 : Math.max(0, (target?.seat ?? 0) * seats - 41)}
                </dd>
              </div>
            </dl>
            {isDowngrade ? (
              <Alert tone="warning" title="Two things break on downgrade">
                SSO for Google and Okta, plus the audit log beyond 90 days. Both are deleted after 30 days.
              </Alert>
            ) : (
              <Alert tone="info" icon={<RefreshCw className="mt-0.5 size-4 text-info" />}>
                Your renewal date does not move. The difference is prorated for the rest of March.
              </Alert>
            )}
          </DialogBody>
          <DialogFooter>
            <Button size="sm" variant="ghost" onClick={() => setConfirmPlan('')}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (target) {
                  setPlan(target.id)
                  setApplied(target.name)
                }
                setConfirmPlan('')
              }}
            >
              {isDowngrade ? 'Downgrade anyway' : 'Confirm and pay'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const ORGANISATIONS = [
  { id: 'org1', name: 'Northwind Design', plan: 'Team', seats: '18 / 25', role: 'Owner', initials: 'ND' },
  { id: 'org2', name: 'Northwind Labs', plan: 'Starter', seats: '4 / 10', role: 'Admin', initials: 'NL' },
  { id: 'org3', name: 'Fernwood Studio', plan: 'Starter', seats: '2 / 5', role: 'Member', initials: 'FS' },
  { id: 'org4', name: 'Personal workspace', plan: 'Free', seats: '1 / 3', role: 'Owner', initials: 'PW' },
]

const NEW_ORG_NAMES = ['northwind design', 'northwind designs', 'northwind', 'fernwood studio']

function OrganisationSwitcher() {
  const [active, setActive] = useState(ORGANISATIONS[0].id)
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [region, setRegion] = useState('eu')
  const [list, setList] = useState(ORGANISATIONS)

  const trimmed = draftName.trim()
  const duplicate = NEW_ORG_NAMES.some((name) => name === trimmed.toLowerCase())
  const tooShort = trimmed.length > 0 && trimmed.length < 3
  const blocked = duplicate || tooShort || trimmed.length === 0
  const visible = list.filter((org) => org.name.toLowerCase().includes(query.trim().toLowerCase()))
  const current = list.find((org) => org.id === active) ?? list[0]

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Organisations</CardTitle>
              <CardDescription className="text-[13px]">
                Four workspaces. Your role decides what you can do in each.
              </CardDescription>
            </div>
            <Button size="xs" onClick={() => setCreating(true)}>
              <Plus className="size-3.5" />
              New
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-line-strong"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-[11px] font-medium text-primary">
                  {current.initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-fg">{current.name}</span>
                  <span className="block truncate text-[11px] text-subtle">
                    {current.plan} · {current.role} · {current.seats} seats
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-subtle" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72">
              <div className="space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search organisations"
                    aria-label="Search organisations"
                    className="h-8 w-full rounded-md border border-line bg-surface pr-2 pl-8 text-[13px] text-fg outline-none placeholder:text-subtle focus:border-primary focus:ring-2 focus:ring-primary/25"
                  />
                </div>
                <ul className="space-y-1">
                  {visible.length === 0 ? (
                    <li className="rounded-md border border-dashed border-line px-2.5 py-3 text-center text-[11px] text-subtle">
                      Nothing matches “{query.trim()}”.
                    </li>
                  ) : (
                    visible.map((org) => (
                      <li key={org.id}>
                        <button
                          type="button"
                          aria-current={org.id === active}
                          onClick={() => setActive(org.id)}
                          className={cn(
                            'flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-left transition-colors',
                            org.id === active ? 'bg-primary-soft text-fg' : 'hover:bg-surface-2',
                          )}
                        >
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-surface-2 text-[10px] font-medium text-muted">
                            {org.initials}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] text-fg">{org.name}</span>
                            <span className="block truncate text-[10px] text-subtle">
                              {org.plan} · {org.seats} seats
                            </span>
                          </span>
                          <Badge tone={org.role === 'Owner' ? 'primary' : 'neutral'} size="sm">
                            {org.role}
                          </Badge>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </PopoverContent>
          </Popover>

          <ul className="divide-y divide-line rounded-md border border-line">
            {list.map((org) => (
              <li key={org.id} className="flex items-center gap-3 px-3 py-2.5">
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-sm text-[10px] font-medium',
                    org.id === active ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-subtle',
                  )}
                >
                  {org.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] text-fg">{org.name}</p>
                  <p className="truncate text-[11px] text-subtle">
                    {org.plan} plan · {org.seats} seats used
                  </p>
                </div>
                <Badge tone={org.id === active ? 'success' : 'neutral'} size="sm">
                  {org.id === active ? 'Active' : org.role}
                </Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Dialog open={creating} onOpenChange={setCreating} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">Create an organisation</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <Field
              label="Organisation name"
              htmlFor="auth2-org-name"
              error={
                duplicate
                  ? 'An organisation with a similar name already exists.'
                  : tooShort
                    ? 'Use at least 3 characters.'
                    : undefined
              }
            >
              <Input
                id="auth2-org-name"
                placeholder="Atlas Systems"
                value={draftName}
                aria-invalid={duplicate || tooShort}
                onChange={(event) => setDraftName(event.target.value)}
              />
            </Field>
            <div className="space-y-2 rounded-md border border-line bg-surface-2/40 p-3">
              <Label>Default region</Label>
              <Select
                size="sm"
                value={region}
                onValueChange={setRegion}
                options={[
                  { value: 'eu', label: 'Europe (Frankfurt)' },
                  { value: 'us', label: 'North America (Virginia)' },
                ]}
              />
              <p className="text-[11px] text-subtle">
                Files will live in {region === 'eu' ? 'Frankfurt' : 'Virginia'} by default. Moving later re-replicates everything.
              </p>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button size="sm" variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={blocked}
              onClick={() => {
                const name = trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
                setList((prev) => [
                  {
                    id: `org${prev.length + 1}`,
                    name,
                    plan: 'Starter',
                    seats: '1 / 10',
                    role: 'Owner',
                    initials: name
                      .split(' ')
                      .map((part) => part.charAt(0))
                      .join('')
                      .slice(0, 2)
                      .toUpperCase(),
                  },
                  ...prev,
                ])
                setDraftName('')
                setCreating(false)
              }}
            >
              Create organisation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const SSO_DIRECTORIES = [
  { domain: 'northwind.co', idp: 'Okta', region: 'eu-central-1', seats: 214 },
  { domain: 'fernwood.studio', idp: 'Google Workspace', region: 'us-east-1', seats: 41 },
  { domain: 'brightsail.io', idp: 'Microsoft Entra ID', region: 'eu-west-2', seats: 96 },
]

function SsoDirectoryLogin() {
  const [email, setEmail] = useState('mira.chen@northwind.co')
  const [domain, setDomain] = useState('northwind.co')
  const [phase, setPhase] = useState<'idle' | 'busy' | 'done'>('idle')

  const match = SSO_DIRECTORIES.find((entry) => entry.domain === domain)
  const emailOk = EMAIL_PATTERN.test(email)

  useEffect(() => {
    if (phase !== 'busy') return
    const timer = window.setTimeout(() => setPhase('done'), 1200)
    return () => window.clearTimeout(timer)
  }, [phase])

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="p-5 pb-3">
          <span className="flex size-9 items-center justify-center rounded-md bg-surface-2 text-primary">
            <Building2 className="size-4" />
          </span>
          <CardTitle className="text-base">Single sign-on</CardTitle>
          <CardDescription className="text-[13px]">
            Type your work address and we route you to the right identity provider.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {phase === 'done' && match ? (
            <div className="space-y-3">
              <Alert tone="success" title="Signed in through SSO" icon={<BadgeCheck className="mt-0.5 size-4 text-success" />}>
                {match.idp} issued a session for {match.seats} people in {match.region}.
              </Alert>
              <Button size="sm" variant="outline" block onClick={() => setPhase('idle')}>
                Sign in as someone else
              </Button>
            </div>
          ) : (
            <form
              className="space-y-3.5"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (match) setPhase('busy')
              }}
            >
              <Field
                label="Work email"
                htmlFor="auth2-sso-email"
                hint="We only read the part after the @."
                error={email.length > 0 && !emailOk ? 'That address is not complete.' : undefined}
              >
                <Input
                  id="auth2-sso-email"
                  type="email"
                  autoComplete="email"
                  placeholder="mira@northwind.co"
                  value={email}
                  onChange={(event) => {
                    const value = event.target.value
                    setEmail(value)
                    setDomain(value.split('@')[1] ?? '')
                  }}
                />
              </Field>

              <div className="rounded-md border border-line bg-surface-2/40 p-3">
                {match ? (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-[13px] font-medium text-fg">
                      <ShieldCheck className="size-4 text-success" />
                      {match.idp} manages {match.domain}
                    </p>
                    <dl className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <dt className="text-subtle">Directory</dt>
                      <dd className="text-fg">{match.seats} people</dd>
                      <dt className="text-subtle">Region</dt>
                      <dd className="text-fg">{match.region}</dd>
                      <dt className="text-subtle">Just-in-time</dt>
                      <dd className="text-fg">Enabled</dd>
                    </dl>
                  </div>
                ) : (
                  <p className="text-[12px] leading-relaxed text-muted">
                    {domain.length > 0 ? (
                      <>
                        No SSO directory for{' '}
                        <span className="font-mono text-fg">{domain}</span>. Fall back to a password below.
                      </>
                    ) : (
                      'Enter your address to look up your workspace directory.'
                    )}
                  </p>
                )}
              </div>

              <Button type="submit" block loading={phase === 'busy'} disabled={!match}>
                {phase === 'busy' ? null : <Shield className="size-4" />}
                {match ? `Continue with ${match.idp}` : 'No provider found'}
              </Button>

              <OrRule label="or" />

              <Button
                size="sm"
                variant="outline"
                block
                onClick={() => {
                  setEmail('')
                  setDomain('')
                }}
              >
                Use a password instead
              </Button>
            </form>
          )}
        </CardContent>

        <CardFooter className="justify-center p-4 pt-3">
          <p className="text-[11px] text-subtle">
            Trouble? <span className="text-primary">Contact your IT administrator</span>.
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'auth2-sign-in-split',
    name: { zh: '分栏登录', en: 'Split Panel Sign In' },
    description: { zh: '左侧品牌栏加右侧表单的登录布局，含真实邮箱与密码校验', en: 'A brand rail beside the sign-in form with live email and password validation' },
    category: 'auth',
    tags: ['sign-in', 'layout', 'validation'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-checkbox'],
    demo: SignInSplitPanel,
  },
  {
    id: 'auth2-signup-rule-meter',
    name: { zh: '注册规则强度计', en: 'Sign Up Rule Meter' },
    description: { zh: '五条互不依赖的规则各自判定，组成强度分并闸门提交', en: 'Five independent rules each vote, forming a score that gates the submit' },
    category: 'auth',
    tags: ['sign-up', 'password', 'validation'],
    engines: ['css'],
    deps: [],
    demo: SignUpRuleMeter,
  },
  {
    id: 'auth2-forgot-recovery-paths',
    name: { zh: '找回密码多路径', en: 'Forgot Password Recovery Paths' },
    description: { zh: '重发倒计时加上密码、密钥与支持三条回退路径', en: 'A resend countdown beside three alternative recovery paths' },
    category: 'auth',
    tags: ['reset', 'email', 'recovery'],
    engines: ['css'],
    deps: [],
    demo: ForgotPasswordRecovery,
  },
  {
    id: 'auth2-reset-password-match',
    name: { zh: '重置密码匹配校验', en: 'Reset Password With Match Check' },
    description: { zh: '链接倒计时过期后失效，两次输入不一致时禁止提交', en: 'An expiring link timer plus a match check that blocks submission' },
    category: 'auth',
    tags: ['reset', 'password', 'timer'],
    engines: ['css'],
    deps: [],
    demo: ResetPasswordMatch,
  },
  {
    id: 'auth2-magic-link-request',
    name: { zh: '免密链接请求', en: 'Magic Link Request' },
    description: { zh: '链接有效期倒计时与跨设备接力的六位码交接', en: 'A link expiry countdown with a six-digit handoff for other devices' },
    category: 'auth',
    tags: ['magic-link', 'otp', 'timer'],
    engines: ['css'],
    deps: [],
    demo: MagicLinkRequest,
  },
  {
    id: 'auth2-two-factor-cooldown',
    name: { zh: '两步验证重发冷却', en: 'Two Factor With Resend Cooldown' },
    description: { zh: '重发冷却计时与失败次数上限，锁定后提供替代方式', en: 'A resend cooldown and an attempt ceiling that offers a way out on lockout' },
    category: 'auth',
    tags: ['2fa', 'otp', 'security'],
    engines: ['css'],
    deps: [],
    demo: TwoFactorCooldown,
  },
  {
    id: 'auth2-social-grid',
    name: { zh: '第三方登录网格', en: 'Social Sign In Grid' },
    description: { zh: '四张说明卡组成的登录网格，含邮箱验证码兜底', en: 'A four-card grid of sign-in methods with an email-code fallback' },
    category: 'auth',
    tags: ['sso', 'passkey', 'grid'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-checkbox'],
    demo: AltSocialGrid,
  },
  {
    id: 'auth2-account-avatar-upload',
    name: { zh: '账户头像上传', en: 'Account Avatar Upload' },
    description: { zh: '真实文件选择校验类型与体积，非法文件阻止保存', en: 'A real file input validating type and size, with rejections blocking save' },
    category: 'auth',
    tags: ['settings', 'avatar', 'upload'],
    engines: ['radix'],
    deps: ['@radix-ui/react-select'],
    demo: AccountAvatarUpload,
  },
  {
    id: 'auth2-profile-bio-budget',
    name: { zh: '简介字数预算', en: 'Profile Bio Budget' },
    description: { zh: '字数预算条与被禁用的建议句，超预算时禁止发布', en: 'A character budget with blocked suggestions and a publish guard' },
    category: 'auth',
    tags: ['profile', 'validation', 'textarea'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-switch'],
    demo: ProfileBioBudget,
  },
  {
    id: 'auth2-security-factor-rows',
    name: { zh: '安全因子行', en: 'Security Factor Rows' },
    description: { zh: '行为行切换二次因子、密码对话框与会话有效期', en: 'Behaviour rows for the active factor, a password dialog, and session lifetime' },
    category: 'auth',
    tags: ['security', '2fa', 'dialog'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog', '@radix-ui/react-switch', '@radix-ui/react-select'],
    demo: SecurityFactorRows,
  },
  {
    id: 'auth2-notification-matrix',
    name: { zh: '通知开关矩阵', en: 'Notification Group Matrix' },
    description: { zh: '分组卡片与独立开关，降级告警不可关闭', en: 'Group cards with independent switches, one of which cannot be disabled' },
    category: 'auth',
    tags: ['settings', 'toggles', 'groups'],
    engines: ['radix'],
    deps: ['@radix-ui/react-switch', '@radix-ui/react-progress'],
    demo: NotificationGroupMatrix,
  },
  {
    id: 'auth2-access-key-table',
    name: { zh: '访问密钥表格', en: 'Access Key Table' },
    description: { zh: '带作用域与有效期的密钥表，创建后仅展示一次密钥', en: 'A scoped, expiring key table whose secret is revealed exactly once' },
    category: 'auth',
    tags: ['api-key', 'table', 'destructive'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-alert-dialog'],
    demo: AccessKeyTable,
  },
  {
    id: 'auth2-session-devices',
    name: { zh: '登录设备管理', en: 'Session Device List' },
    description: { zh: '按设备列出登录会话，可查看令牌并单独或批量下线', en: 'Sessions listed per device with token details and per-device sign-out' },
    category: 'auth',
    tags: ['sessions', 'security', 'list'],
    engines: ['radix'],
    deps: ['@radix-ui/react-alert-dialog'],
    demo: SessionDeviceList,
  },
  {
    id: 'auth2-plan-upgrade-matrix',
    name: { zh: '套餐升级矩阵', en: 'Plan Upgrade Matrix' },
    description: { zh: '套餐对比表加席位滑杆，降级时提示将失效的能力', en: 'A plan comparison table with a seat slider and downgrade consequences' },
    category: 'auth',
    tags: ['billing', 'pricing', 'upgrade'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog', '@radix-ui/react-slider'],
    demo: PlanUpgradeMatrix,
  },
  {
    id: 'auth2-org-switcher',
    name: { zh: '组织切换器', en: 'Organisation Switcher' },
    description: { zh: '带搜索的组织浮层与重名检测的新建组织流程', en: 'A searchable organisation popover plus a duplicate-aware creation flow' },
    category: 'auth',
    tags: ['workspace', 'switcher', 'validation'],
    engines: ['radix'],
    deps: ['@radix-ui/react-popover', '@radix-ui/react-dialog', '@radix-ui/react-select'],
    demo: OrganisationSwitcher,
  },
  {
    id: 'auth2-sso-directory',
    name: { zh: 'SSO 目录登录', en: 'SSO Directory Login' },
    description: { zh: '按邮箱域名路由到身份提供方，未命中时回退密码', en: 'Routes by email domain to the right identity provider with a password fallback' },
    category: 'auth',
    tags: ['sso', 'saml', 'form'],
    engines: ['css'],
    deps: [],
    demo: SsoDirectoryLogin,
  },
]

export default entries