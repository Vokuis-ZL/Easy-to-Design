import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { EntryDraft } from '@/lib/registry/types'
import { Avatar, Badge, Button, Progress, Segmented } from '@/components/ui/primitives'
import { Input, RadioGroup, RadioItem, Select } from '@/components/ui/inputs'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Steps } from '@/components/ui/data'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/overlays'
import { cn } from '@/lib/utils'

const PLANS = [
  { id: 'starter', name: 'Starter', price: 0, blurb: 'For one person getting started' },
  { id: 'team', name: 'Team', price: 24, blurb: 'For teams shipping together' },
  { id: 'scale', name: 'Scale', price: 68, blurb: 'For organisations at volume' },
]

const FEATURE_ROWS = [
  { feature: 'Projects', starter: '3', team: 'Unlimited', scale: 'Unlimited' },
  { feature: 'Members', starter: '1', team: '10', scale: 'Unlimited' },
  { feature: 'Audit log', starter: '—', team: '90 days', scale: 'Unlimited' },
  { feature: 'SSO & SCIM', starter: '—', team: '—', scale: 'Included' },
  { feature: 'Support', starter: 'Community', team: 'Email', scale: 'Priority + TAM' },
]

function LogoStrip() {
  const marks = ['Northwind', 'Meridian', 'Halcyon', 'Cobalt', 'Verity', 'Lumen']
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-[11px] tracking-wide text-subtle uppercase">Trusted by teams at</p>
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        {marks.map((mark) => (
          <span key={mark} className="font-display text-[13px] font-semibold text-subtle transition-colors hover:text-fg">
            {mark}
          </span>
        ))}
      </div>
    </div>
  )
}

function RatingRow() {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-0.5" aria-hidden>
          {Array.from({ length: 5 }).map((_, index) => (
            <svg key={index} viewBox="0 0 20 20" className="size-4 fill-warning text-warning">
              <path d="M10 1.6l2.47 5.34 5.83.72-4.26 4.02 1.09 5.76L10 14.78l-5.13 2.66 1.09-5.76L1.7 7.66l5.83-.72z" />
            </svg>
          ))}
        </div>
        <span className="font-mono text-[12px] text-fg tabular-nums">4.8</span>
      </div>
      <div className="flex -space-x-2">
        {['LO', 'MW', 'PR', 'DK'].map((initials) => (
          <Avatar key={initials} fallback={initials} size={26} ring className="border-2 border-surface" />
        ))}
        <span className="flex size-6 items-center justify-center rounded-full border-2 border-surface bg-surface-2 text-[10px] text-muted">
          +96
        </span>
      </div>
      <p className="text-[11px] text-subtle">from 1,240 verified reviews</p>
    </div>
  )
}

function FeatureTrio() {
  const items = [
    {
      title: 'Design tokens',
      body: 'One source of truth for colour, type and spacing that every surface reads from.',
    },
    {
      title: 'Accessible by default',
      body: 'Focus management and keyboard support come from the primitives, not from patches.',
    },
    {
      title: 'Themeable everywhere',
      body: 'Switch a theme and every component follows without a single override.',
    },
  ]
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.title} className="rounded-md border border-line p-3">
          <span className="mb-2 block size-5 rounded-sm bg-primary" aria-hidden />
          <p className="text-[13px] font-medium text-fg">{item.title}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.body}</p>
        </div>
      ))}
    </div>
  )
}

function PricingToggle() {
  const [annual, setAnnual] = useState(true)
  return (
    <div className="flex flex-col items-center gap-3">
      <Segmented
        size="sm"
        value={annual ? 'annual' : 'monthly'}
        onChange={(value) => setAnnual(value === 'annual')}
        options={[
          { value: 'monthly', label: 'Monthly' },
          { value: 'annual', label: 'Annual · save 20%' },
        ]}
      />
      <div className="grid w-full grid-cols-3 gap-2">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            className={cn(
              'rounded-md border p-2.5 text-center transition-colors',
              plan.id === 'team' ? 'border-primary bg-primary-soft' : 'border-line',
            )}
          >
            <p className="text-[11px] text-muted">{plan.name}</p>
            <p className="font-display text-lg font-semibold text-fg tabular-nums">
              ${annual ? Math.round(plan.price * 0.8) : plan.price}
            </p>
            <p className="text-[10px] text-subtle">per seat / month</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function ComparisonTable() {
  const [plan, setPlan] = useState('team')
  return (
    <div className="flex flex-col gap-3">
      <Select
        size="sm"
        value={plan}
        onValueChange={setPlan}
        options={PLANS.map((item) => ({ value: item.id, label: item.name }))}
      />
      <div className="overflow-hidden rounded-md border border-line">
        {FEATURE_ROWS.map((row, index) => {
          const value = row[plan as 'starter' | 'team' | 'scale']
          return (
            <div
              key={row.feature}
              className={cn('flex items-center justify-between gap-3 px-3 py-1.5 text-[12px]', index > 0 && 'border-t border-line')}
            >
              <span className="text-muted">{row.feature}</span>
              <span className={cn('font-mono', value === '—' ? 'text-subtle' : 'text-fg')}>{value}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TestimonialCard() {
  return (
    <figure className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <blockquote className="text-[13px] leading-relaxed text-fg">
        “We replaced four component libraries with this one set of tokens. Our design and
        engineering reviews finally look at the same artefact.”
      </blockquote>
      <figcaption className="flex items-center gap-2">
        <Avatar fallback="IR" size={30} />
        <span className="min-w-0">
          <span className="block truncate text-[12px] text-fg">Ines Duarte</span>
          <span className="block truncate text-[11px] text-subtle">Head of Platform, Meridian</span>
        </span>
      </figcaption>
    </figure>
  )
}

function HowItWorks() {
  const steps = ['Connect a source', 'Map your tokens', 'Ship to production']
  return (
    <div className="flex flex-col gap-3">
      <Steps steps={steps} current={2} />
      <div className="grid grid-cols-3 gap-2">
        {steps.map((step, index) => (
          <div key={step} className="rounded-md border border-line p-2.5">
            <span className="font-mono text-[10px] text-primary">0{index + 1}</span>
            <p className="mt-1 text-[12px] text-fg">{step}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function FaqBlock() {
  return (
    <Accordion type="single" collapsible className="w-full">
      {[
        {
          q: 'Can I self-host the whole thing?',
          a: 'Yes. Every artifact builds to a single file you can drop on any static host.',
        },
        {
          q: 'What happens to my data?',
          a: 'Nothing leaves your infrastructure. There is no runtime service dependency.',
        },
        {
          q: 'How are themes structured?',
          a: 'Three layers: raw values, semantic aliases, then component-level mappings.',
        },
      ].map((item, index) => (
        <AccordionItem key={item.q} value={`item-${index}`}>
          <AccordionTrigger>{item.q}</AccordionTrigger>
          <AccordionContent>{item.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

function IntegrationGrid() {
  const tools = ['GitHub', 'Linear', 'Figma', 'Slack', 'Vercel', 'Storybook']
  return (
    <div className="grid grid-cols-3 gap-2">
      {tools.map((tool) => (
        <div
          key={tool}
          className="flex items-center gap-1.5 rounded-md border border-line px-2 py-1.5 transition-colors hover:border-line-strong"
        >
          <span className="size-3.5 shrink-0 rounded-sm bg-accent" aria-hidden />
          <span className="truncate text-[11px] text-muted">{tool}</span>
        </div>
      ))}
    </div>
  )
}

function FinalCta() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'error' | 'done'>('idle')

  const submit = useCallback(() => {
    setState(email.includes('@') ? 'done' : 'error')
  }, [email])

  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-line bg-gradient-to-br from-primary-soft to-transparent p-5 text-center">
      <p className="font-display text-base font-semibold text-fg">Start with the free tier</p>
      <p className="max-w-sm text-[12px] text-muted">
        No card required. Upgrade only when your team grows past three seats.
      </p>
      <div className="flex w-full max-w-64 gap-1.5">
        <Input
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setState('idle')
          }}
          placeholder="you@company.com"
          aria-label="email address"
          className="h-8"
          aria-invalid={state === 'error'}
        />
        <Button size="sm" className="h-8 shrink-0" onClick={submit}>
          {state === 'done' ? 'Done' : 'Start'}
        </Button>
      </div>
      {state === 'error' ? (
        <p className="text-[11px] text-danger">Enter a valid email address.</p>
      ) : state === 'done' ? (
        <p className="text-[11px] text-success">Check your inbox for a confirmation link.</p>
      ) : (
        <p className="text-[11px] text-subtle">We only send product updates.</p>
      )}
    </div>
  )
}

function AnnouncementBanner() {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null
  return (
    <div className="flex items-center gap-2 rounded-md border border-primary/40 bg-primary-soft px-3 py-1.5">
      <Badge tone="primary" size="sm">
        New
      </Badge>
      <p className="min-w-0 flex-1 truncate text-[12px] text-fg">
        Version 4.2 adds live theme generation and 500+ new entries.
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="shrink-0 text-subtle transition-colors hover:text-fg"
        aria-label="dismiss announcement"
      >
        <svg viewBox="0 0 12 12" className="size-3" fill="none">
          <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}

function SocialProof() {
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-center text-[13px] leading-relaxed text-fg">
        “The first library where the documentation examples were the actual source.”
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {['DevTools Weekly', 'Design Systems Weekly', 'Frontend Digest'].map((source) => (
          <Badge key={source} tone="neutral" size="sm">
            {source}
          </Badge>
        ))}
      </div>
    </div>
  )
}

function CustomerMetrics() {
  const metrics = [
    { label: 'Shipped components', value: '412' },
    { label: 'Faster handoff', value: '38%' },
    { label: 'Bugs caught pre-merge', value: '91%' },
  ]
  return (
    <div className="grid grid-cols-3 gap-2">
      {metrics.map((metric) => (
        <div key={metric.label} className="rounded-md border border-line p-2.5 text-center">
          <p className="font-display text-lg font-semibold text-fg tabular-nums">{metric.value}</p>
          <p className="mt-0.5 text-[10px] leading-tight text-subtle">{metric.label}</p>
        </div>
      ))}
    </div>
  )
}

function ProgressBand() {
  const stages = [
    { label: 'Migrated', value: 92 },
    { label: 'Audited', value: 74 },
    { label: 'Documented', value: 61 },
  ]
  return (
    <div className="flex flex-col gap-2.5">
      {stages.map((stage) => (
        <div key={stage.label} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] text-muted">{stage.label}</span>
            <span className="font-mono text-[11px] text-subtle tabular-nums">{stage.value}%</span>
          </div>
          <Progress value={stage.value} />
        </div>
      ))}
    </div>
  )
}

function CaseStudyDialog() {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col items-start gap-2">
      <Button size="sm" onClick={() => setOpen(true)}>
        Read the case study
      </Button>
      <Dialog modal={false} open={open} onOpenChange={setOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold text-fg">
              Meridian cut design debt by half
            </DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className="flex flex-col gap-3">
              <p className="text-[13px] leading-relaxed text-muted">
                Meridian consolidated six frontend stacks into one token-driven system across
                fourteen product teams in a single quarter.
              </p>
              <CustomerMetrics />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button size="sm" onClick={() => setOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SegmentPicker() {
  const [segment, setSegment] = useState('all')
  const options = [
    { value: 'all', label: 'All visitors' },
    { value: 'trial', label: 'Trial accounts' },
    { value: 'paid', label: 'Paying customers' },
  ]
  return (
    <div className="flex flex-col gap-2">
      <RadioGroup value={segment} onValueChange={setSegment}>
        {options.map((option) => (
          <RadioItem key={option.value} value={option.value}>
            {option.label}
          </RadioItem>
        ))}
      </RadioGroup>
      <p className="text-[11px] text-subtle">Selected: {options.find((item) => item.value === segment)?.label}</p>
    </div>
  )
}

function TrialCountdown() {
  const [remaining, setRemaining] = useState(11 * 86400 + 7 * 3600 + 42 * 60)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemaining((value) => (value > 0 ? value - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const parts = useMemo(() => {
    const days = Math.floor(remaining / 86400)
    const hours = Math.floor((remaining % 86400) / 3600)
    const minutes = Math.floor((remaining % 3600) / 60)
    const seconds = remaining % 60
    return [
      { label: 'days', value: days },
      { label: 'hours', value: hours },
      { label: 'minutes', value: minutes },
      { label: 'seconds', value: seconds },
    ]
  }, [remaining])

  return (
    <div className="grid grid-cols-4 gap-2">
      {parts.map((part) => (
        <div key={part.label} className="rounded-md border border-line p-2 text-center">
          <p className="font-display text-lg font-semibold text-fg tabular-nums">
            {String(part.value).padStart(2, '0')}
          </p>
          <p className="text-[10px] text-subtle">{part.label}</p>
        </div>
      ))}
    </div>
  )
}

function MobileMenuSheet() {
  const [open, setOpen] = useState(false)
  const links = ['Overview', 'Pricing', 'Docs', 'Changelog', 'Support']
  return (
    <div className="flex flex-col items-start gap-2">
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        Menu
      </Button>
      <Sheet modal={false} open={open} onOpenChange={setOpen}>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle className="font-display text-base font-semibold text-fg">Navigate</SheetTitle>
          </SheetHeader>
          <SheetBody>
            <nav className="flex flex-col gap-1">
              {links.map((link) => (
                <button
                  key={link}
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-2 text-left text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  {link}
                </button>
              ))}
            </nav>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function ScrollCue() {
  const frame = useRef<number | null>(null)
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    const start = performance.now()
    const tick = (now: number): void => {
      setOffset(((now - start) / 900) % 1)
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    }
  }, [])

  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="text-[11px] text-subtle">Scroll to explore</span>
      <span className="relative h-8 w-5 rounded-pill border border-line">
        <span
          className="absolute left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-primary"
          style={{ top: `${4 + offset * 18}px` }}
          aria-hidden
        />
      </span>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'mkt-logo-strip',
    name: { zh: '客户标识栏', en: 'Logo Strip' },
    description: { zh: '一排淡化的合作品牌标识', en: 'A row of muted partner wordmarks' },
    category: 'marketing',
    tags: ['social-proof', 'logos'],
    engines: ['css'],
    deps: [],
    demo: LogoStrip,
  },
  {
    id: 'mkt-rating-row',
    name: { zh: '评分与头像', en: 'Rating Row' },
    description: { zh: '评分、头像叠加与评论数', en: 'A score, stacked avatars and a review count' },
    category: 'marketing',
    tags: ['rating', 'social-proof'],
    engines: ['radix'],
    deps: ['@radix-ui/react-avatar'],
    demo: RatingRow,
  },
  {
    id: 'mkt-feature-trio',
    name: { zh: '特性三列', en: 'Feature Trio' },
    description: { zh: '三列特性卡片网格', en: 'A three-column feature grid' },
    category: 'marketing',
    tags: ['features', 'grid'],
    engines: ['css'],
    deps: [],
    demo: FeatureTrio,
  },
  {
    id: 'mkt-pricing-toggle',
    name: { zh: '价格周期切换', en: 'Pricing Toggle' },
    description: { zh: '月付与年付切换的价格卡', en: 'Pricing cards that toggle monthly and annual' },
    category: 'marketing',
    tags: ['pricing', 'toggle'],
    engines: ['radix'],
    deps: ['@radix-ui/react-toggle-group'],
    demo: PricingToggle,
  },
  {
    id: 'mkt-comparison-table',
    name: { zh: '套餐对比表', en: 'Comparison Table' },
    description: { zh: '按套餐切换的功能对比', en: 'A feature comparison that switches by plan' },
    category: 'marketing',
    tags: ['pricing', 'comparison'],
    engines: ['radix'],
    deps: ['@radix-ui/react-select'],
    demo: ComparisonTable,
  },
  {
    id: 'mkt-testimonial',
    name: { zh: '客户评价卡', en: 'Testimonial Card' },
    description: { zh: '带头像署名的评价卡片', en: 'A testimonial card with an attributed author' },
    category: 'marketing',
    tags: ['testimonial', 'quote'],
    engines: ['radix'],
    deps: ['@radix-ui/react-avatar'],
    demo: TestimonialCard,
  },
  {
    id: 'mkt-how-it-works',
    name: { zh: '使用流程', en: 'How It Works' },
    description: { zh: '三步流程与步骤指示', en: 'A three-step process with a step indicator' },
    category: 'marketing',
    tags: ['process', 'steps'],
    engines: ['radix'],
    deps: ['@radix-ui/react-progress'],
    demo: HowItWorks,
  },
  {
    id: 'mkt-faq',
    name: { zh: '常见问题', en: 'FAQ Block' },
    description: { zh: '折叠式常见问题列表', en: 'A collapsible FAQ list' },
    category: 'marketing',
    tags: ['faq', 'accordion'],
    engines: ['radix'],
    deps: ['@radix-ui/react-accordion'],
    demo: FaqBlock,
  },
  {
    id: 'mkt-integrations',
    name: { zh: '集成网格', en: 'Integration Grid' },
    description: { zh: '常用集成的图标网格', en: 'A grid of common integrations' },
    category: 'marketing',
    tags: ['integrations', 'grid'],
    engines: ['css'],
    deps: [],
    demo: IntegrationGrid,
  },
  {
    id: 'mkt-final-cta',
    name: { zh: '底部转化区', en: 'Final CTA' },
    description: { zh: '带邮箱校验的转化区块', en: 'A conversion block with email validation' },
    category: 'marketing',
    tags: ['cta', 'form'],
    engines: ['radix'],
    deps: ['@radix-ui/react-slot'],
    demo: FinalCta,
  },
  {
    id: 'mkt-announcement',
    name: { zh: '公告条', en: 'Announcement Bar' },
    description: { zh: '可关闭的新版本公告', en: 'A dismissible release announcement' },
    category: 'marketing',
    tags: ['announcement', 'banner'],
    engines: ['radix'],
    deps: ['@radix-ui/react-slot'],
    demo: AnnouncementBanner,
  },
  {
    id: 'mkt-social-proof',
    name: { zh: '媒体背书', en: 'Press Proof' },
    description: { zh: '引述与媒体来源标签', en: 'A quote with its press sources' },
    category: 'marketing',
    tags: ['press', 'quote'],
    engines: ['css'],
    deps: [],
    demo: SocialProof,
  },
  {
    id: 'mkt-case-study-dialog',
    name: { zh: '案例对话框', en: 'Case Study Dialog' },
    description: { zh: '对话框内展示案例与指标', en: 'A case study with its metrics in a dialog' },
    category: 'marketing',
    tags: ['case-study', 'dialog'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: CaseStudyDialog,
  },
  {
    id: 'mkt-segment-picker',
    name: { zh: '受众选择', en: 'Segment Picker' },
    description: { zh: '单选受众分组', en: 'A single-choice audience selector' },
    category: 'marketing',
    tags: ['segment', 'radio'],
    engines: ['radix'],
    deps: ['@radix-ui/react-radio-group'],
    demo: SegmentPicker,
  },
  {
    id: 'mkt-trial-countdown',
    name: { zh: '试用倒计时', en: 'Trial Countdown' },
    description: { zh: '试用剩余时间倒计时', en: 'A live countdown of remaining trial time' },
    category: 'marketing',
    tags: ['countdown', 'trial'],
    engines: ['css'],
    deps: [],
    demo: TrialCountdown,
  },
  {
    id: 'mkt-mobile-menu',
    name: { zh: '移动菜单', en: 'Mobile Menu' },
    description: { zh: '侧边抽屉式移动导航', en: 'A side-drawer navigation for small screens' },
    category: 'marketing',
    tags: ['nav', 'sheet'],
    engines: ['radix'],
    deps: ['@radix-ui/react-dialog'],
    demo: MobileMenuSheet,
  },
  {
    id: 'mkt-progress-band',
    name: { zh: '进度数据带', en: 'Progress Band' },
    description: { zh: '多阶段完成度进度条', en: 'Progress bars for multi-stage completion' },
    category: 'marketing',
    tags: ['progress', 'metrics'],
    engines: ['radix'],
    deps: ['@radix-ui/react-progress'],
    demo: ProgressBand,
  },
  {
    id: 'mkt-scroll-cue',
    name: { zh: '滚动提示', en: 'Scroll Cue' },
    description: { zh: '循环下落的滚动指示器', en: 'A looping downward scroll indicator' },
    category: 'marketing',
    tags: ['scroll', 'cue'],
    engines: ['css'],
    deps: [],
    demo: ScrollCue,
  },
  {
    id: 'mkt-customer-metrics',
    name: { zh: '客户成果指标', en: 'Customer Metrics' },
    description: { zh: '案例中的三项成果指标', en: 'Three outcome metrics from a case study' },
    category: 'marketing',
    tags: ['metrics', 'social-proof'],
    engines: ['css'],
    deps: [],
    demo: CustomerMetrics,
  },
  {
    id: 'mkt-plan-cards',
    name: { zh: '套餐卡片', en: 'Plan Cards' },
    description: { zh: '带周期切换的套餐价格卡', en: 'Plan price cards with a billing toggle' },
    category: 'marketing',
    tags: ['pricing', 'cards'],
    engines: ['radix'],
    deps: ['@radix-ui/react-toggle-group'],
    demo: PricingToggle,
  },
]

export default entries