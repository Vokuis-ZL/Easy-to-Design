import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  AtSign,
  Bookmark,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  CornerDownRight,
  Download,
  Expand,
  FileText,
  Flag,
  Gauge,
  Layers,
  Link,
  Mail,
  Maximize2,
  MessageSquare,
  Mic,
  Palette,
  Pause,
  PenLine,
  Play,
  Plus,
  Printer,
  Quote,
  Repeat,
  Rss,
  Search,
  Send,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Tag,
  ThumbsUp,
  Type,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import { useCopy, useInterval, useReducedMotion } from '@/lib/hooks'
import {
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
  Switch,
  Toggle,
} from '@/components/ui/primitives'
import { Field, Input, Rating, Select, Slider, Textarea } from '@/components/ui/inputs'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/overlays'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  EmptyState,
  ScrollArea,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/data'

function contentClock(seconds: number, withHours = false): string {
  const safe = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (withHours) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${minutes}:${String(secs).padStart(2, '0')}`
}

const CONTENT_TONES = [
  'from-primary/35 via-surface-2 to-accent/25',
  'from-accent/30 via-surface-2 to-primary/30',
  'from-warning/25 via-surface-2 to-primary/30',
  'from-danger/25 via-surface-2 to-accent/30',
  'from-success/25 via-surface-2 to-info/30',
  'from-primary/30 via-bg-alt to-accent/35',
  'from-info/30 via-surface-2 to-primary/25',
  'from-warning/30 via-bg-alt to-danger/25',
]

function ContentCover({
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
        'relative isolate overflow-hidden bg-gradient-to-br',
        CONTENT_TONES[tone % CONTENT_TONES.length],
        className,
      )}
    >
      <span aria-hidden className="atlas-dots-bg absolute inset-0 opacity-70" />
      <span
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,color-mix(in_oklab,var(--atlas-fg)_8%,transparent)_50%,transparent_65%)]"
      />
      {children}
    </div>
  )
}

function ContentBlogPost() {
  const bodyRef = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const [saved, setSaved] = useState(false)
  const [shared, setShared] = useState(false)

  useEffect(() => {
    const node = bodyRef.current
    if (!node) return
    const read = (): void => {
      const max = node.scrollHeight - node.clientHeight
      setProgress(max <= 0 ? 0 : Math.min(100, Math.round((node.scrollTop / max) * 100)))
    }
    read()
    node.addEventListener('scroll', read, { passive: true })
    return () => node.removeEventListener('scroll', read)
  }, [])

  return (
    <Card className="w-full">
      <ContentCover tone={0} className="h-32">
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
          <Badge tone="solid" size="sm">
            Media
          </Badge>
          <span className="font-mono text-[10px] text-muted">fig. 01</span>
        </div>
      </ContentCover>

      <div className="sticky top-0 z-10 h-0.5 bg-surface-2">
        <div
          className="h-full bg-primary transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2">
          <Avatar fallback="HV" size={26} />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-fg">Hanne Voss</p>
            <p className="text-[11px] text-subtle">Mar 17, 2026 · 9 min read</p>
          </div>
          <Badge tone="neutral" size="sm" className="ml-auto">
            {progress}% read
          </Badge>
        </div>

        <h2 className="font-display text-xl leading-[1.15] font-semibold tracking-tight text-balance text-fg">
          The proxy pipeline is a product, not a feature
        </h2>

        <Progress value={progress} tone="primary" className="h-1" />

        <div ref={bodyRef} className="max-h-44 space-y-3 overflow-y-auto pr-1">
          <p className="text-sm leading-relaxed text-muted">
            Every editor I have worked with treats proxies as plumbing: a checkbox in a preferences
            pane, a percentage in the corner, and a vague sense that something is happening on a disk
            somewhere. That framing is why proxy work keeps going wrong.
          </p>
          <p className="text-sm leading-relaxed text-muted">
            A proxy is a deliverable with a consumer. It has a resolution, a codec, a deadline and a
            person waiting on it. Once you write that down, the whole design changes: you start
            budgeting disk the way you budget RAM, and eviction stops being an emergency.
          </p>
          <p className="text-sm leading-relaxed text-muted">
            We rebuilt ours around three stages — inspect, transcode, publish — and gave each stage its
            own queue depth. The queues are visible, they are honest, and they never block a timeline.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['Media', 'Performance', 'Workflow'].map((tag) => (
            <Badge key={tag} tone="neutral" size="sm">
              {tag}
            </Badge>
          ))}
        </div>
      </div>

      <CardFooter className="justify-between">
        <div className="flex items-center gap-1.5">
          <Toggle pressed={saved} onPressedChange={setSaved} aria-label="Save for later">
            <Bookmark className="size-3.5" aria-hidden />
          </Toggle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShared(true)}
            aria-label="Copy a shareable link"
          >
            {shared ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
            {shared ? 'Copied' : 'Share'}
          </Button>
        </div>
        <Button size="sm">Continue reading</Button>
      </CardFooter>
    </Card>
  )
}

const CONTENT_SECTIONS = [
  {
    id: 'why',
    heading: 'Why proxies still matter in 2026',
    body: 'Local-first editing did not kill proxies. It moved the bottleneck. The constraint is no longer bandwidth, it is decode cost: two people scrubbing a 6K timeline on the same laptop will fight over the same eight cores.',
    note: 'Decode is the new bandwidth.',
  },
  {
    id: 'pipeline',
    heading: 'The three-stage pipeline',
    body: 'Inspect copies the original and builds a still. Transcode writes a half-resolution mezzanine. Publish writes a segmented HLS ladder and updates the manifest. Each stage has its own concurrency limit and its own retry policy.',
    note: 'Never block a timeline on a queue.',
  },
  {
    id: 'eviction',
    heading: 'Cache eviction that respects your budget',
    body: 'We keep a running ledger of what each project has cost us, and evict least-recently-read media until we are back under budget. If a project goes over, we say so before we delete anything.',
    note: 'Tell the user before you delete.',
  },
  {
    id: 'queue',
    heading: 'Reading the queue without guessing',
    body: 'Each stage shows depth, mean wait and the job that is blocking the most work. A red stage is not an outage; it is a stage whose workers are saturated at a limit you chose.',
    note: 'A red stage is a limit, not a fault.',
  },
  {
    id: 'measured',
    heading: 'What we measured on a 40-minute interview',
    body: 'Scrub latency fell from 380ms to 41ms at p50, and the cache settled at 62GB for the whole project. The single biggest win was publishing a half-resolution mezzanine instead of relying on the still alone.',
    note: '380ms to 41ms at p50.',
  },
]

function ContentArticleToc() {
  const [active, setActive] = useState('why')

  return (
    <div className="w-full">
      <div className="grid gap-5 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <Card className="h-max">
          <CardHeader className="gap-2 pb-3">
            <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">On this page</p>
            <Progress value={38} tone="accent" className="h-1" />
            <p className="text-[11px] text-subtle">3 min of 9 remaining</p>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <ScrollArea className="h-56">
              <nav className="flex flex-col pr-3 pl-4">
                {CONTENT_SECTIONS.map((section) => {
                  const current = active === section.id
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setActive(section.id)}
                      className={cn(
                        'cursor-pointer border-l-2 py-2 pl-3 text-left text-[13px] leading-snug transition-colors',
                        current
                          ? 'border-primary font-medium text-fg'
                          : 'border-line text-muted hover:border-line-strong hover:text-fg',
                      )}
                    >
                      {section.heading}
                    </button>
                  )
                })}
              </nav>
            </ScrollArea>
          </CardContent>
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary" size="sm">
              <PenLine className="size-3" aria-hidden />
              Essay
            </Badge>
            <span className="font-mono text-[11px] text-subtle">6 sections · 9 min</span>
          </div>
          <h2 className="font-display text-xl leading-[1.15] font-semibold tracking-tight text-balance text-fg">
            Notes on a responsive edit
          </h2>
          <div className="flex items-center gap-2">
            <Avatar fallback="DO" size={26} />
            <p className="text-xs text-muted">Devi Ramachandran · Mar 11, 2026</p>
          </div>
          <Separator />

          {CONTENT_SECTIONS.map((section) => (
            <section key={section.id} id={`content-${section.id}`} className="flex flex-col gap-2">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-fg">
                {section.heading}
                {active === section.id ? (
                  <Badge tone="accent" size="sm">
                    reading
                  </Badge>
                ) : null}
              </h3>
              <p className="text-sm leading-relaxed text-muted">{section.body}</p>
              <p className="flex items-center gap-1.5 font-mono text-[11px] text-subtle">
                <Kbd>note</Kbd>
                {section.note}
              </p>
            </section>
          ))}

          <div className="flex items-center gap-2 pt-1">
            <Button size="sm" variant="secondary">
              <Link className="size-4" aria-hidden />
              Copy deep link
            </Button>
            <span className="text-[11px] text-subtle">
              <Kbd>J</Kbd> <Kbd>K</Kbd> to jump
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

const CONTENT_TILES = [
  { title: 'Sodium vapour, Kowloon', credit: 'Wai Lam Ho', frame: '35mm · 1/60' },
  { title: 'Cold open, Pier 9', credit: 'Wai Lam Ho', frame: '16:9 · grade' },
  { title: 'Practical haze, stage B', credit: 'Ines Ferreira', frame: 'ARRI LogC4' },
  { title: 'Rooftop, blue hour', credit: 'Tobias Lindqvist', frame: '6K raw' },
  { title: 'Anamorphic flare test', credit: 'Ines Ferreira', frame: '2.39:1' },
  { title: 'Archive transfer, 1998', credit: 'Studio vault', frame: 'DV PAL' },
  { title: 'Night exterior, comp', credit: 'Yusuf Bayram', frame: '4 passes' },
  { title: 'Colour script, frame 12', credit: 'Petra Nováková', frame: 'still' },
]

function ContentGalleryLightbox() {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)

  const step = useCallback((delta: number): void => {
    setIndex((current) => (current + delta + CONTENT_TILES.length) % CONTENT_TILES.length)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'ArrowRight') step(1)
      if (event.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, step])

  const current = CONTENT_TILES[index]

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge tone="primary" size="sm">
            <Camera className="size-3" aria-hidden />
            Unit stills
          </Badge>
          <span className="font-mono text-[11px] text-subtle">{CONTENT_TILES.length} frames</span>
        </div>
        <span className="text-[11px] text-subtle">
          <Kbd>←</Kbd> <Kbd>→</Kbd> to page
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {CONTENT_TILES.map((tile, position) => (
          <button
            key={tile.title}
            type="button"
            onClick={() => {
              setIndex(position)
              setOpen(true)
            }}
            className="group relative aspect-4/3 cursor-pointer overflow-hidden rounded-md border border-line transition-transform duration-200 hover:-translate-y-0.5 hover:border-line-strong"
          >
            <ContentCover tone={position} className="size-full" />
            <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,var(--atlas-bg),transparent)] p-1.5 text-left">
              <span className="block truncate text-[10px] font-medium text-fg opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                {tile.title}
              </span>
            </span>
          </button>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen} modal={false}>
        <DialogContent size="xl" className="overflow-hidden p-0">
          <DialogHeader className="border-b border-line p-4 pb-3">
            <div className="flex items-center justify-between gap-3 pr-6">
              <DialogTitle className="truncate font-display text-base font-semibold text-fg">
                {current.title}
              </DialogTitle>
              <Badge tone="neutral" size="sm" className="shrink-0 tabular-nums">
                {String(index + 1).padStart(2, '0')} / {CONTENT_TILES.length}
              </Badge>
            </div>
          </DialogHeader>
          <DialogBody className="p-4">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.title}
                initial={{ opacity: 0, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                <ContentCover tone={index} className="aspect-16/9 w-full rounded-md" />
              </motion.div>
            </AnimatePresence>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Avatar fallback={current.credit.slice(0, 2).toUpperCase()} size={22} />
                <div>
                  <p className="text-xs text-fg">{current.credit}</p>
                  <p className="font-mono text-[10px] text-subtle">{current.frame}</p>
                </div>
              </div>
              <Button size="sm" variant="secondary">
                <Download className="size-4" aria-hidden />
                Original
              </Button>
            </div>
          </DialogBody>
          <DialogFooter className="justify-between border-t border-line p-3">
            <Button size="sm" variant="ghost" onClick={() => step(-1)}>
              <ChevronLeft className="size-4" aria-hidden />
              Previous
            </Button>
            <div className="flex items-center gap-1.5">
              {CONTENT_TILES.map((tile, position) => (
                <button
                  key={tile.title}
                  type="button"
                  onClick={() => setIndex(position)}
                  aria-label={`Frame ${position + 1}`}
                  className={cn(
                    'size-1.5 cursor-pointer rounded-full transition-colors',
                    position === index ? 'bg-primary' : 'bg-line-strong hover:bg-muted',
                  )}
                />
              ))}
            </div>
            <Button size="sm" variant="ghost" onClick={() => step(1)}>
              Next
              <ChevronRight className="size-4" aria-hidden />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const CONTENT_CHAPTERS = [
  { at: 0, label: 'Cold open' },
  { at: 72, label: 'The problem with stills' },
  { at: 228, label: 'Pipeline walkthrough' },
  { at: 500, label: 'Benchmarks on real footage' },
  { at: 665, label: 'Questions' },
]

const CONTENT_VIDEO_TOTAL = 767

type ContentQuality = 'Auto' | '1080p' | '720p' | '480p'

const CONTENT_QUALITIES: { value: ContentQuality; label: string }[] = [
  { value: 'Auto', label: 'Auto' },
  { value: '1080p', label: '1080p' },
  { value: '720p', label: '720p' },
  { value: '480p', label: '480p' },
]

function ContentVideoPlayer() {
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(252)
  const [muted, setMuted] = useState(false)
  const [captions, setCaptions] = useState(false)
  const [quality, setQuality] = useState<ContentQuality>('Auto')

  useInterval(
    () => setCurrent((value) => (value >= CONTENT_VIDEO_TOTAL ? 0 : value + 1)),
    playing ? 1000 : null,
  )

  const chapter =
    CONTENT_CHAPTERS.filter((item) => item.at <= current).at(-1) ?? CONTENT_CHAPTERS[0]

  return (
    <Card className="w-full overflow-hidden">
      <ContentCover tone={5} className="aspect-16/9 w-full">
        <div className="absolute inset-0 flex items-center justify-center">
          <Button
            size="icon-lg"
            variant="secondary"
            className="rounded-full shadow-lg"
            onClick={() => setPlaying((value) => !value)}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? (
              <Pause className="size-5" aria-hidden />
            ) : (
              <Play className="size-5 translate-x-px" aria-hidden />
            )}
          </Button>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-fg">Proxy wars, part two</p>
            <p className="truncate text-[10px] text-muted">with Hanne Voss · Signal Path</p>
          </div>
          <Badge tone="solid" size="sm" className="shrink-0">
            {quality}
          </Badge>
        </div>
      </ContentCover>

      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-1.5">
          <Slider
            value={[current]}
            min={0}
            max={CONTENT_VIDEO_TOTAL}
            step={1}
            onValueChange={(value) => setCurrent(value[0] ?? 0)}
            aria-label="Seek"
          />
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-subtle">
            <span className="text-fg">{contentClock(current, true)}</span>
            <span>{contentClock(CONTENT_VIDEO_TOTAL, true)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setPlaying((value) => !value)}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setCurrent((value) => Math.max(0, value - 10))}
            aria-label="Back ten seconds"
          >
            <SkipBack className="size-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setCurrent((value) => Math.min(CONTENT_VIDEO_TOTAL, value + 10))}
            aria-label="Forward ten seconds"
          >
            <SkipForward className="size-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setMuted((value) => !value)}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? (
              <VolumeX className="size-4" aria-hidden />
            ) : (
              <Volume2 className="size-4" aria-hidden />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setCaptions((value) => !value)}
            aria-label="Toggle captions"
            className={cn(captions && 'text-primary')}
          >
            <Type className="size-4" aria-hidden />
          </Button>
          <Select
            size="sm"
            className="ml-auto h-8 w-28 text-[13px]"
            options={CONTENT_QUALITIES}
            value={quality}
            onValueChange={(value) => setQuality(value as ContentQuality)}
          />
          <Button variant="ghost" size="icon-sm" aria-label="Fullscreen">
            <Maximize2 className="size-4" aria-hidden />
          </Button>
        </div>

        {captions ? (
          <p className="rounded-md border border-line bg-bg-alt p-2 text-center text-[11px] leading-relaxed text-muted">
            …and the reason the mezzanine is half-resolution is that a 6K still still costs a full
            decode per frame.
          </p>
        ) : null}

        <Separator label={`Chapters — ${chapter?.label ?? 'Cold open'}`} />
        <ScrollArea className="h-32">
          <ul className="flex flex-col pr-3">
            {CONTENT_CHAPTERS.map((item) => {
              const isActive = (chapter?.at ?? 0) === item.at
              return (
                <li key={item.at}>
                  <button
                    type="button"
                    onClick={() => setCurrent(item.at)}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-2.5 py-1.5 text-left text-[13px] transition-colors',
                      isActive ? 'font-medium text-fg' : 'text-muted hover:text-fg',
                    )}
                  >
                    <span className="w-11 shrink-0 font-mono text-[11px] tabular-nums text-subtle">
                      {contentClock(item.at)}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {isActive ? (
                      <Badge tone="primary" size="sm">
                        now
                      </Badge>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

function contentWaveform(count: number): number[] {
  const out: number[] = []
  for (let i = 0; i < count; i += 1) {
    const base =
      Math.sin(i * 0.42) * 0.5 + Math.sin(i * 0.13) * 0.35 + Math.sin(i * 1.71) * 0.15
    out.push(Math.max(7, Math.round(30 + Math.abs(base) * 20 + (i % 7) * 1.4)))
  }
  return out
}

const CONTENT_BARS = contentWaveform(65)
const CONTENT_WAVE_PATH = CONTENT_BARS.map((amp, index) => {
  const x = index * 6 + 3
  return `M${x} ${50 - amp}V${50 + amp}`
}).join(' ')
const CONTENT_AUDIO_TOTAL = 232

const CONTENT_AUDIO_SEGMENTS = [
  { at: 0, label: 'Cold open' },
  { at: 41, label: 'The mezzanine argument' },
  { at: 128, label: 'Listener questions' },
  { at: 196, label: 'Credits' },
]

const CONTENT_SPEEDS = [0.75, 1, 1.25, 1.5, 2]

function ContentAudioPlayer() {
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(96)
  const [rate, setRate] = useState(1)
  const [queued, setQueued] = useState(false)

  useInterval(
    () => setCurrent((value) => (value >= CONTENT_AUDIO_TOTAL ? 0 : value + rate)),
    playing ? 1000 : null,
  )

  const played = (current / CONTENT_AUDIO_TOTAL) * 100
  const segment =
    CONTENT_AUDIO_SEGMENTS.filter((item) => item.at <= current).at(-1) ?? CONTENT_AUDIO_SEGMENTS[0]

  const seek = (event: ReactMouseEvent<SVGSVGElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    setCurrent(Math.round(ratio * CONTENT_AUDIO_TOTAL))
  }

  return (
    <Card className="w-full">
      <CardContent className="flex flex-col gap-4 p-4">
        <div className="flex gap-3.5">
          <ContentCover tone={1} className="size-24 shrink-0 rounded-lg">
            <div className="absolute inset-0 flex flex-col justify-between p-2.5">
              <span className="font-mono text-[10px] text-muted">S2 E07</span>
              <span className="font-display text-lg leading-none font-semibold text-fg">
                Proxy
                <br />
                Wars
              </span>
            </div>
          </ContentCover>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
            <Badge tone="accent" size="sm" className="self-start">
              <Mic className="size-3" aria-hidden />
              Signal Path
            </Badge>
            <p className="font-display text-sm leading-snug font-semibold text-balance text-fg">
              The mezzanine argument, with Hanne Voss
            </p>
            <p className="text-[11px] text-subtle">Mar 12, 2026 · 3:52 · 128 kbps</p>
            <div className="mt-1 flex items-center gap-1.5">
              <Avatar fallback="HV" size={20} />
              <span className="text-[11px] text-muted">Hanne Voss</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <svg
            viewBox="0 0 390 100"
            preserveAspectRatio="none"
            className="h-16 w-full cursor-pointer"
            onClick={seek}
            role="img"
            aria-label={`Seek, ${contentClock(current)} of ${contentClock(CONTENT_AUDIO_TOTAL)}`}
          >
            <path
              d={CONTENT_WAVE_PATH}
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              className="text-line-strong"
            />
            <path
              d={CONTENT_WAVE_PATH}
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${played} 100`}
              className="text-primary"
            />
          </svg>
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
            <span className="text-fg">{contentClock(current)}</span>
            <span className="text-subtle">-{contentClock(CONTENT_AUDIO_TOTAL - current)}</span>
          </div>
          <Progress value={played} tone="primary" className="h-0.5" />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setCurrent((v) => Math.max(0, v - 15))}
            aria-label="Back fifteen seconds"
          >
            <SkipBack className="size-4" aria-hidden />
          </Button>
          <Button
            size="icon"
            variant="primary"
            onClick={() => setPlaying((value) => !value)}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? (
              <Pause className="size-4" aria-hidden />
            ) : (
              <Play className="size-4 translate-x-px" aria-hidden />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setCurrent((v) => Math.min(CONTENT_AUDIO_TOTAL, v + 30))}
            aria-label="Forward thirty seconds"
          >
            <SkipForward className="size-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setQueued((value) => !value)}
            aria-label="Queue for later"
            className={cn(queued && 'text-primary')}
          >
            <Plus className="size-4" aria-hidden />
          </Button>
          <Select
            size="sm"
            className="ml-auto h-8 w-20 text-[13px]"
            options={CONTENT_SPEEDS.map((speed) => ({ value: String(speed), label: `${speed}x` }))}
            value={String(rate)}
            onValueChange={(value) => setRate(Number(value))}
          />
          <Button variant="ghost" size="icon-sm" aria-label="Repeat episode">
            <Repeat className="size-4" aria-hidden />
          </Button>
        </div>

        <Separator label={`Segments — ${segment?.label ?? 'Cold open'}`} />
        <ul className="flex flex-col">
          {CONTENT_AUDIO_SEGMENTS.map((item) => {
            const active = (segment?.at ?? 0) === item.at
            return (
              <li key={item.at}>
                <button
                  type="button"
                  onClick={() => setCurrent(item.at)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2.5 py-1.5 text-left text-[13px] transition-colors',
                    active ? 'font-medium text-fg' : 'text-muted hover:text-fg',
                  )}
                >
                  <span className="w-11 shrink-0 font-mono text-[11px] tabular-nums text-subtle">
                    {contentClock(item.at)}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {active ? (
                    <Badge tone="primary" size="sm">
                      playing
                    </Badge>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}

interface ContentEpisode {
  id: string
  number: string
  title: string
  date: string
  duration: string
  seconds: number
  progress: number
  downloaded: boolean
  summary: string
}

const CONTENT_EPISODES: ContentEpisode[] = [
  {
    id: 'ep-207',
    number: '207',
    title: 'The mezzanine argument',
    date: 'Mar 12',
    duration: '52:04',
    seconds: 3124,
    progress: 0,
    downloaded: true,
    summary:
      'Why half-resolution mezzanines beat stills for scrubbing, and what that costs on a 40-minute interview.',
  },
  {
    id: 'ep-206',
    number: '206',
    title: 'Colour management without a LUT chain',
    date: 'Mar 05',
    duration: '47:51',
    seconds: 2871,
    progress: 41,
    downloaded: true,
    summary:
      'A working colourist rebuilds a show look from scratch and explains every decision she refuses to lock.',
  },
  {
    id: 'ep-205',
    number: '205',
    title: 'The sound of a bad room',
    date: 'Feb 26',
    duration: '1:04:19',
    seconds: 3859,
    progress: 100,
    downloaded: false,
    summary:
      'Two production mixers compare the same dialogue track recorded in three very different rooms.',
  },
  {
    id: 'ep-204',
    number: '204',
    title: 'Archive transfers nobody should keep',
    date: 'Feb 19',
    duration: '39:38',
    seconds: 2378,
    progress: 0,
    downloaded: false,
    summary:
      'A preservationist rescues eleven DV tapes and explains exactly which artefacts were worth the transfer.',
  },
  {
    id: 'ep-203',
    number: '203',
    title: 'Editing to a click, not a cut',
    date: 'Feb 12',
    duration: '44:12',
    seconds: 2652,
    progress: 0,
    downloaded: false,
    summary:
      'A rhythm editor on why music editing works differently, and what happens when you cut on the beat.',
  },
]

type ContentEpisodeFilter = 'All' | 'Unplayed' | 'Downloaded'

const CONTENT_EPISODE_FILTERS: { value: ContentEpisodeFilter; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Unplayed', label: 'Unplayed' },
  { value: 'Downloaded', label: 'Downloaded' },
]

function ContentPodcastList() {
  const [filter, setFilter] = useState<ContentEpisodeFilter>('All')
  const [playing, setPlaying] = useState<string | null>(null)
  const [downloaded, setDownloaded] = useState<string[]>(['ep-207', 'ep-206'])

  const visible = useMemo(
    () =>
      CONTENT_EPISODES.filter((episode) => {
        if (filter === 'Unplayed') return episode.progress === 0
        if (filter === 'Downloaded') return downloaded.includes(episode.id)
        return true
      }),
    [downloaded, filter],
  )

  const toggleDownload = (id: string): void => {
    setDownloaded((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex items-center gap-3">
          <ContentCover tone={4} className="size-12 shrink-0 rounded-md">
            <div className="absolute inset-0 flex items-center justify-center">
              <Mic className="size-5 text-fg/80" aria-hidden />
            </div>
          </ContentCover>
          <div className="min-w-0 flex-1">
            <CardTitle className="truncate text-sm">Signal Path</CardTitle>
            <p className="text-[11px] text-subtle">Every Tuesday · 2 seasons, 207 episodes</p>
          </div>
          <Button size="sm" variant="secondary" className="shrink-0">
            <Rss className="size-4" aria-hidden />
            Subscribe
          </Button>
        </div>
        <Segmented value={filter} onChange={setFilter} options={CONTENT_EPISODE_FILTERS} size="sm" className="self-start" />
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5 px-0">
        {visible.length === 0 ? (
          <EmptyState
            icon={<Download className="size-5" />}
            title="Nothing downloaded yet"
            description="Episodes you save appear here for offline listening."
          />
        ) : null}
        {visible.map((episode, position) => {
          const isPlaying = playing === episode.id
          return (
            <div
              key={episode.id}
              className={cn(
                'flex gap-3 px-5 py-3 transition-colors hover:bg-surface-2/60',
                position > 0 && 'border-t border-line',
              )}
            >
              <ContentCover tone={position + 2} className="size-12 shrink-0 rounded-md">
                <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] text-fg/80">
                  {episode.number}
                </span>
              </ContentCover>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="min-w-0 flex-1 truncate text-[13px] font-medium text-fg">
                    {episode.title}
                  </p>
                  <Badge tone="neutral" size="sm" className="shrink-0 tabular-nums">
                    {episode.duration}
                  </Badge>
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-subtle">
                  {episode.date} · {Math.round(episode.seconds / 60)} min
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-subtle">
                  {episode.summary}
                </p>
                {episode.progress > 0 && episode.progress < 100 ? (
                  <div className="mt-2 flex items-center gap-2">
                    <Progress value={episode.progress} tone="accent" className="h-1 flex-1" />
                    <span className="font-mono text-[10px] text-subtle">{episode.progress}%</span>
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col items-center justify-between gap-1.5">
                <Button
                  size="icon-sm"
                  variant={isPlaying ? 'primary' : 'ghost'}
                  onClick={() => setPlaying(isPlaying ? null : episode.id)}
                  aria-label={isPlaying ? `Pause ${episode.title}` : `Play ${episode.title}`}
                >
                  {isPlaying ? (
                    <Pause className="size-4" aria-hidden />
                  ) : (
                    <Play className="size-4 translate-x-px" aria-hidden />
                  )}
                </Button>
                <Toggle
                  pressed={downloaded.includes(episode.id)}
                  onPressedChange={() => toggleDownload(episode.id)}
                  aria-label={`Save ${episode.title} offline`}
                  className="size-6"
                >
                  <Download className="size-3" aria-hidden />
                </Toggle>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

const CONTENT_AUTHOR_TABS = ['Posts', 'About', 'Series'] as const

type ContentAuthorTab = (typeof CONTENT_AUTHOR_TABS)[number]

const CONTENT_AUTHOR_SERIES = [
  { name: 'The Grade Room', parts: 9, done: 9 },
  { name: 'One Cut, No Notes', parts: 6, done: 4 },
  { name: 'Field Notes', parts: 12, done: 2 },
]

function ContentAuthorCard() {
  const [tab, setTab] = useState<ContentAuthorTab>('Posts')
  const [following, setFollowing] = useState(false)
  const [score, setScore] = useState(0)

  const socials = [
    { label: 'Email', icon: Mail },
    { label: 'Website', icon: Link },
    { label: 'Feed', icon: Rss },
    { label: 'Mentions', icon: AtSign },
  ]

  return (
    <Card className="w-full">
      <CardHeader className="items-start gap-3">
        <div className="flex w-full items-start gap-3.5">
          <Avatar fallback="DR" size={64} ring />
          <div className="min-w-0 flex-1">
            <CardTitle className="text-lg">Devi Ramachandran</CardTitle>
            <p className="text-[13px] text-muted">Editor and colourist, 14 years in post</p>
            <div className="mt-2 flex items-center gap-1.5">
              {socials.map((social) => {
                const Icon = social.icon
                return (
                  <Button
                    key={social.label}
                    variant="ghost"
                    size="icon-sm"
                    className="size-7"
                    aria-label={social.label}
                  >
                    <Icon className="size-3.5" aria-hidden />
                  </Button>
                )
              })}
            </div>
          </div>
          <Button
            size="sm"
            variant={following ? 'secondary' : 'primary'}
            onClick={() => setFollowing((value) => !value)}
            className="shrink-0"
          >
            {following ? (
              <>
                <Check className="size-4" aria-hidden />
                Following
              </>
            ) : (
              <>
                <UserPlus className="size-4" aria-hidden />
                Follow
              </>
            )}
          </Button>
        </div>
        <div className="flex items-center gap-4 pt-1">
          {[
            { value: '128', label: 'posts' },
            { value: '9.4k', label: 'followers' },
            { value: '3', label: 'series' },
          ].map((stat) => (
            <div key={stat.label} className="flex items-baseline gap-1.5">
              <span className="font-display text-base font-semibold tabular-nums text-fg">
                {stat.value}
              </span>
              <span className="text-[11px] text-subtle">{stat.label}</span>
            </div>
          ))}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['DaVinci Resolve', 'HDR grading', 'ACES', 'Feature docs'].map((skill) => (
            <Badge key={skill} tone="primary" size="sm">
              {skill}
            </Badge>
          ))}
        </div>
        <Separator />
        <Tabs value={tab} onValueChange={(value) => setTab(value as ContentAuthorTab)}>
          <TabsList className="w-full justify-start">
            {CONTENT_AUTHOR_TABS.map((option) => (
              <TabsTrigger key={option} value={option} className="flex-1">
                {option}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="Posts">
            <ul className="flex flex-col gap-2">
              {[
                { title: 'Notes on a responsive edit', date: 'Mar 11', reads: '18.2k' },
                { title: 'Why I stopped shipping LUTs', date: 'Feb 27', reads: '24.9k' },
                { title: 'A practical grain recipe', date: 'Feb 08', reads: '9.7k' },
              ].map((post) => (
                <li key={post.title} className="flex items-center gap-2">
                  <FileText className="size-3.5 shrink-0 text-subtle" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{post.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-subtle">{post.reads}</span>
                </li>
              ))}
            </ul>
          </TabsContent>
          <TabsContent value="About">
            <p className="text-[13px] leading-relaxed text-muted">
              I cut features and grade them, mostly in the same room. Twelve years of that taught me
              that the best colour work starts in the edit, and the best edits start with a locked
              script.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Rating value={score} onChange={setScore} count={5} />
              <span className="text-[11px] text-subtle">
                {score === 0 ? 'Rate this author' : 'Thanks for rating'}
              </span>
            </div>
          </TabsContent>
          <TabsContent value="Series">
            <ul className="flex flex-col gap-2.5">
              {CONTENT_AUTHOR_SERIES.map((series) => (
                <li key={series.name} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="min-w-0 truncate text-fg">{series.name}</span>
                    <span className="font-mono text-[11px] text-subtle">
                      {series.done}/{series.parts}
                    </span>
                  </div>
                  <Progress
                    value={(series.done / series.parts) * 100}
                    tone={series.done === series.parts ? 'success' : 'primary'}
                    className="h-1"
                  />
                </li>
              ))}
            </ul>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

interface ContentTag {
  label: string
  count: number
}

const CONTENT_TAGS: ContentTag[] = [
  { label: 'color-grading', count: 214 },
  { label: 'hdr', count: 168 },
  { label: 'aces', count: 132 },
  { label: 'film-emulation', count: 96 },
  { label: 'davinci-resolve', count: 88 },
  { label: 'proxy-workflow', count: 74 },
  { label: 'audio', count: 63 },
  { label: 'deliverables', count: 58 },
  { label: 'story-structure', count: 47 },
  { label: 'b-cam', count: 39 },
  { label: 'drone', count: 31 },
  { label: 'timelapse', count: 27 },
  { label: 'interview', count: 22 },
  { label: 'color-script', count: 18 },
  { label: 'grain', count: 14 },
  { label: 'focus-peaking', count: 11 },
]

const CONTENT_TAG_CATEGORIES = [
  { label: 'Post-production', count: 412, sample: 'davinci', icon: Layers },
  { label: 'Camera', count: 268, sample: 'b-cam', icon: Camera },
  { label: 'Colour', count: 196, sample: 'color', icon: Palette },
  { label: 'Sound', count: 154, sample: 'audio', icon: Mic },
]

function contentTagSize(count: number): string {
  if (count >= 150) return 'text-base font-semibold text-fg'
  if (count >= 60) return 'text-sm font-medium text-fg'
  if (count >= 30) return 'text-[13px] text-muted'
  return 'text-xs text-subtle'
}

function ContentTagCloud() {
  const [query, setQuery] = useState('')
  const [following, setFollowing] = useState<string[]>(['aces', 'hdr'])
  const [open, setOpen] = useState(false)

  const needle = query.trim().toLowerCase()
  const visible = CONTENT_TAGS.filter((tag) => needle === '' || tag.label.includes(needle))

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex items-center gap-2">
          <Badge tone="accent" size="sm">
            <Tag className="size-3" aria-hidden />
            1,030 posts
          </Badge>
          <span className="font-mono text-[11px] text-subtle">16 tags tracked</span>
        </div>
        <CardTitle className="text-lg">Browse by tag</CardTitle>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            className="pl-9"
            placeholder="Filter tags"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CONTENT_TAG_CATEGORIES.map((category) => {
            const Icon = category.icon
            return (
              <button
                key={category.label}
                type="button"
                onClick={() => setQuery(category.sample)}
                className="flex cursor-pointer flex-col items-start gap-1.5 rounded-md border border-line bg-surface-2 p-2.5 text-left transition-colors hover:border-line-strong hover:bg-elevated"
              >
                <Icon className="size-4 text-primary" aria-hidden />
                <span className="text-[11px] leading-tight font-medium text-fg">
                  {category.label}
                </span>
                <span className="font-mono text-[10px] text-subtle">{category.count} posts</span>
              </button>
            )
          })}
        </div>

        <Separator label={needle === '' ? 'All tags' : `${visible.length} matching`} />

        {visible.length === 0 ? (
          <EmptyState
            icon={<Tag className="size-5" />}
            title={`No tag matches “${query.trim()}”`}
            description="Try a shorter fragment, or start a new tag and we will route it to the editors."
          />
        ) : (
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-2">
            {visible.map((tag) => {
              const isFollowing = following.includes(tag.label)
              return (
                <button
                  key={tag.label}
                  type="button"
                  onClick={() =>
                    setFollowing((current) =>
                      current.includes(tag.label)
                        ? current.filter((value) => value !== tag.label)
                        : [...current, tag.label],
                    )
                  }
                  className="group cursor-pointer"
                >
                  <span
                    className={cn(
                      'transition-colors group-hover:text-primary',
                      contentTagSize(tag.count),
                      isFollowing && 'underline decoration-primary decoration-2 underline-offset-4',
                    )}
                  >
                    {tag.label}
                  </span>
                  <sup className="ml-0.5 font-mono text-[9px] text-subtle">{tag.count}</sup>
                </button>
              )
            })}
          </div>
        )}

        <Separator />
        <div>
          <p className="mb-2 text-[11px] font-medium tracking-wide text-subtle uppercase">
            Trending this week
          </p>
          <ul className="flex flex-col gap-1.5">
            {[
              { tag: 'color-script', delta: '+38%' },
              { tag: 'focus-peaking', delta: '+22%' },
              { tag: 'proxy-workflow', delta: '+17%' },
            ].map((row) => (
              <li key={row.tag} className="flex items-center gap-2 text-[13px]">
                <span className="min-w-0 flex-1 truncate text-fg">#{row.tag}</span>
                <Badge tone="success" size="sm">
                  {row.delta}
                </Badge>
              </li>
            ))}
          </ul>
        </div>

        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between text-left">
            <span className="text-[11px] font-medium tracking-wide text-subtle uppercase">
              Tag subscriptions
            </span>
            <Badge tone="neutral" size="sm">
              {following.length} following
            </Badge>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="flex flex-wrap gap-1.5">
              {following.length === 0 ? (
                <p className="text-xs text-subtle">Follow a tag above to get it in your feed.</p>
              ) : null}
              {following.map((tag) => (
                <Badge key={tag} tone="primary" size="sm">
                  #{tag}
                </Badge>
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  )
}

interface ContentReply {
  id: string
  author: string
  time: string
  body: string
}

interface ContentComment extends ContentReply {
  replies: ContentReply[]
  likes: number
  highlighted?: boolean
}

const CONTENT_COMMENTS: ContentComment[] = [
  {
    id: 'c1',
    author: 'Priya Raghunathan',
    time: '2 days ago',
    body: 'The distinction between a proxy as a deliverable and a proxy as plumbing is the whole article for me. We started writing an owner and a deadline next to every proxy job and the failures basically stopped.',
    likes: 42,
    highlighted: true,
    replies: [
      {
        id: 'c1r1',
        author: 'Hanne Voss',
        time: '2 days ago',
        body: 'That is exactly the change that made ours stick. A job with no owner is a hope.',
      },
    ],
  },
  {
    id: 'c2',
    author: 'Tobias Lindqvist',
    time: '2 days ago',
    body: 'Genuine question: how do you budget the mezzanine when a project is shot at three different framings? Ours nearly doubled overnight and nobody could explain why.',
    likes: 18,
    replies: [
      {
        id: 'c2r1',
        author: 'Hanne Voss',
        time: '1 day ago',
        body: 'Per-framing budgets, not per-project. One line item each, and the ledger shows which one is out of line.',
      },
      {
        id: 'c2r2',
        author: 'Yusuf Bayram',
        time: '1 day ago',
        body: 'Adding a rollover flag helped us. Anything over 80% of its line item gets escalated automatically.',
      },
    ],
  },
  {
    id: 'c3',
    author: 'Ines Ferreira',
    time: '3 days ago',
    body: 'Worth saying the 41ms figure is on NVMe. On a spinning external drive with a dock, expect three times that and a very different conversation about stillness.',
    likes: 27,
    replies: [],
  },
  {
    id: 'c4',
    author: 'Petra Nováková',
    time: '4 days ago',
    body: 'Would love a follow-up on the eviction ledger specifically. Ours deletes things at 2am with no explanation and I have lost two days of proxies twice.',
    likes: 9,
    replies: [],
  },
]

type ContentCommentSort = 'top' | 'newest' | 'oldest'

const CONTENT_COMMENT_SORTS: { value: ContentCommentSort; label: string }[] = [
  { value: 'top', label: 'Top' },
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
]

function ContentCommentThread() {
  const [sort, setSort] = useState<ContentCommentSort>('top')
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [mine, setMine] = useState<ContentComment[]>([])
  const [liked, setLiked] = useState<string[]>([])
  const [replyTo, setReplyTo] = useState<string | null>(null)

  const needle = query.trim().toLowerCase()

  const ordered = useMemo(() => {
    const all = [...CONTENT_COMMENTS, ...mine]
    const filtered = all.filter((comment) => {
      if (needle === '') return true
      return (
        comment.body.toLowerCase().includes(needle) || comment.author.toLowerCase().includes(needle)
      )
    })
    if (sort === 'newest') return [...filtered].reverse()
    if (sort === 'oldest') return filtered
    return [...filtered].sort((a, b) => b.likes - a.likes)
  }, [mine, needle, sort])

  const submit = (): void => {
    const body = draft.trim()
    if (body.length < 4) return
    if (replyTo) {
      setMine((current) =>
        current.map((comment) =>
          comment.id === replyTo
            ? {
                ...comment,
                replies: [
                  ...comment.replies,
                  {
                    id: `${comment.id}r${comment.replies.length}`,
                    author: 'You',
                    time: 'just now',
                    body,
                  },
                ],
              }
            : comment,
        ),
      )
    } else {
      setMine((current) => [
        {
          id: `mine-${current.length}`,
          author: 'You',
          time: 'just now',
          body,
          likes: 0,
          replies: [],
        },
        ...current,
      ])
    }
    setDraft('')
    setReplyTo(null)
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="primary" size="sm">
              <MessageSquare className="size-3" aria-hidden />
              {CONTENT_COMMENTS.length + mine.length} comments
            </Badge>
            <span className="font-mono text-[11px] text-subtle">thread open</span>
          </div>
          <Segmented value={sort} onChange={setSort} options={CONTENT_COMMENT_SORTS} size="sm" />
        </div>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            className="pl-9"
            placeholder="Search this thread"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 px-0">
        {ordered.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="size-5" />}
            title={`Nothing matches “${query.trim()}”`}
            description="Clear the search, or be the first to say something useful below."
          />
        ) : null}
        {ordered.map((comment) => {
          const isLiked = liked.includes(comment.id)
          return (
            <article key={comment.id} className="flex gap-3 border-b border-line px-5 py-3.5 last:border-b-0">
              <Avatar fallback={comment.author.slice(0, 2).toUpperCase()} size={30} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[13px] font-medium text-fg">{comment.author}</span>
                  {comment.highlighted ? (
                    <Badge tone="accent" size="sm">
                      <Sparkles className="size-3" aria-hidden />
                      author
                    </Badge>
                  ) : null}
                  <span className="font-mono text-[10px] text-subtle">{comment.time}</span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{comment.body}</p>
                <div className="mt-2 flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() =>
                      setLiked((current) =>
                        current.includes(comment.id)
                          ? current.filter((value) => value !== comment.id)
                          : [...current, comment.id],
                      )
                    }
                    className={cn(isLiked && 'text-primary')}
                  >
                    <ThumbsUp className="size-3.5" aria-hidden />
                    {comment.likes + (isLiked ? 1 : 0)}
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
                  >
                    <CornerDownRight className="size-3.5" aria-hidden />
                    Reply
                  </Button>
                  <Button variant="ghost" size="xs" className="ml-auto">
                    <Flag className="size-3.5" aria-hidden />
                  </Button>
                </div>

                {comment.replies.length > 0 ? (
                  <ul className="mt-3 flex flex-col gap-2 border-l border-line pl-3">
                    {comment.replies.map((reply) => (
                      <li key={reply.id} className="flex gap-2">
                        <Avatar fallback={reply.author.slice(0, 2).toUpperCase()} size={20} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] text-muted">
                            <span className="font-medium text-fg">{reply.author}</span>{' '}
                            <span className="font-mono text-[10px] text-subtle">{reply.time}</span>
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-subtle">{reply.body}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {replyTo === comment.id ? (
                  <p className="mt-2 text-[11px] text-primary">
                    Replying to {comment.author} — type below and press send
                  </p>
                ) : null}
              </div>
            </article>
          )
        })}
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-2">
        <Field
          label={replyTo ? 'Your reply' : 'Add to the thread'}
          htmlFor="content-comment-draft"
          hint="Plain text only. No links in the first reply."
        >
          <Textarea
            id="content-comment-draft"
            rows={2}
            placeholder={
              replyTo ? 'Write a reply…' : 'Add something the next person will find useful…'
            }
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </Field>
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-subtle">{draft.trim().length} characters</span>
          <Button size="sm" disabled={draft.trim().length < 4} onClick={submit}>
            <Send className="size-4" aria-hidden />
            Post
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

const CONTENT_RELATED = [
  {
    kind: 'Essay',
    title: 'The mezzanine is not a still',
    meta: '9 min · Hanne Voss',
  },
  { kind: 'Guide', title: 'Budgeting a shared drive for post', meta: '6 min · Rina Kwan' },
  { kind: 'Interview', title: 'A colourist defends her soft clips', meta: '12 min · Studio visit' },
  { kind: 'Field note', title: 'Reading a queue without guessing', meta: '4 min · Marek Telecky' },
  { kind: 'Recipe', title: 'A practical grain recipe', meta: '5 min · Devi Ramachandran' },
  { kind: 'Case study', title: 'Rebuilding a 40-minute interview', meta: '14 min · Amara Osei' },
]

type ContentRelatedTab = 'Related' | 'Up next' | 'From the author'

const CONTENT_RELATED_TABS: ContentRelatedTab[] = ['Related', 'Up next', 'From the author']

function ContentRelatedCarousel() {
  const trackRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [tab, setTab] = useState<ContentRelatedTab>('Related')

  const move = (direction: -1 | 1): void => {
    const node = trackRef.current
    if (!node) return
    node.scrollBy({ left: direction * 216, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs value={tab} onValueChange={(value) => setTab(value as ContentRelatedTab)}>
          <TabsList>
            {CONTENT_RELATED_TABS.map((option) => (
              <TabsTrigger key={option} value={option}>
                {option}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon-sm" onClick={() => move(-1)} aria-label="Scroll left">
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => move(1)} aria-label="Scroll right">
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="atlas-scroll-x atlas-mask-fade-x no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 px-1 pb-1"
      >
        {CONTENT_RELATED.map((item, position) => (
          <Card key={item.title} className="w-48 shrink-0 snap-start" interactive>
            <ContentCover tone={position} className="h-24 w-full">
              <span className="absolute top-2 left-2">
                <Badge tone="solid" size="sm">
                  {item.kind}
                </Badge>
              </span>
            </ContentCover>
            <div className="flex flex-col gap-1 p-3">
              <p className="line-clamp-2 text-[13px] leading-snug font-medium text-fg">
                {item.title}
              </p>
              <p className="font-mono text-[10px] text-subtle">{item.meta}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-[11px] text-subtle">
          <Kbd>←</Kbd> <Kbd>→</Kbd> to page
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Progress value={82} tone="accent" className="h-1" />
          <span className="shrink-0 font-mono text-[10px] text-subtle">82% continued</span>
        </div>
      </div>
    </div>
  )
}

const CONTENT_DOC_PAGES = 24

const CONTENT_ZOOMS = [
  { value: '85', label: '85%' },
  { value: '100', label: '100%' },
  { value: '125', label: '125%' },
  { value: '150', label: '150%' },
]

type ContentDocView = 'Single' | 'Facing'

const CONTENT_DOC_VIEWS: { value: ContentDocView; label: string }[] = [
  { value: 'Single', label: 'Single' },
  { value: 'Facing', label: 'Facing' },
]

function ContentDocReader() {
  const [page, setPage] = useState(6)
  const [zoom, setZoom] = useState('100')
  const [view, setView] = useState<ContentDocView>('Single')
  const [needle, setNeedle] = useState('')

  const hits = needle.trim().length > 2 ? 14 : 0

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="gap-3 border-b border-line p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="primary" size="sm">
              <FileText className="size-3" aria-hidden />
              rev C
            </Badge>
            <p className="truncate font-display text-sm font-semibold text-fg">
              Atlas Delivery Specification
            </p>
          </div>
          <Badge tone="neutral" size="sm" className="tabular-nums">
            {CONTENT_DOC_PAGES} pages
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setPage((value) => Math.max(0, value - 1))}
            disabled={page === 0}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <span className="px-1 font-mono text-[11px] tabular-nums text-muted">
            {page + 1} / {CONTENT_DOC_PAGES}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setPage((value) => Math.min(CONTENT_DOC_PAGES - 1, value + 1))}
            disabled={page >= CONTENT_DOC_PAGES - 1}
            aria-label="Next page"
          >
            <ChevronRight className="size-4" aria-hidden />
          </Button>
          <Segmented value={view} onChange={setView} options={CONTENT_DOC_VIEWS} size="sm" />
          <Select
            size="sm"
            className="ml-auto h-8 w-20 text-[13px]"
            options={CONTENT_ZOOMS}
            value={zoom}
            onValueChange={setZoom}
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <Input
              className="h-8 pl-9 text-[13px]"
              placeholder="Find in document"
              value={needle}
              onChange={(event) => setNeedle(event.target.value)}
            />
          </div>
          <Badge tone={hits > 0 ? 'accent' : 'neutral'} size="sm" className="shrink-0">
            {hits} hits
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="grid gap-4 p-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <ScrollArea className="hidden h-72 sm:block">
          <nav className="flex flex-col pr-3">
            {[
              { label: '1. Scope', at: 0 },
              { label: '2. Media packaging', at: 3 },
              { label: '3. Naming', at: 6 },
              { label: '4. Audio', at: 9 },
              { label: '5. Sidecars', at: 12 },
              { label: '6. Acceptance', at: 16 },
            ].map((section) => {
              const current = Math.floor(page / 3) === section.at
              return (
                <button
                  key={section.label}
                  type="button"
                  onClick={() => setPage(section.at * 3)}
                  className={cn(
                    'cursor-pointer py-1.5 text-left text-xs transition-colors',
                    current ? 'font-medium text-primary' : 'text-muted hover:text-fg',
                  )}
                >
                  {section.label}
                </button>
              )
            })}
          </nav>
        </ScrollArea>

        <div
          className="rounded-md border border-line bg-bg-alt p-4"
          style={{ zoom: `${zoom}%` }}
        >
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] text-subtle">3. Naming</p>
            <p className="font-mono text-[10px] text-subtle">page {page + 1}</p>
          </div>
          <h3 className="mt-3 font-display text-sm font-semibold text-fg">
            3.2 Sequence and shot identifiers
          </h3>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Every delivered file carries the sequence identifier, the shot identifier and the take
            number, joined by underscores. Identifiers are uppercase ASCII. No spaces, no diacritics,
            no emoji.
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Where a shot has no recorded audio, the audio identifier is the take identifier suffixed
            with <code className="rounded-xs bg-surface-2 px-1 font-mono text-[11px] text-accent">_M</code>.
            A conforming house may not renumber takes; renumbering is a versioned operation and
            produces a new delivery revision.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-sm border border-line bg-surface p-2.5 font-mono text-[11px] leading-relaxed text-muted">
            SQ014_SH020_TK03_C001.mov
            <br />
            SQ014_SH020_TK03_C001_M.wav
          </pre>
          <Separator className="my-3" />
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-subtle">
              <Kbd>J</Kbd> next page · <Kbd>K</Kbd> previous
            </p>
            <Badge tone="success" size="sm">
              <Check className="size-3" aria-hidden />
              passes 3.2
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

type ContentCodeTone = 'base' | 'key' | 'str' | 'fn' | 'num' | 'cmt'

const CONTENT_CODE_TONE: Record<ContentCodeTone, string> = {
  base: 'text-fg',
  key: 'text-primary',
  str: 'text-accent',
  fn: 'text-success',
  num: 'text-warning',
  cmt: 'text-subtle',
}

const CONTENT_CODE: { tokens: [string, ContentCodeTone][] }[] = [
  { tokens: [['// manifest.ts — one entry per clip, keyed by a stable id', 'cmt']] },
  { tokens: [["import { createHash } from 'node:crypto'", 'base']] },
  { tokens: [['', 'base']] },
  {
    tokens: [
      ['export type ', 'key'],
      ['Proxy', 'fn'],
      [' = { id: ', 'base'],
      ['string', 'str'],
      ['; url: ', 'base'],
      ['string', 'str'],
      ['; bytes: ', 'base'],
      ['number', 'str'],
      ['; stale: ', 'base'],
      ['boolean', 'str'],
      [' }', 'base'],
    ],
  },
  { tokens: [['', 'base']] },
  {
    tokens: [
      ['export function ', 'key'],
      ['buildManifest', 'fn'],
      ['(clips: Clip[]): ', 'base'],
      ['Map', 'fn'],
      ['<', 'base'],
      ['string', 'str'],
      [', ', 'base'],
      ['Proxy', 'str'],
      ['> {', 'base'],
    ],
  },
  {
    tokens: [
      ['  const ', 'key'],
      ['manifest', 'fn'],
      [' = ', 'base'],
      ['new Map', 'fn'],
      ['<', 'base'],
      ['string', 'str'],
      [', ', 'base'],
      ['Proxy', 'str'],
      ['>()', 'base'],
    ],
  },
  { tokens: [['  for (const clip of clips) {', 'base']] },
  {
    tokens: [
      ['    const id = ', 'key'],
      ['createHash', 'fn'],
      ['(', 'base'],
      ["'sha1'", 'str'],
      [').update(clip.path).digest(', 'base'],
      ["'hex'", 'str'],
      [').slice(', 'base'],
      ['0', 'num'],
      [', ', 'base'],
      ['12', 'num'],
      [')', 'base'],
    ],
  },
  {
    tokens: [
      ['    const stale = manifest.get(id)?.bytes !== clip.bytes', 'base'],
    ],
  },
  {
    tokens: [
      ['    manifest.set(id, { id, url: ', 'base'],
      ['`/proxy/${id}.m3u8`', 'str'],
      [', bytes: clip.bytes, stale })', 'base'],
    ],
  },
  { tokens: [['  }', 'base']] },
  { tokens: [['  return manifest', 'key'], [' }', 'base']] },
]

const CONTENT_LANGUAGES = [
  { value: 'ts', label: 'TypeScript' },
  { value: 'js', label: 'JavaScript' },
  { value: 'sh', label: 'Shell' },
]

const CONTENT_CODE_TABS = ['Preview', 'Diff', 'Output'] as const

type ContentCodeTab = (typeof CONTENT_CODE_TABS)[number]

function ContentCodeBlock() {
  const { copied, copy } = useCopy()
  const [language, setLanguage] = useState('ts')
  const [wrap, setWrap] = useState(false)
  const [tab, setTab] = useState<ContentCodeTab>('Preview')

  const plain = CONTENT_CODE.map((line) => line.tokens.map(([text]) => text).join('')).join('\n')

  return (
    <Card className="w-full overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface-2/60 p-3">
        <div className="flex items-center gap-1.5">
          <Code2 className="size-4 text-primary" aria-hidden />
          <span className="font-mono text-xs text-fg">src/proxy/manifest.ts</span>
        </div>
        <Select
          size="sm"
          className="h-7 w-28 text-xs"
          options={CONTENT_LANGUAGES}
          value={language}
          onValueChange={setLanguage}
        />
        <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
          <Switch checked={wrap} onCheckedChange={setWrap} />
          Wrap
        </label>
        <Button
          size="sm"
          variant="secondary"
          className="ml-auto"
          onClick={() => void copy(plain)}
        >
          {copied ? (
            <>
              <Check className="size-4" aria-hidden />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-4" aria-hidden />
              Copy
            </>
          )}
        </Button>
      </div>

      <div className="overflow-x-auto bg-bg-alt">
        <pre
          className={cn(
            'flex font-mono text-[11px] leading-[1.75]',
            wrap ? 'flex-wrap' : 'min-w-max',
          )}
        >
          {CONTENT_CODE.map((line, index) => (
            <div key={index} className="flex">
              <span className="w-9 shrink-0 pr-3 text-right text-subtle select-none tabular-nums">
                {index + 1}
              </span>
              <code className="pr-4">
                {line.tokens.map(([text, tone], position) => (
                  <span key={position} className={CONTENT_CODE_TONE[tone]}>
                    {text}
                  </span>
                ))}
              </code>
            </div>
          ))}
        </pre>
      </div>

      <Separator />
      <div className="flex flex-wrap items-center gap-3 p-3">
        <Tabs value={tab} onValueChange={(value) => setTab(value as ContentCodeTab)}>
          <TabsList>
            {CONTENT_CODE_TABS.map((option) => (
              <TabsTrigger key={option} value={option}>
                {option}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="ml-auto flex items-center gap-1.5 text-[11px] text-subtle">
          <Gauge className="size-3.5" aria-hidden />
          14 lines
          <span className="mx-1 text-line-strong">·</span>
          <Kbd>⌘</Kbd>
          <Kbd>C</Kbd>
        </div>
      </div>
    </Card>
  )
}

const CONTENT_CITATION =
  'Wai Lam Ho, "Sodium vapour, Kowloon", unit still 0142, Easy to Find press kit, 2026. CC BY-NC 4.0.'

function ContentFigureCaption() {
  const { copied, copy } = useCopy()
  const [open, setOpen] = useState(false)

  return (
    <div className="w-full">
      <figure className="atlas-panel overflow-hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group relative block w-full cursor-zoom-in"
          aria-label="Expand figure"
        >
          <ContentCover tone={3} className="aspect-16/10 w-full">
            <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <span className="flex items-center gap-1.5 rounded-pill bg-bg/70 px-3 py-1.5 text-[11px] text-fg backdrop-blur-sm">
                <Expand className="size-3.5" aria-hidden />
                Expand
              </span>
            </span>
            <span className="absolute top-2.5 right-2.5">
              <Badge tone="solid" size="sm">
                35mm · 1/60 · f2
              </Badge>
            </span>
          </ContentCover>
        </button>

        <figcaption className="flex flex-col gap-3 border-t border-line p-4">
          <div>
            <p className="text-[13px] leading-relaxed text-fg">
              Sodium vapour at 2 a.m. on Canton Road. Shot handheld at f2 with a 25mm lens; the frame is
              the only place in the sequence where the practical and the moon agree on colour.
            </p>
            <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-subtle">
              <Avatar fallback="WL" size={18} />
              Wai Lam Ho
              <span className="text-line-strong">·</span>
              Unit still 0142, Shenzhen
              <Badge tone="neutral" size="sm">
                CC BY-NC 4.0
              </Badge>
            </p>
          </div>
          <Separator />
          <div className="flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="secondary">
              <Download className="size-4" aria-hidden />
              4200px
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void copy(CONTENT_CITATION)}>
              {copied ? (
                <>
                  <Check className="size-4" aria-hidden />
                  Citation copied
                </>
              ) : (
                <>
                  <Quote className="size-4" aria-hidden />
                  Cite
                </>
              )}
            </Button>
            <span className="ml-auto text-[11px] text-subtle">
              <Kbd>Esc</Kbd> to close
            </span>
          </div>
        </figcaption>
      </figure>

      <Dialog open={open} onOpenChange={setOpen} modal={false}>
        <DialogContent size="xl" className="overflow-hidden p-0">
          <DialogHeader className="border-b border-line p-4 pb-3">
            <DialogTitle className="font-display text-base font-semibold text-fg">
              Sodium vapour, Kowloon
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="p-4">
            <ContentCover tone={3} className="aspect-16/9 w-full rounded-md" />
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              Original capture is 4200px wide. The credit travels with the file: any downstream use must
              keep the photographer line intact.
            </p>
          </DialogBody>
          <DialogFooter className="border-t border-line p-3">
            <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button size="sm">
              <Download className="size-4" aria-hidden />
              Download original
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const CONTENT_PRINT_NOTES = [
  'Screen chrome, sidebars and the sticky toolbar are dropped; only the article sheet prints.',
  'Type size is clamped to a 72-character measure so the two-column spread never orphans a heading.',
  'Figure captions stay with their figure; a caption may break to the next page only if the figure fills a page.',
  'A dashed rule marks every forced page break, so a printer can see the split before committing paper.',
]

const CONTENT_PRINT_SECTIONS = [
  {
    heading: 'We shot it once, handheld',
    body: 'The take everyone kept is the one nobody planned. Handheld, 25mm, no operator notes, one pass. It is also the only take where the sodium practical and the moon landed on the same side of the face.',
  },
  {
    heading: 'What the slate did not say',
    body: 'The report called the sequence logistically impossible. Two of us carried the rig up nine flights because the freight lift was booked, and the sound recordist took the stairs anyway.',
  },
  {
    heading: 'Why we cut the drone insert',
    body: 'The drone made the street look like a place we had been. The handheld made it look like a place someone lives. That was the argument, and the handheld won by a wide margin.',
  },
]

type ContentPrintMode = 'Screen' | 'Print'

const CONTENT_PRINT_MODES: { value: ContentPrintMode; label: string }[] = [
  { value: 'Screen', label: 'Screen' },
  { value: 'Print', label: 'Print' },
]

function ContentPrintArticle() {
  const [mode, setMode] = useState<ContentPrintMode>('Print')

  return (
    <div className="w-full">
      <Card className="w-full">
        <CardHeader className="gap-3 border-b border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone="primary" size="sm">
                <Printer className="size-3" aria-hidden />
                Long form
              </Badge>
              <span className="font-mono text-[11px] text-subtle">rev 4 · 6 sheets</span>
            </div>
            <Segmented value={mode} onChange={setMode} options={CONTENT_PRINT_MODES} size="sm" />
          </div>
          <CardTitle className="text-balance text-lg">
            Why we cut the handheld shot — and then cut the drone
          </CardTitle>
          <CardDescription>
            A print stylesheet that keeps its figures, its measure and its page breaks.
          </CardDescription>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="secondary">
              <Printer className="size-4" aria-hidden />
              Print or save as PDF
            </Button>
            <span className="text-[11px] text-subtle">
              <Kbd>⌘</Kbd>
              <Kbd>P</Kbd>
            </span>
            <div className="ml-auto flex items-center gap-2">
              <Avatar fallback="HV" size={22} />
              <span className="text-[11px] text-subtle">Hanne Voss · 11 min</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4">
          <div
            className={cn(
              'rounded-md border border-line bg-bg-alt',
              mode === 'Print' ? 'shadow-md' : 'bg-transparent',
            )}
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-2">
              <p className="font-mono text-[10px] text-subtle">handheld.docx — print preview</p>
              <p className="font-mono text-[10px] text-subtle">72 char measure · 10.5pt body</p>
            </div>
            <div className="grid gap-5 p-4 sm:grid-cols-2 sm:gap-8">
              <div className="flex flex-col gap-3">
                <p className="font-display text-[11px] tracking-wide text-subtle uppercase">
                  Section one
                </p>
                <h4 className="font-display text-sm leading-snug font-semibold text-fg">
                  {CONTENT_PRINT_SECTIONS[0]?.heading}
                </h4>
                <p className="text-[13px] leading-[1.75] text-muted">
                  {CONTENT_PRINT_SECTIONS[0]?.body}
                </p>
                <ContentCover tone={6} className="aspect-4/3 w-full rounded-sm" />
                <p className="text-[11px] leading-relaxed text-subtle">
                  <span className="font-medium text-muted">Figure 1.</span> Canton Road, 02:04. Credit
                  stays with the figure on every page.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <p className="font-display text-[11px] tracking-wide text-subtle uppercase">
                  Section two
                </p>
                <h4 className="font-display text-sm leading-snug font-semibold text-fg">
                  {CONTENT_PRINT_SECTIONS[1]?.heading}
                </h4>
                <p className="text-[13px] leading-[1.75] text-muted">
                  {CONTENT_PRINT_SECTIONS[1]?.body}
                </p>
                <div className="flex items-center gap-2 border-y border-dashed border-line py-2">
                  <span className="font-mono text-[10px] text-subtle">forced break</span>
                  <span className="h-px flex-1 bg-line" />
                  <span className="font-mono text-[10px] text-subtle">page 2</span>
                </div>
                <h4 className="font-display text-sm leading-snug font-semibold text-fg">
                  {CONTENT_PRINT_SECTIONS[2]?.heading}
                </h4>
                <p className="text-[13px] leading-[1.75] text-muted">
                  {CONTENT_PRINT_SECTIONS[2]?.body}
                </p>
              </div>
            </div>
          </div>

          <Accordion type="single" collapsible className="mt-4">
            <AccordionItem value="notes">
              <AccordionTrigger>How this sheet is built</AccordionTrigger>
              <AccordionContent>
                <ul className="flex flex-col gap-1.5">
                  {CONTENT_PRINT_NOTES.map((note) => (
                    <li key={note} className="flex gap-2 text-[13px] leading-relaxed text-muted">
                      <Check className="mt-1 size-3.5 shrink-0 text-success" aria-hidden />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'content-blog-post',
    name: { zh: '博客文章版式', en: 'Blog Post Layout' },
    description: {
      zh: '封面、元信息、可滚动正文与阅读进度条组成一篇完整博文',
      en: 'Cover, byline, a scrollable body and a live reading-progress bar make one post',
    },
    category: 'content',
    tags: ['article', 'reading', 'scroll'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentBlogPost,
  },
  {
    id: 'content-article-toc',
    name: { zh: '文章目录侧栏', en: 'Article with Table of Contents' },
    description: {
      zh: '侧栏目录跟随当前章节高亮，正文按段落锚点对应',
      en: 'A scrolling sidebar highlights the section you are reading, matched to body anchors',
    },
    category: 'content',
    tags: ['toc', 'longform', 'anchor'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentArticleToc,
  },
  {
    id: 'content-gallery-lightbox',
    name: { zh: '图集与灯箱', en: 'Media Gallery with Lightbox' },
    description: {
      zh: '缩略图网格打开非模态灯箱，支持方向键翻页与圆点跳转',
      en: 'A thumbnail grid opens a non-modal lightbox with arrow-key paging and dot jumps',
    },
    category: 'content',
    tags: ['gallery', 'lightbox', 'keyboard'],
    engines: ['motion', 'radix'],
    deps: ['motion'],
    demo: ContentGalleryLightbox,
  },
  {
    id: 'content-video-player',
    name: { zh: '视频播放器', en: 'Video Player Mock' },
    description: {
      zh: '计时器驱动的进度条、画质切换与章节列表，全部为本地状态',
      en: 'A timer drives the seek bar, quality select and chapter list entirely from local state',
    },
    category: 'content',
    tags: ['video', 'player', 'controls'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentVideoPlayer,
  },
  {
    id: 'content-audio-player',
    name: { zh: '音频播放器与波形', en: 'Audio Player with Waveform' },
    description: {
      zh: '内联 SVG 波形用 pathLength 做已播进度，点击波形即可定位',
      en: 'An inline SVG waveform paints played progress via pathLength and seeks on click',
    },
    category: 'content',
    tags: ['audio', 'waveform', 'svg'],
    engines: ['svg', 'css', 'radix'],
    deps: [],
    demo: ContentAudioPlayer,
  },
  {
    id: 'content-podcast-list',
    name: { zh: '播客单集列表', en: 'Podcast Episode List' },
    description: {
      zh: '按播放状态筛选的单集列表，带封面、时长、进度与离线开关',
      en: 'A filterable episode list with artwork, durations, progress and an offline toggle',
    },
    category: 'content',
    tags: ['podcast', 'list', 'media'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentPodcastList,
  },
  {
    id: 'content-author-card',
    name: { zh: '作者名片', en: 'Author Card' },
    description: {
      zh: '头像、简介、社交按钮与三个标签页组成的作者资料卡',
      en: 'Avatar, bio, social buttons and a three-tab profile built from shared primitives',
    },
    category: 'content',
    tags: ['author', 'profile', 'tabs'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentAuthorCard,
  },
  {
    id: 'content-tag-cloud',
    name: { zh: '标签与分类云', en: 'Tag and Category Cloud' },
    description: {
      zh: '按数量决定字号的标签云，可搜索、可关注并展开订阅列表',
      en: 'A tag cloud sized by post count, with search, follow and a collapsible subscription list',
    },
    category: 'content',
    tags: ['tags', 'taxonomy', 'search'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentTagCloud,
  },
  {
    id: 'content-comment-thread',
    name: { zh: '评论楼层', en: 'Comment Thread' },
    description: {
      zh: '排序、搜索、嵌套回复与点赞计数共用一份评论状态',
      en: 'Sorting, search, nested replies and like counts all read from one comment state',
    },
    category: 'content',
    tags: ['comments', 'sorting', 'thread'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentCommentThread,
  },
  {
    id: 'content-related-carousel',
    name: { zh: '相关内容横滑', en: 'Related Content Carousel' },
    description: {
      zh: '带吸附的横向卡片轨道，箭头按钮按固定步长滚动并尊重减弱动效',
      en: 'A snapping horizontal track scrolled by fixed-step buttons that honour reduced motion',
    },
    category: 'content',
    tags: ['carousel', 'scroll', 'related'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentRelatedCarousel,
  },
  {
    id: 'content-doc-reader',
    name: { zh: '文档阅读器', en: 'Document Reader' },
    description: {
      zh: '翻页、缩放、单双页切换与文档内查找组成一个阅读器外壳',
      en: 'Paging, zoom, facing-pages and in-document find combine into a reader shell',
    },
    category: 'content',
    tags: ['document', 'reader', 'pagination'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentDocReader,
  },
  {
    id: 'content-code-block',
    name: { zh: '代码块展示', en: 'Code Block Presentation' },
    description: {
      zh: '带行号、逐 token 着色、换行开关与剪贴板反馈的代码块',
      en: 'Line numbers, per-token colouring, a wrap switch and clipboard feedback',
    },
    category: 'content',
    tags: ['code', 'syntax', 'copy'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentCodeBlock,
  },
  {
    id: 'content-figure-caption',
    name: { zh: '图片说明与版权', en: 'Figure with Caption and Credit' },
    description: {
      zh: 'figure/figcaption 语义配摄影署名、许可徽标与放大对话框',
      en: 'figure and figcaption semantics with a photo credit, licence badge and expand dialog',
    },
    category: 'content',
    tags: ['figure', 'caption', 'credit'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentFigureCaption,
  },
  {
    id: 'content-print-article',
    name: { zh: '打印优化版式', en: 'Print-optimised Article' },
    description: {
      zh: '屏幕与打印两套预览共用一份内容，分页线与图注位置在打印视图里固定',
      en: 'Screen and print previews share one source, with fixed page breaks in the print view',
    },
    category: 'content',
    tags: ['print', 'layout', 'longform'],
    engines: ['css', 'radix'],
    deps: [],
    demo: ContentPrintArticle,
  },
]

export default entries
