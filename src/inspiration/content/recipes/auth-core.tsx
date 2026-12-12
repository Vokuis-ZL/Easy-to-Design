import { useEffect, useMemo, useState, type FormEvent, type ReactElement } from 'react'
import {
  AtSign,
  BadgeCheck,
  BellRing,
  Check,
  CircleAlert,
  CircleCheck,
  Copy,
  CreditCard,
  Crown,
  Ellipsis,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  Image,
  KeyRound,
  Laptop,
  Link,
  Loader,
  Lock,
  Mail,
  Monitor,
  Plus,
  RefreshCw,
  ScanFace,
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
  SwitchField,
  Textarea,
} from '@/components/ui/inputs'
import {
  DataTable,
  EmptyState,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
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
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/overlays'
import { useCopy } from '@/lib/hooks'
import { cn } from '@/lib/utils'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

interface StrengthResult {
  score: number
  label: string
  tone: 'danger' | 'warning' | 'accent' | 'success'
  checks: { id: string; label: string; passed: boolean }[]
}

function scorePassword(value: string): StrengthResult {
  const checks = [
    { id: 'length', label: 'At least 10 characters', passed: value.length >= 10 },
    { id: 'case', label: 'Upper and lower case', passed: /[a-z]/.test(value) && /[A-Z]/.test(value) },
    { id: 'digit', label: 'A number', passed: /\d/.test(value) },
    { id: 'symbol', label: 'A symbol', passed: /[^\w\s]/.test(value) },
  ]
  const score = checks.filter((check) => check.passed).length
  const meta = [
    { label: 'Too weak', tone: 'danger' as const },
    { label: 'Weak', tone: 'danger' as const },
    { label: 'Fair', tone: 'warning' as const },
    { label: 'Strong', tone: 'success' as const },
    { label: 'Excellent', tone: 'success' as const },
  ][score]
  return { score, label: meta.label, tone: meta.tone, checks }
}

function PasswordMeter({ value }: { value: string }): ReactElement {
  const strength = useMemo(() => scorePassword(value), [value])
  return (
    <div role="group" aria-label="Password strength" className="space-y-2">
      <Progress value={(strength.score / 4) * 100} tone={strength.tone} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-subtle">Password strength</span>
        <span
          className={cn(
            'text-[11px] font-medium',
            strength.tone === 'danger' && 'text-danger',
            strength.tone === 'warning' && 'text-warning',
            strength.tone === 'success' && 'text-success',
          )}
        >
          {value.length > 0 ? strength.label : 'Enter a password'}
        </span>
      </div>
      <ul className="grid gap-1 sm:grid-cols-2">
        {strength.checks.map((check) => (
          <li
            key={check.id}
            className={cn(
              'flex items-center gap-1.5 text-[11px]',
              check.passed ? 'text-success' : 'text-subtle',
            )}
          >
            {check.passed ? (
              <CircleCheck className="size-3 shrink-0" />
            ) : (
              <span className="size-3 shrink-0 rounded-full border border-current" aria-hidden />
            )}
            {check.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

function AuthDivider({ label }: { label: string }): ReactElement {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-line" />
      <span className="text-[11px] tracking-wide text-subtle uppercase">{label}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}

function SignInCard() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [reveal, setReveal] = useState(false)
  const [remember, setRemember] = useState(true)
  const [touched, setTouched] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const [notice, setNotice] = useState('')

  const emailError = touched && email.length > 0 && !EMAIL_PATTERN.test(email) ? 'Enter a valid email address.' : ''
  const passwordError = touched && password.length === 0 ? 'Password is required.' : ''
  const canSubmit = EMAIL_PATTERN.test(email) && password.length >= 8

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setTouched(true)
    if (!canSubmit) return
    setStatus('loading')
  }

  useEffect(() => {
    if (status !== 'loading') return
    const timer = window.setTimeout(() => setStatus('done'), 1100)
    return () => window.clearTimeout(timer)
  }, [status])

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="items-center p-5 pb-3 text-center">
          <span className="mb-1 flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary">
            <Sparkles className="size-4" />
          </span>
          <CardTitle className="text-base">Sign in to Atlas</CardTitle>
          <CardDescription className="text-[13px]">
            Welcome back. Use your work email to continue.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {status === 'done' ? (
            <div className="space-y-3 py-2">
              <Alert tone="success" title="Signed in" icon={<CircleCheck className="mt-0.5 size-4 text-success" />}>
                Redirecting you to the dashboard now.
              </Alert>
              <Button
                size="sm"
                variant="outline"
                block
                onClick={() => {
                  setStatus('idle')
                  setPassword('')
                  setTouched(false)
                }}
              >
                Back to the form
              </Button>
            </div>
          ) : (
            <form className="space-y-3.5" onSubmit={submit} noValidate>
              <Field label="Work email" htmlFor="auth-signin-email" error={emailError}>
                <Input
                  id="auth-signin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@atlas.design"
                  value={email}
                  aria-invalid={emailError.length > 0}
                  onChange={(event) => setEmail(event.target.value)}
                  onBlur={() => setTouched(true)}
                />
              </Field>

              <Field
                label="Password"
                htmlFor="auth-signin-password"
                error={passwordError}
                hint={passwordError.length === 0 ? 'At least 8 characters.' : undefined}
              >
                <div className="relative">
                  <Input
                    id="auth-signin-password"
                    type={reveal ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="pr-10"
                    value={password}
                    aria-invalid={passwordError.length > 0}
                    onChange={(event) => setPassword(event.target.value)}
                    onBlur={() => setTouched(true)}
                  />
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label={reveal ? 'Hide password' : 'Show password'}
                        onClick={() => setReveal((value) => !value)}
                        className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-xs p-1.5 text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
                      >
                        {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>{reveal ? 'Hide password' : 'Show password'}</TooltipContent>
                  </Tooltip>
                </div>
              </Field>

              <div className="flex items-center justify-between gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-muted">
                  <Checkbox
                    checked={remember}
                    onCheckedChange={(value) => setRemember(value === true)}
                  />
                  Keep me signed in
                </label>
                <Button size="xs" variant="link" className="text-xs" onClick={() => setNotice('reset')}>
                  Forgot password?
                </Button>
              </div>

              {notice === 'reset' ? (
                <Alert tone="info" title="Reset link requested" icon={<Mail className="mt-0.5 size-4 text-info" />}>
                  We sent a reset link to{' '}
                  <span className="font-medium text-fg">{email.length > 0 ? email : 'your email address'}</span>.
                </Alert>
              ) : null}

              <Button type="submit" block loading={status === 'loading'}>
                {status === 'loading' ? null : <Lock className="size-4" />}
                Sign in
              </Button>

              <p className="text-center text-xs text-subtle">
                New here?{' '}
                <Button size="xs" variant="link" className="text-xs" onClick={() => setNotice('signup')}>
                  Create an account
                </Button>
              </p>
              {notice === 'signup' ? (
                <p className="text-center text-[11px] text-subtle">
                  Sign-up needs a name, a work email, and a 10-character passphrase.
                </p>
              ) : null}
            </form>
          )}
        </CardContent>

        <CardFooter className="justify-center p-4 pt-3">
          <p className="flex items-center gap-1.5 text-[11px] text-subtle">
            <ShieldCheck className="size-3.5 text-success" />
            Protected by passkeys and hardware keys
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}

function SignUpWithStrength() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const [notice, setNotice] = useState(false)

  const strength = useMemo(() => scorePassword(password), [password])
  const nameError = name.length > 0 && name.trim().length < 2 ? 'Tell us what to call you.' : ''
  const emailError = email.length > 0 && !EMAIL_PATTERN.test(email) ? 'That email looks incomplete.' : ''
  const canSubmit =
    name.trim().length >= 2 && EMAIL_PATTERN.test(email) && strength.score >= 3 && accepted

  useEffect(() => {
    if (status !== 'loading') return
    const timer = window.setTimeout(() => setStatus('done'), 1200)
    return () => window.clearTimeout(timer)
  }, [status])

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="p-5 pb-3">
          <CardTitle className="text-base">Create your account</CardTitle>
          <CardDescription className="text-[13px]">
            Free for 3 projects. No card required to start.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {status === 'done' ? (
            <Alert tone="success" title="Check your inbox">
              We sent a verification link to <span className="font-medium text-fg">{email}</span>.
            </Alert>
          ) : (
            <form
              className="space-y-3.5"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (canSubmit) setStatus('loading')
              }}
            >
              <Field label="Full name" htmlFor="auth-signup-name" error={nameError}>
                <Input
                  id="auth-signup-name"
                  autoComplete="name"
                  placeholder="Mira Chen"
                  value={name}
                  aria-invalid={nameError.length > 0}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>

              <Field label="Work email" htmlFor="auth-signup-email" error={emailError}>
                <Input
                  id="auth-signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@atlas.design"
                  value={email}
                  aria-invalid={emailError.length > 0}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>

              <Field label="Password" htmlFor="auth-signup-password">
                <Input
                  id="auth-signup-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Choose a strong passphrase"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </Field>

              <PasswordMeter value={password} />

              <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface-2/40 px-2.5 py-2">
                <Checkbox
                  checked={accepted}
                  onCheckedChange={(value) => setAccepted(value === true)}
                  className="mt-0.5"
                />
                <span className="min-w-0 text-[12px] leading-relaxed text-muted">
                  I agree to the <span className="text-primary">Terms of Service</span> and{' '}
                  <span className="text-primary">Privacy Policy</span>.
                </span>
              </label>

              <Button type="submit" block loading={status === 'loading'} disabled={!canSubmit}>
                {status === 'loading' ? null : <UserRound className="size-4" />}
                Create account
              </Button>
            </form>
          )}
        </CardContent>

        <CardFooter className="justify-center p-4 pt-3">
          <p className="flex flex-wrap items-center justify-center gap-1 text-xs text-subtle">
            Already have an account?{' '}
            <Button size="xs" variant="link" className="text-xs" onClick={() => setNotice(true)}>
              Sign in
            </Button>
            {notice ? <span className="text-primary">Your existing account uses this same email.</span> : null}
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [phase, setPhase] = useState<'form' | 'sending' | 'sent'>('form')
  const [cooldown, setCooldown] = useState(0)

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
          <span className="flex size-9 items-center justify-center rounded-md bg-surface-2 text-primary">
            <Mail className="size-4" />
          </span>
          <CardTitle className="text-base">Reset your password</CardTitle>
          <CardDescription className="text-[13px]">
            We'll email a single-use link that expires in 30 minutes.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {phase === 'sent' ? (
            <div className="space-y-3">
              <Alert tone="success" title="Link sent" icon={<CircleCheck className="mt-0.5 size-4 text-success" />}>
                If an account exists for <span className="font-medium text-fg">{email}</span>, the reset link is on
                its way.
              </Alert>
              <div className="rounded-md border border-line bg-surface-2/40 p-3">
                <p className="text-[12px] font-medium text-fg">Didn't get it?</p>
                <p className="mt-0.5 text-[11px] text-subtle">
                  Check spam, or resend once the timer below reaches zero.
                </p>
                <Button
                  size="xs"
                  variant="outline"
                  className="mt-2"
                  disabled={cooldown > 0}
                  onClick={() => setCooldown(45)}
                >
                  {cooldown > 0 ? (
                    <>
                      <Loader className="size-3.5 animate-[atlas-spin_0.9s_linear_infinite]" />
                      Resend in {cooldown}s
                    </>
                  ) : (
                    <>
                      <RefreshCw className="size-3.5" />
                      Resend link
                    </>
                  )}
                </Button>
              </div>
              <Button size="sm" variant="ghost" block onClick={() => setPhase('form')}>
                Use a different email
              </Button>
            </div>
          ) : (
            <form
              className="space-y-3.5"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (valid) setPhase('sending')
              }}
            >
              <Field
                label="Account email"
                htmlFor="auth-forgot-email"
                hint="Use the address you signed up with."
                error={email.length > 0 && !valid ? 'Enter a valid email address.' : undefined}
              >
                <Input
                  id="auth-forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@atlas.design"
                  value={email}
                  aria-invalid={email.length > 0 && !valid}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>

              <Button type="submit" block loading={phase === 'sending'} disabled={!valid}>
                {phase === 'sending' ? null : <Mail className="size-4" />}
                Send reset link
              </Button>

              <Button size="sm" variant="ghost" block onClick={() => setPhase('form')}>
                <ArrowFallback />
                Back to sign in
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ArrowFallback(): ReactElement {
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M9.5 3.5 5 8l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ResetPassword() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle')

  const strength = useMemo(() => scorePassword(password), [password])
  const confirmError =
    confirm.length > 0 && confirm !== password ? 'Passwords do not match yet.' : ''
  const canSubmit = strength.score >= 3 && confirm.length > 0 && confirm === password

  useEffect(() => {
    if (status !== 'loading') return
    const timer = window.setTimeout(() => setStatus('done'), 1200)
    return () => window.clearTimeout(timer)
  }, [status])

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="p-5 pb-3">
          <div className="flex items-center justify-between gap-2">
            <Badge tone="info" size="sm">
              Link valid for 22:14
            </Badge>
            <span className="font-mono text-[11px] text-subtle">t=9f2b7c</span>
          </div>
          <CardTitle className="mt-2 text-base">Choose a new password</CardTitle>
          <CardDescription className="text-[13px]">
            This signs you out of every other device.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {status === 'done' ? (
            <div className="space-y-3">
              <Alert tone="success" title="Password updated" icon={<Check className="mt-0.5 size-4 text-success" />}>
                You can now sign in on any device with the new password.
              </Alert>
              <Button size="sm" block onClick={() => { setStatus('idle'); setPassword(''); setConfirm('') }}>
                Continue to sign in
              </Button>
            </div>
          ) : (
            <form
              className="space-y-3.5"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (canSubmit) setStatus('loading')
              }}
            >
              <Field label="New password" htmlFor="auth-reset-password">
                <Input
                  id="auth-reset-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 10 characters"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </Field>

              <PasswordMeter value={password} />

              <Field label="Confirm password" htmlFor="auth-reset-confirm" error={confirmError}>
                <Input
                  id="auth-reset-confirm"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat the new password"
                  value={confirm}
                  aria-invalid={confirmError.length > 0}
                  onChange={(event) => setConfirm(event.target.value)}
                />
              </Field>

              <Button type="submit" block loading={status === 'loading'} disabled={!canSubmit}>
                {status === 'loading' ? null : <Lock className="size-4" />}
                Update password
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function MagicLinkSignIn() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')

  const valid = EMAIL_PATTERN.test(email)

  useEffect(() => {
    if (!loading) return
    const timer = window.setTimeout(() => {
      setLoading(false)
      setSent(true)
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [loading])

  const verify = (): void => {
    setCodeError(code === '482913' ? '' : 'That code is not right. Check your email and try again.')
  }

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="p-5 pb-3">
          <span className="flex size-9 items-center justify-center rounded-md bg-accent-soft text-accent">
            <Zap className="size-4" />
          </span>
          <CardTitle className="text-base">Sign in without a password</CardTitle>
          <CardDescription className="text-[13px]">
            We email a one-time link or a 6-digit code. Nothing to remember.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {!sent ? (
            <form
              className="space-y-3.5"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (valid) setLoading(true)
              }}
            >
              <Field
                label="Email address"
                htmlFor="auth-magic-email"
                error={email.length > 0 && !valid ? 'Enter a valid email address.' : undefined}
              >
                <Input
                  id="auth-magic-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@atlas.design"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>

              <Button type="submit" block loading={loading} disabled={!valid}>
                {loading ? null : <Mail className="size-4" />}
                Email me a link
              </Button>

              <Button
                size="sm"
                variant="ghost"
                block
                onClick={() => {
                  setEmail('mira@atlas.design')
                  setLoading(true)
                }}
              >
                Use a 6-digit code instead
              </Button>
            </form>
          ) : (
            <div className="space-y-4">
              <Alert tone="success" title="Link on the way" icon={<Mail className="mt-0.5 size-4 text-success" />}>
                Open it on this device, or type the code we included.
              </Alert>

              <div className="space-y-2">
                <Label>6-digit code</Label>
                <OtpInput value={code} onChange={(value) => { setCode(value); setCodeError('') }} />
                {codeError.length > 0 ? (
                  <p className="flex items-center gap-1.5 text-[11px] text-danger">
                    <CircleAlert className="size-3.5" />
                    {codeError}
                  </p>
                ) : (
                  <p className="text-[11px] text-subtle">Hint for this demo: 482913</p>
                )}
              </div>

              <Button size="sm" block disabled={code.length !== 6} onClick={verify}>
                Verify code
              </Button>

              <div className="flex items-center justify-between gap-2">
                <Button size="xs" variant="ghost" onClick={() => { setSent(false); setCode('') }}>
                  Use a different email
                </Button>
                <Button size="xs" variant="ghost" onClick={() => setLoading(true)}>
                  <RefreshCw className="size-3.5" />
                  Resend
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function TwoFactorVerify() {
  const [code, setCode] = useState('')
  const [trust, setTrust] = useState(true)
  const [recovery, setRecovery] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'done'>('idle')

  useEffect(() => {
    if (status !== 'loading') return
    const timer = window.setTimeout(() => {
      setStatus(code === '000000' ? 'error' : 'done')
    }, 900)
    return () => window.clearTimeout(timer)
  }, [status, code])

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="items-center p-5 pb-3 text-center">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary">
            <ShieldCheck className="size-4" />
          </span>
          <CardTitle className="text-base">Two-factor authentication</CardTitle>
          <CardDescription className="text-[13px]">
            Enter the 6-digit code from your authenticator app.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          {status === 'done' ? (
            <div className="space-y-3">
              <Alert tone="success" title="Verified" icon={<BadgeCheck className="mt-0.5 size-4 text-success" />}>
                {trust
                  ? 'This device is remembered for 30 days.'
                  : 'You will be asked for a code on every sign-in.'}
              </Alert>
              <Button size="sm" variant="outline" block onClick={() => { setCode(''); setStatus('idle') }}>
                Try another code
              </Button>
            </div>
          ) : (
            <form
              className="space-y-4"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (code.length === 6) setStatus('loading')
              }}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="auth-2fa-code">Verification code</Label>
                  <Button
                    size="xs"
                    variant="link"
                    className="text-xs"
                    onClick={() => {
                      setCode('')
                      setRecovery(true)
                    }}
                  >
                    Use a recovery code
                  </Button>
                </div>
                <OtpInput
                  value={code}
                  onChange={(value) => {
                    setCode(value)
                    if (status === 'error') setStatus('idle')
                  }}
                />
                {recovery ? (
                  <p className="text-[11px] text-subtle">
                    Recovery codes are 10 characters and work once. Enter the first six here for this demo.
                  </p>
                ) : null}
              </div>

              {status === 'error' ? (
                <Alert tone="danger" title="That code was rejected" icon={<TriangleAlert className="mt-0.5 size-4 text-danger" />}>
                  Codes expire after 30 seconds. Wait for the next one and try again.
                </Alert>
              ) : null}

              <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface-2/40 px-2.5 py-2">
                <Checkbox
                  checked={trust}
                  onCheckedChange={(value) => setTrust(value === true)}
                  className="mt-0.5"
                />
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-fg">Trust this device for 30 days</span>
                  <span className="block text-[11px] text-subtle">
                    Skip this prompt next time on this browser.
                  </span>
                </span>
              </label>

              <Button type="submit" block loading={status === 'loading'} disabled={code.length !== 6}>
                {status === 'loading' ? null : <Shield className="size-4" />}
                Verify
              </Button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-subtle">
                <span>Signed in as</span>
                <span className="font-mono text-fg">mira@atlas.design</span>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

const SOCIAL_PROVIDERS = [
  { id: 'sso', label: 'Enterprise SSO', icon: <Shield className="size-4" /> },
  { id: 'passkey', label: 'Passkey', icon: <Fingerprint className="size-4" /> },
  { id: 'email-code', label: 'Email code', icon: <AtSign className="size-4" /> },
]

function SocialSignInRow() {
  const [pending, setPending] = useState('')
  const [notice, setNotice] = useState('')
  const [email, setEmail] = useState('')
  const valid = EMAIL_PATTERN.test(email)

  useEffect(() => {
    if (pending.length === 0) return
    const timer = window.setTimeout(() => {
      setNotice(`Returned from ${pending}. The IdP handoff is stubbed in this demo.`)
      setPending('')
    }, 1400)
    return () => window.clearTimeout(timer)
  }, [pending])

  return (
    <div className="w-full">
      <Card className="mx-auto w-full max-w-sm">
        <CardHeader className="items-center p-5 pb-3 text-center">
          <CardTitle className="text-base">Continue to Atlas</CardTitle>
          <CardDescription className="text-[13px]">
            Use your organisation's identity provider or a device passkey.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3.5 p-5 pt-0">
          <div className="space-y-2">
            {SOCIAL_PROVIDERS.map((provider) => (
              <Button
                key={provider.id}
                size="sm"
                variant="secondary"
                block
                loading={pending === provider.id}
                disabled={pending.length > 0 && pending !== provider.id}
                onClick={() => {
                  setNotice(`Redirecting to ${provider.label}…`)
                  setPending(provider.label)
                }}
              >
                {pending === provider.label ? null : provider.icon}
                {provider.label}
              </Button>
            ))}
          </div>

          {notice.length > 0 ? (
            <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
              {pending.length > 0 ? <Spinner /> : <CircleCheck className="size-3.5 text-success" />}
              {notice}
            </p>
          ) : null}

          <AuthDivider label="or use email" />

          <form
            className="space-y-3"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              if (valid) setNotice(`Magic link sent to ${email}`)
            }}
          >
            <Field
              label="Email address"
              htmlFor="auth-social-email"
              error={email.length > 0 && !valid ? 'Enter a valid email address.' : undefined}
            >
              <Input
                id="auth-social-email"
                type="email"
                autoComplete="email"
                placeholder="you@atlas.design"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <Button size="sm" variant="outline" type="submit" block disabled={!valid}>
              <Mail className="size-4" />
              Email me a sign-in link
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center p-4 pt-3">
          <p className="flex items-center gap-1.5 text-[11px] text-subtle">
            <Globe className="size-3.5" />
            SOC 2 Type II · SAML 2.0 · SCIM provisioning
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}

function AccountSettings() {
  const [displayName, setDisplayName] = useState('Mira Chen')
  const [email, setEmail] = useState('mira@atlas.design')
  const [timezone, setTimezone] = useState('utc+1')
  const [language, setLanguage] = useState('en')
  const [avatar, setAvatar] = useState<'initials' | 'uploaded'>('initials')
  const [saved, setSaved] = useState(false)

  const dirty =
    displayName !== 'Mira Chen' ||
    email !== 'mira@atlas.design' ||
    timezone !== 'utc+1' ||
    language !== 'en' ||
    avatar === 'uploaded'

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Account</CardTitle>
              <CardDescription className="text-xs">Your identity, locale, and profile photo.</CardDescription>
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
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar fallback="MC" size={56} ring />
              {avatar === 'uploaded' ? (
                <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-bg bg-primary text-primary-fg">
                  <Image className="size-2.5" />
                </span>
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-fg">Profile photo</p>
              <p className="text-[11px] text-subtle">PNG or JPG, up to 2 MB. Square works best.</p>
              <div className="mt-2 flex items-center gap-2">
                <Button size="xs" variant="secondary" onClick={() => setAvatar('uploaded')}>
                  <Upload className="size-3.5" />
                  Upload
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={avatar !== 'uploaded'}
                  onClick={() => setAvatar('initials')}
                >
                  Remove
                </Button>
              </div>
            </div>
          </div>

          <Separator />

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Display name" htmlFor="auth-account-name">
              <Input
                id="auth-account-name"
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value)
                  setSaved(false)
                }}
              />
            </Field>
            <Field label="Email" htmlFor="auth-account-email" hint="Changing it re-verifies your address.">
              <Input
                id="auth-account-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setSaved(false)
                }}
              />
            </Field>
            <Field label="Time zone" htmlFor="auth-account-tz">
              <Select
                value={timezone}
                onValueChange={(value) => {
                  setTimezone(value)
                  setSaved(false)
                }}
                options={[
                  { value: 'utc-8', label: 'San Francisco (UTC−8)' },
                  { value: 'utc0', label: 'London (UTC+0)' },
                  { value: 'utc+1', label: 'Berlin (UTC+1)' },
                  { value: 'utc+8', label: 'Shanghai (UTC+8)' },
                ]}
              />
            </Field>
            <Field label="Language" htmlFor="auth-account-lang">
              <Select
                value={language}
                onValueChange={(value) => {
                  setLanguage(value)
                  setSaved(false)
                }}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'zh', label: '简体中文' },
                  { value: 'ja', label: '日本語' },
                ]}
              />
            </Field>
          </div>

          <Alert tone="info" icon={<ShieldCheck className="mt-0.5 size-4 text-info" />}>
            Sign-in alerts are sent to <span className="font-medium text-fg">{email}</span> and your backup address.
          </Alert>
        </CardContent>

        <CardFooter className="justify-end p-4 pt-3">
          <Button
            size="sm"
            disabled={!dirty}
            onClick={() => setSaved(true)}
          >
            Save changes
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

interface ProfileLink {
  id: string
  label: string
  url: string
}

const BIO_LIMIT = 180
const BASE_BIO =
  'Design systems lead. I care about quiet interfaces, sharp typography, and boring infrastructure.'
const BASE_HEADLINE = 'Design Systems Lead at Atlas'

function ProfileEditor() {
  const [bio, setBio] = useState(BASE_BIO)
  const [headline, setHeadline] = useState(BASE_HEADLINE)
  const [isPublic, setIsPublic] = useState(true)
  const [links, setLinks] = useState<ProfileLink[]>([
    { id: 'l1', label: 'Portfolio', url: 'mira.design' },
    { id: 'l2', label: 'GitHub', url: 'github.com/mirachen' },
  ])
  const [preview, setPreview] = useState(false)

  const overLimit = bio.length - BIO_LIMIT
  const changed = bio !== BASE_BIO || headline !== BASE_HEADLINE
  const dirty = changed || !isPublic

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Public profile</CardTitle>
              <CardDescription className="text-xs">What teammates see on your profile page.</CardDescription>
            </div>
            <Badge tone={isPublic ? 'success' : 'neutral'} size="sm">
              {isPublic ? 'Visible' : 'Hidden'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-4 pt-0">
          <div className="flex items-center gap-3">
            <Avatar fallback="MC" size={44} ring />
            <div className="min-w-0">
              <Input
                value={headline}
                aria-label="Headline"
                className="h-8 text-[13px]"
                onChange={(event) => setHeadline(event.target.value)}
              />
              <p className="mt-1 text-[11px] text-subtle">Atlas · Design Systems · Berlin</p>
            </div>
          </div>

          <Field label="Bio" htmlFor="auth-profile-bio">
            <Textarea
              id="auth-profile-bio"
              rows={4}
              value={bio}
              maxLength={BIO_LIMIT + 40}
              onChange={(event) => setBio(event.target.value)}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-subtle">Shown at the top of your profile.</span>
              <span
                className={cn(
                  'text-[11px] tabular-nums',
                  overLimit > 0 ? 'text-danger' : bio.length > BIO_LIMIT - 20 ? 'text-warning' : 'text-subtle',
                )}
              >
                {bio.length}/{BIO_LIMIT}
              </span>
            </div>
          </Field>

          <Separator label="links" />

          <ul className="space-y-2">
            {links.map((link) => (
              <li key={link.id} className="flex items-center gap-2">
                <Input
                  value={link.label}
                  aria-label={`Label for ${link.url}`}
                  className="h-8 w-24 shrink-0 text-[12px]"
                  onChange={(event) =>
                    setLinks((prev) =>
                      prev.map((item) => (item.id === link.id ? { ...item, label: event.target.value } : item)),
                    )
                  }
                />
                <div className="relative min-w-0 flex-1">
                  <Link className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle" />
                  <Input
                    value={link.url}
                    aria-label={`URL for ${link.label}`}
                    className="h-8 pl-8 text-[12px]"
                    onChange={(event) =>
                      setLinks((prev) =>
                        prev.map((item) => (item.id === link.id ? { ...item, url: event.target.value } : item)),
                      )
                    }
                  />
                </div>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Remove ${link.label}`}
                  onClick={() => setLinks((prev) => prev.filter((item) => item.id !== link.id))}
                >
                  <X className="size-4" />
                </Button>
              </li>
            ))}
          </ul>

          <Button
            size="xs"
            variant="outline"
            onClick={() => setLinks((prev) => [...prev, { id: `l${prev.length + 1}`, label: 'Link', url: '' }])}
          >
            <Plus className="size-3.5" />
            Add link
          </Button>

          <SwitchField
            label="Show my profile to the whole workspace"
            description="Hidden profiles stay searchable by admins only."
            checked={isPublic}
            onCheckedChange={setIsPublic}
          />
        </CardContent>

        <CardFooter className="flex-col items-stretch gap-2 p-4 pt-3">
          {preview ? (
            <div className="rounded-md border border-line bg-bg-alt/60 p-3">
              <div className="flex items-center gap-2.5">
                <Avatar fallback="MC" size={32} ring />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-fg">Mira Chen</p>
                  <p className="truncate text-[11px] text-subtle">{headline}</p>
                </div>
              </div>
              <p className="mt-2 line-clamp-3 text-[11px] leading-relaxed text-muted">{bio}</p>
              <ul className="mt-2 space-y-1">
                {links.map((link) => (
                  <li key={link.id} className="flex items-center gap-1.5 text-[11px] text-primary">
                    <Link className="size-3 shrink-0" />
                    <span className="truncate">
                      {link.label}: {link.url}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[10px] text-subtle">
                Preview only — nothing is published until you press Publish profile.
              </p>
            </div>
          ) : null}
          <div className="flex items-center justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setPreview((value) => !value)}>
              {preview ? 'Hide preview' : 'Preview'}
            </Button>
            <Button size="sm" disabled={!dirty || overLimit > 0} onClick={() => setPreview(false)}>
              Publish profile
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

function SecuritySettings() {
  const [twoFactor, setTwoFactor] = useState(true)
  const [alerts, setAlerts] = useState(true)
  const [recoveryCodes, setRecoveryCodes] = useState(8)
  const [sessionsOpen, setSessionsOpen] = useState(false)
  const [passwordDialog, setPasswordDialog] = useState(false)
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')

  const mismatch = confirm.length > 0 && next !== confirm
  const canSubmit = next.length >= 10 && next === confirm

  useEffect(() => {
    if (!passwordDialog) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setPasswordDialog(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [passwordDialog])

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Security</CardTitle>
              <CardDescription className="text-xs">Sign-in methods and how we notify you.</CardDescription>
            </div>
            <Badge tone="success" size="sm">
              <ShieldCheck className="size-3" />
              Strong
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-0">
          <ul className="divide-y divide-line">
            <li className="flex items-start gap-3 py-3 first:pt-0">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
                <KeyRound className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-medium text-fg">Password</p>
                  <Badge tone="warning" size="sm">
                    3 months old
                  </Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-subtle">
                  Last changed 12 March 2026. We recommend rotating every 90 days.
                </p>
              </div>
              <Dialog open={passwordDialog} onOpenChange={setPasswordDialog} modal={false}>
                <DialogTrigger asChild>
                  <Button size="xs" variant="secondary">
                    Change
                  </Button>
                </DialogTrigger>
                <DialogContent size="sm">
                  <DialogHeader>
                    <DialogTitle className="font-display text-base font-semibold">Change password</DialogTitle>
                  </DialogHeader>
                  <DialogBody className="space-y-3">
                    <Field label="New password" htmlFor="auth-security-new">
                      <Input
                        id="auth-security-new"
                        type="password"
                        autoComplete="new-password"
                        value={next}
                        onChange={(event) => setNext(event.target.value)}
                      />
                    </Field>
                    <Field
                      label="Confirm new password"
                      htmlFor="auth-security-confirm"
                      error={mismatch ? 'Passwords do not match.' : undefined}
                    >
                      <Input
                        id="auth-security-confirm"
                        type="password"
                        autoComplete="new-password"
                        value={confirm}
                        aria-invalid={mismatch}
                        onChange={(event) => setConfirm(event.target.value)}
                      />
                    </Field>
                  </DialogBody>
                  <DialogFooter>
                    <Button size="sm" variant="ghost" onClick={() => setPasswordDialog(false)}>
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      disabled={!canSubmit}
                      onClick={() => {
                        setPasswordDialog(false)
                        setNext('')
                        setConfirm('')
                      }}
                    >
                      Update password
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </li>

            <li className="flex items-start gap-3 py-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
                <ScanFace className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-medium text-fg">Authenticator app</p>
                  {twoFactor ? (
                    <Badge tone="success" size="sm">
                      On
                    </Badge>
                  ) : (
                    <Badge tone="danger" size="sm">
                      Off
                    </Badge>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-subtle">
                  Adds a rotating code to every sign-in. Recommended for all admins.
                </p>
              </div>
              <Switch checked={twoFactor} onCheckedChange={setTwoFactor} />
            </li>

            <li className="flex items-start gap-3 py-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
                <Lock className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-medium text-fg">Recovery codes</p>
                  <Badge tone={recoveryCodes > 0 ? 'neutral' : 'danger'} size="sm">
                    {recoveryCodes > 0 ? `${recoveryCodes} left` : 'None left'}
                  </Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-subtle">
                  Single-use codes for when you lose your authenticator device.
                </p>
              </div>
              <Button size="xs" variant="outline" onClick={() => setRecoveryCodes(10)}>
                Regenerate
              </Button>
            </li>

            <li className="flex items-start gap-3 py-3 last:pb-0">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
                <BellRing className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-fg">New sign-in alerts</p>
                <p className="mt-0.5 text-[11px] text-subtle">
                  Email and push whenever a device signs into your account.
                </p>
              </div>
              <Switch checked={alerts} onCheckedChange={setAlerts} />
            </li>
          </ul>

          <Separator />

          {sessionsOpen ? (
            <ul className="space-y-1.5 rounded-md border border-line px-3 py-1">
              {[
                ['MacBook Pro 16"', 'Berlin · active now'],
                ['iPhone 17 Pro', 'Berlin · 18 min ago'],
                ['Windows PC', 'Lisbon · 6 days ago'],
              ].map(([device, meta]) => (
                <li key={device} className="flex items-center gap-2 py-1.5 text-[12px]">
                  <Monitor className="size-3.5 text-subtle" />
                  <span className="text-fg">{device}</span>
                  <span className="ml-auto text-[11px] text-subtle">{meta}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-subtle">
              Signed in on 3 devices. Review them under account sessions.
            </p>
            <Button size="xs" variant="ghost" onClick={() => setSessionsOpen((value) => !value)}>
              {sessionsOpen ? 'Hide sessions' : 'Manage sessions'}
              <Kbd>⌘S</Kbd>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

interface PrefGroup {
  id: string
  label: string
  items: { id: string; label: string; description: string }[]
}

const PREF_GROUPS: PrefGroup[] = [
  {
    id: 'product',
    label: 'Product',
    items: [
      { id: 'releases', label: 'Release notes', description: 'A digest every time we ship.' },
      { id: 'mentions', label: 'Mentions and replies', description: 'When someone tags you in a thread.' },
      { id: 'digest', label: 'Weekly summary', description: 'Monday morning, everything you missed.' },
    ],
  },
  {
    id: 'security',
    label: 'Security',
    items: [
      { id: 'signin', label: 'New sign-in detected', description: 'Email and push for every new device.' },
      { id: 'password', label: 'Password changed', description: 'Confirms the change came from you.' },
      { id: 'key', label: 'API key rotated', description: 'Includes which integration made the call.' },
    ],
  },
  {
    id: 'team',
    label: 'Team',
    items: [
      { id: 'invite', label: 'Invited to a project', description: 'When a teammate adds you.' },
      { id: 'role', label: 'Role changed', description: 'Promotions and permission updates.' },
      { id: 'billing', label: 'Billing threshold', description: 'When spend passes 80% of the plan.' },
    ],
  },
]

function NotificationPreferences() {
  const [prefs, setPrefs] = useState<Record<string, boolean>>({
    releases: true,
    mentions: true,
    digest: false,
    signin: true,
    password: true,
    key: true,
    invite: true,
    role: false,
    billing: true,
  })
  const [cadence, setCadence] = useState<'instant' | 'daily' | 'weekly'>('instant')
  const [group, setGroup] = useState('product')

  const active = PREF_GROUPS.find((entry) => entry.id === group) ?? PREF_GROUPS[0]
  const enabledCount = Object.values(prefs).filter(Boolean).length
  const activeCount = active.items.filter((item) => prefs[item.id]).length

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Notifications</CardTitle>
              <CardDescription className="text-xs">Grouped switches with one global cadence.</CardDescription>
            </div>
            <Badge tone="primary" size="sm">
              {enabledCount} on
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-2/40 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-fg">Delivery cadence</p>
              <p className="text-[11px] text-subtle">Non-urgent alerts always arrive instantly.</p>
            </div>
            <Segmented
              size="sm"
              value={cadence}
              onChange={setCadence}
              options={[
                { value: 'instant', label: 'Instant' },
                { value: 'daily', label: 'Daily' },
                { value: 'weekly', label: 'Weekly' },
              ]}
            />
          </div>

          <Tabs value={group} onValueChange={setGroup}>
            <TabsList className="w-full justify-start overflow-x-auto no-scrollbar">
              {PREF_GROUPS.map((entry) => (
                <TabsTrigger key={entry.id} value={entry.id}>
                  {entry.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {PREF_GROUPS.map((entry) => (
              <TabsContent key={entry.id} value={entry.id} className="mt-3">
                <div className="divide-y divide-line rounded-md border border-line px-3">
                  {entry.items.map((item) => (
                    <SwitchField
                      key={item.id}
                      label={item.label}
                      description={item.description}
                      checked={prefs[item.id] ?? false}
                      onCheckedChange={(value) => setPrefs((prev) => ({ ...prev, [item.id]: value }))}
                    />
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>

          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-subtle">
              {cadence === 'instant'
                ? 'Alerts arrive as they happen.'
                : cadence === 'daily'
                  ? 'Batched into one daily email at 09:00.'
                  : 'Batched into one weekly email on Monday.'}
            </p>
            <Button size="xs" variant="ghost" onClick={() => setPrefs({})}>
              Turn all off
            </Button>
          </div>

          <span className="sr-only">
            {active.label} has {activeCount} of {active.items.length} notifications enabled.
          </span>
        </CardContent>
      </Card>
    </div>
  )
}

interface ApiKey {
  id: string
  name: string
  prefix: string
  scopes: string[]
  created: string
  lastUsed: string
}

const INITIAL_KEYS: ApiKey[] = [
  { id: 'k1', name: 'Production sync', prefix: 'atlas_live_7d2f', scopes: ['read', 'write'], created: '2 Mar 2026', lastUsed: '12 min ago' },
  { id: 'k2', name: 'Staging bot', prefix: 'atlas_test_19ac', scopes: ['read'], created: '18 Feb 2026', lastUsed: '3 days ago' },
  { id: 'k3', name: 'Analytics importer', prefix: 'atlas_live_5be1', scopes: ['read'], created: '4 Jan 2026', lastUsed: 'never' },
]

function ApiKeyManager() {
  const { copied, copy } = useCopy()
  const [keys, setKeys] = useState<ApiKey[]>(INITIAL_KEYS)
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<string[]>(['read'])
  const [issued, setIssued] = useState('')
  const [revokeTarget, setRevokeTarget] = useState<ApiKey | null>(null)

  const columns: Column<ApiKey>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (key) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-fg">{key.name}</p>
          <code className="font-mono text-[11px] text-subtle">{key.prefix}…</code>
        </div>
      ),
    },
    {
      key: 'scopes',
      header: 'Scopes',
      render: (key) => (
        <span className="flex flex-wrap gap-1">
          {key.scopes.map((scope) => (
            <Badge key={scope} tone={scope === 'write' ? 'warning' : 'neutral'} size="sm">
              {scope}
            </Badge>
          ))}
        </span>
      ),
    },
    {
      key: 'lastUsed',
      header: 'Last used',
      align: 'right',
      className: 'hidden sm:table-cell',
      render: (key) => <span className="text-[11px] text-muted">{key.lastUsed}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (key) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={`Actions for ${key.name}`}>
              <Ellipsis className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => void copy(`${key.prefix}…`)}>
              <Copy className="size-4" />
              Copy prefix
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                setKeys((prev) =>
                  prev.map((item) =>
                    item.id === key.id
                      ? { ...item, prefix: `atlas_live_${Math.random().toString(36).slice(2, 6)}`, lastUsed: 'never' }
                      : item,
                  ),
                )
              }
            >
              <RefreshCw className="size-4" />
              Rotate secret
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={() => setRevokeTarget(key)}>
              <Trash className="size-4" />
              Revoke key
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  const create = (): void => {
    const label = name.trim()
    if (label.length === 0) return
    const prefix = `atlas_live_${Math.random().toString(36).slice(2, 6)}`
    setKeys((prev) => [
      { id: `k${prev.length + 1}`, name: label, prefix, scopes, created: 'today', lastUsed: 'never' },
      ...prev,
    ])
    setIssued(`${prefix}_${Math.random().toString(36).slice(2, 14)}`)
    setName('')
    setScopes(['read'])
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">API keys</CardTitle>
              <CardDescription className="text-xs">Secrets are shown once, at creation time.</CardDescription>
            </div>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" />
              New key
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          {issued.length > 0 ? (
            <Alert tone="warning" title="Copy this key now">
              <div className="mt-1.5 flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-xs bg-bg/60 px-2 py-1 font-mono text-[11px] text-fg">
                  {issued}
                </code>
                <Button
                  size="xs"
                  variant="secondary"
                  className="shrink-0"
                  onClick={() => void copy(issued)}
                >
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  className="shrink-0"
                  onClick={() => setIssued('')}
                  aria-label="Dismiss key"
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            </Alert>
          ) : null}

          <DataTable
            columns={columns}
            rows={keys}
            empty={<EmptyState className="py-10" title="No API keys" description="Create one to call the API." />}
          />

          <p className="flex items-start gap-1.5 text-[11px] text-subtle">
            <TriangleAlert className="mt-0.5 size-3 shrink-0 text-warning" />
            Revoking a key breaks every integration using it immediately. This cannot be undone.
          </p>
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">Create an API key</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3.5">
            <Field label="Key name" htmlFor="auth-key-name" hint="Name it after the integration that uses it.">
              <Input
                id="auth-key-name"
                placeholder="Production sync"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <div className="space-y-2">
              <Label>Scopes</Label>
              <div className="space-y-2 rounded-md border border-line px-3 py-1">
                <SwitchField
                  label="Read projects and members"
                  checked={scopes.includes('read')}
                  onCheckedChange={(value) =>
                    setScopes((prev) =>
                      value ? [...new Set([...prev, 'read'])] : prev.filter((item) => item !== 'read'),
                    )
                  }
                />
                <SwitchField
                  label="Write project settings"
                  description="Can change billing-adjacent configuration."
                  checked={scopes.includes('write')}
                  onCheckedChange={(value) =>
                    setScopes((prev) =>
                      value ? [...new Set([...prev, 'write'])] : prev.filter((item) => item !== 'write'),
                    )
                  }
                />
              </div>
            </div>
            <Alert tone="info" icon={<ShieldCheck className="mt-0.5 size-4 text-info" />}>
              The secret appears once after creation. Store it in your secret manager.
            </Alert>
          </DialogBody>
          <DialogFooter>
            <Button size="sm" variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={name.trim().length === 0 || scopes.length === 0} onClick={create}>
              Create key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={revokeTarget !== null} onOpenChange={(value) => { if (!value) setRevokeTarget(null) }}>
        <AlertDialogContent>
          <div className="space-y-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-danger/15 text-danger">
              <Trash className="size-4" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-fg">
                Revoke “{revokeTarget?.name ?? ''}”?
              </h2>
              <p className="text-[13px] leading-relaxed text-muted">
                Requests using this key start failing with <code className="font-mono text-xs">401</code> immediately.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <AlertDialogCancel>Keep key</AlertDialogCancel>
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

interface Session {
  id: string
  device: string
  browser: string
  location: string
  lastActive: string
  current: boolean
}

const INITIAL_SESSIONS: Session[] = [
  { id: 's1', device: 'MacBook Pro 16"', browser: 'Chrome 141 · macOS 16', location: 'Berlin, DE · 3 hops from work', lastActive: 'Active now', current: true },
  { id: 's2', device: 'iPhone 17 Pro', browser: 'Atlas iOS · iOS 19', location: 'Berlin, DE · cellular', lastActive: '18 minutes ago', current: false },
  { id: 's3', device: 'Windows PC', browser: 'Edge 140 · Windows 11', location: 'Lisbon, PT · unknown network', lastActive: '6 days ago', current: false },
]

function SessionList() {
  const [sessions, setSessions] = useState<Session[]>(INITIAL_SESSIONS)
  const [revokeAllOpen, setRevokeAllOpen] = useState(false)

  const others = sessions.filter((session) => !session.current).length

  const icon = (device: string): ReactElement => {
    if (device.startsWith('iPhone')) return <Smartphone className="size-4" />
    if (device.startsWith('Windows')) return <Monitor className="size-4" />
    return <Laptop className="size-4" />
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Where you're signed in</CardTitle>
              <CardDescription className="text-xs">Review devices and end sessions you don't recognise.</CardDescription>
            </div>
            <Badge tone="neutral" size="sm">
              {sessions.length} devices
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          <ul className="divide-y divide-line rounded-md border border-line">
            {sessions.map((session) => (
              <li key={session.id} className="flex items-start gap-3 px-3 py-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
                  {icon(session.device)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-[13px] font-medium text-fg">{session.device}</p>
                    {session.current ? (
                      <Badge tone="success" size="sm">
                        This device
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-subtle">{session.browser}</p>
                  <p className="mt-0.5 truncate text-[11px] text-subtle">{session.location}</p>
                  <p className="mt-1 text-[11px] text-muted">{session.lastActive}</p>
                </div>
                <Button
                  size="xs"
                  variant="outline"
                  disabled={session.current}
                  onClick={() => setSessions((prev) => prev.filter((item) => item.id !== session.id))}
                >
                  Sign out
                </Button>
              </li>
            ))}
          </ul>

          {sessions.length === 0 ? (
            <p className="rounded-md border border-dashed border-line px-3 py-4 text-center text-xs text-subtle">
              All other sessions ended.
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-subtle">
              Signing out everywhere requires your password again.
            </p>
            <Button
              size="xs"
              variant="secondary"
              disabled={others === 0}
              onClick={() => setRevokeAllOpen(true)}
            >
              Sign out of {others} other {others === 1 ? 'session' : 'sessions'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={revokeAllOpen} onOpenChange={setRevokeAllOpen}>
        <AlertDialogContent>
          <div className="space-y-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-warning/15 text-warning">
              <TriangleAlert className="size-4" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-fg">End all other sessions?</h2>
              <p className="text-[13px] leading-relaxed text-muted">
                {others} other {others === 1 ? 'device' : 'devices'} will need to sign in again. This session stays
                active.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <AlertDialogCancel>Keep them</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => setSessions((prev) => prev.filter((session) => session.current))}
              >
                End other sessions
              </AlertDialogAction>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

interface Plan {
  id: string
  name: string
  price: { monthly: number; annual: number }
  blurb: string
  features: string[]
  current?: boolean
}

const PLANS: Plan[] = [
  { id: 'free', name: 'Free', price: { monthly: 0, annual: 0 }, blurb: 'For trying Atlas with a small team.', features: ['3 projects', '2 members', 'Community support'], current: true },
  { id: 'pro', name: 'Pro', price: { monthly: 24, annual: 19 }, blurb: 'For teams shipping design systems weekly.', features: ['Unlimited projects', '20 members', 'Audit log', 'Priority support'] },
  { id: 'scale', name: 'Scale', price: { monthly: 79, annual: 63 }, blurb: 'For organisations with compliance needs.', features: ['SAML SSO', 'SCIM provisioning', 'SLA 99.9%', 'Dedicated support'] },
]

function PlanSelection() {
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('annual')
  const [plan, setPlan] = useState('pro')
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [invoicesOpen, setInvoicesOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [seats, setSeats] = useState('8')
  const [confirmed, setConfirmed] = useState('')

  const selected = PLANS.find((entry) => entry.id === plan) ?? PLANS[1]
  const seatCount = Number(seats)
  const total = selected.price[cycle] * seatCount
  const savings = (selected.price.monthly - selected.price.annual) * seatCount * 12

  return (
    <div className="w-full">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-[15px]">Plan</CardTitle>
              <CardDescription className="text-xs">Switch plans any time. Proration is automatic.</CardDescription>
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

        <CardContent className="space-y-3 p-4 pt-0">
          {confirmed.length > 0 ? (
            <Alert tone="success" title="Plan updated" icon={<Crown className="mt-0.5 size-4 text-success" />}>
              You are now on {confirmed} with {seatCount} seats. A receipt is on its way.
            </Alert>
          ) : null}

          <div className="grid gap-2 sm:grid-cols-3">
            {PLANS.map((entry) => {
              const active = entry.id === plan
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setPlan(entry.id)}
                  className={cn(
                    'flex cursor-pointer flex-col rounded-md border p-3 text-left transition-[border-color,box-shadow] duration-200',
                    active
                      ? 'border-primary bg-primary-soft/50 shadow-glow'
                      : 'border-line bg-surface-2/30 hover:border-line-strong',
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-fg">{entry.name}</span>
                    {entry.current ? (
                      <Badge tone="success" size="sm">
                        Current
                      </Badge>
                    ) : active ? (
                      <Badge tone="solid" size="sm">
                        Selected
                      </Badge>
                    ) : null}
                  </span>
                  <span className="mt-1 font-display text-lg leading-none font-semibold text-fg">
                    ${entry.price[cycle]}
                    <span className="ml-0.5 text-[11px] font-normal text-subtle">/seat</span>
                  </span>
                  <span className="mt-1.5 text-[11px] leading-relaxed text-muted">{entry.blurb}</span>
                  <span className="mt-2 space-y-1">
                    {entry.features.map((feature) => (
                      <span key={feature} className="flex items-start gap-1.5 text-[11px] text-muted">
                        <Check className="mt-0.5 size-3 shrink-0 text-success" />
                        {feature}
                      </span>
                    ))}
                  </span>
                </button>
              )
            })}
          </div>

          <Field label="Seats" htmlFor="auth-plan-seats" hint="You can add or remove seats at any time.">
            <Select
              value={seats}
              onValueChange={setSeats}
              options={[
                { value: '3', label: '3 seats' },
                { value: '8', label: '8 seats' },
                { value: '20', label: '20 seats' },
                { value: '60', label: '60 seats' },
              ]}
            />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-2/40 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-fg">
                {selected.name} · {seatCount} seats
              </p>
              <p className="text-[11px] text-subtle">
                {cycle === 'annual'
                  ? `Billed annually · saves $${savings} vs monthly`
                  : 'Billed monthly, cancel any time'}
              </p>
            </div>
            <p className="font-display text-base font-semibold text-fg tabular-nums">
              ${total}
              <span className="text-[11px] font-normal text-subtle">/{cycle === 'annual' ? 'yr' : 'mo'}</span>
            </p>
          </div>
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
          <p className="flex items-center gap-1.5 text-[11px] text-subtle">
            <CreditCard className="size-3.5" />
            Card ending 4242 · next invoice 1 Apr
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => setInvoicesOpen((value) => !value)}>
              {invoicesOpen ? 'Hide invoices' : 'View invoices'}
            </Button>
            <Button size="sm" disabled={selected.current} onClick={() => setCheckoutOpen(true)}>
              {selected.current ? 'Current plan' : `Upgrade to ${selected.name}`}
            </Button>
          </div>
        </CardFooter>

        {invoicesOpen ? (
          <ul className="mx-4 mb-4 space-y-1.5 rounded-md border border-line bg-surface-2/40 px-3 py-2">
            {[
              ['1 Mar 2026', '$0.00', 'Free plan'],
              ['1 Feb 2026', '$0.00', 'Free plan'],
              ['1 Jan 2026', '$0.00', 'Free plan'],
            ].map(([date, amount, label]) => (
              <li key={date} className="flex items-center gap-2 text-[12px]">
                <span className="text-muted">{date}</span>
                <span className="text-subtle">{label}</span>
                <span className="ml-auto font-medium text-fg tabular-nums">{amount}</span>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => setNotice(`Invoice for ${date} queued as PDF`)}
                >
                  PDF
                </Button>
              </li>
            ))}
            {notice.length > 0 ? (
              <li className="pt-1 text-[11px] text-success">{notice}</li>
            ) : null}
          </ul>
        ) : null}
      </Card>

      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              Upgrade to {selected.name}
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <dl className="space-y-2 rounded-md border border-line bg-surface-2/40 p-3 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">{selected.name} × {seatCount} seats</dt>
                <dd className="font-medium text-fg tabular-nums">${total}/{cycle === 'annual' ? 'yr' : 'mo'}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Credit for unused Free time</dt>
                <dd className="font-medium text-success tabular-nums">−$18</dd>
              </div>
              <Separator className="my-1" />
              <div className="flex items-center justify-between gap-3">
                <dt className="font-medium text-fg">Due today</dt>
                <dd className="font-display text-base font-semibold text-fg tabular-nums">
                  ${Math.max(0, total - 18)}
                </dd>
              </div>
            </dl>
            <Alert tone="info" icon={<RefreshCw className="mt-0.5 size-4 text-info" />}>
              Your billing date stays on 1 April. Proration is credited automatically.
            </Alert>
          </DialogBody>
          <DialogFooter>
            <Button size="sm" variant="ghost" onClick={() => setCheckoutOpen(false)}>
              Not now
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setConfirmed(selected.name)
                setCheckoutOpen(false)
              }}
            >
              <Crown className="size-4" />
              Confirm upgrade
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'auth-sign-in-card',
    name: { zh: '登录卡片', en: 'Sign In Card' },
    description: { zh: '邮箱密码登录，含实时校验、显隐切换与提交态', en: 'Email and password sign-in with inline validation, reveal toggle, and submit states' },
    category: 'auth',
    tags: ['sign-in', 'form', 'validation'],
    engines: ['radix', 'css'],
    deps: ['@radix-ui/react-tooltip'],
    demo: SignInCard,
  },
  {
    id: 'auth-sign-up-strength',
    name: { zh: '注册与密码强度', en: 'Sign Up With Password Strength' },
    description: { zh: '四条规则实时计算密码强度并控制提交可用性', en: 'Four live rules compute password strength and gate the submit action' },
    category: 'auth',
    tags: ['sign-up', 'password', 'validation'],
    engines: ['css'],
    deps: [],
    demo: SignUpWithStrength,
  },
  {
    id: 'auth-forgot-password',
    name: { zh: '找回密码', en: 'Forgot Password' },
    description: { zh: '发送重置链接后进入已发送态并带重发倒计时', en: 'Sends a reset link, then switches to a sent state with a resend countdown' },
    category: 'auth',
    tags: ['reset', 'email', 'timer'],
    engines: ['css'],
    deps: [],
    demo: ForgotPassword,
  },
  {
    id: 'auth-reset-password',
    name: { zh: '重置密码', en: 'Reset Password' },
    description: { zh: '新密码与确认密码匹配校验后才允许提交', en: 'Requires the new password and its confirmation to match before submitting' },
    category: 'auth',
    tags: ['reset', 'password', 'validation'],
    engines: ['css'],
    deps: [],
    demo: ResetPassword,
  },
  {
    id: 'auth-magic-link',
    name: { zh: '免密登录', en: 'Magic Link Sign In' },
    description: { zh: '发送免密链接并提供六位验证码作为回退', en: 'Sends a passwordless link with a six-digit code as a fallback' },
    category: 'auth',
    tags: ['magic-link', 'otp', 'email'],
    engines: ['css'],
    deps: [],
    demo: MagicLinkSignIn,
  },
  {
    id: 'auth-two-factor-code',
    name: { zh: '两步验证', en: 'Two Factor Verification' },
    description: { zh: '验证码输入、错误重试与信任此设备选项', en: 'OTP entry with a rejected-code retry path and a trust-this-device option' },
    category: 'auth',
    tags: ['2fa', 'otp', 'security'],
    engines: ['css'],
    deps: [],
    demo: TwoFactorVerify,
  },
  {
    id: 'auth-social-sign-in-row',
    name: { zh: '第三方登录行', en: 'Social Sign In Row' },
    description: { zh: '统一按钮行承载 SSO、Passkey 与邮箱回退', en: 'One button row carrying SSO, passkey, and an email fallback' },
    category: 'auth',
    tags: ['sso', 'passkey', 'buttons'],
    engines: ['css'],
    deps: [],
    demo: SocialSignInRow,
  },
  {
    id: 'auth-account-settings',
    name: { zh: '账户设置', en: 'Account Settings' },
    description: { zh: '头像上传与身份、时区、语言字段的脏状态保存', en: 'Avatar upload plus identity, locale, and time zone fields with dirty tracking' },
    category: 'auth',
    tags: ['settings', 'avatar', 'form'],
    engines: ['radix'],
    deps: ['@radix-ui/react-select'],
    demo: AccountSettings,
  },
  {
    id: 'auth-profile-editor',
    name: { zh: '资料编辑器', en: 'Profile Editor' },
    description: { zh: '简介字数限制、动态链接列表与可见性开关', en: 'A bio with a character budget, a dynamic link list, and a visibility switch' },
    category: 'auth',
    tags: ['profile', 'links', 'validation'],
    engines: ['css'],
    deps: [],
    demo: ProfileEditor,
  },
  {
    id: 'auth-security-settings',
    name: { zh: '安全设置', en: 'Security Settings' },
    description: { zh: '密码、二步验证与恢复码的行为行与改密对话框', en: 'Behaviour rows for password, 2FA, and recovery codes with a nested change-password dialog' },
    category: 'auth',
    tags: ['security', 'password', '2fa'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: SecuritySettings,
  },
  {
    id: 'auth-notification-preferences',
    name: { zh: '通知偏好', en: 'Notification Preferences' },
    description: { zh: '按分组切换的通知项与全局投递节奏', en: 'Notification switches grouped by area with one global delivery cadence' },
    category: 'auth',
    tags: ['settings', 'toggles', 'tabs'],
    engines: ['radix'],
    deps: ['@radix-ui/react-tabs'],
    demo: NotificationPreferences,
  },
  {
    id: 'auth-api-key-manager',
    name: { zh: 'API 密钥管理', en: 'API Key Manager' },
    description: { zh: '创建时只展示一次的密钥、作用域选择与吊销确认', en: 'Create-then-reveal-once secrets, scope selection, and a revoke confirmation' },
    category: 'auth',
    tags: ['api-key', 'table', 'destructive'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-alert-dialog'],
    demo: ApiKeyManager,
  },
  {
    id: 'auth-session-list',
    name: { zh: '登录设备列表', en: 'Session List' },
    description: { zh: '按设备列出登录会话并支持单独或批量下线', en: 'Lists sign-in sessions by device with per-session and bulk sign-out' },
    category: 'auth',
    tags: ['sessions', 'security', 'list'],
    engines: ['radix'],
    deps: ['@radix-ui/react-alert-dialog'],
    demo: SessionList,
  },
  {
    id: 'auth-plan-selection',
    name: { zh: '套餐选择与升级', en: 'Plan Selection And Upgrade' },
    description: { zh: '月年计费切换、席位数量与按比例抵扣的升级确认', en: 'Billing-cycle switch, seat count, and a proration-aware upgrade confirmation' },
    category: 'auth',
    tags: ['billing', 'pricing', 'upgrade'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog', '@radix-ui/react-select'],
    demo: PlanSelection,
  },
]

export default entries