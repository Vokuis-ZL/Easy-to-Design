import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactElement, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Layers,
  Megaphone,
  MessageSquare,
  Play,
  Plug,
  Quote,
  RefreshCw,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Timer,
  TrendingUp,
  Users,
  Workflow,
  X,
  Zap,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { Avatar, Badge, Button, Card, Segmented, Separator } from '@/components/ui/primitives'
import { Checkbox, Field, Input, Select, Slider } from '@/components/ui/inputs'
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/overlays'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/data'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i

function Kicker({ children, icon: Icon }: { children: ReactNode; icon?: LucideIcon }): ReactElement {
  return (
    <p className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-primary uppercase">
      {Icon ? <Icon className="size-3.5 shrink-0" aria-hidden /> : null}
      {children}
    </p>
  )
}

function Heading({ children }: { children: ReactNode }): ReactElement {
  return (
    <h2 className="font-display text-lg leading-tight font-semibold tracking-tight text-balance text-fg sm:text-xl">
      {children}
    </h2>
  )
}

function Tick({ children }: { children: ReactNode }): ReactElement {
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

function Stars({ value, label }: { value: number; label: string }): ReactElement {
  return (
    <span className="flex items-center gap-0.5" aria-label={label}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={cn('size-3.5', index < value ? 'fill-warning text-warning' : 'text-line-strong')}
          aria-hidden
        />
      ))}
    </span>
  )
}

type HeroTab = 'Overview' | 'Tokens' | 'Sessions'

const HERO_PANELS: Record<HeroTab, { bars: number[]; rows: { label: string; value: string }[] }> = {
  Overview: {
    bars: [38, 52, 46, 68, 61, 84, 96],
    rows: [
      { label: 'Components shipped', value: '214' },
      { label: 'Open reviews', value: '6' },
      { label: 'Easing violations', value: '0' },
    ],
  },
  Tokens: {
    bars: [64, 58, 72, 66, 80, 74, 92],
    rows: [
      { label: 'Semantic names', value: '186' },
      { label: 'Themes synced', value: '4' },
      { label: 'Drift warnings', value: '1' },
    ],
  },
  Sessions: {
    bars: [22, 34, 48, 56, 49, 71, 88],
    rows: [
      { label: 'Sessions recorded', value: '18,402' },
      { label: 'Median frame budget', value: '38ms' },
      { label: 'Reduced-motion paths', value: '214' },
    ],
  },
}

function ProductVisual(): ReactElement {
  const [tab, setTab] = useState<HeroTab>('Overview')
  const panel = HERO_PANELS[tab]

  return (
    <div className="atlas-panel w-full overflow-hidden rounded-lg shadow-lg">
      <div className="flex items-center gap-2 border-b border-line bg-surface-2/60 px-3 py-2">
        <span className="flex items-center gap-1" aria-hidden>
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
        </span>
        <span className="ml-1 truncate font-mono text-[10px] text-subtle">
          atlas / {tab.toLowerCase()}
        </span>
        <Badge tone="success" size="sm" className="ml-auto">
          live
        </Badge>
      </div>
      <div className="grid gap-px bg-line sm:grid-cols-[6.5rem_1fr]">
        <div className="hidden flex-col gap-1 bg-surface-2/40 p-2 sm:flex">
          {['Library', 'Review', 'Tokens', 'Audit'].map((item) => (
            <span
              key={item}
              className={cn(
                'rounded-sm px-2 py-1 text-[11px]',
                item === tab ? 'bg-primary-soft text-primary' : 'text-subtle',
              )}
            >
              {item}
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-3 bg-surface p-3">
          <Segmented<HeroTab>
            size="sm"
            value={tab}
            onChange={setTab}
            label="Product view"
            options={[
              { value: 'Overview', label: 'Overview' },
              { value: 'Tokens', label: 'Tokens' },
              { value: 'Sessions', label: 'Sessions' },
            ]}
          />
          <div className="flex h-12 items-end gap-1.5" aria-hidden>
            {panel.bars.map((height, index) => (
              <span
                key={`${tab}-${index}`}
                className={cn(
                  'flex-1 rounded-xs transition-[height,background-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                  index === panel.bars.length - 1 ? 'bg-primary' : 'bg-primary/25',
                )}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <ul className="flex flex-col gap-1.5">
            {panel.rows.map((row) => (
              <li key={row.label} className="flex items-center justify-between gap-3">
                <span className="truncate text-[11px] text-muted">{row.label}</span>
                <span className="font-mono text-[11px] text-fg">{row.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-line px-3 py-2 text-[11px] text-subtle">
        <Zap className="size-3 shrink-0 text-primary" aria-hidden />
        <span className="truncate font-mono">duration 220ms · ease [0.16, 1, 0.3, 1]</span>
      </div>
    </div>
  )
}

function HeroSplitVisual(): ReactElement {
  return (
    <div className="w-full">
      <div className="grid items-center gap-6 lg:grid-cols-[1fr_1.05fr] lg:gap-8">
        <div className="flex flex-col items-start gap-4">
          <Badge tone="primary" size="sm">
            <Sparkles className="size-3" aria-hidden />
            Atlas 3.0 — spring presets
          </Badge>
          <h1 className="font-display text-xl leading-[1.15] font-semibold tracking-tight text-balance text-fg sm:text-2xl">
            Ship transitions that survive a redesign
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-balance text-muted">
            One token layer for durations, easings and spring stiffness. Every surface in the product
            reads the same three numbers, so nothing drifts after a component rewrite.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">
              Start building
              <ArrowRight className="size-4" aria-hidden />
            </Button>
            <Button size="sm" variant="secondary">
              <Play className="size-4" aria-hidden />
              See the diff
            </Button>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
            <Tick>React 19 and 18</Tick>
            <Tick>Tailwind 4</Tick>
            <Tick>MIT</Tick>
          </ul>
        </div>
        <ProductVisual />
      </div>
    </div>
  )
}

const OVERVIEW_STEPS = [
  'Create a workspace and paste the token layer',
  'Pick a section, replace the copy, keep the structure',
  'Merge — every surface inherits the new curve',
]

function HeroCentred(): ReactElement {
  const [started, setStarted] = useState(false)

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-line">
      <span className="absolute inset-0 atlas-dots-bg opacity-60" aria-hidden />
      <span
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent"
        aria-hidden
      />
      <div className="relative flex flex-col items-center gap-4 px-5 py-10 text-center sm:py-14">
        <Badge tone="neutral" size="sm">
          <Target className="size-3" aria-hidden />
          v3.0 is out for all plans
        </Badge>
        <h2 className="max-w-xl font-display text-2xl leading-[1.1] font-semibold tracking-tight text-balance text-fg sm:text-3xl">
          Motion that reads as one product, not forty decisions
        </h2>
        <p className="max-w-md text-sm leading-relaxed text-balance text-muted">
          Point Atlas at an existing codebase and it reports every transition that ignores the shared
          scale. Fix them once, in a weekend.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button size="md" onClick={() => setStarted(true)}>
            {started ? 'Workspace created' : 'Create a workspace'}
            {started ? (
              <BadgeCheck className="size-4" aria-hidden />
            ) : (
              <ArrowRight className="size-4" aria-hidden />
            )}
          </Button>
          <Dialog modal={false}>
            <DialogTrigger asChild>
              <Button size="md" variant="secondary">
                <BookOpen className="size-4" aria-hidden />
                How the audit works
              </Button>
            </DialogTrigger>
            <DialogContent size="sm">
              <DialogHeader>
                <DialogTitle>How the audit works</DialogTitle>
                <DialogDescription>
                  Three passes over your source, run once a week or on every merge.
                </DialogDescription>
              </DialogHeader>
              <DialogBody>
                <ol className="flex flex-col gap-2.5">
                  {OVERVIEW_STEPS.map((step, index) => (
                    <li key={step} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary">
                        {index + 1}
                      </span>
                      <span className="min-w-0 text-[13px] leading-snug text-muted">{step}</span>
                    </li>
                  ))}
                </ol>
              </DialogBody>
              <DialogFooter>
                <DialogClose asChild>
                  <Button size="sm" variant="secondary">
                    Close
                  </Button>
                </DialogClose>
                <Button size="sm">Run it on my repo</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <p className="text-[11px] text-subtle">
          Median first audit: 26 minutes across 214 components · No credit card
        </p>
      </div>
    </div>
  )
}

const ANNOUNCEMENTS = [
  {
    id: 'atlas-3',
    tag: 'Release',
    title: 'Atlas 3.0 ships spring presets and a token drift report',
    detail:
      'Spring presets expose stiffness, damping and mass instead of a raw duration. The drift report flags any semantic token that no longer resolves, and runs on every merge.',
    date: '18 March 2026',
  },
  {
    id: 'office-hours',
    tag: 'Community',
    title: 'Live office hours every Thursday: motion budgets that hold',
    detail:
      'Iris Vandenberg and Tomas Ekwueme open the Friday thread early. Bring a frame budget that keeps slipping and we will profile it together.',
    date: '19 March 2026',
  },
]

function AnnouncementBar(): ReactElement {
  const [index, setIndex] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const current = ANNOUNCEMENTS[index]

  if (dismissed) {
    return (
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-line px-3 py-2">
        <span className="text-[11px] text-subtle">
          Announcement hidden. {ANNOUNCEMENTS.length - 1} more this month.
        </span>
        <Button size="xs" variant="ghost" onClick={() => setDismissed(false)}>
          <RefreshCw className="size-3.5" aria-hidden />
          Show it again
        </Button>
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border border-line bg-surface px-3 py-2">
        <Badge tone="primary" size="sm">
          <Megaphone className="size-3" aria-hidden />
          {current.tag}
        </Badge>
        <p className="min-w-0 flex-1 truncate text-[13px] text-fg">{current.title}</p>
        <span className="font-mono text-[11px] text-subtle">{current.date}</span>
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Previous announcement"
                onClick={() =>
                  setIndex((value) => (value - 1 + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length)
                }
              >
                <ChevronLeft className="size-4" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Previous</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Next announcement"
                onClick={() => setIndex((value) => (value + 1) % ANNOUNCEMENTS.length)}
              >
                <ChevronRight className="size-4" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Next</TooltipContent>
          </Tooltip>
          <Button size="icon-sm" variant="ghost" aria-label="Hide announcement" onClick={() => setDismissed(true)}>
            <X className="size-4" aria-hidden />
          </Button>
        </div>
      </div>
      <Dialog modal={false}>
        <DialogTrigger asChild>
          <Button size="xs" variant="link" className="w-fit">
            Read the full note
            <ArrowUpRight className="size-3.5" aria-hidden />
          </Button>
        </DialogTrigger>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{current.title}</DialogTitle>
            <DialogDescription>Published {current.date}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <p className="leading-relaxed">{current.detail}</p>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button size="sm" variant="secondary">
                Close
              </Button>
            </DialogClose>
            <Button size="sm">Read the changelog</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface Wordmark {
  name: string
  glyph: ReactElement
}

const WORDMARKS: Wordmark[] = [
  {
    name: 'Kestrel',
    glyph: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5v17M3.5 12h17" />
      </>
    ),
  },
  {
    name: 'Halcyon',
    glyph: (
      <>
        <path d="M4 16.5c3-6 6-6 8.5-3s4 3 7.5-3" />
        <path d="M4 9.5c3-6 6-6 8.5-3" />
      </>
    ),
  },
  {
    name: 'Northwind',
    glyph: (
      <>
        <path d="M12 3.5 20.5 19h-17z" />
        <path d="M8.5 19 12 12.5 15.5 19" />
      </>
    ),
  },
  {
    name: 'Vantage',
    glyph: (
      <>
        <rect x="4" y="4" width="7" height="7" rx="1.5" />
        <rect x="13" y="13" width="7" height="7" rx="1.5" />
      </>
    ),
  },
  {
    name: 'Meridian',
    glyph: (
      <>
        <circle cx="9.5" cy="12" r="5.5" />
        <circle cx="14.5" cy="12" r="5.5" />
      </>
    ),
  },
  {
    name: 'Lumen',
    glyph: (
      <>
        <path d="M12 3.5 13.8 9 19.5 10.8 13.8 12.6 12 18.5 10.2 12.6 4.5 10.8 10.2 9z" />
      </>
    ),
  },
  {
    name: 'Pinewood',
    glyph: (
      <>
        <path d="M12 3.5 17 11H7z" />
        <path d="M12 13 17 20.5H7z" />
      </>
    ),
  },
  {
    name: 'Cinder',
    glyph: (
      <>
        <path d="M5.5 5.5h13v13h-13z" />
        <path d="M9 9h6v6H9z" />
      </>
    ),
  },
  {
    name: 'Orbital',
    glyph: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M3.5 15.5c4-3 13-3 17 0" />
      </>
    ),
  },
  {
    name: 'Alder',
    glyph: (
      <>
        <path d="M12 4 20 8v8l-8 4-8-4V8z" />
        <path d="M12 12v8" />
      </>
    ),
  },
]

function WordmarkLogo({ logo }: { logo: Wordmark }): ReactElement {
  return (
    <div className="group flex items-center gap-2.5 bg-surface px-4 py-5 transition-colors duration-200 hover:bg-elevated">
      <svg
        viewBox="0 0 24 24"
        className="size-5 shrink-0 text-subtle transition-colors duration-200 group-hover:text-primary"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {logo.glyph}
      </svg>
      <span className="truncate font-display text-[13px] font-medium tracking-tight text-muted transition-colors duration-200 group-hover:text-fg">
        {logo.name}
      </span>
    </div>
  )
}

function LogoStrip(): ReactElement {
  return (
    <div className="w-full">
      <div className="flex flex-col items-center gap-2 text-center">
        <Kicker>Shipping with Atlas</Kicker>
        <p className="max-w-md text-sm text-balance text-muted">
          Product teams of eleven people and platform teams of eleven thousand use the same token file.
        </p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
        {WORDMARKS.map((logo) => (
          <WordmarkLogo key={logo.name} logo={logo} />
        ))}
      </div>
    </div>
  )
}

const REVIEW_BARS = [
  { stars: 5, share: 82, count: 967 },
  { stars: 4, share: 12, count: 142 },
  { stars: 3, share: 4, count: 47 },
  { stars: 2, share: 1, count: 13 },
  { stars: 1, share: 1, count: 11 },
]

const PROOF_PEOPLE = [
  { name: 'Nadia Roussel', initials: 'NR', role: 'Head of Design, Northwind' },
  { name: 'Tomas Ekwueme', initials: 'TE', role: 'Principal Engineer, Northwind' },
  { name: 'Iris Vandenberg', initials: 'IV', role: 'Motion Lead, Northwind' },
  { name: 'Sunil Rao', initials: 'SR', role: 'Research Lead, Northwind' },
  { name: 'Kofi Mensah', initials: 'KM', role: 'Product Designer, Northwind' },
]

function SocialProofBand(): ReactElement {
  return (
    <div className="w-full">
      <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 lg:flex-row lg:items-center lg:gap-8">
        <div className="flex flex-col gap-2 lg:w-72">
          <span className="font-display text-3xl font-semibold tracking-tight text-fg">4.8</span>
          <Stars value={5} label="4.8 out of 5" />
          <p className="text-[13px] text-muted">
            1,180 verified reviews across G2 and Capterra
          </p>
        </div>
        <Separator orientation="vertical" className="hidden h-20 lg:block" />
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          {PROOF_PEOPLE.slice(0, 4).map((person) => (
            <div key={person.name} className="flex items-center gap-3">
              <Avatar fallback={person.initials} size={30} />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-fg">{person.name}</p>
                <p className="truncate text-[11px] text-subtle">{person.role}</p>
              </div>
              <Stars value={5} label={`${person.name} rated 5 out of 5`} />
            </div>
          ))}
        </div>
        <div className="flex shrink-0 flex-col gap-2 lg:w-48">
          <p className="text-[11px] font-medium tracking-[0.12em] text-subtle uppercase">
            Would recommend
          </p>
          <span className="font-display text-xl font-semibold tracking-tight text-fg">94%</span>
          <Dialog modal={false}>
            <DialogTrigger asChild>
              <Button size="xs" variant="outline">
                Rating breakdown
                <ArrowUpRight className="size-3.5" aria-hidden />
              </Button>
            </DialogTrigger>
            <DialogContent size="sm">
              <DialogHeader>
                <DialogTitle>Rating breakdown</DialogTitle>
                <DialogDescription>
                  1,180 reviews collected between January and March 2026.
                </DialogDescription>
              </DialogHeader>
              <DialogBody>
                <ul className="flex flex-col gap-2">
                  {REVIEW_BARS.map((row) => (
                    <li key={row.stars} className="flex items-center gap-2.5">
                      <span className="w-10 shrink-0 font-mono text-[11px] text-subtle">
                        {row.stars} star
                      </span>
                      <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-pill bg-surface-2">
                        <span
                          className="block h-full rounded-pill bg-primary"
                          style={{ width: `${row.share}%` }}
                        />
                      </span>
                      <span className="w-10 shrink-0 text-right font-mono text-[11px] text-muted">
                        {row.count}
                      </span>
                    </li>
                  ))}
                </ul>
              </DialogBody>
              <DialogFooter>
                <DialogClose asChild>
                  <Button size="sm" variant="secondary">
                    Close
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  )
}

interface TrioFeature {
  id: string
  title: string
  lead: string
  detail: string
  proof: string[]
  art: ReactElement
}

const TRIO: TrioFeature[] = [
  {
    id: 'tokens',
    title: 'Numbers, not adjectives',
    lead: 'Duration and easing live in a token layer that themes can rewrite.',
    detail:
      'A primitive layer holds raw values, a semantic layer names them by intent, and components only ever read the semantic names. Swap a theme and 214 components re-time without a single edit.',
    proof: ['186 semantic names', '4 themes, one source', 'Zero hardcoded durations'],
    art: (
      <div className="flex flex-col gap-1.5" aria-hidden>
        {[
          { token: '--atlas-duration-fast', value: '140ms' },
          { token: '--atlas-duration-base', value: '220ms' },
          { token: '--atlas-duration-slow', value: '380ms' },
        ].map((row) => (
          <div
            key={row.token}
            className="flex items-center justify-between gap-2 rounded-sm border border-line bg-surface-2/50 px-2 py-1"
          >
            <span className="truncate font-mono text-[10px] text-muted">{row.token}</span>
            <span className="font-mono text-[10px] text-primary">{row.value}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: 'budget',
    title: 'A budget you can defend',
    lead: 'Every recipe declares its frame cost before it merges.',
    detail:
      'The build step renders each recipe headlessly, samples long frames and fails the pull request if the 50th percentile regresses by more than 4ms. Motion that costs more than it earns does not ship.',
    proof: ['38ms median budget', 'CI gate at +4ms', 'Long-frame sampling'],
    art: (
      <div className="flex items-end gap-1.5" aria-hidden>
        {[46, 52, 44, 61, 58, 72, 66, 78].map((height, index) => (
          <span
            key={index}
            className={cn(
              'flex-1 rounded-xs',
              index > 5 ? 'bg-warning' : 'bg-success/60',
            )}
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    ),
  },
  {
    id: 'a11y',
    title: 'Reduced motion is a path',
    lead: 'Every animation has a second implementation, not a disabled flag.',
    detail:
      'Atlas authors each recipe twice: once with movement, once with state, hierarchy and timing. Screen reader users and people who ask their OS for less motion get the same information, not a blank surface.',
    proof: ['214 reduced-motion paths', 'Audited with NVDA', 'No flag-only components'],
    art: (
      <div className="flex items-center gap-2" aria-hidden>
        <span className="h-1.5 flex-1 rounded-pill bg-primary/70" />
        <ShieldCheck className="size-4 shrink-0 text-success" />
        <span className="h-1.5 flex-1 rounded-pill bg-surface-2" />
      </div>
    ),
  },
]

function FeatureTrio(): ReactElement {
  const [open, setOpen] = useState<string | null>('tokens')

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-col gap-2">
        <Kicker icon={Layers}>Why it holds</Kicker>
        <Heading>Three decisions the kit refuses to leave open</Heading>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {TRIO.map((feature, index) => {
          const expanded = open === feature.id
          return (
            <Card key={feature.id} className={cn('flex flex-col gap-3 p-4', expanded && 'border-primary/50')}>
              <span className="font-mono text-[11px] text-subtle">{String(index + 1).padStart(2, '0')}</span>
              <div className="flex flex-col gap-1.5">
                <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
                  {feature.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-muted">{feature.lead}</p>
              </div>
              <div className="mt-auto flex h-12 items-center">{feature.art}</div>
              {expanded ? (
                <p className="text-[13px] leading-relaxed text-muted">{feature.detail}</p>
              ) : null}
              {expanded ? (
                <ul className="flex flex-col gap-1.5">
                  {feature.proof.map((item) => (
                    <Tick key={item}>{item}</Tick>
                  ))}
                </ul>
              ) : null}
              <Button
                size="xs"
                variant={expanded ? 'ghost' : 'outline'}
                className="self-start"
                onClick={() => setOpen(expanded ? null : feature.id)}
                aria-expanded={expanded}
              >
                {expanded ? 'Less detail' : 'How it works'}
                <ChevronRight
                  className={cn('size-3.5 transition-transform duration-300', expanded && 'rotate-90')}
                  aria-hidden
                />
              </Button>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

const COMPARE_COLUMNS = ['Starter', 'Team', 'Scale']

const COMPARE_GROUPS: {
  group: string
  rows: { label: string; values: (string | null)[]; same?: boolean }[]
}[] = [
  {
    group: 'Motion',
    rows: [
      { label: 'Shared easing scale', values: ['2 curves', '6 curves', '6 curves'], same: true },
      { label: 'Custom duration tokens', values: [null, 'Unlimited', 'Unlimited'], same: true },
      { label: 'Spring presets', values: [null, 'Yes', 'Yes'], same: true },
      { label: 'Reduced-motion authoring path', values: ['Manual', 'Automatic', 'Automatic'] },
    ],
  },
  {
    group: 'Review',
    rows: [
      { label: 'Frame-budget CI gate', values: [null, null, 'Yes'] },
      { label: 'Review links', values: [null, 'Yes', 'Yes'], same: true },
      { label: 'Required approvals', values: ['0', '1', '2'] },
    ],
  },
  {
    group: 'Platform',
    rows: [
      { label: 'Projects', values: ['1', '10', 'Unlimited'] },
      { label: 'Guest reviewers', values: ['—', '5', 'Unlimited'] },
      { label: 'SSO and SCIM', values: [null, null, 'Yes'] },
      { label: 'Audit log retention', values: ['7 days', '90 days', '2 years'] },
    ],
  },
]

function FeatureComparison(): ReactElement {
  const [diffOnly, setDiffOnly] = useState(false)
  const groups = useMemo(
    () =>
      COMPARE_GROUPS.map((group) => ({
        ...group,
        rows: diffOnly ? group.rows.filter((row) => row.same !== true) : group.rows,
      })).filter((group) => group.rows.length > 0),
    [diffOnly],
  )

  return (
    <div className="w-full">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Kicker icon={Layers}>Comparison</Kicker>
          <Heading>Line by line, no asterisks</Heading>
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-[13px] text-muted">
          <Checkbox
            checked={diffOnly}
            onCheckedChange={(value) => setDiffOnly(value === true)}
          />
          Only rows that differ
        </label>
      </div>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-surface-2/60">
            <tr>
              <th
                scope="col"
                className="w-1/3 px-4 py-3 text-left text-[11px] font-medium tracking-wide text-subtle uppercase"
              >
                Capability
              </th>
              {COMPARE_COLUMNS.map((column, index) => (
                <th
                  key={column}
                  scope="col"
                  className={cn(
                    'px-4 py-3 text-left text-[11px] font-medium tracking-wide uppercase',
                    index === 1 ? 'text-primary' : 'text-subtle',
                  )}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((group) => (
            <tbody key={group.group}>
              <tr className="border-t border-line bg-bg-alt/50">
                <th
                  scope="colgroup"
                  colSpan={COMPARE_COLUMNS.length + 1}
                  className="px-4 py-2 text-left text-[11px] font-medium tracking-[0.12em] text-subtle uppercase"
                >
                  {group.group}
                </th>
              </tr>
              {group.rows.map((row) => (
                <tr key={row.label} className="border-t border-line">
                  <th scope="row" className="px-4 py-2.5 text-left font-normal text-muted">
                    {row.label}
                  </th>
                  {row.values.map((value, index) => (
                    <td key={COMPARE_COLUMNS[index]} className="px-4 py-2.5">
                      {value === null ? (
                        <span className="text-line-strong" aria-label="Not available">
                          —
                        </span>
                      ) : (
                        <span
                          className={cn(
                            index === 1 ? 'text-fg' : 'text-muted',
                            row.same === true && 'text-subtle',
                          )}
                        >
                          {value}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <p className="mt-3 text-[11px] text-subtle">
        Prices in USD, excluding VAT. Annual plans are billed once and include the audit log for the
        whole term.
      </p>
    </div>
  )
}

const CARD_PLANS = [
  {
    id: 'studio',
    name: 'Studio',
    price: 29,
    seats: 'Up to 3 editors',
    blurb: 'One surface, one product team, no procurement.',
    features: ['2 projects', 'Full easing scale', 'Review links', 'Email support in 2 days'],
  },
  {
    id: 'atlas',
    name: 'Atlas',
    price: 74,
    seats: 'Up to 20 editors',
    blurb: 'Shared tokens across every surface, with a CI gate.',
    features: [
      '15 projects',
      'Spring presets',
      'Frame-budget CI gate',
      'Guest reviewers',
      'Priority support in 4 hours',
    ],
    highlight: true,
  },
  {
    id: 'orbit',
    name: 'Orbit',
    price: 168,
    seats: 'Unlimited editors',
    blurb: 'Governance for platforms with many products.',
    features: ['Unlimited projects', 'SSO and SCIM', '2-year audit log', 'Design partner channel'],
  },
]

function PricingCards(): ReactElement {
  const [chosen, setChosen] = useState<string | null>(null)
  const chosenPlan = CARD_PLANS.find((plan) => plan.id === chosen)

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-col gap-2">
        <Kicker icon={Rocket}>Plans</Kicker>
        <Heading>One plan per workspace</Heading>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {CARD_PLANS.map((plan) => (
          <Card
            key={plan.id}
            className={cn(
              'flex flex-col gap-4 p-5',
              plan.highlight === true && 'border-primary/60 shadow-glow lg:-my-2 lg:py-7',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display text-sm font-semibold tracking-tight text-fg">{plan.name}</h3>
                <p className="mt-1 text-[13px] text-subtle">{plan.blurb}</p>
              </div>
              {plan.highlight === true ? (
                <Badge tone="primary" size="sm">
                  Most popular
                </Badge>
              ) : null}
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-2xl font-semibold tracking-tight text-fg">
                ${plan.price}
              </span>
              <span className="text-xs text-subtle">/ month</span>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-subtle">
              <Users className="size-3.5" aria-hidden />
              {plan.seats}
            </p>
            <ul className="flex flex-1 flex-col gap-2">
              {plan.features.map((feature) => (
                <Tick key={feature}>{feature}</Tick>
              ))}
            </ul>
            <Button
              size="sm"
              block
              variant={chosen === plan.id ? 'secondary' : plan.highlight === true ? 'primary' : 'secondary'}
              onClick={() => setChosen(plan.id)}
            >
              {chosen === plan.id ? `Selected · ${plan.name}` : `Choose ${plan.name}`}
            </Button>
          </Card>
        ))}
      </div>
      <p className="mt-4 text-[13px] text-muted" aria-live="polite">
        {chosenPlan
          ? `${chosenPlan.name} selected at $${chosenPlan.price} per month. Nothing is charged until you confirm seats.`
          : 'Pick a plan to see the checkout summary. Annual billing saves two months.'}
      </p>
    </div>
  )
}

const TOGGLE_PLANS = [
  { id: 'freelance', name: 'Freelance', monthly: 0, yearly: 0 },
  { id: 'studio', name: 'Studio', monthly: 29, yearly: 23 },
  { id: 'atlas', name: 'Atlas', monthly: 74, yearly: 59 },
  { id: 'orbit', name: 'Orbit', monthly: 168, yearly: 134 },
]

function PricingToggle(): ReactElement {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly')
  const [seats, setSeats] = useState([8])
  const seatCount = seats[0] ?? 8
  const active = billing === 'monthly'
  const total = TOGGLE_PLANS.map((plan) => ({
    ...plan,
    unit: active ? plan.monthly : plan.yearly,
  }))
  const atlas = total.find((plan) => plan.id === 'atlas')
  const annualSaving = atlas
    ? (atlas.monthly - atlas.yearly) * seatCount * 12
    : 0

  return (
    <div className="w-full">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-8">
        <div className="flex flex-col gap-4 lg:w-64">
          <Kicker icon={RefreshCw}>Billing</Kicker>
          <Heading>Monthly or yearly, priced per editor</Heading>
          <Segmented<'monthly' | 'yearly'>
            value={billing}
            onChange={setBilling}
            label="Billing period"
            options={[
              { value: 'monthly', label: 'Monthly' },
              { value: 'yearly', label: 'Yearly' },
            ]}
          />
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-fg">Editors on this workspace</span>
              <span className="font-mono text-xs text-fg">{seatCount}</span>
            </div>
            <Slider
              aria-label="Editors on this workspace"
              min={1}
              max={40}
              step={1}
              value={seats}
              onValueChange={setSeats}
            />
            <p className="text-[11px] text-subtle">
              Seats are prorated daily. Removing one takes effect at the next invoice.
            </p>
          </div>
          <div className="rounded-md border border-line bg-surface p-3">
            <p className="text-[11px] tracking-wide text-subtle uppercase">
              {billing === 'yearly' ? 'Billed yearly' : 'Billed monthly'}
            </p>
            <p className="mt-1 font-display text-lg font-semibold tracking-tight text-fg">
              ${((atlas?.unit ?? 0) * seatCount).toLocaleString('en-US')}
              <span className="text-xs font-normal text-subtle"> / month</span>
            </p>
            <p className="mt-0.5 text-[11px] text-subtle">
              {billing === 'yearly'
                ? `You keep $${annualSaving.toLocaleString('en-US')} a year versus monthly.`
                : 'Switch to yearly at any time and we credit the difference.'}
            </p>
          </div>
        </div>
        <div className="min-w-0 flex-1 overflow-hidden rounded-lg border border-line">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-surface-2/60">
              <tr>
                <th
                  scope="col"
                  className="px-4 py-3 text-left text-[11px] font-medium tracking-wide text-subtle uppercase"
                >
                  Plan
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right text-[11px] font-medium tracking-wide text-subtle uppercase"
                >
                  Per editor
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right text-[11px] font-medium tracking-wide text-subtle uppercase"
                >
                  {seatCount} editors
                </th>
              </tr>
            </thead>
            <tbody>
              {total.map((plan) => (
                <tr key={plan.id} className="border-t border-line">
                  <th scope="row" className="px-4 py-3 text-left font-medium text-fg">
                    {plan.name}
                  </th>
                  <td className="px-4 py-3 text-right font-mono text-muted">
                    {plan.unit === 0 ? 'Free' : `$${plan.unit}`}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-fg">
                    {plan.unit === 0 ? '—' : `$${(plan.unit * seatCount).toLocaleString('en-US')}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
            <Badge tone="success" size="sm">
              <TrendingUp className="size-3" aria-hidden />
              20% annual discount applied
            </Badge>
            <Button size="xs" className="ml-auto">
              Confirm {billing} plan
              <ArrowRight className="size-3.5" aria-hidden />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

const CAROUSEL_QUOTES = [
  {
    quote:
      'The audit passed on the first run. Every transition had a reduced-motion path and a visible focus ring, and nobody opened a single ticket about it.',
    name: 'Tomas Ekwueme',
    role: 'Principal Engineer, Northwind',
    company: 'Northwind',
    initials: 'TE',
    metric: '0 accessibility tickets in 2 quarters',
  },
  {
    quote:
      'We replaced four hand-rolled animation systems with one easing scale. The argument about 220 versus 260 milliseconds simply stopped happening.',
    name: 'Nadia Roussel',
    role: 'Head of Design, Northwind',
    company: 'Northwind',
    initials: 'NR',
    metric: 'Motion review time down 71%',
  },
  {
    quote:
      'I have shipped design systems to six products now. This is the first one where the frame budget survived contact with a real marketing site.',
    name: 'Sunil Rao',
    role: 'Design Systems Lead, Meridian',
    company: 'Meridian',
    initials: 'SR',
    metric: '38ms median interaction budget',
  },
  {
    quote:
      'Support volume changed more than I expected. People stopped filing “the page feels broken” tickets because nothing moves unexpectedly any more.',
    name: 'Iris Vandenberg',
    role: 'Product Engineer, Vela',
    company: 'Vela',
    initials: 'IV',
    metric: 'Down 34% motion-related tickets',
  },
]

function TestimonialCarousel(): ReactElement {
  const [index, setIndex] = useState(0)
  const active = CAROUSEL_QUOTES[index]
  if (active === undefined) return <div className="w-full" />

  const step = (delta: number): void =>
    setIndex((value) => (value + delta + CAROUSEL_QUOTES.length) % CAROUSEL_QUOTES.length)

  return (
    <div className="w-full">
      <Card className="relative overflow-hidden">
        <span className="absolute inset-0 atlas-grid-bg opacity-50" aria-hidden />
        <div className="relative flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <Quote className="size-5 shrink-0 text-primary/50" aria-hidden />
            <Stars value={5} label="Rated 5 out of 5" />
          </div>
          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
              style={{ transform: `translateX(-${index * 100}%)` }}
            >
              {CAROUSEL_QUOTES.map((item) => (
                <div key={item.name} className="w-full shrink-0">
                  <blockquote className="font-display text-[15px] leading-relaxed text-balance text-fg sm:text-base">
                    “{item.quote}”
                  </blockquote>
                </div>
              ))}
            </div>
          </div>
          <Separator />
          <div className="flex flex-wrap items-center gap-3">
            <Avatar fallback={active.initials} size={40} ring />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-fg">{active.name}</p>
              <p className="truncate text-[11px] text-subtle">{active.role}</p>
            </div>
            <Badge tone="neutral" size="sm" className="ml-auto">
              {active.metric}
            </Badge>
          </div>
        </div>
      </Card>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="icon-sm" variant="outline" aria-label="Previous testimonial" onClick={() => step(-1)}>
          <ChevronLeft className="size-4" aria-hidden />
        </Button>
        <Button size="icon-sm" variant="outline" aria-label="Next testimonial" onClick={() => step(1)}>
          <ChevronRight className="size-4" aria-hidden />
        </Button>
        <div className="ml-1 flex items-center gap-1.5">
          {CAROUSEL_QUOTES.map((item, dot) => (
            <button
              key={item.name}
              type="button"
              onClick={() => setIndex(dot)}
              aria-label={`Show testimonial ${dot + 1}`}
              aria-current={dot === index}
              className={cn(
                'h-1.5 rounded-pill transition-all duration-300',
                dot === index ? 'w-6 bg-primary' : 'w-1.5 bg-line-strong hover:bg-muted',
              )}
            />
          ))}
        </div>
        <span className="ml-auto font-mono text-[11px] text-subtle" aria-live="polite">
          {index + 1} / {CAROUSEL_QUOTES.length}
        </span>
      </div>
    </div>
  )
}

const STORIES = {
  northwind: {
    company: 'Northwind Labs',
    sector: 'Developer platform · 340 people',
    quote:
      'We had four animation systems and no argument about who owned them. Atlas gave us one file and one place to disagree productively.',
    person: 'Nadia Roussel',
    role: 'Head of Design',
    initials: 'NR',
    before: ['4 motion systems', 'No frame budget', 'Tokens forked per app', 'Motion review took 40 min'],
    after: ['1 token layer', '38ms CI gate', '186 shared names', 'Motion review takes 11 min'],
    metrics: [
      { value: '−71%', label: 'Motion review time' },
      { value: '+2.4×', label: 'Recipes shipped per quarter' },
      { value: '0', label: 'Frame-budget regressions' },
      { value: '11 min', label: 'Median review' },
    ],
  },
  meridian: {
    company: 'Meridian Group',
    sector: 'Logistics · 2,100 people',
    quote:
      'Eight product teams, four platforms, one curve. The audit found 1,900 legacy transitions and we retired them over two sprints.',
    person: 'Sunil Rao',
    role: 'Design Systems Lead',
    initials: 'SR',
    before: ['1,900 legacy transitions', 'Three brands, three curves', 'No reduced-motion path', 'Support tickets each week'],
    after: ['6 shared curves', 'One brand curve', 'Automatic reduced-motion', 'Zero tickets since August'],
    metrics: [
      { value: '1,900', label: 'Legacy transitions retired' },
      { value: '−34%', label: 'Motion-related tickets' },
      { value: '3→1', label: 'Brand curves' },
      { value: '2', label: 'Sprints to migrate' },
    ],
  },
}

type StoryKey = keyof typeof STORIES

function CustomerStory(): ReactElement {
  const [story, setStory] = useState<StoryKey>('northwind')
  const data = STORIES[story]

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <Kicker icon={BadgeCheck}>Customer story</Kicker>
          <Heading>{data.company} on Atlas</Heading>
        </div>
        <Segmented<StoryKey>
          size="sm"
          className="shrink-0 self-start sm:self-auto"
          value={story}
          onChange={setStory}
          label="Choose a customer story"
          options={[
            { value: 'northwind', label: 'Northwind' },
            { value: 'meridian', label: 'Meridian' },
          ]}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-[1.05fr_1fr]">
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary" size="sm">
              {data.sector}
            </Badge>
            <span className="font-mono text-[11px] text-subtle">Published 11 March 2026</span>
          </div>
          <blockquote className="font-display text-base leading-relaxed text-balance text-fg">
            “{data.quote}”
          </blockquote>
          <div className="flex items-center gap-3">
            <Avatar fallback={data.initials} size={36} ring />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-fg">{data.person}</p>
              <p className="truncate text-[11px] text-subtle">{data.role}</p>
            </div>
          </div>
          <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] tracking-[0.12em] text-subtle uppercase">Before</span>
              <ul className="flex flex-col gap-1.5">
                {data.before.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[13px] text-subtle">
                    <X className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] tracking-[0.12em] text-primary uppercase">After</span>
              <ul className="flex flex-col gap-1.5">
                {data.after.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[13px] text-fg">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-3">
          {data.metrics.map((metric) => (
            <Card key={metric.label} className="flex flex-col gap-1.5 p-4">
              <span className="font-display text-xl font-semibold tracking-tight text-fg sm:text-2xl">
                {metric.value}
              </span>
              <span className="text-[13px] leading-snug text-muted">{metric.label}</span>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}

const INTEGRATIONS: { id: string; name: string; kind: string; path: string; connected: boolean }[] = [
  { id: 'figma', name: 'Figma', kind: 'Editor', path: 'M4 8h5v8H4zM11 4h5v12h-5zM18 10h3v6h-3z', connected: true },
  { id: 'storybook', name: 'Storybook', kind: 'Editor', path: 'M12 3.5 20 19H4zM12 9v5', connected: true },
  { id: 'tailwind', name: 'Tailwind CSS', kind: 'Framework', path: 'M3 12c4-8 8 8 12 0s4 0 6-2', connected: true },
  { id: 'next', name: 'Next.js', kind: 'Framework', path: 'M4 12h16M12 4v16M8 8v8', connected: false },
  { id: 'astro', name: 'Astro', kind: 'Framework', path: 'M6 18 12 6l6 12M9 14h6', connected: false },
  { id: 'sentry', name: 'Sentry', kind: 'Observability', path: 'M12 4 20 8v8l-8 4-8-4V8z', connected: true },
  { id: 'datadog', name: 'Datadog', kind: 'Observability', path: 'M5 16V8h5l4 6 5-6v8', connected: false },
  { id: 'linear', name: 'Linear', kind: 'Workflow', path: 'M5 19 19 5M9 5h10v10', connected: true },
  { id: 'github', name: 'GitHub', kind: 'Workflow', path: 'M9 19c-4 1.2-4-2-5-2.5M15 21v-3.6c0-1 .3-1.4.5-1.7 2-.2 4-1 4-4a3 3 0 0 0-.8-2.2 3 3 0 0 0 0-2.3s-1.1-.4-3.5 1.3a12 12 0 0 0-6 0C6.7 4.8 5.6 5.2 5.6 5.2a3 3 0 0 0 0 2.3A3 3 0 0 0 4.8 10c0 3 2 3.8 4 4-.3.4-.5.9-.5 1.6V21', connected: true },
  { id: 'stripe', name: 'Stripe', kind: 'Commerce', path: 'M5 7h14l-3 4H8zM8 11h11l-3 6H5z', connected: false },
  { id: 'notion', name: 'Notion', kind: 'Docs', path: 'M6 4h9l3 3v13H6zM9 10h6M9 14h4', connected: false },
]

const INTEGRATION_KINDS = ['All', 'Editor', 'Framework', 'Observability', 'Workflow', 'Commerce', 'Docs']

function IntegrationGrid(): ReactElement {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('All')
  const [connected, setConnected] = useState<Record<string, boolean>>(
    Object.fromEntries(INTEGRATIONS.map((item) => [item.id, item.connected])),
  )

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return INTEGRATIONS.filter((item) => {
      if (kind !== 'All' && item.kind !== kind) return false
      if (needle.length === 0) return true
      return item.name.toLowerCase().includes(needle)
    })
  }, [kind, query])

  const liveCount = Object.values(connected).filter(Boolean).length

  return (
    <div className="w-full">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <Kicker icon={Plug}>Integrations</Kicker>
          <Heading>{liveCount} connected, {INTEGRATIONS.length - liveCount} available</Heading>
        </div>
        <div className="relative w-full sm:w-56">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search integrations"
            aria-label="Search integrations"
            className="h-8 pl-8 text-[13px]"
          />
        </div>
      </div>
      <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {INTEGRATION_KINDS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setKind(option)}
            className={cn(
              'shrink-0 rounded-pill border px-3 py-1 text-xs transition-colors',
              kind === option
                ? 'border-transparent bg-primary text-primary-fg'
                : 'border-line bg-surface-2 text-muted hover:text-fg',
            )}
          >
            {option}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface px-4 py-10 text-center text-[13px] text-subtle">
          Nothing matches “{query}”. Try “GitHub” or clear the filter.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((item) => {
            const live = connected[item.id] === true
            return (
              <Card key={item.id} className="flex flex-col gap-3 p-3.5">
                <div className="flex items-start gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface-2 text-subtle">
                    <svg
                      viewBox="0 0 24 24"
                      className="size-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d={item.path} />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-fg">{item.name}</p>
                    <p className="truncate text-[11px] text-subtle">{item.kind}</p>
                  </div>
                </div>
                <Button
                  size="xs"
                  variant={live ? 'secondary' : 'outline'}
                  className="mt-auto"
                  onClick={() =>
                    setConnected((previous) => ({ ...previous, [item.id]: !live }))
                  }
                >
                  {live ? (
                    <>
                      <Check className="size-3.5" aria-hidden />
                      Connected
                    </>
                  ) : (
                    <>
                      <Plug className="size-3.5" aria-hidden />
                      Connect
                    </>
                  )}
                </Button>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

const STEPS = [
  {
    id: 'connect',
    title: 'Connect the token file',
    copy: 'Point Atlas at your repo and it reads the primitive layer. No manual import, no SDK.',
    detail:
      'The scanner understands CSS custom properties, Tailwind theme blocks and JSON token packages. It writes a manifest you can diff in review.',
    art: (
      <div className="flex items-center gap-1.5 font-mono text-[10px]" aria-hidden>
        <span className="rounded-sm border border-line bg-surface-2 px-1.5 py-1 text-subtle">main</span>
        <ArrowRight className="size-3 shrink-0 text-primary" />
        <span className="rounded-sm border border-line bg-surface-2 px-1.5 py-1 text-fg">tokens.css</span>
        <ArrowRight className="size-3 shrink-0 text-primary" />
        <span className="rounded-sm border border-line bg-surface-2 px-1.5 py-1 text-fg">186 names</span>
      </div>
    ),
  },
  {
    id: 'pick',
    title: 'Pick the surfaces you care about',
    copy: 'Select routes, viewports and a representative device, then let the audit run.',
    detail:
      'Audits run in a headless browser and sample long frames per route. You choose the budget, Atlas keeps it honest on every merge.',
    art: (
      <div className="flex h-6 items-end gap-1" aria-hidden>
        {[38, 52, 46, 61, 58, 44, 49].map((height, index) => (
          <span key={index} className="flex-1 rounded-xs bg-primary/40 last:bg-warning" style={{ height: `${height}%` }} />
        ))}
      </div>
    ),
  },
  {
    id: 'replace',
    title: 'Replace the outliers',
    copy: 'Every offender arrives with the exact line, the token it should use, and the patch.',
    detail:
      'Open a pull request that swaps the raw value for the semantic name. Review is a diff of numbers, which is the fastest kind of review there is.',
    art: (
      <div className="flex flex-col gap-1 font-mono text-[10px]" aria-hidden>
        <span className="rounded-sm bg-danger/15 px-1.5 py-1 text-danger">- 260ms cubic-bezier(0.4, 0, 0.2, 1)</span>
        <span className="rounded-sm bg-success/15 px-1.5 py-1 text-success">+ var(--atlas-duration-slow)</span>
      </div>
    ),
  },
  {
    id: 'enforce',
    title: 'Let CI hold the line',
    copy: 'The gate fails any pull request that pushes the frame budget past the number you chose.',
    detail:
      'Your budget becomes part of the build, not a quarterly audit. Regressions surface in review while the change is still small.',
    art: (
      <div className="flex items-center gap-2" aria-hidden>
        <span className="flex size-5 items-center justify-center rounded-full bg-success/15 text-success">
          <ShieldCheck className="size-3.5" />
        </span>
        <span className="text-[11px] text-fg">Budget 38ms · p50 34ms</span>
        <span className="ml-auto font-mono text-[10px] text-success">pass</span>
      </div>
    ),
  },
]

function HowItWorks(): ReactElement {
  const [current, setCurrent] = useState(0)
  const step = STEPS[current]
  if (step === undefined) return <div className="w-full" />

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-col gap-2">
        <Kicker icon={Workflow}>How it works</Kicker>
        <Heading>Four steps, then it runs itself</Heading>
      </div>
      <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
        <ol className="flex flex-col gap-2">
          {STEPS.map((item, index) => {
            const active = index === current
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setCurrent(index)}
                  aria-current={active}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors',
                    active
                      ? 'border-primary/50 bg-primary-soft/40'
                      : 'border-line bg-surface hover:bg-elevated',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                      active ? 'bg-primary text-primary-fg' : 'bg-surface-2 text-subtle',
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={cn(
                        'block text-[13px] font-medium',
                        active ? 'text-fg' : 'text-muted',
                      )}
                    >
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-subtle">
                      {item.copy}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <Card key={step.id} className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-2">
            <Badge tone="primary" size="sm">
              Step {current + 1} of {STEPS.length}
            </Badge>
            <span className="font-mono text-[11px] text-subtle">~{current * 4 + 3} min</span>
          </div>
          <div className="flex h-14 items-center">{step.art}</div>
          <h3 className="font-display text-sm font-semibold tracking-tight text-fg">{step.title}</h3>
          <p className="text-[13px] leading-relaxed text-muted">{step.detail}</p>
          <div className="mt-auto flex items-center gap-2">
            <Button
              size="xs"
              variant="outline"
              onClick={() => setCurrent((value) => (value - 1 + STEPS.length) % STEPS.length)}
            >
              <ChevronLeft className="size-3.5" aria-hidden />
              Back
            </Button>
            <Button
              size="xs"
              className="ml-auto"
              onClick={() => setCurrent((value) => (value + 1) % STEPS.length)}
            >
              Next step
              <ChevronRight className="size-3.5" aria-hidden />
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}

const FAQ_CATEGORIES = ['All', 'Billing', 'Migration', 'Support']

const FAQ_SET: { id: string; q: string; a: string; category: string }[] = [
  {
    id: 'annual',
    q: 'Can I move from monthly to yearly mid-term?',
    a: 'Yes, and we credit the unused part of the current month. The switch happens immediately and the next invoice is annual, so there is never a gap in coverage.',
    category: 'Billing',
  },
  {
    id: 'seats',
    q: 'What happens when I remove an editor?',
    a: 'Their access ends on the next invoice date rather than instantly, so nobody loses work mid-sprint. Seats are prorated daily in the meantime.',
    category: 'Billing',
  },
  {
    id: 'refunds',
    q: 'Do you refund unused annual time?',
    a: 'Pro rata, on request, within the first 90 days. After that the remaining term can be transferred to another workspace in the same organisation.',
    category: 'Billing',
  },
  {
    id: 'rewrite',
    q: 'Do I have to rewrite existing components?',
    a: 'No. The audit reports offenders first. Most teams swap the raw value for a semantic name and keep the component structure exactly as it is.',
    category: 'Migration',
  },
  {
    id: 'tailwind',
    q: 'Will this work with Tailwind 4 and CSS modules?',
    a: 'Yes. The token layer is plain CSS custom properties, so Tailwind theme blocks, CSS modules and styled-components all read the same values.',
    category: 'Migration',
  },
  {
    id: 'legacy',
    q: 'Can we keep our legacy naming conventions?',
    a: 'Map them once onto the semantic layer. Every legacy alias stays resolvable for 12 months, with a deprecation warning in the audit output.',
    category: 'Migration',
  },
  {
    id: 'sla',
    q: 'What does the priority support commitment cover?',
    a: 'Four hours to first human reply on business days, and a named engineer on any regression that blocks a release.',
    category: 'Support',
  },
  {
    id: 'onboarding',
    q: 'Do you help with the first audit?',
    a: 'Every Atlas and Orbit workspace gets a 45-minute session with a solutions engineer before the second audit runs.',
    category: 'Support',
  },
]

function FaqAccordion(): ReactElement {
  const [category, setCategory] = useState('All')
  const [helpful, setHelpful] = useState<Record<string, boolean>>({})

  const visible = useMemo(
    () => (category === 'All' ? FAQ_SET : FAQ_SET.filter((item) => item.category === category)),
    [category],
  )

  return (
    <div className="w-full">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <Kicker icon={MessageSquare}>Answers</Kicker>
          <Heading>The eight questions support hears most</Heading>
        </div>
        <Segmented<string>
          size="sm"
          className="shrink-0 self-start sm:self-auto"
          value={category}
          onChange={setCategory}
          label="Filter questions by topic"
          options={FAQ_CATEGORIES.map((option) => ({ value: option, label: option }))}
        />
      </div>
      <div className="rounded-lg border border-line bg-surface px-4">
        {visible.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-subtle">
            No questions in that topic yet. Choose another filter above.
          </p>
        ) : (
          <Accordion type="single" collapsible defaultValue={visible[0]?.id}>
            {visible.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger className="text-[13px]">{item.q}</AccordionTrigger>
                <AccordionContent className="text-[13px]">
                  <p>{item.a}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-[11px] text-subtle">Was this useful?</span>
                    <Button
                      size="xs"
                      variant={helpful[item.id] === true ? 'soft' : 'outline'}
                      onClick={() =>
                        setHelpful((previous) => ({ ...previous, [item.id]: true }))
                      }
                    >
                      <Check className="size-3.5" aria-hidden />
                      {helpful[item.id] === true ? 'Thanks' : 'Yes'}
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>
    </div>
  )
}

function FinalCta(): ReactElement {
  const [name, setName] = useState('')
  const [touched, setTouched] = useState(false)
  const [created, setCreated] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const error = touched && name.trim().length < 2 ? 'Use at least two characters' : undefined

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setTouched(true)
    if (name.trim().length < 2) return
    setCreated(true)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCreated(false), 2400)
  }

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-line">
      <span className="absolute inset-0 atlas-grid-bg" aria-hidden />
      <span
        className="absolute inset-0 bg-gradient-to-br from-primary/25 via-transparent to-accent/20"
        aria-hidden
      />
      <div className="relative flex flex-col gap-5 p-6 sm:p-8">
        <div className="flex flex-col items-start gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <Kicker icon={Gauge}>Get started</Kicker>
            <h2 className="max-w-lg font-display text-xl leading-tight font-semibold tracking-tight text-balance text-fg sm:text-2xl">
              Point Atlas at a codebase, get a list you can act on today
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-balance text-muted">
              The first audit is free and takes about 26 minutes on a 214-component product. No card,
              no sales call.
            </p>
          </div>
          <ul className="flex shrink-0 flex-col gap-1.5">
            <Tick>Free while in preview</Tick>
            <Tick>Read-only until you invite a teammate</Tick>
            <Tick>MIT, forever</Tick>
          </ul>
        </div>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field
            label="Workspace name"
            htmlFor="section2-final-cta-name"
            error={error}
            hint={error ? undefined : 'You can rename it later. This becomes your URL.'}
            className="w-full sm:max-w-xs"
          >
            <Input
              id="section2-final-cta-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onBlur={() => setTouched(true)}
              placeholder="northwind-atlas"
              aria-invalid={error !== undefined}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="md">
              Create workspace
              <ArrowRight className="size-4" aria-hidden />
            </Button>
            <span className="text-[11px] text-subtle" aria-live="polite">
              {created ? `${name.trim()} is ready — check your inbox.` : 'Takes 40 seconds.'}
            </span>
          </div>
        </form>
      </div>
    </div>
  )
}

const TOPICS = ['Motion craft', 'Token releases', 'Accessibility']

function NewsletterCapture(): ReactElement {
  const [email, setEmail] = useState('')
  const [topic, setTopic] = useState('Motion craft')
  const [consent, setConsent] = useState(true)
  const [touched, setTouched] = useState(false)
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle')
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const valid = EMAIL_PATTERN.test(email)
  const error = touched && !valid ? (email.length > 0 ? 'That address is incomplete' : 'An address is required') : undefined

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setTouched(true)
    if (!valid || !consent) return
    setStatus('sending')
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setStatus('done'), 800)
  }

  return (
    <div className="w-full">
      <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-4 lg:flex-row lg:items-center lg:gap-6 sm:p-5">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
            The easing digest
          </h3>
          <p className="text-[13px] leading-relaxed text-muted">
            One email every other Tuesday: what shipped, and one paragraph on why the curve is that
            number. 11,400 readers, unsubscribe in one click.
          </p>
        </div>
        <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-2 lg:w-[26rem]">
          <div className="flex gap-2">
            <Field label="Email address" htmlFor="section2-news-email" error={error} className="min-w-0 flex-1">
              <Input
                id="section2-news-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (status === 'done') setStatus('idle')
                }}
                onBlur={() => setTouched(true)}
                placeholder="you@studio.com"
                aria-invalid={error !== undefined}
                disabled={status === 'done'}
              />
            </Field>
            <Button type="submit" size="sm" className="mt-[1.375rem] h-9 shrink-0" loading={status === 'sending'} disabled={status === 'done'}>
              {status === 'done' ? 'Subscribed' : 'Subscribe'}
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Select
              className="h-7 w-40 text-xs"
              size="sm"
              value={topic}
              onValueChange={setTopic}
              options={TOPICS.map((option) => ({ value: option, label: option }))}
            />
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-subtle">
              <Checkbox
                checked={consent}
                onCheckedChange={(value) => setConsent(value === true)}
              />
              I agree to receive it
            </label>
          </div>
          <p className="text-[11px] text-subtle" aria-live="polite">
            {status === 'done'
              ? `First issue lands Tuesday 24 March. Confirmation sent to ${email}.`
              : consent
                ? `Sending “${topic}” every other Tuesday.`
                : 'Tick the box to subscribe — we never add you to a list without asking.'}
          </p>
        </form>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-subtle">
        <span className="inline-flex items-center gap-1.5">
          <Timer className="size-3.5" aria-hidden />
          Median read time: 4 minutes
        </span>
        <span className="inline-flex items-center gap-1.5">
          <TrendingUp className="size-3.5" aria-hidden />
          62% open rate over 12 issues
        </span>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'section2-hero-split-visual',
    name: { zh: '左右分栏首屏', en: 'Hero Split with Product Visual' },
    description: {
      zh: '左文案右产品的分栏首屏，右侧产品预览用三组数据页签切换',
      en: 'A split hero whose CSS-built product preview swaps between three data tabs',
    },
    category: 'page-section',
    tags: ['hero', 'layout', 'marketing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: HeroSplitVisual,
  },
  {
    id: 'section2-hero-centred',
    name: { zh: '居中首屏', en: 'Hero Centred' },
    description: {
      zh: '居中排布的首屏，主 CTA 点击后切换为已创建状态，次 CTA 打开说明弹窗',
      en: 'A centred hero whose primary action confirms in place and secondary action opens a dialog',
    },
    category: 'page-section',
    tags: ['hero', 'cta', 'marketing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: HeroCentred,
  },
  {
    id: 'section2-announcement-bar',
    name: { zh: '公告条', en: 'Announcement Bar' },
    description: {
      zh: '首屏上方的公告条，可在多条公告间前后翻页、查看全文并整体收起',
      en: 'A bar above the hero that pages through announcements, opens a note and dismisses entirely',
    },
    category: 'page-section',
    tags: ['banner', 'navigation', 'marketing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: AnnouncementBar,
  },
  {
    id: 'section2-logo-strip',
    name: { zh: '客户标识条', en: 'Logo Strip' },
    description: {
      zh: '只保留品牌字与简笔标识的客户条，每个标识都是手写 SVG 路径而非灰色占位块',
      en: 'A wordmark-only customer strip where every mark is a hand-drawn SVG path, not a placeholder',
    },
    category: 'page-section',
    tags: ['logos', 'social-proof', 'svg'],
    engines: ['svg'],
    deps: ['lucide-react'],
    demo: LogoStrip,
  },
  {
    id: 'section2-social-proof',
    name: { zh: '口碑证据带', en: 'Social Proof Band' },
    description: {
      zh: '评分、推荐率与四条带头像的评价并列，弹窗内给出星级分布明细',
      en: 'Rating, recommend rate and four avatar quotes side by side, with a star breakdown in a dialog',
    },
    category: 'page-section',
    tags: ['testimonial', 'social-proof', 'metrics'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: SocialProofBand,
  },
  {
    id: 'section2-feature-trio',
    name: { zh: '三栏特性', en: 'Feature Trio' },
    description: {
      zh: '三栏特性卡片，每张可展开细节、佐证数据与小型示意图',
      en: 'Three feature columns that expand to reveal detail, proof points and a small diagram',
    },
    category: 'page-section',
    tags: ['features', 'layout', 'marketing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: FeatureTrio,
  },
  {
    id: 'section2-feature-comparison',
    name: { zh: '功能对比表', en: 'Feature Comparison' },
    description: {
      zh: '按能力分组的对比表，可勾选只看有差异的行以收敛信息量',
      en: 'A capability-grouped comparison table with a toggle that hides identical rows',
    },
    category: 'page-section',
    tags: ['table', 'pricing', 'comparison'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: FeatureComparison,
  },
  {
    id: 'section2-pricing-cards',
    name: { zh: '定价卡片组', en: 'Pricing Cards' },
    description: {
      zh: '三档定价卡片并高亮推荐档，选择后在下方给出结账摘要说明',
      en: 'Three pricing cards with one highlighted plan and a live checkout summary below',
    },
    category: 'page-section',
    tags: ['pricing', 'cards', 'marketing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: PricingCards,
  },
  {
    id: 'section2-pricing-toggle',
    name: { zh: '计费周期切换', en: 'Pricing Toggle' },
    description: {
      zh: '月付/年付切换配合人数滑块，实时换算总额与年度节省金额',
      en: 'A monthly/yearly toggle paired with a seat slider that recomputes totals and annual savings',
    },
    category: 'page-section',
    tags: ['pricing', 'toggle', 'table'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: PricingToggle,
  },
  {
    id: 'section2-testimonial-carousel',
    name: { zh: '评价轮播', en: 'Testimonial Carousel' },
    description: {
      zh: '可用前后翻页与圆点跳转的评价轮播，带位移过渡与计数播报',
      en: 'A carousel with working previous, next and dot controls over a sliding track',
    },
    category: 'page-section',
    tags: ['testimonial', 'carousel', 'social-proof'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: TestimonialCarousel,
  },
  {
    id: 'section2-customer-story',
    name: { zh: '客户案例', en: 'Customer Story' },
    description: {
      zh: '可切换两家客户的案例区块，含引述、迁移前后对照与四组指标',
      en: 'A switchable customer story with a quote, a before-and-after list and four metrics',
    },
    category: 'page-section',
    tags: ['case-study', 'metrics', 'content'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: CustomerStory,
  },
  {
    id: 'section2-integration-grid',
    name: { zh: '集成网格', en: 'Integration Grid' },
    description: {
      zh: '可搜索、按类别筛选的集成网格，每张卡片可切换连接状态',
      en: 'A searchable, category-filtered integration grid where each tile toggles its connection',
    },
    category: 'page-section',
    tags: ['grid', 'filter', 'integrations'],
    engines: ['radix', 'svg'],
    deps: ['lucide-react'],
    demo: IntegrationGrid,
  },
  {
    id: 'section2-how-it-works',
    name: { zh: '使用步骤', en: 'How It Works' },
    description: {
      zh: '四步流程序列，左侧步骤可选、右侧详情卡与示意图随之替换',
      en: 'A four-step sequence where selecting a step swaps the detail card and its diagram',
    },
    category: 'page-section',
    tags: ['steps', 'layout', 'marketing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: HowItWorks,
  },
  {
    id: 'section2-faq-accordion',
    name: { zh: '分类问答', en: 'FAQ by Topic' },
    description: {
      zh: '按计费、迁移、支持分组的问答手风琴，每条答案可标记是否有帮助',
      en: 'A topic-filtered FAQ accordion where each answer can be marked helpful',
    },
    category: 'page-section',
    tags: ['faq', 'accordion', 'support'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: FaqAccordion,
  },
  {
    id: 'section2-final-cta',
    name: { zh: '收尾转化区', en: 'Final CTA Band' },
    description: {
      zh: '结尾转化区块，内联工作区名称输入带校验与提交后的确认文案',
      en: 'A closing CTA band with an inline workspace name field that validates and confirms on submit',
    },
    category: 'page-section',
    tags: ['cta', 'form', 'validation'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: FinalCta,
  },
  {
    id: 'section2-newsletter-capture',
    name: { zh: '订阅收条', en: 'Newsletter Capture Bar' },
    description: {
      zh: '横向订阅条，含主题下拉、同意勾选与邮箱行内校验及发送中状态',
      en: 'A horizontal capture bar with topic select, consent checkbox and inline email validation',
    },
    category: 'page-section',
    tags: ['newsletter', 'form', 'validation'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: NewsletterCapture,
  },
]

export default entries