import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactElement, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Play,
  Quote,
  Rss,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Users,
  Wrench,
  Zap,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { Avatar, Badge, Button, Card, Segmented, Separator } from '@/components/ui/primitives'
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/inputs'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/overlays'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/data'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i

function SectionKicker({ children, icon: Icon }: { children: ReactNode; icon?: LucideIcon }): ReactElement {
  return (
    <p className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-primary uppercase">
      {Icon ? (
        <Icon className="size-3.5 shrink-0" aria-hidden />
      ) : (
        <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
      )}
      {children}
    </p>
  )
}

function SectionTitle({ children }: { children: ReactNode }): ReactElement {
  return (
    <h2 className="font-display text-lg leading-tight font-semibold tracking-tight text-balance text-fg sm:text-xl">
      {children}
    </h2>
  )
}

function CheckLine({ children }: { children: ReactNode }): ReactElement {
  return (
    <li className="flex items-start gap-2 text-[13px] leading-snug text-muted">
      <span
        className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"
        aria-hidden
      >
        <Check className="size-2.5" />
      </span>
      <span className="min-w-0">{children}</span>
    </li>
  )
}

function DetailRow({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }): ReactElement {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-sm bg-surface-2 text-subtle">
        <Icon className="size-3.5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] tracking-wide text-subtle uppercase">{label}</span>
        <span className="block text-[13px] text-fg">{value}</span>
      </span>
    </li>
  )
}

const HERO_TRACKS = [
  { label: 'Eyebrow', at: '0ms', width: 34, tone: 'bg-accent' },
  { label: 'Headline', at: '60ms', width: 78, tone: 'bg-primary' },
  { label: 'Subcopy', at: '140ms', width: 58, tone: 'bg-primary/70' },
  { label: 'Actions', at: '220ms', width: 42, tone: 'bg-line-strong' },
  { label: 'Product visual', at: '300ms', width: 88, tone: 'bg-accent/70' },
]

function HeroPreview(): ReactElement {
  return (
    <div className="atlas-panel w-full overflow-hidden rounded-lg shadow-lg">
      <div className="flex items-center gap-2 border-b border-line bg-surface-2/60 px-3 py-2">
        <span className="flex items-center gap-1" aria-hidden>
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
        </span>
        <span className="ml-1 truncate font-mono text-[10px] text-subtle">hero / timeline</span>
        <Badge tone="success" size="sm" className="ml-auto">
          live
        </Badge>
      </div>
      <div className="space-y-2.5 p-3">
        {HERO_TRACKS.map((track) => (
          <div key={track.label} className="grid grid-cols-[4.25rem_1fr_2.75rem] items-center gap-2">
            <span className="truncate text-[11px] text-muted">{track.label}</span>
            <span className="relative h-1.5 overflow-hidden rounded-pill bg-surface-2">
              <span
                className={cn('absolute inset-y-0 left-0 rounded-pill', track.tone)}
                style={{ width: `${track.width}%` }}
              />
            </span>
            <span className="text-right font-mono text-[10px] text-subtle">{track.at}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t border-line px-3 py-2 text-[11px] text-subtle">
        <Zap className="size-3 shrink-0 text-primary" aria-hidden />
        <span className="truncate font-mono">cubic-bezier(0.16, 1, 0.3, 1)</span>
      </div>
    </div>
  )
}

function HeroSplit(): ReactElement {
  return (
    <div className="w-full">
      <div className="grid items-center gap-6 lg:grid-cols-[1.05fr_1fr] lg:gap-8">
        <div className="flex flex-col items-start gap-4">
          <Badge tone="primary" size="sm">
            <Sparkles className="size-3" aria-hidden />
            2.4 — timeline scrubbing
          </Badge>
          <h1 className="font-display text-xl leading-[1.15] font-semibold tracking-tight text-balance text-fg sm:text-2xl">
            Interfaces that move like they mean it
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-balance text-muted">
            Easy to Find turns every transition into a token you can tune, test and ship. Wire the
            easing once and let every surface inherit it.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">
              Start free
              <ArrowRight className="size-4" aria-hidden />
            </Button>
            <Button size="sm" variant="secondary">
              <Play className="size-4" aria-hidden />
              Watch the 90s tour
            </Button>
          </div>
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <CheckLine>No credit card</CheckLine>
            <CheckLine>14-day trial</CheckLine>
            <CheckLine>Cancel any time</CheckLine>
          </ul>
        </div>
        <HeroPreview />
      </div>
    </div>
  )
}

const FEATURES: { icon: LucideIcon; title: string; body: string; tag: string }[] = [
  {
    icon: Sparkles,
    title: 'Token-first motion',
    body: 'Durations and easings live in CSS variables, so a theme swap re-times the whole product.',
    tag: 'tokens',
  },
  {
    icon: Wrench,
    title: 'Composable recipes',
    body: 'Blocks are plain React with local state — no runtime, no wrapper components, no surprises.',
    tag: 'react',
  },
  {
    icon: Target,
    title: 'Reduced motion built in',
    body: 'Each demo honours prefers-reduced-motion so nothing depends on movement to be understood.',
    tag: 'a11y',
  },
  {
    icon: Users,
    title: 'Real layout primitives',
    body: 'Every recipe uses the same Radix-backed inputs, overlays and data views as the kit.',
    tag: 'radix',
  },
  {
    icon: TrendingUp,
    title: 'Performance budgeted',
    body: 'Transforms and opacity only, no layout thrash, and every timer is torn down on unmount.',
    tag: 'perf',
  },
  {
    icon: Globe,
    title: 'Theme aware',
    body: 'Light and dark both come from the same semantic tokens — nothing is hardcoded.',
    tag: 'themes',
  },
]

function FeatureGrid(): ReactElement {
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? FEATURES : FEATURES.slice(0, 3)

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <SectionKicker icon={Sparkles}>What you get</SectionKicker>
          <SectionTitle>Everything a release needs</SectionTitle>
          <p className="max-w-md text-sm text-balance text-muted">
            Six building blocks, each of them a complete section you can drop into a page or lift a
            single row out of.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 self-start sm:self-auto"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? 'Show less' : `All ${FEATURES.length} features`}
          <ChevronDown
            className={cn('size-4 transition-transform duration-300', expanded && 'rotate-180')}
            aria-hidden
          />
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((feature) => (
          <Card key={feature.title} interactive className="flex flex-col gap-3 p-4">
            <span className="flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary">
              <feature.icon className="size-4" aria-hidden />
            </span>
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm font-semibold text-fg">{feature.title}</h3>
                <Badge tone="neutral" size="sm">
                  {feature.tag}
                </Badge>
              </div>
              <p className="text-[13px] leading-relaxed text-muted">{feature.body}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

const LOGOS = [
  { name: 'Northwind', path: 'M3 17l5-9 4 6 3-4 6 7z' },
  { name: 'Vela', path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12h8' },
  { name: 'Kestrel', path: 'M12 4l7 16H5z' },
  { name: 'Northgate', path: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
  { name: 'Halcyon', path: 'M4 18a8 8 0 0 1 16 0M12 18v-5' },
  { name: 'Orbital', path: 'M12 4v16M4 12h16M7 7l10 10M17 7L7 17' },
  { name: 'Pinewood', path: 'M12 4l4 6H8zM8 14l4 6 4-6z' },
  { name: 'Meridian', path: 'M4 18L12 6l8 12zM8 18h8' },
  { name: 'Lumen', path: 'M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z' },
  { name: 'Cinder', path: 'M5 5h14v14H5zM9 9h6v6H9z' },
]

function LogoMark({ path }: { path: string }): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={path} />
    </svg>
  )
}

function LogoCloud(): ReactElement {
  return (
    <div className="w-full">
      <div className="flex flex-col items-center gap-2.5 text-center">
        <p className="text-[11px] font-medium tracking-[0.14em] text-subtle uppercase">
          Trusted by product teams at
        </p>
        <Separator className="max-w-sm" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
        {LOGOS.map((logo) => (
          <div
            key={logo.name}
            className="group flex items-center gap-2 bg-surface px-3 py-4 transition-colors duration-200 hover:bg-elevated"
          >
            <span className="text-subtle transition-colors duration-200 group-hover:text-primary">
              <LogoMark path={logo.path} />
            </span>
            <span className="truncate font-display text-[13px] font-medium text-muted transition-colors duration-200 group-hover:text-fg">
              {logo.name}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-subtle">
        2,400+ teams ship on Easy to Find — from two-person studios to public platforms.
      </p>
    </div>
  )
}

type Billing = 'monthly' | 'yearly'

interface Tier {
  id: string
  name: string
  blurb: string
  monthly: number
  yearly: number
  cta: string
  features: string[]
  featured?: boolean
}

const TIERS: Tier[] = [
  {
    id: 'starter',
    name: 'Starter',
    blurb: 'One product surface, one seat.',
    monthly: 0,
    yearly: 0,
    cta: 'Start free',
    features: ['1 project', '500 animated sessions', 'Community presets', 'Email support, 2 days'],
  },
  {
    id: 'team',
    name: 'Team',
    blurb: 'Shared tokens and review loops.',
    monthly: 24,
    yearly: 19,
    cta: 'Start 14-day trial',
    featured: true,
    features: [
      '10 projects',
      'Unlimited sessions',
      'Shared theme tokens',
      'Review links and comments',
      'Priority support, 4 hours',
    ],
  },
  {
    id: 'scale',
    name: 'Scale',
    blurb: 'Governance for many surfaces.',
    monthly: 68,
    yearly: 54,
    cta: 'Talk to sales',
    features: ['Unlimited projects', 'SSO and SCIM', 'Audit log, 90 days', 'Design partner channel'],
  },
]

const COMPARE_ROWS = [
  { label: 'Projects', starter: '1', team: '10', scale: 'Unlimited' },
  { label: 'Animated sessions', starter: '500', team: 'Unlimited', scale: 'Unlimited' },
  { label: 'Shared tokens', starter: '—', team: 'Yes', scale: 'Yes' },
  { label: 'Review links', starter: '—', team: 'Yes', scale: 'Yes' },
  { label: 'SSO / SCIM', starter: '—', team: '—', scale: 'Yes' },
  { label: 'Audit log', starter: '—', team: '7 days', scale: '90 days' },
]

function PricingTable(): ReactElement {
  const [billing, setBilling] = useState<Billing>('yearly')

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-col items-center gap-3 text-center">
        <SectionKicker icon={Target}>Pricing</SectionKicker>
        <SectionTitle>One price per workspace, not per seat</SectionTitle>
        <Segmented<Billing>
          size="sm"
          value={billing}
          onChange={setBilling}
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'yearly', label: 'Yearly −20%' },
          ]}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {TIERS.map((tier) => {
          const price = billing === 'monthly' ? tier.monthly : tier.yearly
          return (
            <Card
              key={tier.id}
              className={cn(
                'flex flex-col gap-4 p-5',
                tier.featured && 'border-primary/60 shadow-glow lg:-my-2 lg:py-7',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-semibold text-fg">{tier.name}</h3>
                  <p className="mt-1 text-[13px] text-subtle">{tier.blurb}</p>
                </div>
                {tier.featured ? (
                  <Badge tone="primary" size="sm">
                    Popular
                  </Badge>
                ) : null}
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-semibold tracking-tight text-fg">
                  ${price}
                </span>
                <span className="text-xs text-subtle">
                  {price === 0 ? 'forever' : 'per seat / month'}
                </span>
              </div>
              <ul className="flex flex-1 flex-col gap-2">
                {tier.features.map((feature) => (
                  <CheckLine key={feature}>{feature}</CheckLine>
                ))}
              </ul>
              <Button
                size="sm"
                block
                variant={tier.featured ? 'primary' : 'secondary'}
              >
                {tier.cta}
              </Button>
            </Card>
          )
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-subtle">
        <span>Prices in USD, excluding VAT.</span>
        <Dialog modal={false}>
          <DialogTrigger asChild>
            <Button variant="link" size="xs" className="h-auto p-0">
              Compare every feature
              <ArrowUpRight className="size-3.5" aria-hidden />
            </Button>
          </DialogTrigger>
          <DialogContent size="lg">
            <DialogHeader>
              <DialogTitle>Compare every feature</DialogTitle>
              <DialogDescription>
                The full matrix across Starter, Team and Scale plans.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <div className="overflow-x-auto rounded-md border border-line">
                <table className="w-full border-collapse text-sm">
                  <thead className="bg-surface-2/60">
                    <tr>
                      <th scope="col" className="px-3 py-2.5 text-left text-[11px] font-medium tracking-wide text-subtle uppercase">
                        Feature
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-left text-[11px] font-medium tracking-wide text-subtle uppercase">
                        Starter
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-left text-[11px] font-medium tracking-wide text-subtle uppercase">
                        Team
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-left text-[11px] font-medium tracking-wide text-subtle uppercase">
                        Scale
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARE_ROWS.map((row) => (
                      <tr key={row.label} className="border-t border-line">
                        <th scope="row" className="px-3 py-2.5 text-left font-normal text-muted">
                          {row.label}
                        </th>
                        <td className="px-3 py-2.5 text-muted">{row.starter}</td>
                        <td className="px-3 py-2.5 text-fg">{row.team}</td>
                        <td className="px-3 py-2.5 text-fg">{row.scale}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="secondary" size="sm">
                  Close
                </Button>
              </DialogClose>
              <Button size="sm">Start 14-day trial</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

const FEATURED_QUOTE = {
  quote:
    'We replaced four hand-rolled animation systems with the atlas tokens. Review time on motion dropped to almost nothing, because the curve is no longer a taste call — it is a number everyone shares.',
  name: 'Nadia Roussel',
  role: 'Head of Design',
  company: 'Northwind Labs',
  initials: 'NR',
}

const SIDE_QUOTES = [
  {
    quote: 'Our marketing site went from nine bespoke reveals to one easing scale. Nobody has asked what changed.',
    name: 'Ives Vandenberg',
    role: 'Design Engineer',
    initials: 'IV',
  },
  {
    quote: 'Audit passed on the first pass. Every transition had a reduced-motion path and a visible focus ring.',
    name: 'Tomas Ekwueme',
    role: 'Principal Engineer',
    initials: 'TE',
  },
]

function Stars({ count }: { count: number }): ReactElement {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${count} out of 5`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={cn('size-3.5', index < count ? 'fill-warning text-warning' : 'text-line-strong')}
          aria-hidden
        />
      ))}
    </span>
  )
}

function TestimonialCard(): ReactElement {
  return (
    <div className="w-full">
      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="flex flex-col gap-4 p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <Quote className="size-5 shrink-0 text-primary/50" aria-hidden />
            <Stars count={5} />
          </div>
          <blockquote className="font-display text-[15px] leading-relaxed text-balance text-fg sm:text-base">
            “{FEATURED_QUOTE.quote}”
          </blockquote>
          <Separator />
          <div className="flex flex-wrap items-center gap-3">
            <Avatar fallback={FEATURED_QUOTE.initials} size={44} ring />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-medium text-fg">
                {FEATURED_QUOTE.name}
                <BadgeCheck className="size-3.5 shrink-0 text-primary" aria-hidden />
              </p>
              <p className="truncate text-xs text-subtle">
                {FEATURED_QUOTE.role} · {FEATURED_QUOTE.company}
              </p>
            </div>
            <Badge tone="success" size="sm" className="ml-auto">
              Verified customer
            </Badge>
          </div>
        </Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {SIDE_QUOTES.map((item) => (
            <Card key={item.name} className="flex flex-col gap-3 p-4">
              <Stars count={5} />
              <p className="text-[13px] leading-relaxed text-muted">“{item.quote}”</p>
              <div className="mt-auto flex items-center gap-2.5">
                <Avatar fallback={item.initials} size={30} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-fg">{item.name}</p>
                  <p className="truncate text-[11px] text-subtle">{item.role}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-subtle">
        <span className="inline-flex items-center gap-1.5">
          <Users className="size-3.5" aria-hidden />
          1,180 reviews across G2 and Capterra
        </span>
        <span className="inline-flex items-center gap-1.5">
          <TrendingUp className="size-3.5" aria-hidden />
          94% would recommend to a peer
        </span>
      </div>
    </div>
  )
}

const FAQS = [
  {
    q: 'Can I use the recipes in a commercial product?',
    a: 'Yes. Every recipe is plain React with no runtime dependency beyond React itself. Ship it inside a client product, modify it freely, and keep the primitives file if you want the whole kit.',
  },
  {
    q: 'How do tokens stay in sync across light and dark?',
    a: 'Colour resolves through semantic variables such as bg-surface and text-muted. A theme swap only rewrites the variable block, so a component never learns which mode it is rendered in.',
  },
  {
    q: 'Is reduced motion handled for me?',
    a: 'Yes. Decorative loops keep running but pause under a reduced-motion preference, and no demo depends on movement to explain itself. Text, state and layout carry the meaning.',
  },
  {
    q: 'What is the difference between a recipe and a component?',
    a: 'A component is one control — a button, a tab list, a dialog. A recipe composes four or more of them into a block you would otherwise hand-build: a pricing table, an inbox, a page header.',
  },
  {
    q: 'Can I drop a recipe into an existing design system?',
    a: 'As long as your theme exposes the same semantic colour and radius variables, the blocks inherit it. Otherwise map your tokens onto the nine colour names once and nothing else changes.',
  },
  {
    q: 'Do you support React Server Components?',
    a: 'All recipes are client components because they hold local state for tabs, filters and validation. Split the server-rendered copy around them and keep the interactive block on the client.',
  },
]

function FaqSection(): ReactElement {
  return (
    <div className="w-full">
      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr] lg:gap-8">
        <div className="flex flex-col gap-3">
          <SectionKicker icon={MessageSquare}>Support</SectionKicker>
          <SectionTitle>Questions, answered plainly</SectionTitle>
          <p className="max-w-sm text-sm leading-relaxed text-balance text-muted">
            If something here is still unclear, our team answers in the same channel within one
            business day.
          </p>
          <div className="mt-1 flex items-center gap-2 text-xs text-subtle">
            <span className="size-2 rounded-full bg-success" aria-hidden />
            Median first reply: 3h 12m
          </div>
        </div>
        <div className="rounded-lg border border-line bg-surface px-4">
          <Accordion type="single" collapsible defaultValue="faq-0">
            {FAQS.map((faq, index) => (
              <AccordionItem key={faq.q} value={`faq-${index}`}>
                <AccordionTrigger className="text-[13px]">{faq.q}</AccordionTrigger>
                <AccordionContent className="text-[13px]">{faq.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </div>
  )
}

const STATS = [
  { value: '2,400+', label: 'Teams shipping weekly', delta: '+18%', up: true },
  { value: '99.98%', label: 'Uptime, trailing 12 months', delta: 'SLA met', up: true },
  { value: '4.2M', label: 'Sessions animated per month', delta: '+41%', up: true },
  { value: '38ms', label: 'Median interaction budget', delta: '−6ms', up: false },
]

function StatsBand(): ReactElement {
  return (
    <div className="w-full">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
        {STATS.map((stat) => (
          <div key={stat.label} className="flex flex-col gap-1.5 bg-surface p-4">
            <span className="font-display text-xl font-semibold tracking-tight text-fg sm:text-2xl">
              {stat.value}
            </span>
            <span className="text-[13px] leading-snug text-muted">{stat.label}</span>
            <span
              className={cn(
                'inline-flex w-fit items-center gap-1 rounded-pill px-1.5 py-0.5 text-[11px] font-medium',
                stat.up ? 'bg-success/15 text-success' : 'bg-info/15 text-info',
              )}
            >
              {stat.up ? (
                <TrendingUp className="size-3" aria-hidden />
              ) : (
                <Zap className="size-3" aria-hidden />
              )}
              {stat.delta}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-subtle">
        Measured over the last 90 days across all production workspaces. Last refreshed 12 March.
      </p>
    </div>
  )
}

type Department = 'All' | 'Design' | 'Engineering' | 'Research'

const TEAM = [
  { name: 'Nadia Roussel', role: 'Head of Design', dept: 'Design', city: 'Paris, FR', initials: 'NR' },
  { name: 'Tomas Ekwueme', role: 'Principal Engineer', dept: 'Engineering', city: 'Lagos, NG', initials: 'TE' },
  { name: 'Iris Vandenberg', role: 'Motion Lead', dept: 'Design', city: 'Rotterdam, NL', initials: 'IV' },
  { name: 'Kofi Mensah', role: 'Product Designer', dept: 'Design', city: 'Accra, GH', initials: 'KM' },
  { name: 'Lena Brandt', role: 'Staff Engineer', dept: 'Engineering', city: 'Berlin, DE', initials: 'LB' },
  { name: 'Sunil Rao', role: 'Research Lead', dept: 'Research', city: 'Bengaluru, IN', initials: 'SR' },
]

function TeamGrid(): ReactElement {
  const [dept, setDept] = useState<Department>('All')
  const visible = dept === 'All' ? TEAM : TEAM.filter((member) => member.dept === dept)

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <SectionKicker icon={Users}>The team</SectionKicker>
          <SectionTitle>Thirty-one people, four time zones</SectionTitle>
          <p className="max-w-md text-sm text-balance text-muted">
            Design and engineering sit in the same standup. Everyone here writes or edits recipes
            before they ship them.
          </p>
        </div>
        <Segmented<Department>
          size="sm"
          className="shrink-0 self-start sm:self-auto"
          value={dept}
          onChange={setDept}
          options={[
            { value: 'All', label: 'All' },
            { value: 'Design', label: 'Design' },
            { value: 'Engineering', label: 'Eng' },
            { value: 'Research', label: 'Research' },
          ]}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {visible.map((member) => (
          <Card key={member.name} interactive className="flex flex-col gap-3 p-4">
            <div className="flex items-center gap-3">
              <Avatar fallback={member.initials} size={40} />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-fg">{member.name}</p>
                <p className="truncate text-[11px] text-subtle">{member.role}</p>
              </div>
            </div>
            <div className="mt-auto flex items-center justify-between gap-2">
              <span className="truncate text-[11px] text-subtle">{member.city}</span>
              <Badge tone="neutral" size="sm">
                {member.dept}
              </Badge>
            </div>
          </Card>
        ))}
        <Card className="flex flex-col items-start justify-between gap-3 border-dashed p-4">
          <span className="flex size-9 items-center justify-center rounded-md bg-surface-2 text-subtle">
            <Mail className="size-4" aria-hidden />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-[13px] font-medium text-fg">Two open roles</p>
            <p className="text-[11px] text-subtle">Design systems engineer · Motion designer</p>
          </div>
          <Button variant="outline" size="xs">
            See openings
            <ArrowRight className="size-3.5" aria-hidden />
          </Button>
        </Card>
      </div>
    </div>
  )
}

function CtaBanner(): ReactElement {
  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-line">
      <span className="absolute inset-0 atlas-grid-bg" aria-hidden />
      <span
        className="absolute inset-0 bg-gradient-to-br from-primary/30 via-transparent to-accent/30"
        aria-hidden
      />
      <span
        className="absolute inset-x-10 -bottom-px h-px bg-gradient-to-r from-transparent via-primary to-transparent"
        aria-hidden
      />
      <div className="relative flex flex-col items-center gap-4 px-5 py-8 text-center sm:py-10">
        <Badge tone="primary" size="sm">
          <Zap className="size-3" aria-hidden />
          Free while in preview
        </Badge>
        <h2 className="max-w-lg font-display text-xl leading-tight font-semibold tracking-tight text-balance text-fg sm:text-2xl">
          Give every surface the same easing curve
        </h2>
        <p className="max-w-md text-sm leading-relaxed text-balance text-muted">
          Import the token layer, paste the recipe, ship the transition. Most teams finish their
          first audit in an afternoon.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button size="md">
            Create a workspace
            <ArrowRight className="size-4" aria-hidden />
          </Button>
          <Button size="md" variant="secondary">
            <Rss className="size-4" aria-hidden />
            Read the changelog
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <div className="flex -space-x-2">
            {['NR', 'TE', 'IV', 'KM'].map((initials) => (
              <Avatar
                key={initials}
                fallback={initials}
                size={28}
                className="ring-2 ring-bg"
              />
            ))}
          </div>
          <p className="text-xs text-subtle">
            Joined by <span className="text-fg">2,400+</span> teams this quarter
          </p>
        </div>
      </div>
    </div>
  )
}

const CRUMBS = ['Workspaces', 'Atlas Core', 'Overview']

const PAGE_TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'activity', label: 'Activity' },
  { value: 'members', label: 'Members' },
  { value: 'settings', label: 'Settings' },
]

const TAB_COPY: Record<string, { text: string; pills: string[] }> = {
  overview: {
    text: 'Atlas Core renders 214 components across four surfaces. Last deploy finished 42 seconds ago.',
    pills: ['React 19', 'Tailwind 4', 'Tokens synced'],
  },
  activity: {
    text: 'Twelve commits landed this week, all from the motion branch. Review coverage is at 100%.',
    pills: ['12 commits', '0 conflicts', '2 reviews open'],
  },
  members: {
    text: 'Nine people have edit access, three have comment access and four are pending an invite.',
    pills: ['9 editors', '3 commenters', '4 pending'],
  },
  settings: {
    text: 'Motion is locked to the shared scale. Editing a duration here would fork 214 components.',
    pills: ['Locked', 'v2.4.0', 'Shared'],
  },
}

function PageHeaderBlock(): ReactElement {
  return (
    <div className="w-full">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-subtle">
        {CRUMBS.map((crumb, index) => (
          <span key={crumb} className="flex min-w-0 items-center gap-1">
            {index > 0 ? <ChevronRight className="size-3 shrink-0" aria-hidden /> : null}
            <button
              type="button"
              className={cn(
                'truncate rounded-xs px-1 py-0.5 transition-colors hover:text-fg',
                index === CRUMBS.length - 1 && 'font-medium text-fg',
              )}
            >
              {crumb}
            </button>
          </span>
        ))}
      </nav>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-lg font-semibold tracking-tight text-fg sm:text-xl">
              Atlas Core
            </h1>
            <Badge tone="success" size="sm">
              Healthy
            </Badge>
            <Badge tone="neutral" size="sm">
              v2.4.0
            </Badge>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-balance text-muted">
            The shared design system behind every Northwind surface. Edits land on the motion branch
            first and merge weekly.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary">
            <ExternalLink className="size-4" aria-hidden />
            Open preview
          </Button>
          <Button size="sm">
            Invite teammates
            <ArrowRight className="size-4" aria-hidden />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-sm" variant="ghost" aria-label="More actions">
                <span className="font-mono text-sm leading-none">···</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Atlas Core</DropdownMenuLabel>
              <DropdownMenuItem>Duplicate workspace</DropdownMenuItem>
              <DropdownMenuItem>Export tokens</DropdownMenuItem>
              <DropdownMenuItem>Copy deploy link</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive>Archive workspace</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="mt-4 border-b border-line">
        <Tabs defaultValue="overview">
          <TabsList className="max-w-full flex-wrap justify-start rounded-none border-0 border-b border-line bg-transparent p-0 pb-px">
            {PAGE_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="rounded-sm">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {PAGE_TABS.map((tab) => (
            <TabsContent key={tab.value} value={tab.value} className="mt-3">
              <p className="max-w-xl text-[13px] leading-relaxed text-muted">{TAB_COPY[tab.value].text}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TAB_COPY[tab.value].pills.map((pill) => (
                  <Badge key={pill} tone="neutral" size="sm">
                    {pill}
                  </Badge>
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  )
}

const FOOTER_COLUMNS = [
  { title: 'Product', links: ['Overview', 'Motion', 'Components', 'Recipes', 'Themes', 'Changelog'] },
  { title: 'Resources', links: ['Documentation', 'Design tokens', 'Examples', 'Migration guide', 'Status'] },
  { title: 'Company', links: ['About', 'Journal', 'Careers', 'Press kit', 'Contact'] },
  { title: 'Legal', links: ['Privacy', 'Terms', 'Licences', 'Subprocessors', 'Cookies'] },
]

const SOCIALS = [
  { label: 'Journal', icon: Rss },
  { label: 'Community', icon: Users },
  { label: 'Changelog feed', icon: Sparkles },
]

function FooterColumns(): ReactElement {
  const [email, setEmail] = useState('')
  const [locale, setLocale] = useState('en')
  const valid = EMAIL_PATTERN.test(email)

  return (
    <footer className="w-full">
      <div className="grid gap-6 lg:grid-cols-[1.15fr_2fr]">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-fg">
              <Zap className="size-4" aria-hidden />
            </span>
            <span className="font-display text-sm font-semibold tracking-tight text-fg">
              Easy to Find
            </span>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-muted">
            An open design system for motion, components and themes. MIT licensed, no runtime.
          </p>
          <Field label="Monthly digest" htmlFor="section-footer-email" className="max-w-xs">
            <div className="flex gap-2">
              <Input
                id="section-footer-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@studio.com"
                aria-invalid={email.length > 0 && !valid}
                className="h-8 text-[13px]"
              />
              <Button size="sm" className="h-8 shrink-0" disabled={!valid}>
                Subscribe
              </Button>
            </div>
          </Field>
          <p className="text-[11px] text-subtle">One email a month. Unsubscribe in one click.</p>
        </div>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title} className="flex flex-col gap-2.5">
              <h3 className="text-[11px] font-medium tracking-[0.12em] text-subtle uppercase">
                {column.title}
              </h3>
              <ul className="flex flex-col gap-1.5">
                {column.links.map((link) => (
                  <li key={link}>
                    <button
                      type="button"
                      className="rounded-xs text-left text-[13px] text-muted transition-colors hover:text-fg"
                    >
                      {link}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <Separator className="my-5" />
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-subtle">
          © 2026 Easy to Find. Released under the MIT licence.
        </p>
        <div className="flex items-center gap-2">
          {SOCIALS.map((social) => (
            <Tooltip key={social.label}>
              <TooltipTrigger asChild>
                <Button size="icon-sm" variant="ghost" aria-label={social.label}>
                  <social.icon className="size-4" aria-hidden />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{social.label}</TooltipContent>
            </Tooltip>
          ))}
          <Select
            className="h-8 w-32 text-[13px]"
            size="sm"
            value={locale}
            onValueChange={setLocale}
            options={[
              { value: 'en', label: 'English' },
              { value: 'zh', label: '简体中文' },
              { value: 'de', label: 'Deutsch' },
            ]}
          />
        </div>
      </div>
    </footer>
  )
}

function ContactSection(): ReactElement {
  const [email, setEmail] = useState('')
  const [topic, setTopic] = useState('migration')
  const [consent, setConsent] = useState(true)
  const [touched, setTouched] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent'>('idle')
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const valid = EMAIL_PATTERN.test(email)
  const error = touched && email.length > 0 && !valid ? 'Use a format like name@studio.com' : undefined

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setTouched(true)
    if (!valid || !consent) return
    setStatus('loading')
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setStatus('sent'), 900)
  }

  return (
    <div className="w-full">
      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <SectionKicker icon={Mail}>Contact</SectionKicker>
            <SectionTitle>Talk to someone who has shipped this</SectionTitle>
            <p className="max-w-md text-sm leading-relaxed text-balance text-muted">
              Tell us what you are trying to migrate and we will send a worked example, not a
              brochure.
            </p>
          </div>
          {status === 'sent' ? (
            <div className="flex flex-col gap-3 rounded-lg border border-success/30 bg-success/10 p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-fg">
                <BadgeCheck className="size-4 shrink-0 text-success" aria-hidden />
                Message received
              </p>
              <p className="text-[13px] text-muted">
                A solutions engineer will reply to {email} within one business day.
              </p>
              <Button
                size="xs"
                variant="outline"
                className="self-start"
                onClick={() => {
                  setStatus('idle')
                  setEmail('')
                  setTouched(false)
                }}
              >
                Send another
              </Button>
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Your name" htmlFor="section-contact-name">
                  <Input id="section-contact-name" placeholder="Nadia Roussel" />
                </Field>
                <Field
                  label="Work email"
                  htmlFor="section-contact-email"
                  error={error}
                  hint={error ? undefined : 'We only use this to reply.'}
                >
                  <Input
                    id="section-contact-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    onBlur={() => setTouched(true)}
                    placeholder="you@studio.com"
                    aria-invalid={error !== undefined}
                  />
                </Field>
              </div>
              <Field label="What is this about?">
                <Select
                  value={topic}
                  onValueChange={setTopic}
                  options={[
                    { value: 'migration', label: 'Migrating an existing design system' },
                    { value: 'licence', label: 'Licensing for a client project' },
                    { value: 'support', label: 'Support for a live workspace' },
                    { value: 'partner', label: 'Becoming a design partner' },
                  ]}
                />
              </Field>
              <Field label="Context" htmlFor="section-contact-message">
                <Textarea
                  id="section-contact-message"
                  rows={3}
                  placeholder="We run 40 components on React 18 and want to move to tokens…"
                />
              </Field>
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox
                  id="section-contact-consent"
                  checked={consent}
                  onCheckedChange={(value) => setConsent(value === true)}
                  className="mt-0.5"
                />
                <span className="text-xs leading-relaxed text-subtle">
                  I agree to be contacted about this request. No sequences, no shared lists.
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" size="md" loading={status === 'loading'}>
                  Send message
                </Button>
                <span className="text-xs text-subtle">Typical reply time: 3h 12m</span>
              </div>
            </>
          )}
        </form>
        <div className="flex flex-col gap-3">
          <Card className="p-4">
            <ul className="flex flex-col gap-3.5">
              <DetailRow icon={MapPin} label="Studio" value="14 Rue des Petites Écuries, 75010 Paris" />
              <DetailRow icon={Mail} label="Email" value="hello@motionatlas.dev" />
              <DetailRow icon={Phone} label="Sales line" value="+33 1 84 80 22 19" />
              <DetailRow icon={Clock} label="Hours" value="Mon–Fri, 09:00–18:00 CET" />
            </ul>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-medium tracking-[0.12em] text-subtle uppercase">
              Elsewhere
            </p>
            <ul className="mt-2.5 flex flex-col gap-1.5">
              {['Book a 30-minute call', 'Read the migration guide', 'Ask in the community'].map(
                (link) => (
                  <li key={link}>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-xs text-left text-[13px] text-muted transition-colors hover:text-fg"
                    >
                      {link}
                      <ArrowUpRight className="size-3.5 shrink-0 text-subtle" aria-hidden />
                    </button>
                  </li>
                ),
              )}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}

const ARTICLES = [
  {
    id: 'motion-tokens',
    tag: 'Motion',
    title: 'Easing is a decision, so write it down once',
    excerpt:
      'A shared curve scale removes the most expensive line in code review: the one arguing about 220ms versus 260ms.',
    author: 'Iris Vandenberg',
    initials: 'IV',
    date: '12 Mar 2026',
    read: '7 min read',
    variant: 0,
    featured: true,
  },
  {
    id: 'reduced-motion',
    tag: 'Accessibility',
    title: 'Reduced motion without losing the message',
    excerpt:
      'Replace the movement with state, hierarchy and timing instead of hiding the animation outright.',
    author: 'Nadia Roussel',
    initials: 'NR',
    date: '04 Mar 2026',
    read: '5 min read',
    variant: 1,
    featured: false,
  },
  {
    id: 'token-layers',
    tag: 'Theming',
    title: 'Three layers of tokens, one theme file',
    excerpt:
      'Primitive, semantic, component. Why the middle layer is the one that keeps a product coherent.',
    author: 'Sunil Rao',
    initials: 'SR',
    date: '26 Feb 2026',
    read: '9 min read',
    variant: 2,
    featured: false,
  },
]

function ArticleCover({ variant }: { variant: number }): ReactElement {
  const gradients = [
    'from-primary/35 via-surface to-accent/25',
    'from-accent/35 via-surface to-primary/20',
    'from-primary/20 via-surface-2 to-accent/30',
  ]
  return (
    <div
      className={cn(
        'relative aspect-[16/9] w-full overflow-hidden rounded-md bg-gradient-to-br',
        gradients[variant],
      )}
    >
      <span className="absolute inset-0 atlas-dots-bg opacity-70" aria-hidden />
      {variant === 0 ? (
        <svg viewBox="0 0 320 180" className="absolute inset-0 size-full text-fg/15" aria-hidden>
          <path
            d="M0 140 C 60 140 70 40 130 40 S 210 150 320 90"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          />
          <path
            d="M0 160 C 60 160 80 70 140 70 S 220 160 320 110"
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            strokeDasharray="4 5"
          />
        </svg>
      ) : null}
      {variant === 1 ? (
        <svg viewBox="0 0 320 180" className="absolute inset-0 size-full text-fg/15" aria-hidden>
          <rect x="24" y="40" width="120" height="100" rx="10" fill="none" stroke="currentColor" strokeWidth={2} />
          <rect x="170" y="56" width="126" height="84" rx="10" fill="none" stroke="currentColor" strokeWidth={1} strokeDasharray="5 6" />
        </svg>
      ) : null}
      {variant === 2 ? (
        <svg viewBox="0 0 320 180" className="absolute inset-0 size-full text-fg/15" aria-hidden>
          <circle cx="92" cy="90" r="46" fill="none" stroke="currentColor" strokeWidth={2} />
          <circle cx="188" cy="90" r="46" fill="none" stroke="currentColor" strokeWidth={1} />
          <circle cx="236" cy="90" r="46" fill="none" stroke="currentColor" strokeWidth={1} strokeDasharray="6 6" />
        </svg>
      ) : null}
    </div>
  )
}

function ArticleGrid(): ReactElement {
  return (
    <div className="w-full">
      <div className="mb-5 flex flex-col gap-2">
        <SectionKicker icon={MessageSquare}>Journal</SectionKicker>
        <SectionTitle>Notes from the design system</SectionTitle>
        <p className="max-w-md text-sm text-balance text-muted">
          Working notes on motion, tokens and the small decisions that keep a product feeling like
          one product.
        </p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {ARTICLES.map((article) => (
          <Card
            key={article.id}
            interactive
            className={cn('flex flex-col gap-3 p-4', article.featured && 'lg:row-span-1 lg:col-span-2')}
          >
            <div className={cn(article.featured && 'sm:grid sm:grid-cols-[1.2fr_1fr] sm:items-center sm:gap-5')}>
              <ArticleCover variant={article.variant} />
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={article.featured ? 'primary' : 'neutral'} size="sm">
                    {article.tag}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[11px] text-subtle">
                    <Calendar className="size-3" aria-hidden />
                    {article.date}
                  </span>
                  <span className="text-[11px] text-subtle">{article.read}</span>
                </div>
                <h3
                  className={cn(
                    'font-display font-semibold tracking-tight text-balance text-fg',
                    article.featured ? 'text-base sm:text-lg' : 'text-sm',
                  )}
                >
                  {article.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-muted">{article.excerpt}</p>
                <div className="mt-auto flex items-center gap-2 pt-1">
                  <Avatar fallback={article.initials} size={24} />
                  <span className="truncate text-xs text-subtle">{article.author}</span>
                  <button
                    type="button"
                    className="ml-auto inline-flex items-center gap-1 rounded-xs text-xs text-primary transition-colors hover:text-primary/80"
                  >
                    Read
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

const TOPICS = [
  { id: 'section-newsletter-motion', label: 'Motion' },
  { id: 'section-newsletter-tokens', label: 'Tokens' },
  { id: 'section-newsletter-releases', label: 'Releases' },
]

function NewsletterInline(): ReactElement {
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const [frequency, setFrequency] = useState('monthly')
  const [topics, setTopics] = useState<Record<string, boolean>>({
    'section-newsletter-motion': true,
    'section-newsletter-tokens': true,
    'section-newsletter-releases': false,
  })
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const valid = EMAIL_PATTERN.test(email)
  const error =
    touched && !valid
      ? email.length > 0
        ? 'That address looks incomplete'
        : 'An email address is required'
      : undefined

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setTouched(true)
    if (!valid) return
    setStatus('loading')
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setStatus('done'), 900)
  }

  return (
    <Card className="w-full">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
            <Mail className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold text-fg">The easing digest</h3>
            <p className="mt-0.5 text-[13px] text-muted">
              One short email on motion craft and what shipped. Pick your topics, pick a cadence,
              change both later.
            </p>
          </div>
        </div>
        {status === 'done' ? (
          <div className="flex items-start gap-2.5 rounded-md border border-success/30 bg-success/10 p-3">
            <BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-fg">You are on the list</p>
              <p className="text-xs text-muted">
                First issue lands on the first Tuesday. Check {email} for the confirmation.
              </p>
            </div>
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
          <Field label="Email address" htmlFor="section-newsletter-email" error={error}>
            <Input
              id="section-newsletter-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (status !== 'idle') setStatus('idle')
              }}
              onBlur={() => setTouched(true)}
              placeholder="you@studio.com"
              aria-invalid={error !== undefined}
            />
          </Field>
          <Field label="Cadence">
            <Select
              value={frequency}
              onValueChange={setFrequency}
              options={[
                { value: 'weekly', label: 'Weekly' },
                { value: 'monthly', label: 'Monthly' },
                { value: 'quarterly', label: 'Quarterly' },
              ]}
            />
          </Field>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-[13px] font-medium text-fg">Topics</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {TOPICS.map((topic) => (
              <label key={topic.id} className="flex cursor-pointer items-center gap-2 text-[13px] text-muted">
                <Checkbox
                  id={topic.id}
                  checked={topics[topic.id]}
                  onCheckedChange={(value) =>
                    setTopics((previous) => ({ ...previous, [topic.id]: value === true }))
                  }
                />
                {topic.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="sm" loading={status === 'loading'} disabled={status === 'done'}>
            {status === 'done' ? 'Subscribed' : 'Subscribe'}
          </Button>
          <p className="text-[11px] text-subtle">
            11,400 readers · Unsubscribe from any issue
          </p>
        </div>
      </form>
    </Card>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'section-hero-split',
    name: { zh: '首屏主视觉', en: 'Hero Split' },
    description: {
      zh: '左文案右产品预览的首屏结构：徽标、主标题、副文案、双 CTA 与信任说明',
      en: 'Split hero with badge, headline, subcopy, two CTAs and a live product preview',
    },
    category: 'page-section',
    tags: ['hero', 'marketing', 'layout'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: HeroSplit,
  },
  {
    id: 'section-feature-grid',
    name: { zh: '特性网格', en: 'Feature Grid' },
    description: {
      zh: '可展开的特性卡片网格，每张卡片含图标、标题、标签与说明',
      en: 'An expandable grid of feature cards, each with an icon, title, tag and body copy',
    },
    category: 'page-section',
    tags: ['features', 'grid', 'marketing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: FeatureGrid,
  },
  {
    id: 'section-logo-cloud',
    name: { zh: '客户标识墙', en: 'Logo Cloud' },
    description: {
      zh: '以 1px 分隔线拼接的客户标识网格，悬停时提升对比度',
      en: 'A hairline-separated grid of partner marks that lift on hover',
    },
    category: 'page-section',
    tags: ['logos', 'social-proof', 'grid'],
    engines: ['svg'],
    deps: ['lucide-react'],
    demo: LogoCloud,
  },
  {
    id: 'section-pricing-table',
    name: { zh: '定价表格', en: 'Pricing Table' },
    description: {
      zh: '三档定价卡片、月付/年付切换与弹窗内的完整功能对比表',
      en: 'Three pricing tiers with a billing toggle and a full comparison matrix in a dialog',
    },
    category: 'page-section',
    tags: ['pricing', 'table', 'marketing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: PricingTable,
  },
  {
    id: 'section-testimonial-card',
    name: { zh: '客户评价卡', en: 'Testimonial Card' },
    description: {
      zh: '主评价配头像、评分与认证徽标，旁边并列两条简短评价',
      en: 'A featured quote with avatar, rating and verified badge beside two shorter quotes',
    },
    category: 'page-section',
    tags: ['testimonial', 'social-proof', 'card'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: TestimonialCard,
  },
  {
    id: 'section-faq-accordion',
    name: { zh: '常见问题', en: 'FAQ Section' },
    description: {
      zh: '两栏布局的手风琴问答区，左侧说明与响应时长，右侧可折叠条目',
      en: 'A two-column accordion FAQ with support promise on the left and collapsible answers',
    },
    category: 'page-section',
    tags: ['faq', 'accordion', 'support'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: FaqSection,
  },
  {
    id: 'section-stats-band',
    name: { zh: '数据条', en: 'Stats Band' },
    description: {
      zh: '四个关键数字组成的指标带，用间隙背景做出 1px 分割线',
      en: 'A four-cell metric band separated by a gap-coloured 1px grid gap',
    },
    category: 'page-section',
    tags: ['stats', 'band', 'metrics'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: StatsBand,
  },
  {
    id: 'section-team-grid',
    name: { zh: '团队网格', en: 'Team Grid' },
    description: {
      zh: '可按部门筛选的成员卡片网格，附带一个虚线招募卡',
      en: 'A department-filtered member grid that ends with a dashed recruiting card',
    },
    category: 'page-section',
    tags: ['team', 'grid', 'filter'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: TeamGrid,
  },
  {
    id: 'section-cta-banner',
    name: { zh: '行动号召横幅', en: 'CTA Banner' },
    description: {
      zh: '渐变加网格底色的居中行动号召区块，带双按钮与头像堆叠',
      en: 'A centred gradient banner with grid backdrop, dual CTAs and an avatar stack',
    },
    category: 'page-section',
    tags: ['cta', 'banner', 'gradient'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: CtaBanner,
  },
  {
    id: 'section-page-header',
    name: { zh: '页面头部', en: 'Page Header' },
    description: {
      zh: '面包屑加标题、描述、操作区与下拉菜单，下面接一组标签页',
      en: 'Breadcrumb plus title, description, action row, overflow menu and a tab strip',
    },
    category: 'page-section',
    tags: ['header', 'breadcrumb', 'tabs'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: PageHeaderBlock,
  },
  {
    id: 'section-footer-columns',
    name: { zh: '多栏页脚', en: 'Footer Columns' },
    description: {
      zh: '品牌介绍加订阅输入框、四栏链接、社交图标与语言选择',
      en: 'Brand block with newsletter field, four link columns, social tooltips and a locale select',
    },
    category: 'page-section',
    tags: ['footer', 'navigation', 'newsletter'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: FooterColumns,
  },
  {
    id: 'section-contact',
    name: { zh: '联系区块', en: 'Contact Section' },
    description: {
      zh: '带行内邮箱校验的联系表单，配地址、电话与营业时间等信息卡',
      en: 'A contact form with inline email validation beside studio details',
    },
    category: 'page-section',
    tags: ['contact', 'form', 'validation'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: ContactSection,
  },
  {
    id: 'section-article-grid',
    name: { zh: '文章卡片网格', en: 'Article Grid' },
    description: {
      zh: '一篇头条加两篇次条的文章网格，含封面图形、标签、作者与阅读时长',
      en: 'One featured and two secondary article cards with cover art, tags, author and read time',
    },
    category: 'page-section',
    tags: ['articles', 'content', 'grid'],
    engines: ['svg', 'radix'],
    deps: ['lucide-react'],
    demo: ArticleGrid,
  },
  {
    id: 'section-newsletter-inline',
    name: { zh: '内联订阅', en: 'Newsletter Inline' },
    description: {
      zh: '带邮箱行内校验、主题勾选与频率选择的订阅卡，含提交中与成功状态',
      en: 'A signup card with inline email validation, topic toggles, cadence select and send state',
    },
    category: 'page-section',
    tags: ['newsletter', 'form', 'validation'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: NewsletterInline,
  },
]

export default entries