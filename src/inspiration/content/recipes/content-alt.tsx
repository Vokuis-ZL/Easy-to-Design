import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Clock,
  Copy,
  Download,
  FileText,
  Headphones,
  Link2,
  ListOrdered,
  Lock,
  Mail,
  MapPin,
  Mic,
  Pause,
  Play,
  Quote,
  Rss,
  Search,
  Send,
  Sparkles,
  Timer,
  Users,
  Video,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { useCopy, useReducedMotion } from '@/lib/hooks'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Kbd,
  Progress,
  Segmented,
  Separator,
} from '@/components/ui/primitives'
import { Checkbox, Field, Input, Label, Select } from '@/components/ui/inputs'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DataTable,
  Timeline,
  type Column,
} from '@/components/ui/data'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Sheet,
  SheetBody,
  SheetContent,
  SheetTitle,
} from '@/components/ui/overlays'

function AltKicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('font-mono text-[10px] tracking-[0.18em] text-subtle uppercase', className)}>
      {children}
    </p>
  )
}

function AltMeta({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-[11px] text-subtle', className)}>{children}</p>
}

const ALT_POSTERS = [
  'from-primary/45 via-surface-2 to-accent/30',
  'from-accent/40 via-bg-alt to-primary/30',
  'from-info/35 via-surface-2 to-primary/35',
  'from-warning/35 via-bg-alt to-danger/25',
  'from-success/30 via-surface-2 to-info/35',
  'from-danger/30 via-bg-alt to-accent/35',
  'from-primary/30 via-surface-2 to-warning/30',
  'from-accent/35 via-surface-2 to-danger/25',
]

function AltPoster({
  tone,
  className,
  children,
}: {
  tone: number
  className?: string
  children?: ReactNode
}) {
  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden bg-gradient-to-br',
        ALT_POSTERS[tone % ALT_POSTERS.length],
        className,
      )}
    >
      <span className="atlas-grain absolute inset-0" aria-hidden />
      {children}
    </div>
  )
}

function AltWaveform({
  bars,
  progress = 0,
  className,
}: {
  bars: number[]
  progress?: number
  className?: string
}) {
  return (
    <div className={cn('flex items-end gap-[2px]', className)} aria-hidden>
      {bars.map((value, index) => (
        <span
          key={index}
          className={cn(
            'w-[3px] flex-1 rounded-pill transition-colors duration-300',
            index / bars.length <= progress ? 'bg-primary' : 'bg-line-strong',
          )}
          style={{ height: `${Math.max(12, value)}%` }}
        />
      ))}
    </div>
  )
}

const LONGFORM_SECTIONS = [
  {
    id: 'opening',
    heading: 'The hour the queue stopped draining',
    minutes: 2,
    body: [
      'At 08:41 on a Tuesday in February, our ingest queue crossed four hundred thousand jobs an hour and never came back down. The dashboard was green until 08:44, when the retry ceiling turned red and stayed red for six hours.',
      'Nothing in the incident report is exotic. A connection pool sized for a previous traffic shape, a backoff window that everyone had quietly shortened, and a downstream partner that began returning 200s with an empty body at 09:02.',
    ],
  },
  {
    id: 'queue',
    heading: 'What forty thousand jobs an hour actually costs',
    minutes: 3,
    body: [
      'Each job used to cost us eleven milliseconds of wall clock. At the new rate that is seven minutes of pure scheduling work per hour, all of it in the request path, none of it counted as an error.',
      'We had instrumented latency at the 50th and 95th percentiles for two years. The 99th percentile chart told the whole story and nobody was reading it, because the dashboard defaulted to the smoother line.',
    ],
  },
  {
    id: 'backpressure',
    heading: 'Backpressure instead of retries',
    minutes: 3,
    body: [
      'The fix was not more capacity. It was to let the queue push back: a hard admission cap of 12,000 in-flight jobs, a lease that expires after ninety seconds, and an explicit 429 with a Retry-After header when the cap was hit.',
      'Partners that respected Retry-After recovered within eleven minutes. Partners that did not were moved to a slower, separately metered queue where their retries could not starve anyone else.',
    ],
  },
  {
    id: 'results',
    heading: 'Six weeks later',
    minutes: 2,
    body: [
      'Median queue depth fell from 210,000 to 3,400. The 99th percentile moved from 2.8 seconds to 340 milliseconds. No customer noticed, which is the only outcome we count as a success.',
      'The part we did not expect was the cost. Rejecting work early means tenants occasionally see a 429 that used to have been a slow 200. We shipped a client library change and a status note before turning the cap on.',
    ],
  },
]

function Content2LongformReader() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()
  const [progress, setProgress] = useState(0)
  const [activeId, setActiveId] = useState<string>(LONGFORM_SECTIONS[0].id)
  const [saved, setSaved] = useState(false)

  const handleScroll = (): void => {
    const node = containerRef.current
    if (!node) return
    const max = node.scrollHeight - node.clientHeight
    const ratio = max > 0 ? node.scrollTop / max : 0
    setProgress(Math.min(1, Math.max(0, ratio)))
    let current: string = LONGFORM_SECTIONS[0].id
    for (const section of LONGFORM_SECTIONS) {
      const target = node.querySelector<HTMLElement>(`[data-section="${section.id}"]`)
      if (target && target.offsetTop - node.scrollTop <= 56) current = section.id
    }
    setActiveId(current)
  }

  const jump = (id: string): void => {
    const node = containerRef.current
    if (!node) return
    const target = node.querySelector<HTMLElement>(`[data-section="${id}"]`)
    if (!target) return
    node.scrollTo({
      top: Math.max(0, target.offsetTop - 16),
      behavior: reduced ? 'auto' : 'smooth',
    })
  }

  const remaining = Math.max(0, Math.round(10 * (1 - progress)))

  return (
    <div className="relative flex w-full flex-col overflow-hidden rounded-lg border border-line bg-surface">
      <div className="absolute inset-x-0 top-0 z-10 h-0.5 bg-line" aria-hidden>
        <div
          className="h-full bg-primary transition-[width] duration-150 ease-out"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>

      <header className="shrink-0 space-y-2 border-b border-line px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <AltKicker>Field report · Platform</AltKicker>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={saved ? 'Remove bookmark' : 'Bookmark article'}
            onClick={() => setSaved((value) => !value)}
          >
            <Bookmark className={cn('size-4', saved && 'fill-primary text-primary')} />
          </Button>
        </div>
        <h3 className="font-display text-[15px] leading-snug font-semibold text-balance text-fg">
          We let the queue push back, and it fixed the incident
        </h3>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <AltMeta>Nadia Okonkwo</AltMeta>
          <span className="text-[11px] text-subtle">·</span>
          <AltMeta>11 March 2026</AltMeta>
          <span className="text-[11px] text-subtle">·</span>
          <AltMeta>10 min read</AltMeta>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-0 sm:grid-cols-[136px_1fr]">
        <nav className="hidden border-r border-line px-3 py-3 sm:block" aria-label="On this page">
          <AltKicker className="mb-2 px-1">On this page</AltKicker>
          <ul className="space-y-0.5">
            {LONGFORM_SECTIONS.map((section, index) => {
              const active = section.id === activeId
              return (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => jump(section.id)}
                    className={cn(
                      'w-full cursor-pointer rounded-xs px-1.5 py-1.5 text-left text-[11px] leading-tight transition-colors',
                      active
                        ? 'bg-primary-soft font-medium text-primary'
                        : 'text-subtle hover:bg-surface-2 hover:text-fg',
                    )}
                  >
                    <span className="mr-1 font-mono text-[10px] opacity-60">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {section.heading}
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="mt-3 border-t border-line pt-3">
            <AltMeta>{Math.round(progress * 100)}% read</AltMeta>
            <AltMeta>{remaining > 0 ? `${remaining} min left` : 'Finished'}</AltMeta>
          </div>
        </nav>

        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="h-60 overflow-y-auto px-4 py-3"
        >
          <div className="mb-3 flex items-start gap-2 rounded-sm border border-line bg-surface-2/60 px-2.5 py-2">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-accent" />
            <p className="text-[11px] leading-snug text-muted">
              Summary: we replaced unbounded retries with an admission cap of 12,000 in-flight jobs and a
              90-second lease. p99 latency dropped from 2.8s to 340ms.
            </p>
          </div>
          {LONGFORM_SECTIONS.map((section) => (
            <section key={section.id} data-section={section.id} className="mb-4">
              <div className="mb-1.5 flex items-center gap-2">
                <h4 className="font-display text-[13px] font-semibold text-fg">{section.heading}</h4>
                <span className="rounded-pill bg-surface-2 px-1.5 py-0.5 text-[10px] text-subtle">
                  {section.minutes} min
                </span>
              </div>
              {section.body.map((paragraph, index) => (
                <p key={index} className="mb-2 text-[12.5px] leading-[1.65] text-muted last:mb-0">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
          <p className="border-t border-line pt-3 text-[11px] text-subtle">
            Edited by Tomas Lindqvist. Published under the Atlas editorial policy.
          </p>
        </div>
      </div>
    </div>
  )
}

const SPREAD_PARAGRAPHS = [
  'Typography is the only part of an interface that every single person on your product will read, and it is almost always the part nobody budgets for. We spent eleven months rebuilding the type layer at Northlight: four families, nine optical sizes, and a spacing scale that had to survive two brand acquisitions.',
  'The mistake everyone makes is treating type as decoration applied at the end. We did that too, and we ended up with a 96-pixel heading that was technically the brand and practically unusable on a 360-pixel screen. The fix was unglamorous: we moved type into the same review process as layout, and gave every step a name that engineering could agree on.',
  'What surprised us most was how much of the perceived quality came from things nobody measures. A hairline rule at eight percent opacity. A measure capped at sixty-six characters. A paragraph spacing that rounds to the layout grid instead of to whatever the designer exported. None of those are features. All of them are the product.',
  'Our designer now argues in ranges instead of values. Instead of “sixteen pixels” she says “the body step, or one below it”. Instead of “line height 1.4” she says “reading, not display”. It takes an hour to translate. It has saved us about four weeks of churn per year.',
  'The measurement discipline is not about control for its own sake. It is about being able to explain why a screen feels wrong to someone who has never opened a design file. When you can say “this heading is one step too loud”, the conversation is short.',
]

function Content2FeatureSpread() {
  const [layout, setLayout] = useState<'spread' | 'single'>('spread')
  const [saved, setSaved] = useState(false)

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <AltKicker>Issue 14 · Cover story</AltKicker>
          <CardTitle className="font-display text-lg leading-[1.15] font-semibold text-balance">
            The quiet craft of type at scale
          </CardTitle>
          <AltMeta>Words by Ilse Marchetti · Pictures by Rafael Duarte</AltMeta>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Segmented
            size="sm"
            value={layout}
            onChange={setLayout}
            options={[
              { value: 'spread', label: 'Spread' },
              { value: 'single', label: 'Single' },
            ]}
          />
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={saved ? 'Remove story from saved' : 'Save story'}
            onClick={() => setSaved((value) => !value)}
          >
            <Bookmark className={cn('size-4', saved && 'fill-primary text-primary')} />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-4 pt-0">
        <AltPoster tone={2} className="h-28 rounded-md">
          <div className="relative flex flex-col items-center gap-1 px-6 text-center">
            <span className="font-mono text-[10px] tracking-[0.3em] text-fg/70 uppercase">Interlude</span>
            <span className="font-display text-2xl leading-none font-semibold text-fg">Aa Bb Gg 24</span>
            <span className="font-mono text-[10px] text-fg/50">Inter / 12 pt / 1.42</span>
          </div>
        </AltPoster>

        <div className={cn('grid gap-5', layout === 'spread' && 'sm:grid-cols-[1fr_148px]')}>
          <div className="space-y-3">
            <p className="text-[13px] leading-[1.7] text-muted">
              <span className="float-left mr-2 font-display text-[38px] leading-[0.78] font-semibold text-primary">
                T
              </span>
              {SPREAD_PARAGRAPHS[0]}
            </p>
            <p className="text-[13px] leading-[1.7] text-muted">{SPREAD_PARAGRAPHS[1]}</p>
            <blockquote className="border-y border-line py-3">
              <Quote className="mb-1.5 size-4 text-accent" />
              <p className="font-display text-[14px] leading-[1.45] font-medium text-balance text-fg">
                A designer who argues in ranges instead of values saves about four weeks of churn a year.
              </p>
              <cite className="mt-1.5 block font-mono text-[10px] tracking-wide text-subtle not-italic uppercase">
                Ilse Marchetti, type lead
              </cite>
            </blockquote>
            <p className="text-[13px] leading-[1.7] text-muted">{SPREAD_PARAGRAPHS[2]}</p>
          </div>

          {layout === 'spread' ? (
            <aside className="space-y-3 border-t border-line pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
              <div>
                <AltKicker>Marginalia</AltKicker>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  The Inter typeface was commissioned in 2024 and ships with a 0.5 optical-size axis.
                </p>
              </div>
              <Separator />
              <div>
                <AltKicker>By the numbers</AltKicker>
                <dl className="mt-1.5 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-[11px] text-subtle">Type steps</dt>
                    <dd className="font-mono text-[12px] text-fg">9</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-[11px] text-subtle">Reduction pass</dt>
                    <dd className="font-mono text-[12px] text-success">−38%</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-[11px] text-subtle">Contrast failures</dt>
                    <dd className="font-mono text-[12px] text-success">0</dd>
                  </div>
                </dl>
              </div>
              <Separator />
              <div>
                <AltKicker>Continue reading</AltKicker>
                <button
                  type="button"
                  className="mt-1 flex w-full cursor-pointer items-center gap-1 text-left text-[11.5px] text-primary transition-colors hover:text-primary/80"
                >
                  <span className="underline decoration-primary/40 underline-offset-2">
                    The 1998 letterforms, annotated
                  </span>
                  <ArrowRight className="size-3 shrink-0" />
                </button>
              </div>
            </aside>
          ) : (
            <div className="border-t border-line pt-3">
              <p className="text-[13px] leading-[1.7] text-muted">{SPREAD_PARAGRAPHS[3]}</p>
              <p className="mt-3 text-[13px] leading-[1.7] text-muted">{SPREAD_PARAGRAPHS[4]}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

const TRANSCRIPT = [
  {
    id: 't1',
    speaker: 'host',
    name: 'Priya Raman',
    role: 'Host, The Latency',
    initials: 'PR',
    time: '00:00',
    text: 'You rebuilt the type layer at Northlight and cut the surface area by nearly forty percent. Most design leads would call that a downgrade. Why did you tell your team it was the opposite?',
  },
  {
    id: 't2',
    speaker: 'guest',
    name: 'Ilse Marchetti',
    role: 'Type lead, Northlight',
    initials: 'IM',
    time: '00:41',
    text: 'Because we were shipping nine steps and using four. The other five existed for historical reasons — one per acquisition, one per rebrand, one nobody could explain. Nobody was blocked by them, but every new surface had to pick something, and every pick looked arbitrary in review.',
  },
  {
    id: 't3',
    speaker: 'host',
    name: 'Priya Raman',
    role: 'Host, The Latency',
    initials: 'PR',
    time: '02:05',
    text: 'How do you get an engineering team to agree to delete something when the type scale is sacred?',
  },
  {
    id: 't4',
    speaker: 'guest',
    name: 'Ilse Marchetti',
    role: 'Type lead, Northlight',
    initials: 'IM',
    time: '02:22',
    text: 'We never used the word delete. We published a migration table with three columns: old token, new token, and the number of screens still using it. Nobody argues with a number. By week six the third column was the only thing anyone looked at.',
  },
  {
    id: 't5',
    speaker: 'host',
    name: 'Priya Raman',
    role: 'Host, The Latency',
    initials: 'PR',
    time: '03:48',
    text: 'You mentioned measure. Sixty-six characters. That is a very specific number to hold in your head.',
  },
  {
    id: 't6',
    speaker: 'guest',
    name: 'Ilse Marchetti',
    role: 'Type lead, Northlight',
    initials: 'IM',
    time: '03:57',
    text: 'It is not sacred. Between fifty-eight and seventy-two, everything I have read agrees. Sixty-six is where our own readability testing flattened out, so we named it and moved on. The point is to have one number so the argument stops.',
  },
  {
    id: 't7',
    speaker: 'host',
    name: 'Priya Raman',
    role: 'Host, The Latency',
    initials: 'PR',
    time: '05:11',
    text: 'Last question. What did you get wrong?',
  },
  {
    id: 't8',
    speaker: 'guest',
    name: 'Ilse Marchetti',
    role: 'Type lead, Northlight',
    initials: 'IM',
    time: '05:20',
    text: 'I wrote the migration table a month before I told anyone it existed. When it surfaced in code review it looked like a fait accompli, and two engineers left the project that week. I should have spent that month building trust instead of a spreadsheet.',
  },
]

function Content2InterviewTranscript() {
  const [filter, setFilter] = useState<'all' | 'host' | 'guest'>('all')
  const [focusId, setFocusId] = useState<string>(TRANSCRIPT[7].id)
  const [showTimestamps, setShowTimestamps] = useState(true)

  const visible = useMemo(
    () => TRANSCRIPT.filter((turn) => filter === 'all' || turn.speaker === filter),
    [filter],
  )
  const focusTurn = TRANSCRIPT.find((turn) => turn.id === focusId) ?? TRANSCRIPT[0]
  const wordCount = TRANSCRIPT.reduce((total, turn) => total + turn.text.split(' ').length, 0)

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <AltKicker>Transcript · Episode 34</AltKicker>
          <CardTitle className="text-[15px] text-balance">
            Ilse Marchetti on deleting a type scale
          </CardTitle>
          <AltMeta>
            Recorded 4 March 2026 · 47 minutes · {Math.round(wordCount / 220)} min read
          </AltMeta>
        </div>
        <Segmented
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'host', label: 'Host' },
            { value: 'guest', label: 'Guest' },
          ]}
        />
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        <div className="flex items-center gap-2">
          <Avatar fallback={focusTurn.initials} size={28} ring={focusTurn.id === focusId} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-medium text-fg">{focusTurn.name}</p>
            <p className="truncate text-[10.5px] text-subtle">{focusTurn.role}</p>
          </div>
          <Badge tone="neutral" size="sm">
            Jumped to
          </Badge>
        </div>

        <ol className="max-h-72 space-y-1.5 overflow-y-auto">
          {visible.map((turn) => {
            const active = turn.id === focusId
            const isHost = turn.speaker === 'host'
            return (
              <li key={turn.id}>
                <button
                  type="button"
                  onClick={() => setFocusId(turn.id)}
                  className={cn(
                    'w-full cursor-pointer rounded-md border p-2.5 text-left transition-colors duration-200',
                    active
                      ? 'border-primary/40 bg-primary-soft/50'
                      : 'border-line bg-surface-2/30 hover:border-line-strong hover:bg-surface-2/60',
                  )}
                >
                  <div className="mb-1 flex items-center gap-2">
                    <span
                      className={cn(
                        'font-mono text-[10px] tracking-wide uppercase',
                        isHost ? 'text-subtle' : 'text-accent',
                      )}
                    >
                      {isHost ? 'Host' : 'Guest'}
                    </span>
                    {showTimestamps ? (
                      <span className="font-mono text-[10px] text-subtle">{turn.time}</span>
                    ) : null}
                  </div>
                  <p className="text-[12.5px] leading-[1.6] text-muted">{turn.text}</p>
                </button>
              </li>
            )
          })}
        </ol>
      </CardContent>

      <CardFooter className="flex-wrap justify-between gap-2 p-4 pt-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-muted">
          <Checkbox
            checked={showTimestamps}
            onCheckedChange={(value) => setShowTimestamps(value === true)}
          />
          Show timecodes
        </label>
        <Button size="xs" variant="outline">
          <Headphones className="size-3.5" />
          Play full episode
        </Button>
      </CardFooter>
    </Card>
  )
}

const GLOSSARY = [
  {
    slug: 'baseline-grid',
    term: 'Baseline grid',
    part: 'G',
    definition:
      'An invisible horizontal rhythm, usually derived from a line height, that every block of text snaps to so vertical spacing stays consistent across unrelated screens.',
    see: ['Optical alignment', 'Rhythm'],
  },
  {
    slug: 'cap-height',
    term: 'Cap height',
    part: 'C',
    definition:
      'The distance from a capital letter’s top to its baseline. Used instead of point size when matching a typeface to artwork or aligning two different faces optically.',
    see: ['X-height'],
  },
  {
    slug: 'design-token',
    term: 'Design token',
    part: 'D',
    definition:
      'A named decision — a colour, a spacing step, a type size — stored separately from any component so the same value can be reinterpreted per platform.',
    see: ['Variable font', 'Rhythm'],
  },
  {
    slug: 'kerning-pair',
    term: 'Kerning pair',
    part: 'K',
    definition:
      'A hand-tuned adjustment for one specific pair of letters. Kerning is exceptional; tracking is the rule. Good interfaces mostly use tracking and trust the outline.',
    see: ['Tracking'],
  },
  {
    slug: 'leading',
    term: 'Leading',
    part: 'L',
    definition:
      'Vertical space between lines of text, historically the metal strips between pieces of type. In modern interfaces it is usually a unitless multiplier on font size.',
    see: ['Baseline grid'],
  },
  {
    slug: 'measure',
    term: 'Measure',
    part: 'M',
    definition:
      'The length of a line of running text, counted in characters. Between fifty-eight and seventy-two characters is the range most readability studies agree on for continuous reading.',
    see: ['Column', 'Leading'],
  },
  {
    slug: 'optical-size',
    term: 'Optical size',
    part: 'O',
    definition:
      'A font axis that swaps in sturdier, higher-contrast letterforms as text grows, so a headline reads with the same apparent weight as a caption.',
    see: ['Cap height', 'Variable font'],
  },
  {
    slug: 'tracking',
    term: 'Tracking',
    part: 'T',
    definition:
      'The uniform addition of space between every pair of glyphs. Display faces need negative tracking as size increases; text faces rarely do.',
    see: ['Kerning', 'Optical size'],
  },
  {
    slug: 'variable-font',
    term: 'Variable font',
    part: 'V',
    definition:
      'A single font file exposing continuous axes — weight, width, optical size — which allows intermediate values that static families have to approximate.',
    see: ['Optical size', 'Design token'],
  },
  {
    slug: 'x-height',
    term: 'X-height',
    part: 'X',
    definition:
      'The height of a lowercase x, and therefore the most reliable single measure of a typeface’s apparent size. Two faces at identical point sizes can differ by a third in x-height.',
    see: ['Cap height'],
  },
]

const GLOSSARY_LETTERS = ['All', 'C', 'D', 'G', 'K', 'L', 'M', 'O', 'T', 'V', 'X']

function Content2GlossaryAnchors() {
  const { copied, copy } = useCopy()
  const [letter, setLetter] = useState<string>('All')
  const [search, setSearch] = useState('')

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    return GLOSSARY.filter((entry) => {
      const matchesLetter = letter === 'All' || entry.part === letter
      const matchesQuery =
        query.length === 0 ||
        entry.term.toLowerCase().includes(query) ||
        entry.definition.toLowerCase().includes(query)
      return matchesLetter && matchesQuery
    })
  }, [letter, search])

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <AltKicker>Glossary</AltKicker>
            <CardTitle className="text-[15px]">Terms we actually use</CardTitle>
            <AltMeta>{GLOSSARY.length} entries · maintained by the editorial team</AltMeta>
          </div>
          {copied ? (
            <Badge tone="success" size="sm">
              <Check className="size-3" />
              Link copied
            </Badge>
          ) : null}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle" />
          <Input
            value={search}
            placeholder="Search terms and definitions"
            aria-label="Search glossary"
            className="h-8 pl-8 text-[12px]"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="atlas-scroll-x no-scrollbar -mx-1 flex items-center gap-1 px-1 pb-1">
          {GLOSSARY_LETTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setLetter(item)}
              className={cn(
                'shrink-0 cursor-pointer rounded-pill border px-2 py-0.5 font-mono text-[10.5px] transition-colors',
                letter === item
                  ? 'border-transparent bg-primary text-primary-fg'
                  : 'border-line bg-surface-2 text-muted hover:text-fg',
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0">
        {visible.length === 0 ? (
          <div className="rounded-md border border-dashed border-line px-3 py-6 text-center">
            <p className="text-[12px] text-muted">No entries match “{search}”.</p>
            <Button size="xs" variant="ghost" className="mt-1" onClick={() => setSearch('')}>
              Clear search
            </Button>
          </div>
        ) : (
          <Accordion type="multiple" defaultValue={[GLOSSARY[0].slug]} className="w-full">
            {visible.map((entry) => (
              <AccordionItem key={entry.slug} value={entry.slug}>
                <AccordionTrigger className="gap-2 py-3 text-[13px]">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="font-mono text-[10.5px] text-subtle">{entry.part}</span>
                    <span className="truncate">{entry.term}</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="space-y-2">
                  <p className="text-[12.5px] leading-[1.65] text-muted">{entry.definition}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.see.map((related) => (
                      <Badge key={related} tone="neutral" size="sm">
                        {related}
                      </Badge>
                    ))}
                    <Button
                      size="xs"
                      variant="ghost"
                      className="ml-auto"
                      onClick={() => {
                        void copy(`https://atlas.design/glossary#${entry.slug}`)
                      }}
                    >
                      <Link2 className="size-3.5" />
                      Copy deep link
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </CardContent>
    </Card>
  )
}

const SERIES = [
  {
    id: 's1',
    part: 1,
    title: 'Foundations: what a token actually promises',
    minutes: 12,
    locked: false,
    blurb: 'Why a token is a contract, not a constant, and what breaks when it is treated as one.',
  },
  {
    id: 's2',
    part: 2,
    title: 'Colour systems that survive a rebrand',
    minutes: 18,
    locked: false,
    blurb: 'Semantic layers, dark mode parity, and the two names you should never reuse.',
  },
  {
    id: 's3',
    part: 3,
    title: 'Type scales for four languages',
    minutes: 15,
    locked: false,
    blurb: 'Latin, Greek, Arabic and Han: the cases where a single scale quietly breaks.',
  },
  {
    id: 's4',
    part: 4,
    title: 'Density without hostility',
    minutes: 21,
    locked: false,
    blurb: 'Data-dense interfaces earn trust through rhythm and restraint, not through more rows.',
  },
  {
    id: 's5',
    part: 5,
    title: 'Motion with a job to do',
    minutes: 16,
    locked: false,
    blurb: 'Every animation should answer a question. This is the checklist we review against.',
  },
  {
    id: 's6',
    part: 6,
    title: 'Handoff as a design problem',
    minutes: 24,
    locked: true,
    blurb: 'Specs are the failure mode. Structured intents and real components are the fix.',
  },
]

function Content2SeriesIndex() {
  const [completed, setCompleted] = useState<string[]>(['s1', 's2', 's3'])
  const [filter, setFilter] = useState<'all' | 'todo' | 'done'>('all')

  const progress = (completed.length / SERIES.length) * 100
  const next = SERIES.find((item) => !item.locked && !completed.includes(item.id))
  const totalMinutes = SERIES.reduce((total, item) => total + item.minutes, 0)

  const toggle = (id: string): void => {
    setCompleted((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const visible = SERIES.filter((item) => {
    if (filter === 'done') return completed.includes(item.id)
    if (filter === 'todo') return !item.locked && !completed.includes(item.id)
    return true
  })

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <AltKicker>Series · Six parts</AltKicker>
          <CardTitle className="text-[15px] text-balance">Interface Craft, from first principles</CardTitle>
          <AltMeta>
            {totalMinutes} min total · a new part every second Thursday
          </AltMeta>
        </div>
        <Segmented
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'todo', label: 'To read' },
            { value: 'done', label: 'Done' },
          ]}
        />
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        <div className="rounded-md border border-line bg-surface-2/50 p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <AltKicker>Your progress</AltKicker>
            <span className="font-mono text-[11px] text-muted">
              {completed.length}/{SERIES.length}
            </span>
          </div>
          <Progress value={progress} tone={progress === 100 ? 'success' : 'primary'} />
        </div>

        <ol className="space-y-1.5">
          {visible.map((item) => {
            const done = completed.includes(item.id)
            const locked = item.locked && !done
            return (
              <li
                key={item.id}
                className={cn(
                  'flex items-start gap-3 rounded-md border p-2.5 transition-colors',
                  done ? 'border-line bg-surface-2/40' : 'border-line bg-surface',
                  locked && 'opacity-60',
                )}
              >
                <button
                  type="button"
                  disabled={locked}
                  aria-label={
                    done ? `Mark part ${item.part} unread` : `Mark part ${item.part} as read`
                  }
                  onClick={() => toggle(item.id)}
                  className={cn(
                    'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] transition-colors',
                    locked
                      ? 'cursor-not-allowed border-line bg-surface-2 text-subtle'
                      : done
                        ? 'cursor-pointer border-success bg-success/15 text-success'
                        : 'cursor-pointer border-line-strong text-subtle hover:border-primary hover:text-primary',
                  )}
                >
                  {done ? <Check className="size-3" /> : locked ? <Lock className="size-3" /> : item.part}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className={cn(
                        'text-[13px] leading-snug font-medium',
                        done ? 'text-muted line-through decoration-line-strong' : 'text-fg',
                      )}
                    >
                      <span className="mr-1.5 font-mono text-[10.5px] text-subtle">
                        {String(item.part).padStart(2, '0')}
                      </span>
                      {item.title}
                    </p>
                    {next && next.id === item.id ? (
                      <Badge tone="accent" size="sm">
                        Up next
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-subtle">{item.blurb}</p>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <span className="flex items-center gap-1 text-[10.5px] text-subtle">
                      <Clock className="size-3" />
                      {item.minutes} min
                    </span>
                    <button
                      type="button"
                      disabled={locked}
                      className="flex cursor-pointer items-center gap-1 text-[10.5px] text-primary transition-colors hover:text-primary/80 disabled:cursor-not-allowed disabled:text-subtle"
                    >
                      {done ? 'Read again' : 'Start part'}
                      <ArrowRight className="size-3" />
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <AltMeta>Signed in as mira@atlas.design</AltMeta>
        <Button size="xs" variant="secondary" disabled={!next}>
          <BookOpen className="size-3.5" />
          {next ? `Part ${next.part}` : 'All read'}
        </Button>
      </CardFooter>
    </Card>
  )
}

const ISSUE_STORIES = [
  { id: 'n1', title: 'The 200-millisecond budget nobody wrote down', minutes: 7, section: 'Engineering' },
  { id: 'n2', title: 'Notes from rebuilding search in nine weeks', minutes: 11, section: 'Case study' },
  { id: 'n3', title: 'What 400 support tickets taught us about empty states', minutes: 6, section: 'Support' },
  { id: 'n4', title: 'A small, stubborn argument about skeletons', minutes: 4, section: 'Opinion' },
  { id: 'n5', title: 'Reading list: five papers on attention, one on it', minutes: 9, section: 'Reading' },
]

function Content2NewsletterIssue() {
  const [email, setEmail] = useState('')
  const [digest, setDigest] = useState<'weekly' | 'monthly'>('weekly')
  const [subscribed, setSubscribed] = useState(false)

  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start gap-3">
          <AltPoster tone={5} className="size-14 shrink-0 rounded-md">
            <span className="px-1 text-center font-display text-[10px] leading-tight font-semibold tracking-[0.15em] text-fg uppercase">
              The
              <br />
              Margin
            </span>
          </AltPoster>
          <div className="min-w-0 flex-1 space-y-1">
            <AltKicker>Issue 42 · 14 March 2026</AltKicker>
            <CardTitle className="font-display text-[17px] leading-tight font-semibold text-balance">
              Latency is a design material
            </CardTitle>
            <AltMeta>Edited by Rosa Villareal · 8,412 readers</AltMeta>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-4 pt-0">
        <div className="border-l-2 border-primary pl-3">
          <AltKicker className="mb-1">From the editor</AltKicker>
          <p className="text-[12.5px] leading-[1.65] text-muted">
            <span className="float-left mr-1.5 font-display text-[22px] leading-[0.8] font-semibold text-primary">
              D
            </span>
            ear reader: this issue is about the two hundred milliseconds between intent and response. We
            asked six teams to describe the moment their product feels slow and got six completely
            different answers. That disagreement turned out to be the interesting part.
          </p>
        </div>

        <Separator label="In this issue" />

        <ul className="space-y-1.5">
          {ISSUE_STORIES.map((story) => (
            <li key={story.id}>
              <button
                type="button"
                className="group flex w-full cursor-pointer items-start gap-2 rounded-sm px-1 py-1.5 text-left transition-colors hover:bg-surface-2"
              >
                <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-subtle transition-colors group-hover:text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] leading-snug font-medium text-fg">{story.title}</span>
                  <span className="mt-0.5 block text-[10.5px] text-subtle">
                    {story.section} · {story.minutes} min
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="rounded-md border border-line bg-surface-2/50 p-3">
          <p className="text-[12.5px] font-medium text-fg">Get it in your inbox</p>
          <p className="mt-0.5 mb-2.5 text-[11px] text-subtle">
            One email each {digest === 'weekly' ? 'Thursday' : 'month'}, and no tracking pixels.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={email}
              placeholder="you@atlas.design"
              aria-label="Email address"
              className="h-8 text-[12px]"
              aria-invalid={email.length > 0 && !valid}
              onChange={(event) => {
                setEmail(event.target.value)
                setSubscribed(false)
              }}
            />
            <Button size="sm" className="shrink-0" disabled={!valid} onClick={() => setSubscribed(true)}>
              {subscribed ? <CircleCheck className="size-4" /> : <Mail className="size-4" />}
              {subscribed ? 'Subscribed' : 'Subscribe'}
            </Button>
          </div>
          {email.length > 0 && !valid ? (
            <p className="mt-1.5 text-[11px] text-danger">That address looks incomplete.</p>
          ) : null}
          <div className="mt-2.5">
            <Segmented
              size="sm"
              value={digest}
              onChange={setDigest}
              options={[
                { value: 'weekly', label: 'Weekly' },
                { value: 'monthly', label: 'Monthly' },
              ]}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

const AGENDA_DAYS = [
  {
    id: 'day-1',
    label: 'Thu 12 Mar',
    blocks: [
      { time: '08:30', end: '09:30', title: 'Registration and coffee', track: 'common', speaker: 'Foyer', room: 'Atrium' },
      { time: '09:30', end: '10:15', title: 'Opening: interfaces that hold their nerve', track: 'main', speaker: 'Ilse Marchetti', room: 'Hall A' },
      { time: '10:30', end: '11:15', title: 'Backpressure in the browser', track: 'engineering', speaker: 'Nadia Okonkwo', room: 'Hall B' },
      { time: '10:30', end: '11:15', title: 'Research repos: what we keep and what we drop', track: 'research', speaker: 'Dara Kovač', room: 'Studio 2' },
      { time: '11:30', end: '12:15', title: 'Density, and the case for fewer rows', track: 'design', speaker: 'Mateo Ferreira', room: 'Hall A' },
      { time: '13:30', end: '14:15', title: 'Design tokens as legal contracts', track: 'design', speaker: 'Pia Lindqvist', room: 'Studio 1' },
      { time: '14:30', end: '16:00', title: 'Open critique: five real dashboards', track: 'common', speaker: 'Facilitated', room: 'Hall A' },
      { time: '17:00', end: '19:30', title: 'Reception at the harbour baths', track: 'common', speaker: 'All attendees', room: 'Off site' },
    ],
  },
  {
    id: 'day-2',
    label: 'Fri 13 Mar',
    blocks: [
      { time: '09:00', end: '09:45', title: 'Keynote: maintenance as a design surface', track: 'main', speaker: 'Jonas Weil', room: 'Hall A' },
      { time: '10:00', end: '10:45', title: 'Accessibility review, live', track: 'design', speaker: 'Hana Ito', room: 'Studio 1' },
      { time: '10:00', end: '10:45', title: 'Tracing a four-second input delay', track: 'engineering', speaker: 'Nadia Okonkwo', room: 'Hall B' },
      { time: '11:00', end: '11:45', title: 'Mixed methods in six weeks', track: 'research', speaker: 'Dara Kovač', room: 'Studio 2' },
      { time: '14:00', end: '15:30', title: 'Closing panel: what we are still unsure about', track: 'main', speaker: 'Panel', room: 'Hall A' },
    ],
  },
]

type AltTrack = 'all' | 'main' | 'design' | 'engineering' | 'research'

const TRACK_TONE: Record<string, 'primary' | 'accent' | 'info' | 'neutral'> = {
  main: 'accent',
  design: 'primary',
  engineering: 'info',
  research: 'neutral',
  common: 'neutral',
}

function Content2EventAgenda() {
  const [day, setDay] = useState<string>(AGENDA_DAYS[0].id)
  const [track, setTrack] = useState<AltTrack>('all')
  const [saved, setSaved] = useState<string[]>(['day-1-1'])

  const active = AGENDA_DAYS.find((item) => item.id === day) ?? AGENDA_DAYS[0]
  const blocks = active.blocks.filter((block) => track === 'all' || block.track === track)

  const toggleSave = (id: string): void => {
    setSaved((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <AltKicker>Copenhagen · Interface Assembly 2026</AltKicker>
            <CardTitle className="text-[15px]">Two-day programme</CardTitle>
            <AltMeta>
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" />
                Bella Center
              </span>
              <span className="mx-1.5">·</span>
              <span className="inline-flex items-center gap-1">
                <Users className="size-3" />
                640 registered
              </span>
            </AltMeta>
          </div>
          <Segmented
            size="sm"
            value={day}
            onChange={setDay}
            options={AGENDA_DAYS.map((item) => ({ value: item.id, label: item.label }))}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        <div className="atlas-scroll-x no-scrollbar -mx-1 flex items-center gap-1.5 px-1 pb-1">
          {(['all', 'main', 'design', 'engineering', 'research'] as AltTrack[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTrack(item)}
              className={cn(
                'shrink-0 cursor-pointer rounded-pill border px-2.5 py-1 text-[11px] transition-colors',
                track === item
                  ? 'border-transparent bg-primary text-primary-fg'
                  : 'border-line bg-surface-2 text-muted hover:text-fg',
              )}
            >
              {item === 'all' ? 'All tracks' : item === 'main' ? 'Main stage' : item}
            </button>
          ))}
        </div>

        {blocks.length === 0 ? (
          <div className="rounded-md border border-dashed border-line px-3 py-6 text-center">
            <p className="text-[12px] text-muted">Nothing scheduled in this track on {active.label}.</p>
          </div>
        ) : (
          <ol className="space-y-1.5">
            {blocks.map((block, index) => {
              const id = `${active.id}-${block.time}`
              const isSaved = saved.includes(id)
              return (
                <li key={id} className="flex items-start gap-3">
                  <div className="w-12 shrink-0 pt-1 text-right">
                    <p className="font-mono text-[11px] text-fg">{block.time}</p>
                    <p className="font-mono text-[10px] text-subtle">{block.end}</p>
                  </div>
                  <div className="flex flex-col items-center self-stretch">
                    <span
                      className={cn(
                        'mt-1.5 size-2 rounded-full',
                        block.track === 'main' ? 'bg-accent' : 'bg-line-strong',
                      )}
                      aria-hidden
                    />
                    {index < blocks.length - 1 ? (
                      <span className="mt-1 w-px flex-1 bg-line" aria-hidden />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1 pb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={TRACK_TONE[block.track]} size="sm">
                        {block.track}
                      </Badge>
                      <span className="text-[10.5px] text-subtle">{block.room}</span>
                    </div>
                    <p className="mt-1 text-[12.5px] leading-snug font-medium text-fg">{block.title}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-[10.5px] text-subtle">{block.speaker}</span>
                      <button
                        type="button"
                        aria-label={
                          isSaved
                            ? `Remove ${block.title} from your schedule`
                            : `Add ${block.title} to your schedule`
                        }
                        onClick={() => toggleSave(id)}
                        className={cn(
                          'inline-flex cursor-pointer items-center gap-1 rounded-xs px-1 py-0.5 text-[10.5px] transition-colors',
                          isSaved ? 'text-primary' : 'text-subtle hover:text-fg',
                        )}
                      >
                        {isSaved ? <Check className="size-3" /> : <CalendarDays className="size-3" />}
                        {isSaved ? 'In schedule' : 'Add'}
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <AltMeta>{saved.length} sessions in your schedule</AltMeta>
        <Button size="xs" variant="outline">
          <Download className="size-3.5" />
          Export calendar
        </Button>
      </CardFooter>
    </Card>
  )
}

const SPEAKERS = [
  {
    id: 'sp1',
    name: 'Ilse Marchetti',
    initials: 'IM',
    company: 'Northlight',
    role: 'Type lead',
    track: 'design',
    talk: 'The quiet craft of type at scale',
    time: 'Thu 11:30',
    bio: 'Ilse rebuilt the type layer at Northlight across two acquisitions. She argues for measures over values and has the migration table to prove it.',
  },
  {
    id: 'sp2',
    name: 'Nadia Okonkwo',
    initials: 'NO',
    company: 'Atlas',
    role: 'Principal engineer',
    track: 'engineering',
    talk: 'Backpressure in the browser',
    time: 'Thu 10:30',
    bio: 'Nadia owns ingest at Atlas and has opinions about connection pools, lease expiry, and why the 99th percentile is the only chart that matters.',
  },
  {
    id: 'sp3',
    name: 'Dara Kovač',
    initials: 'DK',
    company: 'Fieldnote',
    role: 'Research director',
    track: 'research',
    talk: 'Research repos: what we keep and what we drop',
    time: 'Thu 10:30',
    bio: 'Dara runs a research practice that publishes its own failure rates. Her team halved study volume and doubled the sample size.',
  },
  {
    id: 'sp4',
    name: 'Mateo Ferreira',
    initials: 'MF',
    company: 'Kestrel Logistics',
    role: 'Design systems lead',
    track: 'design',
    talk: 'Density, and the case for fewer rows',
    time: 'Thu 11:30',
    bio: 'Mateo rebuilt a dispatch console used by 4,000 daily operators and cut onboarding time by 62% without removing a single capability.',
  },
  {
    id: 'sp5',
    name: 'Jonas Weil',
    initials: 'JW',
    company: 'Independent',
    role: 'Maintenance lead',
    track: 'engineering',
    talk: 'Maintenance as a design surface',
    time: 'Fri 09:00',
    bio: 'Jonas spent nine years maintaining somebody else’s operating system and keeps a taxonomy of the five kinds of software debt.',
  },
  {
    id: 'sp6',
    name: 'Hana Ito',
    initials: 'HI',
    company: 'Northlight',
    role: 'Accessibility lead',
    track: 'design',
    talk: 'Accessibility review, live',
    time: 'Fri 10:00',
    bio: 'Hana runs live audits in front of an audience so nobody can quietly skip the focus-order check again.',
  },
  {
    id: 'sp7',
    name: 'Pia Lindqvist',
    initials: 'PL',
    company: 'Atlas',
    role: 'Systems architect',
    track: 'engineering',
    talk: 'Design tokens as legal contracts',
    time: 'Thu 13:30',
    bio: 'Pia maintains the token pipeline and the deprecation policy that makes it possible to delete things at all.',
  },
  {
    id: 'sp8',
    name: 'Owen Brathwaite',
    initials: 'OB',
    company: 'Halden Press',
    role: 'Editorial director',
    track: 'research',
    talk: 'Reading lists that survive the year',
    time: 'Fri 11:00',
    bio: 'Owen edits a quarterly journal on interface history and keeps a shelf of forty-one books he claims to have read twice.',
  },
]

function Content2SpeakerGrid() {
  const [track, setTrack] = useState<'all' | 'design' | 'engineering' | 'research'>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const [saved, setSaved] = useState<string[]>(['sp2'])

  const visible = SPEAKERS.filter((speaker) => track === 'all' || speaker.track === track)
  const active = SPEAKERS.find((speaker) => speaker.id === openId) ?? null

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <AltKicker>Speakers</AltKicker>
            <CardTitle className="text-[15px]">Eight confirmed, more in March</CardTitle>
            <AltMeta>Full abstracts published 1 March 2026</AltMeta>
          </div>
          <Badge tone="success" size="sm">
            <CircleCheck className="size-3" />
            {visible.length} shown
          </Badge>
        </div>
        <Segmented
          size="sm"
          value={track}
          onChange={setTrack}
          options={[
            { value: 'all', label: 'All' },
            { value: 'design', label: 'Design' },
            { value: 'engineering', label: 'Engineering' },
            { value: 'research', label: 'Research' },
          ]}
        />
      </CardHeader>

      <CardContent className="p-4 pt-0">
        <div className="grid gap-2 sm:grid-cols-2">
          {visible.map((speaker) => (
            <button
              key={speaker.id}
              type="button"
              onClick={() => setOpenId(speaker.id)}
              className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface p-2.5 text-left transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-sm"
            >
              <Avatar fallback={speaker.initials} size={34} ring={speaker.id === 'sp2'} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-[12.5px] font-medium text-fg">{speaker.name}</span>
                  {saved.includes(speaker.id) ? (
                    <Bookmark className="size-3 shrink-0 fill-primary text-primary" />
                  ) : null}
                </span>
                <span className="block truncate text-[10.5px] text-subtle">
                  {speaker.role}, {speaker.company}
                </span>
                <span className="mt-1 block text-[11.5px] leading-snug text-muted">{speaker.talk}</span>
                <span className="mt-1 flex items-center gap-2 text-[10px] text-subtle">
                  <Badge tone={TRACK_TONE[speaker.track]} size="sm">
                    {speaker.track}
                  </Badge>
                  {speaker.time}
                </span>
              </span>
            </button>
          ))}
        </div>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <AltMeta>
          {saved.length} speaker{saved.length === 1 ? '' : 's'} saved to your schedule
        </AltMeta>
        <Button
          size="xs"
          variant="ghost"
          onClick={() =>
            setSaved((prev) =>
              prev.length === visible.length ? [] : visible.map((speaker) => speaker.id),
            )
          }
        >
          {saved.length === visible.length ? 'Clear all' : 'Save all shown'}
        </Button>
      </CardFooter>

      <Dialog
        open={active !== null}
        onOpenChange={(open) => {
          if (!open) setOpenId(null)
        }}
        modal={false}
      >
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              {active ? active.talk : ''}
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            {active ? (
              <>
                <div className="flex items-center gap-3">
                  <Avatar fallback={active.initials} size={44} ring />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-fg">{active.name}</p>
                    <p className="text-[11px] text-subtle">
                      {active.role}, {active.company} · {active.time}
                    </p>
                  </div>
                </div>
                <p className="leading-relaxed">{active.bio}</p>
                <p className="font-mono text-[10.5px] text-subtle">
                  abstract {active.id} · 45 minutes · {active.track} track
                </p>
              </>
            ) : null}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

const PRESS_ASSETS = [
  { id: 'a1', name: 'Wordmark and lockup suite', kind: 'SVG · PNG', size: '1.8 MB', note: 'Light and dark, three lockups', restricted: false },
  { id: 'a2', name: 'Product screenshots, editorial set', kind: 'PNG', size: '24.6 MB', note: '36 images at 2× resolution', restricted: false },
  { id: 'a3', name: 'Brand guidelines, 2026 revision', kind: 'PDF', size: '12.2 MB', note: '88 pages, print and screen', restricted: false },
  { id: 'a4', name: 'Founder and team photography', kind: 'JPG', size: '31.4 MB', note: 'Licensed separately per campaign', restricted: true },
  { id: 'a5', name: 'Fact sheet and company boilerplate', kind: 'PDF · TXT', size: '340 KB', note: 'Updated 2 March 2026', restricted: false },
  { id: 'a6', name: 'Product icon set', kind: 'SVG', size: '620 KB', note: '24 px grid, current colour', restricted: false },
]

function Content2PressKit() {
  const [license, setLicense] = useState<'editorial' | 'commercial'>('editorial')
  const [downloaded, setDownloaded] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!busy) return
    const timer = window.setTimeout(() => {
      const permitted =
        license === 'commercial'
          ? PRESS_ASSETS.filter((asset) => !asset.restricted)
          : PRESS_ASSETS
      setDownloaded(permitted.map((asset) => asset.id))
      setBusy(false)
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [busy, license])

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <AltKicker>Press kit · Revision 4.2</AltKicker>
            <CardTitle className="text-[15px]">Logos, imagery and fact sheets</CardTitle>
            <AltMeta>Last reviewed 2 March 2026 by comms@atlas.design</AltMeta>
          </div>
          <Button size="icon-sm" variant="ghost" aria-label="Email the press contact">
            <Mail className="size-4" />
          </Button>
        </div>
        <div className="rounded-md border border-line bg-surface-2/50 p-2.5">
          <Label className="mb-1.5 block">Licence</Label>
          <Segmented
            size="sm"
            value={license}
            onChange={setLicense}
            options={[
              { value: 'editorial', label: 'Editorial use' },
              { value: 'commercial', label: 'Commercial use' },
            ]}
          />
          <p className="mt-1.5 text-[11px] text-subtle">
            {license === 'editorial'
              ? 'Every asset is cleared for press, posts and internal decks.'
              : 'Team photography is excluded — request it separately.'}
          </p>
        </div>
      </CardHeader>

      <CardContent className="space-y-2 p-4 pt-0">
        {busy ? (
          <div className="rounded-md border border-line bg-surface-2/50 p-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-muted">Preparing archive…</span>
              <span className="font-mono text-[10.5px] text-subtle">zip</span>
            </div>
            <Progress indeterminate />
          </div>
        ) : null}

        <ul className="space-y-1.5">
          {PRESS_ASSETS.map((asset) => {
            const ok = license === 'editorial' || !asset.restricted
            const done = downloaded.includes(asset.id)
            return (
              <li
                key={asset.id}
                className={cn(
                  'flex items-center gap-3 rounded-md border p-2.5 transition-colors',
                  ok ? 'border-line bg-surface' : 'border-dashed border-line bg-surface-2/30',
                )}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-surface-2 text-subtle">
                  <FileText className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'truncate text-[12.5px] font-medium',
                      ok ? 'text-fg' : 'text-subtle line-through',
                    )}
                  >
                    {asset.name}
                  </p>
                  <p className="truncate text-[10.5px] text-subtle">
                    {asset.kind} · {asset.size} · {asset.note}
                  </p>
                </div>
                {ok ? (
                  <Button
                    size="xs"
                    variant={done ? 'ghost' : 'secondary'}
                    onClick={() =>
                      setDownloaded((prev) =>
                        prev.includes(asset.id) ? prev : [...prev, asset.id],
                      )
                    }
                  >
                    {done ? <Check className="size-3.5" /> : <Download className="size-3.5" />}
                    {done ? 'Saved' : 'Get'}
                  </Button>
                ) : (
                  <Badge tone="warning" size="sm">
                    Request
                  </Badge>
                )}
              </li>
            )
          })}
        </ul>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <AltMeta>
          {downloaded.length} of {PRESS_ASSETS.filter((asset) => license === 'editorial' || !asset.restricted).length} assets saved
        </AltMeta>
        <Button size="xs" loading={busy} onClick={() => setBusy(true)}>
          <Download className="size-3.5" />
          Download all
        </Button>
      </CardFooter>
    </Card>
  )
}

const DOC_TREE = [
  {
    id: 'g1',
    label: 'Getting started',
    items: [
      { id: 'p1', label: 'Installation' },
      { id: 'p2', label: 'Your first timeline' },
      { id: 'p3', label: 'Project structure' },
    ],
  },
  {
    id: 'g2',
    label: 'Core concepts',
    items: [
      { id: 'p4', label: 'Springs versus easing' },
      { id: 'p5', label: 'Layout projection' },
      { id: 'p6', label: 'Scroll-linked animation' },
      { id: 'p7', label: 'Reduced motion' },
    ],
  },
  {
    id: 'g3',
    label: 'Recipes',
    items: [
      { id: 'p8', label: 'Onboarding sequence' },
      { id: 'p9', label: 'Table row transitions' },
      { id: 'p10', label: 'Route previews' },
      { id: 'p11', label: 'Form feedback' },
      { id: 'p12', label: 'Empty to loaded' },
    ],
  },
  {
    id: 'g4',
    label: 'Reference',
    items: [
      { id: 'p13', label: 'Hooks' },
      { id: 'p14', label: 'Transition props' },
      { id: 'p15', label: 'Performance budget' },
    ],
  },
]

const DOC_PAGES: Record<
  string,
  { title: string; body: string[]; updated: string }
> = {
  p4: {
    title: 'Springs versus easing',
    updated: '2 March 2026',
    body: [
      'A spring models physical intent: it carries velocity across interruptions, so a re-trigger mid-flight continues from where it was. A cubic-bezier does not, which is why animations built from easing snap when a user taps twice.',
      'Reach for a spring whenever the property is positional and the user can interrupt it. Reach for easing when the motion is decorative, looping, or driven by scroll.',
    ],
  },
  p6: {
    title: 'Scroll-linked animation',
    updated: '26 February 2026',
    body: [
      'Scroll-linked animation maps a scroll offset to an animation progress. Inside a card, give the trigger element a relative position and a finite height, then refresh after layout changes.',
      'Always keep a static fallback. If the browser cannot observe scroll, the element must still settle at a readable value.',
    ],
  },
  p9: {
    title: 'Table row transitions',
    updated: '18 February 2026',
    body: [
      'Sort and filter changes are easier to follow when the row keeps its identity. Give every row a stable key derived from the record id, never from its index, or the animation follows the wrong row.',
      'Cap the stagger. Beyond about eight rows a uniform delay reads better than an individual one.',
    ],
  },
  p12: {
    title: 'Empty to loaded',
    updated: '9 February 2026',
    body: [
      'Design the empty state and the skeleton with the same shape as the loaded state so nothing jumps when data arrives. Skeletons should describe layout, not content.',
      'If a request can finish in under 200ms, show neither and render nothing at all.',
    ],
  },
}

const DOC_FALLBACK = {
  title: 'Page preview unavailable',
  body: ['Pick a page from the sidebar to preview its content here.'],
  updated: '—',
}

function Content2DocsSidebar() {
  const [activePage, setActivePage] = useState('p4')
  const [open, setOpen] = useState<string[]>(['g2', 'g3'])
  const [search, setSearch] = useState('')

  const page = DOC_PAGES[activePage] ?? DOC_FALLBACK
  const query = search.trim().toLowerCase()
  const anyMatch = DOC_TREE.some((group) =>
    group.items.some((item) => item.label.toLowerCase().includes(query)),
  )

  return (
    <Card className="w-full">
      <CardHeader className="gap-2.5 p-4 pb-3">
        <div className="flex items-center gap-2">
          <BookOpen className="size-4 text-primary" />
          <CardTitle className="text-[15px]">Atlas docs</CardTitle>
          <Badge tone="neutral" size="sm">
            v5.4
          </Badge>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle" />
          <Input
            value={search}
            placeholder="Filter pages"
            aria-label="Filter documentation pages"
            className="h-8 pl-8 text-[12px]"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </CardHeader>

      <CardContent className="grid gap-4 p-4 pt-0 sm:grid-cols-[152px_1fr]">
        <nav aria-label="Documentation" className="space-y-1">
          {DOC_TREE.map((group) => {
            const matches = group.items.filter((item) => item.label.toLowerCase().includes(query))
            if (query.length > 0 && matches.length === 0) return null
            const isOpen = open.includes(group.id) || query.length > 0
            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() =>
                    setOpen((prev) =>
                      prev.includes(group.id)
                        ? prev.filter((id) => id !== group.id)
                        : [...prev, group.id],
                    )
                  }
                  className="flex w-full cursor-pointer items-center gap-1 rounded-xs px-1.5 py-1 text-left text-[11px] font-medium tracking-wide text-subtle uppercase transition-colors hover:text-fg"
                >
                  <ChevronDown
                    className={cn('size-3 transition-transform duration-200', isOpen ? '' : '-rotate-90')}
                  />
                  {group.label}
                </button>
                <ul
                  className={cn(
                    'overflow-hidden transition-[max-height,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                    isOpen ? 'mt-0.5 max-h-56 opacity-100' : 'max-h-0 opacity-0',
                  )}
                >
                  {(query.length > 0 ? matches : group.items).map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setActivePage(item.id)}
                        className={cn(
                          'w-full cursor-pointer rounded-xs py-1 pr-1.5 pl-6 text-left text-[12px] transition-colors',
                          activePage === item.id
                            ? 'bg-primary-soft font-medium text-primary'
                            : 'text-muted hover:bg-surface-2 hover:text-fg',
                        )}
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
          {query.length > 0 && !anyMatch ? (
            <p className="px-1.5 py-2 text-[11px] text-subtle">No pages match “{search}”.</p>
          ) : null}
        </nav>

        <article className="min-w-0 space-y-2.5 border-t border-line pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
          <div>
            <p className="font-mono text-[10px] tracking-wide text-subtle uppercase">
              Core concepts / {activePage}
            </p>
            <h4 className="mt-0.5 font-display text-[14px] font-semibold text-fg">{page.title}</h4>
            <AltMeta>Last updated {page.updated} · 6 min read</AltMeta>
          </div>
          {page.body.map((paragraph, index) => (
            <p key={index} className="text-[12.5px] leading-[1.65] text-muted">
              {paragraph}
            </p>
          ))}
          <div className="flex items-center gap-2 pt-1">
            <Button size="xs" variant="ghost">
              <ChevronRight className="size-3.5 rotate-180" />
              Previous
            </Button>
            <Button size="xs" variant="ghost">
              Next
              <ChevronRight className="size-3.5" />
            </Button>
            <Kbd className="ml-auto">⌘K</Kbd>
          </div>
        </article>
      </CardContent>
    </Card>
  )
}

interface ParamRow {
  id: string
  name: string
  type: string
  required: boolean
  fallback: string
  description: string
}

const API_PARAMS: ParamRow[] = [
  {
    id: 'q1',
    name: 'project',
    type: 'string',
    required: true,
    fallback: '—',
    description: 'Slug of the project the snapshot is written into.',
  },
  {
    id: 'q2',
    name: 'targets',
    type: 'string[]',
    required: true,
    fallback: '—',
    description: 'Fully qualified target identifiers, 200 maximum per call.',
  },
  {
    id: 'q3',
    name: 'quality',
    type: '"png" | "webp" | "avif"',
    required: false,
    fallback: 'webp',
    description: 'Output format. AVIF is about 34% smaller than WebP at q80.',
  },
  {
    id: 'q4',
    name: 'scale',
    type: 'number',
    required: false,
    fallback: '2',
    description: 'Device pixel ratio multiplier, clamped between 1 and 4.',
  },
  {
    id: 'q5',
    name: 'waitForFonts',
    type: 'boolean',
    required: false,
    fallback: 'true',
    description: 'Block until webfonts settle or the two-second budget expires.',
  },
]

const API_SNIPPETS: Record<'curl' | 'js' | 'py', string> = {
  curl: `curl -X POST https://api.atlas.design/v1/snapshots \\
  -H "Authorization: Bearer $ATLAS_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"project":"docs-site","targets":["/#hero","/#pricing"],"quality":"webp","scale":2}'`,
  js: `const snapshot = await atlas.snapshots.create({
  project: 'docs-site',
  targets: ['/#hero', '/#pricing'],
  quality: 'webp',
  scale: 2,
})`,
  py: `snapshot = atlas.snapshots.create(
    project="docs-site",
    targets=["/#hero", "/#pricing"],
    quality="webp",
    scale=2,
)`,
}

const API_RESPONSE = `{
  "id": "snp_7f21c0",
  "status": "complete",
  "created": "2026-03-14T09:12:44Z",
  "assets": [
    { "target": "/#hero", "bytes": 184320, "format": "webp" },
    { "target": "/#pricing", "bytes": 96256, "format": "webp" }
  ],
  "ttl": 3600
}`

function Content2ApiMethodRow() {
  const { copied, copy } = useCopy()
  const [language, setLanguage] = useState<'curl' | 'js' | 'py'>('curl')
  const [expanded, setExpanded] = useState(true)
  const [running, setRunning] = useState(false)
  const [ran, setRan] = useState(false)

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => {
      setRunning(false)
      setRan(true)
    }, 900)
    return () => window.clearTimeout(timer)
  }, [running])

  const columns: Column<ParamRow>[] = [
    {
      key: 'name',
      header: 'Parameter',
      render: (row) => (
        <span className="font-mono text-[11.5px] text-fg">
          {row.name}
          {row.required ? <span className="ml-1 text-danger">*</span> : null}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (row) => <span className="font-mono text-[11px] text-info">{row.type}</span>,
    },
    {
      key: 'default',
      header: 'Default',
      render: (row) => <span className="font-mono text-[11px] text-subtle">{row.fallback}</span>,
    },
    {
      key: 'description',
      header: 'Description',
      render: (row) => <span className="text-[11.5px] text-muted">{row.description}</span>,
    },
  ]

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="info" size="md">
            POST
          </Badge>
          <span className="font-mono text-[12.5px] text-fg">/v1/snapshots</span>
          <Button
            size="xs"
            variant="ghost"
            className="ml-auto"
            onClick={() => {
              void copy(API_SNIPPETS[language])
            }}
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <CardTitle className="text-[14px] text-balance">
          Create a visual snapshot of one or more page targets
        </CardTitle>
        <AltMeta>
          120 requests per minute per key · idempotent via{' '}
          <span className="font-mono">Idempotency-Key</span>
        </AltMeta>
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        <Collapsible open={expanded} onOpenChange={setExpanded}>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex w-full cursor-pointer items-center gap-2 rounded-sm border border-line bg-surface-2/50 px-2.5 py-2 text-left"
            >
              <ChevronDown
                className={cn(
                  'size-3.5 text-subtle transition-transform duration-200',
                  expanded ? '' : '-rotate-90',
                )}
              />
              <span className="text-[12px] font-medium text-fg">
                Parameters
                <span className="ml-1.5 font-mono text-[10.5px] text-subtle">{API_PARAMS.length}</span>
              </span>
              <span className="ml-auto text-[10.5px] text-subtle">* required</span>
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2">
            <DataTable columns={columns} rows={API_PARAMS} />
          </CollapsibleContent>
        </Collapsible>

        <div className="rounded-md border border-line bg-bg-alt p-2.5">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <Segmented
              size="sm"
              value={language}
              onChange={setLanguage}
              options={[
                { value: 'curl', label: 'cURL' },
                { value: 'js', label: 'JS' },
                { value: 'py', label: 'Python' },
              ]}
            />
            <span className="font-mono text-[10px] text-subtle">request</span>
          </div>
          <pre className="atlas-code overflow-x-auto text-[11px] whitespace-pre text-muted">
            <code>{API_SNIPPETS[language]}</code>
          </pre>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" loading={running} onClick={() => setRunning(true)}>
            <Play className="size-3.5" />
            Try it
          </Button>
          <span className="text-[11px] text-subtle">Runs against the sandbox key</span>
        </div>

        {ran ? (
          <div className="rounded-md border border-success/30 bg-success/10 p-2.5">
            <div className="mb-1.5 flex items-center gap-2">
              <Badge tone="success" size="sm">
                201 Created
              </Badge>
              <span className="font-mono text-[10.5px] text-subtle">214 ms</span>
            </div>
            <pre className="atlas-code overflow-x-auto text-[11px] whitespace-pre text-muted">
              <code>{API_RESPONSE}</code>
            </pre>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

const CHANGELOG_GROUPS = [
  {
    version: '5.4.0',
    date: '12 March 2026',
    items: [
      { type: 'added', text: 'Scroll-style pinning inside scroll containers through the new pinWithin option.' },
      { type: 'added', text: 'useReducedMotion now accepts a query string so custom breakpoints can be mirrored.' },
      { type: 'changed', text: 'Stagger defaults to a start offset of 0, removing the first-child jump on twenty-item lists.' },
      { type: 'fixed', text: 'Reduced-motion media queries are re-evaluated when the demo card resizes, not only on mount.' },
      { type: 'fixed', text: 'Timeline dots no longer inherit currentColor from an ancestor badge.' },
    ],
  },
  {
    version: '5.3.2',
    date: '27 February 2026',
    items: [
      { type: 'fixed', text: 'Cleanup functions returned from useEffect now run in reverse registration order.' },
      { type: 'fixed', text: 'Copy buttons inside portals stopped resolving the wrong clipboard owner.' },
    ],
  },
  {
    version: '5.3.0',
    date: '6 February 2026',
    items: [
      { type: 'added', text: 'Accordion, Tabs and ScrollArea shared components, extracted out of the recipes.' },
      { type: 'changed', text: 'Radii tokens unified: rounded-xs is 4px, rounded-sm is 6px, rounded-md is 10px.' },
      { type: 'deprecated', text: 'atlas-panel drops its hard-coded shadow in favour of shadow-xs utilities.' },
    ],
  },
]

const CHANGE_TONE_TEXT: Record<string, string> = {
  added: 'text-success',
  changed: 'text-info',
  fixed: 'text-primary',
  deprecated: 'text-warning',
}

const CHANGE_TYPES = ['added', 'changed', 'fixed', 'deprecated']

function Content2ChangelogTimeline() {
  const [types, setTypes] = useState<Record<string, boolean>>({
    added: true,
    changed: true,
    fixed: true,
    deprecated: false,
  })

  const shown = CHANGELOG_GROUPS.reduce(
    (total, group) => total + group.items.filter((item) => types[item.type]).length,
    0,
  )

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <AltKicker>Changelog</AltKicker>
            <CardTitle className="text-[15px]">What shipped, in plain words</CardTitle>
            <AltMeta>Three releases since January · {shown} entries shown</AltMeta>
          </div>
          <Badge tone="neutral" size="sm">
            <Rss className="size-3" />
            RSS
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {CHANGE_TYPES.map((type) => (
            <label key={type} className="inline-flex cursor-pointer items-center gap-1.5 text-[11px]">
              <Checkbox
                checked={types[type]}
                onCheckedChange={(value) =>
                  setTypes((prev) => ({ ...prev, [type]: value === true }))
                }
              />
              <span className={CHANGE_TONE_TEXT[type]}>{type}</span>
            </label>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0">
        {CHANGELOG_GROUPS.map((group) => {
          const visible = group.items.filter((item) => types[item.type])
          return (
            <div key={group.version} className="mb-3 last:mb-0">
              <div className="mb-2 flex items-center gap-2">
                <Badge tone="solid" size="sm">
                  {group.version}
                </Badge>
                <AltMeta>{group.date}</AltMeta>
              </div>
              {visible.length === 0 ? (
                <p className="pl-1 text-[11.5px] text-subtle italic">
                  Every entry in this release is filtered out.
                </p>
              ) : (
                <Timeline
                  items={visible.map((item, index) => ({
                    time: `${group.date} · ${item.type}`,
                    title: item.text,
                    description: `Reported by ${['Anja Sørensen', 'Kofi Mensah', 'Lena Bauer'][index % 3]}`,
                  }))}
                />
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

const ROADMAP = [
  {
    id: 'r1',
    title: 'Variable optical-size axis in Inter',
    status: 'in-progress',
    quarter: 'Q2 2026',
    votes: 842,
    note: 'Blocked on licensing renegotiation with the foundry.',
  },
  {
    id: 'r2',
    title: 'Scroll-driven animations without a library',
    status: 'beta',
    quarter: 'Q2 2026',
    votes: 1304,
    note: 'Available behind the experimental scrollTimeline flag.',
  },
  {
    id: 'r3',
    title: 'Per-component theme ownership',
    status: 'planned',
    quarter: 'Q3 2026',
    votes: 617,
    note: 'Teams publish scoped tokens without forking the palette.',
  },
  {
    id: 'r4',
    title: 'Timeline authoring in the browser',
    status: 'exploring',
    quarter: 'Q4 2026',
    votes: 289,
    note: 'Research spike. Nothing committed.',
  },
  {
    id: 'r5',
    title: 'Reduced-motion audit helper',
    status: 'shipped',
    quarter: 'Q1 2026',
    votes: 1105,
    note: 'Shipped in 5.3.0 on 6 February 2026.',
  },
  {
    id: 'r6',
    title: 'Timeline export to Lottie',
    status: 'planned',
    quarter: 'Q3 2026',
    votes: 733,
    note: 'Requested most often by marketing teams.',
  },
]

const ROADMAP_STATUS: Record<
  string,
  { label: string; tone: 'neutral' | 'info' | 'accent' | 'warning' | 'success' }
> = {
  exploring: { label: 'Exploring', tone: 'neutral' },
  planned: { label: 'Planned', tone: 'info' },
  'in-progress': { label: 'In progress', tone: 'accent' },
  beta: { label: 'Beta', tone: 'warning' },
  shipped: { label: 'Shipped', tone: 'success' },
}

function Content2RoadmapPage() {
  const [status, setStatus] = useState<'all' | 'planned' | 'in-flight' | 'shipped'>('all')
  const [voted, setVoted] = useState<string[]>(['r2'])

  const visible = ROADMAP.filter((item) => {
    if (status === 'all') return true
    if (status === 'in-flight') return item.status === 'in-progress' || item.status === 'beta'
    return item.status === status
  })

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <AltKicker>Public roadmap</AltKicker>
            <CardTitle className="text-[15px]">What we are working on</CardTitle>
            <AltMeta>Updated fortnightly · last reviewed 10 March 2026</AltMeta>
          </div>
          <Button size="xs" variant="ghost">
            <Mail className="size-3.5" />
            Subscribe
          </Button>
        </div>
        <Segmented
          size="sm"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'Everything' },
            { value: 'planned', label: 'Planned' },
            { value: 'in-flight', label: 'In flight' },
            { value: 'shipped', label: 'Shipped' },
          ]}
        />
      </CardHeader>

      <CardContent className="p-4 pt-0">
        {visible.length === 0 ? (
          <p className="px-1 py-6 text-center text-[12px] text-subtle">
            Nothing in this bucket yet. That is usually good news.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {visible.map((item) => {
              const meta = ROADMAP_STATUS[item.status]
              const hasVoted = voted.includes(item.id)
              return (
                <article
                  key={item.id}
                  className="flex flex-col rounded-md border border-line bg-surface p-3 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-line-strong"
                >
                  <div className="mb-1.5 flex items-center gap-2">
                    <Badge tone={meta.tone} size="sm">
                      {meta.label}
                    </Badge>
                    <span className="font-mono text-[10px] text-subtle">{item.quarter}</span>
                  </div>
                  <h4 className="text-[12.5px] leading-snug font-medium text-balance text-fg">{item.title}</h4>
                  <p className="mt-1 flex-1 text-[11px] leading-relaxed text-subtle">{item.note}</p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] text-muted">{item.votes} votes</span>
                    <button
                      type="button"
                      onClick={() =>
                        setVoted((prev) =>
                          prev.includes(item.id)
                            ? prev.filter((id) => id !== item.id)
                            : [...prev, item.id],
                        )
                      }
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1 rounded-pill border px-2 py-0.5 text-[10.5px] transition-colors',
                        hasVoted
                          ? 'border-transparent bg-primary-soft text-primary'
                          : 'border-line bg-surface-2 text-muted hover:text-fg',
                      )}
                    >
                      {hasVoted ? <Check className="size-3" /> : <ArrowUpRight className="size-3" />}
                      {hasVoted ? 'Voted' : 'Vote'}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const METRIC_TREND = [
  { label: 'Q3 25', value: 41 },
  { label: 'Q4 25', value: 58 },
  { label: 'Q1 26', value: 76 },
  { label: 'Q2 26', value: 94 },
]

const CASE_METRICS = {
  time: { value: '−62%', label: 'Operator onboarding time', detail: 'From 11 days down to 4.2 days' },
  errors: { value: '−83%', label: 'Dispatch errors per shift', detail: '340 down to 58 per thousand dispatches' },
  adoption: { value: '94%', label: 'Weekly active operators', detail: 'Up from 57% after the redesign' },
}

function Content2CaseStudyMetrics() {
  const [metric, setMetric] = useState<'time' | 'errors' | 'adoption'>('time')
  const active = CASE_METRICS[metric]

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <AltKicker>Case study · Kestrel Logistics</AltKicker>
        <CardTitle className="font-display text-[16px] leading-tight font-semibold text-balance">
          How a dispatch console earned back eleven days per operator
        </CardTitle>
        <AltMeta>Interviews with 22 dispatchers · fourteen weeks of measurement</AltMeta>
      </CardHeader>

      <CardContent className="space-y-4 p-4 pt-0">
        <div className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-md border border-line bg-surface-2/40">
          {(Object.keys(CASE_METRICS) as ('time' | 'errors' | 'adoption')[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setMetric(key)}
              className={cn(
                'cursor-pointer px-2 py-3 text-left transition-colors',
                metric === key ? 'bg-primary-soft/60' : 'hover:bg-surface-2',
              )}
            >
              <span
                className={cn(
                  'block font-display text-[18px] leading-none font-semibold',
                  metric === key ? 'text-primary' : 'text-fg',
                )}
              >
                {CASE_METRICS[key].value}
              </span>
              <span className="mt-1 block text-[10px] leading-tight text-subtle">
                {CASE_METRICS[key].label}
              </span>
            </button>
          ))}
        </div>

        <div>
          <p className="mb-2 text-[12.5px] font-medium text-fg">{active.label}</p>
          <div className="flex h-20 items-end gap-2">
            {METRIC_TREND.map((point, index) => (
              <div key={point.label} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex h-14 w-full items-end">
                  <div
                    className={cn(
                      'w-full rounded-t-sm transition-[height,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
                      index === METRIC_TREND.length - 1 ? 'bg-primary' : 'bg-line-strong',
                    )}
                    style={{ height: `${point.value}%` }}
                  />
                </div>
                <span className="font-mono text-[9.5px] text-subtle">{point.label}</span>
              </div>
            ))}
          </div>
          <AltMeta className="mt-2">{active.detail}</AltMeta>
        </div>

        <Separator label="The approach" />

        <p className="text-[12.5px] leading-[1.65] text-muted">
          Kestrel runs 4,000 dispatchers across eleven depots. The old console had grown a toolbar of
          thirty-one controls over nine years, none of which matched how a shift actually begins. We
          shadowed three shifts in Rotterdam, then rebuilt the first fifteen minutes of a shift as a
          single columnar queue.
        </p>

        <blockquote className="border-l-2 border-accent pl-3">
          <p className="text-[12.5px] leading-relaxed text-fg italic">
            “I stopped needing the printed run sheet. That had never happened in nineteen years.”
          </p>
          <cite className="mt-1 block font-mono text-[10px] tracking-wide text-subtle not-italic uppercase">
            Dispatcher, depot 4 · interviewed 21 January 2026
          </cite>
        </blockquote>

        <div className="flex flex-wrap gap-1.5">
          {['Fixed column grid', 'Row identity keys', 'Stagger capped at eight', 'One filter bar', 'Undo everywhere'].map(
            (item) => (
              <Badge key={item} tone="neutral" size="sm">
                {item}
              </Badge>
            ),
          )}
        </div>
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <AltMeta>Study conducted by Fieldnote Research</AltMeta>
        <Button size="xs" variant="outline">
          Read the full case
          <ArrowRight className="size-3.5" />
        </Button>
      </CardFooter>
    </Card>
  )
}

const CHAPTERS = [
  'Why perceived speed is not measured speed',
  'A field guide to skeleton shapes',
  'The 200ms budget and who owns it',
  'Motion that survives a slow connection',
  'Budgets, trade-offs and saying no',
]

function Content2WhitepaperGate() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [pending, setPending] = useState(false)
  const [unlocked, setUnlocked] = useState(false)
  const [preview, setPreview] = useState(false)

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
  const canSubmit = name.trim().length > 1 && emailOk

  useEffect(() => {
    if (!pending) return
    const timer = window.setTimeout(() => {
      setPending(false)
      setUnlocked(true)
    }, 1100)
    return () => window.clearTimeout(timer)
  }, [pending])

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <AltKicker>Whitepaper · 38 pages</AltKicker>
          <CardTitle className="font-display text-[16px] leading-tight font-semibold text-balance">
            The 2026 state of perceived performance
          </CardTitle>
          <AltMeta>Atlas research · field data from 41 teams</AltMeta>
        </div>
        <Button size="xs" variant="outline" onClick={() => setPreview(true)}>
          <FileText className="size-3.5" />
          Sample pages
        </Button>
      </CardHeader>

      <CardContent className="space-y-3.5 p-4 pt-0">
        <ol className="space-y-1.5">
          {CHAPTERS.map((chapter, index) => (
            <li key={chapter} className="flex items-start gap-2.5">
              <span className="mt-0.5 font-mono text-[10.5px] text-subtle">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="text-[12.5px] leading-snug text-muted">{chapter}</span>
              <Lock className="ml-auto size-3 shrink-0 text-subtle" />
            </li>
          ))}
        </ol>

        {unlocked ? (
          <div className="rounded-md border border-success/30 bg-success/10 p-3">
            <div className="flex items-center gap-2">
              <CircleCheck className="size-4 shrink-0 text-success" />
              <p className="text-[12.5px] font-medium text-fg">Your copy is ready</p>
            </div>
            <p className="mt-1 text-[11.5px] text-muted">
              We also emailed a link to <span className="font-medium text-fg">{email}</span>. The file is
              6.4 MB, PDF, no tracking.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button size="xs">
                <Download className="size-3.5" />
                perceived-performance-2026.pdf
              </Button>
              <Button size="xs" variant="ghost">
                <Mic className="size-3.5" />
                Listen instead
              </Button>
            </div>
          </div>
        ) : (
          <form
            className="space-y-2.5 rounded-md border border-line bg-surface-2/50 p-3"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              if (canSubmit) setPending(true)
            }}
          >
            <p className="text-[12.5px] font-medium text-fg">Get the full whitepaper</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Full name" htmlFor="c2-wp-name">
                <Input
                  id="c2-wp-name"
                  value={name}
                  placeholder="Mira Chen"
                  className="h-8 text-[12px]"
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              <Field label="Work email" htmlFor="c2-wp-email">
                <Input
                  id="c2-wp-email"
                  type="email"
                  value={email}
                  placeholder="you@atlas.design"
                  className="h-8 text-[12px]"
                  aria-invalid={email.length > 0 && !emailOk}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
            </div>
            <Field
              label="Organisation"
              htmlFor="c2-wp-company"
              hint="Optional — it helps us send the right edition."
            >
              <Input
                id="c2-wp-company"
                value={company}
                placeholder="Kestrel Logistics"
                className="h-8 text-[12px]"
                onChange={(event) => setCompany(event.target.value)}
              />
            </Field>
            <Button type="submit" size="sm" block loading={pending} disabled={!canSubmit}>
              {pending ? null : <Send className="size-4" />}
              Unlock the PDF
            </Button>
            <p className="text-center text-[10.5px] text-subtle">
              One email, no list, and an unsubscribe link on every copy.
            </p>
          </form>
        )}
      </CardContent>

      <Dialog open={preview} onOpenChange={setPreview} modal={false}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">Sample pages</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <AltPoster tone={6} className="h-32 rounded-md">
              <div className="text-center">
                <p className="font-mono text-[10px] tracking-[0.25em] text-fg/60 uppercase">
                  The 2026 state of
                </p>
                <p className="font-display text-[22px] leading-tight font-semibold text-fg">
                  Perceived
                  <br />
                  performance
                </p>
              </div>
            </AltPoster>
            <div className="rounded-sm border border-line bg-bg-alt p-3">
              <p className="text-[12px] leading-[1.6] text-muted">
                <span className="float-left mr-1.5 font-display text-[20px] leading-[0.8] font-semibold text-primary">
                  F
                </span>
                or the eleven teams that led this study, the most surprising finding was not that
                perceived speed lagged measured speed. It was that the gap widened fastest on the
                interactions people performed most often, and shrank on the ones they performed rarely.
              </p>
            </div>
            <AltMeta>Four sample pages of thirty-eight · the rest arrives by email</AltMeta>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

const VIDEOS = [
  { id: 'v1', title: 'Setting a type scale', minutes: 8, plays: 18400, tone: 0, progress: 62, level: 'Beginner' },
  { id: 'v2', title: 'Progressive disclosure', minutes: 11, plays: 9210, tone: 1, progress: 0, level: 'Intermediate' },
  { id: 'v3', title: 'Motion that explains', minutes: 14, plays: 24700, tone: 2, progress: 0, level: 'Intermediate' },
  { id: 'v4', title: 'Designing for one-handed use', minutes: 6, plays: 15300, tone: 3, progress: 0, level: 'Beginner' },
  { id: 'v5', title: 'Colour tokens end to end', minutes: 17, plays: 6120, tone: 4, progress: 0, level: 'Advanced' },
  { id: 'v6', title: 'Writing an empty state', minutes: 9, plays: 33600, tone: 5, progress: 0, level: 'Beginner' },
]

function Content2VideoLibrary() {
  const [level, setLevel] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all')
  const [sort, setSort] = useState<'popular' | 'shortest'>('popular')
  const [openId, setOpenId] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)

  const visible = useMemo(() => {
    const filtered = VIDEOS.filter((video) => level === 'all' || video.level.toLowerCase() === level)
    return [...filtered].sort((a, b) => (sort === 'popular' ? b.plays - a.plays : a.minutes - b.minutes))
  }, [level, sort])

  const openVideo = VIDEOS.find((video) => video.id === openId) ?? null
  const totalSeconds = (openVideo?.minutes ?? 0) * 60

  useEffect(() => {
    if (!playing || openVideo === null) return
    const timer = window.setInterval(() => {
      setPosition((value) => {
        if (value + 4 >= totalSeconds) {
          setPlaying(false)
          return totalSeconds
        }
        return value + 4
      })
    }, 200)
    return () => window.clearInterval(timer)
  }, [playing, openVideo, totalSeconds])

  const format = (seconds: number): string => {
    const safe = Math.max(0, Math.round(seconds))
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <AltKicker>Library · 34 films</AltKicker>
            <CardTitle className="text-[15px]">Short lessons, no filler</CardTitle>
            <AltMeta>Average length ten minutes · captions in English and German</AltMeta>
          </div>
          <Badge tone="neutral" size="sm">
            {visible.length} shown
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            size="sm"
            value={level}
            onChange={setLevel}
            options={[
              { value: 'all', label: 'All levels' },
              { value: 'beginner', label: 'Beginner' },
              { value: 'intermediate', label: 'Intermediate' },
              { value: 'advanced', label: 'Advanced' },
            ]}
          />
          <Select
            size="sm"
            value={sort}
            onValueChange={(value) => setSort(value === 'shortest' ? 'shortest' : 'popular')}
            className="h-7 w-32 text-[11px]"
            options={[
              { value: 'popular', label: 'Most watched' },
              { value: 'shortest', label: 'Shortest first' },
            ]}
          />
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0">
        <div className="grid gap-2 sm:grid-cols-2">
          {visible.map((video) => (
            <button
              key={video.id}
              type="button"
              onClick={() => {
                setOpenId(video.id)
                setPosition(0)
                setPlaying(false)
              }}
              className="group cursor-pointer overflow-hidden rounded-md border border-line bg-surface text-left transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-sm"
            >
              <AltPoster tone={video.tone} className="h-16">
                <span className="flex size-8 items-center justify-center rounded-full bg-bg/70 text-fg backdrop-blur-sm transition-transform duration-200 group-hover:scale-110">
                  <Play className="ml-0.5 size-4" />
                </span>
                <span className="absolute right-1.5 bottom-1.5 rounded-pill bg-bg/80 px-1.5 py-0.5 font-mono text-[9.5px] text-fg">
                  {video.minutes}:00
                </span>
                {video.progress > 0 ? (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-bg/40">
                    <span className="block h-full bg-primary" style={{ width: `${video.progress}%` }} />
                  </span>
                ) : null}
              </AltPoster>
              <span className="block p-2.5">
                <span className="block text-[12.5px] leading-snug font-medium text-fg">{video.title}</span>
                <span className="mt-1 flex items-center gap-2 text-[10.5px] text-subtle">
                  <Badge tone="neutral" size="sm">
                    {video.level}
                  </Badge>
                  {(video.plays / 1000).toFixed(1)}k plays
                </span>
              </span>
            </button>
          ))}
        </div>
      </CardContent>

      <Sheet
        open={openVideo !== null}
        onOpenChange={(next) => {
          if (!next) {
            setOpenId(null)
            setPlaying(false)
          }
        }}
        modal={false}
      >
        <SheetContent side="bottom" className="max-h-[85%]">
          <SheetTitle className="font-display text-[15px] font-semibold">
            {openVideo ? openVideo.title : ''}
          </SheetTitle>
          <SheetBody className="space-y-3">
            {openVideo ? (
              <>
                <AltPoster tone={openVideo.tone} className="h-28 rounded-md">
                  <span className="flex size-11 items-center justify-center rounded-full bg-bg/75 text-fg">
                    {playing ? <Pause className="size-5" /> : <Play className="ml-0.5 size-5" />}
                  </span>
                </AltPoster>
                <div className="space-y-1.5">
                  <Progress value={(position / totalSeconds) * 100} className="h-1.5" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] text-subtle">
                      {format(position)} / {format(totalSeconds)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={playing ? 'Pause preview' : 'Play preview'}
                        onClick={() => setPlaying((value) => !value)}
                      >
                        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
                      </Button>
                      <Button size="xs" variant="ghost" onClick={() => setPosition(totalSeconds)}>
                        Skip to end
                      </Button>
                    </div>
                  </div>
                </div>
                <p className="text-[12.5px] leading-[1.6] text-muted">
                  This lesson covers the mechanical side of a scale: how many steps, what each one is for,
                  and how to stop the largest step leaking into body copy.
                </p>
              </>
            ) : null}
          </SheetBody>
        </SheetContent>
      </Sheet>
    </Card>
  )
}

const PODCAST_BARS = [42, 68, 35, 90, 54, 76, 30, 88, 61, 47, 82, 38, 66, 94, 52, 71, 44, 80, 58, 36]

const PODCAST_PLATFORMS = [
  { id: 'apple', label: 'Apple Podcasts' },
  { id: 'spotify', label: 'Spotify' },
  { id: 'overcast', label: 'Overcast' },
  { id: 'rss', label: 'RSS' },
]

function Content2PodcastSubscribeBar() {
  const { copied, copy } = useCopy()
  const [platform, setPlatform] = useState('apple')
  const [playing, setPlaying] = useState(false)

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="flex items-start gap-3">
          <AltPoster tone={7} className="size-16 shrink-0 rounded-md">
            <span className="px-1 text-center font-display text-[10px] leading-tight font-semibold tracking-[0.1em] text-fg uppercase">
              The
              <br />
              Latency
            </span>
          </AltPoster>
          <div className="min-w-0 flex-1 space-y-1">
            <AltKicker>Podcast · Weekly</AltKicker>
            <CardTitle className="text-[15px]">Conversations about slow software</CardTitle>
            <AltMeta>34 episodes · hosted by Priya Raman</AltMeta>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-0">
        <div className="flex items-center gap-2">
          <Button
            size="icon-sm"
            variant="secondary"
            aria-label={playing ? 'Pause latest episode' : 'Play latest episode'}
            onClick={() => setPlaying((value) => !value)}
          >
            {playing ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
          </Button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-medium text-fg">
              34 · The 99th percentile is the whole story
            </p>
            <p className="text-[10.5px] text-subtle">47 minutes · 12 March 2026</p>
          </div>
        </div>

        <AltWaveform bars={PODCAST_BARS} progress={playing ? 0.42 : 0.12} className="h-10" />

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PODCAST_PLATFORMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPlatform(item.id)}
              className={cn(
                'cursor-pointer rounded-md border px-2 py-2 text-[11px] transition-colors',
                platform === item.id
                  ? 'border-transparent bg-primary text-primary-fg'
                  : 'border-line bg-surface-2 text-muted hover:text-fg',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface-2/50 px-2.5 py-2">
          <span className="truncate font-mono text-[10.5px] text-subtle">
            feeds.atlas.design/latency.xml
          </span>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              void copy('https://feeds.atlas.design/latency.xml')
            }}
          >
            {copied ? <Check className="size-3.5" /> : <Rss className="size-3.5" />}
            {copied ? 'Copied' : 'Copy feed'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

interface Lesson {
  id: string
  title: string
  minutes: number
  kind: 'video' | 'reading' | 'exercise'
}

interface Module {
  id: string
  title: string
  locked: boolean
  release: string
  lessons: Lesson[]
}

const CURRICULUM: Module[] = [
  {
    id: 'm1',
    title: 'Seeing',
    locked: false,
    release: 'Available now',
    lessons: [
      { id: 'l1', title: 'Hierarchy without decoration', minutes: 12, kind: 'video' },
      { id: 'l2', title: 'Type scale worksheet', minutes: 25, kind: 'exercise' },
      { id: 'l3', title: 'Reading: the measure', minutes: 8, kind: 'reading' },
    ],
  },
  {
    id: 'm2',
    title: 'Structuring',
    locked: false,
    release: 'Available now',
    lessons: [
      { id: 'l4', title: 'Spacing systems that survive', minutes: 16, kind: 'video' },
      { id: 'l5', title: 'Refactor a real dashboard', minutes: 45, kind: 'exercise' },
      { id: 'l6', title: 'Reading: layout projection', minutes: 11, kind: 'reading' },
      { id: 'l7', title: 'Density with restraint', minutes: 14, kind: 'video' },
    ],
  },
  {
    id: 'm3',
    title: 'Moving',
    locked: false,
    release: 'Available now',
    lessons: [
      { id: 'l8', title: 'Easing, springs and intent', minutes: 19, kind: 'video' },
      { id: 'l9', title: 'Reduced motion, honestly', minutes: 9, kind: 'reading' },
    ],
  },
  {
    id: 'm4',
    title: 'Shipping',
    locked: true,
    release: 'Opens 22 April with cohort 11',
    lessons: [
      { id: 'l10', title: 'Handoff as intent, not spec', minutes: 21, kind: 'video' },
      { id: 'l11', title: 'Capstone critique', minutes: 60, kind: 'exercise' },
    ],
  },
]

function Content2CourseCurriculum() {
  const [done, setDone] = useState<string[]>(['l1', 'l2', 'l3', 'l4'])
  const [open, setOpen] = useState<string[]>(['m1', 'm2'])

  const totalLessons = CURRICULUM.reduce((total, module) => total + module.lessons.length, 0)
  const percent = (done.length / totalLessons) * 100
  const remainingMinutes = CURRICULUM.reduce(
    (total, module) =>
      total +
      module.lessons
        .filter((lesson) => !done.includes(lesson.id))
        .reduce((sum, lesson) => sum + lesson.minutes, 0),
    0,
  )

  const toggle = (id: string): void => {
    setDone((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3 p-4 pb-3">
        <div className="space-y-1">
          <AltKicker>Certificate · Six weeks</AltKicker>
          <CardTitle className="text-[15px]">Interface Systems, cohort 12</CardTitle>
          <AltMeta>
            Enrols 1 April · {totalLessons} lessons · {remainingMinutes} min remaining
          </AltMeta>
        </div>
        <div className="rounded-md border border-line bg-surface-2/50 p-2.5">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted">Overall progress</span>
            <span className="font-mono text-[11px] text-fg">{Math.round(percent)}%</span>
          </div>
          <Progress value={percent} tone={percent === 100 ? 'success' : 'primary'} />
        </div>
      </CardHeader>

      <CardContent className="space-y-2 p-4 pt-0">
        {CURRICULUM.map((module) => {
          const isOpen = open.includes(module.id) && !module.locked
          const moduleDone = module.lessons.filter((lesson) => done.includes(lesson.id)).length
          const complete = moduleDone === module.lessons.length
          return (
            <div
              key={module.id}
              className={cn(
                'rounded-md border transition-colors',
                module.locked ? 'border-dashed border-line bg-surface-2/30' : 'border-line bg-surface',
              )}
            >
              <button
                type="button"
                disabled={module.locked}
                onClick={() =>
                  setOpen((prev) =>
                    prev.includes(module.id)
                      ? prev.filter((id) => id !== module.id)
                      : [...prev, module.id],
                  )
                }
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left',
                  module.locked ? 'cursor-not-allowed' : 'cursor-pointer',
                )}
              >
                <span
                  className={cn(
                    'flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px]',
                    complete ? 'bg-success/15 text-success' : 'bg-surface-2 text-subtle',
                  )}
                >
                  {complete ? (
                    <Check className="size-3" />
                  ) : module.locked ? (
                    <Lock className="size-3" />
                  ) : (
                    module.id.slice(1)
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-medium text-fg">
                    {module.title}
                    <span className="ml-1.5 font-mono text-[10px] text-subtle">
                      {moduleDone}/{module.lessons.length}
                    </span>
                  </span>
                  <span className="block text-[10.5px] text-subtle">
                    {module.lessons.length} lessons ·{' '}
                    {module.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0)} min ·{' '}
                    {module.release}
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    'size-3.5 shrink-0 text-subtle transition-transform duration-200',
                    isOpen ? '' : '-rotate-90',
                  )}
                />
              </button>

              <div
                className={cn(
                  'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                )}
              >
                <div className="overflow-hidden">
                  <ul className="space-y-0.5 px-2.5 pb-2">
                    {module.lessons.map((lesson) => {
                      const isDone = done.includes(lesson.id)
                      return (
                        <li key={lesson.id}>
                          <button
                            type="button"
                            disabled={module.locked}
                            onClick={() => toggle(lesson.id)}
                            className={cn(
                              'flex w-full items-center gap-2 rounded-sm px-1.5 py-1.5 text-left transition-colors',
                              module.locked ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-surface-2',
                            )}
                          >
                            <span
                              className={cn(
                                'flex size-4 shrink-0 items-center justify-center rounded-xs border',
                                isDone
                                  ? 'border-success bg-success/15 text-success'
                                  : 'border-line-strong text-transparent',
                              )}
                            >
                              <Check className="size-2.5" />
                            </span>
                            <span
                              className={cn(
                                'min-w-0 flex-1 truncate text-[11.5px]',
                                isDone
                                  ? 'text-subtle line-through decoration-line-strong'
                                  : 'text-muted',
                              )}
                            >
                              {lesson.title}
                            </span>
                            <span className="flex items-center gap-1 font-mono text-[9.5px] text-subtle">
                              {lesson.kind === 'video' ? (
                                <Video className="size-3" />
                              ) : lesson.kind === 'reading' ? (
                                <BookOpen className="size-3" />
                              ) : (
                                <ListOrdered className="size-3" />
                              )}
                              {lesson.minutes}m
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>
            </div>
          )
        })}
      </CardContent>

      <CardFooter className="justify-between p-4 pt-3">
        <AltMeta>
          Certificate issued at 100% · {done.length} of {totalLessons} complete
        </AltMeta>
        <Button size="xs" variant="secondary" disabled={percent >= 100}>
          <Timer className="size-3.5" />
          Resume
        </Button>
      </CardFooter>
    </Card>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'content2-longform-reader',
    name: { zh: '长文阅读器', en: 'Long-form Reader' },
    description: {
      zh: '滚动容器上计算进度并高亮当前章节，顶部细条与侧栏目录共享同一状态',
      en: 'Progress computed on the scroll container highlights the current section in a top rule and sidebar TOC',
    },
    category: 'content',
    tags: ['longform', 'toc', 'progress'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2LongformReader,
  },
  {
    id: 'content2-feature-spread',
    name: { zh: '杂志特写跨页', en: 'Magazine Feature Spread' },
    description: {
      zh: '首字下沉、跨栏正文与边注栏可在双栏与单栏两种测量宽度间切换',
      en: 'A drop cap, column body and marginalia rail that toggles between spread and single measure',
    },
    category: 'content',
    tags: ['editorial', 'typography', 'columns'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2FeatureSpread,
  },
  {
    id: 'content2-interview-transcript',
    name: { zh: '访谈逐字稿', en: 'Interview Transcript' },
    description: {
      zh: '按主持人或嘉宾筛选发言段落，时间码与角色标签共用一份转录数据',
      en: 'Filter turns by host or guest, with timecodes and role labels reading from one transcript source',
    },
    category: 'content',
    tags: ['transcript', 'filter', 'media'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2InterviewTranscript,
  },
  {
    id: 'content2-glossary-anchors',
    name: { zh: '术语表与锚点', en: 'Glossary with Anchor Links' },
    description: {
      zh: '字母索引与全文搜索共同过滤词条，展开后可复制到当前词条的深链',
      en: 'A letter rail and a search field filter the same terms, each copyable as a deep link once expanded',
    },
    category: 'content',
    tags: ['glossary', 'search', 'anchor'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2GlossaryAnchors,
  },
  {
    id: 'content2-series-index',
    name: { zh: '系列文章索引', en: 'Series Index with Reading Order' },
    description: {
      zh: '勾选分集重算整条阅读进度，并自动定位下一集与尚未解锁的分集',
      en: 'Ticking parts recomputes series progress and resolves both the next unlockable part and the locked ones',
    },
    category: 'content',
    tags: ['series', 'progress', 'ordering'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2SeriesIndex,
  },
  {
    id: 'content2-newsletter-issue',
    name: { zh: '邮件通讯一期', en: 'Newsletter Issue' },
    description: {
      zh: '刊头、主编寄语、篇目清单与订阅表单构成一整期，订阅状态由本地校验驱动',
      en: 'Masthead, editor letter, story list and a locally validated subscribe form make up one issue',
    },
    category: 'content',
    tags: ['newsletter', 'subscribe', 'issue'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2NewsletterIssue,
  },
  {
    id: 'content2-event-agenda',
    name: { zh: '会议日程与分轨', en: 'Event Agenda with Tracks' },
    description: {
      zh: '按日期切换时间块、按分轨过滤，并把选中的场次加入个人日程',
      en: 'Time blocks switch by day, filter by track, and collect the chosen sessions into a personal schedule',
    },
    category: 'content',
    tags: ['agenda', 'schedule', 'tracks'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2EventAgenda,
  },
  {
    id: 'content2-speaker-grid',
    name: { zh: '讲者网格', en: 'Conference Speaker Grid' },
    description: {
      zh: '讲者卡片按赛道过滤，点击后在非模态对话框里读摘要，并支持批量收藏',
      en: 'Speaker cards filter by track and open their abstract in a non-modal dialog, with bulk saving',
    },
    category: 'content',
    tags: ['speakers', 'grid', 'dialog'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2SpeakerGrid,
  },
  {
    id: 'content2-press-kit',
    name: { zh: '媒体资料包', en: 'Press Kit Downloads' },
    description: {
      zh: '授权类型决定哪些素材可下载，一键打包用本地进度条表示准备过程',
      en: 'The chosen licence decides which assets are downloadable, with a local progress bar for the bundle',
    },
    category: 'content',
    tags: ['press', 'downloads', 'assets'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2PressKit,
  },
  {
    id: 'content2-docs-sidebar',
    name: { zh: '文档侧栏导航', en: 'Documentation Sidebar' },
    description: {
      zh: '可折叠分组与过滤框共同驱动侧栏，选中页面在右侧渲染对应正文预览',
      en: 'Collapsible groups and a filter box drive the sidebar, with the selected page previewed alongside',
    },
    category: 'content',
    tags: ['docs', 'sidebar', 'navigation'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2DocsSidebar,
  },
  {
    id: 'content2-api-method-row',
    name: { zh: '接口方法行', en: 'API Method Row' },
    description: {
      zh: '可折叠参数表、三种语言示例与沙箱响应区共享同一个方法状态',
      en: 'A collapsible parameter table, three language samples and a sandbox response share one method state',
    },
    category: 'content',
    tags: ['api', 'reference', 'code'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2ApiMethodRow,
  },
  {
    id: 'content2-changelog-timeline',
    name: { zh: '更新日志时间线', en: 'Changelog Timeline' },
    description: {
      zh: '按版本分组的时间线配合条目类型复选框，版本内条目被滤空时显式说明',
      en: 'A version-grouped timeline with entry-type checkboxes that explains a version left with nothing shown',
    },
    category: 'content',
    tags: ['changelog', 'timeline', 'filter'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2ChangelogTimeline,
  },
  {
    id: 'content2-roadmap-page',
    name: { zh: '公开路线图', en: 'Public Roadmap' },
    description: {
      zh: '状态标签与季度分组排布卡片，投票按钮只记录本地选择而非真实提交',
      en: 'Status labels and quarters group the cards, with a vote button that records a local choice only',
    },
    category: 'content',
    tags: ['roadmap', 'status', 'voting'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2RoadmapPage,
  },
  {
    id: 'content2-case-study-metrics',
    name: { zh: '案例数据带', en: 'Case Study with Metrics Band' },
    description: {
      zh: '可点选的三格数据带切换下方趋势柱，采访原话与方法标签补足叙事',
      en: 'A three-cell metrics band switches the trend columns below, with a verbatim quote and method tags',
    },
    category: 'content',
    tags: ['case-study', 'metrics', 'editorial'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2CaseStudyMetrics,
  },
  {
    id: 'content2-whitepaper-gate',
    name: { zh: '白皮书下载页', en: 'Whitepaper Gated Download' },
    description: {
      zh: '目录可见而正文受表单保护，提交后由计时器解锁下载与邮件回执',
      en: 'The table of contents stays visible while a form gates the file, unlocking it on a timer after submit',
    },
    category: 'content',
    tags: ['whitepaper', 'gate', 'form'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2WhitepaperGate,
  },
  {
    id: 'content2-video-library',
    name: { zh: '视频库筛选', en: 'Video Library with Filters' },
    description: {
      zh: '级别筛选与两种排序作用于同一网格，底部抽屉内是计时器驱动的预览播放',
      en: 'Level filters and two sort orders act on one grid, with a timer-driven preview inside a bottom sheet',
    },
    category: 'content',
    tags: ['video', 'filters', 'sheet'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2VideoLibrary,
  },
  {
    id: 'content2-podcast-subscribe',
    name: { zh: '播客订阅条', en: 'Podcast Subscribe Bar' },
    description: {
      zh: '平台切换与 RSS 复制并置，波形条用一排纯色条表示播放进度',
      en: 'Platform switching sits beside an RSS copy action, with the waveform drawn as a row of plain bars',
    },
    category: 'content',
    tags: ['podcast', 'subscribe', 'waveform'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2PodcastSubscribeBar,
  },
  {
    id: 'content2-course-curriculum',
    name: { zh: '课程大纲与进度', en: 'Course Curriculum with Progress' },
    description: {
      zh: '勾选课时即时重算模块与整体进度，未解锁模块只读显示开放时间',
      en: 'Ticking lessons recomputes module and overall progress, with locked modules showing their release date',
    },
    category: 'content',
    tags: ['course', 'curriculum', 'progress'],
    engines: ['css', 'radix'],
    deps: [],
    demo: Content2CourseCurriculum,
  },
]

export default entries